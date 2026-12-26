// A day of the dietitian's week as it really goes, replanned from where the day stands (shared by
// the server, the coach and the phones). Pure arithmetic, no AI: the dietitian wrote the menu; this
// follows the day the way a dietitian would, and says what it changed and why.
//
//   - The day starts with a glass of water on waking, at that day's wake-up time (coach/core/sleep.js).
//   - Each meal has its time; a meal more than an hour past its time and not marked is taken as eaten
//     as planned. Nothing is eaten later than 3 hours before bed: a late main meal moves earlier,
//     a late snack is cancelled, and past that point only a light bite is suggested.
//   - The goal is the day's menu itself (energy and protein). Once the day changed (a meal skipped,
//     food logged, a meal eaten at another portion, or the clock), the meals still to come are
//     replanned: over the goal, snacks go first and then the main meals get smaller; short of
//     protein, the last main meal gets a portion of protein that fits the diet and allergies; short
//     of energy, the main meals get bigger, and a snack fills what is still left while there is time.
//     Portions move between half and one and a half, in quarter steps.
//   - A meal ticked as eaten keeps the portion it had then (S.habitLog[d].portions).
import { DEFAULT_MEAL_TIMES } from './habits.js';
import { MEAL_SLOTS, cleanNutrition, weekendOf } from './nutrition.js';
import { nightBefore, shiftDay, sleepSettings, wakeOn } from './sleep.js';
import { allergenIn } from './validate-diet.js';

export const ADAPT_MIN = 0.5, ADAPT_MAX = 1.5, ADAPT_STEP = 0.25;
export const GAP_KCAL = 150;          // a drift or a gap this big is worth acting on
export const PROTEIN_GAP = 20;        // grams of protein short before a portion is added
export const LAST_MEAL_GAP = 180;     // minutes between the last meal and bed
const PAST_MIN = 60;                  // a meal this long past its time, unmarked, counts as eaten as planned
const MAINS = ['breakfast', 'lunch', 'dinner'];

const isMap = v => !!v && typeof v === 'object' && !Array.isArray(v);
const list = v => (Array.isArray(v) ? v : []);
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;
const mins = t => Number(t.slice(0, 2)) * 60 + Number(t.slice(3));
const hhmm = m => String(Math.floor(m / 60) % 24).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
const quarter = v => Math.max(ADAPT_STEP, Math.round(v / ADAPT_STEP) * ADAPT_STEP);
const n0 = v => Number(v) || 0;
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const isSnack = slot => !MAINS.includes(slot);

// Simple snacks for a gap, in hand measures. Names in English: the app translates them, the coach reads them.
export const SNACKS = Object.freeze([
  { id: 'almonds', name: 'Raw almonds', portion: '10 almonds', kcal: 70, protein: 3, carbs: 2, fat: 6, ingredients: ['almonds'] },
  { id: 'walnuts', name: 'Walnuts', portion: '2 whole walnuts', kcal: 105, protein: 2, carbs: 2, fat: 10, ingredients: ['walnuts'] },
  { id: 'kefir', name: 'Kefir with raw almonds', portion: '1 glass of kefir and 6 almonds', kcal: 150, protein: 9, carbs: 11, fat: 8, ingredients: ['kefir', 'milk', 'almonds'], not: ['vegan'] },
  { id: 'apricots', name: 'Dried apricots and walnuts', portion: '3 dried apricots and 2 walnuts', kcal: 165, protein: 3, carbs: 20, fat: 9, ingredients: ['apricots', 'walnuts'], not: ['lowcarb'] },
  { id: 'fruit', name: 'A piece of fruit', portion: '1 medium apple, pear or orange', kcal: 80, protein: 1, carbs: 20, fat: 0, ingredients: ['apple'], not: ['lowcarb'] },
  { id: 'yogurt', name: 'Plain yogurt', portion: '1 small bowl, about 150 g', kcal: 95, protein: 8, carbs: 7, fat: 4, ingredients: ['yogurt', 'milk'], not: ['vegan'], light: true },
  { id: 'milk', name: 'A glass of milk', portion: '1 glass, about 200 ml', kcal: 100, protein: 7, carbs: 10, fat: 4, ingredients: ['milk'], not: ['vegan'], light: true },
  { id: 'cheese', name: 'Whole-wheat bread and white cheese', portion: '1 slice and a matchbox-size piece', kcal: 150, protein: 8, carbs: 15, fat: 6, ingredients: ['bread', 'wheat', 'cheese', 'milk'], not: ['vegan', 'lowcarb'] },
  { id: 'eggs', name: 'Two boiled eggs', portion: '2 eggs', kcal: 140, protein: 12, carbs: 1, fat: 10, ingredients: ['eggs'], not: ['vegan'], light: true },
  { id: 'hummus', name: 'Hummus with carrot sticks', portion: '3 tablespoons with one carrot', kcal: 130, protein: 5, carbs: 12, fat: 7, ingredients: ['chickpeas', 'tahini', 'sesame', 'carrot'] },
]);

// A portion of protein added to a main meal, in the order each diet would reach for it.
export const PROTEINS = Object.freeze([
  { id: 'chicken', name: 'Chicken or turkey breast', portion: '1 palm, about 100 g', kcal: 165, protein: 31, carbs: 0, fat: 4, ingredients: ['chicken', 'turkey'], diets: ['omnivore', 'halal', 'lowcarb'] },
  { id: 'fish', name: 'White fish or tuna', portion: '1 palm, about 100 g', kcal: 120, protein: 26, carbs: 0, fat: 1, ingredients: ['fish', 'tuna'], diets: ['omnivore', 'halal', 'lowcarb', 'pescatarian'] },
  { id: 'eggs', name: 'Two eggs', portion: '2 eggs, boiled or as an omelette', kcal: 140, protein: 12, carbs: 1, fat: 10, ingredients: ['eggs'], diets: ['omnivore', 'halal', 'lowcarb', 'pescatarian', 'vegetarian'] },
  { id: 'yogurt', name: 'Strained yogurt', portion: '1 cupped hand, about 150 g', kcal: 140, protein: 15, carbs: 6, fat: 5, ingredients: ['yogurt', 'milk'], diets: ['omnivore', 'halal', 'lowcarb', 'pescatarian', 'vegetarian'] },
  { id: 'tofu', name: 'Tofu', portion: '1 palm, about 150 g', kcal: 120, protein: 14, carbs: 3, fat: 7, ingredients: ['tofu', 'soy'], diets: ['omnivore', 'halal', 'lowcarb', 'pescatarian', 'vegetarian', 'vegan'] },
  { id: 'lentils', name: 'Cooked lentils', portion: '1 fist, about 150 g', kcal: 170, protein: 13, carbs: 30, fat: 1, ingredients: ['lentils'], diets: ['omnivore', 'halal', 'pescatarian', 'vegetarian', 'vegan'] },
]);

const fitsPerson = S => {
  const p = cleanNutrition(S?.nutrition?.profile);
  const dislikes = String(p.dislikes || '').split(/[,;]/).map(x => x.trim()).filter(Boolean);
  return { diet: p.diet, ok: x => { const r = { name: x.name, ingredients: x.ingredients.map(item => ({ item })) }; return !allergenIn(r, p.allergies) && !allergenIn(r, dislikes); } };
};

/** The snack that best fills `gap` kcal and fits this person, with how many portions (1 or 2), or null. `light`: only light ones. */
export function snackFor(S, gap, { light = false } = {}) {
  const f = fitsPerson(S);
  const fits = SNACKS.filter(s => !list(s.not).includes(f.diet) && (!light || s.light) && f.ok(s));
  if (!fits.length || !(gap > 0)) return null;
  const options = fits.flatMap(s => (light ? [1] : [1, 2]).map(n => ({ snack: s, servings: n, kcal: s.kcal * n })));
  options.sort((a, b) => Math.abs(a.kcal - gap) - Math.abs(b.kcal - gap) || a.servings - b.servings);
  return options[0];
}
/** The first portion of protein this person's diet, allergies and dislikes allow, or null. */
export function proteinFor(S, { lean = false } = {}) {
  const f = fitsPerson(S);
  const fits = PROTEINS.filter(x => x.diets.includes(f.diet || 'omnivore') && f.ok(x));
  if (lean) fits.sort((a, b) => a.kcal / a.protein - b.kcal / b.protein);
  return fits[0] || null;
}

/** The plan's day for `date` (Monday = 1), each meal with its recipe, in the order of the day. */
function planDayOf(plan, date) {
  const w = new Date(date + 'T12:00:00Z').getUTCDay(), n = w === 0 ? 7 : w;
  const d = list(plan?.days).find(x => x?.day === n);
  if (!d) return null;
  const recipes = list(plan.recipes);
  return list(d.meals).map(m => ({ slot: m.slot, planned: Number(m.servings) || 1, recipe: recipes.find(r => r.id === m.recipe) || null }))
    .filter(m => m.recipe && MEAL_SLOTS.includes(m.slot))
    .sort((a, b) => MEAL_SLOTS.indexOf(a.slot) - MEAL_SLOTS.indexOf(b.slot));
}

/** When each meal is on `date`: the reminder's time, else the usual one; breakfast and the morning snack move with a later wake-up. */
export function mealTimesOn(S, date) {
  const set = isMap(S?.nutrition?.reminders?.meals?.times) ? S.nutrition.reminders.meals.times : {};
  const usual = TIME.test(S?.nutrition?.profile?.wake || '') ? S.nutrition.profile.wake : '07:00';
  const shift = mins(wakeOn(S, date).wake) - mins(usual);
  const out = {};
  for (const slot of MEAL_SLOTS) {
    let m = mins(TIME.test(set[slot] || '') ? set[slot] : DEFAULT_MEAL_TIMES[slot]);
    if (shift && (slot === 'breakfast' || slot === 'snack1')) m = Math.min(23 * 60 + 59, Math.max(0, m + shift));
    out[slot] = hhmm(m);
  }
  return out;
}

/**
 * The latest time to eat on `date`, in minutes after its midnight: 3 hours before bed, between 18:00
 * and 22:00. Bed is the sleep plan's when its reminders are on, else the profile's bedtime.
 */
export function lastMealMinute(S, date) {
  return clamp(bedMinute(S, date) - LAST_MEAL_GAP, 18 * 60, 22 * 60);
}
/** Bedtime on the night after `date`, in minutes after its midnight (past 24:00 after midnight). */
export function bedMinute(S, date) {
  let bed;
  if (sleepSettings(S).on) {
    const n = nightBefore(S, shiftDay(date, 1));
    bed = mins(n.bed) + (n.bedDate === date ? 0 : 1440);
  } else {
    const p = cleanNutrition(S?.nutrition?.profile);
    const weekend = weekendOf(p, S?.country).includes(new Date(date + 'T12:00:00Z').getUTCDay());
    const t = weekend && p.sleepWeekend ? p.sleepWeekend : p.sleep;
    bed = mins(t) + (mins(t) < 12 * 60 ? 1440 : 0);
  }
  return bed;
}

const energy = (r, servings) => ({ kcal: Math.round(n0(r?.kcal) * servings), protein: Math.round(n0(r?.protein) * servings) });

/**
 * The day as it stands, or null without a menu for it. `now`: the local time ("HH:MM") when `date`
 * is today; without it the whole day is still ahead.
 * → { date, wake: { at, done }, lastMeal, meals: [{ slot, at, movedFrom, recipe, portion, planned, servings, state,
 *     past, cancelled, addon, adapted, kcal, protein }], goal: { kcal, protein }, eaten: { kcal, protein },
 *     changes: [{ t: 'cancel'|'move'|'scale'|'add'|'snack', slot, why, … }], replanned }
 */
export function dayMenu(S, date, { now = null } = {}) {
  const day = planDayOf(S?.nutrition?.plan, date);
  if (!day || !day.length) return null;
  const nowMin = typeof now === 'string' && TIME.test(now) ? mins(now) : null;
  const e = isMap(S?.habitLog?.[date]) ? S.habitLog[date] : {};
  const eatenSet = new Set(list(e.meals)), skippedSet = new Set(list(e.skipped).filter(x => !eatenSet.has(x)));
  const portions = isMap(e.portions) ? e.portions : {};
  const food = Object.values(isMap(S?.foodLog) ? S.foodLog : {}).filter(f => f && f.d === date && !f.gone);
  const times = mealTimesOn(S, date);
  const cutoff = lastMealMinute(S, date);

  const meals = day.map(m => {
    const state = eatenSet.has(m.slot) ? 'eaten' : skippedSet.has(m.slot) ? 'skipped' : 'open';
    const servings = state === 'eaten' && Number(portions[m.slot]) > 0 ? Number(portions[m.slot]) : m.planned;
    const past = state === 'open' && nowMin != null && mins(times[m.slot]) + PAST_MIN < nowMin;
    return { slot: m.slot, at: times[m.slot], movedFrom: null, recipe: m.recipe, portion: m.recipe.portion || null, planned: m.planned, servings, state, past, cancelled: null, addon: null };
  });
  const goal = { kcal: Math.round(day.reduce((a, m) => a + n0(m.recipe.kcal) * m.planned, 0)), protein: Math.round(day.reduce((a, m) => a + n0(m.recipe.protein) * m.planned, 0)) };
  // Eaten so far: the food log, the meals ticked (at their portion), and the past ones taken as planned.
  const counted = meals.filter(m => m.state === 'eaten' || m.past);
  const eaten = {
    kcal: food.reduce((a, f) => a + n0(f.kcal), 0) + counted.reduce((a, m) => a + n0(m.recipe.kcal) * m.servings, 0),
    protein: food.reduce((a, f) => a + n0(f.protein), 0) + counted.reduce((a, m) => a + n0(m.recipe.protein) * m.servings, 0),
  };
  const changes = [];
  const ahead = meals.filter(m => m.state === 'open' && !m.past);

  // Too close to bed: a main meal moves to the last good time while there is one, anything else goes.
  let late = false;
  // The light snack before bed (snack3) is the one exception: up to an hour before bed.
  const bedSnackBy = Math.min(23 * 60 + 30, bedMinute(S, date) - 60);
  for (const m of ahead.filter(x => x.slot === 'snack3')) {
    if (mins(m.at) <= bedSnackBy) continue;
    if (nowMin == null || nowMin < bedSnackBy) { const to = hhmm(Math.max(bedSnackBy, nowMin ?? 0)); changes.push({ t: 'move', slot: m.slot, from: m.at, to, why: 'late' }); m.movedFrom = m.at; m.at = to; }
    else { m.cancelled = 'late'; changes.push({ t: 'cancel', slot: m.slot, why: 'late' }); }
  }
  for (const m of ahead) {
    if (m.slot === 'snack3' || mins(m.at) <= cutoff) continue;
    late = true;
    if (!isSnack(m.slot) && (nowMin == null || nowMin < cutoff)) {
      const to = hhmm(Math.max(cutoff, nowMin ?? 0));
      changes.push({ t: 'move', slot: m.slot, from: m.at, to, why: 'late' });
      m.movedFrom = m.at; m.at = to;
    } else { m.cancelled = 'late'; changes.push({ t: 'cancel', slot: m.slot, why: 'late' }); }
  }
  // The day changed: a meal skipped, food logged, a meal eaten at another portion.
  const changed = skippedSet.size > 0 || food.length > 0 || meals.some(m => m.state === 'eaten' && m.servings !== m.planned);
  const live = () => ahead.filter(m => !m.cancelled);
  const sumOf = (ms, k) => ms.reduce((a, m) => a + n0(m.recipe[k]) * m.servings + (m.addon ? m.addon[k] * m.addon.servings : 0), 0);

  if (changed || late) {
    let roomK = goal.kcal - eaten.kcal - sumOf(live(), 'kcal');
    let roomP = goal.protein - eaten.protein - sumOf(live(), 'protein');
    // 1. Over: snacks go first, the latest first.
    if (roomK <= -GAP_KCAL) {
      for (const m of [...live()].reverse().filter(x => isSnack(x.slot))) {
        if (roomK > -GAP_KCAL / 2) break;
        m.cancelled = 'enough'; changes.push({ t: 'cancel', slot: m.slot, why: 'enough' });
        roomK += n0(m.recipe.kcal) * m.servings; roomP += n0(m.recipe.protein) * m.servings;
      }
    }
    const mains = () => live().filter(m => !isSnack(m.slot));
    // The main meals still to come, scaled for what is left (between half and one and a half of the menu's portion).
    const scale = () => {
      const ms = mains();
      const dishK = ms.reduce((a, m) => a + n0(m.recipe.kcal) * m.servings, 0);
      if (!ms.length || !(dishK > 0) || Math.abs(roomK) < GAP_KCAL) return;
      const f = (dishK + roomK) / dishK;
      for (const m of ms) {
        const to = clamp(quarter(m.servings * f), m.planned * ADAPT_MIN, m.planned * ADAPT_MAX);
        if (to === m.servings) continue;
        roomK -= n0(m.recipe.kcal) * (to - m.servings); roomP -= n0(m.recipe.protein) * (to - m.servings);
        m.servings = to;
      }
    };
    // Protein still short: a portion of it with the last main meal still to come. Over the day's
    // energy, the leanest one, so the meal can shrink around it.
    const addProtein = () => {
      if (roomP < PROTEIN_GAP || !mains().length || mains().some(m => m.addon)) return;
      const p = proteinFor(S, { lean: roomK < 0 });
      if (!p) return;
      const n = roomP >= p.protein * 1.6 && roomK >= p.kcal * 1.5 ? 2 : 1;
      const host = mains()[mains().length - 1];
      host.addon = { ...p, servings: n };
      roomK -= p.kcal * n; roomP -= p.protein * n;
    };
    // 2-4. Protein first when there is room, then the portions; once more if shrinking cost the protein.
    if (roomK >= 0) addProtein();
    scale();
    addProtein();
    scale();
    for (const m of mains()) {
      if (m.addon) changes.push({ t: 'add', slot: m.slot, addon: m.addon.id, servings: m.addon.servings, why: 'protein' });
      if (m.servings !== m.planned) changes.push({ t: 'scale', slot: m.slot, from: m.planned, to: m.servings, why: m.servings > m.planned ? 'more' : 'less' });
    }
    // 4. A gap still left: one snack, while there is time before the last meal; after it, a light bite.
    const tooLate = nowMin != null && nowMin >= cutoff;
    if (roomK >= GAP_KCAL) {
      const pick = tooLate ? snackFor(S, Math.min(roomK, 250), { light: true }) : snackFor(S, roomK);
      if (pick && (!tooLate || roomK >= 300)) {
        const lunch = mins(times.lunch);
        const at = tooLate ? null : hhmm(clamp(Math.max(nowMin ?? 0, lunch + 150), 0, cutoff - 60));
        changes.push({ t: 'snack', snack: pick.snack.id, name: pick.snack.name, portion: pick.snack.portion, servings: pick.servings, kcal: Math.round(pick.kcal), protein: pick.snack.protein * pick.servings, at, why: tooLate ? 'light' : 'gap' });
      }
    }
  }
  const out = meals.map(m => ({
    ...m, adapted: !!(m.cancelled || m.movedFrom || m.addon || (m.state === 'open' && !m.past && m.servings !== m.planned)),
    ...energy(m.recipe, m.servings),
  }));
  return {
    date, wake: { at: wakeOn(S, date).wake, done: e.wakeWater === true }, lastMeal: hhmm(cutoff),
    meals: out, goal, eaten: { kcal: Math.round(eaten.kcal), protein: Math.round(eaten.protein) },
    skipped: [...skippedSet], logged: food.length, changes, replanned: changes.length > 0,
  };
}

/** The portion a meal is eaten at if it were ticked now: today's replanned one while it is still to come. */
export function portionNow(S, date, slot, now = null) {
  const m = dayMenu(S, date, { now })?.meals.find(x => x.slot === slot);
  return m ? m.servings : null;
}

/** What a meal's reminder says today: null when it is cancelled, else the dish with today's changes. */
export function mealReminderText(S, date, slot, dish, now = null) {
  const m = dayMenu(S, date, { now })?.meals.find(x => x.slot === slot);
  if (!m) return dish;
  if (m.cancelled) return null;
  return `${dish}${m.servings !== m.planned ? ' ×' + m.servings : ''}${m.addon ? ' + ' + m.addon.name : ''}`;
}
