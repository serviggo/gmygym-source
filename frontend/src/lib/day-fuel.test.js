import { describe, it, expect } from 'vitest'
import { dayFuel, fuelState, litTicks } from './day-fuel.js'

const DAY = '2026-11-23'
const target = { kcal: 2000, protein: 150, carbs: 200, fat: 70, waterMl: 2500 }
const base = { workouts: [], bodyweight: [], dayPlan: {}, routines: [], week: {} }

describe('fuelState', () => {
  it('treats energy, carbs and fat as budgets with a small margin', () => {
    expect(fuelState(1000, 2000)).toBe('under')
    expect(fuelState(1900, 2000)).toBe('met')
    expect(fuelState(2100, 2000)).toBe('met')
    expect(fuelState(2101, 2000)).toBe('over')
  })
  it('never calls a minimum over', () => {
    expect(fuelState(149, 150, true)).toBe('under')
    expect(fuelState(150, 150, true)).toBe('met')
    expect(fuelState(400, 150, true)).toBe('met')
  })
  it('stays under without a usable target', () => {
    expect(fuelState(100, 0)).toBe('under')
    expect(fuelState(100, null, true)).toBe('under')
  })
})

describe('litTicks', () => {
  it('lights nothing for nothing logged', () => {
    expect(litTicks(0, 2000, 30)).toBe(0)
    expect(litTicks(50, 0, 30)).toBe(0)
  })
  it('shows a first tick for a small amount', () => expect(litTicks(1, 2000, 30)).toBe(1))
  it('holds the last tick until the target is reached', () => {
    expect(litTicks(1990, 2000, 30)).toBe(29)
    expect(litTicks(2000, 2000, 30)).toBe(30)
    expect(litTicks(3000, 2000, 30)).toBe(30)
  })
})

describe('dayFuel', () => {
  it('has no dials without targets', () => {
    expect(dayFuel(base, DAY, null)).toBeNull()
    expect(dayFuel(base, DAY, { missing: ['weight'] })).toBeNull()
  })
  it('adds up the food log and the water, energy first', () => {
    const S = { ...base,
      foodLog: { a: { id: 'a', d: DAY, name: 'x', kcal: 600, protein: 40, carbs: 50, fat: 20, at: 1 } },
      habitLog: { [DAY]: { water: 750 } } }
    const f = dayFuel(S, DAY, target)
    expect(f.items.map(x => x.id)).toEqual(['kcal', 'protein', 'carbs', 'fat', 'water'])
    expect(f.items[0]).toMatchObject({ done: 600, goal: 2000, state: 'under' })
    expect(f.items[1]).toMatchObject({ done: 40, goal: 150, minimum: true })
    expect(f.items[4].done).toBe(750)
    expect(f.left).toBe(1400)
  })
  it('uses the target kept for that day, and goes negative when over it', () => {
    const S = { ...base,
      foodLog: { a: { id: 'a', d: DAY, name: 'x', kcal: 1900, at: 1 } },
      habitLog: { [DAY]: { kcalTarget: 1500 } } }
    const f = dayFuel(S, DAY, target)
    expect(f.items[0]).toMatchObject({ goal: 1500, state: 'over' })
    expect(f.left).toBe(-400)
  })
})
