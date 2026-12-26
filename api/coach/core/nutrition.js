/* Nutrition numbers (afitapp's dietitian): energy, protein, fat, carbohydrate and water for one
 * day, from a person's profile. Shared by the server's Coach, the phone's own Coach and the app's
 * screens (frontend/src/lib/nutrition.js), so the targets the dietitian plans to and the targets
 * the app shows are the same numbers. Pure; no clock is read (`today` is handed in).
 *
 * Energy: Mifflin-St Jeor resting energy times an activity factor, then the goal: about 20% less
 * to lose fat (never below the resting energy, nor below 1,200 / 1,500 kcal), 10% more to gain.
 * Protein per kilogram by goal, fat about 28% of energy (at least 0.6 g/kg), carbohydrate the rest.
 * Water: what to drink on a rest day, about 0.8 ml per kcal used (see drinkWaterFor below); a
 * training day adds about 0.5 l per hour.
 * These are starting points for a healthy adult, not a prescription; the screens say so.
 */
import { cleanPer, cleanQty, cleanUnit, portionTotals } from './foods.js';

export const ACTIVITY = Object.freeze({ sedentary: 1.2, light: 1.375, moderate: 1.55, active: 1.725, athlete: 1.9 });
export const DIET_GOALS = Object.freeze(['lose', 'maintain', 'gain']);
export const DIETS = Object.freeze(['omnivore', 'vegetarian', 'vegan', 'pescatarian', 'halal', 'lowcarb']);
export const MEAL_SLOTS = Object.freeze(['breakfast', 'snack1', 'lunch', 'snack2', 'dinner', 'snack3']);   // snack3: a light one before bed
const PROTEIN_PER_KG = { lose: 2.0, maintain: 1.6, gain: 1.8 };
const KG_PER_LB = 0.45359237;

const fin = v => (typeof v === 'number' && Number.isFinite(v) ? v : Number(v));
const round = (v, step) => Math.round(v / step) * step;

/** Whole years of age on `today` (YYYY-MM-DD) for someone born in `birthYear`; null when unknown. */
export function ageOn(birthYear, today) {
  const y = fin(birthYear), now = Number(String(today || '').slice(0, 4));
  if (!Number.isInteger(y) || !Number.isInteger(now) || y < 1900 || y > now) return null;
  return now - y;
}

/** Kilograms from a weight in `unit`. */
export const toKg = (w, unit) => (unit === 'lb' ? fin(w) * KG_PER_LB : fin(w));

/** Resting energy, kcal a day (Mifflin-St Jeor). null when a number it needs is missing. */
export function restingEnergy({ sex, kg, cm, age }) {
  const w = fin(kg), h = fin(cm), a = fin(age);
  if (!(w > 20 && w < 400) || !(h > 100 && h < 250) || !(a >= 14 && a < 110)) return null;
  return 10 * w + 6.25 * h - 5 * a + (sex === 'female' ? -161 : sex === 'male' ? 5 : -78);
}

/**
 * One day's targets: { kcal, protein, fat, carbs (grams), waterMl, rest, tdee }, or null when the
 * profile lacks weight, height or age. `trainingDays` (sessions a week) is kept for callers; the
 * water a training day adds is worked out per day (trainingWaterFor).
 */
export function dailyTargets({ sex, kg, cm, age, activity = 'light', goal = 'maintain', trainingDays = 0 }) {
  const rest = restingEnergy({ sex, kg, cm, age });
  if (rest == null) return null;
  const w = fin(kg);
  const tdee = rest * (ACTIVITY[activity] || ACTIVITY.light);
  const g = DIET_GOALS.includes(goal) ? goal : 'maintain';
  const floor = Math.max(rest, sex === 'male' ? 1500 : 1200);
  let kcal = g === 'lose' ? Math.max(tdee * 0.8, floor) : g === 'gain' ? tdee * 1.1 : tdee;
  kcal = round(kcal, 10);
  const protein = Math.round(Math.min(w * PROTEIN_PER_KG[g], 0.35 * kcal / 4));
  const fat = Math.round(Math.max(0.28 * kcal / 9, 0.6 * w));
  const carbs = Math.max(50, Math.round((kcal - protein * 4 - fat * 9) / 4));
  const waterMl = drinkWaterFor(tdee);
  return { kcal, protein, fat, carbs, waterMl, rest: Math.round(rest), tdee: Math.round(tdee) };
}

/* ---------------- water ---------------- */
// What to drink on a day without training, from the energy the body uses: about 1 ml of water per
// kcal (the long-standing adult rule, in line with EFSA's adequate intakes of 2.0 l a day for women
// and 2.5 l for men, all sources, at moderate activity), of which about 20% comes with food, so
// 80% from drinks. Kept between 1.5 and 4 l. A training day adds what sweat takes, about 0.5 l per
// hour (ACSM suggests 0.4 to 0.8 l an hour; part of it is already in the energy).
// Coffee, tea, cola and milk drinks hydrate about as well as water (Killer 2014, Maughan 2016),
// so they count towards the target rather than raising it.
export const WATER_ML_PER_KCAL = 1, FOOD_WATER_SHARE = 0.2, TRAINING_WATER_ML_PER_HOUR = 500;
export const drinkWaterFor = tdee => Math.max(1500, Math.min(4000, round(fin(tdee) * WATER_ML_PER_KCAL * (1 - FOOD_WATER_SHARE), 50)));
/** The water a session of `minutes` asks for on top, in ml (at most 2 l). */
export const trainingWaterFor = minutes => Math.min(2000, round((Math.max(0, fin(minutes) || 0) / 60) * TRAINING_WATER_ML_PER_HOUR, 50));

/* ---------------- the weekend ---------------- */

// Where the weekend is not Saturday and Sunday (0 = Sunday … 6 = Saturday): Friday and Saturday in
// most of the Arab world, Israel, Bangladesh and the Maldives; Thursday and Friday in Iran and
// Afghanistan; Saturday alone in Nepal. A person picks their own on the profile either way.
const FRI_SAT = ['SA', 'KW', 'QA', 'BH', 'OM', 'EG', 'JO', 'IQ', 'DZ', 'LY', 'SD', 'YE', 'SY', 'IL', 'BD', 'MV', 'PS'];
export function defaultWeekend(country) {
  const c = String(country || '').toUpperCase();
  if (FRI_SAT.includes(c)) return [5, 6];
  if (c === 'IR' || c === 'AF') return [4, 5];
  if (c === 'NP') return [6];
  return [6, 0];
}
/** The weekend days of a profile: its own pick, else the country's. */
export const weekendOf = (profile, country) => (Array.isArray(profile?.weekend) && profile.weekend.length ? profile.weekend : defaultWeekend(country));

/* ---------------- the profile ---------------- */

const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;
const pick = (v, ok, def = null) => (ok.includes(v) ? v : def);
const text = (v, n) => (typeof v === 'string' ? v.replace(/[\u0000-\u001f\u007f]+/g, ' ').trim().slice(0, n) : '');
const within = (v, lo, hi) => { const n = fin(v); return Number.isFinite(n) && n >= lo && n <= hi ? n : null; };

/**
 * A nutrition profile as it is kept and sent (S.nutrition.profile): every field bounded, unknown
 * ones dropped. `allergies` is a list of short words; free text stays short.
 */
export function cleanNutrition(p) {
  const v = p && typeof p === 'object' && !Array.isArray(p) ? p : {};
  const allergies = (Array.isArray(v.allergies) ? v.allergies : typeof v.allergies === 'string' ? v.allergies.split(',') : [])
    .map(a => text(a, 40)).filter(Boolean).slice(0, 10);
  return {
    sex: pick(v.sex, ['female', 'male', 'other']),
    birthYear: within(v.birthYear, 1900, 2100),
    heightCm: within(v.heightCm, 100, 250),
    activity: pick(v.activity, Object.keys(ACTIVITY), 'light'),
    goal: pick(v.goal, DIET_GOALS, 'maintain'),
    diet: pick(v.diet, DIETS, 'omnivore'),
    allergies,
    dislikes: text(v.dislikes, 200),
    likes: text(v.likes, 200),
    conditions: text(v.conditions, 200),
    mealsPerDay: Math.round(within(v.mealsPerDay, 3, 6) ?? 5),   // 3 main meals and up to 3 snacks, as dietitians plan
    cookMin: Math.round(within(v.cookMin, 5, 120) ?? 30),
    budget: pick(v.budget, ['low', 'medium', 'high'], 'medium'),
    wake: TIME.test(v.wake) ? v.wake : '07:00',
    sleep: TIME.test(v.sleep) ? v.sleep : '23:00',
    // The weekend (days 0-6, at most three) and its own times; absent times mean the weekday ones.
    weekend: [...new Set((Array.isArray(v.weekend) ? v.weekend : []).map(Number).filter(d => Number.isInteger(d) && d >= 0 && d <= 6))].slice(0, 3).sort(),
    wakeWeekend: TIME.test(v.wakeWeekend) ? v.wakeWeekend : null,
    sleepWeekend: TIME.test(v.sleepWeekend) ? v.sleepWeekend : null
  };
}

/** Whether a profile has what the targets need: height, birth year and sex. */
export const nutritionReady = p => !!(p && p.heightCm && p.birthYear && p.sex);

/* ---------------- what was eaten ---------------- */

const DAY = /^\d{4}-\d{2}-\d{2}$/;
const grams = (v, hi) => { const n = fin(v); return Number.isFinite(n) && n >= 0 && n <= hi ? Math.round(n) : 0; };

/**
 * One food log entry as it is kept (S.foodLog[id]): the day, what it was, its energy and macros,
 * who logged it (`me`, the `coach` from a message, or the coach from a `photo`). Null when it has
 * no day or no name.
 */
/**
 * The day's water target: what the profile works out (`autoMl`), or the volume the person set
 * themselves. S.nutrition.water = { mode: 'auto' | 'manual', ml } (500 to 8,000 ml).
 */
export const WATER_MANUAL_MIN = 500, WATER_MANUAL_MAX = 8000;
export function manualWaterMl(S) {
  const w = S && S.nutrition && S.nutrition.water;
  const ml = w && typeof w === 'object' && w.mode === 'manual' ? Number(w.ml) : NaN;
  return Number.isFinite(ml) && ml >= WATER_MANUAL_MIN && ml <= WATER_MANUAL_MAX ? Math.round(ml) : null;
}
export const waterTargetOf = (S, autoMl) => manualWaterMl(S) ?? autoMl;
/** Targets with the water the person set, when they set one. */
export const withWaterTarget = (S, targets) => (targets && manualWaterMl(S) != null ? { ...targets, waterMl: manualWaterMl(S), waterAuto: targets.waterMl } : targets);

export function cleanFood(e, now = Date.now()) {
  if (!e || typeof e !== 'object' || !DAY.test(e.d) || !text(e.name, 80)) return null;
  const out = {
    d: e.d, at: Number.isFinite(fin(e.at)) ? fin(e.at) : now, name: text(e.name, 80),
    kcal: grams(e.kcal, 5000), protein: grams(e.protein, 500), carbs: grams(e.carbs, 800), fat: grams(e.fat, 400),
    src: ['me', 'coach', 'photo'].includes(e.src) ? e.src : 'me',
  };
  // A portion (core foods.js): `qty` units of `unit`, each worth `per`. The totals follow from it,
  // so changing the amount later (2 spoons to 3) changes the calories with it.
  const per = cleanPer(e.per);
  if (per) {
    out.qty = cleanQty(e.qty);
    out.unit = cleanUnit(e.unit);
    out.per = per;
    Object.assign(out, portionTotals(per, out.qty));
    if (out.kcal > 5000) return null;
  }
  const food = text(e.food, 40);
  if (food) out.food = food;
  // The meal it was eaten as, or instead of (S.habitLog's slots).
  if (MEAL_SLOTS.includes(e.slot)) out.slot = e.slot;
  return out;
}

/* ---------------- coffee, tea and other caffeine ---------------- */

// A serving of each, as it is usually poured: millilitres and milligrams of caffeine.
export const DRINKS = Object.freeze({
  espresso: Object.freeze({ ml: 30, mg: 63 }),
  double: Object.freeze({ ml: 60, mg: 126 }),
  coffee: Object.freeze({ ml: 240, mg: 95 }),
  turkish: Object.freeze({ ml: 60, mg: 50 }),
  latte: Object.freeze({ ml: 240, mg: 63 }),
  tea: Object.freeze({ ml: 200, mg: 40 }),
  green: Object.freeze({ ml: 200, mg: 28 }),
  cola: Object.freeze({ ml: 330, mg: 34 }),
  energy: Object.freeze({ ml: 250, mg: 80 }),
});
/** One glass of water, as the app's water buttons count it. */
export const GLASS_ML = 250;
/** Up to this much caffeine a day is the usual limit for a healthy adult (less in pregnancy). */
export const CAFFEINE_LIMIT_MG = 400;

/** A day's drinks as they are kept: { kind: count } of known kinds, whole counts 1-30. */
export function cleanDrinks(v) {
  const out = {};
  for (const [k, n] of Object.entries(v && typeof v === 'object' && !Array.isArray(v) ? v : {})) {
    const c = Math.round(fin(n));
    if (Object.hasOwn(DRINKS, k) && c > 0) out[k] = Math.min(30, c);
  }
  return out;
}
/** Milligrams of caffeine in a day's drinks. */
export const caffeineOf = drinks => Object.entries(cleanDrinks(drinks)).reduce((a, [k, n]) => a + DRINKS[k].mg * n, 0);
/** How much more water a day's caffeine asks for: 1.5 ml a milligram, in 50 ml steps, at most a litre. */
/** The fluid the day's drinks bring, in ml: they count towards the water target. */
export const drinksMlOf = drinks => Object.entries(cleanDrinks(drinks)).reduce((a, [k, n]) => a + DRINKS[k].ml * n, 0);
