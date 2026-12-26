#!/usr/bin/env node
// Serves the model comparison page (model_compare.mjs) with the generator's interactive 3D viewer.
//
//   node scripts/afitapp/compare_server.mjs [--host 127.0.0.1] [--port 8793] [--tag compare]
//
// /            the comparison page            (<generator>/out/<tag>/index.html)
// /compare/... the animation files            (<generator>/out/<tag>/...)
// /viewer/...  the built three.js viewer       (<generator>/dist/, from `npm run build` there)
import fs from 'node:fs'
import http from 'node:http'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const APP = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..')
const GEN = path.resolve(process.env.ANIM_GENERATOR || path.join(APP, '..', '3dAnimationGenerator'))
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d }
const HOST = arg('host', '127.0.0.1'), PORT = +arg('port', 8793)
const ROOTS = { compare: path.join(GEN, 'out', arg('tag', 'compare')), viewer: path.join(GEN, 'dist') }
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.bin': 'application/octet-stream' }

http.createServer((req, res) => {
  const p = decodeURIComponent(new URL(req.url, 'http://x').pathname)
  if (p === '/viewer') { res.writeHead(302, { Location: '/viewer/' + (req.url.split('?')[1] ? '?' + req.url.split('?')[1] : '') }); return res.end() }
  const [, top, ...rest] = p.split('/')
  const root = p === '/' ? ROOTS.compare : ROOTS[top]
  const f = p === '/' ? path.join(root, 'index.html') : root && path.join(root, rest.join('/') || 'index.html')
  // Only files inside the two folders, and none of the models' logs.
  if (!f || !f.startsWith(root + path.sep) || /\.log\.jsonl$/.test(f) || !fs.existsSync(f) || !fs.statSync(f).isFile()) { res.writeHead(404); return res.end('not found') }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-store' })
  fs.createReadStream(f).pipe(res)
}).listen(PORT, HOST, () => console.log(`comparison on http://${HOST}:${PORT}/`))
