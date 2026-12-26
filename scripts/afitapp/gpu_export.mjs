#!/usr/bin/env node
// Renders exercise clips on a GPU through the generator's three.js viewer in headless Chromium.
// Runs on the machine with the GPU (the workstation). --dist names the built viewer (default ./dist).
//
//   node gpu_export.mjs jobs.json [--dist path] [--size 720] [--fps 30] [--pages 4] [--camera 40,12]
//
// jobs.json: [{ "name": "0043_m", "doc": "/abs/animation.json", "sex": "male", "out": "/abs/frames/0043_m" }]
// Each job gets PNG frames (transparent background) and a clip.json; assemble_clips.py packs them.
// The camera is fixed per clip and frames everything the body and the equipment sweep through.
import fs from 'node:fs'; import path from 'node:path'
import { serveViewer, launchGpuBrowser, openViewerPage, webglRenderer, renderClip } from './gpu_render_lib.mjs'
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d }
const SIZE = +arg('size', 720), FPS = +arg('fps', 30), PAGES = +arg('pages', 4)
const [AZ, EL] = String(arg('camera', '40,12')).split(',').map(Number)
const jobs = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'))
const { server, base } = await serveViewer(arg('dist', 'dist'))
const b = await launchGpuBrowser()
const t0 = Date.now(); let frames = 0, done = 0, renderer = ''; const failed = []
async function worker() {
  const p = await openViewerPage(b, base)
  p.on('pageerror', e => console.error('pageerror:', e.message))
  if (!renderer) renderer = await webglRenderer(p)
  for (let job; (job = jobs.shift());) {
    try {
      const doc = JSON.parse(fs.readFileSync(job.doc, 'utf8'))
      fs.mkdirSync(job.out, { recursive: true })
      for (const f of fs.readdirSync(job.out)) if (/^frame_\d+\.png$/.test(f)) fs.unlinkSync(path.join(job.out, f))
      const r = await renderClip(p, doc, { sex: job.sex, size: SIZE, fps: FPS, az: AZ, el: EL })
      r.frames.forEach((buf, i) => fs.writeFileSync(path.join(job.out, `frame_${String(i).padStart(3, '0')}.png`), buf))
      fs.writeFileSync(path.join(job.out, 'clip.json'), JSON.stringify({ name: job.name, sex: job.sex, fps: FPS, frames: r.frames.length, size: SIZE, duration: r.duration, camera: [AZ, EL], renderer }))
      frames += r.frames.length; done++
    } catch (e) { failed.push([job.name, String(e.message).split('\n')[0]]); console.error('FAILED', job.name, String(e.message).split('\n')[0]) }
  }
  await p.close()
}
await Promise.all(Array.from({ length: Math.min(PAGES, jobs.length) }, worker))
const sec = (Date.now() - t0) / 1000
console.log(JSON.stringify({ renderer, clips: done, frames, seconds: +sec.toFixed(1), sec_per_clip: +(sec / Math.max(1, done)).toFixed(2), ms_per_frame: +(1000 * sec / Math.max(1, frames)).toFixed(1), failed }))
await b.close(); server.close()
