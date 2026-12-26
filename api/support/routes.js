// Support requests over HTTP (afitapp, docs/dev/SUPPORT.md). A signed-in person writes in from the
// app's Help page and follows the conversation there; the team answers from the admin cockpit.
//
//   GET  /api/support/tickets            the person's own requests, newest news first
//   POST /api/support/tickets            a new request { category, subject, body, images[], context }
//   GET  /api/support/ticket             one request with its conversation (?id=); marks it read
//   POST /api/support/ticket/reply       { id, body, images[] }: writes again (and reopens a resolved one)
//   POST /api/support/ticket/status      { id, status: 'resolved' | 'open' }
//   POST /api/support/ticket/rate        { id, rating: 1..5, note }: how it went, once resolved
//   GET  /api/support/attachment         one screenshot of the person's own requests (?id=)
//
//   GET  /api/admin/support/tickets      every request, filtered (?status, category, priority, q, before)
//   GET  /api/admin/support/ticket       one request with internal notes and who sent it (?id=)
//   POST /api/admin/support/reply        { id, body, internal, status }: an answer or an internal note
//   POST /api/admin/support/update       { id, status, priority, category }
//   GET  /api/admin/support/attachment   any screenshot (?id=)
//
// An answer from the team reaches the person as a push notification that opens the request.
import { CATEGORIES, STATUSES, PRIORITIES, LIMITS, cleanNew, cleanReply, cleanRating, cleanText, statusAfter, refOf } from './support.js';
import { accountEmail } from '../identities.js';

// Screenshots come as data: URLs (the app shrinks them first). The bytes must be what they say.
const IMAGE = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/;
const MAX_IMAGE = 3 * 1024 * 1024;
const MAGIC = { 'image/jpeg': b => b[0] === 0xff && b[1] === 0xd8, 'image/png': b => b.subarray(0, 4).toString('hex') === '89504e47', 'image/webp': b => b.subarray(0, 4).toString() === 'RIFF' && b.subarray(8, 12).toString() === 'WEBP' };
export function decodeImage(url) {
  const m = IMAGE.exec(String(url || ''));
  if (!m) return null;
  const bytes = Buffer.from(m[2], 'base64');
  return bytes.length > 12 && bytes.length <= MAX_IMAGE && MAGIC[m[1]](bytes) ? { mime: m[1], bytes } : null;
}

const idOf = v => { const n = Number(v); return Number.isSafeInteger(n) && n > 0 ? n : null; };
const iso = d => (d ? new Date(d).toISOString() : null);

/** A request as its owner sees it. */
const forUser = r => ({
  id: Number(r.id), ref: refOf(r.id), category: r.category, subject: r.subject, status: r.status,
  unread: r.user_unread, rating: r.rating ?? null, created: iso(r.created_at), updated: iso(r.updated_at),
  ...(r.last_body != null ? { last: { author: r.last_author, body: String(r.last_body).slice(0, 160) } } : {}),
});
const message = m => ({ id: Number(m.id), author: m.author, name: m.author === 'staff' ? m.staff_name || null : null, body: m.body, images: (m.attachments || []).map(Number), internal: !!m.internal, at: iso(m.created_at) });

export function supportRoutes({ json, readBody, readSession, requireAdmin, audit = () => {}, db, sendPush = () => {}, adminIds = () => [], appName = 'gmygym' }) {
  const me = (req, res) => { const u = readSession(req); if (!u) json(res, 401, { error: 'not signed in' }); return u; };
  const fail = (res, e) => { if (e && e.status) return json(res, e.status, { error: e.message }); throw e; };
  const emailOf = u => accountEmail(u);
  const query = req => new URL(req.url, 'http://x').searchParams;

  async function own(uid, id) {
    const r = await db.query('select * from support_tickets where id = $1 and uid = $2', [id, uid]);
    return r.rows[0] || null;
  }

  // Pictures go in first, tied to no request yet when it is new; only ones that decode are kept.
  async function saveImages(c, uid, ticketId, list) {
    const ids = [];
    for (const url of (Array.isArray(list) ? list : []).slice(0, LIMITS.images)) {
      const img = decodeImage(url);
      if (!img) throw Object.assign(new Error('a picture could not be read (JPEG, PNG or WebP, up to 3 MB)'), { status: 400 });
      const r = await c.query('insert into support_attachments (ticket_id, uid, mime, bytes) values ($1,$2,$3,$4) returning id', [ticketId, uid, img.mime, img.bytes]);
      ids.push(Number(r.rows[0].id));
    }
    return ids;
  }

  // Too much at once from one person: a plain budget per day for requests and per hour for messages.
  async function overBudget(uid, kind) {
    if (kind === 'ticket') {
      const r = await db.query("select count(*)::int n from support_tickets where uid = $1 and created_at > now() - interval '1 day'", [uid]);
      return r.rows[0].n >= LIMITS.perDay;
    }
    const r = await db.query("select count(*)::int n from support_messages m join support_tickets t on t.id = m.ticket_id where t.uid = $1 and m.author = 'user' and m.created_at > now() - interval '1 hour'", [uid]);
    return r.rows[0].n >= LIMITS.perHour;
  }

  // The team hears of news on the phones they get pushes on.
  const tellTeam = (title, body, id) => { for (const uid of adminIds()) sendPush(uid, { title, body: String(body).slice(0, 180), tag: 'support-admin', url: '#/admin/cockpit?tab=support&ticket=' + id }); };

  async function inTransaction(fn) {
    const c = await db.connect();
    try { await c.query('begin'); const out = await fn(c); await c.query('commit'); return out; }
    catch (e) { await c.query('rollback').catch(() => {}); throw e; }
    finally { c.release(); }
  }

  async function thread(id, withInternal) {
    const r = await db.query(`select * from support_messages where ticket_id = $1 ${withInternal ? '' : 'and not internal'} order by id`, [id]);
    return r.rows.map(message);
  }

  return {
    /* ------------------------------ the person's own ------------------------------ */

    'GET /api/support/tickets': async (req, res) => {
      const user = me(req, res); if (!user) return;
      const r = await db.query(`select t.*, l.author last_author, l.body last_body from support_tickets t
        left join lateral (select author, body from support_messages where ticket_id = t.id and not internal order by id desc limit 1) l on true
        where t.uid = $1 order by t.updated_at desc limit 100`, [user.id]);
      json(res, 200, { tickets: r.rows.map(forUser), unread: r.rows.filter(t => t.user_unread).length });
    },

    'POST /api/support/tickets': async (req, res) => {
      const user = me(req, res); if (!user) return;
      try {
        const b = await readBody(req);
        const n = cleanNew(b);
        if (await overBudget(user.id, 'ticket')) return json(res, 429, { error: 'too many requests today, please write in one of the open ones' });
        const t = await inTransaction(async c => {
          const row = (await c.query(`insert into support_tickets (uid, name, email, category, subject, context) values ($1,$2,$3,$4,$5,$6) returning *`,
            [user.id, String(user.name || '').slice(0, 80) || null, emailOf(user), n.category, n.subject, JSON.stringify(n.context)])).rows[0];
          const imgs = await saveImages(c, user.id, row.id, b.images);
          await c.query("insert into support_messages (ticket_id, author, body, attachments) values ($1,'user',$2,$3)", [row.id, n.body, imgs]);
          return row;
        });
        audit(req, 'support.new', { user, id: Number(t.id) });
        tellTeam('New support request ' + refOf(t.id), n.subject, t.id);
        json(res, 201, { ticket: forUser(t) });
      } catch (e) { fail(res, e); }
    },

    'GET /api/support/ticket': async (req, res) => {
      const user = me(req, res); if (!user) return;
      const id = idOf(query(req).get('id'));
      const t = id && await own(user.id, id);
      if (!t) return json(res, 404, { error: 'no such request' });
      if (t.user_unread) await db.query('update support_tickets set user_unread = false where id = $1', [id]);
      json(res, 200, { ticket: { ...forUser(t), unread: false }, messages: await thread(id, false) });
    },

    'POST /api/support/ticket/reply': async (req, res) => {
      const user = me(req, res); if (!user) return;
      try {
        const b = await readBody(req);
        const id = idOf(b?.id);
        const t = id && await own(user.id, id);
        if (!t) return json(res, 404, { error: 'no such request' });
        const images = Array.isArray(b.images) ? b.images.slice(0, LIMITS.images) : [];
        const body = cleanReply(b.body, images.length);
        if (await overBudget(user.id, 'message')) return json(res, 429, { error: 'too many messages, please wait a little' });
        await inTransaction(async c => {
          const imgs = await saveImages(c, user.id, id, images);
          await c.query("insert into support_messages (ticket_id, author, body, attachments) values ($1,'user',$2,$3)", [id, body, imgs]);
          await c.query(`update support_tickets set status = $2, staff_unread = true, user_unread = false, updated_at = now(), last_user_at = now(),
            resolved_at = null where id = $1`, [id, statusAfter('user', t.status)]);
        });
        tellTeam('Reply on ' + refOf(id), body || 'A picture', id);
        const fresh = await own(user.id, id);
        json(res, 200, { ticket: forUser(fresh), messages: await thread(id, false) });
      } catch (e) { fail(res, e); }
    },

    'POST /api/support/ticket/status': async (req, res) => {
      const user = me(req, res); if (!user) return;
      try {
        const b = await readBody(req);
        const id = idOf(b?.id), status = b?.status;
        if (!['resolved', 'open'].includes(status)) return json(res, 400, { error: "status must be 'resolved' or 'open'" });
        const t = id && await own(user.id, id);
        if (!t) return json(res, 404, { error: 'no such request' });
        await db.query(`update support_tickets set status = $2, updated_at = now(), resolved_at = ${status === 'resolved' ? 'now()' : 'null'},
          staff_unread = ${status === 'open' ? 'true' : 'staff_unread'} where id = $1`, [id, status]);
        await db.query("insert into support_messages (ticket_id, author, body) values ($1,'system',$2)", [id, status === 'resolved' ? 'resolved-by-user' : 'reopened-by-user']);
        if (status === 'open') tellTeam('Reopened ' + refOf(id), t.subject, id);
        json(res, 200, { ticket: forUser(await own(user.id, id)), messages: await thread(id, false) });
      } catch (e) { fail(res, e); }
    },

    'POST /api/support/ticket/rate': async (req, res) => {
      const user = me(req, res); if (!user) return;
      try {
        const b = await readBody(req);
        const id = idOf(b?.id), rating = cleanRating(b?.rating);
        if (!rating) return json(res, 400, { error: 'rating must be 1 to 5' });
        const t = id && await own(user.id, id);
        if (!t) return json(res, 404, { error: 'no such request' });
        if (t.status !== 'resolved') return json(res, 409, { error: 'only a resolved request is rated' });
        await db.query('update support_tickets set rating = $2, rating_note = $3 where id = $1', [id, rating, cleanText(b.note, LIMITS.note) || null]);
        json(res, 200, { ticket: forUser(await own(user.id, id)) });
      } catch (e) { fail(res, e); }
    },

    'GET /api/support/attachment': async (req, res) => {
      const user = me(req, res); if (!user) return;
      const id = idOf(query(req).get('id'));
      const r = id && await db.query('select a.mime, a.bytes from support_attachments a join support_tickets t on t.id = a.ticket_id where a.id = $1 and t.uid = $2', [id, user.id]);
      sendImage(res, r && r.rows[0]);
    },

    /* ------------------------------ the team ------------------------------ */

    'GET /api/admin/support/tickets': async (req, res) => {
      if (!requireAdmin(req, res)) return;
      const q = query(req), where = [], args = [];
      const arg = v => { args.push(v); return '$' + args.length; };
      if (STATUSES.includes(q.get('status'))) where.push('t.status = ' + arg(q.get('status')));
      else if (q.get('status') !== 'all') where.push("t.status <> 'resolved'");
      if (CATEGORIES.includes(q.get('category'))) where.push('t.category = ' + arg(q.get('category')));
      if (PRIORITIES.includes(q.get('priority'))) where.push('t.priority = ' + arg(q.get('priority')));
      const s = cleanText(q.get('q'), 80);
      if (s) {
        const like = arg('%' + s.replace(/[\\%_]/g, m => '\\' + m) + '%');
        const n = idOf(s.replace(/^#/, ''));
        where.push(`(t.subject ilike ${like} or t.email ilike ${like} or t.name ilike ${like} or t.uid = ${arg(s)}` + (n ? ` or t.id = ${arg(n)}` : '') +
          ` or exists (select 1 from support_messages m where m.ticket_id = t.id and m.body ilike ${like}))`);
      }
      const before = q.get('before') && !Number.isNaN(Date.parse(q.get('before'))) ? q.get('before') : null;
      if (before) where.push('t.updated_at < ' + arg(before));
      const r = await db.query(`select t.id, t.uid, t.name, t.email, t.category, t.subject, t.status, t.priority, t.staff_unread, t.rating,
          t.created_at, t.updated_at, t.last_user_at, t.last_staff_at, (select count(*)::int from support_messages m where m.ticket_id = t.id and m.author = 'user') messages
        from support_tickets t ${where.length ? 'where ' + where.join(' and ') : ''}
        order by case t.priority when 'urgent' then 0 when 'high' then 1 else 2 end, t.updated_at desc limit 51`, args);
      const counts = await db.query("select status, count(*)::int n, count(*) filter (where staff_unread)::int unread from support_tickets group by status");
      const rated = await db.query("select round(avg(rating)::numeric, 2)::float avg, count(rating)::int n from support_tickets where rating is not null and resolved_at > now() - interval '90 days'");
      json(res, 200, {
        tickets: r.rows.slice(0, 50).map(t => ({ id: Number(t.id), ref: refOf(t.id), uid: t.uid, name: t.name, email: t.email, category: t.category, subject: t.subject,
          status: t.status, priority: t.priority, unread: t.staff_unread, rating: t.rating, messages: t.messages,
          created: iso(t.created_at), updated: iso(t.updated_at), lastUser: iso(t.last_user_at), lastStaff: iso(t.last_staff_at) })),
        more: r.rows.length > 50,
        counts: Object.fromEntries(STATUSES.map(st => [st, counts.rows.find(c => c.status === st)?.n || 0])),
        unread: counts.rows.reduce((a, c) => a + c.unread, 0),
        satisfaction: rated.rows[0]?.n ? rated.rows[0] : null,
      });
    },

    'GET /api/admin/support/ticket': async (req, res) => {
      const admin = requireAdmin(req, res); if (!admin) return;
      const id = idOf(query(req).get('id'));
      const t = id && (await db.query('select * from support_tickets where id = $1', [id])).rows[0];
      if (!t) return json(res, 404, { error: 'no such request' });
      if (t.staff_unread) await db.query('update support_tickets set staff_unread = false where id = $1', [id]);
      const others = await db.query('select id, subject, status, created_at from support_tickets where uid = $1 and id <> $2 order by created_at desc limit 10', [t.uid, id]);
      audit(req, 'support.view', { user: admin, id });
      json(res, 200, {
        ticket: { id: Number(t.id), ref: refOf(t.id), uid: t.uid, name: t.name, email: t.email, category: t.category, subject: t.subject, status: t.status,
          priority: t.priority, context: t.context || {}, rating: t.rating, ratingNote: t.rating_note, created: iso(t.created_at), updated: iso(t.updated_at), resolved: iso(t.resolved_at) },
        messages: await thread(id, true),
        others: others.rows.map(o => ({ id: Number(o.id), ref: refOf(o.id), subject: o.subject, status: o.status, created: iso(o.created_at) })),
      });
    },

    'POST /api/admin/support/reply': async (req, res) => {
      const admin = requireAdmin(req, res); if (!admin) return;
      try {
        const b = await readBody(req);
        const id = idOf(b?.id);
        const t = id && (await db.query('select * from support_tickets where id = $1', [id])).rows[0];
        if (!t) return json(res, 404, { error: 'no such request' });
        const internal = b.internal === true;
        const images = Array.isArray(b.images) ? b.images.slice(0, LIMITS.images) : [];
        const body = cleanReply(b.body, images.length);
        const want = STATUSES.includes(b.status) ? b.status : null;
        await inTransaction(async c => {
          const imgs = await saveImages(c, admin.id, id, images);
          await c.query("insert into support_messages (ticket_id, author, staff_uid, staff_name, body, internal, attachments) values ($1,'staff',$2,$3,$4,$5,$6)",
            [id, admin.id, String(admin.name || '').slice(0, 80) || null, body, internal, imgs]);
          if (internal) {
            if (want) await c.query('update support_tickets set status = $2, updated_at = now() where id = $1', [id, want]);
          } else {
            const status = want || statusAfter('staff', t.status);
            await c.query(`update support_tickets set status = $2, user_unread = true, staff_unread = false, updated_at = now(), last_staff_at = now(),
              resolved_at = ${status === 'resolved' ? 'coalesce(resolved_at, now())' : 'null'} where id = $1`, [id, status]);
          }
        });
        audit(req, internal ? 'support.note' : 'support.reply', { user: admin, id });
        if (!internal) sendPush(t.uid, { title: appName + ' support', body: (body || 'A picture').slice(0, 180), tag: 'support-' + id, url: '#/help/ticket/' + id });
        json(res, 200, { ok: true, messages: await thread(id, true) });
      } catch (e) { fail(res, e); }
    },

    'POST /api/admin/support/update': async (req, res) => {
      const admin = requireAdmin(req, res); if (!admin) return;
      try {
        const b = await readBody(req);
        const id = idOf(b?.id);
        const set = [], args = [id];
        const arg = v => { args.push(v); return '$' + args.length; };
        if (STATUSES.includes(b?.status)) { set.push('status = ' + arg(b.status)); set.push(`resolved_at = ${b.status === 'resolved' ? 'coalesce(resolved_at, now())' : 'null'}`); }
        if (PRIORITIES.includes(b?.priority)) set.push('priority = ' + arg(b.priority));
        if (CATEGORIES.includes(b?.category)) set.push('category = ' + arg(b.category));
        if (!id || !set.length) return json(res, 400, { error: 'an id and something to change are needed' });
        const r = await db.query(`update support_tickets set ${set.join(', ')}, updated_at = now() where id = $1 returning id`, args);
        if (!r.rows.length) return json(res, 404, { error: 'no such request' });
        audit(req, 'support.update', { user: admin, id });
        json(res, 200, { ok: true });
      } catch (e) { fail(res, e); }
    },

    'GET /api/admin/support/attachment': async (req, res) => {
      if (!requireAdmin(req, res)) return;
      const id = idOf(query(req).get('id'));
      const r = id && await db.query('select mime, bytes from support_attachments where id = $1', [id]);
      sendImage(res, r && r.rows[0]);
    },
  };

  function sendImage(res, row) {
    if (!row) return json(res, 404, { error: 'no such picture' });
    res.writeHead(200, { 'Content-Type': row.mime, 'Content-Length': row.bytes.length, 'Cache-Control': 'private, max-age=86400', 'X-Content-Type-Options': 'nosniff', 'Content-Disposition': 'inline' });
    res.end(row.bytes);
  }
}
