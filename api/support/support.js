// Support requests: the rules, apart from the database so they can be tested on their own.
// The app's copy of the names (categories, states) is frontend/src/lib/support.js.

/** What a request can be about. */
export const CATEGORIES = ['problem', 'question', 'idea', 'feedback', 'billing', 'account'];
/**
 * Where a request stands:
 *   open      waiting for the team (new, or the person wrote again)
 *   pending   the team answered and waits for the person
 *   resolved  done; a new message from the person opens it again
 */
export const STATUSES = ['open', 'pending', 'resolved'];
export const PRIORITIES = ['low', 'normal', 'high', 'urgent'];

export const LIMITS = { subject: 120, body: 5000, note: 500, images: 3, perDay: 10, perHour: 40 };

const text = (v, max) => String(v == null ? '' : v).replace(/\r\n?/g, '\n').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '').trim().slice(0, max);
const isMap = v => !!v && typeof v === 'object' && !Array.isArray(v);
const refuse = (status, message) => Object.assign(new Error(message), { status });

/** A new request as the person sent it, checked. Throws { status: 400 } on one that cannot be sent. */
export function cleanNew(body) {
  if (!isMap(body)) throw refuse(400, 'a request is expected');
  const category = CATEGORIES.includes(body.category) ? body.category : null;
  if (!category) throw refuse(400, 'category must be one of ' + CATEGORIES.join(', '));
  const subject = text(body.subject, LIMITS.subject).replace(/\s+/g, ' ');
  if (subject.length < 3) throw refuse(400, 'a subject of at least 3 characters is needed');
  const message = text(body.body, LIMITS.body);
  if (message.length < 5) throw refuse(400, 'a message of at least 5 characters is needed');
  return { category, subject, body: message, context: cleanContext(body.context) };
}

/** A reply's text, checked: some text, or at least one picture. */
export function cleanReply(body, images = 0) {
  const message = text(body, LIMITS.body);
  if (!message && !images) throw refuse(400, 'a reply needs some text or a picture');
  return message;
}

// What the app may say about the device, when the person lets it: a short, fixed list of
// plain values, nothing else.
const CONTEXT = { app: 40, version: 40, platform: 40, os: 60, browser: 200, screen: 20, lang: 12, page: 120, unit: 4, tz: 60, online: 5 };
export function cleanContext(v) {
  const out = {};
  if (!isMap(v)) return out;
  for (const [k, max] of Object.entries(CONTEXT)) {
    if (v[k] == null) continue;
    const s = text(typeof v[k] === 'boolean' ? String(v[k]) : v[k], max);
    if (s) out[k] = s;
  }
  return out;
}

/** The state after a message: the person writing (re)opens it, the team answering waits for them. */
export function statusAfter(author, now) {
  if (author === 'user') return 'open';
  if (author === 'staff') return now === 'resolved' ? 'resolved' : 'pending';
  return now;
}

/** A request's reference as people read it: #1042. */
export const refOf = id => '#' + id;

/** A rating of a resolved request: 1 to 5, or null. */
export function cleanRating(v) {
  const n = Math.round(Number(v));
  return n >= 1 && n <= 5 ? n : null;
}

export { text as cleanText };
