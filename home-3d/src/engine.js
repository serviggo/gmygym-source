// The home page's 3D world: eight islands floating in the navy (the app on an iPhone and an Apple
// Watch, then the seven places of the gym), and a camera the page's scroll
// flies from one to the next. scroll-world.js still draws everything that is text (the copy, the
// section nav, the route rail, the hint) and lays out the scroll; this draws the picture under it.
//
// How scroll becomes a camera: scroll-world gives each section a stretch of the page (its
// `segments()`); p = section index + progress through it. Around each island the camera dwells
// (drifting slowly, so a scroll always moves something) while that section's copy is up, then
// flies to the next island over FLIGHT of a section. The flight that leaves the gym dives into it
// through its lifting roof (the island that has a `dive`); the others arc up over the gap.
import * as THREE from 'three'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { createKit } from './kit.js'
import { buildIslands } from './islands.js'
import { createPost } from './post.js'

const FIXED = /[?&]w3dfixed\b/.test(location.search)   // screenshots: no automatic quality steps
const DWELL_END = 0.48, FLIGHT = 0.62          // in sections; arrival is at k + 1 + 0.10
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x))
const smoother = x => { x = clamp(x); return x * x * x * (x * (x * 6 - 15) + 10) }

export function mount(cfg) {
  const world = cfg.world
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches
  const coarse = matchMedia('(hover: none) and (pointer: coarse)').matches
  const cores = navigator.hardwareConcurrency || 8
  const askTier = /[?&]w3dtier=(\d)/.exec(location.search)
  let tier = askTier ? +askTier[1] : (coarse || innerWidth < 760 || cores <= 4) ? 0 : 1

  const canvas = document.createElement('canvas')
  canvas.className = 'w3d-canvas'
  canvas.setAttribute('aria-hidden', 'true')
  const stage = document.querySelector('.sw-stage')
  stage.parentNode.insertBefore(canvas, stage)

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: 'high-performance', stencil: false })
  renderer.toneMapping = THREE.NeutralToneMapping
  renderer.toneMappingExposure = 1.0
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = THREE.PCFShadowMap

  const scene = new THREE.Scene()
  const FOG = new THREE.Color(0x111735)
  scene.fog = new THREE.Fog(FOG, 24, 75)
  const pmrem = new THREE.PMREMGenerator(renderer)
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture
  scene.environmentIntensity = 0.45

  const camera = new THREE.PerspectiveCamera(32, innerWidth / innerHeight, 0.1, 600)

  // ---- the world ----
  const kit = createKit(tier)
  const islands = buildIslands(kit)
  const N = islands.length
  const AZ = 0.5, right = new THREE.Vector3(Math.cos(AZ), 0, -Math.sin(AZ)), fwd = new THREE.Vector3(-Math.sin(AZ), 0, -Math.cos(AZ))
  const STEPS = [[33, -7, -2], [34, 8, 3], [33, -6, -2], [34, 9, 4], [35, -5, -3], [33, 8, 3], [34, -6, -1]]
  const DI = islands.findIndex(I => I.dive)      // the island whose flight onward is its own dive
  const anchors = [new THREE.Vector3()]
  STEPS.forEach(([r, f, h], i) => anchors.push(anchors[i].clone().addScaledVector(right, r).addScaledVector(fwd, f).add(new THREE.Vector3(0, h, 0))))
  islands.forEach((I, i) => { I.group.position.copy(anchors[i]); scene.add(I.group) })

  // lights: a warm key that casts the shadows and follows the camera's subject, a cool rim from
  // behind, sky and ground fill, and four lamps lent to the two islands nearest the camera
  scene.add(new THREE.HemisphereLight(0xcfd8ff, 0x232a4e, 0.4))
  const key = new THREE.DirectionalLight(0xffeedd, 3.4)
  key.castShadow = true
  const sc = key.shadow.camera; sc.left = sc.bottom = -12; sc.right = sc.top = 12; sc.near = 1; sc.far = 80
  key.shadow.mapSize.set(tier ? 2048 : 1024, tier ? 2048 : 1024)
  key.shadow.bias = -0.0004; key.shadow.normalBias = 0.025; key.shadow.radius = 3
  const rim = new THREE.DirectionalLight(0x8ea4ff, 1.15)
  const lightTarget = new THREE.Object3D()
  key.target = lightTarget; rim.target = lightTarget
  scene.add(key, rim, lightTarget)
  const KEY_DIR = new THREE.Vector3(-0.55, 1.0, 0.38).normalize(), RIM_DIR = new THREE.Vector3(0.7, 0.55, -1).normalize()
  const pool = Array.from({ length: 4 }, () => { const l = new THREE.PointLight(0xffffff, 0, 7, 2); scene.add(l); return l })

  // the sky: a dark dome, a little lighter toward the horizon, and slow motes of dust
  const dome = new THREE.Mesh(new THREE.SphereGeometry(400, 32, 16), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { top: { value: new THREE.Color(0x0a0e26) }, mid: { value: new THREE.Color(0x151c47) }, bot: { value: new THREE.Color(0x0d1232) } },
    vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'uniform vec3 top, mid, bot; varying vec3 vP; void main(){ float y = vP.y; vec3 c = y > 0.0 ? mix(mid, top, smoothstep(0.0, 0.6, y)) : mix(mid, bot, smoothstep(0.0, 0.5, -y)); gl_FragColor = vec4(c, 1.0); }',
  }))
  dome.renderOrder = -10
  scene.add(dome)
  const box = new THREE.Box3(); anchors.forEach(a => box.expandByPoint(a)); box.expandByScalar(40)
  const motes = new Float32Array(1600 * 3)
  for (let i = 0; i < motes.length; i += 3) {
    motes[i] = box.min.x + Math.random() * (box.max.x - box.min.x)
    motes[i + 1] = -18 + Math.random() * 46
    motes[i + 2] = box.min.z + Math.random() * (box.max.z - box.min.z)
  }
  const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(motes, 3))
  const points = new THREE.Points(pg, new THREE.PointsMaterial({ size: 0.16, map: kit.tex.glow, color: 0xa9b8ff, transparent: true, opacity: 0.6, depthWrite: false, blending: THREE.AdditiveBlending }))
  scene.add(points)

  const post = createPost(renderer, scene, camera, tier)

  // ---- framing ----
  let W = 0, H = 0, pr = 1, quality = 1, wide = true, dive = null, baseFov = 32
  const fitDist = R => {
    const tV = Math.tan(THREE.MathUtils.degToRad(baseFov / 2)), tH = tV * camera.aspect
    return wide ? Math.max(R / (tH * 0.7), (R * 0.62) / (tV * 0.88), 12) : Math.max(R / (tH * 1.3), (R * 0.62) / (tV * 0.5), 12)
  }
  function pose(i, phase, out) {
    const I = islands[i], v = I.view
    const az = v.az + (phase - 0.2) * 0.22, el = v.el - (phase - 0.2) * 0.05
    const d = fitDist(I.radius) * (1.03 - phase * 0.07)
    out.target.copy(anchors[i]).add(v.target)
    out.pos.set(Math.cos(el) * Math.sin(az), Math.sin(el), Math.cos(el) * Math.cos(az)).multiplyScalar(d).add(out.target)
    out.d = d
    return out
  }
  const mk = () => ({ pos: new THREE.Vector3(), target: new THREE.Vector3(), d: 20 })
  const A = mk(), B = mk(), tmp = new THREE.Vector3(), tmp2 = new THREE.Vector3()

  function buildDive() {
    const I = islands[DI]; if (!I || DI >= N - 1) return null
    pose(DI, DWELL_END, A); pose(DI + 1, 0.1, B)
    const c = anchors[DI], named = {
      mid: c.clone().lerp(B.pos, 0.5).add(new THREE.Vector3(0, 9, 0)),
      midlook: c.clone().lerp(B.target, 0.6), midlook2: c.clone().lerp(B.target, 0.92),
    }
    const at = (list, j, first, lastV) => j === 0 ? first.clone() : j === list.length - 1 ? lastV.clone() : typeof list[j] === 'string' ? named[list[j]] : list[j].clone().add(c)
    const cam = I.dive.cam.map((p, j, l) => at(l, j, A.pos, B.pos)), lk = I.dive.look.map((p, j, l) => at(l, j, A.target, B.target))
    return { at: I.dive.at, cam: new THREE.CatmullRomCurve3(cam, false, 'centripetal'), look: new THREE.CatmullRomCurve3(lk, false, 'centripetal') }
  }
  // flight progress -> curve parameter, so the camera passes each point at its time in `at`
  function diveParam(e) {
    const at = dive.at, n = at.length - 1
    let j = 0; while (j < n - 1 && e > at[j + 1]) j++
    return (j + clamp((e - at[j]) / (at[j + 1] - at[j]))) / n
  }

  function resize(force) {
    const w = innerWidth, h = innerHeight
    if (!force && coarse && w === W && Math.abs(h - H) < 160) return   // a phone's URL bar
    W = w; H = h
    wide = w / h > 1.05
    pr = Math.min(devicePixelRatio || 1, tier ? 1.75 : 1.5) * quality
    renderer.setPixelRatio(pr); renderer.setSize(w, h, false)
    camera.aspect = w / h
    camera.fov = baseFov = wide ? 32 : 44
    if (w > 860) camera.setViewOffset(w, h, -0.17 * w, 0, w, h)
    else if (!wide) camera.setViewOffset(w, h, 0, 0.19 * h, w, h)
    else camera.clearViewOffset()
    camera.updateProjectionMatrix()
    post.setSize(w, h, pr)
    dive = buildDive()
  }

  // ---- scroll ----
  function scrollP() {
    const segs = world.segments(), y = scrollY
    let i = 0
    for (let k = 0; k < segs.length; k++) if (y >= segs[k].start) i = k
    const s = segs[i]
    return i + clamp((y - s.start) / Math.max(1, s.end - s.start))
  }
  function stateAt(p) {
    for (let k = 0; k < N - 1; k++) if (p >= k + DWELL_END && p <= k + DWELL_END + FLIGHT) return { k, u: (p - k - DWELL_END) / FLIGHT }
    const k = clamp(Math.floor(p - 0.1), 0, N - 1)
    return { k, u: -1, phase: Math.min(p - k, 0.75) }
  }

  // ---- pointer parallax (desktop) ----
  let px = 0, py = 0, spx = 0, spy = 0
  if (!coarse && !reduce) addEventListener('pointermove', e => { px = e.clientX / innerWidth * 2 - 1; py = e.clientY / innerHeight * 2 - 1 }, { passive: true })

  // ---- frame ----
  const pos = new THREE.Vector3(), look = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0)
  const cover = document.getElementById('features')
  let pS = null, vel = 0, last = performance.now(), time = 0, intro = reduce || FIXED ? 1 : 0, ready = false
  let perfT = 0, perfN = 0, perfAcc = 0, degraded = 0

  function frame(now) {
    requestAnimationFrame(frame)
    const dt = Math.min(0.05, (now - last) / 1000); last = now
    if (document.hidden || !ready) return
    if (cover && cover.getBoundingClientRect().top < -160) return   // the footer covers the canvas
    time += dt
    const p = scrollP()
    const prev = pS == null ? p : pS
    pS = (pS == null || reduce || FIXED) ? p : pS + (p - pS) * (1 - Math.exp(-dt * 5))
    vel += (Math.abs(pS - prev) / Math.max(dt, 1e-3) - vel) * 0.2
    const st = stateAt(pS)
    let roll = 0, flightU = -1, d, fovBoost = 0
    if (st.u < 0) {
      pose(st.k, st.phase, A); pos.copy(A.pos); look.copy(A.target); d = A.d
    } else {
      flightU = st.u
      const e = smoother(st.u)
      pose(st.k, DWELL_END, A); pose(st.k + 1, 0.1, B)
      d = A.d + (B.d - A.d) * e
      if (st.k === DI && dive) {
        const s = diveParam(st.u); dive.cam.getPoint(s, pos); dive.look.getPoint(s, look)
      } else {
        const D = tmp.copy(B.target).sub(A.target), len = D.length()
        const lift = 3 + len * 0.12, back = len * 0.32
        const c1 = tmp2.copy(A.pos).addScaledVector(D, 0.22).add(new THREE.Vector3(0, lift, 0)).addScaledVector(A.pos.clone().sub(A.target).normalize(), back)
        const c2 = B.pos.clone().addScaledVector(D, -0.22).add(new THREE.Vector3(0, lift * 0.6, 0)).addScaledVector(B.pos.clone().sub(B.target).normalize(), back * 0.8)
        const q = 1 - e
        pos.copy(A.pos).multiplyScalar(q * q * q).addScaledVector(c1, 3 * q * q * e).addScaledVector(c2, 3 * q * e * e).addScaledVector(B.pos, e * e * e)
        look.copy(A.target).lerp(B.target, smoother((st.u - 0.05) / 0.5))
        fovBoost = Math.sin(Math.PI * st.u) * 9
        roll = Math.sin(Math.PI * st.u) * 0.055 * Math.sign(D.dot(right) || 1)
      }
    }
    if (DI >= 0 && islands[DI].onFlight) islands[DI].onFlight(st.k === DI && st.u >= 0 ? st.u : st.k > DI ? 1 : 0)
    for (const I of islands) if (I.tick && I.group.visible) I.tick(time)

    // the opening shot: from high and far, settling onto the first island
    if (intro < 1) {
      intro = Math.min(1, intro + dt / 3.2)
      const q = 1 - smoother(intro)
      pos.addScaledVector(tmp.copy(pos).sub(look), q * 0.7).add(tmp.set(0, q * 7, 0)).addScaledVector(right, -q * 5)
    }
    spx += (px - spx) * (1 - Math.exp(-dt * 3)); spy += (py - spy) * (1 - Math.exp(-dt * 3))
    const fov = baseFov + fovBoost
    if (Math.abs(camera.fov - fov) > 0.01) { camera.fov = fov; camera.updateProjectionMatrix() }
    camera.position.copy(pos)
    camera.up.copy(up)
    camera.lookAt(look)
    camera.position.addScaledVector(tmp.set(1, 0, 0).applyQuaternion(camera.quaternion), spx * 0.55)
    camera.position.addScaledVector(tmp.set(0, 1, 0).applyQuaternion(camera.quaternion), -spy * 0.3)
    camera.lookAt(look)
    if (roll) camera.rotateZ(roll)
    dome.position.copy(camera.position)
    scene.fog.near = d * 1.15; scene.fog.far = d * 1.15 + 52

    // islands near the camera are drawn, bob a little, and get the lamps
    const t = st.u < 0 ? st.k : st.k + smoother(st.u)
    islands.forEach((I, i) => {
      I.group.visible = Math.abs(t - i) < 2.2
      if (!reduce) { I.group.position.y = anchors[i].y + Math.sin(time * 0.55 + i * 1.7) * 0.09; I.group.rotation.z = Math.sin(time * 0.4 + i) * 0.004 }
    })
    const i0 = Math.floor(t), w1 = t - i0
    ;[[i0, 1 - w1, 0], [Math.min(i0 + 1, N - 1), i0 + 1 < N ? w1 : 0, 2]].forEach(([i, w, o]) => {
      islands[i].lamps.forEach((L, j) => {
        const l = pool[o + j]; if (!l) return
        l.position.copy(L.p).add(islands[i].group.position)
        l.color.setHex(L.color); l.intensity = L.intensity * w; l.distance = L.distance
      })
    })
    lightTarget.position.copy(look); lightTarget.updateMatrixWorld()
    key.position.copy(look).addScaledVector(KEY_DIR, 35)
    rim.position.copy(look).addScaledVector(RIM_DIR, 30)
    points.position.y = Math.sin(time * 0.07) * 1.2

    const blur = reduce ? 0 : clamp(vel * 1.4 - 0.08)
    camera.updateMatrixWorld()
    const f = tmp.copy(look).project(camera)
    const inside = flightU >= 0 && st.k === DI ? Math.sin(Math.PI * clamp((flightU - 0.15) / 0.55)) : 0
    post.frame(time, clamp(f.y * 0.5 + 0.5, 0.2, 0.8), blur, clamp(f.x * 0.5 + 0.5), clamp(f.y * 0.5 + 0.5), 3.2 * pr * (1 - 0.8 * inside))

    // Too slow for this machine? Step down: ambient occlusion off, then fewer pixels.
    if (!FIXED && (perfT += dt) > 2.5) {
      perfN++; perfAcc += dt
      if (perfN >= 90) {
        const avg = perfAcc / perfN; perfN = 0; perfAcc = 0
        if (avg > 0.026 && degraded < 3) {
          degraded++
          if (post.gtao && post.gtao.enabled) post.gtao.enabled = false
          else { quality = Math.max(0.55, quality * 0.8); resize(true) }
        }
      }
    }
  }

  addEventListener('resize', () => resize(false))
  addEventListener('orientationchange', () => setTimeout(() => resize(true), 200))
  resize(true)
  window.__w3d = { renderer, scene, camera, tier: () => tier, degraded: () => degraded }

  // Compile every shader before the first frame is shown, then fade the canvas in.
  islands.forEach(I => { I.group.visible = true })
  const show = () => { ready = true; requestAnimationFrame(() => canvas.classList.add('is-ready')) }
  ;(renderer.compileAsync ? renderer.compileAsync(scene, camera) : Promise.resolve()).then(show, show)
  requestAnimationFrame(frame)
}
