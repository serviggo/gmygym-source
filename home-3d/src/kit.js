// The building blocks every island is made of: the palette, physically based materials, the
// textures drawn on a canvas at start (no image files), and small helpers that place rounded,
// toy-like shapes. Everything is made in code so the page downloads one script and nothing else.
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

export const C = {
  navy: 0x0E1330, cobalt: 0x2F4BFF, coral: 0xFF6A52, white: 0xF4F6FB, slate: 0x9AA3C4,
  cream: 0xEFE5D5, wood: 0xC98F5C, ink: 0x1A1C26, base: 0x343B5E, green: 0x67B84A, leaf: 0x3E9B47,
}

// ---- canvas textures ----------------------------------------------------------------------
function canvas(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h
  draw(c.getContext('2d'), w, h)
  return c
}
function rand(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296) }

function texture(c, srgb, repeat) {
  const t = new THREE.CanvasTexture(c)
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  t.anisotropy = 8
  if (srgb) t.colorSpace = THREE.SRGBColorSpace
  if (repeat) t.repeat.set(repeat[0], repeat[1])
  return t
}

function woodCanvas(base, seed) {
  return canvas(512, 512, (g, w, h) => {
    const r = rand(seed), rows = 8, ph = h / rows
    for (let i = 0; i < rows; i++) {
      let x = -r() * 300
      while (x < w) {
        const len = 180 + r() * 260, v = (r() - 0.5) * 26
        g.fillStyle = `rgb(${base[0] + v},${base[1] + v * 0.8},${base[2] + v * 0.6})`
        g.fillRect(x, i * ph, len, ph)
        // grain: thin darker strokes along the plank
        g.globalAlpha = 0.16
        for (let k = 0; k < 9; k++) {
          g.strokeStyle = r() < 0.5 ? 'rgba(90,50,20,1)' : 'rgba(255,230,190,1)'
          g.lineWidth = 0.6 + r() * 1.4
          g.beginPath()
          const y0 = i * ph + 4 + r() * (ph - 8), amp = 1 + r() * 3, f = 0.01 + r() * 0.03
          for (let xx = x; xx < x + len; xx += 6) g.lineTo(xx, y0 + Math.sin(xx * f + k) * amp)
          g.stroke()
        }
        g.globalAlpha = 1
        g.fillStyle = 'rgba(60,32,14,.55)'; g.fillRect(x, i * ph, 2, ph)
        x += len
      }
      g.fillStyle = 'rgba(60,32,14,.5)'; g.fillRect(0, i * ph, w, 2)
    }
  })
}

function speckleCanvas(bg, fleck, n, seed) {
  return canvas(256, 256, (g, w, h) => {
    const r = rand(seed)
    g.fillStyle = bg; g.fillRect(0, 0, w, h)
    for (let i = 0; i < n; i++) {
      g.fillStyle = fleck[(r() * fleck.length) | 0]
      g.globalAlpha = 0.25 + r() * 0.5
      g.fillRect(r() * w, r() * h, 1 + r() * 2, 1 + r() * 2)
    }
    g.globalAlpha = 1
  })
}

// Soft value noise, for the fine unevenness of a hand-made clay surface (a bump map).
function noiseCanvas(seed) {
  return canvas(256, 256, (g, w, h) => {
    const r = rand(seed)
    g.fillStyle = '#808080'; g.fillRect(0, 0, w, h)
    for (let i = 0; i < 2600; i++) {
      const x = r() * w, y = r() * h, s = 2 + r() * 10, v = r() < 0.5 ? 0 : 255
      g.fillStyle = `rgba(${v},${v},${v},${0.05 + r() * 0.06})`
      for (const [dx, dy] of [[0, 0], [w, 0], [-w, 0], [0, h], [0, -h]]) { g.beginPath(); g.arc(x + dx, y + dy, s, 0, 7); g.fill() }
    }
  })
}

function glowCanvas() {
  return canvas(128, 128, (g, w) => {
    const gr = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2)
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.35, 'rgba(255,255,255,.45)'); gr.addColorStop(1, 'rgba(255,255,255,0)')
    g.fillStyle = gr; g.fillRect(0, 0, w, w)
  })
}

// The view through a window: sky, a far city, trees.
function outsideCanvas(seed, warm) {
  return canvas(512, 320, (g, w, h) => {
    const r = rand(seed)
    const sky = g.createLinearGradient(0, 0, 0, h)
    sky.addColorStop(0, warm ? '#9cc7ff' : '#7fb4ff'); sky.addColorStop(0.65, warm ? '#ffe2c2' : '#dcefff'); sky.addColorStop(1, '#f6f3ea')
    g.fillStyle = sky; g.fillRect(0, 0, w, h)
    for (let i = 0; i < 4; i++) {   // soft clouds
      g.fillStyle = 'rgba(255,255,255,.55)'
      const cx = r() * w, cy = 20 + r() * 80
      for (let k = 0; k < 5; k++) { g.beginPath(); g.ellipse(cx + k * 18, cy + Math.sin(k) * 6, 26, 12, 0, 0, 7); g.fill() }
    }
    for (let layer = 0; layer < 2; layer++) {   // far towers, then nearer ones
      let x = -10
      while (x < w) {
        const bw = 24 + r() * 46, bh = (layer ? 70 : 110) + r() * (layer ? 90 : 120)
        g.fillStyle = layer ? '#b7c6dc' : '#d3dceb'
        g.fillRect(x, h - 70 - bh + layer * 30, bw, bh + 80)
        g.fillStyle = layer ? 'rgba(255,255,255,.55)' : 'rgba(255,255,255,.4)'
        for (let wy = h - 60 - bh + layer * 30; wy < h - 60; wy += 12)
          for (let wx = x + 5; wx < x + bw - 6; wx += 9) if (r() < 0.7) g.fillRect(wx, wy, 4, 6)
        x += bw + 4 + r() * 10
      }
    }
    for (let i = 0; i < 26; i++) {   // tree tops along the bottom
      g.fillStyle = r() < 0.5 ? '#5aa04a' : '#79b95a'
      g.beginPath(); g.arc(r() * w, h - 10 - r() * 30, 18 + r() * 22, 0, 7); g.fill()
    }
  })
}

// ---- the kit --------------------------------------------------------------------------------
export function createKit(tier) {
  const memo = new Map()
  const once = (key, make) => { if (!memo.has(key)) memo.set(key, make()); return memo.get(key) }

  const noise = texture(noiseCanvas(7), false)
  const tex = {
    noise,
    wood: texture(woodCanvas([201, 143, 92], 3), true, [0.22, 0.22]),
    woodBox: texture(woodCanvas([196, 136, 86], 9), true),
    woodLight: texture(woodCanvas([222, 176, 128], 5), true, [0.24, 0.24]),
    rubber: texture(speckleCanvas('#24273a', ['#5b6385', '#7d86a8', '#3a4060'], 2600, 4), true, [0.5, 0.5]),
    rubberBox: texture(speckleCanvas('#24273a', ['#5b6385', '#7d86a8', '#3a4060'], 2600, 4), true),
    grass: texture(speckleCanvas('#5eae45', ['#7cc65a', '#4c9a3a', '#8fd36a'], 5000, 2), true, [0.35, 0.35]),
    floorGrey: texture(speckleCanvas('#c9cedb', ['#aeb4c6', '#e6e9f1'], 1800, 6), true, [0.4, 0.4]),
    glow: texture(glowCanvas(), false),
    outside: texture(outsideCanvas(11, false), true),
    outsideWarm: texture(outsideCanvas(21, true), true),
  }
  tex.glow.wrapS = tex.glow.wrapT = THREE.ClampToEdgeWrapping
  tex.outside.wrapS = tex.outside.wrapT = THREE.ClampToEdgeWrapping
  tex.outsideWarm.wrapS = tex.outsideWarm.wrapT = THREE.ClampToEdgeWrapping

  const white = new THREE.Color(0xffffff)
  // Matte clay: the look of the film. A little sheen and a thin clearcoat give the soft highlight
  // of a painted model; the noise bump keeps large faces from looking like plastic.
  const clay = (color, o = {}) => once('clay' + color + JSON.stringify(Object.keys(o)) + (o.roughness || '') + (o.map ? o.map.uuid : ''), () =>
    new THREE.MeshPhysicalMaterial({
      color, roughness: 0.62, metalness: 0, clearcoat: 0.08, clearcoatRoughness: 0.5,
      sheen: 0.08, sheenRoughness: 0.8, sheenColor: white, bumpMap: noise, bumpScale: 0.35, ...o,
    }))
  const paint = (color) => once('paint' + color, () => new THREE.MeshPhysicalMaterial({
    color, roughness: 0.34, metalness: 0.1, clearcoat: 0.9, clearcoatRoughness: 0.18, bumpMap: noise, bumpScale: 0.12,
  }))
  const fabric = (color) => once('fabric' + color, () => new THREE.MeshPhysicalMaterial({
    color, roughness: 0.88, sheen: 1, sheenRoughness: 0.5, sheenColor: new THREE.Color(color).lerp(white, 0.5), bumpMap: noise, bumpScale: 0.8,
  }))
  const glow = (color, intensity) => once('glow' + color + intensity, () => new THREE.MeshStandardMaterial({
    color, emissive: color, emissiveIntensity: intensity, roughness: 0.4,
  }))

  const m = {
    base: clay(C.base, { roughness: 0.72 }),
    baseLight: clay(0x8d94b4, { roughness: 0.7 }),
    cobalt: clay(C.cobalt), coral: clay(C.coral), white: clay(C.white), slate: clay(C.slate),
    cream: clay(C.cream, { roughness: 0.8 }), ink: clay(C.ink, { roughness: 0.5 }),
    greyFloor: clay(0xffffff, { map: tex.floorGrey, roughness: 0.75 }),
    leaf: clay(C.leaf, { roughness: 0.5 }), leaf2: clay(0x58BA4E, { roughness: 0.5 }), leaf3: clay(0x2F8A45, { roughness: 0.5 }),
    trunk: clay(0x8A5A36, { roughness: 0.8 }),
    grass: clay(0xffffff, { map: tex.grass, roughness: 0.85 }),
    wood: clay(0xffffff, { map: tex.wood, roughness: 0.5 }),
    woodBox: clay(0xffffff, { map: tex.woodBox, roughness: 0.5 }),
    woodLight: clay(0xffffff, { map: tex.woodLight, roughness: 0.5 }),
    rubber: clay(0xffffff, { map: tex.rubber, roughness: 0.92, sheen: 0.1 }),
    rubberBox: clay(0xffffff, { map: tex.rubberBox, roughness: 0.92, sheen: 0.1 }),
    blackRubber: clay(0x1c1e27, { roughness: 0.78 }),
    pCobalt: paint(C.cobalt), pCoral: paint(C.coral), pWhite: paint(0xEEF1F7), pBlack: paint(0x22242c), pSlate: paint(0x7d859f),
    fCobalt: fabric(C.cobalt), fCoral: fabric(C.coral), fCream: fabric(0xF3EADC), fWhite: fabric(0xF7F7F4),
    chrome: new THREE.MeshPhysicalMaterial({ color: 0xE4E8F0, metalness: 1, roughness: 0.16 }),
    steel: new THREE.MeshPhysicalMaterial({ color: 0x9aa1b2, metalness: 1, roughness: 0.38 }),
    // not smoother: a sharper highlight of the sun overflows the half-float frame (Inf), and the
    // bloom spreads that over the whole screen
    mirror: new THREE.MeshPhysicalMaterial({ color: 0xdbe4f6, metalness: 1, roughness: 0.12 }),
    glass: tier
      ? new THREE.MeshPhysicalMaterial({ color: 0xf2f7ff, metalness: 0, roughness: 0.03, transmission: 1, thickness: 0.06, ior: 1.45, specularIntensity: 1 })
      : new THREE.MeshPhysicalMaterial({ color: 0xcfe0ff, metalness: 0, roughness: 0.04, transparent: true, opacity: 0.18, depthWrite: false }),
    glassTint: tier
      ? new THREE.MeshPhysicalMaterial({ color: 0xdfeaff, roughness: 0.05, transmission: 1, thickness: 0.4, ior: 1.33 })
      : new THREE.MeshPhysicalMaterial({ color: 0xbcd4ff, roughness: 0.05, transparent: true, opacity: 0.35, depthWrite: false }),
    water: new THREE.MeshPhysicalMaterial({ color: 0xbfe0ff, roughness: 0.05, transparent: true, opacity: 0.55, clearcoat: 1 }),
    smoothie: new THREE.MeshPhysicalMaterial({ color: 0xFF7A5C, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.15, sheen: 0.4 }),
    screen: new THREE.MeshStandardMaterial({ color: 0x0b1230, emissive: 0x5b84ff, emissiveIntensity: 1.6, roughness: 0.2 }),
    screenWarm: new THREE.MeshStandardMaterial({ color: 0x101525, emissive: 0xffb48a, emissiveIntensity: 1.3, roughness: 0.2 }),
    windowGlow: glow(0xffc283, 2.6),
    bulb: glow(0xffd29c, 9),
    lampGlow: glow(0xfff0c8, 5),
    outside: new THREE.MeshBasicMaterial({ map: tex.outside }),
    outsideWarm: new THREE.MeshBasicMaterial({ map: tex.outsideWarm }),
    orange: clay(0xFF9A2E, { roughness: 0.45 }), apple: clay(0xE03C3F, { roughness: 0.35, clearcoat: 0.8 }),
    banana: clay(0xFFD447, { roughness: 0.55 }), lime: clay(0x8BCB3F, { roughness: 0.45 }),
    chalk: clay(0xFBFBF8, { roughness: 1, sheen: 0.1 }),
  }
  for (const k of ['glass', 'glassTint']) m[k].envMapIntensity = 1.4

  // ---- geometry helpers ----
  const geo = (key, make) => once('g' + key, make)
  const mesh = (g, mat, shadow = true) => { const o = new THREE.Mesh(g, mat); o.castShadow = shadow; o.receiveShadow = true; return o }

  const box = (w, h, d, mat, r) => {
    r = Math.min(r == null ? Math.min(w, h, d) * 0.2 : r, w / 2 - 1e-3, h / 2 - 1e-3, d / 2 - 1e-3)
    return mesh(geo(`box${w}|${h}|${d}|${r}`, () => new RoundedBoxGeometry(w, h, d, 3, Math.max(r, 1e-3))), mat)
  }
  const cyl = (rt, rb, h, mat, seg = 32, open = false) => mesh(geo(`cyl${rt}|${rb}|${h}|${seg}|${open}`, () => new THREE.CylinderGeometry(rt, rb, h, seg, 1, open)), mat)
  const sph = (r, mat, seg = 28) => mesh(geo(`sph${r}|${seg}`, () => new THREE.SphereGeometry(r, seg, Math.round(seg * 0.7))), mat)
  const torus = (R, r, mat, arc = Math.PI * 2, seg = 48) => mesh(geo(`tor${R}|${r}|${arc}|${seg}`, () => new THREE.TorusGeometry(R, r, 14, seg, arc)), mat)
  const lathe = (key, pts, mat, seg = 48) => mesh(geo('lathe' + key, () => new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), seg)), mat)
  const cap = (r, len, mat) => mesh(geo(`cap${r}|${len}`, () => new THREE.CapsuleGeometry(r, len, 8, 20)), mat)

  // A rounded cylinder (a profile with soft edges, turned): plates, pots, stool seats, pucks.
  const puck = (r, h, bev, mat, seg = 48) => {
    bev = Math.min(bev, r * 0.5, h * 0.5)
    return lathe(`puck${r}|${h}|${bev}`, roundedProfile(r, h, bev), mat, seg)
  }

  // A rod between two points (frames, cables, bike tubes).
  const up = new THREE.Vector3(0, 1, 0)
  const rod = (a, b, r, mat, seg = 16) => {
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), len = A.distanceTo(B)
    const o = mesh(geo(`rod${r}|${len.toFixed(3)}|${seg}`, () => new THREE.CylinderGeometry(r, r, len, seg)), mat)
    o.position.copy(A).add(B).multiplyScalar(0.5)
    o.quaternion.setFromUnitVectors(up, B.clone().sub(A).normalize())
    return o
  }

  const add = (parent, o, x = 0, y = 0, z = 0, ry = 0, rx = 0, rz = 0) => {
    o.position.set(x, y, z); o.rotation.set(rx, ry, rz); parent.add(o); return o
  }
  const group = (parent, x = 0, y = 0, z = 0, ry = 0) => { const g = new THREE.Group(); return add(parent, g, x, y, z, ry) }

  // A slab cut from a 2D shape and stood up: the islands' bases, floors, counters.
  const slab = (key, shape, depth, bevel, mat) => {
    const g = geo('slab' + key + depth + bevel, () => {
      const e = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 5, curveSegments: 64 })
      e.rotateX(-Math.PI / 2); e.computeVertexNormals()
      return e
    })
    return mesh(g, mat)
  }

  return { THREE, C, tex, m, clay, paint, fabric, glow, mesh, box, cyl, sph, torus, lathe, cap, puck, rod, add, group, slab, once, tier }
}

export function roundedProfile(r, h, b) {
  const pts = [[0, -h / 2]]
  for (let i = 0; i <= 6; i++) { const a = -Math.PI / 2 + (i / 6) * Math.PI / 2; pts.push([r - b + Math.cos(a) * b, -h / 2 + b + Math.sin(a) * b]) }
  for (let i = 0; i <= 6; i++) { const a = (i / 6) * Math.PI / 2; pts.push([r - b + Math.cos(a) * b, h / 2 - b + Math.sin(a) * b]) }
  pts.push([0, h / 2])
  return pts
}

export function roundedRectShape(w, d, r) {
  const s = new THREE.Shape(), x = -w / 2, y = -d / 2
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r)
  s.lineTo(x + w, y + d - r); s.quadraticCurveTo(x + w, y + d, x + w - r, y + d)
  s.lineTo(x + r, y + d); s.quadraticCurveTo(x, y + d, x, y + d - r)
  s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y)
  return s
}

export function ellipseShape(rx, rz) {
  const s = new THREE.Shape(); s.absellipse(0, 0, rx, rz, 0, Math.PI * 2, false, 0); return s
}
