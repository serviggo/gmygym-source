import { describe, it, expect } from 'vitest'
import { checkinDue, checkinsOn, withCheckinsOffToday } from './checkins.js'
import { eatMeal, withWakeWater } from './nutrition.js'

const D = '2026-11-25'
const plan = { recipes: [{ id: 'b', name: 'Oats', kcal: 400, protein: 20 }, { id: 'l', name: 'Pilaf', kcal: 600, protein: 40 }, { id: 's', name: 'Almonds', kcal: 70, protein: 3 }, { id: 'd', name: 'Fish', kcal: 650, protein: 45 }],
  days: [{ day: 3, meals: [{ slot: 'breakfast', recipe: 'b', servings: 1 }, { slot: 'lunch', recipe: 'l', servings: 1 }, { slot: 'snack2', recipe: 's', servings: 1 }, { slot: 'dinner', recipe: 'd', servings: 1 }] }] }
const S = (log = {}, extra = {}) => ({ nutrition: { plan, profile: { wake: '07:00' }, ...extra }, habitLog: { [D]: log }, foodLog: {} })

describe('what the app asks when it is opened', () => {
  it('asks about the morning glass between waking and breakfast, until it is marked', () => {
    expect(checkinDue(S(), D, '06:30')).toBe(null)
    expect(checkinDue(S(), D, '07:20')).toEqual({ kind: 'water', at: '07:00' })
    const drank = { ...S(), habitLog: withWakeWater(S(), D, true) }
    expect(checkinDue(drank, D, '07:20')).toBe(null)
    expect(checkinDue(S(), D, '07:20', new Set(['water']))).toBe(null)
  })
  it('after a meal time, asks about the closest meal or snack not yet marked', () => {
    expect(checkinDue(S(), D, '09:00').meal.slot).toBe('breakfast')
    expect(checkinDue(S(), D, '17:00').meal.slot).toBe('snack2')
    expect(checkinDue(S({ meals: ['breakfast', 'lunch'], skipped: ['snack2'] }), D, '17:00')).toBe(null)
    expect(checkinDue(S(), D, '17:00', new Set(['snack2']))).toBe(null)
  })
  it('stays quiet for the day, for good, and without a week of meals', () => {
    const today = { ...S(), habitLog: withCheckinsOffToday(S(), D) }
    expect(checkinsOn(today, D)).toBe(false)
    expect(checkinDue(today, D, '09:00')).toBe(null)
    expect(checkinDue(S({}, { checkins: { on: false } }), D, '09:00')).toBe(null)
    expect(checkinDue({ habitLog: {} }, D, '09:00')).toBe(null)
  })
  it('eating from a check-in records the replanned portion and the added protein', () => {
    const s = S({ skipped: ['breakfast'] })
    const due = checkinDue(s, D, '13:30')
    expect(due.meal.slot).toBe('lunch')
    eatMeal(s, D, due.meal, true)
    expect(s.habitLog[D].meals).toContain('lunch')
    expect(s.habitLog[D].portions.lunch).toBe(due.meal.servings)
  })
})
