// The coach agent's outside channels (gmygym): Telegram (Bot API) and WhatsApp, through Twilio
// (twilio.js, TWILIO_*) or else Meta's Cloud API. Each is on when its environment is set:
//   TELEGRAM_BOT_TOKEN, TELEGRAM_BOT_USERNAME                     (from @BotFather)
//   WHATSAPP_TOKEN, WHATSAPP_PHONE_ID, WHATSAPP_NUMBER,
//   WHATSAPP_VERIFY_TOKEN, WHATSAPP_APP_SECRET                     (from Meta's WhatsApp app)
// A person ties a channel to their account with a one-time code from the app: Telegram's
// "/start CODE" deep link, or a WhatsApp message "LINK CODE" to the business number, which proves
// the number is theirs. The parsers are pure; the senders take a fetch.
import crypto from 'node:crypto';

export const CODE_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
export const makeLinkCode = (rand = crypto.randomInt) => Array.from({ length: 8 }, () => CODE_ALPHABET[rand(CODE_ALPHABET.length)]).join('');
const fold = s => String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
/** The code of a "LINK CODE" message, folded, or null. */
export const linkCodeOf = text => { const m = /^\s*LINK\s+([A-Za-z0-9-]{4,24})\s*$/i.exec(String(text || '')); return m ? fold(m[1]) : null; };

export function channelConfig(env = process.env, secret = '') {
  const tg = env.TELEGRAM_BOT_TOKEN ? {
    token: env.TELEGRAM_BOT_TOKEN, username: String(env.TELEGRAM_BOT_USERNAME || '').replace(/^@/, ''),
    // What Telegram sends back in X-Telegram-Bot-Api-Secret-Token, so a forged update is refused.
    secret: env.TELEGRAM_WEBHOOK_SECRET || crypto.createHmac('sha256', String(secret)).update('telegram-webhook').digest('hex').slice(0, 48),
  } : null;
  const wa = env.WHATSAPP_TOKEN && env.WHATSAPP_PHONE_ID ? {
    token: env.WHATSAPP_TOKEN, phoneId: env.WHATSAPP_PHONE_ID, number: String(env.WHATSAPP_NUMBER || '').replace(/[^0-9]/g, ''),
    verifyToken: env.WHATSAPP_VERIFY_TOKEN || '', appSecret: env.WHATSAPP_APP_SECRET || '', version: env.WHATSAPP_API_VERSION || 'v21.0',
  } : null;
  return { telegram: tg, whatsapp: wa };
}

/** The link that sends the code from the person's own Telegram or WhatsApp. */
export function linkUrl(kind, code, cfg) {
  if (kind === 'telegram' && cfg.telegram?.username) return `https://t.me/${cfg.telegram.username}?start=${code}`;
  const wa = cfg.twilio?.number || cfg.whatsapp?.number;
  if (kind === 'whatsapp' && wa) return `https://wa.me/${wa}?text=${encodeURIComponent('LINK ' + code)}`;
  return null;
}

/* ---------------- Telegram ---------------- */

/** An update as the agent reads it, or null: { chatId, username, name, text, photo, code }. */
export function parseTelegram(update) {
  const m = update?.message || update?.edited_message;
  if (!m || !m.chat || m.chat.type !== 'private') return null;
  const text = String(m.text || m.caption || '');
  const start = /^\/start(?:\s+([A-Za-z0-9-]{4,24}))?\s*$/.exec(text.trim());
  const photos = Array.isArray(m.photo) ? m.photo : [];
  return {
    chatId: String(m.chat.id), username: m.from?.username || null,
    name: [m.from?.first_name, m.from?.last_name].filter(Boolean).join(' ') || null,
    text: start ? '' : text, start: !!start, code: start && start[1] ? fold(start[1]) : null,
    // The largest size Telegram made of the photo (the last one).
    photo: photos.length ? photos[photos.length - 1].file_id : null,
  };
}

export function telegramClient(cfg, fetchImpl = fetch) {
  const call = async (method, body) => {
    const r = await fetchImpl(`https://api.telegram.org/bot${cfg.token}/${method}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
    const j = await r.json().catch(() => ({}));
    if (!j.ok) throw new Error('telegram ' + method + ': ' + (j.description || r.status));
    return j.result;
  };
  return {
    async send(chatId, text) {
      for (const part of split(text, 4000)) await call('sendMessage', { chat_id: chatId, text: part });
    },
    typing: chatId => call('sendChatAction', { chat_id: chatId, action: 'typing' }).catch(() => {}),
    setWebhook: url => call('setWebhook', { url, secret_token: cfg.secret, allowed_updates: ['message', 'edited_message'], drop_pending_updates: false }),
    async download(fileId) {
      const f = await call('getFile', { file_id: fileId });
      const r = await fetchImpl(`https://api.telegram.org/file/bot${cfg.token}/${f.file_path}`);
      if (!r.ok) throw new Error('telegram file ' + r.status);
      const ext = String(f.file_path).split('.').pop().toLowerCase();
      return { mime: ext === 'png' ? 'image/png' : ext === 'webp' ? 'image/webp' : 'image/jpeg', bytes: Buffer.from(await r.arrayBuffer()) };
    }
  };
}

/* ---------------- WhatsApp ---------------- */

/** Whether Meta signed `raw` (the exact request body) with the app secret. */
export function whatsappSigned(raw, header, appSecret) {
  if (!appSecret) return false;
  const want = 'sha256=' + crypto.createHmac('sha256', appSecret).update(raw).digest('hex');
  const got = String(header || '');
  return got.length === want.length && crypto.timingSafeEqual(Buffer.from(got), Buffer.from(want));
}

/** The incoming messages of a webhook body: [{ from, id, name, text, image, code }]. */
export function parseWhatsApp(body) {
  const out = [];
  for (const entry of Array.isArray(body?.entry) ? body.entry : []) {
    for (const ch of Array.isArray(entry?.changes) ? entry.changes : []) {
      const v = ch?.value || {};
      const names = new Map((v.contacts || []).map(c => [c.wa_id, c.profile?.name || null]));
      for (const m of Array.isArray(v.messages) ? v.messages : []) {
        const text = m.type === 'text' ? String(m.text?.body || '') : m.type === 'image' ? String(m.image?.caption || '') : '';
        const link = /^\s*LINK\s+([A-Za-z0-9-]{4,24})\s*$/i.exec(text);
        out.push({ from: String(m.from || '').replace(/[^0-9]/g, ''), id: m.id, name: names.get(m.from) || null, type: m.type,
          text: link ? '' : text, code: link ? fold(link[1]) : null, image: m.type === 'image' ? m.image?.id || null : null });
      }
    }
  }
  return out.filter(m => m.from);
}

export function whatsappClient(cfg, fetchImpl = fetch) {
  const graph = `https://graph.facebook.com/${cfg.version}`;
  const auth = { authorization: 'Bearer ' + cfg.token };
  return {
    async send(to, text) {
      for (const part of split(text, 4000)) {
        const r = await fetchImpl(`${graph}/${cfg.phoneId}/messages`, { method: 'POST', headers: { ...auth, 'content-type': 'application/json' },
          body: JSON.stringify({ messaging_product: 'whatsapp', to, type: 'text', text: { body: part, preview_url: false } }) });
        if (!r.ok) throw new Error('whatsapp send ' + r.status + ' ' + (await r.text()).slice(0, 200));
      }
    },
    async download(mediaId) {
      const meta = await (await fetchImpl(`${graph}/${mediaId}`, { headers: auth })).json();
      const r = await fetchImpl(meta.url, { headers: auth });
      if (!r.ok) throw new Error('whatsapp media ' + r.status);
      return { mime: /^image\/(jpeg|png|webp)$/.test(meta.mime_type) ? meta.mime_type : 'image/jpeg', bytes: Buffer.from(await r.arrayBuffer()) };
    }
  };
}

/** `text` in pieces of at most `n` characters, cut at a line or a space where it can be. */
export function split(text, n) {
  const s = String(text || '');
  if (s.length <= n) return [s];
  const out = [];
  let rest = s;
  while (rest.length > n) {
    let cut = rest.lastIndexOf('\n', n);
    if (cut < n / 2) cut = rest.lastIndexOf(' ', n);
    if (cut < n / 2) cut = n;
    out.push(rest.slice(0, cut).trim());
    rest = rest.slice(cut).trim();
  }
  if (rest) out.push(rest);
  return out;
}
