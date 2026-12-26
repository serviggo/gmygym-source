import { useEffect, useLayoutEffect, useRef } from 'react'
import { useDuo } from '../lib/duo.js'

// The Liquid Glass lens of the iPhone app's tab bar (glass.css, :root.glass only; hidden everywhere else).
// As in iOS 26 and 27: the selected tab sits on a glass capsule, and switching tabs makes the capsule glide to the
// new one like a gel, stretching toward where it goes and settling with a small spring; pressing a tab swells it
// and brightens it ("flexing and energizing with light", Apple's Meet Liquid Glass). With Reduce Motion it simply
// slides. The Start button in the middle has its own circle, so the lens fades away while the workout is the screen.
// The lens is larger than the tab it sits under: the icon (which grows a little when selected) and the whole label,
// "Exercises" and "Nutrition" included, lie inside it with air around them. It stays 3 px inside the bar's own edge.
const box = btn => {
  const bar = btn.parentElement, label = btn.querySelector('span:last-child')
  // Standing as a rail (the iPhone Duo open like a book, duo.css): the lens is the rail's width, around the tab.
  if (bar.clientHeight > bar.clientWidth) {
    const h = btn.offsetHeight + 4
    return { x: 3, w: bar.clientWidth - 6, y: Math.max(3, Math.min(btn.offsetTop - 2, bar.clientHeight - 3 - h)), h, rail: true }
  }
  const need = Math.max(btn.offsetWidth, (label ? label.scrollWidth : 0) + 22)
  const w = Math.min(need + 4, bar.clientWidth - 6), x = Math.max(3, Math.min(btn.offsetLeft + (btn.offsetWidth - w) / 2, bar.clientWidth - 3 - w))
  return { x, w, y: 3, h: bar.clientHeight - 6 }
}

export default function TabLens({ cur }) {
  const pose = useDuo().pose
  const lens = useRef(null)
  const last = useRef(null)
  useLayoutEffect(() => {
    const el = lens.current, bar = el?.parentElement
    if (!el || !bar || !document.documentElement.classList.contains('glass')) return
    const btn = bar.querySelector('button.on:not(.start)')
    if (!btn) { el.style.opacity = '0'; last.current = null; return }
    const to = box(btn)
    const from = last.current
    last.current = to
    Object.assign(el.style, { left: to.x + 'px', width: to.w + 'px', top: to.y + 'px', height: to.h + 'px', opacity: '1' })
    if (!from || typeof el.animate !== 'function') return
    if (from.rail !== to.rail) return
    if (to.rail) {
      if (from.y !== to.y) el.animate([{ top: from.y + 'px', height: from.h + 'px' }, { top: to.y + 'px', height: to.h + 'px' }], { duration: 260, easing: 'cubic-bezier(.3,.7,.2,1)' })
      return
    }
    if (from.x === to.x && from.w === to.w) return
    const still = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    if (still) { el.animate([{ left: from.x + 'px', width: from.w + 'px' }, { left: to.x + 'px', width: to.w + 'px' }], { duration: 200, easing: 'ease-out' }); return }
    const dir = Math.sign(to.x - from.x), dist = Math.abs(to.x - from.x)
    // Stretched across part of the way at the middle, a little past the target, then back: a gel, not a block.
    const midW = Math.max(from.w, to.w) + dist * 0.45
    const midX = dir > 0 ? from.x + dist * 0.3 : to.x + dist * 0.25
    el.animate([
      { left: from.x + 'px', width: from.w + 'px', transform: 'scale(1, 1)' },
      { left: midX + 'px', width: midW + 'px', transform: 'scale(1, .86)', offset: 0.45 },
      { left: to.x + dir * 4 + 'px', width: to.w + 'px', transform: 'scale(1.03, 1.02)', offset: 0.78 },
      { left: to.x + 'px', width: to.w + 'px', transform: 'scale(1, 1)' },
    ], { duration: 520, easing: 'cubic-bezier(.3,.7,.2,1)' })
  }, [cur, pose])
  // a turned phone or a resized window moves the tabs: the lens follows, without the glide
  useEffect(() => {
    const fit = () => { last.current = null; const el = lens.current, bar = el?.parentElement, btn = bar?.querySelector('button.on:not(.start)')
      if (btn) { const to = box(btn); Object.assign(el.style, { left: to.x + 'px', width: to.w + 'px', top: to.y + 'px', height: to.h + 'px' }); last.current = to } }
    window.addEventListener('resize', fit)
    return () => window.removeEventListener('resize', fit)
  }, [])
  return <span ref={lens} className="tab-lens" aria-hidden="true"><i /></span>
}
