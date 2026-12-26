import { useEffect, useState, useSyncExternalStore } from 'react'
import { useStore } from '../store/useStore.js'
import { useUI } from '../store/useUI.js'
import { t } from '../lib/i18n.js'
import { noteClock, clockOf, beganFor, lastTickOf, fmtClock } from '../lib/set-clock.js'
import Icon from './Icon.jsx'
import './SetClock.css'

// The set clock (lib/set-clock.js): how long you have been resting since the last tick, then how
// long the set under way has been going. The rest bar counts a rest down to its planned end and
// the hold bar a hold down to its target; this counts up, so it says how long the rest really
// was once the bar is gone (Ready dismissed, or the rest timer off) and how long the set took.
//
// The set begins when its rest ran out or was skipped, when its hold starts, or when the clock is
// tapped. That moment is all this keeps, on this device, beside the rest (store/useUI.js REST_KEY):
// a reload, or the app killed mid-rest, still finds it. The tick hands it to its set as `began`.
export const CLOCK_KEY = 'gym_set_clock'
const box = () => { try { return typeof localStorage === 'undefined' ? null : localStorage } catch { return null } }
const read = () => {
  try { const v = JSON.parse(box()?.getItem(CLOCK_KEY) || 'null'); return v && typeof v === 'object' ? v : {} } catch { return {} }
}
let clock = read()
const listeners = new Set()
const changed = (a, b) => a.wid !== b.wid || a.go !== b.go || a.restEnds !== b.restEnds
function keep(next) {
  if (!changed(clock, next)) return
  clock = next
  try { box()?.setItem(CLOCK_KEY, JSON.stringify(next)) } catch { /* it just does not outlive a reload */ }
  for (const fn of listeners) fn()
}
const liveSession = () => {
  try {
    const st = useStore.getState?.()
    return st && !st.tourSandbox ? st.S?.active || null : null
  } catch { return null }
}
const resting = () => { const tm = useUI.getState?.()?.timer; return !!tm && !tm.ready }

// Every change of the rest and the hold, wherever it comes from (the bar, the notification, the
// watch, the Lock Screen), so the clock is right also while the workout screen is not showing.
try {
  useUI.subscribe?.((s, prev) => {
    if (s.timer === prev.timer && s.work === prev.work) return
    const A = liveSession()
    if (A) keep(noteClock(clock, prev, s, { lastTick: lastTickOf(A), wid: A.id }))
  })
} catch { /* a test's stand-in store */ }

/** When the set being ticked now began, for its `began`, or null when that is not known. */
export function beganNow(active, idx, i, now = Date.now()) {
  return beganFor(active, clock, { idx, i, now, resting: resting() })
}

/** "My set starts now": a rest still counting is skipped (as its Skip would), else the set clock starts. */
export function startSetNow(now = Date.now()) {
  const A = liveSession()
  if (!A) return
  const ui = useUI.getState?.()
  if (ui?.timer && !ui.timer.ready && typeof ui.skipRest === 'function') ui.skipRest(now)
  keep({ wid: A.id, go: now, restEnds: null })
}

const subscribe = fn => { listeners.add(fn); return () => listeners.delete(fn) }
const snapshot = () => clock

// Its own component, like the session's Elapsed, so the one thing re-rendered each second is it.
export default function SetClock() {
  const A = useStore(s => s.S?.active)
  const sandbox = useStore(s => s.tourSandbox)
  const timer = useUI(s => s.timer)
  const c = useSyncExternalStore(subscribe, snapshot, snapshot)
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const onTick = () => { if (!document.hidden) setNow(Date.now()) }
    const iv = setInterval(onTick, 1000)
    document.addEventListener('visibilitychange', onTick)
    return () => { clearInterval(iv); document.removeEventListener('visibilitychange', onTick) }
  }, [])
  const shown = sandbox ? null : clockOf(A, c, { now, resting: !!timer && !timer.ready })
  if (!shown) return null
  const set = shown.phase === 'set'
  const label = set ? t('Set') : t('Rest')
  const time = fmtClock(Math.max(0, now - shown.from))
  return <button type="button" className={'setclock' + (set ? ' on' : '')} data-set-clock={shown.phase}
    onClick={() => { startSetNow(); setNow(Date.now()) }}
    aria-label={label + ' ' + time + '. ' + t('Start set')} title={t('Start set')}>
    <Icon name={set ? 'stopwatch' : 'hourglass'} />
    <span className="setclock-l">{label}</span>
    <span className="setclock-t">{time}</span>
  </button>
}
