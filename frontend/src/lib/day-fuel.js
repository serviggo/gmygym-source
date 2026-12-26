// Today's food and water against their targets, for the dials on Home (components/FuelDials.jsx).
// Energy, carbs and fat are budgets: landing near the target is the aim and well past it is "over".
// Protein and water are minimums: reaching them is the aim and more is still fine.
import { dayIntake } from './nutrition.js'
import { waterDay } from './water-day.js'

/** How close a budget may land to its target and still count as on target. */
export const BUDGET_MARGIN = 0.05

const positive = v => { const n = Number(v); return Number.isFinite(n) && n > 0 ? n : 0 }

/** 'under' | 'met' | 'over' for `done` against `goal`. A minimum is never over. */
export function fuelState(done, goal, minimum = false) {
  const d = positive(done), g = positive(goal)
  if (!g) return 'under'
  if (minimum) return d >= g ? 'met' : 'under'
  if (d > g * (1 + BUDGET_MARGIN)) return 'over'
  return d >= g * (1 - BUDGET_MARGIN) ? 'met' : 'under'
}

/**
 * How many of a dial's `n` ticks are lit. Anything logged lights one, and the last one waits until
 * the target is really reached, so a dial never looks finished at 98%.
 */
export function litTicks(done, goal, n) {
  const d = positive(done), g = positive(goal)
  if (!d || !g || !(n > 0)) return 0
  if (d >= g) return n
  return Math.min(n - 1, Math.max(1, Math.round(d / g * n)))
}

/**
 * The day's dials, or null while the profile has no targets.
 * → { left, items: [{ id, done, goal, minimum, state }] }, energy first, water in ml.
 */
export function dayFuel(S, date, target) {
  if (!target || target.missing) return null
  const eaten = dayIntake(S, date, target.kcal)
  const water = waterDay(S, date, target)
  const item = (id, done, goal, minimum = false) => ({ id, done: positive(done), goal: positive(goal), minimum, state: fuelState(done, goal, minimum) })
  return {
    left: Math.round(positive(eaten.target) - positive(eaten.kcal)),
    items: [
      item('kcal', eaten.kcal, eaten.target),
      item('protein', eaten.protein, target.protein, true),
      item('carbs', eaten.carbs, target.carbs),
      item('fat', eaten.fat, target.fat),
      item('water', water.drunk, water.goal, true),
    ],
  }
}
