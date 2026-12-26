#!/usr/bin/env node
// The renderer behind build_coach_avatars.py: a head-and-shoulders portrait of one of the AI coaches,
// drawn from the 3D animation generator's own MakeHuman persona (skin, face, eyes, hair, clothes; see
// src/core/persona.js and looks.js there), standing in the generator's neutral pose. No GPU, no browser.
//
//   node coach_render.mjs <generator dir> <jobs.json> hash          prints { name: { hash, textures } }
//   node coach_render.mjs <generator dir> <jobs.json> render <out dir> <tex dir>
//                                                                    writes <out dir>/<name>.png (RGB, size x size)
//
// <tex dir> holds the generator's full-size textures decoded to raw RGBA (<name>.rgba, square), which the
// Python side writes from public/assets/tex/*.webp: the 256 px copies the generator's own headless
// renderer uses are far too coarse for a face that fills the picture.
//
// A job: { name, size, ss (supersampling), body, look (looks.js), pose (a keyframe pose), camera: [azimuth,
// elevation], frame: { half (metres above and below the centre), eye (where the eyes sit, from the top, 0..1) },
// face: { smile, brows } (millimetres), gaze (0..1), stubble (0..1), light, materials, bg: { inner, outer } }.
//
// The rasteriser here is softrender.js's (orthographic, z-buffered, the same projection, working colour
// space and tone curve) with what a close-up needs on top: bilinear texture sampling, alpha-blended
// eyebrows, eyelashes and hair edges (softrender only cuts them out, which draws the brows as solid
// strokes), portrait lights that can be set per job, and a background gradient drawn in.
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import crypto from 'node:crypto';
import { fileURLToPath, pathToFileURL } from 'node:url';

const [gen, jobsFile, mode, outDir, texDir] = process.argv.slice(2);
const load = (rel) => import(pathToFileURL(path.join(gen, rel)).href);
const { Animation } = await load('src/core/animation.js');
const { applyBodyShape, morphWeights, shapePositions, skinPersona } = await load('src/core/persona.js');
const { resolveLook, wearsShoes, personaVisible, personaMaterial, coverMask, SURFACE } = await load('src/core/looks.js');
const { loadAssets } = await load('src/node/scene.js');
const { camera, vertexNormals } = await load('src/node/softrender.js');
const jobs = JSON.parse(fs.readFileSync(jobsFile, 'utf8'));
const ASSETS = path.join(gen, 'public/assets');

// ---------- the figure ----------

const assets = loadAssets(ASSETS, 'lo');
const { rig, persona } = assets;

/** Resolved look, posed persona vertices and the parts to draw, for one job. */
function figure(job) {
  const body = job.body || {};
  const { look, errors } = resolveLook({ view: 'clothed', ...(job.look || {}) }, body.sex === 'female' ? 'female' : 'male');
  if (errors.length) throw new Error(job.name + ': ' + errors.join('; '));
  const unknown = rig.setBody(body, wearsShoes(look) ? persona.sole : 0);
  if (unknown.length) throw new Error(job.name + ': unknown body parameters ' + unknown.join(', '));
  applyBodyShape(rig, persona);
  const anim = new Animation(rig, { name: job.name, loop: false, keyframes: [{ time: 0, pose: job.pose || {} }], pins: [] });
  if (anim.errors.length) throw new Error(job.name + ': ' + anim.errors.join('; '));
  const state = anim.evaluate(0).state;
  const rest = shapePositions(persona, morphWeights(persona, rig.body)), mats = rig.personaMatrices(state);
  if (job.face) expression(rest, job.face);
  if (job.gaze) gaze(rest, mats, camera(...job.camera).c, job.gaze);
  const beard = job.stubble ? stubbleMask(rest) : null;
  const verts = skinPersona(persona, rest, mats);
  const parts = persona.parts.filter((p) => personaVisible(p, look));
  return { look, verts, parts, beard, normals: weldedNormals(verts) };
}

/**
 * Smooth normals, shared by vertices that sit at the same place in the same part: the meshes are split along their
 * texture seams (the lips, the shoulders of a T-shirt), and normals that are not shared show those seams as lines.
 */
function weldedNormals(verts) {
  const n = vertexNormals(verts, persona.indices), groups = new Map(), P = persona.partOfVertex;
  for (let i = 0; i < persona.nv; i++) {
    const key = `${P[i]}:${verts[i * 3]},${verts[i * 3 + 1]},${verts[i * 3 + 2]}`, g = groups.get(key);
    if (g) g.push(i); else groups.set(key, [i]);
  }
  for (const g of groups.values()) {
    if (g.length < 2) continue;
    const s = [0, 0, 0]; for (const i of g) for (let k = 0; k < 3; k++) s[k] += n[i * 3 + k];
    const l = Math.hypot(s[0], s[1], s[2]) || 1; for (const i of g) for (let k = 0; k < 3; k++) n[i * 3 + k] = s[k] / l;
  }
  return n;
}

/**
 * Turns the eyeballs towards the camera (gaze 0..1: how much of the way), so a three-quarter portrait looks at the
 * viewer instead of past them. The direction to the camera is taken into the head's rest frame (where the eyes look
 * along +Z) and each eyeball turns about its own centre, by at most 25 degrees.
 */
function gaze(rest, mats, toCamera, amount) {
  const h = rig.matrixNames.indexOf('head') * 12, M = mats;
  // rest -> world is M (3x3, rotation and a uniform scale), so world -> rest is its transpose, normalised
  let d = [M[h] * toCamera[0] + M[h + 4] * toCamera[1] + M[h + 8] * toCamera[2], M[h + 1] * toCamera[0] + M[h + 5] * toCamera[1] + M[h + 9] * toCamera[2], M[h + 2] * toCamera[0] + M[h + 6] * toCamera[1] + M[h + 10] * toCamera[2]];
  const dl = Math.hypot(...d); d = d.map((v) => v / dl);
  const axis = [-d[1], d[0], 0], al = Math.hypot(axis[0], axis[1]);           // [0,0,1] x d
  const angle = Math.min(25 * Math.PI / 180, Math.acos(Math.max(-1, Math.min(1, d[2])))) * amount;
  if (al < 1e-6 || angle < 1e-4) return;
  const k = [axis[0] / al, axis[1] / al, 0], cs = Math.cos(angle), sn = Math.sin(angle);
  const eyes = persona.byId.eyes, mid = centroid(rest, eyes)[0];
  for (const side of [-1, 1]) {
    const ids = []; for (let i = eyes.v0; i < eyes.v0 + eyes.vn; i++) if (Math.sign(rest[i * 3] - mid) === side) ids.push(i);
    const c = [0, 0, 0]; for (const i of ids) for (let q = 0; q < 3; q++) c[q] += rest[i * 3 + q] / ids.length;
    for (const i of ids) {
      const v = [rest[i * 3] - c[0], rest[i * 3 + 1] - c[1], rest[i * 3 + 2] - c[2]];
      const kv = k[0] * v[0] + k[1] * v[1] + k[2] * v[2], x = [k[1] * v[2] - k[2] * v[1], k[2] * v[0] - k[0] * v[2], k[0] * v[1] - k[1] * v[0]];
      for (let q = 0; q < 3; q++) rest[i * 3 + q] = c[q] + v[q] * cs + x[q] * sn + k[q] * kv * (1 - cs);   // Rodrigues
    }
  }
}

/**
 * Where a five o'clock shadow grows, per skin vertex (0..1), from the rest shape: upper lip, chin, jaw and lower
 * cheeks below a line from the nose to the ear lobe, under the chin, but not the lips.
 */
function stubbleMask(rest) {
  const s = persona.byId.skin, e = centroid(rest, persona.byId.eyes), out = new Float32Array(persona.nv);
  const ramp = (v, a, b) => Math.min(1, Math.max(0, (v - a) / (b - a)));
  for (let i = s.v0; i < s.v0 + s.vn; i++) {
    const x = (rest[i * 3] - e[0]) * 1000, y = (rest[i * 3 + 1] - e[1]) * 1000, z = (rest[i * 3 + 2] - e[2]) * 1000, ax = Math.abs(x);
    let m = ramp(-y, 44 - 0.12 * ax, 52 - 0.12 * ax) * ramp(y, -150, -128) * ramp(-ax, -72, -60) * ramp(z, -75, -55);
    const lip = Math.hypot(x / 25, (y + 70) / 11.5);                                   // the lips (an ellipse round the mouth)
    if (z > -5) m *= ramp(lip, 0.95, 1.25);
    out[i] = m;
  }
  return out;
}

// The MakeHuman face has no expressions, and its neutral one reads as a frown at portrait size: the inner ends of
// the brows sit lowest and the mouth is flat. Two small changes to the rest shape (before skinning, where the face
// looks along +Z), both in millimetres: face.brows lifts the inner end of each brow, fading out towards the arch;
// face.smile lifts the corners of the mouth (vertices 556 and 7844 of the shared topology, the same on both sexes)
// and draws them back a little, fading out over about a centimetre.
const MOUTH_CORNERS = [556, 7844];
function expression(rest, face) {
  const eyes = persona.byId.eyes, e = centroid(rest, eyes), mm = 0.001;
  if (face.brows) {
    const b = persona.byId.eyebrows;
    for (let i = b.v0; i < b.v0 + b.vn; i++) {
      const ax = Math.abs(rest[i * 3] - e[0]) / mm, k = Math.min(1, Math.max(0, 1 - (ax - 10) / 26));
      rest[i * 3 + 1] += face.brows * mm * k * k * (3 - 2 * k); rest[i * 3 + 2] += 0.4 * mm * k;
    }
  }
  if (face.smile) {
    const s = persona.byId.skin, sigma = (face.smileWidth ?? 10) * mm;
    for (const corner of MOUTH_CORNERS) {
      const c = [rest[corner * 3], rest[corner * 3 + 1], rest[corner * 3 + 2]], side = Math.sign(c[0]);
      for (let i = s.v0; i < s.v0 + s.vn; i++) {
        const dx = rest[i * 3] - c[0], dy = rest[i * 3 + 1] - c[1], dz = rest[i * 3 + 2] - c[2], d2 = dx * dx + dy * dy + dz * dz;
        if (d2 > 9 * sigma * sigma || Math.sign(rest[i * 3] - e[0]) !== side) continue;
        const w = Math.exp(-d2 / (sigma * sigma)) * face.smile * mm;
        rest[i * 3] += side * 0.3 * w; rest[i * 3 + 1] += w; rest[i * 3 + 2] -= 0.35 * w;
      }
    }
  }
}

/** What a job draws, as names: the hash follows the textures it reads. */
const texturesOf = (fig) => [...new Set(fig.parts.map((p) => personaMaterial(p, fig.look).tex).filter(Boolean))].sort();

// ---------- textures ----------

const LIN = Float32Array.from({ length: 256 }, (_, i) => Math.pow(i / 255, 1.6));   // softrender's working space
const texCache = {};
function texture(name) {
  if (!name) return null;
  if (!(name in texCache)) {
    const f = path.join(texDir, name + '.rgba');
    if (!fs.existsSync(f)) throw new Error(`texture ${name} missing in ${texDir}`);
    const data = new Uint8Array(fs.readFileSync(f)), side = Math.round(Math.sqrt(data.length / 4));
    if (name === 'eye_brown') warmBrownIris(data);
    // linear colour, premultiplied by alpha, so bilinear filtering does not bleed the dark of a transparent texel in
    const lin = new Float32Array(side * side * 4);
    for (let i = 0; i < side * side; i++) {
      const a = data[i * 4 + 3] / 255;
      lin[i * 4] = LIN[data[i * 4]] * a; lin[i * 4 + 1] = LIN[data[i * 4 + 1]] * a; lin[i * 4 + 2] = LIN[data[i * 4 + 2]] * a; lin[i * 4 + 3] = a;
    }
    texCache[name] = { lin, w: side, h: side };
  }
  return texCache[name];
}

/** MakeHuman's brown iris is a saturated brick red; turn it into a believable dark brown. */
function warmBrownIris(d) {
  for (let i = 0; i < d.length; i += 4) {
    const r = d[i] / 255, g = d[i + 1] / 255, b = d[i + 2] / 255, mx = Math.max(r, g, b), mn = Math.min(r, g, b), s = mx ? (mx - mn) / mx : 0;
    if (s < 0.3 || mx !== r) continue;                       // sclera, veins of low saturation, pupil: untouched
    const k = Math.min(1, (s - 0.3) / 0.2), v = mx * (1 - 0.18 * k);
    // hue ~ 28 degrees (brown), saturation down
    const ns = s * (1 - 0.38 * k), lo = v * (1 - ns), hue = 28 / 60, mid = v * (1 - ns * (1 - hue));
    const nr = v, ng = mid, nb = lo;
    d[i] = Math.round(255 * (r + (nr - r) * k)); d[i + 1] = Math.round(255 * (g + (ng - g) * k)); d[i + 2] = Math.round(255 * (b + (nb - b) * k));
  }
}

/** Bilinear sample: out = [r, g, b, a], colour premultiplied, in working space. */
function sample(tex, u, v, out) {
  const { lin, w, h } = tex;
  u -= Math.floor(u); v -= Math.floor(v);
  const x = u * w - 0.5, y = (1 - v) * h - 0.5, x0 = Math.floor(x), y0 = Math.floor(y), fx = x - x0, fy = y - y0;
  const xa = (x0 + w) % w, xb = (x0 + 1 + w) % w, ya = Math.min(h - 1, Math.max(0, y0)), yb = Math.min(h - 1, Math.max(0, y0 + 1));
  const i00 = (ya * w + xa) * 4, i10 = (ya * w + xb) * 4, i01 = (yb * w + xa) * 4, i11 = (yb * w + xb) * 4;
  const w00 = (1 - fx) * (1 - fy), w10 = fx * (1 - fy), w01 = (1 - fx) * fy, w11 = fx * fy;
  for (let k = 0; k < 4; k++) out[k] = lin[i00 + k] * w00 + lin[i10 + k] * w10 + lin[i01 + k] * w01 + lin[i11 + k] * w11;
  return out;
}

// ---------- materials ----------

/**
 * One drawable per visible part. mode: "opaque" (z-write), "test" (cut-out), "hair" (an opaque core plus blended
 * edges), "blend" (brows and lashes: blended over the skin, no z-write).
 */
function drawables(job, fig) {
  const cm = coverMask(persona, fig.look), I = persona.indices, out = [], m = job.materials || {};
  for (const part of fig.parts) {
    const indices = I.subarray(part.t0 * 3, (part.t0 + part.tn) * 3), mat = personaMaterial(part, fig.look), sf = SURFACE[part.kind] ?? [0.6, 0, 0];
    let tint = mat.tint;
    if (part.slot === 'brows' || part.slot === 'lashes') {
      // the generator darkens them to 55 % of the hair colour, which reads as drawn on at portrait size
      const hairTint = personaMaterial({ slot: 'hair' }, fig.look).tint, k = part.slot === 'brows' ? (m.brows ?? 0.75) : (m.lashes ?? 0.45);
      tint = hairTint.map((c) => c * k);
    }
    if (part.slot === 'eyes' && m.eyes) tint = m.eyes;
    if (part.slot === 'skin' && m.skin) tint = tint.map((c, k) => c * m.skin[k]);
    const base = tint.map((c) => Math.pow(c, 1.6)), tex = texture(mat.tex);
    if (!tex && part.mean && mat.tex) for (let k = 0; k < 3; k++) base[k] *= Math.pow(part.mean[k], 1.6);
    const mode = part.slot === 'hair' ? 'hair' : part.alpha === 'blend' ? 'blend' : part.alpha === 'test' ? 'test' : 'opaque';
    // skin under a garment is not drawn (as in scene.js); with m.cover = 2, a triangle with two of its three corners
    // covered is hidden too, which closes the few places a garment proxy leaves the skin showing through
    const need = m.cover ?? 3, C = persona.cover;
    const covered = part.slot === 'skin' && cm ? (t) => (!!(C[indices[t * 3]] & cm)) + (!!(C[indices[t * 3 + 1]] & cm)) + (!!(C[indices[t * 3 + 2]] & cm)) >= need : null;
    out.push({ id: part.id, kind: part.kind, slot: part.slot, indices, tex, base, mode, covered,
      beard: part.slot === 'skin' && fig.beard ? fig.beard : null, stubble: job.stubble || 0,
      owner: part.slot === 'skin' ? 1 : part.kind === 'cloth' ? 2 : 3,
      shine: (0.55 - 0.5 * sf[0] + (part.kind === 'eye' ? 0.5 : 0)) * (part.kind === 'skin' ? (m.skinShine ?? 0.6) : 1),
      wrap: part.kind === 'skin' ? (m.wrap ?? 0.35) : part.kind === 'cloth' ? 0.2 : 0.1 });
  }
  return out;
}

// ---------- framing ----------

function centroid(V, part) {
  const c = [0, 0, 0];
  for (let i = part.v0; i < part.v0 + part.vn; i++) for (let k = 0; k < 3; k++) c[k] += V[i * 3 + k];
  return c.map((v) => v / part.vn);
}

/**
 * The camera looks at a point below the eyes and sees halfHeight metres up and down from it. frame.eye is where the
 * eyes sit, as a fraction of the picture height from the top; frame.half is the half height in metres.
 */
function framing(job, fig, cam) {
  const eye = centroid(fig.verts, persona.byId.eyes), f = job.frame || {}, half = f.half ?? 0.23, eyeAt = f.eye ?? 0.43;
  const down = (0.5 - eyeAt) * 2 * half, side = (f.shift ?? 0) * 2 * half;
  return { half, target: [0, 1, 2].map((k) => eye[k] - cam.up[k] * down - cam.right[k] * side) };
}

// ---------- rasteriser ----------

/**
 * Garments are separate shells laid over the skin, and the MakeHuman T-shirts have hairline gaps along some of their
 * seams, where the skin below (or the background) shows through as a thin line. A run of at most GAP samples (about a
 * millimetre) of skin with cloth on both sides, or of background with the figure on both sides, across or down, takes
 * the colour and depth of the nearer side. owner holds what each sample shows: 0 background, 1 skin, 2 cloth, 3 other.
 */
function fillCracks(col, zb, owner, W, H, GAP = 4) {
  const fill = [];
  for (let y = GAP; y < H - GAP; y++) for (let x = GAP; x < W - GAP; x++) {
    const o = owner[y * W + x];
    if (o !== 0 && o !== 1) continue;
    const hole = (i) => owner[i] === o, ok = (i) => (o === 0 ? owner[i] !== 0 : owner[i] === 2);
    for (const [dx, dy] of [[1, 0], [0, 1]]) {
      let a = 0, b = 0;
      while (a < GAP && hole((y - dy * (a + 1)) * W + x - dx * (a + 1))) a++;
      while (b < GAP && hole((y + dy * (b + 1)) * W + x + dx * (b + 1))) b++;
      if (a + b + 1 > GAP || a === GAP || b === GAP) continue;
      const pa = (y - dy * (a + 1)) * W + x - dx * (a + 1), pb = (y + dy * (b + 1)) * W + x + dx * (b + 1);
      if (!ok(pa) || !ok(pb)) continue;
      fill.push(y * W + x, a <= b ? pa : pb); break;
    }
  }
  for (let i = 0; i < fill.length; i += 2) { const d = fill[i], s = fill[i + 1]; zb[d] = zb[s]; owner[d] = owner[s]; col[d * 3] = col[s * 3]; col[d * 3 + 1] = col[s * 3 + 1]; col[d * 3 + 2] = col[s * 3 + 2]; }
}

/** A fixed pseudo-random value in 0..1 per integer cell (stubble grain); the same on every run. */
function grain(x, y) {
  let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

const norm3 = (v) => { const n = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / n, v[1] / n, v[2] / n]; };
const hexLin = (h) => { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((c) => untone(c)); };
// softrender's tone curve, and its inverse (so a background colour comes out exactly as asked)
const tone = (v) => Math.min(255, Math.pow(Math.max(0, v) / (1 + 0.18 * Math.max(0, v)) * 1.18, 1 / 1.6) * 255);
function untone(p) { const u = Math.pow(p / 255, 1.6) / 1.18; return u / Math.max(1e-6, 1 - 0.18 * u); }

const DEFAULT_LIGHT = {
  key: [-0.5, 0.6, 1], keyColor: [1.0, 0.97, 0.92], keyStrength: 0.9,     // [right, up, toward camera] relative to the view
  fill: [1, 0.1, 0.6], fillColor: [0.85, 0.9, 1.0], fillStrength: 0.32,
  ambient: 0.17, sky: 0.15, rim: 0.3, rimColor: [1, 1, 1], spec: 0.75,
};

function rasterise(job, fig, items) {
  const size = job.size, ss = job.ss ?? 3, W = size * ss, H = size * ss, cam = camera(...job.camera), { c, right, up } = cam;
  const { half, target } = framing(job, fig, cam), scale = (H / 2) / half, Lt = { ...DEFAULT_LIGHT, ...(job.light || {}) };
  const dir = (v) => norm3([0, 1, 2].map((k) => right[k] * v[0] + up[k] * v[1] + c[k] * v[2]));
  const L = dir(Lt.key), L2 = dir(Lt.fill), H1 = norm3([L[0] + c[0], L[1] + c[1], L[2] + c[2]]);
  const col = new Float32Array(W * H * 3), zb = new Float32Array(W * H).fill(-Infinity), owner = new Uint8Array(W * H);
  // background: a radial gradient, lighter behind the head
  const bg = job.bg || { inner: '#888888', outer: '#555555' }, b0 = hexLin(bg.inner), b1 = hexLin(bg.outer), cy = (bg.cy ?? 0.42) * H, cx = W / 2;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const r = Math.min(1, Math.hypot(x - cx, y - cy) / (0.75 * W)), t = r * r * (3 - 2 * r), i = (y * W + x) * 3;
    for (let k = 0; k < 3; k++) col[i + k] = b0[k] + (b1[k] - b0[k]) * t;
  }
  const V = fig.verts, N = fig.normals, UV = persona.uv, sx = [0, 0, 0], sy = [0, 0, 0], sz = [0, 0, 0], nn = new Float32Array(9), tx = [0, 0, 0, 0];
  const shade = (i, cr, cg, cb, nx, ny, nz, it) => {
    const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
    const w = it.wrap, d1 = Math.max(0, (nx * L[0] + ny * L[1] + nz * L[2] + w) / (1 + w)), d2 = Math.max(0, (nx * L2[0] + ny * L2[1] + nz * L2[2] + w) / (1 + w));
    const sky = 0.5 + 0.5 * ny, nv = Math.max(0, nx * c[0] + ny * c[1] + nz * c[2]), rim = Math.pow(1 - nv, 3) * Lt.rim;
    const sp = Math.pow(Math.max(0, nx * H1[0] + ny * H1[1] + nz * H1[2]), 10 + 90 * it.shine) * it.shine * Lt.spec;
    const amb = Lt.ambient + Lt.sky * sky, kc = Lt.keyColor, fc = Lt.fillColor, rc = Lt.rimColor;
    const out = [cr, cg, cb];
    for (let k = 0; k < 3; k++) out[k] = out[k] * (Lt.keyStrength * d1 * kc[k] + Lt.fillStrength * d2 * fc[k] + amb) + sp * kc[k] + rim * rc[k] * (0.6 * out[k] + 0.12);
    return out;
  };
  // pass: "solid" draws opaque, cut-out and hair cores with z-write; "soft" blends brows, lashes and hair edges
  const draw = (it, pass) => {
    const I = it.indices, nt = I.length / 3, tex = it.tex;
    if (pass === 'soft' && !(it.mode === 'blend' || it.mode === 'hair')) return;
    if (pass === 'solid' && it.mode === 'blend') return;
    const cut = it.mode === 'test' ? 0.35 : it.mode === 'hair' ? 0.5 : 0;
    for (let t = 0; t < nt; t++) {
      if (it.covered && it.covered(t)) continue;
      for (let k = 0; k < 3; k++) {
        const i = I[t * 3 + k] * 3, px = V[i] - target[0], py = V[i + 1] - target[1], pz = V[i + 2] - target[2];
        sx[k] = W / 2 + (px * right[0] + py * right[1] + pz * right[2]) * scale;
        sy[k] = H / 2 - (px * up[0] + py * up[1] + pz * up[2]) * scale;
        sz[k] = px * c[0] + py * c[1] + pz * c[2];
      }
      const minx = Math.max(0, Math.floor(Math.min(sx[0], sx[1], sx[2]))), maxx = Math.min(W - 1, Math.ceil(Math.max(sx[0], sx[1], sx[2])));
      const miny = Math.max(0, Math.floor(Math.min(sy[0], sy[1], sy[2]))), maxy = Math.min(H - 1, Math.ceil(Math.max(sy[0], sy[1], sy[2])));
      if (minx > maxx || miny > maxy) continue;
      const area = (sx[1] - sx[0]) * (sy[2] - sy[0]) - (sx[2] - sx[0]) * (sy[1] - sy[0]);
      if (Math.abs(area) < 1e-9) continue;
      const i0 = I[t * 3] * 3, i1 = I[t * 3 + 1] * 3, i2 = I[t * 3 + 2] * 3;
      const ax = V[i1] - V[i0], ay = V[i1 + 1] - V[i0 + 1], az = V[i1 + 2] - V[i0 + 2], bx = V[i2] - V[i0], by = V[i2 + 1] - V[i0 + 1], bz = V[i2 + 2] - V[i0 + 2];
      const fnx = ay * bz - az * by, fny = az * bx - ax * bz, fnz = ax * by - ay * bx;
      const facing = fnx * c[0] + fny * c[1] + fnz * c[2], flip = facing < 0 ? -1 : 1;   // two-sided, as in softrender
      // hair is cards: one seen edge-on draws a thin stray line off the silhouette, so it fades out as it turns away
      let edge = 1;
      if (it.mode === 'hair') { const f = Math.abs(facing) / (Math.hypot(fnx, fny, fnz) || 1); edge = Math.min(1, Math.max(0, (f - 0.08) / 0.22)); if (!edge) continue; }
      for (let k = 0; k < 3; k++) { const j = I[t * 3 + k] * 3; nn[k * 3] = N[j] * flip; nn[k * 3 + 1] = N[j + 1] * flip; nn[k * 3 + 2] = N[j + 2] * flip; }
      const inv = 1 / area, a2 = I[t * 3] * 2, b2 = I[t * 3 + 1] * 2, c2 = I[t * 3 + 2] * 2;
      const u0 = UV[a2], v0 = UV[a2 + 1], u1 = UV[b2], v1 = UV[b2 + 1], u2 = UV[c2], v2 = UV[c2 + 1];
      for (let y = miny; y <= maxy; y++) for (let x = minx; x <= maxx; x++) {
        const px = x + 0.5, py = y + 0.5;
        const w0 = ((sx[1] - px) * (sy[2] - py) - (sx[2] - px) * (sy[1] - py)) * inv, w1 = ((sx[2] - px) * (sy[0] - py) - (sx[0] - px) * (sy[2] - py)) * inv, w2 = 1 - w0 - w1;
        if (w0 < 0 || w1 < 0 || w2 < 0) continue;
        const z = w0 * sz[0] + w1 * sz[1] + w2 * sz[2], i = y * W + x;
        if (z <= zb[i]) continue;
        let cr = it.base[0], cg = it.base[1], cb = it.base[2], alpha = 1;
        if (tex) {
          sample(tex, w0 * u0 + w1 * u1 + w2 * u2, w0 * v0 + w1 * v1 + w2 * v2, tx);
          alpha = tx[3] * edge;
          if (pass === 'solid' && alpha < cut) continue;
          if (pass === 'soft' && (alpha < 0.03 || (it.mode === 'hair' && alpha >= cut))) continue;
          const un = tx[3] > 1e-4 ? 1 / tx[3] : 0;
          cr *= tx[0] * un; cg *= tx[1] * un; cb *= tx[2] * un;
        }
        if (it.beard) {
          const m = (w0 * it.beard[I[t * 3]] + w1 * it.beard[I[t * 3 + 1]] + w2 * it.beard[I[t * 3 + 2]]) * it.stubble;
          if (m > 0.002) {
            // short dark hairs: a fine grain in texture space over an even shadow, a little cool
            const tu = w0 * u0 + w1 * u1 + w2 * u2, tv = w0 * v0 + w1 * v1 + w2 * v2;
            const n = grain(Math.floor(tu * 2600), Math.floor(tv * 2600)), d = m * (0.3 + 0.55 * n);
            cr *= 1 - d; cg *= 1 - d * 0.94; cb *= 1 - d * 0.86;
          }
        }
        const s = shade(i, cr, cg, cb, w0 * nn[0] + w1 * nn[3] + w2 * nn[6], w0 * nn[1] + w1 * nn[4] + w2 * nn[7], w0 * nn[2] + w1 * nn[5] + w2 * nn[8], it);
        if (pass === 'solid') { zb[i] = z; owner[i] = it.owner; col[i * 3] = s[0]; col[i * 3 + 1] = s[1]; col[i * 3 + 2] = s[2]; }
        else { const a = it.mode === 'hair' ? alpha / cut : alpha; for (let k = 0; k < 3; k++) col[i * 3 + k] += (s[k] - col[i * 3 + k]) * a; }
      }
    }
  };
  for (const it of items) draw(it, 'solid');
  fillCracks(col, zb, owner, W, H);
  for (const it of items) draw(it, 'soft');
  const rgb = new Uint8Array(size * size * 3);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    let r = 0, g = 0, b = 0;
    for (let dy = 0; dy < ss; dy++) for (let dx = 0; dx < ss; dx++) { const i = ((y * ss + dy) * W + x * ss + dx) * 3; r += col[i]; g += col[i + 1]; b += col[i + 2]; }
    const o = (y * size + x) * 3, n = ss * ss;
    rgb[o] = tone(r / n); rgb[o + 1] = tone(g / n); rgb[o + 2] = tone(b / n);
  }
  return rgb;
}

// ---------- output ----------

function png(w, h, rgb) {
  const raw = Buffer.alloc(h * (w * 3 + 1));
  for (let y = 0; y < h; y++) Buffer.from(rgb.buffer, rgb.byteOffset + y * w * 3, w * 3).copy(raw, y * (w * 3 + 1) + 1);
  const chunk = (type, data) => { const len = Buffer.alloc(4); len.writeUInt32BE(data.length); const body = Buffer.concat([Buffer.from(type), data]), crc = Buffer.alloc(4); crc.writeUInt32BE(zlib.crc32(body) >>> 0); return Buffer.concat([len, body, crc]); };
  const head = Buffer.alloc(13); head.writeUInt32BE(w, 0); head.writeUInt32BE(h, 4); head[8] = 8; head[9] = 2;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', zlib.deflateSync(raw, { level: 6 })), chunk('IEND', Buffer.alloc(0))]);
}

// What a picture is made of: this file, the persona and rig it is drawn from, the generator code that poses and
// dresses it, the textures the job reads and the job itself.
const GEN_FILES = ['public/assets/persona.bin', 'public/assets/persona.json', 'public/assets/rig.json',
  ...['animation', 'persona', 'looks', 'rig', 'solver', 'skin', 'math', 'sex_presets'].map((f) => `src/core/${f}.js`), 'src/node/softrender.js'];
const common = crypto.createHash('sha1');
common.update(fs.readFileSync(fileURLToPath(import.meta.url)));
for (const f of GEN_FILES) common.update(fs.readFileSync(path.join(gen, f)));
const commonHash = common.digest('hex');

if (mode === 'hash') {
  const out = {};
  for (const job of jobs) {
    const fig = figure(job), h = crypto.createHash('sha1');
    h.update(commonHash); h.update(JSON.stringify(job));
    const textures = texturesOf(fig);
    for (const t of textures) h.update(t), h.update(fs.readFileSync(path.join(ASSETS, 'tex', t + '.webp')));
    out[job.name] = { hash: h.digest('hex'), textures };
  }
  console.log(JSON.stringify(out));
} else {
  fs.mkdirSync(outDir, { recursive: true });
  for (const job of jobs) {
    const fig = figure(job), rgb = rasterise(job, fig, drawables(job, fig));
    fs.writeFileSync(path.join(outDir, job.name + '.png'), png(job.size, job.size, rgb));
  }
  console.log(JSON.stringify({ ok: true }));
}
