/* Water and meal reminders (afitapp's health coach): the times of day a profile asked to be
 * reminded at. Shared by the server's web push (api/habits.js) and the phone app's local
 * notifications (frontend lib/nutrition.js buildHabitNotifications), so both remind at the same
 * times. Pure.
 *
 * The settings live in the synced state:
 *   S.nutrition.reminders = { tz, water: { on, every }, meals: { on, times: { breakfast: '08:00', … } } }
 * Water times are the dietitian's (S.nutrition.plan.waterTimes) when there is a plan, otherwise
 * every `every` minutes from the profile's wake time to its sleep time.
 */

import { weekendOf } from './nutrition.js';

const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;
const SLOTS = ['breakfast', 'snack1', 'lunch', 'snack2', 'dinner', 'snack3'];
const mins = t => (TIME.test(t) ? Number(t.slice(0, 2)) * 60 + Number(t.slice(3)) : NaN);
const hhmm = m => String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
export const DEFAULT_MEAL_TIMES = Object.freeze({ breakfast: '08:00', snack1: '10:30', lunch: '13:00', snack2: '16:30', dinner: '19:30', snack3: '21:30' });

/** The slots a profile eats, by its meals a day (3: no snacks, 4: one in the afternoon, 5: both). */
/** The slots of `n` meals a day: the three main meals, then an afternoon, a morning and a before-bed snack. */
export const slotsFor = n => (n >= 6 ? SLOTS : n === 5 ? SLOTS.slice(0, 5) : n === 4 ? ['breakfast', 'lunch', 'snack2', 'dinner'] : ['breakfast', 'lunch', 'dinner']);

/**
 * What a state asks to be reminded of, or null: { tz, lang, times: [{ at, kind: 'water'|'meal', slot? }] },
 * sorted by time, at most 24. With `weekday` (0 = Sunday) a weekend day follows the profile's
 * weekend times: the water window runs from its own wake-up to its own bedtime (the dietitian's
 * times move with it), and breakfast and the morning snack move by as much as the wake-up does.
 */
export function habitSchedule(S, weekday = null) {
  const n = S?.nutrition;
  const r = n?.reminders;
  if (!r || typeof r !== 'object') return null;
  const p = n.profile || {};
  const weekend = weekday != null && weekendOf(p, S?.country).includes(weekday);
  const wake = mins(p.wake) || mins('07:00'), sleep = mins(p.sleep) || mins('23:00');
  const wakeToday = weekend && TIME.test(p.wakeWeekend) ? mins(p.wakeWeekend) : wake;
  const sleepToday = weekend && TIME.test(p.sleepWeekend) ? mins(p.sleepWeekend) : sleep;
  const shift = wakeToday - wake;
  const times = [];
  // A glass on waking: with the water reminders, and with the meal reminders, as the day's first one.
  if (r.water?.on || r.meals?.on) times.push({ at: hhmm(wakeToday), kind: 'water', wake: true });
  if (r.water?.on) {
    const planned = Array.isArray(n.plan?.waterTimes) ? n.plan.waterTimes.filter(t => TIME.test(t)) : [];
    if (planned.length) {
      for (const t of planned) { const m = mins(t) + shift; if (m >= wakeToday + 30 && m <= sleepToday && m < 24 * 60) times.push({ at: hhmm(m), kind: 'water' }); }
    } else {
      const every = Math.max(60, Math.min(240, Number(r.water.every) || 120));
      for (let m = wakeToday + 60; m <= sleepToday - 30 && m < 24 * 60; m += every) times.push({ at: hhmm(m), kind: 'water' });
    }
  }
  if (r.meals?.on) {
    const set = r.meals.times && typeof r.meals.times === 'object' ? r.meals.times : {};
    // With a week of meals, the meals on that day's menu; without one, the profile's meals a day.
    const menu = weekday != null && Array.isArray(n.plan?.days) ? n.plan.days.find(d => d.day === (weekday === 0 ? 7 : weekday)) : null;
    const slots = menu && Array.isArray(menu.meals) && menu.meals.length ? SLOTS.filter(s => menu.meals.some(m => m.slot === s)) : slotsFor(Number(p.mealsPerDay) || 5);
    for (const slot of slots) {
      let m = mins(TIME.test(set[slot]) ? set[slot] : DEFAULT_MEAL_TIMES[slot]);
      if (shift && (slot === 'breakfast' || slot === 'snack1')) m = Math.min(23 * 60 + 59, Math.max(0, m + shift));
      times.push({ at: hhmm(m), kind: 'meal', slot });
    }
  }
  if (!times.length) return null;
  times.sort((a, b) => (a.at < b.at ? -1 : a.at > b.at ? 1 : a.kind === 'meal' ? -1 : 1));
  return { tz: typeof r.tz === 'string' ? r.tz : typeof S.tz === 'string' ? S.tz : 'UTC', lang: typeof S.lang === 'string' ? S.lang : 'en', times: times.slice(0, 24) };
}

/**
 * Whether meal `slot` on `date` needs no reminder any more: ticked as eaten, or skipped (the user
 * ate something else and logs that instead). Reads S.habitLog[date] { meals, skipped }.
 */
export function mealSettled(S, date, slot) {
  const e = S && S.habitLog && typeof S.habitLog === 'object' ? S.habitLog[date] : null;
  if (!e || typeof e !== 'object') return false;
  return (Array.isArray(e.meals) && e.meals.includes(slot)) || (Array.isArray(e.skipped) && e.skipped.includes(slot));
}

/** The dish planned for `slot` on `weekday` (0 = Sunday) in the dietitian's week, or ''. */
export function plannedMeal(plan, weekday, slot) {
  const day = Array.isArray(plan?.days) ? plan.days.find(d => d.day === (weekday === 0 ? 7 : weekday)) : null;
  const meal = day?.meals?.find(m => m.slot === slot);
  const recipe = meal && Array.isArray(plan.recipes) ? plan.recipes.find(r => r.id === meal.recipe) : null;
  return recipe?.name || '';
}
