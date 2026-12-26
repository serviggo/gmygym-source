// WhatsApp through Twilio, for the coach agent (gmygym; docs/dev/WHATSAPP_TWILIO.md). Channel only:
// it checks Twilio's signature, reads an incoming message into one shape, downloads its media, and
// sends text, media and templates within WhatsApp's rules (the 24-hour window, opt-out, retries,
// one message at a time per person). What to answer is the app's business: routes.js hands each
// message to onIncomingMessage and calls the senders.
//
// No Twilio SDK: the API keeps to a few dependencies, the signature is one HMAC-SHA1 (the same
// rule Twilio's own validator follows) and sending is one form POST to the Messages API.
//
//   TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN          the account; the token also checks signatures
//   TWILIO_API_KEY_SID, TWILIO_API_KEY_SECRET      for the REST calls, in place of the token
//   TWILIO_MESSAGING_SERVICE_SID                   sends through the Messaging Service, or
//   TWILIO_WHATSAPP_FROM                           whatsapp:+1..., the sender itself
//   TWILIO_TEMPLATE_COACH_WAITING_EN / _TR         "your coach has a message", Content SIDs (HX...)
//   TWILIO_TEMPLATE_REMINDER_EN / _TR              "here is your reminder", Content SIDs
//   PUBLIC_BASE_URL (else ORIGIN)                  the address Twilio calls, as Twilio signs it
//   TWILIO_WHATSAPP_ECHO=1                         answers with an echo instead of the coach (testing)
import crypto from 'node:crypto';
import { split } from './channels.js';

export const WINDOW_MS = 24 * 60 * 60 * 1000;
// A minute short of the full 24 hours: a message sent at 23:59:58 may arrive after the window.
const WINDOW_MARGIN_MS = 60 * 1000;
export const CHUNK = 1500;
const MAX_MEDIA_BYTES = 5 * 1024 * 1024;
const OUTSIDE_WINDOW = 63016;

export function twilioConfig(env = process.env) {
  const accountSid = String(env.TWILIO_ACCOUNT_SID || '').trim();
  const authToken = String(env.TWILIO_AUTH_TOKEN || '').trim();
  const serviceSid = String(env.TWILIO_MESSAGING_SERVICE_SID || '').trim();
  const from = String(env.TWILIO_WHATSAPP_FROM || '').trim();
  // The token signs every webhook, so without it nothing that comes in could be trusted.
  if (!accountSid || !authToken || !(serviceSid || from)) return null;
  const tpl = name => ({ en: env[`TWILIO_TEMPLATE_${name}_EN`] || null, tr: env[`TWILIO_TEMPLATE_${name}_TR`] || null });
  return {
    accountSid, authToken, serviceSid, from,
    keySid: String(env.TWILIO_API_KEY_SID || '').trim(), keySecret: String(env.TWILIO_API_KEY_SECRET || '').trim(),
    number: from.replace(/[^0-9]/g, ''),
    base: String(env.PUBLIC_BASE_URL || env.ORIGIN || '').replace(/\/+$/, ''),
    templates: { waiting: tpl('COACH_WAITING'), reminder: tpl('REMINDER') },
    echo: /^(1|true|yes|on)$/i.test(env.TWILIO_WHATSAPP_ECHO || ''),
  };
}

/* ---------------- what comes in ---------------- */

/**
 * Twilio's X-Twilio-Signature for a form POST: HMAC-SHA1 with the auth token over the full URL it
 * called, followed by every parameter name and value sorted by name, in base64.
 */
export function twilioSignature(url, params, authToken) {
  const pairs = Object.entries(params || {}).flatMap(([k, v]) => (Array.isArray(v) ? v : [v]).map(x => [k, String(x ?? '')]));
  pairs.sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : a[1] < b[1] ? -1 : a[1] > b[1] ? 1 : 0));
  const data = url + pairs.map(([k, v]) => k + v).join('');
  return crypto.createHmac('sha1', authToken).update(Buffer.from(data, 'utf8')).digest('base64');
}

/** Whether Twilio signed this request. The URL is tried with and without its default port, as Twilio's own validator does. */
export function twilioSigned(url, params, header, authToken) {
  if (!authToken || !header) return false;
  const got = Buffer.from(String(header));
  const forms = new Set([url]);
  try {
    const u = new URL(url);
    const port = u.protocol === 'https:' ? '443' : '80';
    if (u.port) { u.port = ''; forms.add(u.toString()); } else { forms.add(u.toString().replace(u.host, u.hostname + ':' + port)); }
  } catch { /* not a URL: only the one form */ }
  for (const f of forms) {
    const want = Buffer.from(twilioSignature(f, params, authToken));
    if (want.length === got.length && crypto.timingSafeEqual(want, got)) return true;
  }
  return false;
}

/** A form body as an object (each name once: Twilio sends no repeated names to these webhooks). */
export const formParams = raw => Object.fromEntries(new URLSearchParams(Buffer.isBuffer(raw) ? raw.toString('utf8') : String(raw || '')));

export const digitsOf = s => String(s || '').replace(/^whatsapp:/, '').replace(/[^0-9]/g, '');

/** An incoming message as the app reads it. */
export function parseInbound(p, now = new Date()) {
  const n = Math.max(0, Math.min(Number(p.NumMedia) || 0, 10));
  const media = [];
  for (let i = 0; i < n; i++) if (p['MediaUrl' + i]) media.push({ url: p['MediaUrl' + i], contentType: p['MediaContentType' + i] || 'application/octet-stream' });
  const lat = Number(p.Latitude), lng = Number(p.Longitude);
  return {
    messageSid: p.MessageSid || p.SmsMessageSid || null,
    from: p.From || null,
    waId: p.WaId || digitsOf(p.From),
    profileName: p.ProfileName || null,
    to: p.To || null,
    body: String(p.Body || ''),
    media,
    location: p.Latitude != null && p.Longitude != null && Number.isFinite(lat) && Number.isFinite(lng)
      ? { latitude: lat, longitude: lng, address: p.Address || null, label: p.Label || null } : null,
    buttonPayload: p.ButtonPayload || null,
    buttonText: p.ButtonText || null,
    receivedAt: now.toISOString(),
  };
}

// STOP in English and DUR in Turkish (and their usual neighbours) stop every proactive message;
// START / BAŞLA turns them back on. A whole message of just the word, any case.
const STOP_WORDS = new Set(['stop', 'dur', 'unsubscribe', 'iptal', 'cancel', 'stopall']);
const START_WORDS = new Set(['start', 'başla', 'basla', 'unstop', 'subscribe']);
const word = s => String(s || '').trim().toLocaleLowerCase('tr').replace(/[.!]+$/, '');
export const isStop = s => STOP_WORDS.has(word(s)) || STOP_WORDS.has(word(s).replace(/ı/g, 'i'));
export const isStart = s => START_WORDS.has(word(s)) || START_WORDS.has(word(s).replace(/ı/g, 'i'));

/** Whether free-form messages may still go to a person whose last message came at `lastInbound`. */
export function insideWindow(lastInbound, now = Date.now()) {
  const t = lastInbound ? new Date(lastInbound).getTime() : NaN;
  return Number.isFinite(t) && now - t < WINDOW_MS - WINDOW_MARGIN_MS;
}

/** Text in pieces under the WhatsApp-friendly size, cut at a line or a space where it can be. */
export const chunks = (text, n = CHUNK) => split(text, n).filter(Boolean);

/* ---------------- what goes out ---------------- */

export class WhatsAppError extends Error {
  constructor(code, message, extra = {}) { super(message); this.code = code; Object.assign(this, extra); }
}

/**
 * The senders. `store` keeps the people and the messages (pgStore below, or memoryStore in
 * tests); `fetchImpl` and `sleep` are swapped in tests. Every send is to one number in digits
 * ("905551234567") or as "whatsapp:+90...".
 */
export function twilioClient(cfg, { store, fetchImpl = fetch, sleep = ms => new Promise(r => setTimeout(r, ms)), log = console, gapMs = cfg.gapMs ?? 1000 } = {}) {
  const user = cfg.keySid && cfg.keySecret ? cfg.keySid : cfg.accountSid;
  const pass = cfg.keySid && cfg.keySecret ? cfg.keySecret : cfg.authToken;
  const auth = 'Basic ' + Buffer.from(user + ':' + pass).toString('base64');
  const messagesUrl = `https://api.twilio.com/2010-04-01/Accounts/${cfg.accountSid}/Messages.json`;
  const statusUrl = cfg.base ? cfg.base + '/api/agent/whatsapp/status' : null;

  // One lane per person: their messages go out in order, a moment apart.
  const lanes = new Map();
  function inLane(to, fn) {
    const prev = lanes.get(to) || Promise.resolve();
    const run = prev.catch(() => {}).then(async () => { try { return await fn(); } finally { await sleep(gapMs); } });
    lanes.set(to, run);
    run.finally(() => { if (lanes.get(to) === run) lanes.delete(to); }).catch(() => {});
    return run;
  }

  // One POST, again after a pause on 429 and 5xx (at most four tries); any other refusal is final.
  async function post(form) {
    const body = new URLSearchParams(form);
    for (let attempt = 0; ; attempt++) {
      let r, j = {};
      try {
        r = await fetchImpl(messagesUrl, { method: 'POST', headers: { authorization: auth, 'content-type': 'application/x-www-form-urlencoded' }, body: body.toString() });
        j = await r.json().catch(() => ({}));
      } catch (e) {
        if (attempt < 3) { await sleep(500 * 2 ** attempt); continue; }
        throw new WhatsAppError('network', 'Twilio could not be reached');
      }
      if (r.ok) return j;
      if ((r.status === 429 || r.status >= 500) && attempt < 3) {
        const after = Number(r.headers?.get?.('retry-after'));
        await sleep(Number.isFinite(after) && after > 0 ? Math.min(after, 30) * 1000 : 500 * 2 ** attempt);
        continue;
      }
      // Twilio's message can carry the number; only its code goes on.
      throw new WhatsAppError(j.code === OUTSIDE_WINDOW ? 'outside-window' : 'twilio', 'Twilio refused the message (' + r.status + (j.code ? ', ' + j.code : '') + ')', { status: r.status, twilioCode: j.code || null });
    }
  }

  const base = to => ({
    To: 'whatsapp:+' + digitsOf(to),
    ...(cfg.serviceSid ? { MessagingServiceSid: cfg.serviceSid } : { From: cfg.from }),
    ...(statusUrl ? { StatusCallback: statusUrl } : {}),
  });

  async function guard(to, { proactive = false } = {}) {
    const p = await store.person(digitsOf(to));
    if (proactive && p?.opted_out) throw new WhatsAppError('opted-out', 'this person stopped proactive messages');
    if (!insideWindow(p?.last_inbound_at)) throw new WhatsAppError('outside-window', 'more than 24 hours since this person last wrote; only a template may go');
  }

  async function record(to, kind, body, media, j) {
    await store.outbound({ sid: j.sid, waNumber: digitsOf(to), kind, body, media, status: j.status || 'queued' }).catch(e => log.error('whatsapp store', e.message));
    return j.sid;
  }

  return {
    /** Free-form text, inside the 24-hour window only. In pieces under 1,500 characters, in order. */
    sendText: (to, body, opts = {}) => inLane(digitsOf(to), async () => {
      await guard(to, opts);
      const sids = [];
      for (const part of chunks(body)) sids.push(await record(to, 'text', part, [], await post({ ...base(to), Body: part })));
      return sids;
    }),
    /** Pictures (public https URLs) with an optional caption on the first, inside the window only. */
    sendMedia: (to, body, mediaUrls = [], opts = {}) => inLane(digitsOf(to), async () => {
      await guard(to, opts);
      const urls = mediaUrls.filter(u => /^https:\/\//i.test(String(u)));
      if (!urls.length) throw new WhatsAppError('media', 'a picture needs a public https address');
      const sids = [];
      for (const [i, u] of urls.entries()) {
        const caption = i === 0 && body ? String(body).slice(0, CHUNK) : '';
        sids.push(await record(to, 'media', caption, [{ url: u }], await post({ ...base(to), MediaUrl: u, ...(caption ? { Body: caption } : {}) })));
      }
      return sids;
    }),
    /** An approved template (Content API): allowed outside the window, refused after STOP when proactive. */
    sendTemplate: (to, contentSid, variables = {}, opts = {}) => inLane(digitsOf(to), async () => {
      if (!contentSid) throw new WhatsAppError('template', 'no template is configured for this');
      if (opts.proactive && (await store.person(digitsOf(to)))?.opted_out) throw new WhatsAppError('opted-out', 'this person stopped proactive messages');
      const vars = Object.fromEntries(Object.entries(variables).map(([k, v]) => [k, String(v ?? '').slice(0, 900)]));
      return [await record(to, 'template', contentSid, [], await post({ ...base(to), ContentSid: contentSid, ContentVariables: JSON.stringify(vars) }))];
    }),
    /** A picture someone sent, read with the account's credentials; images only, at most 5 MB. */
    async download(url) {
      let host = '';
      try { host = new URL(url).hostname; } catch { /* not a URL */ }
      if (!/(^|\.)twilio\.com$/i.test(host)) throw new WhatsAppError('media', 'not a Twilio media address');
      const r = await fetchImpl(url, { headers: { authorization: auth }, redirect: 'follow' });
      if (!r.ok) throw new WhatsAppError('media', 'Twilio media ' + r.status);
      const mime = String(r.headers?.get?.('content-type') || '').split(';')[0].trim();
      const bytes = Buffer.from(await r.arrayBuffer());
      if (bytes.length > MAX_MEDIA_BYTES) throw new WhatsAppError('media', 'picture too large');
      return { mime: /^image\/(jpeg|png|webp)$/.test(mime) ? mime : 'image/jpeg', bytes };
    },
  };
}

/* ---------------- the webhooks ---------------- */

const TWIML = '<?xml version="1.0" encoding="UTF-8"?><Response/>';
export function twiml(res, status = 200) {
  res.writeHead(status, { 'content-type': 'text/xml; charset=utf-8', 'cache-control': 'no-store' });
  res.end(status === 200 ? TWIML : '');
}

/**
 * The three webhooks, each given the raw body and the path as Twilio called it. They answer at
 * once and do the work after, so Twilio never waits on the coach (it gives up after 15 s).
 *   onIncomingMessage(message, { stop, start })  the app's hook, per new message
 *   onOutsideWindow({ sid, waNumber })           a free-form message failed with 63016
 */
export function twilioWebhooks(cfg, { store, onIncomingMessage, onOutsideWindow = async () => {}, onStopped = async () => {}, log = console, now = () => new Date() }) {
  const verified = (path, raw, header) => {
    const params = formParams(raw);
    return twilioSigned(cfg.base + path, params, header, cfg.authToken) ? params : null;
  };
  return {
    async inbound(path, raw, header, res) {
      const p = verified(path, raw, header);
      if (!p) return twiml(res, 403);
      const m = parseInbound(p, now());
      twiml(res);
      if (!m.messageSid || !m.waId) return;
      // Twilio sends a message again when an answer was late or failed: once is enough.
      if (!(await store.firstSight({ sid: m.messageSid, waNumber: m.waId, body: m.body, media: m.media.map(x => ({ contentType: x.contentType })) }))) return;
      await store.inbound(m.waId, m.profileName);
      if (isStop(m.body)) { await store.optOut(m.waId, true); return onStopped(m, true).catch(e => log.error('whatsapp stop', e.message)); }
      if (isStart(m.body)) { await store.optOut(m.waId, false); return onStopped(m, false).catch(e => log.error('whatsapp start', e.message)); }
      await onIncomingMessage(m).catch(e => log.error('whatsapp incoming', m.messageSid, e.message));
    },
    async status(path, raw, header, res) {
      const p = verified(path, raw, header);
      if (!p) return twiml(res, 403);
      twiml(res);
      const sid = p.MessageSid || p.SmsSid;
      if (!sid) return;
      const code = p.ErrorCode ? Number(p.ErrorCode) || null : null;
      await store.status(sid, p.MessageStatus || p.SmsStatus || null, code, p.ErrorMessage ? String(p.ErrorMessage).slice(0, 300) : null);
      if (code) log.error('whatsapp message', sid, p.MessageStatus, 'error', code);
      if (code === OUTSIDE_WINDOW) await onOutsideWindow({ sid, waNumber: digitsOf(p.To) }).catch(e => log.error('whatsapp 63016', e.message));
    },
    async fallback(path, raw, header, res) {
      const p = verified(path, raw, header);
      if (!p) return twiml(res, 403);
      // The main webhook failed or was slow: what Twilio says about it, never who wrote or what.
      log.error('whatsapp fallback', p.MessageSid || '-', 'error', p.ErrorCode || '-');
      twiml(res);
    },
  };
}

/* ---------------- where people and messages are kept ---------------- */

// The agent's database (agent/db.js). One row per number that wrote to us, one per message either
// way; a message's text is kept 30 days (long enough to resend what a closed window held back),
// its row 90.
export const SCHEMA = `
create table if not exists agent_wa_users (
  wa_number text primary key, profile_name text,
  opted_out boolean not null default false, opted_out_at timestamptz,
  last_inbound_at timestamptz,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table if not exists agent_wa_messages (
  sid text primary key, direction text not null, wa_number text not null, kind text not null default 'text',
  body text, media jsonb not null default '[]'::jsonb,
  status text, error_code integer, error_message text, held boolean not null default false,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create index if not exists agent_wa_messages_number on agent_wa_messages (wa_number, created_at);
`;

export function pgStore(db) {
  return {
    async person(n) { return (await db.query('select * from agent_wa_users where wa_number = $1', [n])).rows[0] || null; },
    async firstSight({ sid, waNumber, body, media }) {
      const r = await db.query("insert into agent_wa_messages (sid, direction, wa_number, kind, body, media, status) values ($1, 'in', $2, 'text', $3, $4, 'received') on conflict (sid) do nothing returning sid",
        [sid, waNumber, body || null, JSON.stringify(media || [])]);
      return r.rowCount > 0;
    },
    async inbound(n, name) {
      await db.query(`insert into agent_wa_users (wa_number, profile_name, last_inbound_at) values ($1, $2, now())
        on conflict (wa_number) do update set profile_name = coalesce($2, agent_wa_users.profile_name), last_inbound_at = now(), updated_at = now()`, [n, name || null]);
    },
    async optOut(n, on) {
      await db.query(`insert into agent_wa_users (wa_number, opted_out, opted_out_at) values ($1, $2, case when $2 then now() end)
        on conflict (wa_number) do update set opted_out = $2, opted_out_at = case when $2 then now() end, updated_at = now()`, [n, !!on]);
    },
    async outbound({ sid, waNumber, kind, body, media, status }) {
      if (!sid) return;
      await db.query("insert into agent_wa_messages (sid, direction, wa_number, kind, body, media, status) values ($1, 'out', $2, $3, $4, $5, $6) on conflict (sid) do nothing",
        [sid, waNumber, kind, body || null, JSON.stringify(media || []), status || 'queued']);
    },
    async status(sid, status, code, message) {
      await db.query('update agent_wa_messages set status = coalesce($2, status), error_code = coalesce($3, error_code), error_message = coalesce($4, error_message), updated_at = now() where sid = $1', [sid, status, code, message]);
    },
    async hold(waNumber, body) {
      await db.query("insert into agent_wa_messages (sid, direction, wa_number, kind, body, status, held) values ($1, 'out', $2, 'text', $3, 'held', true)", ['held-' + crypto.randomUUID(), waNumber, body]);
    },
    async holdSid(sid) { await db.query("update agent_wa_messages set held = true where sid = $1 and body is not null", [sid]); },
    async takeHeld(waNumber) {
      const r = await db.query('update agent_wa_messages set held = false, updated_at = now() where wa_number = $1 and held returning body, created_at', [waNumber]);
      return r.rows.sort((a, b) => a.created_at - b.created_at).map(x => x.body).filter(Boolean);
    },
    async forget(waNumber) {
      await db.query('delete from agent_wa_messages where wa_number = $1', [waNumber]);
      await db.query('delete from agent_wa_users where wa_number = $1', [waNumber]);
    },
    async trim() {
      await db.query("update agent_wa_messages set body = null, media = '[]'::jsonb where body is not null and created_at < now() - interval '30 days'");
      await db.query("delete from agent_wa_messages where created_at < now() - interval '90 days'");
    },
  };
}

/** The same in memory: the tests, and a server trying the channel without a database. */
export function memoryStore() {
  const users = new Map(), messages = new Map();
  const person = n => users.get(n) || null;
  const upsert = (n, patch) => users.set(n, { wa_number: n, opted_out: false, ...(users.get(n) || {}), ...patch });
  return {
    users, messages,
    async person(n) { return person(n); },
    async firstSight({ sid, waNumber, body, media }) {
      if (messages.has(sid)) return false;
      messages.set(sid, { sid, direction: 'in', wa_number: waNumber, body, media, status: 'received', created_at: new Date() });
      return true;
    },
    async inbound(n, name) { upsert(n, { profile_name: name || person(n)?.profile_name || null, last_inbound_at: new Date() }); },
    async optOut(n, on) { upsert(n, { opted_out: !!on, opted_out_at: on ? new Date() : null }); },
    async outbound({ sid, waNumber, kind, body, media, status }) { if (sid && !messages.has(sid)) messages.set(sid, { sid, direction: 'out', wa_number: waNumber, kind, body, media, status, created_at: new Date() }); },
    async status(sid, status, code, message) { const m = messages.get(sid); if (m) Object.assign(m, { status: status || m.status, error_code: code ?? m.error_code ?? null, error_message: message ?? m.error_message ?? null }); },
    async hold(waNumber, body) { const sid = 'held-' + crypto.randomUUID(); messages.set(sid, { sid, direction: 'out', wa_number: waNumber, kind: 'text', body, status: 'held', held: true, created_at: new Date() }); },
    async holdSid(sid) { const m = messages.get(sid); if (m && m.body) m.held = true; },
    async takeHeld(waNumber) {
      const out = [...messages.values()].filter(m => m.wa_number === waNumber && m.held).sort((a, b) => a.created_at - b.created_at);
      out.forEach(m => { m.held = false; });
      return out.map(m => m.body).filter(Boolean);
    },
    async forget(waNumber) { for (const [k, m] of messages) if (m.wa_number === waNumber) messages.delete(k); users.delete(waNumber); },
    async trim() {},
  };
}
