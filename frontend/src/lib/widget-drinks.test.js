import { describe, it, expect } from 'vitest'
import { favouriteDrinks, drinksOfWidget, importPendingDrinks } from './widget-drinks.js'
import { drinksOn, dayLog } from './nutrition.js'

const TODAY = '2026-11-18'
const NOW = new Date(TODAY + 'T15:00:00').getTime()
const base = (over = {}) => ({ unit: 'kg', workouts: [], routines: [], habitLog: {}, ...over })

describe('the water and caffeine widget', () => {
  it('offers the drinks this person has most, the common ones filling in', () => {
    expect(favouriteDrinks(base(), TODAY)).toEqual(['coffee', 'tea'])
    const S = base({ habitLog: {
      '2026-11-18': { water: 0, meals: [], drinks: { turkish: 2 } },
      '2026-11-15': { water: 0, meals: [], drinks: { turkish: 1, latte: 2 } },
      '2026-10-01': { water: 0, meals: [], drinks: { energy: 9 } },   // older than the two weeks
    } })
    expect(favouriteDrinks(S, TODAY)).toEqual(['turkish', 'latte'])
    expect(favouriteDrinks(base({ habitLog: { [TODAY]: { drinks: { green: 1 } } } }), TODAY)).toEqual(['green', 'coffee'])
  })

  it('hands the widget the day as the Nutrition card counts it', () => {
    const S = base({ habitLog: { [TODAY]: { water: 500, meals: [], drinks: { coffee: 2 } } } })
    const d = drinksOfWidget(S, TODAY)
    expect(d.date).toBe(TODAY)
    expect(d.drunkMl).toBe(500 + 2 * 240)
    expect(d.caffeineMg).toBe(190)
    expect(d.limitMg).toBe(400)
    expect(d.glassMl).toBe(250)
    expect(d.goalMl).toBeGreaterThanOrEqual(d.baseMl)
    expect(d.quick.map(q => q.kind)).toEqual(['coffee', 'tea'])
    expect(d.quick[0]).toMatchObject({ ml: 240, mg: 95 })
    expect(d.labels.behind).toContain('{0}')
    expect(d.labels.unit).toBe('l')
    expect(drinksOfWidget(base({ volUnit: 'oz' }), TODAY)).toMatchObject({ oz: true, glassMl: 237 })
  })

  it('brings each tap in once, on the day it was tapped', () => {
    const s = base()
    const items = [
      { id: 'a', kind: 'water', ml: 250, at: NOW - 3000, d: TODAY },
      { id: 'b', kind: 'coffee', at: NOW - 2000, d: TODAY },
      { id: 'c', kind: 'water', ml: 250, at: NOW - 86400000, d: '2026-11-17' },
    ]
    const out = importPendingDrinks(s, items, { now: NOW })
    expect(out.logged).toBe(3)
    expect(out.ids).toEqual(['a', 'b', 'c'])
    expect(dayLog(s, TODAY).water).toBe(250)
    expect(drinksOn(s, TODAY)).toEqual({ coffee: 1 })
    expect(dayLog(s, '2026-11-17').water).toBe(250)
    // The same taps again (the phone did not get to clear them): nothing more.
    const again = importPendingDrinks(s, items, { now: NOW, seen: out.ids })
    expect(again.logged).toBe(0)
    expect(dayLog(s, TODAY).water).toBe(250)
  })

  it('leaves out what is not a tap, and still lets the phone forget it', () => {
    const s = base()
    const out = importPendingDrinks(s, [
      { id: 'x', kind: 'whisky', at: NOW },
      { id: 'y', kind: 'water', ml: 5000, at: NOW },
      { id: 'z', kind: 'tea', at: NOW + 3 * 86400000 },
      null,
      { kind: 'tea', at: NOW },
      { id: 't', kind: 'tea', at: NOW, d: '2026-11-19' },   // a day ahead: today here
    ], { now: NOW })
    expect(out.logged).toBe(1)
    expect(out.ids).toEqual(['x', 'y', 'z', 't'])
    expect(drinksOn(s, TODAY)).toEqual({ tea: 1 })
  })
})
