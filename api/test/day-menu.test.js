import test from 'node:test';
import assert from 'node:assert/strict';
import { dayMenu, mealTimesOn, mealReminderText, portionNow, proteinFor, snackFor } from '../coach/core/day-menu.js';
import { habitSchedule } from '../coach/core/habits.js';
import { applyDayLog } from '../agent/diet-ops.js';
import { validateDiet } from '../coach/core/validate-diet.js';

const D = '2026-11-25';   // a Wednesday: day 3
const plan = {
  recipes: [
    { id: 'b', name: 'Oats', kcal: 400, protein: 20, carbs: 60, fat: 10, portion: '1 bowl' },
    { id: 'l', name: 'Chicken and rice', kcal: 600, protein: 45, carbs: 70, fat: 15, portion: '1 palm of chicken, 1 fist of rice' },
    { id: 's', name: 'Almonds', kcal: 180, protein: 6, carbs: 6, fat: 15, portion: '1 small handful (30 g)' },
    { id: 'd', name: 'Fish and salad', kcal: 600, protein: 40, carbs: 30, fat: 25 },
  ],
  days: [3].map(day => ({ day, meals: [{ slot: 'breakfast', recipe: 'b', servings: 1 }, { slot: 'lunch', recipe: 'l', servings: 1 }, { slot: 'snack2', recipe: 's', servings: 1 }, { slot: 'dinner', recipe: 'd', servings: 1 }] })),
};
const S = (log = {}, food = {}, profile = {}) => ({ nutrition: { plan, profile: { wake: '07:00', wakeWeekend: '09:00', weekend: [0, 6], ...profile } }, habitLog: { [D]: log }, foodLog: food });

test('a day as planned stays as planned, starting with water at the wake-up time', () => {
  const m = dayMenu(S(), D, { now: '07:30' });
  assert.equal(m.wake.at, '07:00'); assert.equal(m.wake.done, false);
  assert.deepEqual(m.meals.map(x => [x.slot, x.at, x.servings]), [['breakfast', '08:00', 1], ['lunch', '13:00', 1], ['snack2', '16:30', 1], ['dinner', '19:30', 1]]);
  assert.deepEqual(m.changes, []); assert.equal(m.replanned, false);
  assert.deepEqual(m.goal, { kcal: 1780, protein: 111 });
  assert.equal(m.meals[2].portion, '1 small handful (30 g)');
});

test('breakfast skipped: the protein goes to dinner and the main meals grow', () => {
  const m = dayMenu(S({ skipped: ['breakfast'] }), D, { now: '10:00' });
  const add = m.changes.find(c => c.t === 'add');
  assert.equal(add.slot, 'dinner'); assert.equal(add.addon, 'chicken');
  assert.equal(m.meals.find(x => x.slot === 'dinner').addon.id, 'chicken');
  assert.ok(m.changes.some(c => c.t === 'scale' && c.why === 'more'));
  const ahead = m.meals.filter(x => x.state === 'open');
  assert.ok(ahead.every(x => x.servings >= 1 && x.servings <= 1.5 && (x.servings * 4) % 1 === 0));
  const planned = ahead.reduce((a, x) => a + x.kcal + (x.addon ? x.addon.kcal * x.addon.servings : 0), 0);
  assert.ok(Math.abs(planned - 1780) <= 150, String(planned));
});

test('something big eaten instead: the snack is cancelled first, then dinner gets smaller', () => {
  const m = dayMenu(S({ meals: ['breakfast'] }, { a: { d: D, name: 'Lahmacun and ayran', kcal: 1300, protein: 45, slot: 'lunch' } }, {}), D, { now: '14:00' });
  // lunch was not marked: it is past its time only after 14:00 + 60, so it still counts as ahead
  const s2 = dayMenu(S({ meals: ['breakfast'], skipped: ['lunch'] }, { a: { d: D, name: 'Lahmacun and ayran', kcal: 1300, protein: 45, slot: 'lunch' } }), D, { now: '14:00' });
  assert.deepEqual(s2.changes.filter(c => c.t === 'cancel').map(c => [c.slot, c.why]), [['snack2', 'enough']]);
  assert.ok(s2.meals.find(x => x.slot === 'snack2').cancelled);
  const dinner = s2.meals.find(x => x.slot === 'dinner');
  assert.ok(dinner.servings < 1 && dinner.servings >= 0.5);
  // A smaller dinner would leave the day short of protein: lean protein goes back in.
  assert.equal(dinner.addon?.id, 'fish');
  assert.ok(s2.changes.some(c => c.t === 'add' && c.addon === 'fish'));
  assert.ok(m.replanned);
});

test('the last meal is 3 hours before bed: a late dinner moves earlier, a late one after it is cancelled', () => {
  const late = { meals: { on: true, times: { dinner: '21:30' } } };
  const base = S();
  base.nutrition.reminders = late;
  const noon = dayMenu(base, D, { now: '12:00' });
  assert.equal(noon.lastMeal, '20:00');
  assert.deepEqual(noon.changes.find(c => c.t === 'move'), { t: 'move', slot: 'dinner', from: '21:30', to: '20:00', why: 'late' });
  const night = dayMenu(base, D, { now: '20:30' });
  assert.equal(night.meals.find(x => x.slot === 'dinner').cancelled, 'late');
  const bite = night.changes.find(c => c.t === 'snack');
  assert.equal(bite.why, 'light'); assert.equal(bite.at, null);
  assert.ok(['yogurt', 'eggs', 'milk'].includes(bite.snack));
  assert.equal(mealReminderText(base, D, 'dinner', 'Fish', '20:30'), null);
});

test('meals past their time and not marked count as eaten, and change nothing', () => {
  const m = dayMenu(S(), D, { now: '15:00' });
  assert.ok(m.meals.find(x => x.slot === 'breakfast').past);
  assert.equal(m.eaten.kcal, 1000);
  assert.deepEqual(m.changes, []);
});

test('the added protein fits the diet and the allergies', () => {
  assert.equal(proteinFor({ nutrition: { profile: { diet: 'vegan' } } }).id, 'tofu');
  assert.equal(proteinFor({ nutrition: { profile: { diet: 'pescatarian', allergies: ['fish'] } } }).id, 'eggs');
  assert.equal(proteinFor({ nutrition: { profile: { diet: 'vegetarian', allergies: ['egg', 'milk', 'soy'] } } }).id, 'lentils');
  const nutsFree = snackFor({ nutrition: { profile: { allergies: ['nuts'], diet: 'vegan' } } }, 180);
  assert.ok(!['nuts', 'yogurt', 'eggs', 'milk'].includes(nutsFree.snack.id));
});

test('a meal keeps the portion it was eaten at', () => {
  const lunch = portionNow(S({ skipped: ['breakfast'] }), D, 'lunch', '10:00');
  assert.ok(lunch > 1);
  const m = dayMenu(S({ skipped: ['breakfast'], meals: ['lunch'], portions: { lunch } }), D, { now: '13:30' });
  assert.equal(m.meals.find(x => x.slot === 'lunch').servings, lunch);
});

test('a later weekend wake-up moves the morning, and the menu sets the reminders', () => {
  const sat = '2026-11-28';
  assert.equal(mealTimesOn(S(), sat).breakfast, '10:00');
  assert.equal(mealTimesOn(S(), sat).lunch, '13:00');
  const r = habitSchedule({ ...S(), nutrition: { ...S().nutrition, reminders: { water: { on: true, every: 120 }, meals: { on: true } } } }, 3);
  assert.equal(r.times[0].at, '07:00'); assert.equal(r.times[0].wake, true);
  assert.deepEqual(r.times.filter(x => x.kind === 'meal').map(x => x.slot), ['breakfast', 'lunch', 'snack2', 'dinner']);
});

test('the coach recording a planned meal keeps today\'s portion', () => {
  const s = S({ skipped: ['breakfast'] });
  const want = portionNow(s, D, 'lunch');
  const r = applyDayLog(s, { date: D, slot: 'lunch', action: 'ate_planned', now: 5 });
  assert.ok(!r.error);
  assert.equal(s.habitLog[D].portions.lunch, want);
  assert.ok(want > 1);
});

test('the dietitian\'s portion in everyday measures is kept', () => {
  const r = validateDiet({ name: 'w', recipes: [{ id: 'm1', name: 'Nuts', kcal: 180, protein: 6, carbs: 6, fat: 15, portion: '1 small handful (30 g)', ingredients: [{ item: 'almonds', qty: '30 g' }], steps: ['Eat'] }],
    days: [1, 2, 3, 4, 5, 6, 7].map(day => ({ day, meals: [{ slot: 'breakfast', recipe: 'm1', servings: 1 }] })) }, { allergies: [], kcal: null, mealsPerDay: 1 });
  const recipe = r.proposal?.diet?.recipes?.[0] || null;
  assert.ok(recipe, JSON.stringify(r.errors || []));
  assert.equal(recipe.portion, '1 small handful (30 g)');
});

test('six meals a day add a light snack before bed, allowed up to an hour before it', async () => {
  const { slotsFor } = await import('../coach/core/habits.js');
  const { cleanNutrition } = await import('../coach/core/nutrition.js');
  assert.deepEqual(slotsFor(6), ['breakfast', 'snack1', 'lunch', 'snack2', 'dinner', 'snack3']);
  assert.deepEqual(slotsFor(5), ['breakfast', 'snack1', 'lunch', 'snack2', 'dinner']);
  assert.equal(cleanNutrition({}).mealsPerDay, 5);
  assert.equal(cleanNutrition({ mealsPerDay: 6 }).mealsPerDay, 6);
  const p6 = { recipes: [...plan.recipes, { id: 'k', name: 'Kefir', kcal: 120, protein: 7, portion: '1 glass of kefir' }],
    days: [{ day: 3, meals: [...plan.days[0].meals, { slot: 'snack3', recipe: 'k', servings: 1 }] }] };
  const base = { nutrition: { plan: p6, profile: { wake: '07:00', sleep: '23:00' } }, habitLog: {}, foodLog: {} };
  const m = dayMenu(base, D, { now: '12:00' });
  assert.equal(m.meals.at(-1).slot, 'snack3');
  assert.equal(m.meals.at(-1).at, '21:30');          // 23:00 bed: allowed until 22:00, after the 20:00 last meal
  assert.deepEqual(m.changes, []);
  const early = { ...base, nutrition: { ...base.nutrition, profile: { wake: '06:00', sleep: '22:00' } } };
  const e = dayMenu(early, D, { now: '12:00' });
  assert.deepEqual(e.changes.find(c => c.slot === 'snack3'), { t: 'move', slot: 'snack3', from: '21:30', to: '21:00', why: 'late' });
});

test('the snacks the day suggests are written the dietitian way', async () => {
  const { SNACKS } = await import('../coach/core/day-menu.js');
  assert.ok(SNACKS.some(s => s.portion === '10 almonds'));
  assert.ok(SNACKS.some(s => s.portion === '1 glass of kefir and 6 almonds'));
  assert.ok(SNACKS.every(s => s.kcal <= 200));
});
