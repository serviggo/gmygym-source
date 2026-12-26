import { describe, it, expect } from 'vitest'
import { fitTrend, exerciseSessions, exerciseTrends, SHORT_DAYS } from './exercise-trends.js'

const DAY = 86400000
const NOW = Date.UTC(2026, 10, 11, 18)
const ago = days => NOW - days * DAY
const iso = t => new Date(t).toISOString().slice(0, 10)
const BENCH = '0025', PULLUP = '0652', PLANK = '0463', RUN = '0685', LUNGE = '0336', ASSISTED = '0652'

// One workout, `daysAgo` before NOW, with one entry of `id` and its rows.
const session = (daysAgo, id, sets, target = null) => {
  const start = ago(daysAgo)
  return { id: 'w' + daysAgo + id, d: iso(start), start, end: start + 3600000, entries: [{ id, sets, ...(target ? { target } : {}) }] }
}
const lift = (w, r, extra = {}) => ({ w, r, done: true, ...extra })
// Three straight sets at `w`, with ticks (and starts, when `clock`) `rest` seconds apart.
const straight = (daysAgo, w, r = 5, { rest = 120, set = 40, clock = true } = {}) => {
  const t0 = ago(daysAgo) + 10 * 60000
  return session(daysAgo, BENCH, [0, 1, 2].map(k => {
    const began = t0 + k * (rest + set) * 1000
    return lift(w, r, { at: began + set * 1000, ...(clock ? { began } : {}) })
  }))
}
const S = (workouts, extra = {}) => ({ unit: 'kg', workouts, ...extra })

describe('the trend line', () => {
  it('reads a steady climb as up, by the fitted change from the first session to the last', () => {
    const pts = [0, 7, 14, 21].map((d, i) => ({ t: ago(28 - d), y: 100 + i * 2 }))
    expect(fitTrend(pts)).toMatchObject({ dir: 'up', pct: 6, n: 4 })
    expect(fitTrend(pts.map(p => ({ ...p, y: 200 - p.y })))).toMatchObject({ dir: 'down', pct: -6 })
  })

  it('keeps a change inside the band flat, so a kilo either way is not progress', () => {
    const pts = [100, 100.4, 100.8, 101.2].map((y, i) => ({ t: ago(28 - i * 7), y }))
    expect(fitTrend(pts, { band: 0.02 })).toMatchObject({ dir: 'flat', pct: 1 })
  })

  it('keeps a scatter that happens to tilt flat: the slope must beat its own noise', () => {
    const pts = [100, 92, 110, 95, 112].map((y, i) => ({ t: ago(28 - i * 7), y }))
    const fit = fitTrend(pts, { band: 0.02 })
    expect(Math.abs(fit.pct)).toBeGreaterThanOrEqual(2)
    expect(fit.dir).toBe('flat')
  })

  it('says nothing under three sessions, and is flat for sessions on one day', () => {
    expect(fitTrend([])).toBe(null)
    expect(fitTrend([{ t: ago(3), y: 1 }, { t: ago(1), y: 2 }])).toBe(null)
    expect(fitTrend([{ t: ago(1), y: 1 }, { t: ago(1), y: 2 }, { t: ago(1), y: 3 }])).toMatchObject({ dir: 'flat', pct: 0 })
  })
})

describe('exercise trends', () => {
  it('has nothing to show for an exercise never logged', () => {
    const tr = exerciseTrends(S([]), BENCH, { now: NOW })
    expect(tr).toMatchObject({ mode: 'reps', total: 0 })
    expect(tr.windows).toHaveLength(1)
    expect(tr.windows[0]).toMatchObject({ key: 'short', sessions: 0, metrics: [] })
  })

  it('draws one session as a point with no reading', () => {
    const tr = exerciseTrends(S([straight(3, 100)]), BENCH, { now: NOW })
    const [short] = tr.windows
    expect(tr.kind).toBe('load')
    expect(short.metrics.map(m => m.key)).toEqual(['e1rm', 'volume', 'best', 'setTime', 'rest'])
    for (const m of short.metrics) { expect(m.points).toHaveLength(1); expect(m.reading).toBe(null) }
    const by = Object.fromEntries(short.metrics.map(m => [m.key, m.last]))
    expect(by.e1rm.y).toBeCloseTo(116.7, 1)   // Epley, 100 × 5
    expect(by.volume.y).toBe(1500)
    expect(by.best).toMatchObject({ y: 100, w: 100, r: 5 })
    expect(by.setTime.y).toBe(40)
    expect(by.rest.y).toBe(120)
  })

  it('reads the short and the long window apart: flat for a month after a year of climbing', () => {
    const ws = []
    for (let d = 360; d > SHORT_DAYS; d -= 7) ws.push(straight(d, Math.round(60 + (360 - d) / 10)))
    for (const d of [26, 19, 12, 5]) ws.push(straight(d, 93))
    const tr = exerciseTrends(S(ws), BENCH, { now: NOW })
    const [short, long] = tr.windows
    expect(short.sessions).toBe(4)
    expect(short.metrics.find(m => m.key === 'e1rm').reading).toMatchObject({ dir: 'flat', pct: 0 })
    expect(long).toMatchObject({ key: 'long', months: 12 })
    const year = long.metrics.find(m => m.key === 'e1rm').reading
    expect(year.dir).toBe('up')
    expect(year.pct).toBeGreaterThan(40)
  })

  it('covers all of a history shorter than a year, and has no long window inside four weeks', () => {
    const ws = [150, 100, 50, 20, 10].map((d, i) => straight(d, 80 + i * 2.5))
    expect(exerciseTrends(S(ws), BENCH, { now: NOW }).windows[1]).toMatchObject({ key: 'long', months: 5, sessions: 5 })
    const recent = [20, 10, 3].map(d => straight(d, 80))
    expect(exerciseTrends(S(recent), BENCH, { now: NOW }).windows.map(w => w.key)).toEqual(['short'])
  })

  it('leaves warm-ups out of every number', () => {
    const w = straight(2, 100)
    w.entries[0].sets.unshift(lift(140, 5, { warmup: true, phase: 'warmup', at: ago(2) + 60000, began: ago(2) + 30000 }))
    const by = Object.fromEntries(exerciseTrends(S([w]), BENCH, { now: NOW }).windows[0].metrics.map(m => [m.key, m.last.y]))
    expect(by.best).toBe(100)
    expect(by.volume).toBe(1500)
    expect(by.e1rm).toBeCloseTo(116.7, 1)
    expect(by.rest).toBe(120)   // the warm-up opens no rest
  })

  it('reads in the unit the history is in: the same lifts in pounds climb by the same share', () => {
    const kg = [21, 14, 7, 1].map((d, i) => straight(d, 100 + i * 2.5))
    const lb = kg.map(w => ({ ...w, entries: w.entries.map(e => ({ ...e, sets: e.sets.map(s => ({ ...s, w: s.w * 2.20462 })) })) }))
    const read = st => exerciseTrends(st, BENCH, { now: NOW }).windows[0].metrics.find(m => m.key === 'e1rm')
    const a = read(S(kg)), b = read(S(lb, { unit: 'lb' }))
    expect(b.reading).toEqual(expect.objectContaining({ dir: a.reading.dir, pct: a.reading.pct }))
    expect(b.last.y).toBeCloseTo(a.last.y * 2.20462, 0)
  })

  it('counts a per-side set at each side’s own load and reps', () => {
    const side = (L, R) => ({ w: Math.max(L[0], R[0]), r: L[1] + R[1], done: true, sides: { L: { w: L[0], r: L[1], done: true }, R: { w: R[0], r: R[1], done: true } } })
    const w = session(2, LUNGE, [side([20, 8], [22, 6]), side([20, 8], [20, 8])], { side: true })
    const by = Object.fromEntries(exerciseTrends(S([w]), LUNGE, { now: NOW }).windows[0].metrics.map(m => [m.key, m.last]))
    expect(by.volume.y).toBe(20 * 8 + 22 * 6 + 20 * 8 + 20 * 8)
    expect(by.best).toMatchObject({ y: 22, w: 22, r: 6 })
    expect(by.e1rm.y).toBeCloseTo(26.4, 1)   // 20 × 8 → 25.3, 22 × 6 → 26.4 (Epley): the better side
  })

  it('follows an unloaded bodyweight exercise by its reps, with no 1RM', () => {
    const ws = [21, 14, 7, 1].map((d, i) => session(d, PULLUP, [lift(0, 6 + i), lift(0, 5 + i)]))
    const tr = exerciseTrends(S(ws), PULLUP, { now: NOW })
    expect(tr.kind).toBe('reps')
    const [short] = tr.windows
    expect(short.metrics.map(m => m.key)).toEqual(['best', 'reps'])   // no ticks, so no times
    const best = short.metrics[0]
    expect(best.last.y).toBe(9)
    expect(best.reading).toMatchObject({ dir: 'up' })
  })

  it('takes less help as the better set on an assistance machine, and gives it no 1RM', () => {
    // an exercise marked assisted on its target, the way a routine slot can mark one
    const ws = [21, 14, 7, 1].map((d, i) => session(d, ASSISTED, [lift(40 - i * 5, 8)], { assisted: true }))
    const tr = exerciseTrends(S(ws), ASSISTED, { now: NOW })
    expect(tr.kind).toBe('assisted')
    const best = tr.windows[0].metrics.find(m => m.key === 'best')
    expect(best).toMatchObject({ good: -1, reading: { dir: 'down' } })
    expect(tr.windows[0].metrics.some(m => m.key === 'e1rm' || m.key === 'volume')).toBe(false)
  })

  it('times a hold by its longest and total seconds, and the rest between holds from them', () => {
    const hold = (daysAgo, secs) => {
      let t = ago(daysAgo) + 60000
      return session(daysAgo, PLANK, secs.map((sec, k) => { t += (k ? 90 : 0) * 1000 + sec * 1000; return { sec, w: 0, done: true, at: t } }), { mode: 'time' })
    }
    const tr = exerciseTrends(S([hold(14, [40, 35]), hold(7, [45, 40]), hold(1, [50, 45])]), PLANK, { now: NOW })
    expect(tr.kind).toBe('time')
    const by = Object.fromEntries(tr.windows[0].metrics.map(m => [m.key, m]))
    expect(Object.keys(by)).toEqual(['hold', 'held', 'rest'])
    expect(by.hold.last.y).toBe(50)
    expect(by.held.last.y).toBe(95)
    expect(by.rest.last.y).toBe(90)
    expect(by.hold.reading.dir).toBe('up')
  })

  it('gives cardio its duration, distance and pace, in miles for an mph profile', () => {
    const run = (daysAgo, min, speed) => session(daysAgo, RUN, [{ min, speed, done: true, at: ago(daysAgo) + min * 60000 }], { mode: 'cardio' })
    const ws = [run(21, 30, 10), run(14, 30, 10.5), run(7, 32, 11), run(1, 32, 11.5)]
    const tr = exerciseTrends(S(ws), RUN, { now: NOW })
    expect(tr.kind).toBe('cardio')
    const by = Object.fromEntries(tr.windows[0].metrics.map(m => [m.key, m]))
    expect(Object.keys(by)).toEqual(['duration', 'distance', 'pace'])
    expect(by.distance.last.y).toBeCloseTo(32 * 11.5 / 60, 5)
    expect(by.pace.last.y).toBeCloseTo(60 / 11.5, 5)
    expect(by.pace).toMatchObject({ good: -1, reading: { dir: 'down' } })   // faster
    const mi = exerciseSessions(S(ws), RUN, { speedUnit: 'mph' }).sessions.at(-1)
    expect(mi.distance).toBeCloseTo(32 * 11.5 / 60 / 1.609344, 5)
    expect(mi.pace).toBeCloseTo(60 / 11.5 * 1.609344, 5)
    // without a speed there is a duration and nothing else
    const plain = exerciseTrends(S([session(1, RUN, [{ min: 20, done: true }], { mode: 'cardio' })]), RUN, { now: NOW })
    expect(plain.windows[0].metrics.map(m => m.key)).toEqual(['duration'])
  })

  it('reads set time and rest only from sessions that kept them, and sees the rest get shorter', () => {
    const ws = [straight(40, 100, 5, { clock: false }), ...[26, 19, 12, 5].map((d, i) => straight(d, 100, 5, { rest: 180 - i * 20 }))]
    const sess = exerciseSessions(S(ws), BENCH).sessions
    expect(sess[0]).toMatchObject({ setTime: null, rest: null })
    const rest = exerciseTrends(S(ws), BENCH, { now: NOW }).windows[0].metrics.find(m => m.key === 'rest')
    expect(rest.points.map(p => p.y)).toEqual([180, 160, 140, 120])
    expect(rest).toMatchObject({ good: 0, reading: { dir: 'down', pct: -33 } })
  })
})

describe('the long window’s reach', () => {
  it('is twelve months once the history goes back further, whatever the first session in it', () => {
    const ws = [400, 330, 200, 100, 10].map(d => straight(d, 100))
    expect(exerciseTrends(S(ws), BENCH, { now: NOW }).windows[1].months).toBe(12)
  })
})
