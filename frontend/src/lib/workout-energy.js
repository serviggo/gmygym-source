// What a workout burned, kept on the workout itself: `w.energy = { kcal, minutes, kg, ex }` (the
// total, the minutes it took, the body weight it was worked out for, and the kcal of each entry in
// order). Written when a workout is finished, edited or logged afterwards, from the sets that were
// done (api/coach/core/exercise-energy.js workoutKcal: the same calculator the exercise sheet and
// the Coach use), so the day it was trained on keeps its own number, whatever the person weighs
// later, and the Coach can read food eaten and energy burned day by day (api/agent/tools.js
// get_day_log). A workout from before this existed has none: readers work it out on the spot
// (energyOf) with the weigh-in nearest its day. Nothing is recorded without a body weight.
import { workoutKcal } from '../../../api/coach/core/exercise-energy.js'
import { EXIDX } from './exercises.js'
import { speedUnitOf } from './speed.js'

const LB = 0.45359237
const list = v => (Array.isArray(v) ? v : [])
const unitOf = S => (S?.unit === 'lb' ? 'lb' : 'kg')
const kg = (S, w) => Math.round((unitOf(S) === 'lb' ? w * LB : w) * 10) / 10

/**
 * The body weight a workout of `day` is worked out for, in kg: the weigh-in of the session itself
 * (`bw`, in the profile's unit), else the last one on or before that day, else the first after it.
 */
export function bodyKgOn(S, day, bw = null) {
  if (Number(bw) > 0) return kg(S, Number(bw))
  const all = list(S?.bodyweight).filter(b => Number(b?.w) > 0 && typeof b.d === 'string').sort((a, b) => (a.d < b.d ? -1 : a.d > b.d ? 1 : 0))
  if (!all.length) return null
  const before = all.filter(b => b.d <= day)
  return kg(S, Number((before.length ? before[before.length - 1] : all[0]).w))
}

/** What workout `w` burned, worked out now: { kcal, minutes, kg, ex } or null without a body weight. */
export function energyOf(S, w) {
  if (!w) return null
  const custom = id => { const c = list(S?.customEx).find(x => x?.id === id); return c ? { id, n: c.n, bp: c.bp, eq: c.eq, cat: 'strength' } : null }
  return workoutKcal(w, {
    rowOf: id => { const e = EXIDX[id]; return e ? { id: e.id, n: e.n, bp: e.bp, eq: e.eq, tg: e.tg, cat: e.cat } : custom(id) },
    bodyKg: bodyKgOn(S, w.d, w.bw), unit: unitOf(S), speedUnit: speedUnitOf(S), sex: S?.nutrition?.profile?.sex,
  })
}

/** Writes (or clears) `w.energy` from the workout as it is now. Mutates and returns `w`. */
export function withEnergy(S, w) {
  const e = energyOf(S, w)
  if (e) w.energy = e; else delete w.energy
  return w
}

/** The kcal a workout burned: as recorded, else worked out now; null without a body weight. */
export const burnedKcal = (S, w) => (Number(w?.energy?.kcal) >= 0 && w.energy ? Math.round(w.energy.kcal) : energyOf(S, w)?.kcal ?? null)
