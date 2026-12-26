// @vitest-environment happy-dom
// A finished workout keeps what it burned with its day (lib/workout-energy.js), so the Coach can
// read food eaten and energy burned date by date; the week's "calories burned" reads it back.
import React, { act } from 'react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { DEF, useStore } from './store/useStore.js'
import { useUI } from './store/useUI.js'
import { finishWorkoutNow } from './sheets.jsx'
import { burnedOf } from './lib/week-targets.js'

const clone = v => JSON.parse(JSON.stringify(v))
const S = () => useStore.getState().S
const set = (w, r) => ({ w, r, done: true })
function install(over = {}) {
  const st = clone(DEF)
  st.bodyweight = [{ d: '2026-09-01', w: 80 }]
  st.active = {
    id: 'fin', d: '2026-09-28', start: Date.now() - 30 * 60000, routineIds: [], name: 'Chest + Arms', bw: null, cur: 0,
    entries: [
      { id: '0025', target: { sets: 3, reps: 8, weight: 60, restSec: 120 }, sets: [set(60, 8), set(60, 8), set(60, 8)] },
      { id: '0294', target: { sets: 2, reps: 12, weight: 10, restSec: 60 }, sets: [set(10, 12), { w: 10, r: 12, done: false }] },
    ],
  }
  useStore.setState({ S: { ...st, ...over }, user: null })
}

beforeEach(() => {
  globalThis.IS_REACT_ACT_ENVIRONMENT = true
  localStorage.clear()
  useUI.setState({ sheets: [], timer: null, work: null })
})
afterEach(() => { document.body.innerHTML = '' })

describe('finishing a workout records what it burned', () => {
  it('per exercise and in total, for the body weight of the day', () => {
    install()
    act(() => finishWorkoutNow())
    const w = S().workouts.at(-1)
    expect(w.d).toBe('2026-09-28')
    expect(w.energy.kg).toBe(80)
    expect(w.energy.ex).toHaveLength(2)
    expect(w.energy.ex[0]).toBeGreaterThan(w.energy.ex[1])
    expect(w.energy.kcal).toBeGreaterThan(w.energy.ex[0] + w.energy.ex[1] - 1)
    expect(w.energy.minutes).toBeGreaterThanOrEqual(29)
    // The week's targets read the recorded number, whatever is weighed later.
    expect(burnedOf({ ...S(), bodyweight: [{ d: '2026-10-01', w: 120 }] }, w)).toBe(w.energy.kcal)
  })

  it('records nothing without a body weight', () => {
    install({ bodyweight: [] })
    act(() => finishWorkoutNow())
    expect(S().workouts.at(-1).energy).toBeUndefined()
  })
})
