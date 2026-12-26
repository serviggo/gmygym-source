import { describe, it, expect, beforeEach } from 'vitest'
import { packOf, detailsNow, loadDetails, rangeText, doseOf, _resetDetails } from './exercise-details.js'

describe('loadDetails', () => {
  beforeEach(() => _resetDetails())
  const pack = n => ({ [`../exercise-details/${n}.js`]: async () => ({ default: { '0240': { level: 'intermediate' } } }) })

  it('fetches the pack the id is in, once, and answers from it afterwards', async () => {
    let calls = 0
    const from = { '../exercise-details/0.js': async () => { calls++; return { default: { '0240': { level: 'intermediate' } } } } }
    expect(packOf('0240')).toBe(0)
    expect(detailsNow('0240')).toBeUndefined()
    const [a, b] = await Promise.all([loadDetails('0240', from), loadDetails('0240', from)])
    expect(a).toEqual({ level: 'intermediate' })
    expect(b).toBe(a)
    expect(calls).toBe(1)
    expect(detailsNow('0240')).toEqual({ level: 'intermediate' })
  })
  it('is null for an exercise its pack does not have, a custom id or a missing pack', async () => {
    expect(await loadDetails('0016', pack(0))).toBeNull()
    expect(detailsNow('0016')).toBeNull()
    expect(detailsNow('custom-abc')).toBeNull()
    expect(await loadDetails('0001', {})).toBeNull()
  })
  it('asks again after a pack failed to load', async () => {
    let fail = true
    const from = { '../exercise-details/0.js': async () => { if (fail) throw new Error('offline'); return { default: { '0240': { level: 'beginner' } } } } }
    expect(await loadDetails('0240', from)).toBeNull()
    expect(detailsNow('0240')).toBeUndefined()
    fail = false
    expect(await loadDetails('0240', from)).toEqual({ level: 'beginner' })
  })
})

describe('rangeText and doseOf', () => {
  it('writes a range the way people do', () => {
    expect(rangeText([2, 4])).toBe('2–4')
    expect(rangeText([3, 3])).toBe('3')
    expect(rangeText([0, 12])).toBe('12')
    expect(rangeText([0, 0])).toBeNull()
    expect(rangeText()).toBeNull()
  })
  it('turns the usual sets and reps (or holds) into the parts of a sentence', () => {
    expect(doseOf({ time: false, sets: [2, 4], reps: [10, 15], hold: 0, rest: 60 })).toEqual({ sets: '2–4', reps: '10–15', rest: '60' })
    expect(doseOf({ time: true, sets: [3, 5], reps: [0, 0], hold: 30, rest: 120 })).toEqual({ sets: '3–5', hold: '30', rest: '120' })
    expect(doseOf({ time: false, sets: [3, 3], reps: [8, 8], rest: 0 })).toEqual({ sets: '3', reps: '8', rest: null })
    expect(doseOf({ time: true, sets: [3, 5], hold: 0 })).toBeNull()
    expect(doseOf({ sets: [0, 0], reps: [8, 12] })).toBeNull()
    expect(doseOf(null)).toBeNull()
  })
})
