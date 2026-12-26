// The water-retention reset (afitapp): a one-day checklist for a puffy day, and the overnight
// weight jump that usually means water, not fat. Only safe, everyday steps: no cutting water, no
// pills, no "detox" teas. The steps' words are on the screen (views/Nutrition.jsx WaterResetPage).
//
//   S.habitLog[YYYY-MM-DD].reset = [step id…]   the steps done that day (a stamped map entry)
import { toKg } from '../../../api/coach/core/nutrition.js'

export const RESET_STEPS = Object.freeze(['salt', 'potassium', 'water', 'move', 'drinks', 'carbs', 'sleep'])

const isMap = v => !!v && typeof v === 'object' && !Array.isArray(v)

/** The steps done on `date`. */
export const resetOn = (S, date) => {
  const r = S?.habitLog?.[date]?.reset
  return Array.isArray(r) ? RESET_STEPS.filter(id => r.includes(id)) : []
}

/** S.habitLog with step `id` on `date` done or not; the day's other fields stay. Stamped. */
export function withResetStep(S, date, id, done, now = Date.now()) {
  const log = isMap(S?.habitLog) ? S.habitLog : {}
  if (!RESET_STEPS.includes(id)) return log
  const set = new Set(resetOn(S, date))
  if (done) set.add(id); else set.delete(id)
  const day = isMap(log[date]) ? log[date] : { water: 0, meals: [] }
  return { ...log, [date]: { ...day, reset: RESET_STEPS.filter(s => set.has(s)), _ts: now } }
}

const dayNo = d => Math.round(Date.parse(d + 'T12:00:00Z') / 86400000)

/**
 * The latest weigh-in against the one before it, when the two are at most 3 days apart and it
 * went up by 0.8 kg or more: { kg (the rise, in kg), days }. That much that fast is water
 * (salt, carbohydrate, a late meal, hormones), not fat. Else null.
 */
export function weightJump(S, today) {
  const unit = S?.unit === 'lb' ? 'lb' : 'kg'
  const bw = (Array.isArray(S?.bodyweight) ? S.bodyweight : []).filter(b => b && /^\d{4}-\d{2}-\d{2}$/.test(b.d) && Number.isFinite(Number(b.w)))
    .slice().sort((a, b) => (a.d < b.d ? -1 : a.d > b.d ? 1 : 0))
  if (bw.length < 2) return null
  const last = bw[bw.length - 1], prev = bw[bw.length - 2]
  const days = dayNo(last.d) - dayNo(prev.d)
  if (days < 1 || days > 3 || (today && dayNo(today) - dayNo(last.d) > 1)) return null
  const kg = Math.round((toKg(Number(last.w), unit) - toKg(Number(prev.w), unit)) * 10) / 10
  return kg >= 0.8 ? { kg, days } : null
}
