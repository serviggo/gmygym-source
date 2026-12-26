// iPhone Duo, the foldable iPhone: how the phone is held, and what the app does with it (duo.css, Workout.jsx,
// components/DuoStand.jsx). The native side is ios/App/App/DuoPlugin.swift: the hinge's state and angle and the fold's
// rectangle in the page's CSS pixels. WebKit's own fold APIs (Device Posture, Viewport Segments) are not on in an app's
// web view, so the plugin is the only source; on every other phone and on the web nothing here switches on.
//
// The poses, as the app uses them:
//   closed  folded, the outer display: a normal phone app, kept clear of the side strip (camera, clock)
//   open    opened flat, the inner display held like a book (fold down the middle): two pages
//   book    half open, held like a book: two pages, nothing pressable on the fold
//   tall    opened flat but held upright (the fold across the middle): two rows
//   stand   half open with the fold across: standing on a bench like a small laptop, a workout's stand mode
//
// `?duo=<pose>` on the web shows a pose without a Duo (layout checks in a desktop browser at 951 x 669 / 669 x 951).
import { useSyncExternalStore } from 'react'
import { MOBILE } from './mobile.js'
import { duoFlow } from './duo-flow.js'

export const POSES = ['closed', 'open', 'book', 'tall', 'stand']
const NONE = Object.freeze({ duo: false, pose: 'none', fold: null, width: 0, height: 0, angle: 0 })

let state = NONE
const subs = new Set()
const emit = () => { for (const f of subs) f() }

/** The plugin's report (DuoPlugin.swift `state()`) as the app's pose. Pure: tested in duo.test.js. */
export function poseOf(report) {
  if (!report || !report.duo) return NONE
  const width = Number(report.width) || 0, height = Number(report.height) || 0
  // The fold: the division region (active only while partly open; the inactive one still says where it is). Without
  // one, the middle of the longer side of a display that is wider or taller than a phone.
  const r = (report.folds || [])[0]
  let fold = r ? { x: r.x, y: r.y, w: r.w, h: r.h } : null
  if (!fold && report.status !== 'closed' && Math.max(width, height) >= 760) {
    fold = width >= height ? { x: Math.round(width / 2), y: 0, w: 0, h: height } : { x: 0, y: Math.round(height / 2), w: width, h: 0 }
  }
  const across = fold ? fold.w > fold.h : false     // the fold runs left to right: the phone is held upright
  let pose
  if (report.status === 'closed' || !fold) pose = 'closed'
  else if (report.status === 'partial') pose = across ? 'stand' : 'book'
  else pose = across ? 'tall' : 'open'
  return { duo: true, pose, fold, width, height, angle: Number(report.angle) || 0 }
}

/** Two pages side by side (fold down the middle) or two rows (fold across). */
export const isBook = s => s.pose === 'open' || s.pose === 'book'
export const isRows = s => s.pose === 'tall' || s.pose === 'stand'

function apply(next) {
  state = next
  if (typeof document !== 'undefined') {
    const root = document.documentElement
    root.classList.toggle('duo', next.duo)
    if (next.duo) {
      root.dataset.duo = next.pose
      const f = next.fold
      root.style.setProperty('--fold-x', (f ? f.x : 0) + 'px')
      root.style.setProperty('--fold-y', (f ? f.y : 0) + 'px')
      root.style.setProperty('--fold-w', (f ? f.w : 0) + 'px')
      root.style.setProperty('--fold-h', (f ? f.h : 0) + 'px')
    } else {
      delete root.dataset.duo
      for (const v of ['--fold-x', '--fold-y', '--fold-w', '--fold-h']) root.style.removeProperty(v)
    }
  }
  duoFlow(next.duo && isBook(next))
  emit()
}

let started = false
/** Called once at start (main.jsx). Safe anywhere: without a Duo it does nothing. */
export async function startDuo() {
  if (started) return
  started = true
  if (typeof window === 'undefined') return
  const fake = new URLSearchParams(window.location.search).get('duo')
  if (fake && POSES.includes(fake)) {
    const preview = () => {
      const w = window.innerWidth, h = window.innerHeight
      const across = fake === 'tall' || fake === 'stand'
      const status = fake === 'closed' ? 'closed' : fake === 'book' || fake === 'stand' ? 'partial' : 'open'
      const folds = fake === 'closed' ? [] : [across ? { x: 0, y: Math.round(h / 2) - 10, w, h: 20 } : { x: Math.round(w / 2) - 10, y: 0, w: 20, h }]
      apply(poseOf({ duo: true, status, width: w, height: h, folds }))
    }
    preview()
    window.addEventListener('resize', preview)
    return
  }
  if (!MOBILE) return
  try {
    const { Capacitor, registerPlugin } = await import('@capacitor/core')
    if (Capacitor.getPlatform() !== 'ios') return
    const Duo = registerPlugin('Duo')
    Duo.addListener('change', report => apply(poseOf(report)))
    apply(poseOf(await Duo.get()))
  } catch { /* an older app without the plugin: no Duo */ }
}

export function duoState() { return state }
export function useDuo() {
  return useSyncExternalStore(f => { subs.add(f); return () => subs.delete(f) }, () => state, () => NONE)
}

// Test seam.
export function _setDuoForTests(report) { apply(report ? poseOf(report) : NONE) }
