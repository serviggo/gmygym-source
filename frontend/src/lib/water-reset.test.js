import { describe, it, expect } from 'vitest'
import { RESET_STEPS, resetOn, withResetStep, weightJump } from './water-reset.js'

describe('the water-retention reset', () => {
  it('ticks steps for the day and keeps the day’s water and drinks', () => {
    let S = { habitLog: { '2026-11-12': { water: 750, meals: ['lunch'], drinks: { tea: 2 }, _ts: 1 } } }
    S = { habitLog: withResetStep(S, '2026-11-12', 'salt', true, 2) }
    S = { habitLog: withResetStep(S, '2026-11-12', 'move', true, 3) }
    S = { habitLog: withResetStep(S, '2026-11-12', 'nope', true, 4) }
    expect(resetOn(S, '2026-11-12')).toEqual(['salt', 'move'])
    expect(S.habitLog['2026-11-12']).toMatchObject({ water: 750, meals: ['lunch'], drinks: { tea: 2 }, _ts: 3 })
    S = { habitLog: withResetStep(S, '2026-11-12', 'salt', false, 5) }
    expect(resetOn(S, '2026-11-12')).toEqual(['move'])
    expect(resetOn(S, '2026-11-13')).toEqual([])
    expect(RESET_STEPS).toContain('water')
  })
  it('sees an overnight jump as water, not a slow change', () => {
    expect(weightJump({ bodyweight: [{ d: '2026-11-11', w: 86 }, { d: '2026-11-12', w: 87.4 }] }, '2026-11-12')).toEqual({ kg: 1.4, days: 1 })
    expect(weightJump({ unit: 'lb', bodyweight: [{ d: '2026-11-10', w: 190 }, { d: '2026-11-12', w: 193 }] }, '2026-11-12')).toEqual({ kg: 1.4, days: 2 })
    expect(weightJump({ bodyweight: [{ d: '2026-11-11', w: 86 }, { d: '2026-11-12', w: 86.5 }] }, '2026-11-12')).toBeNull()
    expect(weightJump({ bodyweight: [{ d: '2026-11-01', w: 86 }, { d: '2026-11-12', w: 88 }] }, '2026-11-12')).toBeNull()
    expect(weightJump({ bodyweight: [{ d: '2026-11-11', w: 87 }, { d: '2026-11-12', w: 86 }] }, '2026-11-12')).toBeNull()
    // An old jump is no news today.
    expect(weightJump({ bodyweight: [{ d: '2026-11-01', w: 86 }, { d: '2026-11-02', w: 88 }] }, '2026-11-12')).toBeNull()
    expect(weightJump({}, '2026-11-12')).toBeNull()
  })
})
