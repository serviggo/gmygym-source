import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App.jsx'
import { MOBILE } from './lib/mobile.js'
import { useStore } from './store/useStore.js'
import { startMediaSync } from './lib/media-sync.js'
import { startNativeKeyboard } from './lib/native-keyboard.js'
// The Coach's and the admin dashboard's styles stay in the main stylesheet, in the place they
// always had (before index.css), although their screens are now loaded on demand (App.jsx).
import './admin.css'
import './coach.css'
import './index.css'
// The iPhone app's Liquid Glass look, all of it under :root.glass (glass.css); see applyGlass below.
import './glass.css'
// iPhone Duo (the foldable iPhone): book, rows and stand layouts, all under :root.duo (lib/duo.js).
import './duo.css'
import { startDuo } from './lib/duo.js'
import { hideBoot, handOverFromLaunchScreen } from './lib/boot.js'
import { guardFocusZoom } from './lib/viewport-zoom.js'

// App.jsx restores per-route scroll itself; the browser's own attempt races it.
// A script that dies before the app draws would otherwise leave the boot logo lifting forever.
window.addEventListener('error', hideBoot, { once: true })
handOverFromLaunchScreen()

// Liquid Glass (glass.css): the iPhone app and the web app look the same (2026-11-25); the Android app keeps its own
// look. ?glass=0 turns it off on this browser and ?glass turns it back on (remembered).
function applyGlass() {
  let off = false
  try {
    const q = new URLSearchParams(location.search).get('glass')
    if (q !== null) localStorage.setItem('gym_glass', q === '0' ? '0' : '1')
    off = localStorage.getItem('gym_glass') === '0'
  } catch { /* no storage: the default */ }
  const ios = MOBILE && window.Capacitor?.getPlatform?.() === 'ios'
  if (ios || (!MOBILE && !off)) document.documentElement.classList.add('glass')
}
applyGlass()

if ('scrollRestoration' in history) history.scrollRestoration = 'manual'

// The web build lets people pinch to zoom; on iOS a focused small field must not zoom the page.
if (!MOBILE) guardFocusZoom()

createRoot(document.getElementById('root')).render(
  <StrictMode><App /></StrictMode>
)

// The photos and videos of custom exercises, in every build (the phone and the demo included):
// uploads of what the server lacks, the local clean-up, and the plan's files kept offline.
startMediaSync(useStore)

// Android 15 does not resize the page for the soft keyboard; the app says how much it covers and
// this keeps the focused field above it. Idle everywhere else.
startNativeKeyboard()

// The iPhone Duo's pose (folded, open like a book, standing half open): lib/duo.js. Nothing on any other phone.
startDuo()

// Not in the mobile build: the native shell already serves everything from disk.
if (!MOBILE && 'serviceWorker' in navigator && location.protocol === 'https:') {
  navigator.serviceWorker.register('sw.js').catch(() => {})
  // The plan's exercise media, kept by the worker for a workout opened without a network (#281).
  // It only fetches ahead while the page runs as the installed app; a tab keeps what it has shown.
  import('./lib/media-prefetch.js').then(m => m.startMediaPrefetch(useStore)).catch(() => {})
}
