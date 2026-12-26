// What a coach may change in someone's nutrition, all or nothing: the meals of the week, recipes,
// the water target, and what they like, dislike or are allergic to. The limits are fixed rules,
// whatever the model asks for. A menu never gets a dish with a declared allergen, a day never
// drops under MIN_DAY_KCAL, and only the person can take an allergy off (it always waits for them).
import { portionNow } from '../coach/core/day-menu.js';
import crypto from 'node:crypto';
import { MEAL_SLOTS, cleanNutrition } from '../coach/core/nutrition.js';
import { validateDiet, allergenIn, MAX_RECIPES } from '../coach/core/validate-diet.js';

export const WATER_RANGE = Object.freeze([1000, 5000]);
export const MIN_DAY_KCAL = 1200;
const list = v => (Array.isArray(v) ? v : []);
const clone = v => (v === undefined ? v : JSON.parse(JSON.stringify(v)));
const isMap = v => !!v && typeof v === 'object' && !Array.isArray(v);
const str = (v, n) => (typeof v === 'string' ? v.replace(/[\u0000-\u001f\u007f]+/g, ' ').trim().slice(0, n) : '');
const num = (v, lo, hi) => { const n = Number(v); return v != null && v !== '' && Number.isFinite(n) && n >= lo && n <= hi ? Math.round(n) : null; };
const bare = v => (Array.isArray(v) ? v.map(bare) : isMap(v) ? Object.fromEntries(Object.keys(v).filter(k => !k.startsWith('_')).sort().map(k => [k, bare(v[k])])) : v);
const same = (x, y) => JSON.stringify(bare(x ?? null)) === JSON.stringify(bare(y ?? null));

const prefsOf = S => {
  const p = cleanNutrition(S?.nutrition?.profile), c = S?.coach?.profile || {};
  return { allergies: p.allergies, dislikes: p.dislikes, likes: p.likes, diet: p.diet, mealsPerDay: p.mealsPerDay, cookMin: p.cookMin, budget: p.budget,
    exerciseLikes: str(c.likes, 300), exerciseDislikes: str(c.dislikes, 300) };
};
export const nutritionOf = S => ({ diet: clone(S?.nutrition?.plan ?? null), water: clone(S?.nutrition?.water ?? null), prefs: prefsOf(S) });

/** Puts a nutrition state into the document, stamped as a device would, so a sync cannot undo it. */
export function applyNutrition(s, state, now = Date.now()) {
  const n = { ...(isMap(s.nutrition) ? s.nutrition : {}) };
  if ('diet' in state) { if (state.diet) n.plan = clone(state.diet); else delete n.plan; }
  if ('water' in state) { if (state.water) n.water = clone(state.water); else delete n.water; }
  s.edited = isMap(s.edited) ? s.edited : {};
  if (state.prefs) {
    const { exerciseLikes, exerciseDislikes, ...food } = state.prefs;
    n.profile = { ...(isMap(n.profile) ? n.profile : {}), ...clone(food) };
    const c = isMap(s.coach?.profile) ? s.coach.profile : {};
    if ((exerciseLikes ?? '') !== (c.likes ?? '') || (exerciseDislikes ?? '') !== (c.dislikes ?? '')) {
      s.coach = { ...(isMap(s.coach) ? s.coach : {}), profile: { ...c, likes: exerciseLikes ?? '', dislikes: exerciseDislikes ?? '' } };
      s.edited.coach = now;
    }
  }
  s.nutrition = n;
  s.edited.nutrition = now;
  s._ts = Math.max(Number(s._ts) || 0, now);
  return s;
}

function cleanRecipe(r, used) {
  const name = str(r?.name, 80);
  const ingredients = list(r?.ingredients).slice(0, 14).map(i => (typeof i === 'string' ? { item: str(i, 60), qty: '' } : { item: str(i?.item, 60), qty: str(i?.qty, 30) })).filter(i => i.item);
  const kcal = num(r?.kcal, 1, 3000);
  if (!name || !ingredients.length || kcal == null) return null;
  let id = str(r?.id, 12);
  while (!id || used.has(id)) id = 'c' + crypto.randomBytes(4).toString('hex');
  return { id, name, minutes: num(r?.minutes, 0, 240) ?? 0, kcal, protein: num(r?.protein, 0, 300) ?? 0, carbs: num(r?.carbs, 0, 500) ?? 0, fat: num(r?.fat, 0, 300) ?? 0,
    ingredients, ...(str(r?.portion, 60) ? { portion: str(r.portion, 60) } : {}), steps: list(r?.steps).slice(0, 8).map(x => str(x, 240)).filter(Boolean), tags: list(r?.tags).slice(0, 6).map(x => str(x, 24)).filter(Boolean) };
}
const dayKcal = (d, recipes) => Math.round(list(d.meals).reduce((a, m) => a + (recipes.find(r => r.id === m.recipe)?.kcal || 0) * (Number(m.servings) || 1), 0));
const order = d => d.meals.sort((a, b) => MEAL_SLOTS.indexOf(a.slot) - MEAL_SLOTS.indexOf(b.slot));
function tidy(diet, added = []) {
  const usedIds = new Set(diet.days.flatMap(d => d.meals.map(m => m.recipe)));
  diet.recipes = diet.recipes.filter(r => usedIds.has(r.id));
  for (const d of diet.days) { order(d); d.kcal = dayKcal(d, diet.recipes); }
  // The shopping list follows the menu: what is no longer cooked goes, what is new comes on.
  const items = diet.recipes.flatMap(r => r.ingredients);
  const low = s => String(s || '').toLowerCase();
  const has = new Set(items.map(i => low(i.item)));
  diet.shopping = list(diet.shopping).filter(i => has.has(low(i.item)) || items.some(x => low(x.item).includes(low(i.item)) || low(i.item).includes(low(x.item))));
  for (const r of added) for (const i of r.ingredients) if (!diet.shopping.some(x => low(x.item) === low(i.item))) diet.shopping.push({ item: i.item, qty: i.qty });
  diet.shopping = diet.shopping.slice(0, 80);
}

/**
 * Applies `ops` to a nutrition state. → { state, did: [details], mustAsk, warnings } or { errors }.
 * `did` entries are facts the app words in the person's language (components/AgentCard.jsx).
 */
export function applyDietOps(cur, ops) {
  const state = clone(cur), errors = [], did = [], warnings = [], touched = new Set(), added = [];
  let mustAsk = false, menu = false;
  const diet = state.diet;
  const allergies = () => state.prefs.allergies;
  const nameOf = id => diet?.recipes?.find(r => r.id === id)?.name || id;
  const dayOf = n => diet?.days?.find(d => d.day === Number(n));
  const recipeFor = op => {
    if (op.newRecipe) {
      const r = cleanRecipe(op.newRecipe, new Set(diet.recipes.map(x => x.id)));
      if (!r) { errors.push('a new dish needs a name, calories and its ingredients'); return null; }
      const hit = allergenIn(r, allergies());
      if (hit) { errors.push(`"${r.name}" contains "${hit}", which this person is allergic to`); return null; }
      diet.recipes.push(r); added.push(r);
      return r.id;
    }
    if (!diet.recipes.some(r => r.id === op.recipe)) { errors.push(`there is no recipe "${op.recipe}"`); return null; }
    return op.recipe;
  };
  for (const op of list(ops).slice(0, 30)) {
    if (['swap_meal', 'add_meal', 'remove_meal', 'set_servings', 'edit_recipe'].includes(op?.op)) {
      if (!diet) { errors.push('there is no menu yet: make a week of meals first'); continue; }
      menu = true;
    }
    if (op?.op === 'swap_meal' || op?.op === 'add_meal' || op?.op === 'remove_meal' || op?.op === 'set_servings') {
      const days = list(op.days).length ? op.days : [op.day];
      if (!MEAL_SLOTS.includes(op.slot)) { errors.push(`unknown meal slot "${op.slot}"`); continue; }
      let rid = null;
      if (op.op === 'swap_meal' || op.op === 'add_meal') { rid = recipeFor(op); if (!rid) continue; }
      for (const n of days.slice(0, 7)) {
        const d = dayOf(n);
        if (!d) { errors.push(`there is no day ${n} (1 is Monday, 7 is Sunday)`); continue; }
        const at = d.meals.findIndex(m => m.slot === op.slot);
        touched.add(d.day);
        if (op.op === 'add_meal') {
          if (at >= 0) { errors.push(`day ${d.day} already has ${op.slot}`); continue; }
          d.meals.push({ slot: op.slot, recipe: rid, servings: 1 });
          did.push({ t: 'meal', day: d.day, slot: op.slot, to: nameOf(rid) });
          continue;
        }
        if (at < 0) { errors.push(`day ${d.day} has no ${op.slot}`); continue; }
        if (op.op === 'swap_meal') {
          did.push({ t: 'meal', day: d.day, slot: op.slot, from: nameOf(d.meals[at].recipe), to: nameOf(rid) });
          d.meals[at] = { ...d.meals[at], recipe: rid };
          if (op.servings != null) d.meals[at].servings = Math.round(Math.max(0.5, Math.min(3, Number(op.servings) || 1)) * 2) / 2;
        } else if (op.op === 'remove_meal') {
          if (d.meals.length === 1) { errors.push(`day ${d.day} would have no meals left`); continue; }
          did.push({ t: 'meal', day: d.day, slot: op.slot, from: nameOf(d.meals[at].recipe) });
          d.meals.splice(at, 1);
        } else {
          const s = Number(op.servings);
          if (!(s >= 0.5 && s <= 3)) { errors.push('servings must be 0.5 to 3'); continue; }
          did.push({ t: 'servings', day: d.day, slot: op.slot, name: nameOf(d.meals[at].recipe), from: d.meals[at].servings, to: Math.round(s * 2) / 2 });
          d.meals[at].servings = Math.round(s * 2) / 2;
        }
      }
    } else if (op?.op === 'edit_recipe') {
      const r = diet?.recipes?.find(x => x.id === op.recipe);
      if (!r) { errors.push(`there is no recipe "${op.recipe}"`); continue; }
      const next = cleanRecipe({ ...r, ...Object.fromEntries(['name', 'kcal', 'protein', 'carbs', 'fat', 'minutes', 'ingredients', 'steps'].filter(k => op[k] != null).map(k => [k, op[k]])) }, new Set());
      if (!next) { errors.push(`"${r.name}" would need a name, calories and ingredients`); continue; }
      const hit = allergenIn(next, allergies());
      if (hit) { errors.push(`"${next.name}" contains "${hit}", which this person is allergic to`); continue; }
      Object.assign(r, next, { id: r.id });
      added.push(r);
      diet.days.filter(d => d.meals.some(m => m.recipe === r.id)).forEach(d => touched.add(d.day));
      did.push({ t: 'recipe', name: r.name, kcal: r.kcal, protein: r.protein });
    } else if (op?.op === 'set_water') {
      const was = state.water?.mode === 'manual' ? state.water.ml : null;
      if (op.ml == null) { state.water = null; did.push({ t: 'water', from: was, to: null }); continue; }
      const ml = num(op.ml, WATER_RANGE[0], WATER_RANGE[1]);
      if (ml == null) { errors.push(`the water target must be ${WATER_RANGE[0]} to ${WATER_RANGE[1]} ml`); continue; }
      state.water = { mode: 'manual', ml: Math.round(ml / 50) * 50 };
      did.push({ t: 'water', from: was, to: state.water.ml });
    } else if (op?.op === 'set_preferences') {
      const p = state.prefs;
      for (const a of list(op.addAllergies).slice(0, 10)) {
        const w = str(a, 40);
        if (w && !p.allergies.some(x => x.toLowerCase() === w.toLowerCase())) {
          if (p.allergies.length >= 10) { errors.push('at most 10 allergies'); continue; }
          p.allergies.push(w); did.push({ t: 'allergy+', name: w });
        }
      }
      for (const a of list(op.removeAllergies).slice(0, 10)) {
        const i = p.allergies.findIndex(x => x.toLowerCase() === String(a).trim().toLowerCase());
        if (i >= 0) { did.push({ t: 'allergy-', name: p.allergies[i] }); p.allergies.splice(i, 1); mustAsk = true; }
      }
      for (const [k, max] of [['dislikes', 200], ['likes', 200], ['exerciseLikes', 300], ['exerciseDislikes', 300]]) {
        if (typeof op[k] === 'string' && str(op[k], max) !== p[k]) { p[k] = str(op[k], max); did.push({ t: 'pref', key: k, value: p[k] }); }
      }
      for (const k of ['diet', 'budget']) if (typeof op[k] === 'string' && op[k] !== p[k]) {
        const v = cleanNutrition({ [k]: op[k] })[k];
        if (v !== op[k]) { errors.push(`"${op[k]}" is not a valid ${k}`); continue; }
        p[k] = v; did.push({ t: 'pref', key: k, value: v });
      }
      for (const [k, lo, hi] of [['mealsPerDay', 3, 6], ['cookMin', 5, 120]]) if (op[k] != null && Number(op[k]) !== p[k]) {
        const v = num(op[k], lo, hi);
        if (v == null) { errors.push(`${k} must be ${lo} to ${hi}`); continue; }
        p[k] = v; did.push({ t: 'pref', key: k, value: v });
      }
    } else errors.push(`unknown change "${op?.op}"`);
  }
  if (!errors.length && !did.length) errors.push('no changes given');
  if (errors.length) return { errors };
  if (diet) {
    if (menu) {
      tidy(diet, added);
      if (diet.recipes.length > MAX_RECIPES) return { errors: [`a week can hold at most ${MAX_RECIPES} recipes`] };
      for (const n of touched) { const d = dayOf(n); if (d.kcal < MIN_DAY_KCAL) return { errors: [`day ${n} would be ${d.kcal} kcal, under the ${MIN_DAY_KCAL} kcal floor`] }; }
      const v = validateDiet(diet, { allergies: [] });
      if (!v.ok) return { errors: v.errors };
    }
    // An allergy just declared may be in dishes already on the menu: the coach is told to replace them.
    for (const r of diet.recipes) { const hit = allergenIn(r, state.prefs.allergies); if (hit) warnings.push(`"${r.name}" (${r.id}) contains "${hit}"`); }
  }
  return { state, did, mustAsk, warnings };
}

/** Undoes one change from `before` to `after` on the state as it is now, like `git revert`. */
export function revertNutrition(cur, before, after) {
  const out = clone(cur), conflicts = [];
  if ('water' in after && !same(before.water, after.water)) {
    if (same(cur.water, after.water)) out.water = clone(before.water ?? null); else conflicts.push('water');
  }
  if (after.prefs && before.prefs) for (const k of Object.keys(after.prefs)) {
    if (same(before.prefs[k], after.prefs[k])) continue;
    if (same(cur.prefs?.[k], after.prefs[k])) out.prefs[k] = clone(before.prefs[k]); else conflicts.push('prefs.' + k);
  }
  const b = before.diet, a = after.diet, c = out.diet;
  if (!same(b, a)) {
    if (!b || !a || !c) { if (same(c, a)) out.diet = clone(b ?? null); else conflicts.push('diet'); return { state: out, conflicts }; }
    for (const k of ['name', 'summary', 'habits', 'waterTimes', 'notes']) {
      if (!same(b[k], a[k])) { if (same(c[k], a[k])) c[k] = clone(b[k]); else conflicts.push('diet.' + k); }
    }
    for (const r of a.recipes) {
      const rb = b.recipes.find(x => x.id === r.id);
      const i = c.recipes.findIndex(x => x.id === r.id);
      if (rb && i >= 0 && !same(rb, r)) { if (same(c.recipes[i], r)) c.recipes[i] = clone(rb); else conflicts.push('recipe.' + r.id); }
    }
    for (const db of b.days) {
      const da = a.days.find(x => x.day === db.day), dc = c.days.find(x => x.day === db.day);
      if (!da || !dc) continue;
      for (const slot of MEAL_SLOTS) {
        const mb = db.meals.find(m => m.slot === slot), ma = da.meals.find(m => m.slot === slot);
        if (same(mb, ma)) continue;
        const i = dc.meals.findIndex(m => m.slot === slot);
        if (!same(i >= 0 ? dc.meals[i] : null, ma)) { conflicts.push(`day${db.day}.${slot}`); continue; }
        if (mb) { if (i >= 0) dc.meals[i] = clone(mb); else dc.meals.push(clone(mb)); } else dc.meals.splice(i, 1);
        if (mb && !c.recipes.some(r => r.id === mb.recipe)) { const r = b.recipes.find(x => x.id === mb.recipe); if (r) c.recipes.push(clone(r)); }
      }
    }
    tidy(c, c.recipes.filter(r => b.recipes.some(x => x.id === r.id)));
    if (same(c.shopping?.length, a.shopping?.length) && !conflicts.length) c.shopping = clone(b.shopping);
  }
  return { state: out, conflicts };
}

/* ---------------- what actually happened to a meal ---------------- */
const planDayNo = date => { const w = new Date(date + 'T12:00:00Z').getUTCDay(); return w === 0 ? 7 : w; };
/** The dish planned for `slot` on `date`, or null. */
export function plannedMeal(S, date, slot) {
  const plan = S?.nutrition?.plan, n = planDayNo(date);
  const m = list(plan?.days).find(d => d.day === n)?.meals?.find(x => x.slot === slot);
  return m ? list(plan.recipes).find(r => r.id === m.recipe) || null : null;
}
/**
 * Records what happened to a meal, the way the app's own buttons do (S.habitLog, S.foodLog):
 *   ate_planned   eaten as planned
 *   skipped       not eaten, not counted
 *   ate_instead   the planned dish is skipped and `items` are what was eaten as that meal
 * A slot with nothing planned (a snack on the side) just gets the items. Asking again replaces what
 * the coach recorded for that meal, so a correction never counts twice. → { undo, detail } or { error }.
 */
export function applyDayLog(s, { date, slot, action, items = [], now = Date.now() }) {
  if (!MEAL_SLOTS.includes(slot)) return { error: `unknown meal slot "${slot}"` };
  const planned = plannedMeal(s, date, slot);
  if ((action === 'ate_planned' || action === 'skipped') && !planned) return { error: `nothing is planned for ${slot} on ${date}` };
  if (action === 'ate_instead' && !items.length) return { error: 'say what they ate: every item needs a name and kcal' };
  if (!['ate_planned', 'skipped', 'ate_instead'].includes(action)) return { error: 'unknown action' };
  s.habitLog = isMap(s.habitLog) ? s.habitLog : {};
  s.foodLog = isMap(s.foodLog) ? s.foodLog : {};
  const was = isMap(s.habitLog[date]) ? s.habitLog[date] : {};
  const meals = new Set(list(was.meals)), skipped = new Set(list(was.skipped));
  const undo = { date, slot, eaten: meals.has(slot), skipped: skipped.has(slot), added: [], hidden: {} };
  for (const [id, e] of Object.entries(s.foodLog)) {
    if (e?.d === date && e.slot === slot && !e.gone) { undo.hidden[id] = clone(e); s.foodLog[id] = { d: e.d, gone: true, _ts: now }; }
  }
  const portion = action === 'ate_planned' ? portionNow(s, date, slot) : null;
  meals.delete(slot); skipped.delete(slot);
  if (action === 'ate_planned') meals.add(slot);
  else if (planned) skipped.add(slot);
  items.forEach((it, k) => {
    const id = 'f' + crypto.randomBytes(5).toString('hex');
    s.foodLog[id] = { ...it, slot, at: now + k, _ts: now + k };
    undo.added.push(id);
  });
  const portions = { ...(isMap(was.portions) ? was.portions : {}) };
  if (portion) portions[slot] = portion; else delete portions[slot];
  s.habitLog[date] = { water: 0, ...was, meals: MEAL_SLOTS.filter(m => meals.has(m)), skipped: MEAL_SLOTS.filter(m => skipped.has(m)), portions, _ts: now };
  return { undo, detail: { t: 'log', date, day: planDayNo(date), slot, action, from: planned?.name || null, items: items.map(i => ({ name: i.name, kcal: i.kcal })) } };
}
/** Puts a meal back as it was before `undo`'s record, and takes out what that record added. */
export function undoDayLog(s, undo, now = Date.now()) {
  s.habitLog = isMap(s.habitLog) ? s.habitLog : {};
  s.foodLog = isMap(s.foodLog) ? s.foodLog : {};
  const was = isMap(s.habitLog[undo.date]) ? s.habitLog[undo.date] : {};
  const meals = new Set(list(was.meals)), skipped = new Set(list(was.skipped));
  meals.delete(undo.slot); skipped.delete(undo.slot);
  if (undo.eaten) meals.add(undo.slot);
  if (undo.skipped) skipped.add(undo.slot);
  s.habitLog[undo.date] = { water: 0, ...was, meals: MEAL_SLOTS.filter(m => meals.has(m)), skipped: MEAL_SLOTS.filter(m => skipped.has(m)), _ts: now };
  for (const id of list(undo.added)) if (s.foodLog[id]) s.foodLog[id] = { d: undo.date, gone: true, _ts: now };
  for (const [id, e] of Object.entries(undo.hidden || {})) s.foodLog[id] = { ...e, _ts: now };
  return s;
}
