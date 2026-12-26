#!/usr/bin/env node
// GPU render endpoint for exercise animations. Keeps one Chromium on the GPU with a few viewer
// pages open, so a request costs only the frames.
//
//   node render_server.mjs            (settings below, all optional, from the environment)
//
//   GET  /health                      what it renders on, how busy it is (no token needed)
//   GET  /animations                  names of the animations in the generator's library
//   GET  /library                     the catalogue exercises that are done: id, name, file, content hash
//   GET  /render/<name>?sex=&size=&fps=&still=1&camera=az,el&view=clothed|skin|anatomy&highlight=chest,triceps    a library animation
//   POST /render?sex=&size=&fps=&still=1&camera=az,el           body: an animation document (JSON)
//
// Answers image/webp: a looping clip, or with still=1 the end-range frame. Results are cached on
// disk by content, so asking twice is free. Every route but /health needs the token:
// "Authorization: Bearer <token>" or ?token=<token>.
//
// ANIM_GENERATOR  the generator checkout (default ../../../3dAnimationGenerator)
// RENDER_HOST     address to listen on (default: this machine's Tailscale address, else 127.0.0.1)
// RENDER_PORT     default 8791          RENDER_PAGES   viewer pages kept open, default 3
// RENDER_TOKEN_FILE  default ~/.config/afitapp/render.token (created on first start)
// RENDER_PYTHON   a Python with Pillow (default <generator>/.venv/bin/python)
import http from 'node:http'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import crypto from 'node:crypto'
import { execFileSync, execFile } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { serveViewer, launchGpuBrowser, openViewerPage, webglRenderer, renderClip } from './gpu_render_lib.mjs'

const HERE = path.dirname(fileURLToPath(import.meta.url))
const GEN = path.resolve(process.env.ANIM_GENERATOR || path.join(HERE, '..', '..', '..', '3dAnimationGenerator'))
const PORT = +(process.env.RENDER_PORT || 8791), PAGES = +(process.env.RENDER_PAGES || 3)
const PY = process.env.RENDER_PYTHON || path.join(GEN, '.venv', 'bin', 'python')
const CACHE = path.join(os.homedir(), '.cache', 'afitapp-render'); fs.mkdirSync(CACHE, { recursive: true })
const tokenFile = process.env.RENDER_TOKEN_FILE || path.join(os.homedir(), '.config', 'afitapp', 'render.token')
if (!fs.existsSync(tokenFile)) { fs.mkdirSync(path.dirname(tokenFile), { recursive: true, mode: 0o700 }); fs.writeFileSync(tokenFile, crypto.randomBytes(24).toString('base64url'), { mode: 0o600 }) }
const TOKEN = fs.readFileSync(tokenFile, 'utf8').trim()
function tailscaleIp() { try { return execFileSync('tailscale', ['ip', '-4'], { encoding: 'utf8', timeout: 5000 }).trim().split('\n')[0] } catch { return '' } }
const HOST = process.env.RENDER_HOST || tailscaleIp() || '127.0.0.1'

const viewer = await serveViewer(path.join(GEN, 'dist'))
const browser = await launchGpuBrowser()
const idle = [], waiting = []
for (let i = 0; i < PAGES; i++) idle.push(await openViewerPage(browser, viewer.base))
const RENDERER = await webglRenderer(idle[0])
const acquire = () => idle.length ? Promise.resolve(idle.pop()) : new Promise(r => waiting.push(r))
const release = p => { const w = waiting.shift(); if (w) w(p); else idle.push(p) }
const stats = { started: new Date().toISOString(), rendered: 0, cached: 0, failed: 0 }

const clamp = (v, lo, hi, d) => { const n = v == null || v === '' ? NaN : Number(v); return Number.isFinite(n) ? Math.min(hi, Math.max(lo, Math.round(n))) : d }
function options(q) {
  const [az, el] = String(q.get('camera') || '40,12').split(',').map(Number)
  return { sex: q.get('sex') === 'female' ? 'female' : 'male', size: clamp(q.get('size'), 120, 1440, 720), fps: clamp(q.get('fps'), 6, 60, 30),
    az: Number.isFinite(az) ? az : 40, el: Number.isFinite(el) ? el : 12,
    view: ['skin', 'anatomy'].includes(q.get('view')) ? q.get('view') : 'clothed',
    highlight: String(q.get('highlight') || '').toLowerCase().split(',').map(s => s.trim().replace(/[^a-z0-9_ ]/g, '').replace(/ /g, '_')).filter(Boolean).slice(0, 24),
    still: q.get('still') === '1', quality: clamp(q.get('quality'), 30, 100, 80) }
}
const pack = (dir, out, quality) => new Promise((resolve, reject) =>
  execFile(PY, ['-I', path.join(HERE, 'assemble_clips.py'), dir, out, '--quality', String(quality)], { timeout: 300000 }, (e, so, se) => e ? reject(new Error('packing failed: ' + (se || e.message).trim().split('\n').pop())) : resolve()))

const inFlight = new Map()   // two requests for the same clip share one render
async function render(doc, o) {
  const key = crypto.createHash('sha1').update(JSON.stringify(doc)).update(JSON.stringify({ ...o, still: 0, v: 2 })).digest('hex')
  const clip = path.join(CACHE, key + '.clip.webp'), still = path.join(CACHE, key + '.still.webp'), want = o.still ? still : clip
  if (fs.existsSync(want)) { stats.cached++; return want }
  if (!inFlight.has(key)) inFlight.set(key, (async () => {
    const page = await acquire()
    const tmp = fs.mkdtempSync(path.join(fs.existsSync('/dev/shm') ? '/dev/shm' : os.tmpdir(), 'afitapp-render-'))
    try {
      const r = await renderClip(page, doc, o)
      const dir = path.join(tmp, 'frames', 'c'); fs.mkdirSync(dir, { recursive: true })
      r.frames.forEach((b, i) => fs.writeFileSync(path.join(dir, `frame_${String(i).padStart(3, '0')}.png`), b))
      fs.writeFileSync(path.join(dir, 'clip.json'), JSON.stringify({ fps: r.fps }))
      await pack(path.join(tmp, 'frames'), path.join(tmp, 'out'), o.quality)
      fs.copyFileSync(path.join(tmp, 'out', 'clip', 'c.webp'), clip); fs.copyFileSync(path.join(tmp, 'out', 'still', 'c.webp'), still)
      stats.rendered++
    } finally { release(page); fs.rmSync(tmp, { recursive: true, force: true }); inFlight.delete(key) }
  })())
  await inFlight.get(key)
  return want
}

const json = (res, code, obj) => { res.writeHead(code, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }); res.end(JSON.stringify(obj)) }
const authed = (req, q) => { const t = (req.headers.authorization || '').replace(/^Bearer /, '') || q.get('token') || ''; return t.length === TOKEN.length && crypto.timingSafeEqual(Buffer.from(t), Buffer.from(TOKEN)) }
const readBody = req => new Promise((resolve, reject) => { const c = []; let n = 0; req.on('data', d => { n += d.length; if (n > 4 << 20) { reject(Object.assign(new Error('body too large'), { status: 413 })); req.destroy() } else c.push(d) }); req.on('end', () => resolve(Buffer.concat(c).toString('utf8'))); req.on('error', reject) })

http.createServer(async (req, res) => {
  let url; try { url = new URL(req.url, 'http://x') } catch { return json(res, 400, { error: 'bad request' }) }
  const q = url.searchParams
  try {
    if (req.method === 'GET' && url.pathname === '/health') return json(res, 200, { ok: true, renderer: RENDERER, pages: PAGES, busy: PAGES - idle.length, waiting: waiting.length, ...stats })
    if (!authed(req, q)) return json(res, 401, { error: 'token required' })
    if (req.method === 'GET' && url.pathname === '/animations') return json(res, 200, { animations: fs.readdirSync(path.join(GEN, 'animations')).filter(f => f.endsWith('.json')).map(f => f.slice(0, -5)).sort() })
    if (req.method === 'GET' && url.pathname === '/library') {
      const manifest = JSON.parse(fs.readFileSync(path.join(GEN, 'catalogue', 'manifest.json'), 'utf8'))
      return json(res, 200, { exercises: manifest.exercises.filter(e => e.status === 'done' && e.file && fs.existsSync(path.join(GEN, 'animations', e.file)))
        .map(e => ({ id: e.id, name: e.name, file: e.file, sha: crypto.createHash('sha1').update(fs.readFileSync(path.join(GEN, 'animations', e.file))).digest('hex') })) })
    }
    let doc
    const m = /^\/render\/([a-z0-9_]+)$/.exec(url.pathname)
    if (req.method === 'GET' && m) {
      const f = path.join(GEN, 'animations', m[1] + '.json')
      if (!fs.existsSync(f)) return json(res, 404, { error: 'no animation called ' + m[1] })
      doc = JSON.parse(fs.readFileSync(f, 'utf8'))
    } else if (req.method === 'POST' && url.pathname === '/render') {
      try { doc = JSON.parse(await readBody(req)) } catch (e) { return json(res, e.status || 400, { error: e.status ? e.message : 'the body is not JSON' }) }
      if (!doc || typeof doc !== 'object' || Array.isArray(doc)) return json(res, 400, { error: 'the body must be an animation document' })
    } else return json(res, 404, { error: 'not found' })
    const file = await render(doc, options(q))
    res.writeHead(200, { 'Content-Type': 'image/webp', 'Content-Length': fs.statSync(file).size, 'Cache-Control': 'private, max-age=3600' })
    fs.createReadStream(file).pipe(res)
  } catch (e) {
    stats.failed++
    json(res, e.code === 'bad-animation' ? 422 : 500, { error: String(e.message).split('\n')[0], ...(e.errors ? { errors: e.errors } : {}) })
  }
}).listen(PORT, HOST, () => console.log(`${new Date().toISOString()} render endpoint on http://${HOST}:${PORT} (${RENDERER}), ${PAGES} pages, token in ${tokenFile}`))
