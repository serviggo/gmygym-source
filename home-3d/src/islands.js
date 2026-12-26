// The places of the home page, one island each, in the order of the page's sections: the app on
// an iPhone and an Apple Watch first (devices.js; the 3D world only, home/i18n.js `d`), then the
// seven places of the film (home/i18n.js `s`). Each builder returns
//   { group, radius, view: { target, az, el }, lamps: [{ p, color, intensity, distance }],
//     dive?, onFlight? (the gym's own flight to the next island), tick? (called every frame) }
// in the island's own coordinates: floor at y = 0, front toward +z. engine.js puts them in the world.
import * as THREE from 'three'
import { devices } from './devices.js'
import { islandBase, tree, bush, plant, dumbbell, plate, kettlebell, bottle, pendant, bench, underGlow, sunbeam } from './props.js'

const V = (x, y, z) => new THREE.Vector3(x, y, z)
const PI = Math.PI

export function buildIslands(k) {
  return [devices, gym, rack, dumbbells, machines, cardio, juice, home].map(f => f(k))
}

// ---- equipment used in more than one place ----
function treadmill(k) {
  const g = new THREE.Group()
  k.add(g, k.box(0.78, 0.16, 1.9, k.m.pBlack, 0.05), 0, 0.12, 0)
  k.add(g, k.box(0.6, 0.04, 1.78, k.m.blackRubber, 0.015), 0, 0.21, 0.02)
  for (const s of [-1, 1]) {
    k.add(g, k.box(0.1, 0.06, 1.9, k.m.pSlate, 0.02), s * 0.36, 0.22, 0)
    g.add(k.rod([s * 0.34, 0.2, -0.82], [s * 0.3, 1.25, -0.98], 0.04, k.m.pSlate))
    g.add(k.rod([s * 0.3, 1.08, -0.95], [s * 0.3, 1.08, -0.42], 0.022, k.m.chrome))
  }
  const con = k.add(g, new THREE.Group(), 0, 1.3, -0.98, 0, 0.45)
  k.add(con, k.box(0.8, 0.34, 0.12, k.m.pBlack, 0.04), 0, 0, 0)
  k.add(con, k.box(0.46, 0.22, 0.02, k.m.screen, 0.008), 0, 0.01, 0.065)
  return g
}

function exerciseBike(k) {
  const g = new THREE.Group()
  k.add(g, k.box(0.55, 0.08, 1.15, k.m.pBlack, 0.03), 0, 0.04, 0)
  k.add(g, k.puck(0.27, 0.08, 0.025, k.m.pCoral, 40), 0, 0.42, -0.36, 0, 0, PI / 2)
  g.add(k.rod([0, 0.08, 0.35], [0, 0.88, 0.14], 0.045, k.m.pSlate))
  g.add(k.rod([0, 0.08, -0.15], [0, 1.06, -0.46], 0.045, k.m.pSlate))
  g.add(k.rod([0, 0.4, 0.28], [0, 0.42, -0.3], 0.04, k.m.pSlate))
  k.add(g, k.box(0.26, 0.08, 0.36, k.m.ink, 0.04), 0, 0.92, 0.16)
  g.add(k.rod([-0.25, 1.08, -0.5], [0.25, 1.08, -0.5], 0.025, k.m.ink))
  k.add(g, k.box(0.22, 0.14, 0.06, k.m.screen, 0.02), 0, 1.16, -0.46, 0, 0.5)
  k.add(g, k.puck(0.09, 0.05, 0.01, k.m.steel, 20), 0, 0.42, 0.02, 0, 0, PI / 2)
  return g
}

function rower(k) {
  const g = new THREE.Group()
  k.add(g, k.box(2.4, 0.07, 0.16, k.m.pSlate, 0.03), 0.2, 0.34, 0)
  k.add(g, k.box(0.12, 0.32, 0.55, k.m.pBlack, 0.04), 1.35, 0.16, 0)
  k.add(g, k.box(0.16, 0.3, 0.6, k.m.pBlack, 0.04), -0.95, 0.15, 0)
  k.add(g, k.puck(0.33, 0.24, 0.06, k.m.pBlack, 40), -1.05, 0.42, 0, 0, PI / 2)
  k.add(g, k.puck(0.2, 0.25, 0.02, k.m.pCobalt, 32), -1.05, 0.42, 0, 0, PI / 2)
  k.add(g, k.box(0.34, 0.1, 0.32, k.m.fCobalt, 0.04), 0.45, 0.44, 0)
  for (const s of [-1, 1]) k.add(g, k.box(0.16, 0.05, 0.18, k.m.ink, 0.02), -0.55, 0.42, s * 0.14, 0, 0, 0.6)
  g.add(k.rod([-0.72, 0.64, -0.22], [-0.72, 0.64, 0.22], 0.025, k.m.ink))
  return g
}

function bike(k, frameMat) {
  const g = new THREE.Group()
  for (const x of [-0.42, 0.42]) {
    k.add(g, k.torus(0.3, 0.035, k.m.ink, PI * 2, 36), x, 0.33, 0)
    g.add(k.rod([x, 0.33, 0], [x, 0.33, 0.001], 0.03, k.m.steel))
  }
  const P = { r: [-0.42, 0.33, 0], f: [0.42, 0.33, 0], s: [-0.14, 0.8, 0], h: [0.3, 0.86, 0], b: [-0.04, 0.34, 0] }
  ;[[P.r, P.b], [P.b, P.s], [P.s, P.h], [P.b, P.h], [P.r, P.s], [P.h, P.f]].forEach(([a, b]) => g.add(k.rod(a, b, 0.028, frameMat)))
  k.add(g, k.box(0.24, 0.06, 0.12, k.m.ink, 0.03), -0.16, 0.85, 0)
  g.add(k.rod([0.3, 0.9, -0.22], [0.3, 0.9, 0.22], 0.02, k.m.ink))
  return g
}

function stack(k, parent, x, z, n, w = 0.46, d = 0.3) {
  for (let i = 0; i < n; i++) k.add(parent, k.box(w, 0.075, d, i === n - 1 ? k.m.pSlate : k.m.pBlack, 0.018), x, 0.2 + i * 0.085, z)
  for (const s of [-1, 1]) parent.add(k.rod([x + s * 0.12, 0.12, z], [x + s * 0.12, 2.7, z], 0.014, k.m.chrome))
}

// ---- 2. the gym from outside, its roof lifting off as the camera dives in ----------------
function gym(k) {
  const root = new THREE.Group()
  islandBase(k, root, { shape: 'round', w: 15, d: 12, top: k.m.grass, rim: k.m.white, body: k.m.base })
  underGlow(k, root, 15, 12)
  // the running track, its lane lines, the path to the door
  const ring = (rx, rz, hx, hz) => { const s = new THREE.Shape(); s.absellipse(0, 0, rx, rz, 0, PI * 2); const h = new THREE.Path(); h.absellipse(0, 0, hx, hz, 0, PI * 2, true); s.holes.push(h); return s }
  k.add(root, k.slab('track', ring(6.55, 5.05, 5.5, 4.1), 0.03, 0.015, k.m.coral), 0, 0.0, 0)
  k.add(root, k.slab('lane1', ring(6.06, 4.6, 5.99, 4.54), 0.03, 0.005, k.m.white), 0, 0.012, 0)
  k.add(root, k.box(1.5, 0.05, 2.4, k.m.greyFloor, 0.02), 0, 0.02, 3.3)

  const b = k.group(root, 0, 0, -0.3)
  const W = k.m.cobalt, In = k.m.white
  k.add(b, k.box(7.3, 0.26, 4.9, k.m.white, 0.06), 0, 0.13, 0)
  k.add(b, k.box(6.7, 0.04, 4.3, k.m.woodBox, 0.01), 0, 0.27, 0)
  // back and left walls, cobalt outside and white inside
  k.add(b, k.box(7.2, 3.2, 0.24, W, 0.05), 0, 1.84, -2.33)
  k.add(b, k.box(6.7, 3.0, 0.05, In, 0.02), 0, 1.78, -2.19)
  k.add(b, k.box(0.24, 3.2, 4.9, W, 0.05), -3.48, 1.84, 0)
  k.add(b, k.box(0.05, 3.0, 4.4, In, 0.02), -3.34, 1.78, 0)
  // right wall around a long window
  k.add(b, k.box(0.24, 3.2, 1.0, W, 0.05), 3.48, 1.84, -1.95)
  k.add(b, k.box(0.24, 3.2, 0.75, W, 0.05), 3.48, 1.84, 2.08)
  k.add(b, k.box(0.24, 0.6, 3.1, W, 0.04), 3.48, 0.54, 0.1)
  k.add(b, k.box(0.24, 0.52, 3.1, W, 0.04), 3.48, 3.18, 0.1)
  const sideWindow = [k.add(b, k.box(0.04, 2.1, 3.0, k.m.glass, 0.01), 3.48, 1.89, 0.1)]
  for (const z of [-0.6, 0.6]) sideWindow.push(k.add(b, k.box(0.09, 2.1, 0.07, k.m.pWhite, 0.02), 3.5, 1.89, z))
  // the front: pillars, glass and a glass door under a coral awning
  const F = 2.33
  for (const x of [-3.4, 3.4]) k.add(b, k.box(0.42, 3.2, 0.26, W, 0.05), x, 1.84, F)
  k.add(b, k.box(7.24, 0.52, 0.26, W, 0.05), 0, 3.18, F)
  for (const x of [-2.07, 2.07]) {
    k.add(b, k.box(2.32, 0.34, 0.26, W, 0.04), x, 0.43, F)
    k.add(b, k.box(2.3, 2.32, 0.04, k.m.glass, 0.01), x, 1.76, F)
    k.add(b, k.box(0.07, 2.32, 0.08, k.m.pWhite, 0.02), x, 1.76, F + 0.02)
  }
  for (const x of [-0.89, 0.89]) k.add(b, k.box(0.2, 2.64, 0.26, W, 0.04), x, 1.6, F)
  k.add(b, k.box(1.6, 0.36, 0.26, W, 0.04), 0, 2.74, F)
  for (const x of [-0.4, 0.4]) k.add(b, k.box(0.76, 2.28, 0.04, k.m.glass, 0.01), x, 1.42, F + 0.02)
  for (const x of [-0.78, 0, 0.78]) k.add(b, k.box(0.06, 2.3, 0.07, k.m.pWhite, 0.02), x, 1.42, F + 0.03)
  for (const x of [-0.13, 0.13]) b.add(k.rod([x, 1.1, F + 0.09], [x, 1.7, F + 0.09], 0.018, k.m.chrome))
  const aw = k.add(b, new THREE.Group(), 0, 2.98, F + 0.55, 0, 0.3)
  k.add(aw, k.box(2.3, 0.1, 1.15, k.m.coral, 0.04), 0, 0, 0)
  for (let i = 0; i < 7; i++) k.add(aw, k.sph(0.13, k.m.white, 14), -0.99 + i * 0.33, -0.02, 0.56).scale.set(1, 0.55, 0.5)
  k.add(b, k.box(2.0, 0.14, 0.55, k.m.white, 0.04), 0, 0.07, F + 0.45)
  // the roof, its own group so it can lift
  const roof = k.group(b, 0, 3.44, 0)
  k.add(roof, k.box(7.7, 0.3, 5.3, k.m.white, 0.1), 0, 0.15, 0)
  k.add(roof, k.box(7.5, 0.06, 5.1, k.m.slate, 0.02), 0, 0.31, 0)
  k.add(roof, k.box(1.3, 0.6, 0.9, k.m.slate, 0.08), 1.9, 0.62, -1.0)
  k.add(roof, k.puck(0.3, 0.05, 0.02, k.m.ink, 32), 1.9, 0.94, -1.0)
  k.add(roof, k.cyl(0.14, 0.14, 0.45, k.m.slate, 20), -1.9, 0.5, -1.4)
  k.add(roof, k.cyl(0.11, 0.11, 0.35, k.m.slate, 20), -2.4, 0.45, -1.0)
  k.add(roof, k.box(1.3, 0.16, 0.9, k.m.glassTint, 0.04), -0.4, 0.4, 0.5)
  for (const [x, z] of [[-1.6, -0.6], [1.5, -0.6], [-1.6, 1.0], [1.5, 1.0]]) k.add(roof, k.puck(0.26, 0.04, 0.015, k.m.lampGlow, 24), x, -0.02, z).castShadow = false
  // inside: treadmills by the window, a dumbbell rack, a bench, mats, a ball
  for (const z of [-1.0, 0.45]) k.add(b, treadmill(k), 2.25, 0.28, z, -PI / 2)
  const r = k.group(b, -1.2, 0.28, -1.75)
  k.add(r, k.box(2.8, 0.06, 0.48, k.m.pSlate, 0.02), 0, 0.72, 0, 0, -0.18)
  for (const x of [-1.35, 0, 1.35]) k.add(r, k.box(0.08, 0.72, 0.4, k.m.pBlack, 0.02), x, 0.36, 0)
  for (let i = 0; i < 6; i++) k.add(r, dumbbell(k, 0.1 + i * 0.013), -1.12 + i * 0.45, 0.85 + i * 0.006, 0, PI / 2)
  k.add(b, bench(k, 0.45), -0.7, 0.28, 0.5, 0.35)
  k.add(b, k.box(1.0, 0.04, 1.9, k.m.fCobalt, 0.02), -2.55, 0.3, 0.9)
  k.add(b, k.sph(0.34, k.m.coral, 32), -2.75, 0.62, -0.75)
  k.add(b, kettlebell(k, 0.5, k.m.coral), 0.6, 0.28, -1.6)
  k.add(b, kettlebell(k, 0.42, k.m.cobalt), 0.95, 0.28, -1.5)
  k.add(b, plant(k, 0.9), -2.95, 0.28, -1.75)
  k.add(b, plant(k, 0.7, k.m.coral), 2.9, 0.28, 1.75)
  k.add(b, k.box(0.03, 1.7, 2.6, k.m.mirror, 0.01), -3.3, 1.5, 0.3)

  // outside: trees, bushes, potted plants by the door, bikes, lamps
  k.add(root, tree(k, 1.3), -6.0, 0, 0.6)
  k.add(root, tree(k, 1.15), 5.9, 0, 0.9)
  k.add(root, tree(k, 0.95, k.m.leaf3), -4.7, 0, -3.7)
  k.add(root, tree(k, 1.05), 4.6, 0, -3.8)
  for (const [x, z, s] of [[-2.6, 2.75, 0.7], [-3.4, 2.5, 0.6], [3.2, 2.5, 0.62], [-5.2, 2.6, 0.55], [5.6, -1.6, 0.6]]) k.add(root, bush(k, s), x, 0, z)
  for (const x of [-1.3, 1.3]) k.add(root, plant(k, 0.55, k.m.coral), x, 0, 2.6)
  k.add(root, bike(k, k.m.pCoral), 2.3, 0, 2.95, 0.12)
  k.add(root, bike(k, k.m.pCobalt), 2.45, 0, 3.45, 0.12)
  for (const [x, z] of [[-4.5, 4.4], [4.6, 4.3], [-6.7, -1.0], [6.75, -0.6]]) {
    root.add(k.rod([x, 0, z], [x, 1.1, z], 0.035, k.m.pBlack))
    k.add(root, k.sph(0.1, k.m.lampGlow, 16), x, 1.18, z).castShadow = false
  }

  const roofBase = roof.position.clone()
  const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t) }
  return {
    group: root, radius: 8.2,
    view: { target: V(0, 1.2, -0.3), az: 0.55, el: 0.5 },
    lamps: [{ p: V(-1.3, 2.8, -0.6), color: 0xffc58a, intensity: 9, distance: 7 }, { p: V(1.5, 2.8, 0.0), color: 0xffc58a, intensity: 9, distance: 7 }],
    // The dive: in through the roof, across the room, up and out toward the next island.
    // The dive: in through the lifted roof, across the room between the treadmills and out
    // through the side window toward the next island. `at`: when (0..1 of the flight) the camera
    // passes each point; `mid` is above the gap.
    dive: {
      at: [0, 0.2, 0.38, 0.56, 0.7, 0.86, 1],
      cam: [null, V(-1.0, 9.0, 7.5), V(-1.8, 2.4, 1.2), V(1.2, 2.25, -0.45), V(5.6, 2.5, -0.7), 'mid', null],
      look: [null, V(0, 1.0, -0.3), V(2.4, 1.6, -0.8), V(6.5, 2.1, -0.6), 'midlook', 'midlook2', null],
    },
    onFlight(u) {
      const lift = sm(0.04, 0.18, u) * (1 - sm(0.38, 0.56, u))
      const open = u > 0.45 && u < 0.85
      sideWindow.forEach(o => { o.visible = !open })
      roof.position.set(roofBase.x - lift * 3.5, roofBase.y + lift * 9, roofBase.z - lift * 2.5)
      roof.rotation.set(-lift * 0.25, 0, lift * 0.18)
    },
  }
}

// ---- 2. the strength corner: power rack, loaded bar, plate tree, chalk ---------------------
function rack(k) {
  const root = new THREE.Group()
  islandBase(k, root, { w: 10.5, d: 8.5, r: 1.8, top: k.m.rubber, rim: k.m.baseLight })
  underGlow(k, root, 10.5, 8.5, 0xFF6A52, 0.2)
  k.add(root, k.box(3.6, 0.1, 3.8, k.m.woodBox, 0.03), 0, 0.05, -0.6)
  // two plaster walls framed in wood
  k.add(root, k.box(9.4, 4.2, 0.22, k.m.cream, 0.04), 0, 2.1, -3.7)
  k.add(root, k.box(0.22, 4.2, 5.8, k.m.cream, 0.04), -4.8, 2.1, -0.9)
  for (const [x, z] of [[-4.8, -3.7], [4.6, -3.7], [-4.8, 2.0]]) k.add(root, k.box(0.32, 4.5, 0.32, k.m.woodBox, 0.05), x, 2.25, z)
  k.add(root, k.box(9.7, 0.26, 0.32, k.m.woodBox, 0.05), -0.1, 4.38, -3.7)
  k.add(root, k.box(0.32, 0.26, 6.0, k.m.woodBox, 0.05), -4.8, 4.38, -0.85)
  const lamps = []
  for (const x of [-2.6, 0.2, 3.0]) {
    k.add(root, k.box(0.1, 0.1, 0.6, k.m.ink, 0.02), x, 4.2, -3.3)
    const p = pendant(k, 0.55); k.add(root, p.g, x, 4.2, -3.05)
  }
  // the power rack
  const R = k.group(root, 0, 0.1, -0.8)
  for (const x of [-1.25, 1.25]) {
    for (const z of [-0.95, 0.95]) k.add(R, k.box(0.17, 3.3, 0.17, k.m.pCobalt, 0.03), x, 1.65, z)
    k.add(R, k.box(0.17, 0.17, 2.07, k.m.pCobalt, 0.03), x, 3.38, 0)
    k.add(R, k.box(0.22, 0.1, 2.5, k.m.pBlack, 0.03), x, 0.05, 0)
    R.add(k.rod([x * 0.92, 0.85, -1.1], [x * 0.92, 0.85, 1.1], 0.035, k.m.chrome))
    k.add(R, k.box(0.12, 0.14, 0.24, k.m.pBlack, 0.03), x, 1.42, 1.1)
    for (let i = 0; i < 14; i++) k.add(R, k.cyl(0.025, 0.025, 0.02, k.m.ink, 8), x, 0.5 + i * 0.18, 1.04, 0, PI / 2)
  }
  for (const z of [-0.95, 0.95]) k.add(R, k.box(2.67, 0.17, 0.17, k.m.pCobalt, 0.03), 0, 3.38, z)
  R.add(k.rod([-1.25, 3.2, 1.05], [1.25, 3.2, 1.05], 0.028, k.m.chrome))
  // the bar on the hooks
  const bar = k.group(R, 0, 1.55, 1.12)
  bar.add(k.rod([-2.25, 0, 0], [2.25, 0, 0], 0.028, k.m.chrome))
  for (const s of [-1, 1]) {
    bar.add(k.rod([s * 1.48, 0, 0], [s * 2.2, 0, 0], 0.05, k.m.chrome))
    k.add(bar, k.puck(0.07, 0.06, 0.02, k.m.steel, 20), s * 1.45, 0, 0, 0, 0, PI / 2)
    k.add(bar, plate(k, 0.56, 0.15, k.m.coral), s * 1.6, 0, 0)
    k.add(bar, plate(k, 0.46, 0.13, k.m.cobalt), s * 1.76, 0, 0)
    k.add(bar, plate(k, 0.3, 0.08, k.m.blackRubber), s * 1.88, 0, 0)
  }
  // plate tree
  const T = k.group(root, 3.35, 0, -1.3)
  k.add(T, k.box(0.9, 0.1, 0.75, k.m.pBlack, 0.03), 0, 0.05, 0)
  k.add(T, k.box(0.13, 1.7, 0.13, k.m.pBlack, 0.03), 0, 0.9, 0)
  for (const y of [0.62, 1.32]) T.add(k.rod([-0.4, y, 0], [0.4, y, 0], 0.03, k.m.chrome))
  k.add(T, plate(k, 0.5, 0.14, k.m.coral), -0.18, 0.62, 0); k.add(T, plate(k, 0.5, 0.14, k.m.coral), -0.33, 0.62, 0)
  k.add(T, plate(k, 0.44, 0.13, k.m.cobalt), 0.18, 0.62, 0); k.add(T, plate(k, 0.44, 0.13, k.m.cobalt), 0.32, 0.62, 0)
  k.add(T, plate(k, 0.3, 0.09, k.m.blackRubber), -0.16, 1.32, 0); k.add(T, plate(k, 0.26, 0.08, k.m.blackRubber), 0.16, 1.32, 0)
  // chalk bowl, towel, bands, a shelf with a plant
  k.add(root, k.cyl(0.2, 0.26, 1.0, k.m.pBlack, 24), -3.3, 0.5, 1.0)
  k.add(root, k.lathe('bowl', [[0, 0], [0.18, 0], [0.32, 0.1], [0.36, 0.22], [0.34, 0.23], [0.3, 0.12], [0, 0.04]], k.m.steel, 40), -3.3, 1.0, 1.0)
  k.add(root, k.sph(0.29, k.m.chalk, 24), -3.3, 1.1, 1.0).scale.set(1, 0.32, 1)
  k.add(root, k.box(0.42, 0.05, 0.62, k.m.fCoral, 0.02), -3.1, 0.85, 1.25, 0.3, 0, -1.1)
  for (const [x, mat] of [[-2.6, k.m.coral], [-2.25, k.m.cobalt], [-1.9, k.m.pBlack]]) {
    k.add(root, k.cyl(0.03, 0.03, 0.25, k.m.chrome, 8), x, 2.75, -3.5, 0, PI / 2)
    k.add(root, k.torus(0.32, 0.028, mat, PI * 2, 40), x, 2.42, -3.52).scale.set(0.55, 1.15, 0.35)
  }
  k.add(root, k.box(1.3, 0.08, 0.38, k.m.woodBox, 0.03), 2.9, 2.5, -3.45)
  k.add(root, plant(k, 0.5), 2.7, 2.54, -3.45)
  k.add(root, bottle(k, k.m.coral, 0.9), 3.3, 2.54, -3.45)
  k.add(root, kettlebell(k, 0.75, k.m.coral), -2.5, 0, -2.7)
  k.add(root, kettlebell(k, 0.62, k.m.cobalt), -1.95, 0, -2.85)
  k.add(root, bush(k, 0.6), -4.2, 0, 3.2); k.add(root, bush(k, 0.5), 4.4, 0, 3.0)
  k.add(root, plant(k, 0.85), 4.1, 0, -3.0)
  return {
    group: root, radius: 6.6, view: { target: V(0, 1.7, -0.8), az: 0.5, el: 0.42 },
    lamps: [{ p: V(-1.3, 3.3, -2.5), color: 0xffbf80, intensity: 12, distance: 7 }, { p: V(1.7, 3.3, -2.5), color: 0xffbf80, intensity: 12, distance: 7 }],
  }
}

// ---- 3. free weights: a long rack of dumbbells before a mirror wall -----------------------
function dumbbells(k) {
  const root = new THREE.Group()
  islandBase(k, root, { w: 11.5, d: 7.6, r: 1.6, top: k.m.rubber, rim: k.m.cobalt })
  underGlow(k, root, 11.5, 7.6)
  for (const z of [-0.6, 2.6]) k.add(root, k.box(10.4, 0.012, 0.14, k.m.cobalt, 0.004), 0, 0.006, z)
  k.add(root, k.box(9.6, 2.9, 0.18, k.m.pWhite, 0.04), 0, 1.6, -3.2)
  k.add(root, k.box(9.2, 2.5, 0.03, k.m.mirror, 0.01), 0, 1.65, -3.09)
  for (const x of [-2.3, 0, 2.3]) k.add(root, k.box(0.07, 2.5, 0.05, k.m.pWhite, 0.02), x, 1.65, -3.06)
  // the two-tier rack
  const R = k.group(root, 0, 0, -1.85)
  for (const x of [-3.95, 0, 3.95]) {
    k.add(R, k.box(0.12, 1.25, 0.12, k.m.pWhite, 0.03), x, 0.62, -0.35)
    k.add(R, k.box(0.12, 0.7, 0.12, k.m.pWhite, 0.03), x, 0.35, 0.35)
    k.add(R, k.box(0.14, 0.08, 1.05, k.m.pWhite, 0.03), x, 0.04, 0)
  }
  k.add(R, k.box(8.0, 0.06, 0.44, k.m.pSlate, 0.02), 0, 1.15, -0.32, 0, 0.25)
  k.add(R, k.box(8.0, 0.06, 0.5, k.m.pSlate, 0.02), 0, 0.64, 0.25, 0, 0.18)
  const row = (n, r0, r1, y, z, tilt) => {
    const rs = Array.from({ length: n }, (_, i) => r0 + (r1 - r0) * (i / (n - 1)))
    const total = rs.reduce((a, r) => a + r * 2.3, 0) + (n - 1) * 0.06
    let x = -total / 2
    rs.forEach(r => { x += r * 1.15; k.add(R, dumbbell(k, r), x, y + r, z, PI / 2, tilt); x += r * 1.15 + 0.06 })
  }
  row(11, 0.1, 0.16, 1.16, -0.32, 0.25)
  row(9, 0.15, 0.24, 0.66, 0.25, 0.18)
  k.add(root, bench(k, 0.55), 0.8, 0, 1.3, 0.6)
  k.add(root, dumbbell(k, 0.16), 2.0, 0.16, 2.1, 0.4)
  k.add(root, dumbbell(k, 0.16), 2.3, 0.16, 1.7, 0.6)
  k.add(root, plant(k, 1.0), -4.8, 0, -1.4)
  k.add(root, bottle(k, k.m.cobalt), -3.3, 0, -0.5)
  k.add(root, bottle(k, k.m.coral, 0.9), 4.6, 0, 1.6)
  k.add(root, k.box(0.9, 0.04, 0.5, k.m.fWhite, 0.02), -2.4, 0.03, 1.6, 0.4)
  return {
    group: root, radius: 6.4, view: { target: V(0, 1.1, -0.7), az: 0.55, el: 0.44 },
    lamps: [{ p: V(-2.2, 2.8, -0.2), color: 0xfff0dc, intensity: 7, distance: 7 }, { p: V(2.4, 2.8, 0.2), color: 0xfff0dc, intensity: 7, distance: 7 }],
  }
}

// ---- 4. machines: cable crossover, lat pulldown, leg press --------------------------------
function machines(k) {
  const root = new THREE.Group()
  islandBase(k, root, { w: 11.5, d: 8.6, r: 1.6, top: k.m.rubber, rim: k.m.white })
  underGlow(k, root, 11.5, 8.6)
  const tower = (x, z, h = 3.6) => {
    for (const s of [-1, 1]) k.add(root, k.box(0.14, h, 0.14, k.m.pWhite, 0.03), x + s * 0.32, h / 2, z)
    k.add(root, k.box(0.8, 0.14, 0.5, k.m.pWhite, 0.03), x, h, z)
    k.add(root, k.box(0.95, 0.1, 0.9, k.m.pWhite, 0.03), x, 0.05, z)
    stack(k, root, x, z, 14)
  }
  // the cable crossover
  for (const x of [-3.9, -0.1]) {
    tower(x, -2.3)
    k.add(root, k.torus(0.09, 0.028, k.m.ink, PI * 2, 24), x, 2.9, -1.98, PI / 2)
    const hx = x + (x < -2 ? 0.35 : -0.35)
    root.add(k.rod([x, 2.82, -1.98], [hx, 1.45, -1.55], 0.012, k.m.ink))
    k.add(root, k.torus(0.1, 0.022, k.m.pCoral, PI * 2, 24), hx, 1.36, -1.55)
  }
  k.add(root, k.box(4.4, 0.14, 0.14, k.m.pWhite, 0.03), -2.0, 3.6, -2.3)
  for (const x of [-2.5, -1.5]) root.add(k.rod([x, 3.5, -2.2], [x, 3.25, -1.95], 0.025, k.m.chrome))
  // lat pulldown
  tower(2.5, -2.7, 3.3)
  k.add(root, k.box(0.14, 0.14, 1.5, k.m.pWhite, 0.03), 2.5, 3.3, -1.95)
  k.add(root, k.torus(0.08, 0.025, k.m.ink, PI * 2, 24), 2.5, 3.18, -1.25, PI / 2)
  root.add(k.rod([2.5, 3.12, -1.22], [2.5, 2.48, -1.22], 0.012, k.m.ink))
  root.add(k.rod([1.75, 2.45, -1.22], [3.25, 2.45, -1.22], 0.032, k.m.pCoral))
  for (const s of [-1, 1]) root.add(k.rod([2.5 + s * 0.75, 2.45, -1.22], [2.5 + s * 0.85, 2.3, -1.22], 0.03, k.m.pCoral))
  k.add(root, k.box(0.12, 0.66, 0.12, k.m.pWhite, 0.03), 2.5, 0.33, -1.1)
  k.add(root, k.box(0.55, 0.1, 0.5, k.m.fCobalt, 0.05), 2.5, 0.7, -1.1)
  k.add(root, k.cap(0.09, 0.42, k.m.fCobalt), 2.5, 1.02, -0.8, 0, 0, PI / 2)
  k.add(root, k.box(0.12, 1.0, 0.12, k.m.pWhite, 0.03), 2.5, 0.5, -0.8)
  k.add(root, k.box(0.6, 0.08, 1.9, k.m.pWhite, 0.03), 2.5, 0.04, -1.6)
  // leg press
  const L = k.group(root, 2.6, 0, 1.6, 0.4)
  k.add(L, k.box(0.95, 0.12, 2.8, k.m.pWhite, 0.04), 0, 0.06, 0)
  k.add(L, k.box(0.62, 0.12, 0.6, k.m.fCobalt, 0.05), 0, 0.52, 0.55, 0, 0.12)
  k.add(L, k.box(0.62, 0.12, 0.95, k.m.fCobalt, 0.05), 0, 0.95, 1.05, 0, 0.95)
  k.add(L, k.box(0.5, 0.42, 0.5, k.m.pWhite, 0.04), 0, 0.3, 0.6)
  for (const s of [-1, 1]) {
    L.add(k.rod([s * 0.36, 0.3, 0.1], [s * 0.36, 2.0, -1.25], 0.05, k.m.pWhite))
    k.add(L, k.box(0.1, 1.95, 0.1, k.m.pWhite, 0.03), s * 0.4, 0.98, -1.25)
    L.add(k.rod([s * 0.42, 0.62, 0.62], [s * 0.42, 0.62, 0.3], 0.025, k.m.pCoral))
    k.add(L, plate(k, 0.34, 0.09, k.m.blackRubber), s * 0.62, 1.2, -0.55)
    L.add(k.rod([s * 0.36, 1.2, -0.55], [s * 0.72, 1.2, -0.55], 0.04, k.m.chrome))
  }
  k.add(L, k.box(0.8, 0.8, 0.08, k.m.pSlate, 0.03), 0, 1.25, -0.62, 0, 0.68)
  // a flat bench, plants, a pair of dumbbells
  k.add(root, bench(k, 0, k.m.fCoral), -1.9, 0, 1.6, 1.25)
  k.add(root, plant(k, 0.85), -4.8, 0, 2.6)
  k.add(root, plant(k, 0.75), 4.85, 0, -3.1)
  k.add(root, dumbbell(k, 0.15), -3.6, 0.15, 0.5, 0.3)
  k.add(root, dumbbell(k, 0.15), -3.3, 0.15, 0.9, 0.5)
  return {
    group: root, radius: 6.6, view: { target: V(0, 1.6, -0.6), az: 0.5, el: 0.44 },
    lamps: [{ p: V(-2, 3.1, -0.7), color: 0xfff0dc, intensity: 8, distance: 7 }, { p: V(2.4, 3.1, 0.1), color: 0xfff0dc, intensity: 8, distance: 7 }],
  }
}

// ---- 5. cardio and recovery: treadmills facing tall windows, a rower, a stretching corner -
function cardio(k) {
  const root = new THREE.Group()
  islandBase(k, root, { w: 12, d: 8.6, r: 1.6, top: k.m.wood, rim: k.m.cobalt })
  underGlow(k, root, 12, 8.6)
  // the window wall and the day outside it
  for (const x of [-5.6, -3.45, -1.3, 0.85, 3.0]) k.add(root, k.box(0.15, 3.35, 0.2, k.m.pWhite, 0.03), x, 1.68, -3.5)
  k.add(root, k.box(8.8, 0.22, 0.24, k.m.pWhite, 0.04), -1.3, 3.36, -3.5)
  k.add(root, k.box(8.8, 0.3, 0.24, k.m.pWhite, 0.04), -1.3, 0.15, -3.5)
  for (const x of [-4.52, -2.37, -0.22, 1.92]) k.add(root, k.box(2.0, 2.92, 0.03, k.m.glass, 0.01), x, 1.75, -3.5)
  const out = k.add(root, new THREE.Mesh(new THREE.PlaneGeometry(10.5, 4.6), k.m.outside), -1.3, 2.0, -4.1)
  out.receiveShadow = false
  // the warm corner: a coral wall with lamps, shelves of small weights, a ball
  k.add(root, k.box(2.8, 3.4, 0.24, k.m.coral, 0.04), 4.4, 1.7, -3.5)
  k.add(root, k.box(0.24, 3.4, 3.2, k.m.cream, 0.04), 5.75, 1.7, -2.0)
  for (const x of [3.7, 5.0]) k.add(root, k.box(0.3, 0.16, 0.12, k.m.lampGlow, 0.04), x, 2.75, -3.35).castShadow = false
  for (const y of [0.42, 0.95]) k.add(root, k.box(2.2, 0.07, 0.42, k.m.woodBox, 0.02), 4.35, y, -3.12)
  for (const x of [3.4, 5.3]) k.add(root, k.box(0.07, 1.0, 0.42, k.m.woodBox, 0.02), x, 0.5, -3.12)
  for (let i = 0; i < 4; i++) {
    k.add(root, dumbbell(k, 0.08 + i * 0.012, i % 2 ? k.m.cobalt : k.m.coral), 3.75 + i * 0.4, 1.06 + i * 0.012, -3.12, PI / 2)
    k.add(root, dumbbell(k, 0.1 + i * 0.012, k.m.blackRubber), 3.75 + i * 0.4, 0.55 + i * 0.012, -3.12, PI / 2)
  }
  k.add(root, k.sph(0.45, k.m.coral, 40), 4.9, 0.45, -2.0)
  for (const [z, mat] of [[-0.7, k.m.cobalt], [-0.35, k.m.slate]]) k.add(root, k.cyl(0.13, 0.13, 0.62, mat, 24), 4.0, 0.13, z, 0, 0, PI / 2)
  k.add(root, k.box(1.05, 0.03, 2.0, k.m.fCobalt, 0.015), 3.9, 0.015, 1.3, 0.12)
  k.add(root, k.cyl(0.14, 0.14, 1.0, k.m.fCoral, 24), 2.7, 0.14, 1.9, 0.1, 0, PI / 2)
  // the machines
  for (const x of [-4.4, -2.75, -1.1]) k.add(root, treadmill(k), x, 0, -1.6)
  k.add(root, exerciseBike(k), 0.85, 0, -1.7)
  k.add(root, rower(k), -2.0, 0, 1.7)
  k.add(root, plant(k, 0.85), -5.2, 0, 2.6)
  k.add(root, plant(k, 0.7, k.m.coral), 2.15, 0, -2.85)
  // daylight falling in
  const b1 = sunbeam(k, root, 2.2, 5.2, 0xfff4dc, 0.09); b1.position.set(-2.5, 1.5, -1.9); b1.rotation.set(-0.95, 0, 0)
  const b2 = sunbeam(k, root, 2.2, 5.2, 0xfff4dc, 0.07); b2.position.set(0.4, 1.5, -1.9); b2.rotation.set(-0.95, 0, 0)
  return {
    group: root, radius: 7.0, view: { target: V(0, 1.3, -0.8), az: 0.5, el: 0.42 },
    lamps: [{ p: V(-1.6, 2.6, -2.4), color: 0xe9f1ff, intensity: 12, distance: 9 }, { p: V(4.3, 2.4, -2.6), color: 0xffb48a, intensity: 6, distance: 6 }],
  }
}

// ---- 6. the juice bar: a curved counter with a blender, fruit, water, a tablet ------------
function juice(k) {
  const root = new THREE.Group()
  islandBase(k, root, { shape: 'round', w: 11, d: 10, top: k.m.greyFloor, rim: k.m.cobalt, body: k.m.base })
  underGlow(k, root, 11, 10)
  const cz = -0.7, a0 = PI + 0.32, a1 = 2 * PI - 0.32
  const sector = (ro, ri) => {
    const s = new THREE.Shape()
    s.absarc(0, 0, ro, a0, a1, false)
    s.absarc(0, 0, ri, a1, a0, true)
    return s
  }
  const C0 = k.group(root, 0, 0, cz)
  k.add(C0, k.slab('cnt', sector(2.68, 2.05), 1.0, 0.04, k.m.white), 0, 0.04, 0)
  k.add(C0, k.slab('cnttop', sector(2.86, 1.92), 0.08, 0.03, k.m.woodLight), 0, 1.1, 0)
  k.add(C0, k.slab('cntkick', sector(2.6, 2.1), 0.06, 0.01, k.m.cobalt), 0, 0.0, 0)
  for (let i = 0; i <= 44; i++) {
    const a = a0 + (a1 - a0) * (i / 44)
    k.add(C0, k.cyl(0.045, 0.045, 0.92, k.m.white, 10), Math.cos(a) * 2.72, 0.58, -Math.sin(a) * 2.72)
  }
  const onTop = (a, r = 2.38) => [Math.cos(a) * r, 1.22, -Math.sin(a) * r]
  const mid = 1.5 * PI
  // blender
  {
    const [x, y, z] = onTop(mid + 0.18)
    k.add(C0, k.box(0.34, 0.22, 0.34, k.m.ink, 0.06), x, y + 0.11, z)
    k.add(C0, k.cyl(0.16, 0.12, 0.56, k.m.glass, 32), x, y + 0.5, z)
    k.add(C0, k.cyl(0.14, 0.11, 0.34, k.m.smoothie, 32), x, y + 0.4, z)
    k.add(C0, k.puck(0.17, 0.07, 0.02, k.m.ink, 32), x, y + 0.8, z)
  }
  // fruit bowl
  {
    const [x, y, z] = onTop(mid - 0.2)
    k.add(C0, k.lathe('fbowl', [[0, 0], [0.16, 0], [0.34, 0.1], [0.4, 0.22], [0.37, 0.22], [0.31, 0.12], [0, 0.05]], k.m.white, 40), x, y, z)
    for (const [dx, dz, mat, r] of [[0, 0, k.m.orange, 0.12], [0.16, 0.06, k.m.apple, 0.1], [-0.15, 0.05, k.m.orange, 0.11], [0.04, -0.15, k.m.lime, 0.09], [-0.05, 0.16, k.m.apple, 0.1]])
      k.add(C0, k.sph(r, mat, 20), x + dx, y + 0.18 + r * 0.6, z + dz)
    for (const s of [0, 0.25]) k.add(C0, k.torus(0.2, 0.045, k.m.banana, PI * 0.75, 20), x + 0.05, y + 0.36 + s * 0.1, z - 0.02, s * 2, PI / 2 + 0.4).scale.set(1, 1, 0.8)
  }
  // water glasses, bottles, a tablet on a stand, a small plant
  for (const da of [0.55, 0.66]) {
    const [x, y, z] = onTop(mid + da, 2.3)
    k.add(C0, k.cyl(0.075, 0.062, 0.24, k.m.glassTint, 24), x, y + 0.12, z)
    k.add(C0, k.cyl(0.066, 0.058, 0.15, k.m.water, 24), x, y + 0.08, z)
  }
  ;[[0.92, k.m.coral], [1.0, k.m.cobalt]].forEach(([da, mat]) => { const [x, y, z] = onTop(mid + da, 2.4); k.add(C0, bottle(k, mat, 0.9), x, y, z) })
  {
    const [x, y, z] = onTop(mid - 0.62)
    const t = k.group(C0, x, y, z, -0.62 + 0.25)
    k.add(t, k.box(0.18, 0.04, 0.14, k.m.ink, 0.02), 0, 0.02, 0)
    k.add(t, k.box(0.42, 0.3, 0.025, k.m.ink, 0.02), 0, 0.22, 0, 0, -0.35)
    k.add(t, k.box(0.36, 0.24, 0.01, k.m.screenWarm, 0.005), 0, 0.225, 0.016, 0, -0.35)
  }
  { const [x, y, z] = onTop(mid - 0.98); k.add(C0, plant(k, 0.38), x, y, z) }
  // stools
  for (const x of [-0.75, 0.75]) {
    const s = k.group(root, x, 0, 2.7)
    k.add(s, k.puck(0.24, 0.04, 0.015, k.m.chrome, 32), 0, 0.02, 0)
    k.add(s, k.cyl(0.035, 0.035, 0.78, k.m.chrome, 12), 0, 0.4, 0)
    k.add(s, k.torus(0.19, 0.016, k.m.chrome, PI * 2, 32), 0, 0.32, 0, 0, PI / 2)
    k.add(s, k.puck(0.25, 0.14, 0.06, k.m.fCobalt, 36), 0, 0.84, 0)
  }
  // the shelf behind the counter
  const S = k.group(root, -0.2, 0, -3.3)
  for (const x of [-1.3, 1.3]) k.add(S, k.box(0.08, 2.0, 0.45, k.m.woodBox, 0.02), x, 1.0, 0)
  for (const y of [0.45, 1.15, 1.95]) k.add(S, k.box(2.68, 0.07, 0.45, k.m.woodBox, 0.02), 0, y, 0)
  for (let i = 0; i < 3; i++) k.add(S, k.cap(0.11, 0.3, k.m.fWhite), -0.95 + i * 0.25, 2.11, 0, 0, 0, PI / 2)
  for (let i = 0; i < 3; i++) k.add(S, dumbbell(k, 0.09, k.m.cobalt), 0.15 + i * 0.35, 1.28, 0, PI / 2)
  for (let i = 0; i < 3; i++) k.add(S, k.cap(0.1, 0.28, i % 2 ? k.m.fCoral : k.m.fWhite), -0.9 + i * 0.24, 0.6, 0, 0, 0, PI / 2)
  k.add(S, bottle(k, k.m.coral, 0.9), 0.6, 0.48, 0); k.add(S, bottle(k, k.m.cobalt, 0.9), 0.85, 0.48, 0)
  k.add(S, bottle(k, k.m.white, 0.8), -0.6, 1.18, 0)
  k.add(root, plant(k, 1.15), -3.4, 0, 0.4)
  k.add(root, plant(k, 0.8, k.m.coral), 3.4, 0, -1.5)
  // a small rack of plates at the back right
  const T = k.group(root, 2.4, 0, -2.6)
  k.add(T, k.box(0.6, 0.08, 0.6, k.m.pBlack, 0.03), 0, 0.04, 0)
  k.add(T, k.box(0.1, 1.6, 0.1, k.m.pBlack, 0.03), 0, 0.8, 0)
  for (const [y, r, mat] of [[0.5, 0.36, k.m.blackRubber], [1.0, 0.3, k.m.cobalt], [1.4, 0.24, k.m.coral]]) k.add(T, plate(k, r, 0.08, mat), 0.1, y, 0)
  return {
    group: root, radius: 6.2, view: { target: V(0, 1.1, -0.4), az: 0.42, el: 0.42 },
    lamps: [{ p: V(0.3, 2.7, 0.8), color: 0xffd0a0, intensity: 10, distance: 7 }, { p: V(-1.6, 2.4, -2.2), color: 0xffd8b0, intensity: 5, distance: 6 }],
  }
}

// ---- 7. at home: a mat by a big sunny window, a kettlebell, small dumbbells, bands -------
function home(k) {
  const root = new THREE.Group()
  islandBase(k, root, { w: 11, d: 9, r: 1.6, top: k.m.wood, rim: k.m.cream, body: k.clay(0xC9BCA6, { roughness: 0.8 }) })
  underGlow(k, root, 11, 9, 0xFFB27A, 0.18)
  const Wl = k.m.cream, z = -3.8
  k.add(root, k.box(5.3, 4.2, 0.26, Wl, 0.04), -2.35, 2.1, z)
  k.add(root, k.box(1.15, 4.2, 0.26, Wl, 0.04), 4.38, 2.1, z)
  k.add(root, k.box(3.62, 0.92, 0.26, Wl, 0.03), 2.0, 0.46, z)
  k.add(root, k.box(3.62, 0.72, 0.26, Wl, 0.03), 2.0, 3.84, z)
  k.add(root, k.box(0.26, 4.2, 5.4, Wl, 0.04), -5.0, 2.1, -1.2)
  // the window
  for (const y of [0.92, 3.48]) k.add(root, k.box(3.74, 0.12, 0.32, k.m.pWhite, 0.03), 2.0, y, z)
  for (const x of [0.19, 3.81]) k.add(root, k.box(0.12, 2.68, 0.32, k.m.pWhite, 0.03), x, 2.2, z)
  k.add(root, k.box(0.07, 2.56, 0.1, k.m.pWhite, 0.02), 2.0, 2.2, z)
  k.add(root, k.box(3.6, 0.07, 0.1, k.m.pWhite, 0.02), 2.0, 2.3, z)
  k.add(root, k.box(3.6, 2.56, 0.02, k.m.glass, 0.005), 2.0, 2.2, z)
  k.add(root, k.box(3.95, 0.08, 0.5, k.m.pWhite, 0.03), 2.0, 0.92, z + 0.3)
  k.add(root, new THREE.Mesh(new THREE.PlaneGeometry(7, 4.6), k.m.outsideWarm), 2.0, 2.3, z - 0.9)
  root.add(k.rod([-0.3, 3.68, z + 0.3], [4.6, 3.68, z + 0.3], 0.025, k.m.chrome))
  for (const [x0, n] of [[3.95, 5], [-0.25, 3]]) for (let i = 0; i < n; i++)
    k.add(root, k.cyl(0.085, 0.12, 3.5, k.m.fCream, 14), x0 + i * 0.12, 1.9, z + 0.32 + (i % 2) * 0.05)
  // a framed print, a big plant, a cubby of towels
  k.add(root, k.box(1.2, 1.4, 0.06, k.m.pWhite, 0.02), -2.0, 2.6, z + 0.16)
  k.add(root, k.box(1.0, 1.2, 0.02, k.m.white, 0.005), -2.0, 2.6, z + 0.2)
  k.add(root, k.cyl(0.24, 0.24, 0.02, k.m.coral, 32), -2.15, 2.75, z + 0.21, 0, PI / 2)
  k.add(root, k.box(0.42, 0.5, 0.02, k.m.cobalt, 0.005), -1.82, 2.4, z + 0.22)
  k.add(root, k.box(0.5, 0.06, 0.02, k.m.leaf, 0.005), -2.05, 2.15, z + 0.22, 0, 0, 0.3)
  k.add(root, plant(k, 1.55), -0.55, 0, -3.0)
  const S = k.group(root, -4.45, 0, -1.9)
  for (const zz of [-1.0, 1.0]) k.add(S, k.box(0.8, 1.5, 0.07, k.m.woodBox, 0.02), 0, 0.75, zz)
  for (const y of [0.05, 0.75, 1.48]) k.add(S, k.box(0.8, 0.07, 2.07, k.m.woodBox, 0.02), 0, y, 0)
  for (let i = 0; i < 3; i++) k.add(S, k.cap(0.13, 0.42, i === 1 ? k.m.fCoral : k.m.fWhite), 0, 0.22, -0.6 + i * 0.32, 0, 0, PI / 2)
  for (let i = 0; i < 2; i++) k.add(S, k.cap(0.13, 0.42, k.m.fWhite), 0, 0.93, -0.6 + i * 0.32, 0, 0, PI / 2)
  k.add(S, bottle(k, k.m.cobalt, 0.9), 0, 0.79, 0.5)
  k.add(S, plant(k, 0.5), 0, 1.52, 0.4)
  // the workout on the floor
  k.add(root, k.box(1.5, 0.035, 3.6, k.m.fCobalt, 0.015), 1.7, 0.018, -0.3, 0.12)
  k.add(root, kettlebell(k, 1.05, k.m.coral), -0.7, 0, 0.9)
  k.add(root, dumbbell(k, 0.11, k.m.cobalt), 0.15, 0.11, 1.8, 0.5)
  k.add(root, dumbbell(k, 0.11, k.m.cobalt), 0.55, 0.11, 2.05, 0.35)
  k.add(root, k.torus(0.34, 0.03, k.m.coral, PI * 2, 40), 3.0, 0.03, 2.3, 0, PI / 2).scale.set(1.25, 0.8, 1)
  k.add(root, k.torus(0.3, 0.03, k.m.cobalt, PI * 2, 40), 3.45, 0.03, 1.85, 0, PI / 2).scale.set(1.25, 0.8, 1)
  const ph = k.group(root, 2.7, 0, 1.55, -2.6)
  k.add(ph, k.box(0.2, 0.04, 0.16, k.m.ink, 0.02), 0, 0.02, 0)
  k.add(ph, k.box(0.22, 0.42, 0.03, k.m.ink, 0.02), 0, 0.26, 0, 0, -0.3)
  k.add(ph, k.box(0.19, 0.37, 0.01, k.m.screen, 0.005), 0, 0.265, 0.018, 0, -0.3)
  k.add(root, bottle(k, k.m.coral), -1.4, 0, 1.75)
  // sunlight through the window: two beams and a warm patch on the floor
  const b1 = sunbeam(k, root, 1.7, 5.0, 0xffd9a0, 0.11); b1.position.set(1.2, 1.45, -2.5); b1.rotation.set(-0.85, 0.15, 0)
  const b2 = sunbeam(k, root, 1.7, 5.0, 0xffd9a0, 0.09); b2.position.set(2.9, 1.45, -2.5); b2.rotation.set(-0.85, 0.15, 0)
  const patch = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 2.6), new THREE.MeshBasicMaterial({ map: k.tex.glow, color: 0xffc27a, transparent: true, opacity: 0.32, blending: THREE.AdditiveBlending, depthWrite: false }))
  k.add(root, patch, 2.2, 0.04, -1.0, 0, -PI / 2)
  return {
    group: root, radius: 6.4, view: { target: V(0, 1.4, -1.0), az: 0.48, el: 0.4 },
    lamps: [{ p: V(2.0, 2.5, -2.6), color: 0xffcf96, intensity: 14, distance: 8 }, { p: V(-2.6, 2.8, -1.0), color: 0xfff0dd, intensity: 4, distance: 6 }],
  }
}
