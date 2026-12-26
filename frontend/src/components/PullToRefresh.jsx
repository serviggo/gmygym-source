// Pull down to refresh (lib/pull-refresh.js has the rules): in the app added to the Home Screen
// and in the phone apps, where nothing else does it. A circle comes down with the finger, its
// arrow turns once the pull is far enough, and letting go then sends what is waiting for the
// server and loads the page again. A short pull, a sideways swipe, a pull that starts inside a
// list scrolled down, over a sheet or while typing does nothing.
import { useEffect, useRef, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { t } from '../lib/i18n.js'
import Icon from './Icon.jsx'
import { useUI } from '../store/useUI.js'
import { useStore } from '../store/useStore.js'
import { MOBILE } from '../lib/mobile.js'
import { PULL, pullDistance, isPull, willRefresh, pullAllowed } from '../lib/pull-refresh.js'

const standalone = () => { try { return !!(window.matchMedia?.('(display-mode: standalone)').matches || window.navigator.standalone === true) } catch { return false } }

// A list or panel of its own that is not at its top: the pull is its scroll, not the page's.
function insideScrolled(el) {
  for (let n = el; n && n !== document.body && n.nodeType === 1; n = n.parentElement) {
    if (n.scrollTop > 0) return true
  }
  return false
}
const typingIn = el => !!el && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName))

export default function PullToRefresh() {
  const loc = useLocation()
  const [dist, setDist] = useState(0)
  const [busy, setBusy] = useState(false)
  const path = useRef(loc.pathname)
  path.current = loc.pathname
  const on = MOBILE || standalone()

  useEffect(() => {
    if (!on) return
    let start = null, live = false, d = 0
    const down = e => {
      if (busy || e.touches.length !== 1) { start = null; return }
      const ok = pullAllowed({ scrollY: window.scrollY, path: path.current, sheets: useUI.getState().sheets.length, typing: typingIn(document.activeElement), innerScrolled: insideScrolled(e.target) })
      start = ok ? { x: e.touches[0].clientX, y: e.touches[0].clientY } : null
      live = false; d = 0
    }
    const move = e => {
      if (!start) return
      const dy = e.touches[0].clientY - start.y, dx = e.touches[0].clientX - start.x
      if (!live) {
        if (dy < -PULL.start || Math.abs(dx) > PULL.start * 2 && !isPull(dy, dx)) { start = null; return }
        if (!isPull(dy, dx)) return
        live = true
      }
      d = pullDistance(dy)
      setDist(d)
      if (e.cancelable) e.preventDefault()
    }
    const up = () => {
      if (!start) return
      start = null
      if (!live) return
      live = false
      if (willRefresh(d)) {
        setBusy(true); setDist(PULL.trigger)
        // What this device still owes the server goes first (never longer than a few seconds), so
        // the reload starts from the server's copy with this device's last change in it.
        const owed = useStore.getState().user ? Promise.resolve(useStore.getState().pushState?.()).catch(() => {}) : Promise.resolve()
        Promise.race([owed, new Promise(r => setTimeout(r, 2500))]).then(() => window.location.reload())
      } else setDist(0)
    }
    window.addEventListener('touchstart', down, { passive: true })
    window.addEventListener('touchmove', move, { passive: false })
    window.addEventListener('touchend', up, { passive: true })
    window.addEventListener('touchcancel', up, { passive: true })
    return () => {
      window.removeEventListener('touchstart', down)
      window.removeEventListener('touchmove', move)
      window.removeEventListener('touchend', up)
      window.removeEventListener('touchcancel', up)
    }
  }, [on, busy])

  if (!on || (!dist && !busy)) return null
  const ready = willRefresh(dist)
  return <div className={'ptr' + (ready ? ' ready' : '') + (busy ? ' busy' : '')} style={{ transform: `translate(-50%, ${dist}px)` }} role="status" aria-live="polite"
    aria-label={busy ? t('Refreshing…') : ready ? t('Release to refresh') : t('Pull to refresh')}>
    {busy ? <span className="ptr-spin" /> : <Icon name="arrowDown" style={{ transform: ready ? 'rotate(180deg)' : 'none' }} />}
  </div>
}
