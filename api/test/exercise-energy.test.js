/* The calorie and starting-load calculator (core/exercise-energy.js), and where it reaches: the
 * plan validator fills a starting weight for a lift someone has never logged, and the chat agent
 * answers "what do I start with" from it. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { tempData, sampleState } from './helpers.mjs';

tempData();
const E = await import('../coach/core/exercise-energy.js');
const { LIBRARY, LIB_BY_ID } = await import('../coach/core/library.js');
const { validatePlan } = await import('../coach/core/validate.js');
const payload = await import('../coach/core/payload.js');
const { handleFor } = await import('../coach/handle.js');
const { runTool, permissionsOf } = await import('../agent/tools.js');

const row = name => LIBRARY.find(e => e.n === name);
const BENCH = row('barbell bench press'), CURL = row('dumbbell biceps curl'), PUSHUP = row('push-up');
const BIKE = LIBRARY.find(e => e.eq === 'stationary bike'), PULLDOWN = row('cable pulldown');

test('kcal per minute is MET × 3.5 × kg / 200', () => {
  assert.equal(E.kcalPerMin(5, 80), 7);
  assert.equal(E.kcalPerMin(3.5, 100), 6.125);
});

test('a lift, a body-weight move and a machine are told apart', () => {
  assert.deepEqual([E.describe(BENCH).kind, E.describe(BENCH).load, E.describe(BENCH).pattern], ['lift', 'barbell', 'press_h']);
  assert.deepEqual([E.describe(CURL).load, E.describe(CURL).pattern], ['dumbbell', 'curl']);
  assert.equal(E.describe(PUSHUP).kind, 'body');
  assert.deepEqual([E.describe(BIKE).kind, E.describe(BIKE).load], ['cardio', 'bike']);
  assert.equal(E.describe(PULLDOWN).load, 'stack');
  assert.equal(E.describe(row('assisted pull-up')).load, 'assist');
  assert.equal(E.patternOf(row('dumbbell one arm upright row')), 'raise');
  assert.equal(E.describe(null), null);
});

test('a heavier body burns more, and so does a heavier load, boundedly', () => {
  const light = E.exerciseKcal(BENCH, { bodyKg: 60, sets: 10, reps: 20 });
  const heavy = E.exerciseKcal(BENCH, { bodyKg: 90, sets: 10, reps: 20 });
  assert.ok(heavy.kcal > light.kcal);
  assert.ok(Math.abs(heavy.kcal / light.kcal - 1.5) < 0.05, 'linear in body weight');
  const start = E.exerciseKcal(BENCH, { bodyKg: 80, sets: 3, reps: 10, weight: 25 });
  const loaded = E.exerciseKcal(BENCH, { bodyKg: 80, sets: 3, reps: 10, weight: 80 });
  const absurd = E.exerciseKcal(BENCH, { bodyKg: 80, sets: 3, reps: 10, weight: 900 });
  assert.ok(loaded.kcal > start.kcal);
  assert.ok(absurd.kcal <= start.kcal * 1.36 / 0.99, 'the load factor is capped');
  assert.ok(light.low < light.kcal && light.kcal < light.high);
  assert.equal(E.exerciseKcal(BENCH, {}), null, 'no body weight, no number');
});

test('cardio follows the ACSM equations when the machine says how hard', () => {
  // 80 kg at 100 W: VO2 = 7 + 10.8 × 100 / 80 = 20.5 ml/kg/min, 5.86 MET, 30 min ≈ 246 kcal.
  const bike = E.exerciseKcal(BIKE, { bodyKg: 80, min: 30, watts: 100 });
  assert.equal(bike.met, 5.9);
  assert.ok(Math.abs(bike.kcal - 246) <= 1);
  assert.match(bike.basis, /ACSM cycling/);
  const harder = E.exerciseKcal(BIKE, { bodyKg: 80, min: 30, watts: 200 });
  assert.ok(harder.kcal > bike.kcal * 1.5);
  // 10 km/h is a run: 3.5 + 0.2 × 166.7 = 36.8 ml/kg/min, 10.5 MET.
  assert.equal(E.exerciseKcal(row('run'), { bodyKg: 70, min: 30, speed: 10 }).met, 10.5);
  // A carried load is weight moved.
  const vest = E.exerciseKcal(PUSHUP, { bodyKg: 80, sets: 3, reps: 10, weight: 10 });
  assert.ok(vest.kcal > E.exerciseKcal(PUSHUP, { bodyKg: 80, sets: 3, reps: 10 }).kcal);
});

test('starting loads scale with the body, the sex and the experience, and land on real weights', () => {
  const man = E.startingLoad(BENCH, { bodyKg: 80, sex: 'male' });
  assert.equal(man.weight, 25);                      // 0.5 × 80 × 0.65 = 26 → bar + 2.5 a side
  assert.deepEqual([man.bar, man.perSide], [20, 2.5]);
  const woman = E.startingLoad(BENCH, { bodyKg: 60, sex: 'female' });
  assert.equal(woman.weight, 20);                    // below the bar: the empty bar
  assert.match(woman.note, /empty bar/);
  const regular = E.startingLoad(BENCH, { bodyKg: 80, sex: 'male', experience: 'regular' });
  assert.ok(regular.weight > man.weight);
  const curl = E.startingLoad(CURL, { bodyKg: 80, sex: 'male' });
  assert.equal(curl.each, true);
  assert.equal(curl.weight, 5);
  // Only the dumbbells they own: none at or under the target means the lightest.
  assert.equal(E.startingLoad(CURL, { bodyKg: 80, sex: 'male', gym: { dumbbells: [4, 8, 12] } }).weight, 4);
  assert.equal(E.startingLoad(CURL, { bodyKg: 80, sex: 'male', gym: { dumbbells: [10, 12] } }).weight, 10);
  // In pounds: the 45 lb bar and pounds plates.
  const lb = E.startingLoad(BENCH, { bodyKg: 80, sex: 'male', unit: 'lb' });
  assert.deepEqual([lb.weight, lb.unit, lb.bar], [55, 'lb', 45]);
  // Their own estimated max wins over the standard.
  // 100 / (1 + 13/30) = 69.8, rounded down to what the plates make.
  assert.equal(E.startingLoad(BENCH, { bodyKg: 80, e1rm: 100, reps: 10 }).weight, 67.5);
  assert.equal(E.startingLoad(PUSHUP, { bodyKg: 80 }).weight, null);
  assert.equal(E.startingLoad(BIKE, { bodyKg: 80, sex: 'male' }).watts, 80);
  assert.equal(E.startingLoad(PULLDOWN, { bodyKg: 80, sex: 'male' }).weight % 5, 0, 'a machine in 5 kg steps');
  assert.equal(E.startingLoad(BENCH, {}).weight, null, 'no body weight: advice, no number');
});

test('the bar is loaded with pairs of the plates there are, rounded down', () => {
  assert.deepEqual(E.barTotal(57, 20, [20, 10, 5, 2.5, 1.25]), { total: 57.5 - 2.5, perSide: 17.5 });
  assert.deepEqual(E.barTotal(39, 20, [10, 5]), { total: 30, perSide: 5 });
});

test('names find the plain version first', () => {
  assert.equal(E.findExercises('bench press', LIBRARY, 1)[0].n, 'barbell bench press');
  assert.equal(E.findExercises('dumbbell curl', LIBRARY, 1)[0].n, 'dumbbell biceps curl');
  assert.equal(E.findExercises('leg press', LIBRARY, 1)[0].n.includes('leg press'), true);
  assert.equal(E.findExercises(BENCH.id, LIBRARY)[0], BENCH);
  assert.deepEqual(E.findExercises('', LIBRARY), []);
});

test('a new plan starts a never-logged lift from the calculator, and keeps the history cap', () => {
  const plan = { routines: [{ name: 'A', ex: [
    { id: BENCH.id, sets: 3, reps: 10, weight: 60 },   // invented by the model: dropped, then filled
    { id: CURL.id, sets: 3, reps: 10 },
    { id: PUSHUP.id, sets: 3, reps: 10 },
  ] }] };
  const ctx = { equipment: [], offered: new Set(), start: { bodyKg: 80, unit: 'kg', gym: { dumbbells: [2, 4, 6, 8] } } };
  const r = validatePlan(plan, ctx);
  assert.equal(r.ok, true);
  const [bench, curl, push] = r.bundle.routines[0].ex;
  assert.equal(bench.weight, 20, 'unknown sex takes the middle: 0.5 × 80 × 0.775 × 0.65 ≈ 20');
  assert.equal(curl.weight, 4);
  assert.equal(push.weight, undefined, 'body weight carries none');
  // Something they have lifted keeps its cap and is not refilled.
  const capped = validatePlan(plan, { ...ctx, workingWeights: [{ id: BENCH.id, best: 40 }] });
  assert.equal(capped.bundle.routines[0].ex[0].weight, 40);
  // Without a body weight nothing is filled, as before.
  assert.equal(validatePlan(plan, { equipment: [], offered: new Set() }).bundle.routines[0].ex[1].weight, undefined);
});

test('the create payload carries the latest weigh-in in kg', () => {
  const S = sampleState();
  S.unit = 'lb';
  S.bodyweight = [{ d: '2026-11-01', w: 200 }, { d: '2026-11-10', w: 176.4 }];
  const p = payload.build(S, { handle: handleFor('u1'), kind: 'create' });
  assert.equal(p.bodyweight.kg, 80);
});

test('the agent works out numbers from the synced state, and asks when it may not see the weight', async () => {
  const S = { unit: 'kg', bodyweight: [{ d: '2026-11-01', w: 80 }], nutrition: { profile: { sex: 'male' } }, dumbbells: { kg: { weights: [2, 4, 6, 8, 10] } }, workouts: [] };
  const r = await runTool('exercise_numbers', { exercise: 'dumbbell curl', sets: 3, reps: 10 }, { S, perms: permissionsOf({ health: true }) });
  assert.equal(r.id, CURL.id);
  assert.equal(r.start.weight, 4);
  assert.ok(r.calories.kcal > 0);
  const hidden = await runTool('exercise_numbers', { exercise: 'dumbbell curl' }, { S, perms: permissionsOf({}) });
  assert.equal(hidden.start.weight, null);
  assert.ok(hidden.calories.missing);
  const told = await runTool('exercise_numbers', { exercise: 'dumbbell curl', bodyWeight: 80 }, { S, perms: permissionsOf({}) });
  assert.ok(told.calories.kcal > 0);
  // Their own sets beat the standard.
  S.workouts = [{ d: new Date().toISOString().slice(0, 10), entries: [{ id: CURL.id, sets: [{ done: true, w: 12, r: 10 }] }] }];
  const own = await runTool('exercise_numbers', { exercise: CURL.id, reps: 10 }, { S, perms: permissionsOf({ health: true }) });
  assert.equal(own.start.from, 'their own logged sets');
  assert.equal(own.start.weight, 10);
  assert.ok((await runTool('exercise_numbers', { exercise: 'zzzz qqq' }, { S, perms: permissionsOf({}) })).error);
});

test('the agent reads what the person thought of exercises', async () => {
  const S = { exFeedback: { [CURL.id]: { v: -1, c: 'hurts my elbow', _ts: 2 }, [BENCH.id]: { v: 1, _ts: 3 }, '9999': { v: 0, c: '', _ts: 4 } } };
  const r = await runTool('exercise_feedback', {}, { S, perms: permissionsOf({}) });
  assert.deepEqual(r.feedback.map(f => [f.id, f.rating]), [[BENCH.id, 'up'], [CURL.id, 'down']]);
  assert.equal(r.feedback[1].comment, 'hurts my elbow');
  assert.ok(LIB_BY_ID.has(CURL.id));
});

test('the lifts someone logged say how strong they are, and unlogged lifts start from that', () => {
  const who = { bodyKg: 80, sex: 'male' };
  const SQUAT = row('barbell full squat'), INCLINE = row('dumbbell incline bench press');
  // The standards: bench 0.5 × 80 = 40, squat 0.75 × 80 = 60, one dumbbell of a curl 0.2 × 80 × 0.55.
  assert.equal(E.standardMax(BENCH, who), 40);
  assert.equal(E.standardMax(SQUAT, who), 60);
  assert.ok(Math.abs(E.standardMax(CURL, who) - 8.8) < 1e-9);
  assert.equal(E.standardMax(PUSHUP, who), null, 'no load of its own');
  assert.equal(E.standardMax(BENCH, {}), null, 'no body weight');
  // A 100 kg bench is 2.5 times the standard; nothing logged for the legs: 80 % of that.
  assert.deepEqual(E.strengthLevel([{ row: BENCH, e1rm: 100 }], who), { upper: 2.5, lower: 2 });
  // The middle of several, each side on its own, held between 0.5 and 4.
  assert.deepEqual(E.strengthLevel([{ row: BENCH, e1rm: 60 }, { row: CURL, e1rm: 17.6 }, { row: SQUAT, e1rm: 60 }], who), { upper: 1.75, lower: 1 });
  assert.deepEqual(E.strengthLevel([{ row: BENCH, e1rm: 1000 }, { row: SQUAT, e1rm: 1 }], who), { upper: 4, lower: 0.5 });
  assert.equal(E.strengthLevel([{ row: PUSHUP, e1rm: 50 }, { row: BENCH, e1rm: 0 }], who), null);
  assert.equal(E.strengthLevel([], who), null);
  // The incline press they never logged: a beginner's 8 kg, or 22 kg for someone 2.5 times that.
  assert.equal(E.startingLoad(INCLINE, who).weight, 8);
  assert.equal(E.startingLoad(INCLINE, { ...who, level: { upper: 2.5, lower: 2 } }).weight, 22);
  // Their own sets on the lift itself still win over the level.
  assert.equal(E.startingLoad(BENCH, { ...who, e1rm: 100, level: { upper: 1, lower: 1 } }).weight, 67.5);
});

test('a set\'s short rest is part of the exercise, a long rest is standing about, and a session adds up', () => {
  const who = { bodyKg: 80, sex: 'male' };
  // 3 × 10 at the starting weight: 1.5 min of work. The bench press's 6 MET is 5.1 at a beginner's
  // weight (7.14 kcal a minute). With 60 s rests all 3.5 min count at it; with 180 s rests the
  // extra 4 min are 1.5 MET (2.1 a minute).
  const short = E.exerciseKcal(BENCH, { ...who, sets: 3, reps: 10, rest: 60, weight: 25 });
  const long = E.exerciseKcal(BENCH, { ...who, sets: 3, reps: 10, rest: 180, weight: 25 });
  assert.deepEqual([short.minutes, short.met, short.kcal], [3.5, 5.1, 25]);
  assert.deepEqual([long.minutes, long.kcal], [7.5, 33]);
  assert.equal(E.exerciseKcal(BENCH, { ...who, sets: 3, reps: 10, weight: 50 }).met, 6, 'the MET as given at twice the start');
  assert.equal(E.exerciseKcal(BENCH, { ...who, sets: 3, reps: 10, weight: 300 }).met, 6.9, 'and 1.15 times it at most');
  // Minutes without reps are continuous work, on any exercise.
  assert.equal(E.exerciseKcal(row('kettlebell swing'), { ...who, min: 10 }).minutes, 10);

  const set = (w, r) => ({ w, r, done: true });
  const rowOf = id => LIB_BY_ID.get(id);
  const W = { start: 0, end: 30 * 60000, entries: [
    { id: BENCH.id, target: { restSec: 60 }, sets: [set(25, 10), set(25, 10), set(25, 10), { w: 25, r: 10, done: false }] },
    { id: PUSHUP.id, sets: [] },
  ] };
  const e = E.workoutKcal(W, { ...who, rowOf });
  assert.deepEqual(e.ex, [25, 0]);
  // 3.5 min accounted for, 26.5 more in the gym at 1.5 MET: 25 + 26.5 × 2.1 = 81.
  assert.deepEqual([e.kcal, e.minutes, e.kg], [81, 30, 80]);
  // No clock on it: just the sets. Shorter than its sets and rests: taken down, by a quarter at most.
  assert.equal(E.workoutKcal({ entries: W.entries }, { ...who, rowOf }).kcal, 25);
  assert.equal(E.workoutKcal({ ...W, end: 3 * 60000 }, { ...who, rowOf }).kcal, 21);
  assert.equal(E.workoutKcal({ ...W, end: 60000 }, { ...who, rowOf }).kcal, 25, 'a minute is no session length to go by');
  assert.equal(E.workoutKcal(W, { rowOf }), null);
  assert.equal(E.workoutKcal(null, who), null);
});
