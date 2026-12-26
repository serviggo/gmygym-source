// The Message Center: people, their real trainers and dietitians, and notices from gmygym.
//   - Nobody can be found by searching: a conversation starts from an invite code one person gave.
//   - A trainer sees a client's data only as that client allowed it, area by area, until they end it.
//   - Every message can be reported and every person blocked (App Store guideline 1.2).
//   - Files are private: only the people in the conversation can open them.
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { libraryName } from '../coach/core/library.js';
import { applyOps, planOf } from '../agent/plan-versions.js';
import { applyDietOps, nutritionOf } from '../agent/diet-ops.js';

export const PRO_ROLES = Object.freeze(['trainer', 'dietitian', 'physio', 'other']);
export const CARE_AREAS = Object.freeze({ training: ['off', 'read', 'suggest'], nutrition: ['off', 'read', 'suggest'], weight: ['off', 'read'], health: ['off', 'read'] });
export const DEFAULT_CARE = Object.freeze({ training: 'read', nutrition: 'off', weight: 'off', health: 'off' });
export const MAX_FILE = 3.5 * 1024 * 1024;
const MAX_TEXT = 4000, MAX_USER_FILES = 400, INVITE_DAYS = 14, CODE_ABC = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const SEND_PER_MIN = 40, TRIES_PER_15 = 10;

const refuse = (status, code, message) => Object.assign(new Error(message), { status, code });
const clean = (v, max) => String(v ?? '').replace(/\u0000/g, '').trim().slice(0, max);
const list = v => (Array.isArray(v) ? v : []);
const safeName = n => clean(n, 120).replace(/[/\\\r\n"<>:|?*\u0000-\u001f]/g, '_') || 'file';

/** The kind of file these bytes really are, whatever the name says. Nothing that can run is taken. */
export function sniff(b) {
  if (b.length > 4 && b[0] === 0x25 && b[1] === 0x50 && b[2] === 0x44 && b[3] === 0x46 && b[4] === 0x2d) return 'application/pdf';
  if (b.length > 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'image/jpeg';
  if (b.length > 8 && b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'image/png';
  if (b.length > 12 && b.toString('latin1', 0, 4) === 'RIFF' && b.toString('latin1', 8, 12) === 'WEBP') return 'image/webp';
  return null;
}
export const careOf = v => Object.fromEntries(Object.entries(CARE_AREAS).map(([k, ok]) => [k, ok.includes(v?.[k]) ? v[k] : DEFAULT_CARE[k]]));
const pairKey = (kind, a, b) => `${kind}:${[a, b].sort().join(':')}`;

export function createMessages({ db, dataDir, blobs = null, userById, listUsers = () => [], readState, sendPush = async () => {}, cards = () => null, now = () => Date.now() }) {
  const root = path.join(dataDir, 'message-files');
  const buckets = new Map();
  const limited = (key, max, ms) => {
    const t = now(), b = (buckets.get(key) || []).filter(x => t - x < ms);
    if (b.length >= max) throw refuse(429, 'slow-down', 'too many at once, try again in a moment');
    b.push(t); buckets.set(key, b);
  };
  const putBlob = async (key, bytes, mime) => {
    if (blobs) return blobs.putBuffer(key, bytes, mime);
    const f = path.join(root, key); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, bytes);
  };
  const getBlob = async key => (blobs ? blobs.getBuffer(key) : fs.readFileSync(path.join(root, key)));
  const delBlob = async key => { try { if (blobs) await blobs.del(key); else fs.unlinkSync(path.join(root, key)); } catch { /* already gone */ } };

  const nameOf = uid => userById(uid)?.name || 'gmygym member';
  const proOf = async uid => (await db.query('select * from mc_pros where uid = $1', [uid])).rows[0] || null;
  const isMember = async (tid, uid) => (await db.query('select 1 from mc_members where thread_id = $1 and uid = $2', [tid, uid])).rowCount > 0;
  const needMember = async (tid, uid) => { if (!await isMember(tid, uid)) throw refuse(404, 'not-found', 'no such conversation'); };
  const blockedBetween = async (a, b) => (await db.query('select 1 from mc_blocks where (uid = $1 and blocked = $2) or (uid = $2 and blocked = $1)', [a, b])).rowCount > 0;
  const othersIn = async (tid, uid) => (await db.query('select uid from mc_members where thread_id = $1 and uid <> $2', [tid, uid])).rows.map(r => r.uid);

  async function threadFor(kind, a, b) {
    const pair = pairKey(kind, a, b);
    const r = await db.query('insert into mc_threads (kind, pair) values ($1, $2) on conflict (pair) do update set pair = excluded.pair returning id', [kind, pair]);
    const id = Number(r.rows[0].id);
    for (const uid of [a, b]) await db.query('insert into mc_members (thread_id, uid) values ($1, $2) on conflict do nothing', [id, uid]);
    return id;
  }
  async function noticeThread(uid) {
    const r = await db.query("insert into mc_threads (kind, pair) values ('notice', $1) on conflict (pair) do update set pair = excluded.pair returning id", ['notice:' + uid]);
    const id = Number(r.rows[0].id);
    await db.query('insert into mc_members (thread_id, uid) values ($1, $2) on conflict do nothing', [id, uid]);
    return id;
  }
  const insertMsg = async (tid, m) => {
    const r = await db.query(`insert into mc_messages (thread_id, sender, kind, title, body, files, card_id) values ($1,$2,$3,$4,$5,$6,$7) returning *`,
      [tid, m.sender ?? null, m.kind || 'text', m.title ?? null, m.body || '', JSON.stringify(m.files || []), m.cardId ?? null]);
    await db.query('update mc_threads set updated_at = now() where id = $1', [tid]);
    if (m.sender) await db.query('update mc_members set last_read = $3 where thread_id = $1 and uid = $2', [tid, m.sender, r.rows[0].id]);
    return r.rows[0];
  };
  const filesOut = f => list(f).map(x => ({ id: x.id, name: x.name, mime: x.mime, size: x.size, source: x.source || 'upload' }));
  const msgOut = (m, card = null) => ({
    id: Number(m.id), thread: Number(m.thread_id), sender: m.sender, senderName: m.sender ? nameOf(m.sender) : 'gmygym', kind: m.kind,
    title: m.title || null, text: m.deleted_at ? '' : m.body, files: m.deleted_at ? [] : filesOut(m.files), removed: !!m.deleted_at,
    ...(card ? { card } : {}), at: new Date(m.created_at).getTime(),
  });
  const notify = (uid, title, body, url) => { Promise.resolve(sendPush(uid, { title, body, tag: 'message', url })).catch(() => {}); };

  async function describe(row, uid) {
    if (row.kind === 'notice') return { id: Number(row.id), kind: 'notice', name: 'gmygym' };
    const other = (await othersIn(row.id, uid))[0];
    const out = { id: Number(row.id), kind: row.kind, other, name: other ? nameOf(other) : 'Deleted account' };
    if (row.kind === 'care' && other) {
      const rel = (await db.query('select * from mc_clients where thread_id = $1', [row.id])).rows[0];
      if (rel) {
        const pro = await proOf(rel.pro_uid);
        out.care = { iAm: rel.pro_uid === uid ? 'pro' : 'client', status: rel.status, role: pro?.role || 'other', headline: pro?.headline || '', proStatus: pro?.status || null, access: careOf(rel.access), client: rel.client_uid, pro: rel.pro_uid };
      }
    }
    out.blocked = other ? (await db.query('select 1 from mc_blocks where uid = $1 and blocked = $2', [uid, other])).rowCount > 0 : false;
    return out;
  }

  const api = {
    async threads(uid) {
      await noticeThread(uid);
      const r = await db.query(`select t.*, mm.last_read,
          (select count(*)::int from mc_messages x where x.thread_id = t.id and x.id > mm.last_read and x.deleted_at is null and x.sender is distinct from $1) as unread
        from mc_threads t join mc_members mm on mm.thread_id = t.id where mm.uid = $1 order by t.updated_at desc limit 200`, [uid]);
      const out = [];
      for (const row of r.rows) {
        const last = (await db.query('select * from mc_messages where thread_id = $1 and deleted_at is null order by id desc limit 1', [row.id])).rows[0];
        out.push({ ...(await describe(row, uid)), unread: row.unread, updatedAt: new Date(row.updated_at).getTime(),
          last: last ? { text: clean(last.title || last.body || (list(last.files)[0]?.name ?? ''), 90), at: new Date(last.created_at).getTime(), mine: last.sender === uid } : null });
      }
      return out;
    },
    async unread(uid) {
      const r = await db.query(`select coalesce(sum((select count(*) from mc_messages x where x.thread_id = mm.thread_id and x.id > mm.last_read and x.deleted_at is null and x.sender is distinct from $1)), 0)::int n from mc_members mm where mm.uid = $1`, [uid]);
      return r.rows[0].n;
    },
    async thread(uid, tid, { before = null, limit = 60 } = {}) {
      await needMember(tid, uid);
      const t = (await db.query('select * from mc_threads where id = $1', [tid])).rows[0];
      const r = await db.query('select * from mc_messages where thread_id = $1 and ($2::bigint is null or id < $2) order by id desc limit $3', [tid, before, Math.min(100, limit)]);
      const ids = r.rows.map(m => m.card_id).filter(Boolean).map(Number);
      const byCard = new Map();
      if (ids.length) {
        const c = await db.query('select id, area, kind, summary, details, status, coach, created_at from agent_cards where id = any($1)', [ids]);
        for (const x of c.rows) byCard.set(Number(x.id), { id: Number(x.id), coach: x.coach, coachName: nameOf(String(x.coach).replace(/^pro:/, '')), area: x.area, kind: x.kind, summary: x.summary, details: x.details || [], status: x.status, at: new Date(x.created_at).getTime() });
      }
      return { thread: await describe(t, uid), messages: r.rows.reverse().map(m => msgOut(m, m.card_id ? byCard.get(Number(m.card_id)) : null)) };
    },
    async markRead(uid, tid) {
      await needMember(tid, uid);
      await db.query('update mc_members set last_read = coalesce((select max(id) from mc_messages where thread_id = $1), 0) where thread_id = $1 and uid = $2', [tid, uid]);
    },
    async send(uid, tid, { text = '', files = [] } = {}) {
      await needMember(tid, uid);
      const t = (await db.query('select * from mc_threads where id = $1', [tid])).rows[0];
      if (t.kind === 'notice') throw refuse(403, 'read-only', 'notices cannot be answered');
      const others = await othersIn(tid, uid);
      for (const o of others) if (await blockedBetween(uid, o)) throw refuse(403, 'blocked', 'you cannot message this person');
      if (!others.length) throw refuse(403, 'gone', 'this account no longer exists');
      if (t.kind === 'care') {
        const rel = (await db.query('select status from mc_clients where thread_id = $1', [tid])).rows[0];
        if (rel?.status !== 'active') throw refuse(403, 'ended', 'this coaching has ended');
      }
      limited('send:' + uid, SEND_PER_MIN, 60000);
      const body = clean(text, MAX_TEXT);
      const ids = list(files).slice(0, 6).map(String);
      const rows = ids.length ? (await db.query('select * from mc_files where id = any($1) and uid = $2 and (thread_id is null or thread_id = $3)', [ids, uid, tid])).rows : [];
      if (rows.length !== ids.length) throw refuse(400, 'file', 'a file could not be attached');
      if (!body && !rows.length) throw refuse(400, 'empty', 'a message or a file is required');
      if (rows.length) await db.query('update mc_files set thread_id = $2 where id = any($1)', [ids, tid]);
      const m = await insertMsg(tid, { sender: uid, kind: rows.length ? 'file' : 'text', body, files: rows.map(f => ({ id: f.id, name: f.name, mime: f.mime, size: f.size, source: f.source })) });
      // The push names who wrote, never what they wrote: lock screens are seen by others.
      for (const o of others) notify(o, nameOf(uid), rows.length && !body ? 'Sent you a file' : 'Sent you a message', `#/messages/t/${tid}`);
      return msgOut(m);
    },
    async upload(uid, { name, data, thread = null }) {
      if (thread != null) await needMember(thread, uid);
      limited('upload:' + uid, 20, 60000);
      const m = /^data:[a-z0-9.+/-]+;base64,([A-Za-z0-9+/=]+)$/i.exec(typeof data === 'string' ? data : '');
      if (!m) throw refuse(400, 'file', 'a file is required');
      const bytes = Buffer.from(m[1], 'base64');
      if (bytes.length > MAX_FILE) throw refuse(413, 'too-big', 'a file can be at most 3.5 MB');
      const mime = sniff(bytes);
      if (!mime) throw refuse(415, 'type', 'only PDF, JPEG, PNG and WebP files');
      return api.store(uid, { name, bytes, mime, thread, source: 'upload' });
    },
    /** Keeps a file for `uid`; also how a coach's generated PDF is saved. */
    async store(uid, { name, bytes, mime, thread = null, source = 'upload' }) {
      const n = (await db.query('select count(*)::int n from mc_files where uid = $1', [uid])).rows[0].n;
      if (n >= MAX_USER_FILES) throw refuse(409, 'full', 'too many files stored');
      const id = crypto.randomBytes(16).toString('hex');
      const blob = `messages/${crypto.createHash('sha256').update('messages:' + uid).digest('hex').slice(0, 16)}/${id}`;
      await putBlob(blob, bytes, mime);
      await db.query('insert into mc_files (id, uid, thread_id, name, mime, size, blob, source) values ($1,$2,$3,$4,$5,$6,$7,$8)', [id, uid, thread, safeName(name), mime, bytes.length, blob, source]);
      return { id, name: safeName(name), mime, size: bytes.length, source };
    },
    async file(uid, id) {
      const f = (await db.query('select * from mc_files where id = $1', [String(id)])).rows[0];
      if (!f) throw refuse(404, 'not-found', 'no such file');
      if (f.uid !== uid && !(f.thread_id != null && await isMember(f.thread_id, uid))) throw refuse(404, 'not-found', 'no such file');
      return { bytes: await getBlob(f.blob), name: f.name, mime: f.mime };
    },
    async invite(uid, kind) {
      if (kind === 'care' && (await proOf(uid))?.status !== 'approved') throw refuse(403, 'not-pro', 'only an approved trainer or dietitian can invite clients');
      limited('invite:' + uid, 20, 3600000);
      for (let i = 0; i < 5; i++) {
        const b = crypto.randomBytes(8), code = [...b].map(x => CODE_ABC[x % CODE_ABC.length]).join('');
        const r = await db.query(`insert into mc_invites (code, uid, kind, expires_at) values ($1,$2,$3, now() + interval '${INVITE_DAYS} days') on conflict do nothing returning code, expires_at`, [code, uid, kind === 'care' ? 'care' : 'person']);
        if (r.rowCount) return { code, kind: kind === 'care' ? 'care' : 'person', expiresAt: new Date(r.rows[0].expires_at).getTime() };
      }
      throw refuse(500, 'code', 'no code could be made');
    },
    async previewInvite(uid, raw) {
      limited('try:' + uid, TRIES_PER_15, 900000);
      const i = await openInvite(raw);
      if (i.uid === uid) throw refuse(400, 'own', 'this is your own code');
      const pro = i.kind === 'care' ? await proOf(i.uid) : null;
      return { kind: i.kind, name: nameOf(i.uid), ...(pro ? { role: pro.role, headline: pro.headline, credentials: pro.credentials } : {}), defaults: i.kind === 'care' ? { ...DEFAULT_CARE } : undefined };
    },
    async redeem(uid, raw, access = null) {
      const i = await openInvite(raw);
      if (i.uid === uid) throw refuse(400, 'own', 'this is your own code');
      if (await blockedBetween(uid, i.uid)) throw refuse(403, 'blocked', 'this code cannot be used');
      const used = await db.query('update mc_invites set used_by = $2, used_at = now() where code = $1 and used_by is null returning code', [i.code, uid]);
      if (!used.rowCount) throw refuse(410, 'used', 'this code has been used');
      let tid;
      if (i.kind === 'care') {
        if ((await proOf(i.uid))?.status !== 'approved') throw refuse(403, 'not-pro', 'this trainer is not active');
        tid = await threadFor('care', i.uid, uid);
        await db.query(`insert into mc_clients (pro_uid, client_uid, thread_id, status, access) values ($1,$2,$3,'active',$4)
          on conflict (pro_uid, client_uid) do update set status = 'active', ended_at = null, access = excluded.access, thread_id = excluded.thread_id`, [i.uid, uid, tid, JSON.stringify(careOf(access))]);
      } else tid = await threadFor('direct', i.uid, uid);
      notify(i.uid, nameOf(uid), 'Joined you on gmygym', `#/messages/t/${tid}`);
      return { thread: tid };
    },
    async block(uid, other, on = true) {
      if (!other || other === uid) throw refuse(400, 'bad', 'no such person');
      if (on) {
        await db.query('insert into mc_blocks (uid, blocked) values ($1,$2) on conflict do nothing', [uid, other]);
        // Blocking also ends coaching, so that person's access to the data stops at once.
        await db.query(`update mc_clients set status = 'ended', ended_at = now() where status = 'active' and ((pro_uid = $1 and client_uid = $2) or (pro_uid = $2 and client_uid = $1))`, [uid, other]);
      } else await db.query('delete from mc_blocks where uid = $1 and blocked = $2', [uid, other]);
    },
    async report(uid, messageId, reason) {
      const m = (await db.query('select * from mc_messages where id = $1', [messageId])).rows[0];
      if (!m || !await isMember(m.thread_id, uid)) throw refuse(404, 'not-found', 'no such message');
      limited('report:' + uid, 20, 3600000);
      await db.query('insert into mc_reports (reporter, message_id, thread_id, reported_uid, reason, excerpt) values ($1,$2,$3,$4,$5,$6)',
        [uid, m.id, m.thread_id, m.sender, clean(reason, 300), clean(m.body || list(m.files).map(f => f.name).join(', '), 500)]);
    },

    /* ---- trainers, dietitians ---- */
    async proProfile(uid) {
      const p = await proOf(uid);
      return p ? { role: p.role, headline: p.headline, bio: p.bio, credentials: p.credentials, status: p.status } : null;
    },
    async applyPro(uid, b) {
      const role = PRO_ROLES.includes(b?.role) ? b.role : null;
      const headline = clean(b?.headline, 80), credentials = clean(b?.credentials, 600);
      if (!role || !headline || !credentials) throw refuse(400, 'invalid', 'role, headline and credentials are required');
      // Changing what you claim to be puts the profile back in review.
      await db.query(`insert into mc_pros (uid, role, headline, bio, credentials, status) values ($1,$2,$3,$4,$5,'pending')
        on conflict (uid) do update set role = excluded.role, headline = excluded.headline, bio = excluded.bio, credentials = excluded.credentials, status = 'pending', reviewed_at = null`, [uid, role, headline, clean(b?.bio, 800), credentials]);
      return api.proProfile(uid);
    },
    async clients(uid) {
      if ((await proOf(uid))?.status !== 'approved') throw refuse(403, 'not-pro', 'only an approved trainer or dietitian has clients');
      const r = await db.query("select * from mc_clients where pro_uid = $1 and status = 'active' order by created_at desc", [uid]);
      return r.rows.map(c => ({ uid: c.client_uid, name: nameOf(c.client_uid), thread: Number(c.thread_id), access: careOf(c.access), since: new Date(c.created_at).getTime() }));
    },
    /** What a trainer may see of one client: only the areas that client allowed, read fresh each time. */
    async clientView(pro, client) {
      const rel = await careRel(pro, client);
      const a = careOf(rel.access), S = readState(client) || {};
      const view = { name: nameOf(client), access: a, unit: S.unit === 'lb' ? 'lb' : 'kg' };
      if (a.training !== 'off') {
        view.week = S.week || {};
        view.routines = list(S.routines).slice(0, 30).map(r => ({ id: r.id, name: r.name, exercises: list(r.ex).slice(0, 30).map(e => ({ id: e.id, name: libraryName(e.id) || e.id, sets: e.sets, reps: e.reps, sec: e.sec, weight: e.weight })) }));
        view.workouts = list(S.workouts).slice(-20).reverse().map(w => ({ date: w.d, name: w.name || null, exercises: list(w.entries).slice(0, 14).map(en => ({ name: libraryName(en.id) || en.id, sets: list(en.sets).filter(s => s?.done && !s.warmup).length })) }));
      }
      if (a.nutrition !== 'off') { const n = nutritionOf(S); view.diet = n.diet; view.water = n.water; view.prefs = { allergies: n.prefs.allergies, dislikes: n.prefs.dislikes, likes: n.prefs.likes, diet: n.prefs.diet }; }
      if (a.weight !== 'off') view.weights = list(S.bodyweight).slice(-40).map(b => ({ date: b.d, weight: b.w }));
      if (a.health !== 'off') { const p = S.nutrition?.profile || {}; view.health = { sex: p.sex ?? null, birthYear: p.birthYear ?? null, heightCm: p.heightCm ?? null, limitations: S.coach?.profile?.injuries ?? S.coach?.profile?.limitations ?? null }; }
      return view;
    },
    /** A trainer's change to a client's program: a card the client accepts or rejects in their chat. */
    async proposeForClient(pro, client, { summary, changes, area = 'training' }) {
      const rel = await careRel(pro, client);
      if (area === 'nutrition') {
        if (careOf(rel.access).nutrition !== 'suggest') throw refuse(403, 'read-only', 'this client has not allowed changes to their diet');
        const c = cards();
        if (!c) throw refuse(503, 'off', 'diet changes are not available');
        const check = applyDietOps(nutritionOf(readState(client) || {}), changes);
        if (check.errors) throw refuse(400, 'invalid', check.errors.join('; '));
        const text = clean(summary, 300) || 'Nutrition update';
        const r = await c.proposeDiet({ uid: client, coach: 'pro:' + pro, conversationId: null, summary: text, ops: changes, did: check.did, apply: false });
        const m = await insertMsg(rel.thread_id, { sender: pro, kind: 'card', body: text, cardId: r.card.id });
        notify(client, nameOf(pro), 'Suggested a change to your menu', `#/messages/t/${rel.thread_id}`);
        return msgOut(m, { ...r.card, coachName: nameOf(pro) });
      }
      if (careOf(rel.access).training !== 'suggest') throw refuse(403, 'read-only', 'this client has not allowed changes to their plan');
      const c = cards();
      if (!c) throw refuse(503, 'off', 'plan changes are not available');
      const S = readState(client) || {};
      const check = applyOps(planOf(S), changes, { nameOf: id => libraryName(id) || id });
      if (check.errors) throw refuse(400, 'invalid', check.errors.join('; '));
      const text = clean(summary, 300) || check.did.join('; ');
      const r = await c.proposeOps({ uid: client, coach: 'pro:' + pro, conversationId: null, summary: text, ops: changes, did: check.did, apply: false });
      const m = await insertMsg(rel.thread_id, { sender: pro, kind: 'card', body: text, cardId: r.card.id });
      notify(client, nameOf(pro), 'Suggested a change to your plan', `#/messages/t/${rel.thread_id}`);
      return msgOut(m, { ...r.card, coachName: nameOf(pro) });
    },
    async setCareAccess(client, pro, access) {
      const r = await db.query("update mc_clients set access = $3 where pro_uid = $1 and client_uid = $2 and status = 'active' returning access", [pro, client, JSON.stringify(careOf(access))]);
      if (!r.rowCount) throw refuse(404, 'not-found', 'no such coaching');
      return careOf(r.rows[0].access);
    },
    async endCare(uid, other) {
      const r = await db.query(`update mc_clients set status = 'ended', ended_at = now() where status = 'active' and ((pro_uid = $1 and client_uid = $2) or (pro_uid = $2 and client_uid = $1)) returning thread_id`, [uid, other]);
      if (!r.rowCount) throw refuse(404, 'not-found', 'no such coaching');
      await insertMsg(r.rows[0].thread_id, { kind: 'notice', body: 'This coaching has ended. Access to the training data has stopped.' });
    },

    /* ---- admin ---- */
    async adminOverview() {
      const reports = (await db.query("select * from mc_reports where status = 'open' order by id desc limit 100")).rows;
      const pros = (await db.query("select * from mc_pros where status = 'pending' order by created_at limit 100")).rows;
      return {
        reports: reports.map(r => ({ id: Number(r.id), reporter: nameOf(r.reporter), reportedUid: r.reported_uid, reported: r.reported_uid ? nameOf(r.reported_uid) : 'gmygym', reason: r.reason, excerpt: r.excerpt, at: new Date(r.created_at).getTime() })),
        pros: pros.map(p => ({ uid: p.uid, name: nameOf(p.uid), role: p.role, headline: p.headline, bio: p.bio, credentials: p.credentials, at: new Date(p.created_at).getTime() })),
      };
    },
    async reviewPro(uid, status) {
      if (!['approved', 'rejected'].includes(status)) throw refuse(400, 'invalid', 'status must be approved or rejected');
      const r = await db.query('update mc_pros set status = $2, reviewed_at = now() where uid = $1 returning uid', [uid, status]);
      if (!r.rowCount) throw refuse(404, 'not-found', 'no such application');
      if (status === 'rejected') await db.query("update mc_clients set status = 'ended', ended_at = now() where pro_uid = $1 and status = 'active'", [uid]);
      await api.notice(uid, status === 'approved' ? 'Your trainer profile is approved' : 'Your trainer profile was not approved', status === 'approved' ? 'You can now invite clients from the Message Center.' : 'Write to support if you think this is a mistake.');
    },
    async resolveReport(id, action) {
      const r = (await db.query("update mc_reports set status = $2, resolved_at = now() where id = $1 and status = 'open' returning *", [id, action === 'remove' ? 'removed' : 'dismissed'])).rows[0];
      if (!r) throw refuse(404, 'not-found', 'no such report');
      if (action === 'remove' && r.message_id) await db.query('update mc_messages set deleted_at = now() where id = $1', [r.message_id]);
    },
    async notice(uid, title, body) {
      const tid = await noticeThread(uid);
      const m = await insertMsg(tid, { kind: 'notice', title: clean(title, 120), body: clean(body, 2000) });
      notify(uid, clean(title, 120) || 'gmygym', clean(body, 120), `#/messages/t/${tid}`);
      return msgOut(m);
    },
    async broadcast({ title, body, audience = 'all' }) {
      const t = clean(title, 120), b = clean(body, 2000);
      if (!t || !b) throw refuse(400, 'invalid', 'a title and a message are required');
      let users = listUsers().filter(u => !u.disabled);
      if (audience === 'pros') { const ids = new Set((await db.query("select uid from mc_pros where status = 'approved'")).rows.map(r => r.uid)); users = users.filter(u => ids.has(u.id)); }
      for (const u of users) await api.notice(u.id, t, b);
      return { sent: users.length };
    },
    async removeUser(uid) {
      const files = (await db.query('select blob from mc_files where uid = $1', [uid])).rows;
      for (const f of files) await delBlob(f.blob);
      await db.query('delete from mc_files where uid = $1', [uid]);
      await db.query("update mc_messages set body = '', files = '[]', deleted_at = coalesce(deleted_at, now()) where sender = $1", [uid]);
      await db.query("update mc_clients set status = 'ended', ended_at = now() where (pro_uid = $1 or client_uid = $1) and status = 'active'", [uid]);
      await db.query('delete from mc_members where uid = $1', [uid]);
      await db.query('delete from mc_threads t where not exists (select 1 from mc_members m where m.thread_id = t.id)');
      await db.query('delete from mc_invites where uid = $1', [uid]);
      await db.query('delete from mc_blocks where uid = $1 or blocked = $1', [uid]);
      await db.query('delete from mc_clients where pro_uid = $1 or client_uid = $1', [uid]);
      await db.query('delete from mc_pros where uid = $1', [uid]);
      await db.query('delete from mc_reports where reporter = $1', [uid]);
    },
  };

  async function openInvite(raw) {
    const code = String(raw || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
    const i = (await db.query('select * from mc_invites where code = $1', [code])).rows[0];
    if (!i || new Date(i.expires_at).getTime() < now()) throw refuse(404, 'code', 'this code is not valid');
    if (i.used_by) throw refuse(410, 'used', 'this code has been used');
    return i;
  }
  async function careRel(pro, client) {
    if ((await proOf(pro))?.status !== 'approved') throw refuse(403, 'not-pro', 'only an approved trainer or dietitian can do this');
    const rel = (await db.query("select * from mc_clients where pro_uid = $1 and client_uid = $2 and status = 'active'", [pro, client])).rows[0];
    if (!rel) throw refuse(404, 'not-found', 'no such client');
    return rel;
  }
  return api;
}
