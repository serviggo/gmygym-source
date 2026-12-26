#!/usr/bin/env node
// The renderer behind build_gear_media.py: draws one piece of gym equipment from the 3D animation
// generator's procedural models (src/core/equipment.js there), alone and on a transparent
// background, with the generator's own software rasteriser. No GPU, no browser.
//
//   node gear_render.mjs <generator dir> <jobs.json> hash            prints { name: hash }
//   node gear_render.mjs <generator dir> <jobs.json> render <dir>    writes <dir>/<name>.png (RGBA) for jobs with "render": true
//
// A job: { name, type, params, rotation: [x,y,z] deg, dofs, camera: [az, el], frame: name of the
// job whose framing this one shares (size variants are drawn at one scale, so 5 kg looks smaller
// than 40 kg), size }.
//
// The rasteriser has no alpha channel, so each picture is drawn twice, on black and on grey, and
// the two are compared in the renderer's linear space (its tone curve undone): where they differ
// by the whole of the grey there is nothing, where they agree there is the piece, and an edge is
// in between. The colour is then the black one with the coverage divided out.
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import crypto from 'node:crypto';
import { pathToFileURL } from 'node:url';

const [gen, jobsFile, mode, outDir] = process.argv.slice(2);
const load = (rel) => import(pathToFileURL(path.join(gen, rel)).href);
const { Equipment, MATERIALS, EQUIPMENT } = await load('src/core/equipment.js');
// The pieces the generator has no model of yet (gear_extra.mjs).
(await import('./gear_extra.mjs')).addExtra(EQUIPMENT);
const { equipmentMeshes } = await load('src/node/scene.js');
const { render, camera } = await load('src/node/softrender.js');
const jobs = JSON.parse(fs.readFileSync(jobsFile, 'utf8'));
const rasteriser = fs.readFileSync(path.join(gen, 'src/node/softrender.js'));
const GREY = 0.6, MARGIN = 1.07;

function build(job) {
  const errors = [], eq = new Equipment({ id: 'g', type: job.type, params: job.params || {}, rotation: job.rotation || [0, 0, 0], dofs: job.dofs || {} }, errors);
  if (errors.length || !eq.ok) throw new Error(job.name + ': ' + errors.join('; '));
  return equipmentMeshes([{ eq, ...eq.evaluate(eq.baseState()) }]);
}

/** Where the camera looks and how much it sees: the piece's extent across the picture plane. */
function framing(meshes, cam) {
  const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity], axes = [cam.right, cam.up, cam.c];
  for (const m of meshes) for (const i of new Set(m.indices)) for (let k = 0; k < 3; k++) {
    const d = m.verts[i * 3] * axes[k][0] + m.verts[i * 3 + 1] * axes[k][1] + m.verts[i * 3 + 2] * axes[k][2];
    if (d < lo[k]) lo[k] = d; if (d > hi[k]) hi[k] = d;
  }
  const mid = lo.map((v, k) => (v + hi[k]) / 2);
  return { target: [0, 1, 2].map((j) => axes[0][j] * mid[0] + axes[1][j] * mid[1] + axes[2][j] * mid[2]), half: Math.max(hi[0] - lo[0], hi[1] - lo[1]) / 2 * MARGIN };
}

function hashOf(job, meshes) {
  const h = crypto.createHash('sha1');
  for (const m of meshes) { h.update(Buffer.from(m.verts.buffer, m.verts.byteOffset, m.verts.byteLength)); h.update(Buffer.from(m.indices.buffer, m.indices.byteOffset, m.indices.byteLength)); h.update(JSON.stringify(m.triColor(0)) + m.shine); }
  h.update(rasteriser); h.update(JSON.stringify([job.camera, job.size, job.frame || '', GREY, MARGIN, 'v3']));
  return h.digest('hex').slice(0, 8);
}

const untone = (p) => { const u = Math.pow(p / 255, 1.6) / 1.18; return u / Math.max(1e-6, 1 - 0.18 * u); };
const tone = (v) => Math.min(255, Math.pow(v / (1 + 0.18 * v) * 1.18, 1 / 1.6) * 255);

function draw(job, meshes, half) {
  const cam = camera(...job.camera), { target } = framing(meshes, cam), [first, ...rest] = meshes;
  const shot = (bg) => render({ width: job.size, height: job.size, ...first, meshes: rest, cam, target, halfHeight: half, floor: false, background: [bg, bg, bg], ss: 1 }).rgb;
  const k = shot(0), g = shot(GREY), n = job.size * job.size, out = Buffer.alloc(n * 4);
  for (let i = 0; i < n; i++) {
    let diff = 0; const lin = [0, 0, 0];
    for (let c = 0; c < 3; c++) { lin[c] = untone(k[i * 3 + c]); diff += untone(g[i * 3 + c]) - lin[c]; }
    let a = 1 - diff / 3 / GREY; a = a < 0.03 ? 0 : a > 0.97 ? 1 : a;
    for (let c = 0; c < 3; c++) out[i * 4 + c] = a ? Math.round(tone(lin[c] / a)) : 0;
    out[i * 4 + 3] = Math.round(a * 255);
  }
  return out;
}

function png(w, h, rgba) {
  const raw = Buffer.alloc(h * (w * 4 + 1));
  for (let y = 0; y < h; y++) rgba.copy(raw, y * (w * 4 + 1) + 1, y * w * 4, (y + 1) * w * 4);
  const chunk = (type, data) => { const len = Buffer.alloc(4); len.writeUInt32BE(data.length); const body = Buffer.concat([Buffer.from(type), data]), crc = Buffer.alloc(4); crc.writeUInt32BE(zlib.crc32(body) >>> 0); return Buffer.concat([len, body, crc]); };
  const head = Buffer.alloc(13); head.writeUInt32BE(w, 0); head.writeUInt32BE(h, 4); head[8] = 8; head[9] = 6;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', zlib.deflateSync(raw, { level: 6 })), chunk('IEND', Buffer.alloc(0))]);
}

const built = new Map(jobs.map((j) => [j.name, build(j)]));
if (mode === 'hash') {
  console.log(JSON.stringify(Object.fromEntries(jobs.map((j) => [j.name, hashOf(j, built.get(j.name))]))));
} else {
  fs.mkdirSync(outDir, { recursive: true });
  for (const j of jobs) {
    if (!j.render) continue;
    const lead = jobs.find((x) => x.name === (j.frame || j.name)) || j;
    const half = framing(built.get(lead.name), camera(...lead.camera)).half;
    fs.writeFileSync(path.join(outDir, j.name + '.png'), png(j.size, j.size, draw(j, built.get(j.name), half)));
  }
  console.log(JSON.stringify({ ok: true, materials: Object.keys(MATERIALS).length }));
}
