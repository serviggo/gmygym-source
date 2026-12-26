import { describe, it, expect } from 'vitest'
import { forYou, bodyKgOf, doseFor, levelOf } from './exercise-for-you.js'
import { EXDB } from './exercises.js'

const row = name => EXDB.find(e => e.n === name)
const BENCH = row('barbell bench press'), CURL = row('dumbbell biceps curl'), PUSHUP = row('push-up')

describe('for you: a starting weight and calories from their own numbers', () => {
  it('reads the latest weigh-in in kg', () => {
    expect(bodyKgOf({})).toBe(null)
    expect(bodyKgOf({ bodyweight: [{ d: '2026-01-01', w: 90 }, { d: '2026-02-01', w: 80 }] })).toBe(80)
    expect(bodyKgOf({ unit: 'lb', bodyweight: [{ d: '2026-02-01', w: 176.4 }] })).toBe(80)
  })

  it('takes the usual dose from the library, or 3 × 10', () => {
    expect(doseFor(null, 'lift')).toEqual({ sets: 3, reps: 10 })
    expect(doseFor({ sets: [2, 4], reps: [8, 12], rest: 90 }, 'lift')).toEqual({ sets: 3, reps: 10, rest: 90 })
    expect(doseFor({ time: true, sets: [3, 3], hold: 45 }, 'body')).toEqual({ sets: 3, sec: 45, rest: undefined })
    expect(doseFor(null, 'cardio')).toEqual({ min: 20 })
  })

  it('gives no number without a weigh-in, and a real one with it', () => {
    const none = forYou({}, BENCH, null)
    expect(none.start.weight).toBe(null)
    expect(none.kcal).toBe(null)
    const S = { unit: 'kg', bodyweight: [{ d: '2026-02-01', w: 80 }], nutrition: { profile: { sex: 'male' } } }
    const bench = forYou(S, BENCH, null)
    expect(bench.start.weight).toBe(25)
    expect(bench.start.perSide).toBe(2.5)
    expect(bench.kcal.kcal).toBeGreaterThan(0)
    const curl = forYou({ ...S, dumbbells: { kg: { weights: [2, 4, 6, 8] } } }, CURL, null)
    expect(curl.start).toMatchObject({ weight: 4, each: true })
    expect(forYou(S, PUSHUP, null).start.weight).toBe(null)
    expect(forYou(S, { ...BENCH, custom: true }, null)).toBe(null)
  })

  it('a lift never logged starts from how strong the logged ones are', () => {
    const INCLINE = row('dumbbell incline bench press')
    const base = { unit: 'kg', bodyweight: [{ d: '2026-02-01', w: 80 }], nutrition: { profile: { sex: 'male' } } }
    expect(levelOf(base)).toBe(null)
    expect(forYou({ ...base, workouts: [] }, INCLINE, null).start.weight).toBe(8)
    // 75 × 10 on the bench: an estimated max around 100, 2.5 times a beginner's.
    const strong = { ...base, workouts: [{ d: '2026-02-01', entries: [{ id: BENCH.id, sets: [{ done: true, w: 75, r: 10 }] }] }] }
    const level = levelOf(strong)
    expect(level.upper).toBeGreaterThan(2)
    expect(level.lower).toBeCloseTo(level.upper * 0.8)
    expect(levelOf(strong)).toBe(level)                       // worked out once per history
    expect(forYou(strong, INCLINE, null).start.weight).toBeGreaterThanOrEqual(18)
    expect(levelOf({ ...strong, bodyweight: [] })).toBe(null)
  })

  it('their own bar and their own best set win', () => {
    const S = {
      unit: 'kg', bodyweight: [{ d: '2026-02-01', w: 80 }], barWeights: { [BENCH.id]: 15 },
      workouts: [{ d: '2026-02-01', entries: [{ id: BENCH.id, sets: [{ done: true, w: 60, r: 10 }] }] }],
    }
    const r = forYou(S, BENCH, null)
    expect(r.fromOwn).toBe(true)
    expect(r.start.bar).toBe(15)
    expect(r.start.weight).toBeLessThan(60)
    expect(r.start.weight).toBeGreaterThan(40)
  })
})
