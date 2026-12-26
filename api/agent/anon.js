// Who the person is stays on our server. Just before a request goes to the AI provider, their name,
// email, phone and Telegram handle become markers ({{user}}, {{email}}, ...); the answer's markers
// are filled back in here. The stored conversation keeps the real text, the request log keeps what
// was actually sent. This hides direct identifiers only: what someone writes about themselves, or
// shows in a photo, can still identify them, so this is pseudonymous rather than anonymous.

// A name typed without its accents is still that name (Özkan, Ozkan, OZKAN; Turkish i and ı).
const FOLD = { a: 'aàáâãäåā', c: 'cçćč', e: 'eèéêëē', g: 'gğ', i: 'iıìíîïīİI', n: 'nñń', o: 'oòóôõöøō', s: 'sşśš', u: 'uùúûüū', y: 'yýÿ', z: 'zźżž' };
const FOLD_OF = new Map(Object.entries(FOLD).flatMap(([, set]) => [...set].map(ch => [ch, set])));
const letters = word => [...word].map(ch => {
  const set = FOLD_OF.get(ch) || FOLD_OF.get(ch.toLowerCase());
  return set ? `[${set}${set.toUpperCase()}]` : ch.replace(/[.*+?^${}()|[\]\\/-]/g, '\\$&');
}).join('');

// First names that are also everyday words: only masked written as a name, inside a sentence, so
// "Can I train today?" stays readable for the model and "Thanks Can" is still hidden.
const EVERYDAY = new Set(['can', 'will', 'may', 'mark', 'rose', 'bill', 'grace', 'hope', 'faith', 'joy', 'sunny', 'art', 'pat', 'sue', 'bob', 'jack', 'june', 'april', 'august', 'summer', 'dawn', 'ay', 'su', 'gül', 'gul', 'umut', 'deniz', 'nur', 'bahar', 'yaz', 'kar', 'er', 'ali']);
const EDGE_L = '(?<![\\p{L}\\p{N}_])', EDGE_R = '(?![\\p{L}\\p{N}_])';
const EMAIL = /[\p{L}\p{N}._%+-]+@[\p{L}\p{N}-]+(?:\.[\p{L}\p{N}-]+)+/gu;
const PHONE = /\+\d[\d\s().-]{6,}\d/g;
const MARKER = /\{\{\s*([a-z][a-z0-9_]*)\s*\}\}/gi;

const partsOf = names => {
  const seen = new Set(), out = [];
  for (const n of names) for (const p of String(n || '').trim().split(/\s+/)) {
    const key = p.toLocaleLowerCase('tr');
    if (p.length >= 2 && !/^\d+$/.test(p) && !seen.has(key)) { seen.add(key); out.push(p); }
  }
  return out;
};

/** `names`: what the coach calls them first, then their account name. One masker serves one request. */
export function createMasker({ names = [], email = null, phone = null, handle = null } = {}) {
  const vault = new Map();           // marker -> the real text
  const rules = [];
  partsOf(names).forEach((part, i) => {
    const token = i ? `user_${i + 1}` : 'user';
    vault.set(token, part);
    const everyday = EVERYDAY.has(part.toLocaleLowerCase('tr'));
    const body = everyday ? part[0].toLocaleUpperCase('tr') + part.slice(1).toLocaleLowerCase('tr') : letters(part);
    rules.push({ re: new RegExp((everyday ? '(?<=[\\p{L}\\p{N},;:] )' : EDGE_L) + body + EDGE_R, 'gu'), token, len: part.length });
  });
  rules.sort((a, b) => b.len - a.len);
  const known = (value, token) => { if (value) vault.set(token, String(value)); };
  known(email, 'email'); known(phone, 'phone'); known(handle, 'handle');
  const extra = new Map();           // an address or number found in the text -> its marker
  const markerFor = (found, kind) => {
    const clean = found.trim();
    if (vault.get(kind) === clean) return `{{${kind}}}`;
    if (!extra.has(clean)) { const token = `${kind}_${[...extra.values()].filter(t => t.startsWith(kind)).length + 1}`; extra.set(clean, token); vault.set(token, clean); }
    return `{{${extra.get(clean)}}}`;
  };
  const digits = phone ? String(phone).replace(/\D/g, '') : '';
  const handleRe = handle ? new RegExp(`@?${EDGE_L}${letters(String(handle).replace(/^@/, ''))}${EDGE_R}`, 'giu') : null;

  const mask = text => {
    if (typeof text !== 'string' || !text) return text;
    let s = text.replace(EMAIL, m => markerFor(m, 'email')).replace(PHONE, m => markerFor(m, 'phone'));
    if (digits.length >= 7) s = s.replace(new RegExp(`(?<!\\d)\\+?${digits}(?!\\d)`, 'g'), '{{phone}}');
    if (handleRe) s = s.replace(handleRe, '{{handle}}');
    for (const r of rules) s = s.replace(r.re, `{{${r.token}}}`);
    return s;
  };
  const unmask = text => {
    if (typeof text !== 'string' || !text) return text;
    return text.replace(MARKER, (m, key) => {
      const token = key.toLowerCase();
      return vault.has(token) ? vault.get(token) : /^(user|email|phone|handle)(_\d+)?$/.test(token) ? '' : m;
    }).replace(/[ \t]+([,.!?;:])/g, '$1').replace(/[ \t]{2,}/g, ' ');
  };
  const maskContent = c => (Array.isArray(c) ? c.map(p => (p?.type === 'text' ? { ...p, text: mask(p.text) } : p)) : mask(c));
  const maskMessages = messages => messages.map(m => ({
    ...m, content: maskContent(m.content),
    ...(m.tool_calls ? { tool_calls: m.tool_calls.map(c => ({ ...c, function: { ...c.function, arguments: mask(c.function?.arguments) } })) } : {}),
  }));
  const unmaskMessage = m => ({
    ...m, content: unmask(m.content),
    ...(m.tool_calls ? { tool_calls: m.tool_calls.map(c => ({ ...c, function: { ...c.function, arguments: unmask(c.function?.arguments) } })) } : {}),
  });
  return { mask, unmask, maskMessages, unmaskMessage };
}
