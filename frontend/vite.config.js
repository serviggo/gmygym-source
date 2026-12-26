import { readFileSync, writeFileSync, existsSync, rmSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { lazyAssets, stampSw } from './scripts/sw-stamp.mjs'
import { brandBoot, BRAND_COLORS } from './scripts/brand-boot.mjs'
import { mobileViewport } from './src/lib/viewport-zoom.js'

const backend = process.env.API_TARGET || 'http://127.0.0.1:3000'
// The API refuses a state-changing request that a browser sent from anywhere other than its own
// ORIGIN (the CSRF guard in api/server.js). The dev server is on a different port, so the page's
// real Origin is not ORIGIN — modern browsers get through on Sec-Fetch-Site: same-origin, and
// presenting the expected Origin here covers the ones that don't send it. Match your .env if you
// changed ORIGIN: API_ORIGIN=https://gym.example.com npm run dev
const apiOrigin = process.env.API_ORIGIN || 'http://localhost:8080'
// Exercise media: served straight from catalogue/media in dev (see catalogueMedia below), or
// proxied to a server of your choice with MEDIA_TARGET.
const media = process.env.MEDIA_TARGET
const catalogueMedia = {
  name: 'opengym-catalogue-media',
  configureServer(server) {
    if (media) return
    const dirs = { '/exercise-media/still/': ['still', '.webp'], '/exercise-media/clip/': ['clip', '.mp4'] }
    const root = resolve(fileURLToPath(new URL('.', import.meta.url)), '../catalogue/media')
    // afitapp's own pictures of the gear (catalogue/media-afitapp/gear, built by
    // scripts/afitapp/build_gear_media): the web image serves them under exercise-media/own/.
    // The coaches' portraits too (catalogue/media-afitapp/coach, scripts/afitapp/build_coach_avatars), and the 3D
    // player with the exercise movements and their pictures (player/<hash>/, anim/, thumb/<key>/: the exercise
    // library's tools/merge_to_app.mjs).
    const ownRoot = resolve(fileURLToPath(new URL('.', import.meta.url)), '../catalogue/media-afitapp')
    const types = { webp: 'image/webp', js: 'text/javascript', json: 'application/json', gz: 'application/octet-stream' }
    server.middlewares.use((req, res, next) => {
      const m = /^\/exercise-media\/own\/(gear|coach|player|anim|thumb)\//.exec(req.url)
      if (!m) return next()
      const name = decodeURIComponent(req.url.slice(m[0].length).split('?')[0])
      const file = join(ownRoot, m[1], name)
      const ok = /^(gear|coach)$/.test(m[1]) ? /^[a-z0-9@.-]+\.webp$/.test(name) : /^([0-9a-f]{8}\/)?[\w.-]+\.(js|json|gz|webp)$/.test(name)
      if (!ok || !existsSync(file)) { res.statusCode = 404; return res.end() }
      res.setHeader('Content-Type', types[name.split('.').pop()])
      res.end(readFileSync(file))
    })
    server.middlewares.use((req, res, next) => {
      const prefix = Object.keys(dirs).find(p => req.url.startsWith(p))
      if (!prefix) return next()
      const [dir, ext] = dirs[prefix]
      const name = decodeURIComponent(req.url.slice(prefix.length).split('?')[0])
      const file = join(root, dir, name)
      if (!/^\d{4,5}\.(webp|mp4)$/.test(name) || !name.endsWith(ext) || !existsSync(file)) { res.statusCode = 404; return res.end() }
      res.setHeader('Content-Type', ext === '.mp4' ? 'video/mp4' : 'image/webp')
      res.end(readFileSync(file))
    })
  }
}

// Optional web analytics (Umami). Injected only when BOTH vars are set at build time,
// so a plain `npm run build` — and every self-hosted install — stays telemetry-free.
// Set for the public instance: VITE_UMAMI_SRC=https://stats.example/script.js VITE_UMAMI_ID=<uuid>
const umamiSrc = process.env.VITE_UMAMI_SRC
const umamiId = process.env.VITE_UMAMI_ID

const umami = {
  name: 'opengym-umami',
  transformIndexHtml() {
    if (!umamiSrc || !umamiId) return
    return [{
      tag: 'script',
      attrs: { defer: true, src: umamiSrc, 'data-website-id': umamiId },
      injectTo: 'head'
    }]
  }
}

// The service worker's cache is named after the build (public/sw.js carries a `__BUILD__`
// placeholder): a deploy is then a new worker with its own cache, and the previous build's
// shell and chunks are dropped on activate instead of piling up under one fixed name. The
// stamp is a hash of the built index.html — it changes exactly when the bundle does.
// The directory is the one this build wrote to (`--outDir` included), not a fixed ./dist/: a
// build into a private outDir left `__BUILD__` unstamped in its sw.js.
// The worker also gets the build's code that loads on demand (`__LAZY__`, scripts/sw-stamp.mjs),
// so it is there offline before the page has ever needed it.
let outDir = fileURLToPath(new URL('./dist/', import.meta.url))
const brandSw = s => (process.env.VITE_BRAND ? s.replace("const APP_NAME = 'openGym'", () => `const APP_NAME = ${JSON.stringify(process.env.VITE_BRAND)}`) : s)
let lazy = []
const swStamp = {
  name: 'opengym-sw-stamp',
  apply: 'build',
  configResolved(config) { outDir = resolve(config.root, config.build.outDir) },
  generateBundle(_, bundle) { lazy = lazyAssets(bundle) },
  closeBundle() {
    const html = join(outDir, 'index.html'), sw = join(outDir, 'sw.js')
    if (!existsSync(html) || !existsSync(sw)) return
    const stamp = createHash('sha256').update(readFileSync(html)).digest('hex').slice(0, 10)
    writeFileSync(sw, brandSw(stampSw(readFileSync(sw, 'utf8'), { stamp, lazy })))
  }
}

// The phone flavour says so in its index.html. A web build that ran into the same dist/ between
// the mobile build and `cap sync` (two builds in one worktree) shipped the web shell inside an
// APK: no Android-only settings, a service worker, the passkey login. scripts/check-mobile-bundle.mjs
// reads this tag in the synced copy after `cap sync` and fails the build without it.
// The phone flavour also keeps zooming off (src/lib/viewport-zoom.js): the web build lets people
// pinch, the Capacitor apps stay as they were.
const flavor = {
  name: 'opengym-flavor',
  transformIndexHtml(html) {
    if (process.env.VITE_MOBILE !== '1') return
    return { html: mobileViewport(html), tags: [{ tag: 'meta', attrs: { name: 'opengym-flavor', content: 'mobile' }, injectTo: 'head' }] }
  }
}

// A branded build (VITE_BRAND=afitapp, see src/lib/brand.js): the tab title, the home-screen name
// and the icons. The inline boot script is left as it is, because the CSP pins its hash.
let brandOut = null
// The brand's icons go out under names of their own (BRAND_ICONS), with a hash of the picture in
// the name: they are served as immutable for a month, so a phone, a CDN or iOS's home-screen icon
// that once fetched a name keeps that picture (after the rename to gmygym, Cloudflare kept handing
// out afitapp's icon under the same name). A new picture gets a new name, which cannot be stale.
const BRAND_ICON_FILES = [
  // [file in /brand/png, name in the build, sizes, purpose]
  ['apple-touch-icon.png', 'brand-touch-180.png', '180x180', 'any'],
  // Full-bleed squares only: iOS and Android cut the corners themselves, and the rounded drawing
  // (icon-512.png) would come out with black corners on an iPhone.
  ['icon-maskable-512.png', 'brand-icon-512.png', '512x512', 'any'],
  ['icon-maskable-512.png', 'brand-maskable-512.png', '512x512', 'maskable'],
  ['favicon-32.png', 'brand-favicon-32.png', '32x32', null],
]
const brandPng = f => resolve('brand', f)
const stamped = (src, name) => (existsSync(brandPng(src))
  ? name.replace(/\.png$/, '.' + createHash('sha1').update(readFileSync(brandPng(src))).digest('hex').slice(0, 8) + '.png')
  : name)
const BRAND_ICONS = BRAND_ICON_FILES.map(([src, dst, sizes, purpose]) => [src, stamped(src, dst), sizes, purpose])
const brandIcon = base => BRAND_ICONS.find(i => i[1].startsWith(base + '.'))[1]
// The branded boot screen (scripts/brand-boot.mjs) goes in before Vite touches the page: the
// build runs the inline CSS through its minifier, and the pieces are looked up as index.html
// writes them.
const brandBootScreen = {
  name: 'opengym-brand-boot',
  transformIndexHtml: { order: 'pre', handler: html => (process.env.VITE_BRAND ? brandBoot(html) : undefined) },
}
const brand = {
  name: 'opengym-brand',
  configResolved(c) { brandOut = resolve(c.root, c.build.outDir) },
  transformIndexHtml(html) {
    const name = process.env.VITE_BRAND
    if (!name) return
    let out = html.replace('<title>openGym</title>', `<title>${name}</title>`)
      .replace('name="apple-mobile-web-app-title" content="openGym"', `name="apple-mobile-web-app-title" content="${name}"`)
    if (existsSync(brandPng('apple-touch-icon.png'))) {
      out = out.replace('<link rel="apple-touch-icon" href="icon-180.png">', `<link rel="apple-touch-icon" sizes="180x180" href="${brandIcon('brand-touch-180')}">`)
        .replace('<link rel="icon" type="image/png" href="icon-180.png">', `<link rel="icon" type="image/png" sizes="32x32" href="${brandIcon('brand-favicon-32')}">`)
    }
    return out
  },
  closeBundle() {
    const name = process.env.VITE_BRAND
    if (!name || !brandOut || !existsSync(join(brandOut, 'manifest.json'))) return
    const file = join(brandOut, 'manifest.json')
    const m = JSON.parse(readFileSync(file, 'utf8'))
    m.name = m.short_name = name
    // The install splash is the start screen's colour (scripts/brand-boot.mjs), not openGym's dark.
    m.background_color = m.theme_color = BRAND_COLORS.accent
    const have = BRAND_ICONS.filter(([src]) => existsSync(brandPng(src)))
    for (const [src, dst] of have) writeFileSync(join(brandOut, dst), readFileSync(brandPng(src)))
    if (have.length) m.icons = have.filter(i => i[3]).map(([, dst, sizes, purpose]) => ({ src: dst, sizes, type: 'image/png', purpose }))
    writeFileSync(file, JSON.stringify(m, null, 2) + '\n')
    // The old names too, for a page or a notification that still asks for them.
    for (const icon of ['icon-180.png', 'icon-512.png']) {
      const src = resolve('brand', icon)
      if (existsSync(src)) writeFileSync(join(brandOut, icon), readFileSync(src))
    }
    // public/app-icons holds openGym's launcher icons in their colours, for the phone apps' icon
    // picker (components/AppIconRow.jsx). A browser never shows them, so a branded web build
    // does not serve another project's logo from its own address.
    if (process.env.VITE_MOBILE !== '1') rmSync(join(brandOut, 'app-icons'), { recursive: true, force: true })
  }
}

// The version people are asked for in #install-help and on every bug report. Read from
// package.json so it cannot drift from the release it was built in, and inlined at build
// time so no runtime fetch is involved.
//
// APP_BUILD, when the build sets it, is appended as "1.3.8+<build>". A packaged build carries a
// version its package.json cannot know — every image built between two releases reports the same
// number, so the one question a bug report turns on, "which build were you running?", had no
// answer from inside the app. Unset (the ordinary case, and every upstream build) it changes
// nothing: the string is exactly package.json's version.
const pkgVersion = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8')).version
const appVersion = process.env.APP_BUILD ? `${pkgVersion}+${process.env.APP_BUILD}` : pkgVersion

export default defineConfig({
  define: { __APP_VERSION__: JSON.stringify(appVersion) },
  plugins: [react(), umami, flavor, swStamp, catalogueMedia, brandBootScreen, brand],
  base: './',
  server: {
    // The Coach's core (payload, validator, prompts, HTTP adapters) lives in ../api/coach/core
    // and is imported by the phone build. vite build and vitest already reach it; the dev
    // server needs to be told the workspace is wider than frontend/.
    fs: { allow: ['..'] },
    proxy: {
      '/api': { target: backend, changeOrigin: true, headers: { Origin: apiOrigin } },
      ...(media ? {
        '/exercise-media': { target: media, changeOrigin: true }
      } : {})
    }
  },
  // The iOS app's deployment target is 15.5 (ios/App), so its WebView is Safari 15.5, and the web
  // app follows the same floor. Vite's own default is Safari 16.4: syntax newer than 15.5 went out
  // unlowered and one regex lookbehind kept 1.4.2 on its splash there. What the transpiler cannot
  // lower, scripts/check-bundle-syntax.mjs catches (its test builds the bundle).
  build: { chunkSizeWarningLimit: 1500, target: ['safari15', 'chrome100', 'firefox100', 'edge100'] },
  // Gives happy-dom tests a working localStorage on Node 24+ (#733).
  // 3D off by default in tests, as in a plain build: the picture rules are tested on the catalogue's own media, and
  // the pictures drawn from 3D movements (lib/anim3d.js) by the tests that turn it on.
  test: { setupFiles: ['./src/test-setup.js'], env: { VITE_ANIM3D: '0' } }
})
