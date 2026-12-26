// "For you" on the exercise sheet (components/ExerciseForYou.jsx): what to start the exercise with
// and what its usual dose burns, worked out for this person by the same calculator the Coach uses
// (api/coach/core/exercise-energy.js): their latest weigh-in, their sex from the nutrition profile,
// their experience from the Coach's intake, their gym's dumbbells, plates and bar, and their own
// best set when they have logged one. Nothing here guesses a body weight: without a weigh-in it
// says so and gives no number.
import { startingLoad, exerciseKcal, describe, strengthLevel } from '../../../api/coach/core/exercise-energy.js'
import { EXIDX } from './exercises.js'
import { best1RM } from './onerm.js'
import { dumbbellsOf, ownsNoDumbbells } from './dumbbells.js'
import { inventoryFor, baseWeightFor } from './plates.js'
import { usesBar } from './bar.js'

const LB = 0.45359237
const unitOf = S => (S?.unit === 'lb' ? 'lb' : 'kg')

/** The latest weigh-in in kg, or null. Weigh-ins are kept in the profile's unit. */
export function bodyKgOf(S) {
  const list = Array.isArray(S?.bodyweight) ? S.bodyweight.filter(b => Number(b?.w) > 0) : []
  if (!list.length) return null
  const w = Number(list[list.length - 1].w)
  return Math.round((unitOf(S) === 'lb' ? w * LB : w) * 10) / 10
}

/** The usual dose from the library's details (rx), as the calculator takes it. */
export function doseFor(rx, kind) {
  const mid = ([lo, hi] = []) => Math.round(((Number(lo) || 0) + (Number(hi) || Number(lo) || 0)) / 2) || null
  if (kind === 'cardio' && !rx?.reps) return { min: 20 }
  if (!rx) return { sets: 3, reps: 10 }
  if (rx.time) return { sets: mid(rx.sets) || 3, sec: Number(rx.hold) || 30, rest: Number(rx.rest) || undefined }
  return { sets: mid(rx.sets) || 3, reps: mid(rx.reps) || 10, rest: Number(rx.rest) || undefined }
}

/** The library row the calculator reads, from a catalogue exercise (and its details' MET). */
export const rowOf = (ex, details) => ({ id: ex.id, n: ex.n, bp: ex.bp, eq: ex.eq, tg: ex.tg, cat: ex.cat, met: details?.met })

// How strong they are against a beginner's standard, from the lifts they logged in their last
// sessions (core strengthLevel): what an exercise they have NOT logged starts from. Worked out once
// per history and weigh-in, since every exercise on a screen asks.
const LEVEL_SESSIONS = 40
const levels = new WeakMap()
export function levelOf(S) {
  const workouts = Array.isArray(S?.workouts) ? S.workouts : []
  const bodyKg = bodyKgOf(S)
  if (!workouts.length || !bodyKg) return null
  const key = `${bodyKg}|${unitOf(S)}|${S?.nutrition?.profile?.sex || ''}`
  const hit = levels.get(workouts)
  if (hit && hit.key === key) return hit.level
  const ids = new Set()
  for (const w of workouts.slice(-LEVEL_SESSIONS)) for (const en of w?.entries || []) if (EXIDX[en?.id]) ids.add(en.id)
  const lifts = [...ids].map(id => ({ row: rowOf(EXIDX[id]), e1rm: best1RM(S, id)?.est })).filter(l => l.e1rm > 0)
  const level = strengthLevel(lifts, { bodyKg, unit: unitOf(S), sex: S?.nutrition?.profile?.sex })
  levels.set(workouts, { key, level })
  return level
}

/**
 * What the calculator needs to know about this person for exercise `ex`: their weight, sex and
 * experience, how strong their logged lifts say they are, their gym's dumbbells, plates and bar,
 * and their own best estimated max on it.
 */
export function loadOptsFor(S, ex) {
  const own = best1RM(S, ex.id)?.est
  return {
    bodyKg: bodyKgOf(S), unit: unitOf(S), sex: S?.nutrition?.profile?.sex, experience: S?.coach?.profile?.experience, level: levelOf(S),
    gym: {
      dumbbells: ownsNoDumbbells(S) ? [] : dumbbellsOf(S),
      plates: inventoryFor(S).map(p => p.w),
      ...(usesBar(ex) ? { bar: baseWeightFor(S, ex) } : {}),
    },
    e1rm: own > 0 ? own : null,
  }
}

/**
 * For exercise `ex` (a catalogue row) with its library `details` (or null):
 * → { kind, start, kcal, dose, bodyKg, fromOwn } where start and kcal are the calculator's answers
 *   (core exercise-energy.js), kcal null without a weigh-in.
 */
export function forYou(S, ex, details) {
  if (!ex || ex.custom) return null
  const row = rowOf(ex, details)
  const d = describe(row)
  if (!d) return null
  const dose = doseFor(details?.rx, d.kind)
  const opts = { ...loadOptsFor(S, ex), reps: dose.reps }
  const start = startingLoad(row, opts)
  const kcal = opts.bodyKg ? exerciseKcal(row, { ...opts, ...dose, weight: start?.weight || undefined, watts: start?.watts }) : null
  return { kind: d.kind, load: d.load, start, kcal, dose, bodyKg: opts.bodyKg, fromOwn: opts.e1rm > 0 && start?.weight > 0 }
}
