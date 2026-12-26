/* afitapp's health coach in the Coach core: the personas and their limits, the nutrition targets,
 * the dietitian's payload, validator and pipeline. */
import { test } from 'node:test';
import assert from 'node:assert/strict';

const { PERSONAS, personaOf, personaBlock, applyCoachLimits, limitsFor, isCoachId } = await import('../coach/core/personas.js');
const { restingEnergy, dailyTargets, ageOn, cleanNutrition, toKg, nutritionReady } = await import('../coach/core/nutrition.js');
const { validateDiet } = await import('../coach/core/validate-diet.js');
const payloadLib = await import('../coach/core/payload.js');
const { runPipeline } = await import('../coach/core/pipeline.js');
const { buildPromptParts } = await import('../coach/core/prompt.js');
const { SCHEMAS } = await import('../coach/core/schemas.js');
const { waitingProposal } = await import('../coach/core/pending.js');

test('one coach: every id, a retired one too, is Alex, and every payload says who answers', () => {
  assert.equal(personaOf('nope').id, 'balanced');
  assert.equal(personaOf(undefined).id, 'balanced');
  assert.deepEqual(Object.keys(PERSONAS), ['balanced']);
  for (const id of ['easy', 'intense', 'wellness']) { assert.equal(personaOf(id).name, 'Alex'); assert.ok(isCoachId(id)); }
  assert.ok(!isCoachId('you') && !isCoachId(null));
  assert.match(personaBlock('easy').rules.join(' '), /Understand what they need first/);
  const S = { unit: 'kg', workouts: [], routines: [], coach: { persona: 'wellness' } };
  assert.equal(payloadLib.build(S, { handle: 'h'.repeat(16), kind: 'review' }).coachStyle.id, 'balanced');
  assert.equal(payloadLib.build({ ...S, coach: {} }, { handle: 'h'.repeat(16), kind: 'create' }).coachStyle.id, 'balanced');
  assert.match(buildPromptParts('review', payloadLib.build(S, { handle: 'h'.repeat(16), kind: 'review' })).system, /`coachStyle`/);
});

test('a beginner\'s plan has its sets, sessions and reps capped, and a lone superset half loses its group', () => {
  const ex = n => Array.from({ length: n }, (_, i) => ({ id: String(1000 + i), sets: 5, mode: 'reps', reps: 5, repsMin: 4, setsMax: 6, ...(i >= 4 ? { sg: 'a' } : {}) }));
  const bundle = { name: 'P', routines: [{ id: 'r1', name: 'A', ex: ex(7) }, { id: 'r2', name: 'B', ex: [{ id: '2000', sets: 2, mode: 'time', sec: 30 }] }] };
  const out = applyCoachLimits(bundle, 'new');
  assert.equal(out.routines[0].ex.length, 5);
  assert.ok(out.routines[0].ex.every(e => e.sets === 3 && e.setsMax === 3 && e.reps === 8 && e.repsMin === 8));
  assert.equal(out.routines[0].ex[4].sg, undefined);
  assert.deepEqual(out.routines[1].ex[0], { id: '2000', sets: 2, mode: 'time', sec: 30 });
  assert.equal(bundle.routines[0].ex.length, 7);
  assert.deepEqual(applyCoachLimits(bundle, 'returning'), out);
  assert.equal(applyCoachLimits(bundle, 'regular'), bundle);
  assert.equal(limitsFor(undefined), null);
});

test('nutrition: resting energy, targets by goal, floors and water', () => {
  assert.equal(Math.round(restingEnergy({ sex: 'male', kg: 80, cm: 180, age: 30 })), 1780);
  assert.equal(Math.round(restingEnergy({ sex: 'female', kg: 60, cm: 165, age: 30 })), 1320);
  assert.equal(restingEnergy({ sex: 'male', kg: 80, cm: null, age: 30 }), null);
  const keep = dailyTargets({ sex: 'male', kg: 80, cm: 180, age: 30, activity: 'moderate', goal: 'maintain', trainingDays: 3 });
  assert.equal(keep.kcal, 2760);
  assert.equal(keep.protein, 128);
  assert.ok(keep.fat >= 48);
  // About 1 ml per kcal used, 80% of it from drinks: 2,760 kcal → 2.2 l on a rest day.
  assert.equal(keep.waterMl, 2200);
  assert.ok(Math.abs(keep.protein * 4 + keep.fat * 9 + keep.carbs * 4 - keep.kcal) < 20);
  const lose = dailyTargets({ sex: 'female', kg: 55, cm: 160, age: 60, activity: 'sedentary', goal: 'lose' });
  assert.ok(lose.kcal >= 1200 && lose.kcal >= lose.rest - 10);
  assert.equal(lose.waterMl, 1500); // never below 1.5 l
  assert.ok(dailyTargets({ sex: 'male', kg: 80, cm: 180, age: 30, goal: 'gain' }).kcal > dailyTargets({ sex: 'male', kg: 80, cm: 180, age: 30 }).kcal);
  assert.equal(ageOn(1990, '2026-11-11'), 36);
  assert.equal(ageOn(2030, '2026-11-11'), null);
  assert.equal(Math.round(toKg(176.4, 'lb')), 80);
});

test('nutrition: a profile is bounded and allergies are a short list', () => {
  const n = cleanNutrition({ sex: 'female', birthYear: 1991, heightCm: 168, activity: 'nope', goal: 'lose', diet: 'vegan', allergies: 'peanuts, shellfish,,', mealsPerDay: 9, wake: '6am', extra: 'x' });
  assert.deepEqual(n.allergies, ['peanuts', 'shellfish']);
  assert.equal(n.activity, 'light');
  assert.equal(n.mealsPerDay, 5);   // out of range: the default, 3 meals and 2 snacks
  assert.equal(n.wake, '07:00');
  assert.equal('extra' in n, false);
  assert.equal(nutritionReady(n), true);
  assert.equal(nutritionReady(cleanNutrition({})), false);
});

const S = {
  unit: 'kg', country: 'TR', workouts: [], routines: [], week: { 1: 'r1', 3: ['r2'], 5: 'r1' },
  bodyweight: [{ d: '2026-11-01', w: 83 }, { d: '2026-11-10', w: 82 }], targetW: 78,
  coach: { persona: 'easy' },
  nutrition: { profile: { sex: 'male', birthYear: 1990, heightCm: 180, activity: 'moderate', goal: 'lose', diet: 'halal', allergies: ['peanut'], mealsPerDay: 3 } }
};

test('the dietitian’s payload: targets, country and training days, no birth year and no plan', () => {
  const p = payloadLib.build(S, { handle: 'h'.repeat(16), kind: 'diet', note: 'more soups' });
  assert.equal(p.task, 'diet');
  assert.equal(p.country, 'TR');
  assert.deepEqual(p.training, { days: [1, 3, 5], perWeek: 3 });
  assert.equal(p.nutrition.age, 36);
  assert.equal('birthYear' in p.nutrition, false);
  assert.ok(p.targets.kcal > 1500);
  assert.equal(p.bodyweight.kg, 82);
  assert.equal(p.userNote, 'more soups');
  assert.equal(p.plan, undefined);
  assert.equal(p.library, undefined);
  const parts = buildPromptParts('diet', p);
  assert.match(parts.system, /# Task: a week of meals/);
});

const recipe = (id, kcal, items = ['oats', 'milk']) => ({ id, name: 'Dish ' + id, minutes: 10, kcal, protein: 30, carbs: 50, fat: 15, ingredients: items.map(item => ({ item, qty: '100 g' })), steps: ['Cook it.'] });
const week = (kcalEach = 700) => ({
  coach_contract: 1, opengym_diet: 1, name: 'Week', summary: 'Simple.',
  recipes: [recipe('m1', kcalEach), recipe('m2', kcalEach), recipe('m3', kcalEach)],
  days: Array.from({ length: 7 }, (_, i) => ({ day: i + 1, meals: [{ slot: 'dinner', recipe: 'm3' }, { slot: 'breakfast', recipe: 'm1' }, { slot: 'lunch', recipe: 'm2' }] })),
  habits: [{ title: 'Water', why: 'Because.' }], waterTimes: ['08:00', '25:00', '10:00'], shopping: [{ item: 'oats', qty: '1 kg' }]
});

test('the dietitian’s answer: seven days, known recipes, meals in order, the target kept', () => {
  const ok = validateDiet(week(), { allergies: [], kcal: 2100 });
  assert.equal(ok.ok, true, (ok.errors || []).join('; '));
  assert.deepEqual(ok.proposal.diet.days[0].meals.map(m => m.slot), ['breakfast', 'lunch', 'dinner']);
  assert.equal(ok.proposal.diet.days[0].kcal, 2100);
  assert.deepEqual(ok.proposal.diet.waterTimes, ['08:00', '10:00']);
  const bad = week(); bad.days = bad.days.slice(0, 6); bad.days[0].meals[0].recipe = 'zz';
  const r = validateDiet(bad, { kcal: 2100 });
  assert.equal(r.ok, false);
  assert.ok(r.errors.some(e => /all 7 days/.test(e)));
  assert.ok(r.errors.some(e => /"zz"/.test(e)));
  assert.ok(validateDiet(week(300), { kcal: 2100 }).errors.some(e => /adds up to 900 kcal/.test(e)));
});

test('an allergen in any recipe sends the week back', () => {
  const w = week(); w.recipes[1].ingredients.push({ item: 'Peanut butter', qty: '20 g' });
  const r = validateDiet(w, { allergies: ['peanuts'], kcal: 2100 });
  assert.equal(r.ok, false);
  assert.match(r.errors[0], /recipe m2 .* "peanut"/);
});

test('the diet pipeline: rules and schema go out, a valid week comes back, a plan still waiting survives it', async () => {
  const payload = payloadLib.build(S, { handle: 'h'.repeat(16), kind: 'diet' });
  const calls = [];
  const kcal = Math.round(payload.targets.kcal / 3);
  const adapter = { spawns: false, async invoke(req) { calls.push(req); return { code: 0, text: JSON.stringify(week(kcal)) }; } };
  const r = await runPipeline({ adapter, cfg: {}, kind: 'diet', payload });
  assert.equal(r.ok, true, JSON.stringify(r.errors));
  assert.equal(calls[0].schema, SCHEMAS.diet);
  assert.equal(r.result.diet.recipes.length, 3);
  const plan = { id: 'p1', kind: 'create', bundle: {}, expiresAt: Date.now() + 1e6 };
  assert.equal(waitingProposal({ id: 'd1', kind: 'diet', diet: r.result.diet, prev: plan }), plan);
});

test('the Coach’s “today” is the person’s own date, from the time zone the app keeps', () => {
  const now = Date.parse('2026-11-12T22:30:00Z');
  assert.equal(payloadLib.build({ ...S, tz: 'Europe/Istanbul' }, { handle: 'h'.repeat(16), kind: 'diet', now }).meta.today, '2026-11-13');
  assert.equal(payloadLib.build({ ...S, tz: 'America/New_York' }, { handle: 'h'.repeat(16), kind: 'diet', now }).meta.today, '2026-11-12');
  assert.equal(payloadLib.build({ ...S, tz: 'Not/AZone' }, { handle: 'h'.repeat(16), kind: 'diet', now }).meta.today, '2026-11-12');
});

test('water: training adds about 0.5 l an hour, drinks count as fluid', async () => {
  const { trainingWaterFor, drinksMlOf, drinkWaterFor } = await import('../coach/core/nutrition.js');
  assert.equal(trainingWaterFor(60), 500);
  assert.equal(trainingWaterFor(90), 750);
  assert.equal(trainingWaterFor(0), 0);
  assert.equal(trainingWaterFor(600), 2000);
  assert.equal(drinkWaterFor(6000), 4000);
  assert.equal(drinksMlOf({ espresso: 2, tea: 1 }), 260);
});
