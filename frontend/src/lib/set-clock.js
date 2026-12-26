// How long a set and the rest before it took, and the clock on the workout screen that counts
// them while a session runs.
//
// Every ticked set has carried the time of its tick (`at`) since v1.3, which is when the work
// ended. When it started was never kept, so the time between two ticks was all there was: the
// rest and the set together. One small optional field fills that in:
//
//   began   ms, when the set started: its rest ran out or was skipped, its hold began, or the
//           clock was tapped to start it. Written with the set's first tick (Workout.jsx toggle),
//           and only when it lies after every other tick of the session, so a set ticked late
//           never gets a start from before the one ahead of it. A set without it (every older
//           workout, an imported one, a set ticked with no rest timer and no tap) has no set
//           time of its own, and nothing else changes for it.
//
// From the two: the set took `at - began`, and the rest before it ran from the tick of the set
// ahead of it to `began`. A hold knows its own length (`sec`), so it needs no `began`: ticked at
// its end, it started its seconds before. A cardio row knows its minutes, but it may have been
// ticked as it began, so it gets a length and no rest. Rest is counted between the work sets of
// one exercise in one session: a warm-up neither has one nor ends one, and the short switch
// between the two sides of a hold is part of that set, not a rest.
//
// The live clock (components/SetClock.jsx) counts up from the last tick ("Rest") until the set
// begins, then from there ("Set"). Its state is a couple of numbers on this device, kept beside
// the rest timer in localStorage; only the `began` it hands to a ticked set is synced.
import { hasCompletedWork, isSideSet, isWarmupRow, modeForSet } from './workout-model.js'
import { setSpanAt } from './history.js'
import { FORGOTTEN_GAP_MS } from './finish-workout.js'

// A set longer than this is a break nobody timed, not a set; a rest past the forgotten-session
// gap was a pause in the workout, not a rest between two sets.
export const SET_MAX_MS = 15 * 60000
export const REST_MAX_MS = FORGOTTEN_GAP_MS
// A rest that goes within this long of a tick went because of the tick (the next rest replacing
// it, or the rest timer being off), not because it was skipped.
export const TICK_SLACK_MS = 2000

const stamp = v => (Number.isFinite(Number(v)) && Number(v) > 0 ? Number(v) : null)
const pos = v => (Number(v) > 0 ? Number(v) : 0)

/** The newest tick of a running workout (either side of a per-side row), skipping row `skip` ({ idx, i }); null with none. */
export function lastTickOf(active, skip = null) {
  let last = null
  ;(active?.entries || []).forEach((e, idx) => (e?.sets || []).forEach((s, i) => {
    if (skip && skip.idx === idx && skip.i === i) return
    const at = stamp(s?.at)
    if (at != null && hasCompletedWork(s) && (last == null || at > last)) last = at
  }))
  return last
}

// A row's own length when it says so itself: a hold its seconds (both sides of a per-side one),
// a cardio row its minutes. 0 for a rep set.
function ownLengthMs(set, mode) {
  if (mode === 'time') return isSideSet(set) ? (pos(set.sides.L?.sec) + pos(set.sides.R?.sec)) * 1000 : pos(set.sec) * 1000
  if (mode === 'cardio') return pos(set.min) * 60000
  return 0
}

/**
 * When a ticked row began, in ms, or null when that is not known: its `began` when that lies
 * before its tick (and not before `after`, the tick ahead of it), else a hold's tick less its
 * seconds.
 */
export function setStartOf(set, mode, after = null) {
  const at = stamp(set?.at)
  if (at == null) return null
  const ok = t => t != null && t < at && at - t <= SET_MAX_MS && (after == null || t >= after)
  const began = stamp(set.began)
  if (ok(began)) return began
  const len = mode === 'time' ? ownLengthMs(set, mode) : 0
  return len > 0 && ok(at - len) ? at - len : null
}

/** How long a ticked row itself took, in ms, or null when that is not known. */
export function setTimeOf(set, mode) {
  if (!set || !hasCompletedWork(set)) return null
  const own = ownLengthMs(set, mode)
  if (own > 0) return own
  if (mode !== 'reps') return null
  const at = stamp(set.at), began = setStartOf(set, mode)
  return at != null && began != null ? at - began : null
}

/**
 * The work sets of one logged entry as they went, oldest tick first: [{ i, at, setMs, restMs }].
 * `i` is the row's index (a timed per-side hold's L and R rows are one set, at its first row);
 * `setMs` how long the set took and `restMs` the rest before it, since the work set of the same
 * entry ticked before it, each null when it is not known. Warm-ups, rows not done and rows
 * without a tick are left out.
 */
export function entrySetTimes(entry) {
  const rows = Array.isArray(entry?.sets) ? entry.sets : []
  const target = entry?.target || {}
  const units = []
  rows.forEach((s, i) => {
    if (!s || isWarmupRow(s) || !hasCompletedWork(s)) return
    const mode = modeForSet(s, target)
    const [start, count] = setSpanAt(rows, i)
    const pair = count === 2 && mode === 'time'
    if (pair && start !== i) {
      // The R row of a timed per-side hold: its seconds and its tick belong to the set its L row
      // opened, when that one was done too.
      const head = units.find(u => u.i === start)
      if (head) {
        head.len += ownLengthMs(s, mode)
        const at = stamp(s.at)
        if (at != null && (head.at == null || at > head.at)) head.at = at
        return
      }
    }
    const at = stamp(s.at)
    units.push({ i, row: s, mode, at, first: at, len: pair ? ownLengthMs(s, mode) : 0 })
  })
  const ticked = units.filter(u => u.at != null).sort((a, b) => a.first - b.first)
  let prev = null
  return ticked.map(u => {
    const setMs = u.len > 0 ? u.len : setTimeOf(u.row, u.mode)
    let restMs = null
    if (prev != null && u.mode !== 'cardio') {
      // A pair of holds began at its first side's start.
      const start = setStartOf(u.row, u.mode, prev)
      const gap = start != null ? start - prev : null
      if (gap != null && gap <= REST_MAX_MS) restMs = gap
    }
    prev = u.at
    return { i: u.i, at: u.at, setMs: setMs > 0 ? setMs : null, restMs }
  })
}

/** The mean of the known numbers in `list`, or null with none. */
export function meanOf(list) {
  const xs = (list || []).filter(v => v != null && Number.isFinite(v))
  return xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null
}

/* ---------------------------------------------------------------- the live clock -- */

/**
 * The clock's state after the rest or the hold changed: `{ wid, go, restEnds }`.
 *   go        when the set now under way began (the rest ran out or was skipped, a hold began)
 *   restEnds  when the rest now running is due to end, so that a rest which ran out while the app
 *             was closed still starts the set at its end
 * `prev` and `next` are useUI's `{ timer, work }` before and after, `lastTick` the session's newest
 * tick and `wid` its id. A rest that starts means you are resting: the set under way is over.
 */
export function noteClock(clock, prev, next, { now = Date.now(), lastTick = null, wid = null } = {}) {
  const c = { wid: wid ?? clock?.wid ?? null, go: stamp(clock?.go), restEnds: stamp(clock?.restEnds) }
  if (wid && clock?.wid && clock.wid !== wid) { c.go = null; c.restEnds = null }
  const pt = prev?.timer || null, nt = next?.timer || null
  const counting = tm => !!tm && !tm.ready
  const same = (a, b) => !!a && !!b && a.forIdx === b.forIdx && a.forSet === b.forSet && (a.kind || '') === (b.kind || '')
  if (counting(pt) && nt?.ready && same(pt, nt)) {
    // Ran out: the set began at the rest's end, also when the page only heard of it later.
    c.go = Math.min(now, stamp(pt.endsAt) ?? now)
    c.restEnds = null
  } else if (counting(pt) && !same(pt, nt)) {
    // Gone before its end: skipped (the set begins now), or taken down by the tick of a set.
    if (!nt && !(lastTick != null && now - lastTick <= TICK_SLACK_MS)) c.go = now
    c.restEnds = null
  }
  if (counting(nt) && !(counting(pt) && same(pt, nt))) c.go = null   // a rest begins
  if (counting(nt)) c.restEnds = nt.paused ? null : stamp(nt.endsAt)
  // A hold that starts began then (one that runs by itself may have started a moment ago).
  const nw = next?.work || null
  if (nw && !prev?.work && !nw.paused) {
    const from = stamp(nw.endsAt) != null && pos(nw.total) > 0 ? nw.endsAt - nw.total * 1000 : now
    c.go = Math.min(now, from)
  }
  return c
}

/**
 * When the set under way began, or null while you are resting: the clock's `go` when it is after
 * `after` (the last tick, or the workout's start), else the end of a rest that ran out with nobody
 * there to see it. `resting`: a rest is counting down right now.
 */
export function setGoOf(clock, after, { now = Date.now(), resting = false } = {}) {
  const ok = t => t != null && t <= now && (after == null || t > after)
  const go = stamp(clock?.go)
  if (ok(go)) return go
  const ends = stamp(clock?.restEnds)
  return !resting && ok(ends) ? ends : null
}

// The clock only speaks for the workout it was kept for, and only while it is a live one.
const liveFor = (active, clock) => !!active && !active.backfill && !active.editingWorkoutId && stamp(active.start) != null
  && !(clock?.wid && clock.wid !== active.id)

/**
 * The `began` for row `i` of entry `idx` as it is ticked now, or null: when the set under way
 * began, if that was after every other tick of the session.
 */
export function beganFor(active, clock, { idx, i, now = Date.now(), resting = false } = {}) {
  if (!liveFor(active, clock)) return null
  const last = lastTickOf(active, { idx, i })
  return setGoOf(clock, last ?? stamp(active.start) - 1, { now, resting })
}

/**
 * What the workout screen's clock shows: `{ phase: 'rest' | 'set', from }`, counting up from
 * `from`, or null outside a live session. Rest from the last tick (the workout's start before the
 * first one), set from when it began.
 */
export function clockOf(active, clock, { now = Date.now(), resting = false } = {}) {
  if (!liveFor(active, null)) return null
  const start = stamp(active.start)
  const last = lastTickOf(active)
  const go = liveFor(active, clock) ? setGoOf(clock, last ?? start - 1, { now, resting }) : null
  if (go != null) return { phase: 'set', from: go }
  return { phase: 'rest', from: last ?? start }
}

/** "1:05", or "1:02:05" past the hour, for a span in ms. */
export function fmtClock(ms) {
  const s = Math.max(0, Math.floor((Number(ms) || 0) / 1000))
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), r = String(s % 60).padStart(2, '0')
  return h ? h + ':' + String(m).padStart(2, '0') + ':' + r : m + ':' + r
}
