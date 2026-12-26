import { describe, it, expect } from 'vitest'
import { lastTickOf, setStartOf, setTimeOf, entrySetTimes, noteClock, setGoOf, beganFor, clockOf, fmtClock, meanOf, TICK_SLACK_MS } from './set-clock.js'

const S = 1000
const T0 = Date.UTC(2026, 10, 11, 17)
const at = sec => T0 + sec * S
const rep = (tick, extra = {}) => ({ w: 60, r: 8, done: true, at: at(tick), ...extra })
const live = (entries, extra = {}) => ({ id: 'w1', start: T0, d: '2026-11-11', entries, ...extra })

describe('set time and rest, read back from a logged entry', () => {
  it('takes the set time from `began` and the rest from the tick before it', () => {
    const e = { id: 'bench', sets: [rep(100, { began: at(60) }), rep(260, { began: at(220) }), rep(430, { began: at(400) })] }
    expect(entrySetTimes(e)).toEqual([
      { i: 0, at: at(100), setMs: 40 * S, restMs: null },
      { i: 1, at: at(260), setMs: 40 * S, restMs: 120 * S },
      { i: 2, at: at(430), setMs: 30 * S, restMs: 140 * S },
    ])
  })

  it('knows neither without `began`: an older workout reads as it always did', () => {
    const e = { id: 'bench', sets: [rep(100), rep(260)] }
    expect(entrySetTimes(e)).toEqual([
      { i: 0, at: at(100), setMs: null, restMs: null },
      { i: 1, at: at(260), setMs: null, restMs: null },
    ])
    expect(entrySetTimes({ id: 'bench', sets: [{ w: 60, r: 8, done: true }] })).toEqual([])
    expect(entrySetTimes(null)).toEqual([])
  })

  it('leaves warm-ups and unticked rows out, so a warm-up never opens a rest', () => {
    const e = { id: 'bench', sets: [
      rep(30, { warmup: true, began: at(10) }), rep(100, { began: at(70) }), rep(200, { done: false }), rep(300, { began: at(250) }),
    ] }
    expect(entrySetTimes(e)).toEqual([
      { i: 1, at: at(100), setMs: 30 * S, restMs: null },
      { i: 3, at: at(300), setMs: 50 * S, restMs: 150 * S },
    ])
  })

  it('ignores a start that is not before its tick, or that lies before the set ahead of it', () => {
    expect(setStartOf(rep(100, { began: at(120) }), 'reps')).toBe(null)
    expect(setStartOf(rep(100, { began: at(40) }), 'reps', at(50))).toBe(null)
    expect(setTimeOf(rep(100, { began: at(100 - 16 * 60) }), 'reps')).toBe(null)   // a quarter of an hour is no set
    expect(setTimeOf({ ...rep(100, { began: at(60) }), done: false }, 'reps')).toBe(null)
  })

  it('a hold knows its own length; a pair of per-side holds is one set and its switch is no rest', () => {
    const hold = (tick, sec, side) => ({ sec, w: 0, done: true, at: at(tick), ...(side ? { side } : {}) })
    const e = { id: 'side-plank', target: { mode: 'time', side: true }, sets: [hold(40, 30, 'L'), hold(80, 30, 'R'), hold(200, 35, 'L'), hold(245, 35, 'R')] }
    expect(entrySetTimes(e)).toEqual([
      { i: 0, at: at(80), setMs: 60 * S, restMs: null },
      // the second pair began 35 s before its first side was ticked, 85 s after the first pair ended
      { i: 2, at: at(245), setMs: 70 * S, restMs: 85 * S },
    ])
  })

  it('a per-side rep set runs from its start to its second side', () => {
    const sides = (tick, began) => ({ w: 20, r: 16, done: true, at: at(tick), began: at(began), sides: { L: { w: 20, r: 8, done: true }, R: { w: 20, r: 8, done: true } } })
    const e = { id: 'lunge', target: { side: true }, sets: [sides(90, 30), sides(260, 180)] }
    expect(entrySetTimes(e)).toEqual([
      { i: 0, at: at(90), setMs: 60 * S, restMs: null },
      { i: 1, at: at(260), setMs: 80 * S, restMs: 90 * S },
    ])
  })

  it('a cardio row has its minutes and no rest (it may have been ticked as it began)', () => {
    const e = { id: 'run', target: { mode: 'cardio' }, sets: [{ min: 20, speed: 10, done: true, at: at(60) }, { min: 5, speed: 12, done: true, at: at(2000) }] }
    expect(entrySetTimes(e)).toEqual([
      { i: 0, at: at(60), setMs: 20 * 60 * S, restMs: null },
      { i: 1, at: at(2000), setMs: 5 * 60 * S, restMs: null },
    ])
  })

  it('a pause past the forgotten-session gap is no rest', () => {
    const e = { id: 'bench', sets: [rep(100, { began: at(60) }), rep(100 + 30 * 60, { began: at(100 + 29 * 60) })] }
    expect(entrySetTimes(e)[1].restMs).toBe(null)
  })

  it('averages only what is known', () => {
    expect(meanOf([10, null, 20, undefined, NaN])).toBe(15)
    expect(meanOf([])).toBe(null)
  })
})

describe('the live clock', () => {
  const rest = (endsAt, extra = {}) => ({ left: 60, total: 90, endsAt, forIdx: 0, forSet: 1, ...extra })

  it('counts the rest from the last tick, the workout’s start before the first', () => {
    expect(clockOf(live([{ id: 'a', sets: [{ w: 1, r: 1, done: false }] }]), {}, { now: at(30) })).toEqual({ phase: 'rest', from: T0 })
    const A = live([{ id: 'a', sets: [rep(100), rep(50), { ...rep(300), done: false }] }])
    expect(lastTickOf(A)).toBe(at(100))
    expect(clockOf(A, {}, { now: at(150) })).toEqual({ phase: 'rest', from: at(100) })
  })

  it('starts the set where the rest ran out, even when the page heard of it later', () => {
    const c = noteClock({}, { timer: rest(at(190)) }, { timer: rest(at(190), { left: 0, ready: true }) }, { now: at(230), lastTick: at(100), wid: 'w1' })
    expect(c).toEqual({ wid: 'w1', go: at(190), restEnds: null })
    const A = live([{ id: 'a', sets: [rep(100), { w: 60, r: 8, done: false }] }])
    expect(clockOf(A, c, { now: at(240) })).toEqual({ phase: 'set', from: at(190) })
  })

  it('starts the set now when the rest is skipped, not when a tick took it down', () => {
    const skipped = noteClock({}, { timer: rest(at(190)) }, { timer: null }, { now: at(150), lastTick: at(100) })
    expect(skipped.go).toBe(at(150))
    const ticked = noteClock({ go: at(50) }, { timer: rest(at(190)) }, { timer: null }, { now: at(150), lastTick: at(150) - TICK_SLACK_MS / 2 })
    expect(ticked.go).toBe(at(50))
    // and the set ahead of that stays behind its tick, so it starts nothing now
    expect(setGoOf(ticked, at(149), { now: at(150) })).toBe(null)
  })

  it('a rest that begins puts the set behind you; +15 s on a rest that ran out is more rest', () => {
    const c = noteClock({ go: at(190) }, { timer: rest(at(190), { ready: true }) }, { timer: null }, { now: at(200) })
    expect(c.go).toBe(at(190))   // dismissing a rest that ran out changes nothing
    const again = noteClock(c, { timer: null }, { timer: rest(at(215), { forSet: 1 }) }, { now: at(200) })
    expect(again).toEqual({ wid: null, go: null, restEnds: at(215) })
  })

  it('keeps the rest’s end in step with ±15 s and a pause, for a rest that ends unseen', () => {
    let c = noteClock({}, { timer: null }, { timer: rest(at(190)) }, { now: at(100), lastTick: at(100) })
    c = noteClock(c, { timer: rest(at(190)) }, { timer: rest(at(205)) }, { now: at(110), lastTick: at(100) })
    expect(c.restEnds).toBe(at(205))
    // the app was closed, the rest ran out at 205 and is gone from the bar after the reload
    expect(setGoOf(c, at(100), { now: at(260) })).toBe(at(205))
    expect(setGoOf(c, at(100), { now: at(260), resting: true })).toBe(null)
    const paused = noteClock(c, { timer: rest(at(205)) }, { timer: rest(at(205), { paused: true }) }, { now: at(120) })
    expect(paused.restEnds).toBe(null)
  })

  it('a hold starts its set when it begins', () => {
    const work = { left: 30, total: 30, endsAt: at(130) }
    const c = noteClock({}, { timer: null, work: null }, { timer: null, work }, { now: at(101) })
    expect(c.go).toBe(at(100))
  })

  it('belongs to its workout: another session’s clock starts nothing', () => {
    const A = live([{ id: 'a', sets: [rep(100), { w: 60, r: 8, done: false }] }])
    expect(clockOf(A, { wid: 'old', go: at(150) }, { now: at(160) })).toEqual({ phase: 'rest', from: at(100) })
    expect(clockOf({ ...A, backfill: true }, {}, { now: at(160) })).toBe(null)
    expect(clockOf(null, {}, {})).toBe(null)
    expect(noteClock({ wid: 'old', go: at(150), restEnds: at(170) }, {}, {}, { wid: 'w1' })).toEqual({ wid: 'w1', go: null, restEnds: null })
  })

  it('hands a ticked set the start of the set under way, only when it is after every other tick', () => {
    const A = live([{ id: 'a', sets: [rep(100), { w: 60, r: 8, done: true, at: at(260) }] }])
    expect(beganFor(A, { wid: 'w1', go: at(220) }, { idx: 0, i: 1, now: at(260) })).toBe(at(220))
    expect(beganFor(A, { wid: 'w1', go: at(90) }, { idx: 0, i: 1, now: at(260) })).toBe(null)
    expect(beganFor(A, { wid: 'other', go: at(220) }, { idx: 0, i: 1, now: at(260) })).toBe(null)
    // the first set of the session: any start after the workout's own
    const first = live([{ id: 'a', sets: [{ w: 60, r: 8, done: true, at: at(60) }] }])
    expect(beganFor(first, { go: at(20) }, { idx: 0, i: 0, now: at(60) })).toBe(at(20))
  })

  it('reads as a clock', () => {
    expect(fmtClock(0)).toBe('0:00')
    expect(fmtClock(65 * S)).toBe('1:05')
    expect(fmtClock((3600 + 125) * S)).toBe('1:02:05')
    expect(fmtClock(-5)).toBe('0:00')
  })
})
