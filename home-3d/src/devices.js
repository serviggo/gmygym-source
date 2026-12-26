// The first place of the home page: the app itself, on an iPhone and an Apple Watch standing side
// by side, with a few widgets floating around them. The devices are made in code like everything
// else here; what their screens show are real pictures of the apps (home/devices.js, written by
// scripts/afitapp/home_devices.py from the press screenshots), which each screen cycles through.
// Until a picture has loaded, and if none ever does, a screen glows like the other screens of
// the world.
import * as THREE from 'three'
import { roundedRectShape } from './kit.js'
import { islandBase, underGlow } from './props.js'

const V = (x, y, z) => new THREE.Vector3(x, y, z)

// A flat rounded rectangle facing +z, with its picture stretched over the whole of it.
function panel(w, h, r) {
  const g = new THREE.ShapeGeometry(roundedRectShape(w, h, r), 12)
  const p = g.attributes.position, uv = g.attributes.uv
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / w + 0.5, p.getY(i) / h + 0.5)
  return g
}
// A rounded slab standing up, its front face at z = depth + bevel: a phone's body, a watch's case.
function body(w, h, r, depth, bevel) {
  const g = new THREE.ExtrudeGeometry(roundedRectShape(w - bevel * 2, h - bevel * 2, r - bevel), { depth, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 4, curveSegments: 24 })
  g.computeVertexNormals()
  return g
}

const loader = new THREE.TextureLoader()
function picture(src, k) {
  const t = loader.load(src)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = k.tier ? 8 : 4
  return t
}

// A screen that shows its pictures one after the other, each for `hold` seconds, fading across.
// Two panels a hair apart: the one in front fades in over the one behind, then they swap roles.
function screen(k, parent, w, h, r, z, list, hold, offset) {
  const mats = [0, 1].map(() => new THREE.MeshBasicMaterial({ color: 0x0b1230, toneMapped: false, transparent: true }))
  const geo = panel(w, h, r)
  const back = k.add(parent, new THREE.Mesh(geo, mats[0]), 0, 0, z), front = k.add(parent, new THREE.Mesh(geo, mats[1]), 0, 0, z + 0.004)
  back.renderOrder = 1; front.renderOrder = 2
  mats[1].opacity = 0
  const pics = (list || []).map(i => picture(i.src, k))
  const set = (m, t) => { if (m.map !== t) { m.map = t; m.color.setHex(0xffffff); m.needsUpdate = true } }
  const FADE = 0.7
  let shown = -1
  return time => {
    if (!pics.length) return
    const t = Math.max(0, time + offset), n = Math.floor(t / hold), into = t - n * hold
    const cur = pics[n % pics.length], next = pics[(n + 1) % pics.length]
    if (shown !== n) { shown = n; set(mats[0], cur); set(mats[1], next) }
    mats[1].opacity = pics.length > 1 && into > hold - FADE ? (into - (hold - FADE)) / FADE : 0
  }
}

export function devices(k) {
  const root = new THREE.Group()
  // A dark floor: the screens are the light here, and a white one glared under them.
  const floor = k.once('m-devfloor', () => k.clay(0x1c2452, { roughness: 0.55 }))
  islandBase(k, root, { shape: 'round', w: 12.5, d: 8.6, top: floor, rim: k.m.coral, body: k.m.base })
  underGlow(k, root, 12.5, 8.6)
  const D = (typeof window !== 'undefined' && window.HOME_DEVICES) || {}
  const ticks = []
  const titanium = k.once('m-titanium', () => new THREE.MeshPhysicalMaterial({ color: 0x3b3d45, metalness: 1, roughness: 0.34, clearcoat: 0.3, clearcoatRoughness: 0.4 }))
  const aluminium = k.once('m-aluminium', () => new THREE.MeshPhysicalMaterial({ color: 0xd4d7de, metalness: 1, roughness: 0.3 }))
  const glass = k.once('m-frontglass', () => new THREE.MeshPhysicalMaterial({ color: 0x05060a, roughness: 0.08, metalness: 0.2, clearcoat: 1, clearcoatRoughness: 0.05 }))

  // ---- the iPhone: 2.3 wide, 4.9 tall, leaning back a little on a low stand ----
  const PW = 2.3, PH = 4.9, PD = 0.2, PB = 0.035
  const phone = k.group(root, -2.15, 0, 0.1, 0.3)
  k.add(phone, k.puck(1.05, 0.14, 0.05, k.m.cobalt, 48), 0, 0.07, -0.25)
  const pg = new THREE.Group(); phone.add(pg); pg.position.set(0, 0.2 + PH / 2, 0); pg.rotation.x = -0.16
  k.add(pg, k.mesh(k.once('g-phone', () => body(PW, PH, 0.4, PD, PB)), titanium), 0, 0, -PD / 2)
  const pz = PD / 2 + PB
  k.add(pg, k.mesh(k.once('g-phoneglass', () => panel(PW - 0.07, PH - 0.07, 0.37)), glass, false), 0, 0, pz + 0.001)
  ticks.push(screen(k, pg, PW - 0.2, PH - 0.2, 0.31, pz + 0.003, D.phone, 4.4, 0))
  // the side buttons, and the prop that holds it up from behind
  k.add(pg, k.box(0.03, 0.62, 0.09, titanium, 0.012), PW / 2 + 0.008, 0.75, 0)
  for (const y of [1.05, 0.5]) k.add(pg, k.box(0.03, 0.4, 0.09, titanium, 0.012), -PW / 2 - 0.008, y, 0)
  phone.add(k.rod([0, 0.1, -0.85], [0, 2.9, -0.5], 0.05, k.m.chrome))

  // ---- the Apple Watch: a 2.0 by 2.4 case on a display arm, its band over and under it ----
  const CW = 2.0, CH = 2.4, CD = 0.4, CB = 0.075
  const watch = k.group(root, 2.35, 0, 0.35, -0.32)
  k.add(watch, k.puck(0.95, 0.14, 0.05, k.m.cobalt, 48), 0, 0.07, -0.5)
  const wg = new THREE.Group(); watch.add(wg); wg.position.set(0, 2.55, 0); wg.rotation.x = -0.1
  // the band first, so the case sits on it: two leaves that fall away behind the case
  const band = k.m.fCoral
  for (const s of [1, -1]) {
    k.add(wg, k.box(1.5, 1.25, 0.13, band, 0.06), 0, s * (CH / 2 + 0.45), -0.2, 0, s * 0.42)
    k.add(wg, k.box(1.5, 1.0, 0.13, band, 0.06), 0, s * (CH / 2 + 1.25), -0.72, 0, s * 0.95)
  }
  k.add(wg, k.mesh(k.once('g-watch', () => body(CW, CH, 0.62, CD, CB)), aluminium), 0, 0, -CD / 2)
  const wz = CD / 2 + CB
  k.add(wg, k.mesh(k.once('g-watchglass', () => panel(CW - 0.12, CH - 0.12, 0.56)), glass, false), 0, 0, wz + 0.001)
  ticks.push(screen(k, wg, CW - 0.34, (CW - 0.34) * 496 / 416, 0.4, wz + 0.003, D.watch, 4.4, -2.2))
  // the crown with its coral ring, and the side button under it
  k.add(wg, k.cyl(0.19, 0.19, 0.17, aluminium, 28), CW / 2 + 0.07, 0.45, 0, 0, 0, Math.PI / 2)
  k.add(wg, k.cyl(0.13, 0.13, 0.19, k.m.pCoral, 28), CW / 2 + 0.075, 0.45, 0, 0, 0, Math.PI / 2)
  k.add(wg, k.box(0.07, 0.62, 0.16, aluminium, 0.03), CW / 2 + 0.015, -0.42, 0)
  watch.add(k.rod([0, 0.1, -0.5], [0, 2.45, -0.42], 0.06, k.m.chrome))

  // ---- widgets, floating around the two: each a card that bobs on its own ----
  const SPOTS = [[-4.45, 3.6, -0.7, 0.42, 1.5], [4.5, 4.75, -0.9, -0.42, 1.5], [0.15, 5.85, -1.6, 0, 2.9], [0.2, 0.62, 2.35, 0, 2.5]]
  const cards = (D.widgets || []).slice(0, SPOTS.length).map((w, i) => {
    const [x, y, z, ry, width] = SPOTS[i], h = width * w.h / w.w
    const mat = new THREE.MeshBasicMaterial({ map: picture(w.src, k), transparent: true, toneMapped: false })
    const card = k.add(root, new THREE.Mesh(new THREE.PlaneGeometry(width, h), mat), x, y, z, ry, i === 3 ? -0.5 : 0)
    card.renderOrder = 3
    return { card, y, i }
  })
  ticks.push(time => { for (const c of cards) { c.card.position.y = c.y + Math.sin(time * 0.8 + c.i * 1.9) * 0.09; c.card.rotation.z = Math.sin(time * 0.5 + c.i) * 0.02 } })

  return {
    group: root, radius: 5.6,
    view: { target: V(0.1, 2.75, 0), az: 0.14, el: 0.13 },
    lamps: [{ p: V(0, 4.5, 5.0), color: 0xdfe6ff, intensity: 12, distance: 12 }, { p: V(-4.0, 2.2, 2.5), color: 0xffb9a8, intensity: 6, distance: 8 }],
    tick(time) { for (const f of ticks) f(time) },
  }
}
