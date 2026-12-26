// /api/agent: the coach agent's routes (gmygym). Handed the server's helpers like the other
// route modules. Absent unless the server has a database (DATABASE_URL) and the Coach has an
// OpenAI key: then every route answers, the webhooks too.
//
//   GET  /api/agent/status            what this account has: on, paid, channels, profile
//   GET  /api/agent/messages          the one conversation, newest last (?before=id)
//   POST /api/agent/messages          a message from the app { text, images: [data URL] } (answered async)
//   GET  /api/agent/attachment        one image of the conversation (?id=)
//   PUT  /api/agent/profile           display name, preferred channel, permissions
//   PUT  /api/agent/profile/photo     the profile photo { image: data URL }; GET reads it back
//   POST /api/agent/link              a one-time code and link for Telegram or WhatsApp
//   POST /api/agent/unlink            forget a channel
//   POST /api/agent/telegram          Telegram's webhook
//   GET|POST /api/agent/whatsapp      Meta's webhook (verify, messages)
//   POST /api/agent/whatsapp/inbound  Twilio: a WhatsApp message to the business number
//   POST /api/agent/whatsapp/status   Twilio: what became of a message we sent
//   POST /api/agent/whatsapp/fallback Twilio: the inbound webhook failed or was slow
//   POST /api/admin/agent/whatsapp/forget  an admin removes what is kept about a number
//   GET  /api/admin/agent/usage       what the agent cost, per account, this month and all time
import { makeLinkCode, linkUrl, linkCodeOf, parseTelegram, telegramClient, parseWhatsApp, whatsappClient, whatsappSigned } from './channels.js';
import { twilioClient, twilioWebhooks, pgStore, insideWindow, digitsOf, WhatsAppError } from './twilio.js';
import { permissionsOf } from './tools.js';
import { accessOf } from './access.js';
import { MEAL_SLOTS } from '../coach/core/nutrition.js';
import { cleanHealthDays, saveHealthDays, deleteHealthDays } from './health.js';
import { forgetPerson } from './db.js';

const CHANNELS = ['app', 'telegram', 'whatsapp'];
const IMAGE = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/;
const MAX_IMAGE = 3 * 1024 * 1024;

export function decodeImage(url) {
  const m = IMAGE.exec(String(url || ''));
  if (!m) return null;
  const bytes = Buffer.from(m[2], 'base64');
  return bytes.length && bytes.length <= MAX_IMAGE ? { mime: m[1], bytes } : null;
}

const rawBody = req => new Promise((resolve, reject) => {
  const chunks = []; let n = 0;
  req.on('data', d => { n += d.length; if (n <= 2 * 1024 * 1024) chunks.push(d); });
  req.on('end', () => resolve(Buffer.concat(chunks)));
  req.on('error', reject);
});

export function agentRoutes({ json, readBody, readSession, isPaid, isAdmin, agent, db, channels, userById, aiAllowed = () => true, canUse = () => true, credits = null, sendPush = () => {}, fetchImpl = fetch, log = console }) {
  const tg = channels.telegram ? telegramClient(channels.telegram, fetchImpl) : null;
  // WhatsApp through Twilio when it is set up (twilio.js), else through Meta's API (channels.js).
  const twCfg = channels.twilio || null;
  const waStore = twCfg ? (channels.waStore || pgStore(db)) : null;
  const tw = twCfg ? twilioClient(twCfg, { store: waStore, fetchImpl, log }) : null;
  const meta = !tw && channels.whatsapp ? whatsappClient(channels.whatsapp, fetchImpl) : null;
  const wa = tw ? { send: (to, text) => tw.sendText(to, text) } : meta;
  // Turkish for a Turkish number, English otherwise: the language of a template and of STOP's answer.
  const langOf = n => (String(n).startsWith('90') ? 'tr' : 'en');
  const busy = new Map();             // uid -> the coach answering right now
  let lastTrim = 0;

  const guard = (req, res) => {
    const user = readSession(req);
    if (!user) { json(res, 401, { error: 'not signed in' }); return null; }
    if (!isPaid(user)) { json(res, 402, { error: 'the AI coach is part of the paid plan', code: 'paid' }); return null; }
    // The person's own go-ahead (Settings → AI Settings), checked here and on every channel below.
    if (!aiAllowed(user.id)) { json(res, 403, { error: 'AI is switched off for this account', code: 'consent' }); return null; }
    return user;
  };
  const PAID_ONLY = 'Your coach chat is part of the gmygym paid plan. Payments are coming soon.';
  const AI_OFF = 'AI is switched off for your account, so I cannot read or answer this. You can turn it on in gmygym under Settings, AI Settings.';
  const NO_CREDITS = 'You are out of AI credits for now. They come back with your next month, or you can add more in gmygym under Membership.';
  // A message costs credits on a server that counts them (billing/billing.js): one, or more with a photo.
  const pay = async (user, images) => {
    if (!canUse(user, 'chat') || (images?.length && !canUse(user, 'photos'))) return { ok: false, code: 'feature' };
    if (!credits) return { ok: true };
    const kind = images && images.length ? 'chat_photo' : 'chat';
    const can = credits.canSpend(user, kind);
    if (!can.ok) return can;
    return credits.spend(user, kind, 'chat').catch(e => { log.error('credits', e.message); return { ok: true }; });
  };

  // An answer from the agent, through the channel the question came from.
  async function answer(uid, channel, text, images, sendBack, tz = null, wanted = null, context = null) {
    if (!aiAllowed(uid)) { if (sendBack) await sendBack(AI_OFF).catch(() => {}); return null; }
    const coach = agent.coachOf ? agent.coachOf(uid, wanted) : wanted;
    busy.set(uid, coach);
    try {
      const r = await agent.handleMessage({ uid, channel, text, images, tz, coach, context });
      if (sendBack) await sendBack(r.reply).catch(e => log.error('agent send', channel, e.message));
      return r;
    } catch (e) {
      log.error('agent turn', uid, e.message);
      const sorry = 'Sorry, I could not answer just now. Try again in a minute.';
      await agent.note(uid, channel, sorry).catch(() => {});
      if (sendBack) await sendBack(sorry).catch(() => {});
      return null;
    } finally { busy.delete(uid); }
  }

  /**
   * A message the coach starts, on WhatsApp through Twilio. Inside the 24-hour window it goes as it
   * is. Outside it, a reminder goes as the reminder template, and anything else is kept back
   * behind the "your coach has a message" template, to go once the person answers. False when
   * nothing could go (they sent STOP, or no template is set up): the app takes it instead.
   */
  async function whatsappDeliver(p, uid, text, { kind = 'message', raw = text } = {}) {
    const n = p.whatsapp_number, lang = langOf(n);
    const person = await waStore.person(n);
    if (person?.opted_out) return false;
    if (insideWindow(person?.last_inbound_at)) { await tw.sendText(n, text, { proactive: true }); return true; }
    const first = String(p.display_name || userById(uid)?.name || '').trim().split(/\s+/)[0] || (lang === 'tr' ? 'merhaba' : 'there');
    const reminder = twCfg.templates.reminder[lang] || twCfg.templates.reminder.en;
    if (kind === 'reminder' && reminder) { await tw.sendTemplate(n, reminder, { 1: first, 2: raw }, { proactive: true }); return true; }
    const waiting = twCfg.templates.waiting[lang] || twCfg.templates.waiting.en;
    if (!waiting) return false;
    await waStore.hold(n, text);
    await tw.sendTemplate(n, waiting, { 1: first }, { proactive: true });
    return true;
  }

  /** Sends `text` to `uid` where they want it (a reminder going off), and keeps it in the conversation. */
  async function deliver(uid, text, opts = {}) {
    const p = await agent.profile(uid);
    const want = p.preferred_channel;
    let via = 'app';
    try {
      if (want === 'telegram' && tg && p.telegram_chat_id) { await tg.send(p.telegram_chat_id, text); via = 'telegram'; }
      else if (want === 'whatsapp' && tw && p.whatsapp_number) { if (await whatsappDeliver(p, uid, text, opts)) via = 'whatsapp'; }
      else if (want === 'whatsapp' && wa && p.whatsapp_number) { await wa.send(p.whatsapp_number, text); via = 'whatsapp'; }
    } catch (e) { log.error('agent deliver', want, e.code || e.message); }
    // In the app (and its notifications) when no outside channel took it, or it failed.
    if (via === 'app') sendPush(uid, { title: 'gmygym coach', body: String(text).slice(0, 180), tag: 'coach-message', url: '/coach/chat' });
    await agent.note(uid, via, text);
    return via;
  }

  /**
   * One message from WhatsApp, whichever provider brought it: a link code, or a turn for the coach.
   * `images` fetches the pictures only once the account may spend on them.
   */
  async function whatsappTurn({ from, text, code, hasMedia = false, images = async () => [], send }) {
    if (code) {
      const r = await db.query('delete from agent_link_codes where code = $1 and kind = $2 and expires_at > now() returning uid', [code, 'whatsapp']);
      if (!r.rowCount) return send('That code has expired. Make a new one on your gmygym profile.').catch(() => {});
      const uid = r.rows[0].uid;
      await agent.profile(uid);
      await db.query('update agent_profiles set whatsapp_number = null where whatsapp_number = $1', [from]);
      await db.query("update agent_profiles set whatsapp_number = $2, whatsapp_verified_at = now(), preferred_channel = case when preferred_channel = 'app' then 'whatsapp' else preferred_channel end where uid = $1", [uid, from]);
      return answer(uid, 'whatsapp', 'I just connected WhatsApp. Say hello and tell me in one line what you can help me with.', [], send);
    }
    const p = (await db.query('select uid from agent_profiles where whatsapp_number = $1', [from])).rows[0];
    if (!p) return send('This number is not linked yet. Open gmygym, go to your profile and tap "Connect WhatsApp".').catch(() => {});
    const user = userById(p.uid);
    if (!user || user.disabled) return;
    if (!isPaid(user)) return send(PAID_ONLY).catch(() => {});
    if (!aiAllowed(p.uid)) return send(AI_OFF).catch(() => {});
    if (!text && !hasMedia) return send('I can read text and photos here. Send me a message or a picture.').catch(() => {});
    const imgs = await images();
    if (!(await pay(user, imgs)).ok) return send(NO_CREDITS).catch(() => {});
    return answer(p.uid, 'whatsapp', text, imgs, send);
  }

  /** The app's hook for a message that came through Twilio (twilio.js twilioWebhooks). */
  async function onIncomingMessage(m) {
    const from = m.waId;
    const send = t => tw.sendText(from, t);
    // What a closed window kept back goes first, now that the person has written again.
    const held = await waStore.takeHeld(from);
    for (const h of held) await send(h).catch(e => log.error('whatsapp held', e.code || e.message));
    // A template's button (Show message, Thanks) asks for nothing more of the coach.
    if (m.buttonPayload) return;
    if (twCfg.echo) return echo(m);
    let text = m.body.trim();
    const code = linkCodeOf(text);
    if (code) text = '';
    if (m.location) text = (text ? text + '\n' : '') + `📍 ${[m.location.label, m.location.address].filter(Boolean).join(', ')} (${m.location.latitude}, ${m.location.longitude})`.replace('📍  (', '📍 (');
    const pics = m.media.filter(x => /^image\/(jpeg|png|webp)$/.test(x.contentType)).slice(0, 4);
    return whatsappTurn({ from, text, code, hasMedia: pics.length > 0, send,
      images: async () => (await Promise.all(pics.map(x => tw.download(x.url).catch(e => { log.error('whatsapp media', e.code || e.message); return null; })))).filter(Boolean) });
  }

  /**
   * TWILIO_WHATSAPP_ECHO=1, for trying the channel: the message comes back, "image" brings a
   * picture, "template" the coach-waiting template. No account, plan or credits involved.
   */
  async function echo(m) {
    const word = m.body.trim().toLowerCase();
    if (word === 'image' && twCfg.base) return tw.sendMedia(m.waId, 'A picture back.', [twCfg.base + '/welcome/og-image.png']);
    if (word === 'template') return tw.sendTemplate(m.waId, twCfg.templates.waiting[langOf(m.waId)] || twCfg.templates.waiting.en, { 1: m.profileName || 'there' });
    const extra = [m.media.length ? `${m.media.length} attachment(s): ${m.media.map(x => x.contentType).join(', ')}` : '',
      m.location ? `location ${m.location.latitude}, ${m.location.longitude}` : ''].filter(Boolean).join('; ');
    return tw.sendText(m.waId, 'Echo: ' + (m.body || '(no text)') + (extra ? ' [' + extra + ']' : ''));
  }

  const twHooks = tw ? twilioWebhooks(twCfg, {
    store: waStore, log, onIncomingMessage,
    // STOP or DUR: no reminders or coach messages here any more; START or BAŞLA: back on.
    onStopped: async (m, stopped) => {
      const tr = langOf(m.waId) === 'tr';
      const text = stopped
        ? (tr ? 'gmygym koçundan artık buraya hatırlatma ya da mesaj gelmeyecek. Yeniden açmak için BAŞLA yaz.' : 'You will get no more reminders or messages from your gmygym coach here. Send START to turn them back on.')
        : (tr ? 'gmygym koçunun mesajları yeniden açık.' : 'Messages from your gmygym coach are back on.');
      await tw.sendText(m.waId, text);
    },
    // A message that came too late for the window: kept back behind the coach-waiting template.
    onOutsideWindow: async ({ sid, waNumber }) => {
      await waStore.holdSid(sid);
      const waiting = twCfg.templates.waiting[langOf(waNumber)] || twCfg.templates.waiting.en;
      const prof = (await db.query('select uid, display_name from agent_profiles where whatsapp_number = $1', [waNumber])).rows[0];
      if (!waiting || !prof) return;
      const first = String(prof.display_name || userById(prof.uid)?.name || '').trim().split(/\s+/)[0] || 'there';
      await tw.sendTemplate(waNumber, waiting, { 1: first }, { proactive: true }).catch(e => { if (!(e instanceof WhatsAppError)) throw e; });
    },
  }) : null;

  /** Everything kept about an account's WhatsApp number (its unlink, its deletion). */
  async function forgetWhatsApp(uid) {
    const p = (await db.query('select whatsapp_number from agent_profiles where uid = $1', [uid])).rows[0];
    if (!p?.whatsapp_number) return;
    if (waStore) await waStore.forget(p.whatsapp_number);
    await db.query('update agent_profiles set whatsapp_number = null, whatsapp_verified_at = null where uid = $1', [uid]);
  }

  // A comment written on a meal reminder says which meal it is about.
  const mealContext = c => (c?.type === 'meal' && /^\d{4}-\d{2}-\d{2}$/.test(String(c.date)) && MEAL_SLOTS.includes(c.slot) ? { type: 'meal', date: c.date, slot: c.slot } : null);
  async function profileOut(uid) {
    const p = await agent.profile(uid);
    return {
      displayName: p.display_name || '', hasPhoto: !!p.has_photo, preferredChannel: CHANNELS.includes(p.preferred_channel) ? p.preferred_channel : 'app',
      permissions: permissionsOf(p.permissions),
      access: accessOf(p.access),
      telegram: p.telegram_chat_id ? { linked: true, username: p.telegram_username || null } : { linked: false },
      whatsapp: p.whatsapp_number ? { linked: true, number: '+' + p.whatsapp_number.slice(0, -4).replace(/./g, '•') + p.whatsapp_number.slice(-4) } : { linked: false },
    };
  }

  return {
    routes: {
      'GET /api/agent/status': async (req, res) => {
        const user = readSession(req);
        if (!user) return json(res, 401, { error: 'not signed in' });
        json(res, 200, {
          on: true, paid: isPaid(user),
          channels: { telegram: tg ? { available: true, bot: channels.telegram.username || null } : { available: false }, whatsapp: wa ? { available: true } : { available: false } },
          profile: await profileOut(user.id),
        });
      },
      'GET /api/agent/messages': async (req, res) => {
        const user = guard(req, res); if (!user) return;
        const p = new URL(req.url, 'http://x').searchParams;
        const before = Number(p.get('before')) || null;
        const wanted = new URL(req.url, 'http://x').searchParams.get('coach');
        const coach = agent.coachOf ? agent.coachOf(user.id, wanted) : wanted;
        const here = busy.has(user.id) && busy.get(user.id) === coach;
        json(res, 200, { coach, messages: await agent.messages(user.id, { before, coach }), thinking: here, steps: here ? agent.progress?.(user.id) || [] : [] });
      },
      // A restaurant's menu: its QR link, photos or a PDF. Read, then picked from for the next meal.
      'POST /api/agent/menu': async (req, res) => {
        const user = guard(req, res); if (!user) return;
        if (!canUse(user, 'menu_picks')) return json(res, 403, { error: 'this is off for your account or not in your plan', code: 'feature' });
        const body = await readBody(req);
        const url = typeof body.url === 'string' ? body.url.trim().slice(0, 2048) : '';
        const images = (Array.isArray(body.images) ? body.images : []).slice(0, 4).map(decodeImage).filter(Boolean);
        const pdfMatch = /^data:application\/pdf;base64,([A-Za-z0-9+/=]+)$/.exec(String(body.pdf || ''));
        const pdf = pdfMatch ? Buffer.from(pdfMatch[1], 'base64') : null;
        if (!url && !images.length && !pdf) return json(res, 400, { error: 'a link, a photo or a PDF of the menu is required', code: 'empty' });
        if (url && !/^https?:\/\//i.test(url)) return json(res, 400, { error: 'that is not a web link', code: 'bad-link' });
        if (credits) { const can = credits.canSpend(user, 'menu'); if (!can.ok) return json(res, 402, { error: 'you are out of AI credits for now', code: can.code || 'credits' }); }
        try {
          const r = await agent.menuPicks(user.id, { url: url || null, images, pdf, slot: typeof body.slot === 'string' ? body.slot : null, date: body.date, now: body.now });
          if (credits) await credits.spend(user, 'menu', 'menu').catch(e => log.error('credits', e.message));
          json(res, 200, r);
        } catch (e) {
          const code = e.code === 'no-dishes' ? 'no-dishes' : e.code === 'blocked' ? 'blocked' : e.code === 'too-large' ? 'too-large' : 'unreadable';
          log.error('menu', code, String(e.message).slice(0, 200));
          json(res, 422, { error: String(e.message || 'the menu could not be read').slice(0, 200), code });
        }
      },
      'POST /api/agent/messages': async (req, res) => {
        const user = guard(req, res); if (!user) return;
        const body = await readBody(req);
        const text = typeof body.text === 'string' ? body.text.trim().slice(0, 4000) : '';
        const images = (Array.isArray(body.images) ? body.images : []).slice(0, 4).map(decodeImage).filter(Boolean);
        if (!text && !images.length) return json(res, 400, { error: 'a message or a photo is required', code: 'empty' });
        if (busy.has(user.id)) return json(res, 409, { error: 'the coach is still answering', code: 'busy' });
        const paid = await pay(user, images);
        if (paid.code === 'feature') return json(res, 403, { error: 'this is off for your account or not in your plan', code: 'feature' });
        if (!paid.ok) return json(res, 402, { error: 'you are out of AI credits for now', code: paid.code || 'credits', cost: paid.cost, balance: paid.balance });
        answer(user.id, 'app', text, images, null, typeof body.tz === 'string' ? body.tz : null, typeof body.coach === 'string' ? body.coach : null, mealContext(body.context));
        json(res, 202, { ok: true });
      },
      'GET /api/agent/attachment': async (req, res) => {
        const user = guard(req, res); if (!user) return;
        const id = Number(new URL(req.url, 'http://x').searchParams.get('id'));
        const r = await db.query('select mime, bytes from agent_attachments where id = $1 and uid = $2', [id, user.id]);
        if (!r.rowCount) return json(res, 404, { error: 'not found' });
        res.writeHead(200, { 'content-type': r.rows[0].mime, 'cache-control': 'private, max-age=86400', 'x-content-type-options': 'nosniff' });
        res.end(r.rows[0].bytes);
      },
      'PUT /api/agent/profile': async (req, res) => {
        const user = readSession(req);
        if (!user) return json(res, 401, { error: 'not signed in' });
        const body = await readBody(req);
        await agent.profile(user.id);
        const perms = permissionsOf(body.permissions);
        await db.query('update agent_profiles set display_name = $2, preferred_channel = $3, permissions = $4, updated_at = now() where uid = $1', [
          user.id, typeof body.displayName === 'string' ? body.displayName.trim().slice(0, 60) : null,
          CHANNELS.includes(body.preferredChannel) ? body.preferredChannel : 'app',
          JSON.stringify(perms),
        ]);
        if (body.access && typeof body.access === 'object') await db.query('update agent_profiles set access = $2 where uid = $1', [user.id, JSON.stringify(accessOf(body.access))]);
        // Switched off: what the phone sent goes at once, not at some later clean-up.
        if (!perms.appleHealth) await deleteHealthDays(db, user.id);
        json(res, 200, { profile: await profileOut(user.id) });
      },
      // The shared plan's saved versions, and taking it back to one. Signed in is enough: undoing a
      // change must work without credits or AI, and nothing here calls a model.
      'GET /api/agent/plan/history': async (req, res) => {
        const user = readSession(req);
        if (!user) return json(res, 401, { error: 'not signed in' });
        json(res, 200, { versions: await agent.planHistory(user.id) });
      },
      'POST /api/agent/plan/restore': async (req, res) => {
        const user = readSession(req);
        if (!user) return json(res, 401, { error: 'not signed in' });
        const body = await readBody(req);
        if (!Number.isInteger(body.version)) return json(res, 400, { error: 'a version is required' });
        if (busy.has(user.id)) return json(res, 409, { error: 'the coach is still answering', code: 'busy' });
        const v = await agent.restorePlan(user.id, body.version, body.domain === 'nutrition' ? 'nutrition' : 'training');
        if (!v) return json(res, 404, { error: 'no such version' });
        json(res, 200, { version: v.version });
      },
      // Accept, reject or revert a card in a chat. Like undo, this needs no AI and no credits.
      'POST /api/agent/cards/decide': async (req, res) => {
        const user = readSession(req);
        if (!user) return json(res, 401, { error: 'not signed in' });
        const body = await readBody(req);
        if (!Number.isInteger(body.id)) return json(res, 400, { error: 'a card is required' });
        if (busy.has(user.id)) return json(res, 409, { error: 'the coach is still answering', code: 'busy' });
        const r = await agent.cards.decide(user.id, body.id, body.decision, { pick: body.pick });
        if (r.error) return json(res, r.code || 400, { error: r.error });
        json(res, 200, r);
      },
      // Everything coaches looked at or did, and flagging a look as unnecessary.
      'GET /api/agent/activity': async (req, res) => {
        const user = readSession(req);
        if (!user) return json(res, 401, { error: 'not signed in' });
        const q = new URL(req.url, 'http://x').searchParams;
        json(res, 200, { actions: await agent.activity(user.id, { coach: q.get('coach') || null, before: Number(q.get('before')) || null }) });
      },
      'POST /api/agent/activity/report': async (req, res) => {
        const user = readSession(req);
        if (!user) return json(res, 401, { error: 'not signed in' });
        const body = await readBody(req);
        if (!Number.isInteger(body.id)) return json(res, 400, { error: 'an action is required' });
        if (!await agent.reportAction(user.id, body.id, body.reported !== false, body.reason)) return json(res, 404, { error: 'not found' });
        json(res, 200, { ok: true });
      },
      // The phone's daily Apple Health totals, only with the person's switch on (agent/health.js).
      'PUT /api/agent/health': async (req, res) => {
        const user = guard(req, res); if (!user) return;
        const body = await readBody(req);
        if (!canUse(user, 'apple_health')) return json(res, 403, { error: 'this is off for your account or not in your plan', code: 'feature' });
        const p = await agent.profile(user.id);
        if (!permissionsOf(p.permissions).appleHealth) return json(res, 403, { error: 'Apple Health is not switched on for the coach', code: 'health-off' });
        json(res, 200, { saved: await saveHealthDays(db, user.id, cleanHealthDays(body.days)) });
      },
      'PUT /api/agent/profile/photo': async (req, res) => {
        const user = readSession(req);
        if (!user) return json(res, 401, { error: 'not signed in' });
        const body = await readBody(req);
        await agent.profile(user.id);
        if (body.image === null) { await db.query('update agent_profiles set photo = null, photo_type = null where uid = $1', [user.id]); return json(res, 200, { ok: true }); }
        const img = decodeImage(body.image);
        if (!img || img.bytes.length > 1024 * 1024) return json(res, 400, { error: 'a JPEG, PNG or WebP photo of at most 1 MB', code: 'image' });
        await db.query('update agent_profiles set photo = $2, photo_type = $3, updated_at = now() where uid = $1', [user.id, img.bytes, img.mime]);
        json(res, 200, { ok: true });
      },
      'GET /api/agent/profile/photo': async (req, res) => {
        const user = readSession(req);
        if (!user) return json(res, 401, { error: 'not signed in' });
        const r = await db.query('select photo, photo_type from agent_profiles where uid = $1 and photo is not null', [user.id]);
        if (!r.rowCount) return json(res, 404, { error: 'no photo' });
        res.writeHead(200, { 'content-type': r.rows[0].photo_type, 'cache-control': 'private, no-cache', 'x-content-type-options': 'nosniff' });
        res.end(r.rows[0].photo);
      },
      'POST /api/agent/link': async (req, res) => {
        const user = guard(req, res); if (!user) return;
        const body = await readBody(req);
        const kind = body.kind === 'whatsapp' ? 'whatsapp' : 'telegram';
        if ((kind === 'telegram' && !tg) || (kind === 'whatsapp' && !wa)) return json(res, 404, { error: kind + ' is not set up on this server', code: 'off' });
        const code = makeLinkCode();
        await db.query('delete from agent_link_codes where uid = $1 and kind = $2', [user.id, kind]);
        await db.query("insert into agent_link_codes (code, uid, kind, expires_at) values ($1, $2, $3, now() + interval '30 minutes')", [code, user.id, kind]);
        json(res, 200, { code, url: linkUrl(kind, code, channels), expiresIn: 1800 });
      },
      'POST /api/agent/unlink': async (req, res) => {
        const user = readSession(req);
        if (!user) return json(res, 401, { error: 'not signed in' });
        const body = await readBody(req);
        if (body.kind === 'whatsapp') await forgetWhatsApp(user.id);
        if (body.kind === 'whatsapp') await db.query("update agent_profiles set whatsapp_number = null, whatsapp_verified_at = null, preferred_channel = case when preferred_channel = 'whatsapp' then 'app' else preferred_channel end where uid = $1", [user.id]);
        else await db.query("update agent_profiles set telegram_chat_id = null, telegram_username = null, preferred_channel = case when preferred_channel = 'telegram' then 'app' else preferred_channel end where uid = $1", [user.id]);
        json(res, 200, { profile: await profileOut(user.id) });
      },

      // Telegram's updates. Answered 200 at once (Telegram retries otherwise); the turn runs after.
      'POST /api/agent/telegram': async (req, res) => {
        if (!tg || req.headers['x-telegram-bot-api-secret-token'] !== channels.telegram.secret) return json(res, 403, { error: 'forbidden' });
        const u = parseTelegram(await readBody(req));
        json(res, 200, { ok: true });
        if (!u) return;
        if (u.start) {
          if (!u.code) return tg.send(u.chatId, 'Hi! Open gmygym, go to your profile and tap "Connect Telegram" to link this chat to your coach.').catch(() => {});
          const r = await db.query('delete from agent_link_codes where code = $1 and kind = $2 and expires_at > now() returning uid', [u.code, 'telegram']);
          if (!r.rowCount) return tg.send(u.chatId, 'That code has expired. Make a new one on your gmygym profile.').catch(() => {});
          const uid = r.rows[0].uid;
          await agent.profile(uid);
          await db.query('update agent_profiles set telegram_chat_id = null where telegram_chat_id = $1', [u.chatId]);
          await db.query("update agent_profiles set telegram_chat_id = $2, telegram_username = $3, preferred_channel = case when preferred_channel = 'app' then 'telegram' else preferred_channel end where uid = $1", [uid, u.chatId, u.username]);
          return answer(uid, 'telegram', 'I just connected Telegram. Say hello and tell me in one line what you can help me with.', [], t => tg.send(u.chatId, t));
        }
        const p = (await db.query('select uid from agent_profiles where telegram_chat_id = $1', [u.chatId])).rows[0];
        if (!p) return tg.send(u.chatId, 'This chat is not linked yet. Open gmygym, go to your profile and tap "Connect Telegram".').catch(() => {});
        const user = userById(p.uid);
        if (!user || user.disabled) return;
        if (!isPaid(user)) return tg.send(u.chatId, PAID_ONLY).catch(() => {});
        if (!aiAllowed(p.uid)) return tg.send(u.chatId, AI_OFF).catch(() => {});
        tg.typing(u.chatId);
        const images = u.photo ? [await tg.download(u.photo).catch(() => null)].filter(Boolean) : [];
        if (!(await pay(user, images)).ok) return tg.send(u.chatId, NO_CREDITS).catch(() => {});
        answer(p.uid, 'telegram', u.text, images, t => tg.send(u.chatId, t));
      },

      // Meta's subscription check.
      'GET /api/agent/whatsapp': async (req, res) => {
        const q = new URL(req.url, 'http://x').searchParams;
        if (!wa || q.get('hub.mode') !== 'subscribe' || !wa || q.get('hub.verify_token') !== channels.whatsapp.verifyToken || !channels.whatsapp.verifyToken) return json(res, 403, { error: 'forbidden' });
        res.writeHead(200, { 'content-type': 'text/plain' });
        res.end(String(q.get('hub.challenge') || ''));
      },
      'POST /api/agent/whatsapp': async (req, res) => {
        if (!meta) return json(res, 404, { error: 'not found' });
        const raw = await rawBody(req);
        if (!whatsappSigned(raw, req.headers['x-hub-signature-256'], channels.whatsapp.appSecret)) return json(res, 403, { error: 'forbidden' });
        let body; try { body = JSON.parse(raw.toString('utf8')); } catch { return json(res, 400, { error: 'bad json' }); }
        json(res, 200, { ok: true });
        for (const m of parseWhatsApp(body)) {
          await whatsappTurn({ from: m.from, text: m.text, code: m.code, hasMedia: !!m.image, send: t => meta.send(m.from, t),
            images: async () => (m.image ? [await meta.download(m.image).catch(() => null)].filter(Boolean) : []) });
        }
      },

      // Twilio's three webhooks (twilio.js). Each is checked against X-Twilio-Signature for the
      // address Twilio called, answered at once with an empty TwiML, and worked on after.
      'POST /api/agent/whatsapp/inbound': async (req, res) => {
        if (!twHooks) return json(res, 404, { error: 'not found' });
        const raw = await rawBody(req);
        twHooks.inbound(req.url, raw, req.headers['x-twilio-signature'], res).catch(e => log.error('whatsapp inbound', e.message));
      },
      'POST /api/agent/whatsapp/status': async (req, res) => {
        if (!twHooks) return json(res, 404, { error: 'not found' });
        const raw = await rawBody(req);
        twHooks.status(req.url, raw, req.headers['x-twilio-signature'], res).catch(e => log.error('whatsapp status', e.message));
      },
      'POST /api/agent/whatsapp/fallback': async (req, res) => {
        if (!twHooks) return json(res, 404, { error: 'not found' });
        const raw = await rawBody(req);
        twHooks.fallback(req.url, raw, req.headers['x-twilio-signature'], res).catch(e => log.error('whatsapp fallback', e.message));
      },
      // A request to remove what is kept about a WhatsApp number, from someone who may have no
      // account: its messages, its STOP, and its link to any account.
      'POST /api/admin/agent/whatsapp/forget': async (req, res) => {
        const user = readSession(req);
        if (!user || !isAdmin(user)) return json(res, 403, { error: 'forbidden' });
        const n = digitsOf((await readBody(req)).number);
        if (n.length < 8) return json(res, 400, { error: 'a phone number with its country code', code: 'number' });
        if (waStore) await waStore.forget(n);
        const r = await db.query("update agent_profiles set whatsapp_number = null, whatsapp_verified_at = null, preferred_channel = case when preferred_channel = 'whatsapp' then 'app' else preferred_channel end where whatsapp_number = $1", [n]);
        json(res, 200, { ok: true, unlinked: r.rowCount });
      },

      'GET /api/admin/agent/usage': async (req, res) => {
        const user = readSession(req);
        if (!user || !isAdmin(user)) return json(res, 403, { error: 'forbidden' });
        const r = await db.query(`select uid, kind, model,
            sum(input_tokens)::bigint as input, sum(cached_tokens)::bigint as cached, sum(output_tokens)::bigint as output,
            sum(cost_usd)::float as usd, count(*)::int as calls,
            sum(case when created_at >= date_trunc('month', now()) then cost_usd else 0 end)::float as usd_month
          from agent_usage group by uid, kind, model order by usd desc limit 500`);
        json(res, 200, { rows: r.rows.map(x => ({ ...x, name: userById(x.uid)?.name || null })) });
      },
    },
    deliver,
    forgetWhatsApp,
    forgetHealth: uid => deleteHealthDays(db, uid),
    forgetPlan: uid => agent.forgetPlan(uid),
    forgetChats: uid => forgetPerson(db, uid),
    /** Sends the reminders that are due, once each; a repeating one is set again. */
    async remindersTick() {
      if (waStore && Date.now() - lastTrim > 6 * 3600e3) { lastTrim = Date.now(); waStore.trim().catch(e => log.error('whatsapp trim', e.message)); }
      const due = (await db.query("select * from agent_reminders where sent_at is null and not cancelled and due_at <= now() order by due_at limit 50")).rows;
      for (const r of due) {
        const user = userById(r.uid);
        await db.query('update agent_reminders set sent_at = now() where id = $1', [r.id]);
        if (!user || user.disabled) continue;
        const via = !aiAllowed(r.uid) || !canUse(user, 'reminders') ? null : await deliver(r.uid, '⏰ ' + r.text, { kind: 'reminder', raw: r.text }).catch(e => { log.error('reminder', e.message); return null; });
        if (via) await db.query('update agent_reminders set channel = $2 where id = $1', [r.id, via]);
        if (r.repeat === 'daily' || r.repeat === 'weekly') {
          await db.query("insert into agent_reminders (uid, text, due_at, repeat) values ($1, $2, $3::timestamptz + ($4 || ' days')::interval, $5)", [r.uid, r.text, r.due_at, r.repeat === 'daily' ? '1' : '7', r.repeat]);
        }
      }
      return due.length;
    },
    /** Sends today's surprises that are due: only to people who switched them on and may use the coach. */
    async surprisesTick() {
      let sent = 0;
      for (const { uid, date } of await agent.surprisesDue()) {
        const user = userById(uid);
        if (!user || user.disabled || !isPaid(user) || !aiAllowed(uid) || !canUse(user, 'surprises') || busy.has(uid)) continue;
        const text = await agent.surprise(uid, date).catch(e => { log.error('surprise', e.message); return null; });
        if (text) { await deliver(uid, text, { kind: 'surprise' }).catch(e => log.error('surprise', e.message)); sent++; }
        if (sent >= 5) break;
      }
      return sent;
    },
    async setWebhook(origin) { if (tg) await tg.setWebhook(origin.replace(/\/+$/, '') + '/api/agent/telegram'); },
  };
}
