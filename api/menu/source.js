// Reading a restaurant's menu from wherever it is (gmygym): a link from its QR code, a PDF, or a
// photo. A link is first fetched here, through the outbound guard (net-guard.js: public addresses
// only, checked again at every redirect and at connect time), and becomes text, a PDF or a picture
// by what the server sends. A page whose words only appear once its scripts run, or that is only
// pictures, goes to the page reader (reader/, a headless browser in its own container) when one is
// set up (READER_URL). The model reads whatever comes back (menu/extract.js).
import { Agent, fetch as undiciFetch } from 'undici';
import { guardedLookup, outboundUrlError } from '../net-guard.js';

export const MAX_BYTES = 12 * 1024 * 1024, MAX_REDIRECTS = 5, FETCH_MS = 15000, READER_MS = 45000;
const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
const UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1';
const dispatcher = new Agent({ connect: { lookup: guardedLookup, timeout: 8000 } });

const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', ndash: '-', mdash: '-', hellip: '...', euro: '€', pound: '£', rsquo: "'", lsquo: "'", ldquo: '"', rdquo: '"', middot: '·', times: '×', deg: '°' };
const decode = s => s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e) => {
  if (e[0] === '#') { const n = e[1] === 'x' || e[1] === 'X' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10); return Number.isFinite(n) && n > 0 && n < 0x110000 ? String.fromCodePoint(n) : ' '; }
  return ENTITIES[e.toLowerCase()] ?? m;
});

/**
 * An HTML page as readable lines: scripts, styles and markup gone, blocks on lines of their own.
 * Also what the page says about itself in structured data (schema.org Menu, MenuItem) and its
 * links to PDFs and large pictures. Pure.
 */
export function htmlToText(html, base = '') {
  const src = String(html || '');
  const structured = [];
  for (const m of src.matchAll(/<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)) {
    if (/Menu|Restaurant|offers/i.test(m[1])) structured.push(m[1].trim().slice(0, 30000));
  }
  const abs = h => { try { return new URL(decode(h), base || undefined).href; } catch { return null; } };
  const pdf = [...src.matchAll(/(?:href|src|data)=["']([^"']+\.pdf(?:[?#][^"']*)?)["']/gi)].map(m => abs(m[1])).filter(Boolean);
  const title = decode((/<title[^>]*>([\s\S]*?)<\/title>/i.exec(src)?.[1] || '').replace(/\s+/g, ' ').trim()).slice(0, 200);
  let t = src.replace(/<!--[\s\S]*?-->/g, ' ')
    .replace(/<(script|style|noscript|svg|template|head)\b[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<(br|hr)\b[^>]*>/gi, '\n')
    .replace(/<\/?(p|div|section|article|li|ul|ol|tr|table|h[1-6]|header|footer|main|nav|dt|dd|figure|figcaption|blockquote)\b[^>]*>/gi, '\n')
    .replace(/<\/?(td|th)\b[^>]*>/gi, ' \t ')
    .replace(/<[^>]+>/g, ' ');
  t = decode(t).split('\n').map(l => l.replace(/[ \t ]+/g, ' ').trim()).filter(Boolean).join('\n');
  return { title, text: t.slice(0, 120000), structured: structured.join('\n').slice(0, 60000), pdf: [...new Set(pdf)].slice(0, 4) };
}

/** Whether a page's text looks like it holds a menu yet: enough words and some prices or dishes. */
export function looksLikeMenu(text) {
  const t = String(text || '');
  const prices = (t.match(/\d+[.,]?\d*\s*(₺|tl|try|€|eur|\$|usd|£|gbp)\b|(₺|€|\$|£)\s*\d+/gi) || []).length;
  return t.replace(/\s+/g, ' ').length >= 400 && (prices >= 3 || t.split('\n').length >= 25);
}

async function readCapped(res, max = MAX_BYTES) {
  const len = Number(res.headers.get('content-length'));
  if (len > max) throw Object.assign(new Error('the menu is too large to read'), { code: 'too-large' });
  const chunks = []; let n = 0;
  for await (const c of res.body) { n += c.length; if (n > max) throw Object.assign(new Error('the menu is too large to read'), { code: 'too-large' }); chunks.push(c); }
  return Buffer.concat(chunks);
}

/** GET `url` with the guard, following redirects one by one. → { url, type, bytes } */
export async function fetchGuarded(url, { fetchImpl = undiciFetch, max = MAX_BYTES } = {}) {
  let at = url;
  for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
    const why = outboundUrlError(at);
    if (why) throw Object.assign(new Error(why), { code: 'blocked' });
    const res = await fetchImpl(at, { redirect: 'manual', dispatcher, signal: AbortSignal.timeout(FETCH_MS), headers: { 'user-agent': UA, accept: 'text/html,application/pdf,image/*;q=0.9,*/*;q=0.8', 'accept-language': 'tr-TR,tr;q=0.9,en;q=0.8' } });
    if (res.status >= 300 && res.status < 400 && res.headers.get('location')) { at = new URL(res.headers.get('location'), at).href; await res.body?.cancel?.(); continue; }
    if (!res.ok) throw Object.assign(new Error(`the menu page answered ${res.status}`), { code: 'http' });
    return { url: at, type: String(res.headers.get('content-type') || '').split(';')[0].trim().toLowerCase(), bytes: await readCapped(res, max) };
  }
  throw Object.assign(new Error('too many redirects'), { code: 'blocked' });
}

/** The page reader's answer for `url`, or null without one. */
export async function readWithBrowser(url, { readerUrl = process.env.READER_URL, token = process.env.READER_TOKEN, fetchImpl = globalThis.fetch } = {}) {
  if (!readerUrl) return null;
  const res = await fetchImpl(readerUrl.replace(/\/+$/, '') + '/read', { method: 'POST', signal: AbortSignal.timeout(READER_MS),
    headers: { 'content-type': 'application/json', ...(token ? { 'x-reader-token': token } : {}) }, body: JSON.stringify({ url }) });
  const j = await res.json().catch(() => ({}));
  if (!res.ok) throw Object.assign(new Error(j.error || `the page reader answered ${res.status}`), { code: 'reader' });
  return j;
}

const sniff = b => (b.slice(0, 5).toString() === '%PDF-' ? 'application/pdf'
  : b[0] === 0xff && b[1] === 0xd8 ? 'image/jpeg' : b[0] === 0x89 && b[1] === 0x50 ? 'image/png'
    : b.slice(0, 4).toString() === 'RIFF' && b.slice(8, 12).toString() === 'WEBP' ? 'image/webp' : b.slice(0, 3).toString() === 'GIF' ? 'image/gif' : null);

/**
 * Everything the model needs to read a menu at `url`.
 * → { url, title, text, images: [{ mime, b64 }], pdfs: [{ name, b64 }], via: ['page'|'reader'|'pdf'|'image'] }
 */
export async function menuFromUrl(url, deps = {}) {
  const out = { url, title: '', text: '', images: [], pdfs: [], via: [] };
  const got = await (deps.fetchGuarded || fetchGuarded)(url);
  out.url = got.url;
  const type = sniff(got.bytes) || got.type;
  if (type === 'application/pdf') { out.pdfs.push({ name: 'menu.pdf', b64: got.bytes.toString('base64') }); out.via.push('pdf'); return out; }
  if (IMAGE_TYPES.includes(type)) { out.images.push({ mime: type, b64: got.bytes.toString('base64') }); out.via.push('image'); return out; }
  const page = htmlToText(got.bytes.toString('utf8'), got.url);
  out.title = page.title;
  out.text = [page.structured && 'Structured data on the page:\n' + page.structured, page.text].filter(Boolean).join('\n\n');
  out.via.push('page');
  let pdfLinks = page.pdf;
  // Words that only appear after the page's scripts ran, or a menu made of pictures: the browser.
  if (!looksLikeMenu(page.text) && !page.structured) {
    const r = await (deps.readWithBrowser || readWithBrowser)(got.url).catch(e => { out.readerError = e.message; return null; });
    if (r) {
      out.via.push('reader');
      if (r.text && r.text.length > page.text.length) out.text = r.text.slice(0, 120000);
      out.title = r.title || out.title;
      for (const b64 of (r.shots || []).slice(0, 4)) out.images.push({ mime: 'image/jpeg', b64 });
      pdfLinks = [...new Set([...pdfLinks, ...(r.links?.pdf || [])])];
      // A menu that is a few big pictures: the pictures themselves read better than screenshots.
      if (!looksLikeMenu(out.text)) for (const src of (r.links?.image || []).slice(0, 4)) {
        const img = await (deps.fetchGuarded || fetchGuarded)(src, { max: 6 * 1024 * 1024 }).catch(() => null);
        const t = img && (sniff(img.bytes) || img.type);
        if (img && IMAGE_TYPES.includes(t)) out.images.push({ mime: t, b64: img.bytes.toString('base64') });
      }
    }
  }
  // A menu kept as a PDF behind a link on the page.
  if (!looksLikeMenu(out.text)) for (const p of pdfLinks.slice(0, 2)) {
    const doc = await (deps.fetchGuarded || fetchGuarded)(p).catch(() => null);
    if (doc && sniff(doc.bytes) === 'application/pdf') { out.pdfs.push({ name: 'menu.pdf', b64: doc.bytes.toString('base64') }); out.via.push('pdf'); }
  }
  out.images = out.images.slice(0, 6);
  return out;
}
