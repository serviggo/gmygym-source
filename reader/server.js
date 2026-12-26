// The page reader: opens one public web page in a headless Chromium, lets its scripts run, scrolls
// to the end so lazy menus load, and answers with its text, the links and pictures that matter,
// and screenshots when the text says little (a menu that is only pictures).
//   POST /read { url } -> { url, title, text, links: { pdf: [], image: [] }, shots: [base64 jpeg] }
//   GET  /health
// Every request the page makes is checked: only http(s) to public addresses, no downloads, no
// video. One fresh browser context per page, closed after it. The API is the only caller (the
// compose network), and with READER_TOKEN set it must send it.
import http from 'node:http';
import { chromium } from 'playwright-core';
import { privateHost } from './guard.js';

const PORT = Number(process.env.PORT) || 3100;
const TOKEN = process.env.READER_TOKEN || '';
const PAGE_MS = 25000, SETTLE_MS = 6000, MAX_TEXT = 120000, MAX_BODY = 4096, MAX_PARALLEL = 2;
const MOBILE_UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1';

let browser = null;
async function browserNow() {
  if (browser?.isConnected()) return browser;
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined, chromiumSandbox: false,
    args: ['--disable-dev-shm-usage', '--no-first-run', '--disable-background-networking', '--disable-extensions', '--mute-audio'] });
  return browser;
}

let running = 0;
const waiting = [];
const slot = () => (running < MAX_PARALLEL ? (running++, Promise.resolve()) : new Promise(r => waiting.push(r)));
const free = () => { const next = waiting.shift(); if (next) next(); else running--; };

export async function readPage(url) {
  const u = new URL(url);
  if (!/^https?:$/.test(u.protocol)) throw Object.assign(new Error('only web pages'), { status: 400 });
  if (await privateHost(u.hostname)) throw Object.assign(new Error('not a public address'), { status: 400 });
  const b = await browserNow();
  const ctx = await b.newContext({ userAgent: MOBILE_UA, viewport: { width: 430, height: 932 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true,
    locale: 'tr-TR', acceptDownloads: false, serviceWorkers: 'block', javaScriptEnabled: true });
  try {
    await ctx.route('**/*', async route => {
      const r = route.request();
      let target;
      try { target = new URL(r.url()); } catch { return route.abort(); }
      if (target.protocol === 'data:' || target.protocol === 'blob:') return route.continue();
      if (!/^https?:$/.test(target.protocol)) return route.abort();
      if (r.resourceType() === 'media' || r.resourceType() === 'websocket') return route.abort();
      if (await privateHost(target.hostname)) return route.abort('blockedbyclient');
      return route.continue();
    });
    const page = await ctx.newPage();
    page.setDefaultTimeout(PAGE_MS);
    const res = await page.goto(u.href, { waitUntil: 'domcontentloaded', timeout: PAGE_MS });
    await page.waitForLoadState('networkidle', { timeout: SETTLE_MS }).catch(() => {});
    // Down the page, so lazily loaded sections and pictures come in.
    for (let i = 0; i < 30; i++) {
      const done = await page.evaluate(() => { window.scrollBy(0, window.innerHeight); return window.innerHeight + window.scrollY >= document.body.scrollHeight - 4; }).catch(() => true);
      await page.waitForTimeout(250);
      if (done) break;
    }
    await page.waitForLoadState('networkidle', { timeout: 3000 }).catch(() => {});
    const texts = [];
    for (const f of page.frames()) {
      try { const t = await f.evaluate(() => document.body?.innerText || ''); if (t.trim()) texts.push(t); } catch { /* a frame that went away */ }
    }
    const text = texts.join('\n\n').replace(/\n{3,}/g, '\n\n').slice(0, MAX_TEXT);
    const links = await page.evaluate(() => {
      const abs = h => { try { return new URL(h, location.href).href; } catch { return null; } };
      const pdf = [...document.querySelectorAll('a[href],iframe[src],embed[src],object[data]')].map(e => abs(e.getAttribute('href') || e.getAttribute('src') || e.getAttribute('data')))
        .filter(h => h && /\.pdf(\?|#|$)/i.test(h));
      const image = [...document.images].filter(i => i.naturalWidth >= 500 && i.naturalHeight >= 500).map(i => abs(i.currentSrc || i.src)).filter(Boolean);
      return { pdf: [...new Set(pdf)].slice(0, 4), image: [...new Set(image)].slice(0, 8) };
    }).catch(() => ({ pdf: [], image: [] }));
    // Pictures of the page when its words do not carry the menu: up to four screens' worth.
    const shots = [];
    if (text.replace(/\s+/g, ' ').length < 600) {
      await page.evaluate(() => window.scrollTo(0, 0)).catch(() => {});
      const height = await page.evaluate(() => document.body.scrollHeight).catch(() => 932);
      for (let y = 0; y < Math.min(height, 932 * 4); y += 932) {
        await page.evaluate(top => window.scrollTo(0, top), y).catch(() => {});
        await page.waitForTimeout(200);
        shots.push((await page.screenshot({ type: 'jpeg', quality: 60 })).toString('base64'));
      }
    }
    return { url: page.url(), status: res?.status() ?? null, title: (await page.title().catch(() => '')).slice(0, 200), text, links, shots };
  } finally {
    await ctx.close().catch(() => {});
  }
}

const send = (res, code, body) => { res.writeHead(code, { 'content-type': 'application/json' }); res.end(JSON.stringify(body)); };
export const server = http.createServer(async (req, res) => {
  if (req.method === 'GET' && req.url === '/health') return send(res, 200, { ok: true });
  if (req.method !== 'POST' || req.url !== '/read') return send(res, 404, { error: 'not found' });
  if (TOKEN && req.headers['x-reader-token'] !== TOKEN) return send(res, 401, { error: 'not allowed' });
  let raw = '';
  for await (const c of req) { raw += c; if (raw.length > MAX_BODY) return send(res, 413, { error: 'too large' }); }
  let url;
  try { url = JSON.parse(raw).url; } catch { return send(res, 400, { error: 'bad request' }); }
  await slot();
  try { send(res, 200, await readPage(String(url || ''))); }
  catch (e) { send(res, e.status || 502, { error: String(e.message || e).slice(0, 300) }); }
  finally { free(); }
});
if (process.argv[1] && import.meta.url === new URL('file://' + process.argv[1]).href) {
  server.listen(PORT, () => console.log('reader: on', PORT));
  for (const sig of ['SIGTERM', 'SIGINT']) process.on(sig, async () => { await browser?.close().catch(() => {}); process.exit(0); });
}
