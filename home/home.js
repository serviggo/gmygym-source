// The home page: picks the visitor's language, then mounts the scroll-scrubbed fly-through
// (scroll-world.js) over the seven clips in media.js, or over the real-time 3D world
// (world3d.js, built from home-3d/; it opens on the app's iPhone and Apple Watch) when that is asked for: <html data-world="3d"> (nginx sets it
// from HOME_WORLD, web/nginx.conf.template) or /welcome/?world=3d, and ?world=film for the clips. Sign-in is the app itself at /?signin: any
// query string makes nginx serve the app instead of this page (web/nginx.conf.template).
(function () {
  var I18N = window.HOME_I18N, MEDIA = window.HOME_MEDIA || { clips: [], stills: [] }
  var ORDER = ['en', 'de', 'es', 'fr', 'it', 'pt', 'pt-BR', 'pl', 'tr', 'ru', 'uk', 'zh', 'zh-TW', 'ko', 'hi', 'bn', 'th', 'hu', 'sv', 'ar']
  var SIGNIN = '/?signin'
  var APP = '/?app'            // any query string makes nginx serve the app (boot.js sends its own addresses there)
  var KEY = 'afitapp_home_lang'

  // ?lang=, then this page's own choice, then the app's (same origin), then the browser's.
  function pick(code) {
    if (!code) return ''
    code = String(code)
    if (I18N[code]) return code
    var low = code.toLowerCase()
    if (low === 'de-ch') return 'de'
    if (/^zh-(tw|hk|mo|hant)/.test(low)) return 'zh-TW'
    if (low.indexOf('pt-br') === 0) return 'pt-BR'
    var base = low.split('-')[0]
    return I18N[base] ? base : ''
  }
  function appLang() {
    try { var s = JSON.parse(localStorage.getItem('gym_state_v1') || '{}'); return (s.state && s.state.lang) || s.lang } catch (e) { return '' }
  }
  function stored() { try { return localStorage.getItem(KEY) } catch (e) { return '' } }
  var params = new URLSearchParams(location.search)
  var q = params.get('lang')
  var asked = params.get('world') || document.documentElement.getAttribute('data-world')
  var W3D = asked === '3d' && (function () {
    try { return !!document.createElement('canvas').getContext('webgl2') } catch (e) { return false }
  })()
  if (W3D) document.documentElement.classList.add('w3d')
  var lang = pick(q) || pick(stored()) || pick(appLang())
  if (!lang) (navigator.languages || [navigator.language]).some(function (l) { return (lang = pick(l)) })
  lang = lang || 'en'

  var en = I18N.en, T = I18N[lang]
  var tr = function (k) { return T[k] != null ? T[k] : en[k] }
  document.documentElement.lang = lang
  document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr'
  document.title = tr('title')
  var md = document.querySelector('meta[name="description"]'); if (md) md.content = tr('desc')
  document.querySelectorAll('[data-t]').forEach(function (n) { n.textContent = tr(n.getAttribute('data-t')) })

  // Header: logo, then (after the engine's section nav) the language menu and Log in.
  var brand = document.createElement('a')
  brand.className = 'hb'; brand.href = '#top'
  brand.innerHTML = '<img src="/welcome/logo.svg" alt="gmygym" width="164" height="35">'
  brand.addEventListener('click', function (e) { e.preventDefault(); scrollTo({ top: 0, behavior: 'smooth' }) })

  var right = document.createElement('div'); right.className = 'hr'
  var sel = document.createElement('select'); sel.className = 'hl'; sel.setAttribute('aria-label', tr('lang'))
  ORDER.forEach(function (c) { var o = document.createElement('option'); o.value = c; o.textContent = I18N[c].name; o.selected = c === lang; sel.appendChild(o) })
  sel.addEventListener('change', function () {
    try { localStorage.setItem(KEY, sel.value) } catch (e) {}
    var u = new URL(location.href); u.searchParams.delete('lang'); location.replace(u.pathname + u.search + u.hash)
  })
  var login = document.createElement('a'); login.className = 'hlogin'; login.href = SIGNIN; login.textContent = tr('login')
  right.appendChild(sel); right.appendChild(login)

  // Someone who is signed in sees this page too, with their name in the corner where Log in is:
  // it opens the app, and so do the page's buttons. The name is the one the app keeps on this
  // device (its `gym_user`), shown at once; the server is then asked whether the session still
  // holds, and a session that has ended puts Log in back.
  function who() {
    try { var u = JSON.parse(localStorage.getItem('gym_user')); return u && u.id ? u : null } catch (e) { return null }
  }
  function enter(user) {
    var name = user && String(user.name || '').trim()
    login.className = user ? 'hlogin huser' : 'hlogin'
    login.href = user ? APP : SIGNIN
    login.textContent = ''
    if (user) {
      var dot = document.createElement('span'); dot.className = 'huser__dot'; dot.textContent = (name || '?').charAt(0).toUpperCase()
      var label = document.createElement('span'); label.className = 'huser__name'; label.textContent = name || tr('open')
      login.appendChild(dot); login.appendChild(label)
      login.setAttribute('aria-label', tr('open') + (name ? ': ' + name : ''))
    } else { login.textContent = tr('login'); login.removeAttribute('aria-label') }
    document.querySelectorAll('[data-enter], .sw-copy__cta .sw-btn--primary').forEach(function (a) { a.href = user ? APP : SIGNIN; a.textContent = user ? tr('open') : tr('start') })
    document.querySelectorAll('[data-login]').forEach(function (a) { a.hidden = !!user })
  }
  var me = who()

  var ACCENTS = ['#FF6A52', '#8C9BFF', '#FF6A52', '#8C9BFF', '#FF6A52', '#8C9BFF', '#FF6A52']
  // The 3D world opens on the app itself, on an iPhone and an Apple Watch (home-3d/src/devices.js,
  // its screens from devices.js); the film has no such clip, so there the gym stays first.
  var first = W3D ? [(T.d || en.d)] : []
  var texts = first.concat(en.s.map(function (s0, i) { return (T.s && T.s[i]) || s0 }))
  var sections = texts.map(function (s, n) {
    var i = n - first.length          // the place in the film, -1 for the devices
    return {
      id: i < 0 ? 'app' : 'zone' + (i + 1), label: s[0], eyebrow: s[1], title: s[2], body: s[3], tags: s[4],
      // In 3D the picture is world3d.js's canvas, so the scenes stay empty.
      still: W3D ? null : MEDIA.stills[i], clip: W3D ? null : MEDIA.clips[i],
      framesMobile: !W3D && MEDIA.framesMobile && MEDIA.framesMobile[i],
      accent: i < 0 ? '#8C9BFF' : ACCENTS[i],
      // The first and last scenes hold longer: the greeting and the call to action.
      scroll: n === 0 ? 1.7 : n === texts.length - 1 ? 1.5 : 1.35,
    }
  })
  sections[sections.length - 1].cta = {
    primary: { label: me ? tr('open') : tr('start'), href: me ? APP : SIGNIN },
    secondary: { label: tr('more'), href: '#features' },
  }

  var world = window.mountScrollWorld(document.getElementById('world'), {
    brand: { node: brand },
    topbarExtra: [right],
    hint: tr('hint'),
    crossfade: 0.06,      // each clip starts on the previous clip's real last frame
    copyPeak: 0.3,        // the first ~60% of a clip is inside the zone, the rest flies on
    heroFade: 0.45,
    sections: sections,
    connectors: [],
  })

  if (me) {
    enter(me)
    fetch('/api/me', { credentials: 'same-origin', headers: { accept: 'application/json' } })
      .then(function (r) { return r.ok ? r.json() : r.status === 401 ? { user: null } : null })
      .then(function (d) { if (d) enter(d.user && d.user.id ? d.user : null) })
      .catch(function () {})        // offline: the name stays, the app says so itself
  }

  // world3d.js (a module, so it runs after this) mounts the 3D world over this; if that fails the
  // page comes back with the clips.
  if (W3D && world) window.HOME_3D = {
    world: world,
    fail: function () { var u = new URLSearchParams(location.search); u.set('world', 'film'); location.replace('/welcome/?' + u + location.hash) },
  }

  // What each scene of the film is doing, on the phone itself, for a screenshot: only when the
  // page is opened as /#debug. One line a scene: V on screen, the pack's size and how long it
  // took to load (or loading), c a canvas, the frame shown / wanted / count, frames kept and
  // decoding, failures.
  if (location.hash === '#debug' && world && world.debug) {
    var box = document.createElement('pre'); box.className = 'dbg'; document.body.appendChild(box)
    var pageErrors = []
    addEventListener('error', function (e) { pageErrors.push(String(e.message)) })
    addEventListener('unhandledrejection', function (e) { var r = e.reason; pageErrors.push('promise: ' + String((r && r.message) || r)) })
    var mb = function (n) { return typeof n === 'number' ? (n / 1e6).toFixed(1) + 'MB' : n || '-' }
    setInterval(function () {
      var d = world.debug(), out = [d.engine + ' ' + innerWidth + 'x' + innerHeight + ' dpr' + devicePixelRatio +
        ' mobile:' + d.mobile + ' dec:' + d.decoder + ' y:' + d.y + ' vh:' + d.vh,
        'frames decoded ' + d.made + ' freed ' + d.freed]
      d.scenes.forEach(function (s, i) {
        out.push((i + 1) + ' ' + (s.visible ? 'V' : '.') + ' ' + mb(s.pack) + (s.loadMs ? '/' + (s.loadMs / 1000).toFixed(1) + 's' : '') +
          (s.canvas ? ' c' : '') + (s.video ? ' video' : '') +
          (s.n ? ' ' + s.shown + '/' + s.want + '/' + s.n + ' kept ' + s.kept + ' dec ' + s.decoding : '') +
          (s.loadFails ? ' LOADFAIL ' + s.loadFails : '') + (s.decodeFails ? ' DECFAIL ' + s.decodeFails : ''))
      })
      d.errors.concat(pageErrors.slice(-4)).forEach(function (m) { out.push('! ' + m) })
      box.textContent = out.join('\n')
    }, 400)
  }

  // The last scene's copy, the route rail and the hint step aside as the footer slides up.
  var after = document.getElementById('features')
  var aside = ['.sw-copylayer', '.sw-route', '.sw-hint'].map(function (c) { return document.querySelector(c) })
  function onScroll() {
    var r = after.getBoundingClientRect().top / innerHeight
    var o = Math.max(0, Math.min(1, (r - 0.45) / 0.35))
    document.body.classList.toggle('past-film', r < 0.12)   // the grid is under the header
    aside.forEach(function (n) { if (n) n.style.visibility = o > 0 ? '' : 'hidden' })
    if (aside[0]) aside[0].style.opacity = o
    if (aside[1]) aside[1].style.opacity = o
  }
  addEventListener('scroll', onScroll, { passive: true }); onScroll()

  // The feature grid and the language list under the film.
  var grid = document.getElementById('grid')
  en.f.forEach(function (f0, i) {
    var f = (T.f && T.f[i]) || f0
    var li = document.createElement('li')
    li.style.setProperty('--c', ACCENTS[i % 2])
    var h = document.createElement('h3'); h.textContent = f[0]
    var p = document.createElement('p'); p.textContent = f[1]
    li.appendChild(h); li.appendChild(p); grid.appendChild(li)
  })
  var list = document.getElementById('langlist')
  ORDER.forEach(function (c, i) {
    var a = document.createElement('a'); a.href = '?lang=' + encodeURIComponent(c); a.textContent = I18N[c].name; a.lang = c
    a.addEventListener('click', function () { try { localStorage.setItem(KEY, c) } catch (e) {} })
    if (i) list.appendChild(document.createTextNode(' · '))
    list.appendChild(a)
  })
})()
