import { describe, it, expect } from 'vitest'
import { bodyKgOn, energyOf, withEnergy, burnedKcal } from './workout-energy.js'
import { burnedOf } from './week-targets.js'
import { buildLoggedWorkout } from './log-workout.js'

const set = (w, r) => ({ w, r, done: true })
const W = {
  id: 'w1', d: '2026-11-10', start: Date.UTC(2026, 10, 10, 17, 0), end: Date.UTC(2026, 10, 10, 17, 40), bw: null,
  entries: [
    { id: '0025', target: { mode: 'reps', restSec: 120 }, sets: [set(60, 8), set(60, 8), set(60, 8), { w: 60, r: 8, done: false }] },
    { id: '0294', target: { mode: 'reps', restSec: 60 }, sets: [set(10, 12), set(10, 12), set(10, 10)] },
    { id: '0662', target: { mode: 'reps' }, sets: [{ w: 0, r: 15, done: true }, { w: 0, r: 12, done: true }] },
  ],
}
const S = { unit: 'kg', bodyweight: [{ d: '2026-10-01', w: 90 }, { d: '2026-11-05', w: 80 }, { d: '2026-12-01', w: 70 }], workouts: [W] }

describe('what a workout burned, kept with its day', () => {
  it('uses the body weight of that day', () => {
    expect(bodyKgOn(S, '2026-11-10')).toBe(80)            // the last weigh-in before it
    expect(bodyKgOn(S, '2026-10-01')).toBe(90)
    expect(bodyKgOn(S, '2026-09-01')).toBe(90)            // none before: the first after
    expect(bodyKgOn(S, '2026-11-10', 82)).toBe(82)        // the session's own check-in wins
    expect(bodyKgOn({ unit: 'lb', bodyweight: [{ d: '2026-11-01', w: 176.4 }] }, '2026-11-10')).toBe(80)
    expect(bodyKgOn({}, '2026-11-10')).toBe(null)
  })

  it('adds up the sets that were done, per exercise and in total', () => {
    const e = energyOf(S, W)
    expect(e.kg).toBe(80)
    expect(e.minutes).toBe(40)
    expect(e.ex).toHaveLength(3)
    expect(e.ex.every(k => k > 0)).toBe(true)
    expect(e.ex[0]).toBeGreaterThan(e.ex[1])              // the bench press costs more than the curls
    expect(e.kcal).toBeGreaterThanOrEqual(e.ex.reduce((a, b) => a + b, 0))   // plus the minutes between
    expect(e.kcal).toBeGreaterThan(90)
    expect(e.kcal).toBeLessThan(260)                      // 40 min of lifting at 80 kg
    // More sets done, more burned; a heavier body, more burned.
    const more = { ...W, entries: [...W.entries, { id: '0043', target: { restSec: 120 }, sets: [set(80, 5), set(80, 5), set(80, 5)] }] }
    expect(energyOf(S, more).kcal).toBeGreaterThan(e.kcal)
    expect(energyOf({ ...S, bodyweight: [{ d: '2026-11-01', w: 110 }] }, W).kcal).toBeGreaterThan(e.kcal)
    expect(energyOf({ unit: 'kg' }, W)).toBe(null)        // no body weight: nothing is made up
  })

  it('cardio counts its minutes and speed, a per-side set both sides, an unknown exercise as strength work', () => {
    const run = { id: 'w2', d: '2026-11-11', entries: [{ id: '0685', sets: [{ min: 30, speed: 10, done: true }] }] }
    const e = energyOf(S, run)
    expect(e.kcal).toBeGreaterThan(380)                   // 10.5 MET × 80 kg × 30 min ≈ 440
    expect(e.kcal).toBeLessThan(480)
    expect(energyOf({ ...S, speedUnit: 'mph' }, run).kcal).toBeGreaterThan(e.kcal)   // 10 mph is faster
    const side = { id: 'w3', d: '2026-11-11', entries: [{ id: '0292', sets: [{ sides: { L: { w: 14, r: 10, done: true }, R: { w: 14, r: 10, done: true } } }] }] }
    expect(energyOf(S, side).kcal).toBeGreaterThan(0)
    const own = { id: 'w4', d: '2026-11-11', entries: [{ id: 'cx9', sets: [set(20, 10), set(20, 10)] }] }
    expect(energyOf(S, own).kcal).toBeGreaterThan(0)
    expect(energyOf(S, { id: 'w5', d: '2026-11-11', entries: [{ id: '0025', sets: [{ w: 60, r: 8, done: false }] }] }).kcal).toBe(0)
  })

  it('is written on the workout, read back as recorded, and worked out for one that has none', () => {
    const w = withEnergy(S, structuredClone(W))
    expect(w.energy).toEqual(energyOf(S, W))
    // The recorded number stays, whatever they weigh later.
    const later = { ...S, bodyweight: [{ d: '2026-11-01', w: 120 }] }
    expect(burnedKcal(later, w)).toBe(w.energy.kcal)
    expect(burnedOf(later, w)).toBe(w.energy.kcal)
    expect(burnedKcal(S, W)).toBe(w.energy.kcal)          // none recorded: worked out now
    expect(burnedKcal({ unit: 'kg' }, W)).toBe(null)
    expect(withEnergy({ unit: 'kg' }, { ...w }).energy).toBeUndefined()
  })

  it('a workout logged afterwards carries it too', () => {
    const r = buildLoggedWorkout({ ...S, customEx: [], workouts: [], routines: [], exWeights: {} }, { date: '2026-11-12', durationMin: 30, exercises: [{ exercise: '0025', sets: [{ reps: 8, weight: 60 }, { reps: 8, weight: 60 }] }] }, { now: Date.UTC(2026, 10, 12, 20, 0) })
    expect(r.workout.energy.kg).toBe(80)
    expect(r.workout.energy.kcal).toBeGreaterThan(0)
  })
})
