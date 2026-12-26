// The camera's look after the render: ambient occlusion (big screens only), a soft bloom on lamps
// and windows, a tilt-shift blur that makes the islands read as miniatures and widens into a
// speed blur while the camera flies, then the tone curve, vignette, a touch of chromatic fringe
// and film grain.
import * as THREE from 'three'
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js'
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js'
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js'
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js'
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js'
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js'

const TiltShift = {
  uniforms: {
    tDiffuse: { value: null }, dir: { value: new THREE.Vector2(1, 0) }, res: { value: new THREE.Vector2(1, 1) },
    focus: { value: 0.5 }, band: { value: 0.16 }, amount: { value: 3.2 }, speed: { value: 0 }, center: { value: new THREE.Vector2(0.5, 0.5) },
  },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `
    uniform sampler2D tDiffuse; uniform vec2 dir, res, center; uniform float focus, band, amount, speed;
    varying vec2 vUv;
    void main() {
      float d = abs(vUv.y - focus);
      float r = amount * smoothstep(band, band + 0.38, d);
      r = max(r, speed * 9.0 * smoothstep(0.12, 0.75, length((vUv - center) * vec2(1.3, 1.0))));
      if (r < 0.05) { gl_FragColor = texture2D(tDiffuse, vUv); return; }
      vec4 sum = vec4(0.0); float ws = 0.0;
      for (int i = -6; i <= 6; i++) {
        float w = exp(-float(i * i) / 16.0);
        sum += texture2D(tDiffuse, vUv + dir * (float(i) * r / 6.0) / res) * w; ws += w;
      }
      gl_FragColor = sum / ws;
    }`,
}

// Keeps any overflowed or undefined pixel (a too-sharp highlight) out of the bloom.
const Clamp = {
  uniforms: { tDiffuse: { value: null } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `
    uniform sampler2D tDiffuse; varying vec2 vUv;
    void main() {
      vec4 c = texture2D(tDiffuse, vUv);
      if (any(isnan(c)) || any(isinf(c))) c = vec4(1.0);
      gl_FragColor = min(c, vec4(40.0));
    }`,
}

const Grade = {
  uniforms: { tDiffuse: { value: null }, time: { value: 0 }, aspect: { value: 1 }, ca: { value: 0.0015 }, grain: { value: 0.035 }, vignette: { value: 0.42 } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `
    uniform sampler2D tDiffuse; uniform float time, aspect, ca, grain, vignette;
    varying vec2 vUv;
    float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233)) + time) * 43758.5453); }
    void main() {
      vec2 c = vUv - 0.5;
      vec2 o = c * ca * (1.0 + dot(c, c) * 4.0);
      vec3 col = vec3(texture2D(tDiffuse, vUv - o).r, texture2D(tDiffuse, vUv).g, texture2D(tDiffuse, vUv + o).b);
      float v = smoothstep(0.95, 0.2, length(c * vec2(aspect, 1.0) * 0.82));
      col *= mix(1.0, v, vignette);
      col += (hash(vUv * 731.0) - 0.5) * grain;
      gl_FragColor = vec4(col, 1.0);
    }`,
}

export function createPost(renderer, scene, camera, tier) {
  const size = renderer.getDrawingBufferSize(new THREE.Vector2())
  const rt = new THREE.WebGLRenderTarget(size.x, size.y, { type: THREE.HalfFloatType, samples: tier ? 4 : 2 })
  const composer = new EffectComposer(renderer, rt)
  composer.addPass(new RenderPass(scene, camera))

  let gtao = null
  if (tier) {
    gtao = new GTAOPass(scene, camera, size.x, size.y)
    gtao.updateGtaoMaterial({ radius: 0.55, distanceExponent: 1.4, thickness: 1.2, scale: 1.1, samples: 16, distanceFallOff: 1 })
    gtao.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 6, rings: 2, samples: 16 })
    gtao.blendIntensity = 0.85
    composer.addPass(gtao)
  }
  composer.addPass(new ShaderPass(Clamp))
  const bloom = new UnrealBloomPass(new THREE.Vector2(size.x / 2, size.y / 2), 0.28, 0.45, 1.6)
  composer.addPass(bloom)
  const tiltH = new ShaderPass(TiltShift), tiltV = new ShaderPass(TiltShift)
  tiltV.uniforms.dir.value.set(0, 1)
  composer.addPass(tiltH); composer.addPass(tiltV)
  composer.addPass(new OutputPass())
  const grade = new ShaderPass(Grade)
  composer.addPass(grade)

  return {
    composer, gtao, bloom,
    setSize(w, h, pr) {
      composer.setPixelRatio(pr); composer.setSize(w, h)
      for (const t of [tiltH, tiltV]) t.uniforms.res.value.set(w * pr, h * pr)
      grade.uniforms.aspect.value = w / h
    },
    // focus: the screen height (0 bottom, 1 top) that stays sharp; speed: 0 at rest, 1 mid-flight
    frame(time, focus, speed, cx, cy, amount) {
      for (const t of [tiltH, tiltV]) {
        t.uniforms.focus.value = focus; t.uniforms.speed.value = speed; t.uniforms.center.value.set(cx, cy)
        t.uniforms.amount.value = amount
      }
      grade.uniforms.time.value = time % 100
      grade.uniforms.ca.value = 0.0008 + speed * 0.0022
      composer.render()
    },
  }
}
