// The week's targets (afitapp): a plan says what the week should hold, not which machine to use.
// How many calories to burn, how many hard sets each muscle group gets, how many minutes of
// cardio. Every session counts toward them wherever it was trained; the session itself is fitted
// to the place it is trained in (lib/session-adapt.js). Pure.
//
// Calories burned are an estimate from time and kind: strength work at MET 5, cardio at MET 7,
// times body weight (kcal = MET × 3.5 × kg / 200 a minute). Good for a weekly picture, not a
// measurement: a watch's heart rate would be better, and the screens say "about".
import { EXIDX } from './exercises.js'
import { toKg } from '../../../api/coach/core/nutrition.js'

export const GROUPS = ['chest', 'back', 'legs', 'shoulders', 'arms', 'core']
const GROUP_OF_BP = { chest: 'chest', back: 'back', 'upper legs': 'legs', 'lower legs': 'legs', shoulders: 'shoulders', 'upper arms': 'arms', 'lower arms': 'arms', waist: 'core', neck: 'shoulders' }
const BASE_SETS = { new: 8, returning: 10, regular: 12 }
const GOAL_SETS = { muscle: 1.3, strength: 1, shape: 1, general: 0.8, fatloss: 0.9, cardio: 0.6, endurance: 0.8 }
const CARDIO_MIN = { cardio: 150, endurance: 150, fatloss: 120, general: 90, shape: 60, muscle: 45, strength: 45 }
export const MET_STRENGTH = 5, MET_CARDIO = 7

const isMap = v => !!v && typeof v === 'object' && !Array.isArray(v)
const list = v => (Array.isArray(v) ? v : [])
const isWarm = s => s?.phase === 'warmup' || s?.warmup === true
const exOf = (S, id) => EXIDX[id] || list(S?.customEx).find(c => c?.id === id) || null

/** The muscle group an exercise counts toward, 'cardio', or null. */
export function groupOf(ex) {
  if (!ex) return null
  if (ex.bp === 'cardio') return 'cardio'
  return GROUP_OF_BP[ex.bp] || null
}

/** kcal a minute at `met` for `kg`. */
export const kcalPerMin = (met, kg) => (met * 3.5 * kg) / 200

/** The latest weigh-in in kg, or 75 when there is none (only for the estimate). */
const kgOf = S => { const b = list(S?.bodyweight).filter(x => Number.isFinite(Number(x?.w))); return b.length ? toKg(Number(b[b.length - 1].w), S.unit === 'lb' ? 'lb' : 'kg') : 75 }

/** One workout's minutes of cardio (from its cardio sets' minutes) and of everything else. */
export function minutesOf(S, w) {
  const total = w?.end > w?.start ? (w.end - w.start) / 60000 : 0
  let cardio = 0
  for (const en of list(w?.entries)) if (groupOf(exOf(S, en?.id)) === 'cardio') for (const s of list(en.sets)) if (s?.done) cardio += Number(s.min) || 0
  cardio = Math.min(cardio, total || cardio)
  return { cardio: Math.round(cardio), strength: Math.max(0, Math.round(total - cardio)) }
}

/**
 * About how many kcal a workout burned: what was recorded with it when it was finished
 * (lib/workout-energy.js, from its sets), else an estimate from its minutes.
 */
export function burnedOf(S, w, kg = kgOf(S)) {
  if (Number(w?.energy?.kcal) >= 0 && w.energy) return Math.round(w.energy.kcal)
  const m = minutesOf(S, w)
  return Math.round(m.strength * kcalPerMin(MET_STRENGTH, kg) + m.cardio * kcalPerMin(MET_CARDIO, kg))
}

/** Work sets done per group in a workout: { chest: 6, legs: 9, … }. */
export function setsOf(S, w) {
  const out = {}
  for (const en of list(w?.entries)) {
    const g = groupOf(exOf(S, en?.id))
    if (!g || g === 'cardio') continue
    const n = list(en.sets).filter(s => s?.done && !isWarm(s)).length
    if (n) out[g] = (out[g] || 0) + n
  }
  return out
}

/** The first day (YYYY-MM-DD) of the week `today` is in, the week starting on `weekStart` (0 = Sunday, 1 = Monday). */
export function weekStartDate(today, weekStart = 1) {
  const d = new Date(today + 'T12:00:00')
  d.setDate(d.getDate() - ((d.getDay() - weekStart + 7) % 7))
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0')
}

/** What the week should hold, from the Coach profile (goal, experience, days, session length). */
export function weekGoals(S) {
  const c = isMap(S?.coach?.profile) ? S.coach.profile : {}
  const goal = GOAL_SETS[c.goal] ? c.goal : 'general'
  const base = BASE_SETS[c.experience] || BASE_SETS.returning
  const sets = Object.fromEntries(GROUPS.map(g => [g, Math.max(3, Math.round(base * GOAL_SETS[goal] * (g === 'arms' || g === 'core' ? 0.7 : 1)))]))
  const cardio = CARDIO_MIN[goal]
  const days = Math.max(1, Math.min(7, Number(c.daysPerWeek) || 3)), length = Math.max(15, Number(c.sessionMin) || 45)
  const kg = kgOf(S)
  const lose = S?.nutrition?.profile?.goal === 'lose' || goal === 'fatloss'
  const burn = Math.round((days * length * kcalPerMin(MET_STRENGTH, kg) + cardio * kcalPerMin(MET_CARDIO, kg)) * (lose ? 1.15 : 1) / 50) * 50
  return { sets, cardio, burn }
}

/**
 * The week so far against its goals: { from, burn: { target, done }, cardio: { target, done },
 * sets: [{ group, target, done }], sessions }.
 */
export function weekProgress(S, today, weekStart = 1) {
  const from = weekStartDate(today, weekStart)
  const goals = weekGoals(S)
  const done = Object.fromEntries(GROUPS.map(g => [g, 0]))
  let burn = 0, cardio = 0, sessions = 0
  for (const w of list(S?.workouts)) {
    if (typeof w?.d !== 'string' || w.d < from || w.d > today) continue
    sessions++
    burn += burnedOf(S, w)
    cardio += minutesOf(S, w).cardio
    for (const [g, n] of Object.entries(setsOf(S, w))) done[g] += n
  }
  return {
    from, sessions,
    burn: { target: goals.burn, done: burn },
    cardio: { target: goals.cardio, done: cardio },
    sets: GROUPS.map(g => ({ group: g, target: goals.sets[g], done: done[g] })),
  }
}

/** The groups furthest behind this week, most behind first (done / target below `under`). */
export function behindGroups(progress, under = 0.5) {
  return progress.sets.filter(s => s.done / s.target < under).sort((a, b) => a.done / a.target - b.done / b.target).map(s => s.group)
}
