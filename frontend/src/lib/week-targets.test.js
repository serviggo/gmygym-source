import { describe, it, expect } from 'vitest'
import { groupOf, burnedOf, setsOf, weekGoals, weekProgress, weekStartDate, behindGroups, minutesOf } from './week-targets.js'
import { planSwaps, planFills } from './session-adapt.js'
import { nearestGym } from './gym-locate.js'
import { EXIDX } from './exercises.js'

const ex = (id, over) => ({ id, ...over })
describe('the week’s targets', () => {
  it('groups exercises by body part and counts work sets, warm-ups not', () => {
    expect(groupOf({ bp: 'upper legs' })).toBe('legs')
    expect(groupOf({ bp: 'cardio' })).toBe('cardio')
    expect(groupOf({ bp: 'full body' })).toBe(null)
    const w = { d: '2026-11-11', entries: [{ id: '0025', sets: [{ done: true, phase: 'warmup' }, { done: true }, { done: true }, { done: false }] }] }
    expect(setsOf({}, w)).toEqual({ [groupOf(EXIDX['0025'])]: 2 })
  })
  it('estimates the calories of a workout from its time and kind', () => {
    const cardioId = Object.values(EXIDX).find(e => e.bp === 'cardio').id
    const w = { start: 0, end: 60 * 60000, entries: [{ id: cardioId, sets: [{ done: true, min: 20 }] }] }
    expect(minutesOf({}, w)).toEqual({ cardio: 20, strength: 40 })
    // 40 min at MET 5 and 20 at MET 7 for 80 kg.
    expect(burnedOf({ bodyweight: [{ w: 80 }] }, w)).toBe(Math.round(40 * 7 + 20 * 9.8))
  })
  it('sets the week from the profile: more sets to build muscle, more cardio to lose fat', () => {
    const muscle = weekGoals({ coach: { profile: { goal: 'muscle', experience: 'regular', daysPerWeek: 4, sessionMin: 60 } }, bodyweight: [{ w: 80 }] })
    const fat = weekGoals({ coach: { profile: { goal: 'fatloss', experience: 'regular', daysPerWeek: 4, sessionMin: 60 } }, bodyweight: [{ w: 80 }] })
    expect(muscle.sets.chest).toBe(16)
    expect(muscle.sets.arms).toBe(11)
    expect(fat.cardio).toBeGreaterThan(muscle.cardio)
    expect(fat.burn).toBeGreaterThan(muscle.burn)
  })
  it('adds up this week only, from its first day, and says what is behind', () => {
    expect(weekStartDate('2026-11-12', 1)).toBe('2026-11-09')
    expect(weekStartDate('2026-11-12', 0)).toBe('2026-11-08')
    const S = { coach: { profile: { goal: 'general', experience: 'new' } }, workouts: [
      { d: '2026-11-08', start: 0, end: 3600000, entries: [{ id: '0025', sets: [{ done: true }] }] },
      { d: '2026-11-10', start: 0, end: 3600000, entries: [{ id: '0025', sets: [{ done: true }, { done: true }] }] },
    ] }
    const p = weekProgress(S, '2026-11-12', 1)
    expect(p.sessions).toBe(1)
    expect(p.sets.find(s => s.group === groupOf(EXIDX['0025'])).done).toBe(2)
    expect(p.burn.done).toBeGreaterThan(0)
    expect(behindGroups(p).at(-1)).toBe(groupOf(EXIDX['0025']))   // the one with sets done is the least behind
  })
})

describe('a session fitted to the place', () => {
  const lib = { a: ex('a', { tg: 'pectorals', cat: 'strength', bp: 'chest', eq: 'barbell' }), b: ex('b', { tg: 'pectorals', cat: 'strength', bp: 'chest', eq: 'dumbbell' }),
    c: ex('c', { tg: 'pectorals', cat: 'strength', bp: 'chest', eq: 'body weight' }), d: ex('d', { tg: 'lats', cat: 'strength', bp: 'back', eq: 'body weight' }), e: ex('e', { tg: 'quads', cat: 'strength', bp: 'upper legs', eq: 'body weight' }) }
  const exOf = id => lib[id]
  const can = x => x.eq === 'body weight'
  const pool = Object.values(lib).filter(can)
  it('swaps what the place cannot do for what works the same muscle, its own backup first, never a done one', () => {
    expect(planSwaps([{ id: 'a', sets: [] }, { id: 'd', sets: [] }], { exOf, can, pool })).toEqual([{ index: 0, from: 'a', to: 'c' }])
    expect(planSwaps([{ id: 'a', sets: [{ done: true }] }], { exOf, can, pool })).toEqual([])
    expect(planSwaps([{ id: 'b', sets: [] }], { exOf, can: x => x.eq !== 'barbell', pool: Object.values(lib), backups: () => ['b'] })).toEqual([])
  })
  it('fills a group far behind that the session does not touch, one at most', () => {
    expect(planFills([{ id: 'c' }], { exOf, behind: ['chest', 'legs', 'back'], pool })).toEqual(['e'])
    expect(planFills([{ id: 'c' }], { exOf, behind: ['chest'], pool })).toEqual([])
  })
  it('finds the pinned gym the phone is at, and none when it is too far', () => {
    const profiles = [{ id: 'g1', place: { lat: 41.0, lng: 29.0 } }, { id: 'g2', place: { lat: 41.0015, lng: 29.0 } }, { id: 'g3' }]
    expect(nearestGym(profiles, { lat: 41.0012, lng: 29.0 }).profile.id).toBe('g2')
    expect(nearestGym(profiles, { lat: 41.05, lng: 29.0 })).toBeNull()
    expect(nearestGym(profiles, null)).toBeNull()
  })
})
