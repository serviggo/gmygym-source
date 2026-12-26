// afitapp's health coach, the app's side: nutrition targets, the day's water and meals, the
// dietitian's week of meals, the country to cook for, and the phone's water and meal reminders.
// The numbers and the reminder times come from the Coach core (api/coach/core/nutrition.js,
// habits.js), so the server, the phone and these screens agree. Pure, like every lib/ helper.
//
// What is kept, all in the synced state (so in the server's database, and on every device):
//   S.country                         ISO code ('TR'), the country the dietitian cooks for
//   S.nutrition.profile               sex, birth year, height, activity, goal, diet, allergies…
//   S.nutrition.plan / prevPlan       the dietitian's week (and the one before it), with `at`
//   S.nutrition.reminders             { tz, water: { on, every }, meals: { on, times } }
//   S.habitLog[YYYY-MM-DD]            { water: ml, meals: [slot…], skipped: [slot…], drinks, kcalTarget, _ts }
//                                     one entry per day; a skipped meal does not count and is not reminded
import { dailyTargets, ageOn, toKg, withWaterTarget, manualWaterMl, waterTargetOf, WATER_MANUAL_MIN, WATER_MANUAL_MAX, cleanNutrition, nutritionReady, ACTIVITY, DIET_GOALS, DIETS, MEAL_SLOTS, defaultWeekend, weekendOf, cleanFood } from '../../../api/coach/core/nutrition.js'
import { DRINKS as DRINK_TABLE, cleanDrinks as cleanDrinkMap, caffeineOf as caffeineSum, drinksMlOf, trainingWaterFor } from '../../../api/coach/core/nutrition.js'
import { habitSchedule, slotsFor, plannedMeal, DEFAULT_MEAL_TIMES, mealSettled } from '../../../api/coach/core/habits.js'
import { dayMenu, portionNow, mealReminderText } from '../../../api/coach/core/day-menu.js'
export { dayMenu }
import { SNACKS } from '../../../api/coach/core/day-menu.js'
export const SNACKS_BY_ID = Object.fromEntries(SNACKS.map(x => [x.id, x]))

export { manualWaterMl, waterTargetOf, WATER_MANUAL_MIN, WATER_MANUAL_MAX, cleanFood, defaultWeekend, weekendOf, ACTIVITY, DIET_GOALS, DIETS, MEAL_SLOTS, cleanNutrition, nutritionReady, slotsFor, plannedMeal, DEFAULT_MEAL_TIMES, habitSchedule, mealSettled }

/** One glass, the + button's step. */
export const GLASS_ML = 250

const isMap = v => !!v && typeof v === 'object' && !Array.isArray(v)
const iso = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0')

/** The nutrition profile, bounded (core cleanNutrition). */
export const profileOf = S => cleanNutrition(S?.nutrition?.profile)

/** The weekdays (0 = Sunday) the training plan trains on. */
export function trainingDaysOf(S) {
  const week = isMap(S?.week) ? S.week : {}
  return Object.keys(week).map(Number).filter(d => d >= 0 && d <= 6 && (Array.isArray(week[d]) ? week[d].length : week[d])).sort()
}

/** The latest weigh-in in kilograms, or null. */
export function latestKg(S) {
  const bw = Array.isArray(S?.bodyweight) ? S.bodyweight.filter(b => b && Number.isFinite(Number(b.w))) : []
  return bw.length ? toKg(Number(bw[bw.length - 1].w), S.unit === 'lb' ? 'lb' : 'kg') : null
}

/**
 * Today's targets for this person, or null with what is missing:
 * → { kcal, protein, fat, carbs, waterMl, rest, tdee } | { missing: ['weight' | 'height' | 'age' | 'sex'] }
 */
export function targetsFor(S, today = iso(new Date())) {
  const p = profileOf(S)
  const kg = latestKg(S), age = ageOn(p.birthYear, today)
  const missing = [kg == null && 'weight', !p.heightCm && 'height', age == null && 'age', !p.sex && 'sex'].filter(Boolean)
  if (missing.length) return { missing }
  return withWaterTarget(S, dailyTargets({ sex: p.sex, kg, cm: p.heightCm, age, activity: p.activity, goal: p.goal, trainingDays: trainingDaysOf(S).length })) || { missing: ['weight'] }
}

/* ---------------- the day's log ---------------- */

/** What was logged on `date`: { water (ml), meals: [slot…] eaten, skipped: [slot…] }. */
export function dayLog(S, date) {
  const e = isMap(S?.habitLog) ? S.habitLog[date] : null
  const slots = v => (Array.isArray(v) ? v.filter(m => MEAL_SLOTS.includes(m)) : [])
  const meals = slots(e?.meals)
  return { water: Math.max(0, Number(e?.water) || 0), meals, skipped: slots(e?.skipped).filter(m => !meals.includes(m)) }
}
const withDay = (S, date, patch, now) => {
  // The day's other fields (drinks, the day's target) stay: only `patch` changes.
  const was = isMap(S?.habitLog?.[date]) ? S.habitLog[date] : {}
  const d = dayLog(S, date)
  return { ...(isMap(S?.habitLog) ? S.habitLog : {}), [date]: { ...was, water: d.water, meals: d.meals, skipped: d.skipped, ...patch, _ts: now } }
}
/** S.habitLog with `delta` ml more (or less) water on `date`, never below 0 or above 10 l; stamped. */
export const withWater = (S, date, delta, now = Date.now()) =>
  withDay(S, date, { water: Math.max(0, Math.min(10000, dayLog(S, date).water + Math.round(Number(delta) || 0))) }, now)
/**
 * S.habitLog with meal `slot` on `date` eaten or not; eating it takes back a skip. Stamped. It is
 * eaten at the portion the day's menu shows now (core day-menu.js: bigger or smaller after a
 * skip), unless `servings` says otherwise, and that portion stays with the day.
 */
export function withMeal(S, date, slot, eaten, now = Date.now(), servings = null) {
  const d = dayLog(S, date)
  const meals = new Set(d.meals)
  const portions = { ...(isMap(S?.habitLog?.[date]?.portions) ? S.habitLog[date].portions : {}) }
  if (eaten) { meals.add(slot); const n = Number(servings) > 0 ? Number(servings) : portionNow(S, date, slot); if (n) portions[slot] = n } else { meals.delete(slot); delete portions[slot] }
  return withDay(S, date, { meals: MEAL_SLOTS.filter(m => meals.has(m)), skipped: d.skipped.filter(m => !eaten || m !== slot), portions }, now)
}
/**
 * Marks today's meal `m` (from core day-menu.js) eaten or not, on `s` (mutated): its portion as
 * replanned, and the protein the replanning added to it as a food log entry that comes and goes with it.
 */
export function eatMeal(s, date, m, eaten, now = Date.now()) {
  const id = 'add-' + date + '-' + m.slot
  s.habitLog = withMeal(s, date, m.slot, eaten, now, eaten ? m.servings : null)
  if (eaten && m.addon) s.foodLog = withFood(s, { id, d: date, slot: m.slot, name: m.addon.name + (m.addon.servings > 1 ? ' ×' + m.addon.servings : ''), kcal: m.addon.kcal * m.addon.servings, protein: m.addon.protein * m.addon.servings, carbs: m.addon.carbs * m.addon.servings, fat: m.addon.fat * m.addon.servings, src: 'me' }, now).foodLog
  if (!eaten && s.foodLog?.[id]) s.foodLog = withoutFood(s, id, now).foodLog
}
/** S.habitLog with the morning glass of water drunk on `date` (or taken back): one glass more or less. */
export function withWakeWater(S, date, done, ml = GLASS_ML, now = Date.now()) {
  const was = S?.habitLog?.[date]?.wakeWater === true
  if (was === !!done) return isMap(S?.habitLog) ? S.habitLog : {}
  const log = withWater(S, date, done ? ml : -ml, now)
  return { ...log, [date]: { ...log[date], wakeWater: !!done } }
}
/**
 * S.habitLog with meal `slot` on `date` skipped or not. A skipped meal is not eaten, does not
 * count towards the day's calories and gets no reminder; what was eaten instead goes in the food log.
 */
export function withSkip(S, date, slot, skipped, now = Date.now()) {
  const d = dayLog(S, date)
  const skip = new Set(d.skipped)
  if (skipped) skip.add(slot); else skip.delete(slot)
  return withDay(S, date, { meals: d.meals.filter(m => !skipped || m !== slot), skipped: MEAL_SLOTS.filter(m => skip.has(m)) }, now)
}
/** The water drunk on each of the `n` days up to `today` (drinks included), oldest first: [{ date, ml }]. */
export function waterDays(S, today, n = 7) {
  const out = []
  const d = new Date(today + 'T12:00:00')
  d.setDate(d.getDate() - (n - 1))
  for (let i = 0; i < n; i++) { const day = iso(d); out.push({ date: day, ml: dayLog(S, day).water + drinksMlOf(S?.habitLog?.[day]?.drinks) }); d.setDate(d.getDate() + 1) }
  return out
}

/* ---------------- the dietitian's week ---------------- */

/** Monday = 1 … Sunday = 7, the dietitian's day numbers, for a YYYY-MM-DD. */
export const planDayNumber = date => { const w = new Date(date + 'T12:00:00').getDay(); return w === 0 ? 7 : w }
/** The plan's day for `date`, its meals each with its recipe, or null. */
export function planDay(plan, date) {
  const n = planDayNumber(date)
  const d = Array.isArray(plan?.days) ? plan.days.find(x => x.day === n) : null
  if (!d) return null
  const meals = (d.meals || []).map(m => ({ ...m, recipe: recipeOf(plan, m.recipe) })).filter(m => m.recipe)
  return { day: n, meals, ...totalsOf(meals) }
}
export const recipeOf = (plan, id) => (Array.isArray(plan?.recipes) ? plan.recipes.find(r => r.id === id) : null) || null
/** Energy and macros of a list of meals ({ recipe, servings }). */
export function totalsOf(meals) {
  const sum = k => Math.round((meals || []).reduce((a, m) => a + (Number(m.recipe?.[k]) || 0) * (Number(m.servings) || 1), 0))
  return { kcal: sum('kcal'), protein: sum('protein'), carbs: sum('carbs'), fat: sum('fat') }
}
/** The days of the week each recipe is on, for "on Monday and Thursday". */
export function recipeDays(plan, id) {
  return (Array.isArray(plan?.days) ? plan.days : []).filter(d => (d.meals || []).some(m => m.recipe === id)).map(d => d.day)
}

/* ---------------- where they live ---------------- */

// Every ISO 3166 country code; the names come from the browser (Intl.DisplayNames) in the app's language.
export const COUNTRY_CODES = ('AD AE AF AG AL AM AO AR AT AU AZ BA BB BD BE BF BG BH BI BJ BN BO BR BS BT BW BY BZ CA CD CF CG CH CI CL CM CN CO CR CU CV CY CZ DE DJ DK DM DO DZ EC EE EG ER ES ET FI FJ FM FR GA GB GD GE GH GM GN GQ GR GT GW GY HK HN HR HT HU ID IE IL IN IQ IR IS IT JM JO JP KE KG KH KI KM KN KP KR KW KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MG MH MK ML MM MN MR MT MU MV MW MX MY MZ NA NE NG NI NL NO NP NR NZ OM PA PE PG PH PK PL PS PT PW PY QA RO RS RU RW SA SB SC SD SE SG SI SK SL SM SN SO SR SS ST SV SY SZ TD TG TH TJ TL TM TN TO TR TT TV TW TZ UA UG US UY UZ VA VC VE VN VU WS XK YE ZA ZM ZW').split(' ')

/** The country of a language tag that names one ('tr-TR' → 'TR', 'de-CH' → 'CH'), or null. */
export function countryFromLocale(tag) {
  const m = /^[a-z]{2,3}[-_]([A-Za-z]{2})\b/.exec(String(tag || ''))
  const c = m && m[1].toUpperCase()
  return c && COUNTRY_CODES.includes(c) ? c : null
}
// A language alone ('tr', 'de') says where most of its speakers live, which beats saying nothing.
const LANG_COUNTRY = { tr: 'TR', de: 'DE', fr: 'FR', es: 'ES', it: 'IT', pt: 'PT', sv: 'SE', pl: 'PL', ru: 'RU', uk: 'UA', hu: 'HU', ko: 'KR', zh: 'CN', ar: 'SA', hi: 'IN', bn: 'BD', th: 'TH', en: 'US' }
/** The country the app guesses: the stored one, then the device's locale, then its language. */
export function countryOf(S, locales = typeof navigator !== 'undefined' ? navigator.languages || [navigator.language] : []) {
  if (typeof S?.country === 'string' && COUNTRY_CODES.includes(S.country)) return S.country
  for (const l of locales || []) { const c = countryFromLocale(l); if (c) return c }
  return LANG_COUNTRY[String(S?.lang || (locales || [])[0] || '').slice(0, 2).toLowerCase()] || null
}
/** A country's name in language `lang`. */
export function countryName(code, lang = 'en') {
  try { return new Intl.DisplayNames([lang], { type: 'region' }).of(code) || code } catch { return code }
}

/* ---------------- the phone's reminders ---------------- */

/** A meal's dish for a reminder as today was replanned, or null when the meal was cancelled for the day. */
export function mealLabel(S, date, slot, dish, now = null) {
  if (!dish) return dish
  return mealReminderText(S, date, slot, dish, now)
}
const clockNow = d => String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0')
export const HABIT_ID_BASE = 3000
export const HABIT_MAX = 60
/**
 * The water and meal reminders as local notifications for the next `days` days, starting now
 * (core habits.js decides the times). `copy` gives the words: { water: [title, body], meal: (slot, dish) => [title, body] }.
 */
export function buildHabitNotifications(S, copy, now = new Date(), days = 3) {
  const sched = habitSchedule(S)
  if (!sched) return []
  const out = []
  for (let off = 0; off < days && out.length < HABIT_MAX; off++) {
    const day = new Date(now.getFullYear(), now.getMonth(), now.getDate() + off, 12)
    for (const item of (habitSchedule(S, day.getDay()) || sched).times) {
      const at = new Date(day)
      at.setHours(Number(item.at.slice(0, 2)), Number(item.at.slice(3)), 0, 0)
      if (at <= now) continue
      if (item.kind === 'meal' && mealSettled(S, iso(day), item.slot)) continue // eaten or skipped already
      const label = item.kind === 'meal' ? mealLabel(S, iso(day), item.slot, plannedMeal(S.nutrition?.plan, at.getDay(), item.slot), off === 0 ? clockNow(now) : null) : null
      if (item.kind === 'meal' && label === null) continue // cancelled for today by the replanning (core day-menu.js)
      const [title, body] = item.kind === 'water' ? (item.wake ? copy.wake || copy.water : copy.water) : copy.meal(item.slot, label)
      // What a tap opens and which buttons it has (lib/notification-actions.js).
      const extra = item.kind === 'water' ? { link: '/nutrition', kind: 'water', date: iso(day), ...(item.wake ? { wake: true } : {}) } : { link: '/nutrition', kind: 'meal', date: iso(day), slot: item.slot }
      out.push({ id: HABIT_ID_BASE + out.length, title, body, actionTypeId: item.kind === 'water' ? 'gmy-water' : 'gmy-meal', extra, schedule: { at, allowWhileIdle: true } })
      if (out.length >= HABIT_MAX) break
    }
  }
  return out
}

/* ---------------- calories: the target and what was eaten ---------------- */
// S.foodLog[id] = { d, at, name, kcal, protein, carbs, fat, src, _ts } (core cleanFood); a removed
// entry stays as { d, gone: true, _ts } so the removal wins a sync. The day's target is written
// into S.habitLog[d].kcalTarget the first time something is logged that day, so the history keeps
// what the target was then, whatever the profile says later.

const newId = () => 'f' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6)

/** The food logged on `date`, oldest first. */
export const foodOn = (S, date) => Object.entries(isMap(S?.foodLog) ? S.foodLog : {})
  .filter(([, e]) => isMap(e) && e.d === date && !e.gone).map(([id, e]) => ({ id, ...e })).sort((a, b) => a.at - b.at)

/** S.foodLog with `entry` added (or replaced when it carries an id); → { foodLog, id }. */
export function withFood(S, entry, now = Date.now()) {
  const clean = cleanFood(entry, now)
  if (!clean) return { foodLog: isMap(S?.foodLog) ? S.foodLog : {}, id: null }
  const id = entry.id || newId()
  return { foodLog: { ...(isMap(S?.foodLog) ? S.foodLog : {}), [id]: { ...clean, _ts: now } }, id }
}
/** S.foodLog with entry `id` removed (kept as a stamped removal). */
export function withoutFood(S, id, now = Date.now()) {
  const was = isMap(S?.foodLog?.[id]) ? S.foodLog[id] : null
  if (!was) return isMap(S?.foodLog) ? S.foodLog : {}
  return { ...S.foodLog, [id]: { d: was.d, gone: true, _ts: now } }
}
/** S.habitLog with the day's target kept, if it has none yet. */
export function withDayTarget(S, date, kcal, now = Date.now()) {
  const log = isMap(S?.habitLog) ? S.habitLog : {}
  if (!(kcal > 0) || Number(log[date]?.kcalTarget) > 0) return log
  return { ...log, [date]: { ...(isMap(log[date]) ? log[date] : {}), kcalTarget: Math.round(kcal), _ts: now } }
}

/**
 * One day's energy: the target (kept for the day, else today's from the profile) and what was
 * eaten, from the food log and the dietitian's meals ticked as eaten.
 * → { target, kcal, protein, carbs, fat, entries, meals }
 */
export function dayIntake(S, date, target = null) {
  const entries = foodOn(S, date)
  const plan = S?.nutrition?.plan ? planDay(S.nutrition.plan, date) : null
  const eaten = new Set(dayLog(S, date).meals)
  const portions = isMap(S?.habitLog?.[date]?.portions) ? S.habitLog[date].portions : {}
  const meals = plan ? plan.meals.filter(m => eaten.has(m.slot)).map(m => ({ ...m, servings: Number(portions[m.slot]) > 0 ? Number(portions[m.slot]) : m.servings })) : []
  const sum = k => Math.round(entries.reduce((a, e) => a + (Number(e[k]) || 0), 0) + meals.reduce((a, m) => a + (Number(m.recipe[k]) || 0) * (m.servings || 1), 0))
  const kept = Number(S?.habitLog?.[date]?.kcalTarget)
  return { target: kept > 0 ? kept : target, kcal: sum('kcal'), protein: sum('protein'), carbs: sum('carbs'), fat: sum('fat'), entries, meals }
}
/** The last `n` days up to `today`, oldest first: [{ date, target, kcal }]. */
export function intakeDays(S, today, n = 14, target = null) {
  const out = []
  const d = new Date(today + 'T12:00:00')
  d.setDate(d.getDate() - (n - 1))
  for (let i = 0; i < n; i++) { const day = iso(d); const x = dayIntake(S, day, day === today ? target : null); out.push({ date: day, target: x.target, kcal: x.kcal }); d.setDate(d.getDate() + 1) }
  return out
}

/* ---------------- coffee, tea and the water target ---------------- */
// S.habitLog[d].drinks = { espresso: 2, tea: 1 } (core cleanDrinks). Their fluid counts towards the
// day's water (tea and coffee hydrate about as well as water); their caffeine is only watched
// against the 400 mg a day limit. Core nutrition.js has the formula and its sources.

export { DRINKS, CAFFEINE_LIMIT_MG, caffeineOf, drinksMlOf, trainingWaterFor } from '../../../api/coach/core/nutrition.js'

/** The drinks logged on `date`. */
export const drinksOn = (S, date) => cleanDrinkMap(S?.habitLog?.[date]?.drinks)
/** S.habitLog with `delta` more (or fewer) of drink `kind` on `date`; stamped. */
export function withDrink(S, date, kind, delta, now = Date.now()) {
  if (!Object.hasOwn(DRINK_TABLE, kind)) return isMap(S?.habitLog) ? S.habitLog : {}
  const drinks = { ...drinksOn(S, date) }
  drinks[kind] = Math.max(0, (drinks[kind] || 0) + delta)
  const log = isMap(S?.habitLog) ? S.habitLog : {}
  const day = isMap(log[date]) ? log[date] : { water: 0, meals: [] }
  return { ...log, [date]: { ...day, drinks: cleanDrinkMap(drinks), _ts: now } }
}
/** The day's water without training: the person's own target, else the profile's, else 2 l. */
export const waterBaseOf = (S, target) => waterTargetOf(S, target && !target.missing && target.waterMl ? target.waterMl : 2000)
/** S.nutrition.water: automatic, or `ml` set by hand (kept, so switching back and forth keeps it). */
export function withWaterMode(S, mode, ml, now = Date.now()) {
  const was = isMap(S?.nutrition?.water) ? S.nutrition.water : {}
  const v = Number(ml ?? was.ml)
  return { mode: mode === 'manual' ? 'manual' : 'auto', ml: Number.isFinite(v) ? Math.max(WATER_MANUAL_MIN, Math.min(WATER_MANUAL_MAX, Math.round(v))) : 2500, _ts: now }
}
/**
 * The day's water: the target (`base`, plus what `trainingMin` minutes of training ask for, unless
 * the person set their own target) and what was drunk (glasses of water plus the drinks' fluid).
 * → { goal, base, training, drunk, water, drinksMl, caffeine }
 */
export function waterGoal(S, date, base = 2000, trainingMin = 0) {
  const drinks = drinksOn(S, date)
  const training = manualWaterMl(S) != null ? 0 : trainingWaterFor(trainingMin)
  const water = dayLog(S, date).water, drinksMl = drinksMlOf(drinks)
  return { goal: base + training, base, training, drunk: water + drinksMl, water, drinksMl, caffeine: caffeineSum(drinks) }
}
