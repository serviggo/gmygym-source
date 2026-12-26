// Trends for one exercise, short term and long term: the last 4 weeks, and the last 12 months
// (all of it, when the history is shorter). For each, a series per metric (one point a session)
// and a plain reading of where it is going: up, down or flat, and by how much.
//
// What is measured follows how the exercise is logged, in the mode it was logged in last (as
// lib/exercise-history.js does it, so a curve never mixes seconds with kilos):
//   reps, loaded   estimated 1RM (lib/onerm.js), volume, best set, set time, rest
//   reps, unloaded best set and total reps (a pull-up's progress is its reps), set time, rest
//   assisted       best set (the least help is the best, so down is good), total reps, set
//                  time, rest; no 1RM, which on an assistance machine reads backwards (#232)
//   time (a hold)  longest hold, total time held, rest between holds
//   cardio         duration, distance and pace, when the rows carry a speed
// Warm-ups count for none of it (lib/workout-model.js isWarmupRow, via metricRowsForEntry); a
// per-side set counts each side at its own load and reps; set time and rest come from the set
// clock's ticks (lib/set-clock.js), so they are there only for the sessions that kept them.
//
// The reading is a least-squares line through the window's sessions: its rise from the first
// session to the last, as a share of where the line starts. Two guards keep noise from reading as
// progress. A change smaller than the metric's band (2% for strength, more for volume and times)
// is flat, and so is a line whose slope is not at least as large as its own standard error: a
// scatter that happens to tilt says nothing. Under three sessions there is no reading at all.
import { metricEntriesForExercise, metricRowsForEntry, bestWeightForEntry, completedRepsOf, workoutAt, modeOf } from './history.js'
import { completedVolumeOf, isSideSet } from './workout-model.js'
import { bestSetOf, DEFAULT_FORMULA } from './onerm.js'
import { isAssisted } from './exercises.js'
import { currentDbLoad, historyAs, volumeFactor } from './dumbbells.js'
import { entrySetTimes, meanOf } from './set-clock.js'
import { KMH_PER_MPH } from './speed.js'

const DAY = 86400000
export const SHORT_DAYS = 28
export const LONG_DAYS = 365
export const MIN_POINTS = 3
// A slope smaller than its standard error is noise.
const T_MIN = 1

// Per metric: the smallest change that counts, and which way is better (1 up, -1 down, 0 neither:
// a set getting longer or a rest getting shorter is a choice, not progress).
export const METRICS = {
  e1rm: { band: 0.02, good: 1 },
  volume: { band: 0.05, good: 1 },
  best: { band: 0.02, good: 1 },
  reps: { band: 0.05, good: 1 },
  setTime: { band: 0.08, good: 0 },
  rest: { band: 0.08, good: 0 },
  hold: { band: 0.05, good: 1 },
  held: { band: 0.05, good: 1 },
  duration: { band: 0.05, good: 1 },
  distance: { band: 0.05, good: 1 },
  pace: { band: 0.02, good: -1 },
}

const num = v => (Number.isFinite(Number(v)) ? Number(v) : 0)

/**
 * The least-squares trend through `points` ([{ t, y }], any order): `{ dir, pct, from, to, n }`,
 * `dir` 'up' | 'down' | 'flat', `pct` the fitted change from the first session to the last in whole
 * percent of the fitted start, `from`/`to` the fitted values there. Null under `minPoints`.
 */
export function fitTrend(points, { band = 0.02, minPoints = MIN_POINTS } = {}) {
  const pts = (points || []).filter(p => Number.isFinite(p?.t) && Number.isFinite(p?.y)).sort((a, b) => a.t - b.t)
  const n = pts.length
  if (n < minPoints) return null
  const x = pts.map(p => (p.t - pts[0].t) / DAY), y = pts.map(p => p.y)
  const mx = x.reduce((a, b) => a + b, 0) / n, my = y.reduce((a, b) => a + b, 0) / n
  let sxx = 0, sxy = 0
  for (let i = 0; i < n; i++) { sxx += (x[i] - mx) ** 2; sxy += (x[i] - mx) * (y[i] - my) }
  if (!(sxx > 0)) return { dir: 'flat', pct: 0, from: my, to: my, n }
  const b = sxy / sxx, a = my - b * mx
  const from = a + b * x[0], to = a + b * x[n - 1]
  const base = from > 0 ? from : my
  const change = base > 0 ? (to - from) / base : 0
  let sse = 0
  for (let i = 0; i < n; i++) sse += (y[i] - (a + b * x[i])) ** 2
  const se = n > 2 ? Math.sqrt(sse / (n - 2) / sxx) : Infinity
  const steady = se > 0 ? Math.abs(b) / se >= T_MIN : b !== 0
  const flat = Math.abs(change) < band || !steady
  return { dir: flat ? 'flat' : change > 0 ? 'up' : 'down', pct: Math.round(change * 100), from, to, n }
}

// What the exercise is, as far as its trends go (see the head of this file).
function kindOf(mode, exId, sessions) {
  if (mode === 'time') return 'time'
  if (mode === 'cardio') return 'cardio'
  if (isAssisted(exId) || sessions.some(s => s.entries.some(e => e?.target?.assisted === true))) return 'assisted'
  return sessions.some(s => s.entries.some(e => bestWeightForEntry(e) > 0)) ? 'load' : 'reps'
}

// Each completed side of a row as a set of its own, for the best set (a per-side row's summary
// weight is only the heavier side's).
const setsOf = row => (isSideSet(row) ? [row.sides.L, row.sides.R].filter(s => s?.done === true) : [row])

// The best set of a session: the heaviest (the least help on an assistance machine), of equal
// weights the one with the most reps; for unloaded work the most reps.
function bestSet(rows, kind) {
  let best = null
  for (const row of rows) {
    if (kind === 'reps') {
      const r = completedRepsOf(row)
      if (r > 0 && (!best || r > best.r)) best = { y: r, w: 0, r }
      continue
    }
    for (const s of setsOf(row)) {
      const w = num(s.w), r = Math.round(num(s.r))
      if (!(w > 0) || !(r > 0)) continue
      const wins = !best || (w === best.w ? r > best.r : kind === 'assisted' ? w < best.w : w > best.w)
      if (wins) best = { y: w, w, r }
    }
  }
  return best
}

/**
 * One exercise's sessions, oldest first, each with the numbers its trends are drawn from:
 * `{ mode, kind, sessions: [{ t, d, e1rm, volume, reps, best, setTime, rest, hold, held, duration, distance, pace }] }`.
 * Weights are in the profile's unit (pass the exercise's own view, lib/ex-unit.js, for its own),
 * times in seconds, duration in minutes, distance in km or miles and pace in minutes per km or
 * per mile (`speedUnit` 'kmh' | 'mph'). A number a session cannot honestly give is null.
 */
export function exerciseSessions(S, exId, { formula = DEFAULT_FORMULA, speedUnit = 'kmh' } = {}) {
  const workouts = historyAs(S, exId, currentDbLoad(S, exId))?.workouts || []
  const logged = []
  for (const w of workouts) {
    const items = metricEntriesForExercise(w, exId)
    if (!items.length) continue
    const mode = items.at(-1).mode
    const same = items.filter(x => x.mode === mode)
    const t = workoutAt(w)
    if (Number.isFinite(t)) logged.push({ t, d: w.d, mode, entries: same.map(x => x.entry), rows: same.flatMap(x => x.rows) })
  }
  logged.sort((a, b) => a.t - b.t)
  const mode = logged.length ? logged.at(-1).mode : modeOf({ id: exId })
  const mine = logged.filter(l => l.mode === mode)
  const kind = kindOf(mode, exId, mine)
  const perUnit = speedUnit === 'mph' ? 1 / KMH_PER_MPH : 1
  const sessions = mine.map(({ t, d, entries, rows }) => {
    const times = entries.flatMap(e => entrySetTimes(e))
    const out = { t, d, e1rm: null, volume: null, reps: null, best: null, setTime: null, rest: null, hold: null, held: null, duration: null, distance: null, pace: null }
    const rest = meanOf(times.map(x => x.restMs))
    out.rest = rest != null ? rest / 1000 : null
    if (mode === 'reps') {
      if (kind === 'load') {
        let e1 = null
        for (const e of entries) { const b = bestSetOf(e, formula); if (b && (e1 == null || b.est > e1)) e1 = b.est }
        out.e1rm = e1
        out.volume = entries.reduce((v, e) => v + metricRowsForEntry(e, 'reps').reduce((n, s) => n + completedVolumeOf(s), 0) * volumeFactor(e), 0) || null
      }
      out.reps = rows.reduce((n, s) => n + completedRepsOf(s), 0) || null
      out.best = bestSet(rows, kind)
      // A topW-only record from before rows carried their load: its weight, no reps to go with it.
      if (!out.best && kind === 'load') { const w = Math.max(0, ...entries.map(bestWeightForEntry)); if (w > 0) out.best = { y: w, w, r: 0 } }
      const set = meanOf(times.map(x => x.setMs))
      out.setTime = set != null ? set / 1000 : null
    } else if (mode === 'time') {
      const secs = rows.flatMap(r => (isSideSet(r) ? [r.sides.L, r.sides.R].filter(s => s?.done === true) : [r])).map(s => num(s.sec)).filter(s => s > 0)
      out.hold = secs.length ? Math.max(...secs) : null
      out.held = secs.length ? secs.reduce((a, b) => a + b, 0) : null
    } else if (mode === 'cardio') {
      const min = rows.reduce((n, s) => n + Math.max(0, num(s.min)), 0)
      const sped = rows.filter(s => num(s.min) > 0 && num(s.speed) > 0)
      const km = sped.reduce((n, s) => n + num(s.min) * num(s.speed) / 60, 0)
      out.duration = min > 0 ? min : null
      // Distance and pace only when every row with minutes had its speed: a run logged partly
      // without one would read as a shorter, faster run than it was.
      if (km > 0 && sped.length === rows.filter(s => num(s.min) > 0).length) {
        out.distance = km * perUnit
        out.pace = min / (km * perUnit)
      }
      out.rest = null
    }
    return out
  })
  return { mode, kind, sessions }
}

// The metrics of each kind, in the order they are shown.
const SHOWN = {
  load: ['e1rm', 'volume', 'best', 'setTime', 'rest'],
  reps: ['best', 'reps', 'setTime', 'rest'],
  assisted: ['best', 'reps', 'setTime', 'rest'],
  time: ['hold', 'held', 'rest'],
  cardio: ['duration', 'distance', 'pace'],
}

/**
 * The trends of one exercise at `now`:
 * `{ mode, kind, total, windows: [{ key: 'short' | 'long', days, months, from, sessions, metrics }] }`.
 * `months` is how far the long window really reaches (12, or less for a shorter history; null for
 * the short one). Each metric is `{ key, good, points: [{ t, d, y, w?, r? }], last, reading }`, with
 * `reading` from fitTrend (null under three sessions). A metric with no point in a window is left
 * out of it, and the long window is left out when the history is no longer than the short one.
 */
export function exerciseTrends(S, exId, { now = Date.now(), formula = DEFAULT_FORMULA, speedUnit = 'kmh' } = {}) {
  const { mode, kind, sessions } = exerciseSessions(S, exId, { formula, speedUnit })
  const windowOf = (key, days) => {
    const from = now - days * DAY
    const inside = sessions.filter(s => s.t >= from && s.t <= now)
    const metrics = SHOWN[kind].map(k => {
      const points = inside.filter(s => (k === 'best' ? s.best?.y > 0 : s[k] > 0)).map(s => (k === 'best'
        ? { t: s.t, d: s.d, y: s.best.y, w: s.best.w, r: s.best.r }
        : { t: s.t, d: s.d, y: s[k] }))
      if (!points.length) return null
      const good = k === 'best' && kind === 'assisted' ? -1 : METRICS[k].good
      return { key: k, good, points, last: points.at(-1), reading: fitTrend(points, { band: METRICS[k].band }) }
    }).filter(Boolean)
    const first = inside[0]?.t
    // A history that reaches past the window fills it: twelve months. A shorter one says how far it goes.
    const full = sessions.some(s => s.t < from)
    const months = key !== 'long' || first == null ? null : full ? 12 : Math.min(12, Math.max(1, Math.round((now - first) / (30.44 * DAY))))
    return { key, days, months, from, sessions: inside.length, metrics }
  }
  const windows = [windowOf('short', SHORT_DAYS)]
  const older = sessions.some(s => s.t < now - SHORT_DAYS * DAY && s.t >= now - LONG_DAYS * DAY)
  if (older) windows.push(windowOf('long', LONG_DAYS))
  return { mode, kind, total: sessions.length, windows }
}
