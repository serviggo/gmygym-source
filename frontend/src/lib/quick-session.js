// "Train today" (components/QuickSession.jsx): a session built on the spot from the body regions
// someone picks and how hard they want the day to be, for when there is no plan, or no gym set up
// yet. The rules are the Coach's (api/coach/core/quick-session.js: which exercises, how many sets
// and reps, what rest, what weight); this reads the person's own numbers into them: their weigh-in,
// sex and experience, their gym's equipment, dumbbells, plates and bar when they have set one up
// (everything counts as available until then), their best sets, and the exercises they rated down.
//
// Where it is for (`place`): one of their gyms, and then only what that gym has the equipment
// for, with its own dumbbells, plates and bars; all equipment; or body weight only. Left out, it
// follows the app: the active gym while its filter is on, else everything.
import { REGIONS, EFFORT_LEVELS, EFFORTS, pickExercises, prescribe, totalsOf, regionOf, effortOf } from '../../../api/coach/core/quick-session.js'
import { EXDB, offered } from './exercises.js'
import { exAvailable } from './equipment.js'
import { gymsOf, gymView } from './gym-inventory.js'
import { ratedDown } from './exercise-feedback.js'
import { loadOptsFor, rowOf } from './exercise-for-you.js'
import { pickedExerciseConfig } from './history.js'
import { dbLoadFor } from './dumbbells.js'

import { gymsByDistance } from './shared-gyms.js'
export { REGIONS, EFFORT_LEVELS, EFFORTS, regionOf }

export { REGION_MUSCLES, regionOfMuscle } from './body-regions.js'

export const PLACE_ALL = 'all', PLACE_BODY = 'body'
export const placeOfGym = id => 'gym:' + id
/** The gym a place names (its profile), or null for all equipment, body weight only, or a gym that is gone. */
export const gymOfPlace = (S, place) => (typeof place === 'string' && place.startsWith('gym:') ? gymsOf(S).find(g => String(g.id) === place.slice(4)) || null : null)
/** Where a session is planned for when nobody said: the active gym while its filter is on, else everything. */
export function defaultPlace(S) {
  const g = S?.equipFilterOn ? gymsOf(S).find(p => p.id === S.activeEquipId) : null
  return g ? placeOfGym(g.id) : PLACE_ALL
}
/** The nearest pinned gym within `maxKm` of `near`, as a place; null when none is that close. */
export function nearestPlace(S, near, maxKm = 50) {
  const top = near ? gymsByDistance(gymsOf(S), near)[0] : null
  return top && top.km != null && top.km <= maxKm ? placeOfGym(top.profile.id) : null
}
/**
 * The state as the place has it, for reading: a gym's equipment as the filter and its inventory
 * (dumbbells, plates, bars) in place of the active gym's; no filter for everything else.
 */
export function placeState(S, place) {
  if (place == null) return S
  const g = gymOfPlace(S, place)
  if (g) return { ...gymView(S, g.id), equipFilterOn: true, activeEquipId: g.id }
  return { ...S, equipFilterOn: false }
}
const bodyOnly = ex => ex.eq === 'body weight'

/**
 * One exercise of the session at `effort`: the config the workout is built from (sets, reps or a
 * hold, weight, rest, in the app's own fields) and the prescription behind it.
 * → { id, region, ex, cfg, rx }
 */
export function quickItem(S, ex, effort, region = regionOf(ex)) {
  const base = pickedExerciseConfig(ex.id)
  const timed = base.mode === 'time'
  const rx = prescribe(rowOf(ex), effort, { ...loadOptsFor(S, ex), hold: timed })
  if (!rx || !('mode' in base)) return { id: ex.id, region, ex, cfg: base, rx: rx || null }
  // A dumbbell weight is one bell; an exercise set to "total of both" takes the pair.
  const weight = rx.weight ? (rx.each && dbLoadFor(S, { id: ex.id }) === 'total' ? rx.weight * 2 : rx.weight) : 0
  const cfg = {
    ...base, sets: rx.sets, weight, restSec: rx.rest,
    // Per-side reps are both sides' total (lib/history.js pickedExerciseConfig).
    ...(timed ? { sec: rx.sec } : { reps: base.side ? rx.reps * 2 : rx.reps }),
  }
  return { id: ex.id, region, ex, cfg, rx }
}

/**
 * The session for `regions` at `effort`, for `place` (see the top of the file).
 * → { items: [quickItem…], totals: { minutes, kcal, sets } }
 */
let ROWS = null
export function quickPlan(S, { regions, effort, place }) {
  const level = effortOf(effort)
  const V = placeState(S, place)
  const can = place === PLACE_BODY ? bodyOnly : ex => exAvailable(V, ex)
  // only what the app offers (exercises.js offered: in gmygym the ones with a 3D movement)
  const picks = pickExercises((ROWS ??= EXDB.filter(offered)), regions, level, { can, avoid: ratedDown(S) })
  const items = picks.map(p => quickItem(V, p.row, level, p.region))
  return { items, totals: quickTotals(items) }
}

/** The routine a planned session is saved as (S.routines): its exercises with their sets, reps, weights and rests. */
export const quickRoutine = (items, { id, name, emoji }) => ({ id, name, emoji, ex: (items || []).map(i => ({ id: i.id, ...i.cfg })) })

/** What the items add up to (after a swap or a removal). */
export const quickTotals = items => totalsOf((items || []).map(i => i.rx))
