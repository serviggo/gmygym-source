import { describe, it, expect } from 'vitest'
import { trainingMinutesOn, waterDay } from './water-day.js'

describe('the training a day’s water counts', () => {
  it('a logged workout counts its minutes; none logged, nothing planned, none', () => {
    const start = Date.parse('2026-11-12T08:00:00')
    const S = { workouts: [{ id: 'w', d: '2026-11-12', start, end: start + 75 * 60000, entries: [] }], dayPlan: {}, week: {}, routines: [] }
    expect(trainingMinutesOn(S, '2026-11-12')).toBe(75)
    expect(trainingMinutesOn(S, '2026-11-13')).toBe(0)
    expect(waterDay(S, '2026-11-12', { waterMl: 2200 })).toMatchObject({ base: 2200, training: 650, goal: 2850 })
  })
})
