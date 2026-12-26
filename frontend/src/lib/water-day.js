// The training a day's water target counts (afitapp, lib/nutrition.js waterGoal): the minutes of
// the workouts logged that day, or, before any is logged, the session planned for it (the coach
// profile's session length, else an hour). Kept apart from nutrition.js so that stays free of the
// workout helpers.
import { minutesOf } from './week-targets.js'
import { effectiveRoutineIds } from './history.js'
import { waterGoal, waterBaseOf } from './nutrition.js'

export function trainingMinutesOn(S, date) {
  const done = (Array.isArray(S?.workouts) ? S.workouts : []).filter(w => w?.d === date)
  if (done.length) return done.reduce((a, w) => { const m = minutesOf(S, w); return a + m.strength + m.cardio }, 0)
  let planned = []
  try { planned = effectiveRoutineIds(S, date) || [] } catch { planned = [] }
  if (!planned.length) return 0
  const min = Number(S?.coach?.profile?.sessionMin)
  return Number.isFinite(min) && min > 0 ? min : 60
}

/** The day's water with its training counted: waterGoal for `date` and the profile's `target`. */
export const waterDay = (S, date, target) => waterGoal(S, date, waterBaseOf(S, target), trainingMinutesOn(S, date))
