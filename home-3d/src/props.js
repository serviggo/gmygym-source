// Props that more than one island uses. Every function takes the kit (kit.js) and returns a
// THREE.Group standing on y = 0, facing +z, so an island places it with kit.add().
import * as THREE from 'three'
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js'
import { roundedRectShape, ellipseShape } from './kit.js'

// Icosahedra come unindexed (a normal per face); welding them first gives smooth shading.
const smoothIco = (r, detail) => { const g = new THREE.IcosahedronGeometry(r, detail); g.deleteAttribute('normal'); g.deleteAttribute('uv'); return mergeVertices(g) }

let seed = 1
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647)

// The floating island under a scene: a thick soft-edged body, a coloured band, and the floor.
// `shape` is 'round' (an ellipse w x d) or 'rect' (a rounded rectangle).
export function islandBase(k, parent, { shape = 'rect', w, d, r = 1.4, top, rim, body }) {
  const g = k.group(parent)
  const make = (dw, dd) => shape === 'round' ? ellipseShape(dw / 2, dd / 2) : roundedRectShape(dw, dd, Math.min(r, dw / 2 - 0.01, dd / 2 - 0.01))
  const key = `${shape}${w}x${d}r${r}`
  k.add(g, k.slab(key + 'body', make(w - 0.5, d - 0.5), 1.0, 0.24, body || k.m.base), 0, -1.48, 0)
  k.add(g, k.slab(key + 'rim', make(w - 0.12, d - 0.12), 0.16, 0.06, rim || k.m.cobalt), 0, -0.3, 0)
  k.add(g, k.slab(key + 'top', make(w - 0.3, d - 0.3), 0.08, 0.06, top), 0, -0.14, 0)
  // a few pebbles tucked against the edge, like the film's islands
  for (let i = 0; i < 7; i++) {
    const a = rnd() * Math.PI * 2, rr = 0.12 + rnd() * 0.22
    const x = Math.cos(a) * (w / 2 - 0.55), z = Math.sin(a) * (d / 2 - 0.55)
    if (z < -d * 0.2) continue   // the back is usually walled
    const p = k.add(g, k.mesh(rockGeo(), k.m.baseLight), x, rr * 0.4, z, rnd() * 3, rnd(), rnd())
    p.scale.set(rr, rr * 0.7, rr * 1.1)
  }
  return g
}

let _rock
function rockGeo() {
  if (_rock) return _rock
  const g = smoothIco(1, 2), p = g.attributes.position, v = new THREE.Vector3()
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i)
    const n = 1 + 0.18 * Math.sin(v.x * 3.1 + v.y * 1.7) * Math.cos(v.z * 2.3 - v.y)
    v.multiplyScalar(n); p.setXYZ(i, v.x, v.y, v.z)
  }
  g.computeVertexNormals()
  return (_rock = g)
}

let _blob = []
function blobGeo(i) {
  if (_blob[i]) return _blob[i]
  const g = smoothIco(1, 5), p = g.attributes.position, v = new THREE.Vector3()
  for (let j = 0; j < p.count; j++) {
    v.fromBufferAttribute(p, j)
    const n = 1 + 0.07 * Math.sin(v.x * 4 + i * 2) * Math.sin(v.y * 3.3 + i) + 0.035 * Math.sin(v.z * 6 - i * 3)
    v.multiplyScalar(n); p.setXYZ(j, v.x, v.y, v.z)
  }
  g.computeVertexNormals()
  return (_blob[i] = g)
}

// A round toy tree: a trunk and three soft canopy blobs.
export function tree(k, s = 1, mat) {
  const g = new THREE.Group()
  k.add(g, k.cyl(0.12 * s, 0.17 * s, 1.5 * s, k.m.trunk, 14), 0, 0.75 * s, 0)
  const L = mat || k.m.leaf
  const parts = [[0, 2.0, 0, 0.95], [0.5, 1.75, 0.25, 0.7], [-0.45, 1.8, -0.2, 0.72], [0.05, 2.55, -0.1, 0.62]]
  parts.forEach(([x, y, z, r], i) => {
    const b = k.add(g, k.mesh(blobGeo(i % 3), i % 2 ? k.m.leaf2 : L), x * s, y * s, z * s)
    b.scale.setScalar(r * s)
  })
  return g
}

export function bush(k, s = 1) {
  const g = new THREE.Group()
  ;[[0, 0.3, 0, 0.42], [0.35, 0.24, 0.1, 0.32], [-0.3, 0.22, 0.05, 0.3]].forEach(([x, y, z, r], i) => {
    const b = k.add(g, k.mesh(blobGeo((i + 1) % 3), i ? k.m.leaf2 : k.m.leaf), x * s, y * s, z * s)
    b.scale.setScalar(r * s)
  })
  return g
}

// A potted plant: a turned pot and a fan of long leaves.
export function plant(k, s = 1, pot) {
  const g = new THREE.Group()
  k.add(g, k.lathe('pot', [[0, 0], [0.26, 0], [0.3, 0.06], [0.34, 0.5], [0.37, 0.56], [0.35, 0.6], [0, 0.6]], pot || k.m.white, 40), 0, 0, 0).scale.setScalar(s)
  k.add(g, k.cyl(0.32 * s, 0.32 * s, 0.02, k.m.trunk, 24), 0, 0.57 * s, 0)
  const n = 9
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + i * 0.4, tilt = 0.35 + (i % 3) * 0.22, len = (0.55 + (i % 4) * 0.12) * s
    const leaf = k.mesh(leafGeo(), i % 2 ? k.m.leaf : k.m.leaf2)
    leaf.scale.set(len, len, len)
    const pivot = k.add(g, new THREE.Group(), 0, 0.58 * s, 0, a)
    k.add(pivot, leaf, 0, 0, 0, 0, tilt)
  }
  return g
}
let _leaf
function leafGeo() {
  if (_leaf) return _leaf
  // a leaf: a flattened sphere stretched along +y, its base at the origin
  const g = new THREE.SphereGeometry(0.5, 16, 12)
  g.scale(0.32, 1, 0.07); g.translate(0, 0.5, 0)
  const p = g.attributes.position
  for (let i = 0; i < p.count; i++) { const y = p.getY(i); p.setZ(i, p.getZ(i) + y * y * 0.25) }   // a gentle curl
  g.computeVertexNormals()
  return (_leaf = g)
}

// A dumbbell lying along x: chrome handle, two round heads.
export function dumbbell(k, r = 0.15, mat) {
  const g = new THREE.Group(), len = 0.34 + r * 1.2
  k.add(g, k.cyl(0.03, 0.03, len, k.m.chrome, 12), 0, 0, 0, 0, 0, Math.PI / 2)
  for (const sx of [-1, 1]) {
    const h = k.add(g, k.puck(r, r * 1.15, r * 0.45, mat || k.m.blackRubber, 28), sx * (len / 2 - r * 0.1), 0, 0, 0, 0, Math.PI / 2)
    h.castShadow = true
  }
  return g
}

// A bumper plate standing on edge, its face toward +x.
export function plate(k, r = 0.5, w = 0.12, mat) {
  const g = new THREE.Group()
  k.add(g, k.puck(r, w, w * 0.4, mat, 48), 0, 0, 0, 0, 0, Math.PI / 2)
  k.add(g, k.puck(r * 0.22, w * 1.15, 0.01, k.m.steel, 24), 0, 0, 0, 0, 0, Math.PI / 2)
  return g
}

export function kettlebell(k, s = 1, mat) {
  const g = new THREE.Group()
  k.add(g, k.lathe('kb', [[0, 0], [0.2, 0], [0.3, 0.08], [0.34, 0.24], [0.3, 0.42], [0.18, 0.52], [0, 0.54]], mat, 40), 0, 0, 0).scale.setScalar(s)
  k.add(g, k.torus(0.17 * s, 0.045 * s, mat, Math.PI * 1.15, 32), 0, 0.5 * s, 0, 0, 0, -Math.PI * 0.075)
  return g
}

export function bottle(k, mat, s = 1) {
  const g = new THREE.Group()
  k.add(g, k.puck(0.09 * s, 0.42 * s, 0.04 * s, mat, 24), 0, 0.21 * s, 0)
  k.add(g, k.cyl(0.05 * s, 0.06 * s, 0.08 * s, k.m.white, 16), 0, 0.46 * s, 0)
  return g
}

// A pendant lamp hanging from y = 0 down by `drop`; returns the group and where its light is.
export function pendant(k, drop = 0.8, shadeMat) {
  const g = new THREE.Group()
  k.add(g, k.cyl(0.012, 0.012, drop, k.m.ink, 6), 0, -drop / 2, 0).castShadow = false
  k.add(g, k.lathe('shade', [[0.04, 0.2], [0.07, 0.19], [0.12, 0.1], [0.24, -0.04], [0.235, -0.05], [0.11, 0.08], [0.06, 0.17], [0.03, 0.18]], shadeMat || k.m.pBlack, 32), 0, -drop - 0.15, 0)
  k.add(g, k.sph(0.07, k.m.bulb, 16), 0, -drop - 0.18, 0).castShadow = false
  return { g, light: new THREE.Vector3(0, -drop - 0.3, 0) }
}

// A gym bench; `incline` lifts the back pad (radians).
export function bench(k, incline = 0, pad) {
  const g = new THREE.Group(), P = pad || k.m.fCobalt
  k.add(g, k.box(0.16, 0.08, 1.6, k.m.pBlack, 0.03), 0, 0.08, 0)
  k.add(g, k.box(0.55, 0.06, 0.12, k.m.pBlack, 0.03), 0, 0.04, -0.72)
  k.add(g, k.box(0.55, 0.06, 0.12, k.m.pBlack, 0.03), 0, 0.04, 0.72)
  k.add(g, k.box(0.08, 0.4, 0.08, k.m.pBlack, 0.02), 0, 0.3, 0.45)
  k.add(g, k.box(0.08, 0.4, 0.08, k.m.pBlack, 0.02), 0, 0.3, -0.35)
  k.add(g, k.box(0.42, 0.11, 0.55, P, 0.05), 0, 0.53, 0.42)
  const back = k.add(g, new THREE.Group(), 0, 0.53, 0.13, 0, incline)
  k.add(back, k.box(0.42, 0.11, 0.95, P, 0.05), 0, 0, -0.5)
  if (incline > 0.05) k.add(g, k.rod([0, 0.15, -0.3], [0, 0.5 + Math.sin(incline) * 0.6, 0.13 - Math.cos(incline) * 0.6], 0.03, k.m.pBlack), 0, 0, 0)
  return g
}

// A soft glow on the dark under an island, so it reads as floating in light.
export function underGlow(k, parent, w, d, color = 0x2F4BFF, o = 0.32) {
  const mat = new THREE.MeshBasicMaterial({ map: k.tex.glow, color, transparent: true, opacity: o, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })
  const p = k.add(parent, new THREE.Mesh(new THREE.PlaneGeometry(w * 1.7, d * 1.7), mat), 0, -1.7, 0, 0, -Math.PI / 2)
  p.renderOrder = -1
  return p
}

// A beam of light through a window: an additive plane, faded at its ends.
export function sunbeam(k, parent, w, h, color = 0xffe2b0, o = 0.12) {
  const c = document.createElement('canvas'); c.width = 64; c.height = 256
  const g = c.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 256)
  gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.25, 'rgba(255,255,255,.9)'); gr.addColorStop(1, 'rgba(255,255,255,0)')
  g.fillStyle = gr; g.fillRect(0, 0, 64, 256)
  const side = g.createLinearGradient(0, 0, 64, 0)
  side.addColorStop(0, 'rgba(0,0,0,1)'); side.addColorStop(0.2, 'rgba(0,0,0,0)'); side.addColorStop(0.8, 'rgba(0,0,0,0)'); side.addColorStop(1, 'rgba(0,0,0,1)')
  g.globalCompositeOperation = 'destination-out'; g.fillStyle = side; g.fillRect(0, 0, 64, 256)
  const t = new THREE.CanvasTexture(c)
  const mat = new THREE.MeshBasicMaterial({ map: t, color, transparent: true, opacity: o, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })
  const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat)
  p.renderOrder = 5
  parent.add(p)
  return p
}
