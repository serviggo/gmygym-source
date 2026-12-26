// Shared by gpu_export.mjs (batch) and render_server.mjs (endpoint): start headless Chromium on the
// GPU, open the generator's built three.js viewer, and render one animation document to PNG frames.
import { chromium } from 'playwright-core'
import http from 'node:http'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp' }

/** Serves the built viewer (dist/) on a local port, for the pages only. */
export async function serveViewer(dist) {
  const root = path.resolve(dist)
  if (!fs.existsSync(path.join(root, 'index.html'))) throw new Error(`no built viewer in ${root}: run "npm run build" in the generator`)
  const server = http.createServer((req, res) => {
    const f = path.join(root, decodeURIComponent(req.url.split('?')[0]).replace(/\/$/, '/index.html'))
    if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end() }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res)
  })
  await new Promise((resolve, reject) => { server.once('error', reject); server.listen(0, '127.0.0.1', resolve) })
  return { server, base: `http://127.0.0.1:${server.address().port}/` }
}

export function findChrome() {
  if (process.env.CHROME) return process.env.CHROME
  const cache = path.join(os.homedir(), '.cache', 'ms-playwright')
  const dirs = fs.existsSync(cache) ? fs.readdirSync(cache).filter(d => /^chromium-\d+$/.test(d)).sort() : []
  for (const d of dirs.reverse()) { const exe = path.join(cache, d, 'chrome-linux', 'chrome'); if (fs.existsSync(exe)) return exe }
  throw new Error('no Chromium found: set CHROME to its path')
}

/** Chromium with WebGL on the GPU. Under WSL that is Mesa's D3D12 driver on the NVIDIA adapter. */
export async function launchGpuBrowser() {
  return chromium.launch({
    executablePath: findChrome(),
    args: ['--use-gl=angle', '--use-angle=gl-egl', '--ignore-gpu-blocklist', '--enable-gpu'],
    env: { ...process.env, LD_LIBRARY_PATH: '/usr/lib/wsl/lib:' + (process.env.LD_LIBRARY_PATH || ''), GALLIUM_DRIVER: 'd3d12', MESA_D3D12_DEFAULT_ADAPTER_NAME: process.env.GPU_ADAPTER || 'NVIDIA' },
  })
}

/** A page with the viewer loaded and its capture hook ready. */
export async function openViewerPage(browser, base) {
  const p = await browser.newPage({ viewport: { width: 900, height: 900 }, deviceScaleFactor: 1 }); p.setDefaultTimeout(240000)
  await p.goto(`${base}?shot=1&view=clothed&lod=hi&t=0&cam=iso`)
  await p.waitForFunction('window.__ready === true && !!window.__viewer')
  return p
}

export const webglRenderer = page => page.evaluate(() => {
  const g = document.querySelector('#view canvas').getContext('webgl2'); const e = g.getExtension('WEBGL_debug_renderer_info')
  return e ? g.getParameter(e.UNMASKED_RENDERER_WEBGL) : 'unknown'
})

/**
 * Renders one animation document. The camera is fixed for the clip and frames everything the body
 * and the equipment sweep through. Returns { frames: Buffer[] (PNG, transparent), duration, fps }.
 * view: clothed | skin | anatomy (muscles, the working ones lit); highlight: muscle names or groups to light up.
 */
export async function renderClip(page, doc, { sex = 'male', size = 720, fps = 30, az = 40, el = 12, view = 'clothed', highlight = [] } = {}) {
  const info = await page.evaluate(async ({ doc, sex, size, fps, az, el, view, highlight }) => {
    const V = window.__viewer
    const { duration, errors } = V.load(doc, sex, { view, highlight })
    if (errors && errors.length) return { errors }
    V.size(size, size)
    const n = Math.max(2, Math.round(duration * fps))
    const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity]
    for (let i = 0; i < n; i += 3) {       // what the whole cycle sweeps through
      V.pose((duration * i) / n)
      const bb = V.bounds()
      for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], bb.min[k]); hi[k] = Math.max(hi[k], bb.max[k]) }
    }
    for (let k = 0; k < 3; k++) { lo[k] -= 0.12; hi[k] += 0.12 }   // heads and hands have a size
    lo[1] = Math.min(lo[1], 0)
    const target = lo.map((v, k) => (v + hi[k]) / 2), r = Math.hypot(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]) / 2
    V.camera(target, (r / Math.tan((V.fov() * Math.PI / 180) / 2)) * 0.82, az, el)
    V.pose(0); for (let i = 0; i < 4; i++) { V.draw(); await new Promise(res => requestAnimationFrame(res)) }   // let textures and shaders settle
    return { n, duration }
  }, { doc, sex, size, fps, az, el, view, highlight }).catch(e => ({ errors: ['not an animation the engine can load (' + String(e.message).split('\n')[0].replace(/^page\.evaluate: /, '') + ')'] }))
  if (info.errors) throw Object.assign(new Error('the animation does not load: ' + info.errors[0]), { code: 'bad-animation', errors: info.errors })
  const frames = []
  for (let i = 0; i < info.n; i++) {
    const url = await page.evaluate(({ t }) => { window.__viewer.pose(t); return window.__viewer.draw() }, { t: (info.duration * i) / info.n })
    frames.push(Buffer.from(url.split(',')[1], 'base64'))
  }
  return { frames, duration: info.duration, fps }
}
