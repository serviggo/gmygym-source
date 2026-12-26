/* What the coach agent reads back day by day (agent/tools.js get_day_log): the workouts with the
 * calories they burned, the food eaten against the day's target, water and weight, each behind
 * the person's own switch. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { runTool, permissionsOf, burnedOf } from '../agent/tools.js';

const set = (w, r) => ({ w, r, done: true });
const workout = (d, extra = {}) => ({
  id: 'w' + d, d, name: 'Chest', start: Date.parse(d + 'T17:00:00Z'), end: Date.parse(d + 'T17:40:00Z'),
  entries: [{ id: '0025', target: { restSec: 120 }, sets: [set(60, 8), set(60, 8), set(60, 6), { w: 60, r: 8, done: false }] }, { id: '0685', sets: [{ min: 10, speed: 9, done: true }] }], ...extra,
});
const S = {
  unit: 'kg', tz: 'UTC', bodyweight: [{ d: '2026-11-05', w: 80 }, { d: '2026-11-11', w: 79.5 }], nutrition: { profile: { sex: 'male' } },
  workouts: [workout('2026-11-10'), workout('2026-11-12', { energy: { kcal: 333, minutes: 40, kg: 79.5, ex: [100, 200] } })],
  foodLog: { f1: { d: '2026-11-10', name: 'Köfte', kcal: 520, protein: 30, carbs: 20, fat: 35 }, f2: { d: '2026-11-11', name: 'Pilav', kcal: 300, protein: 6, carbs: 60, fat: 4 }, f3: { d: '2026-11-11', name: 'gone', kcal: 999, gone: true } },
  habitLog: { '2026-11-10': { water: 1500, meals: [], kcalTarget: 2200 } },
};
const ALL = permissionsOf({ health: true, nutrition: true });
const log = (args, perms = ALL, state = S) => runTool('get_day_log', args, { S: state, perms });

test('each day holds what was trained, burned, eaten and weighed', async () => {
  const r = await log({ from: '2026-11-08', to: '2026-11-12' });
  assert.deepEqual(r.days.map(d => d.date), ['2026-11-10', '2026-11-11', '2026-11-12']);
  const [a, b, c] = r.days;
  assert.equal(a.training.workouts[0].name, 'Chest');
  assert.equal(a.training.minutes, 40);
  assert.deepEqual(a.training.workouts[0].exercises.map(e => e.sets), ['8, 8, 6 at 60', '10 min at 9'], 'only the sets that were done');
  assert.ok(a.training.kcalBurned > 100 && a.training.kcalBurned < 400, String(a.training.kcalBurned));
  assert.ok(a.training.workouts[0].exercises.every(e => e.kcal > 0));
  assert.deepEqual(a.food, { kcal: 520, protein: 30, carbs: 20, fat: 35, target: 2200, items: ['Köfte'] });
  assert.equal(a.waterMl, 1500);
  assert.equal(a.eatenMinusTraining, 520 - a.training.kcalBurned);
  assert.deepEqual([b.food.kcal, b.food.items, b.weight], [300, ['Pilav'], 79.5], 'a removed entry does not count');
  assert.equal(b.training, undefined);
  // What the app recorded when the workout was finished is what is read back.
  assert.equal(c.training.kcalBurned, 333);
  assert.deepEqual(c.training.workouts[0].exercises.map(e => e.kcal), [100, 200]);
  assert.deepEqual(r.totals, { workouts: 2, trainingDays: 2, kcalBurnedTraining: a.training.kcalBurned + 333, daysWithFood: 2, kcalEatenPerLoggedDay: 410 });
});

test('the calories of a workout: recorded, else from its sets and the weigh-in of its day', () => {
  assert.deepEqual(burnedOf(S, S.workouts[1]), { kcal: 333, ex: [100, 200] });
  const now = burnedOf(S, S.workouts[0]);
  assert.ok(now.kcal > 0 && now.ex.length === 2);
  assert.ok(burnedOf({ ...S, bodyweight: [{ d: '2026-11-01', w: 120 }] }, S.workouts[0]).kcal > now.kcal);
  assert.equal(burnedOf({ unit: 'kg' }, S.workouts[0]), null, 'no body weight, no number');
});

test('each part is behind its own switch', async () => {
  const none = await log({ to: '2026-11-12' }, permissionsOf({ training: false }));
  assert.deepEqual(none.days, []);
  assert.deepEqual([none.training, none.food, none.weight], ['not shared', 'not shared', 'not shared']);
  const training = await log({ to: '2026-11-12' }, permissionsOf({}));
  assert.deepEqual(training.days.map(d => Object.keys(d)), [['date', 'training'], ['date', 'training']]);
  assert.ok(!JSON.stringify(training).includes('79.5') && !JSON.stringify(training).includes('"kg":'), 'the weight stays out');
  const food = await log({ to: '2026-11-12' }, permissionsOf({ training: false, nutrition: true }));
  assert.deepEqual(food.days.map(d => d.date), ['2026-11-10', '2026-11-11']);
  assert.equal(food.days[0].training, undefined);
});

test('the range defaults to two weeks, is held to 62 days, and long ranges are brief', async () => {
  const two = await log({ to: '2026-11-12' });
  assert.deepEqual([two.from, two.to], ['2026-10-30', '2026-11-12']);
  const long = await log({ from: '2020-01-01', to: '2026-11-12' });
  assert.equal(long.from, '2026-09-12');
  assert.deepEqual(long.days[0], { date: '2026-11-05', weight: 80 }, 'a weigh-in is a day of its own');
  const tenth = long.days.find(d => d.date === '2026-11-10');
  assert.equal(tenth.training.workouts[0].exercises[0].sets, 3, 'a count instead of the single sets');
  assert.equal(tenth.food.items, 1);
  assert.equal((await log({ from: 'yesterday', to: 'nonsense' })).to, new Date().toISOString().slice(0, 10));
  assert.equal((await log({ from: '2026-11-20', to: '2026-11-12' })).from, '2026-10-30', 'a start after the end is ignored');
});

test('a full log still fits what a tool may answer', async () => {
  const many = [];
  for (let i = 0; i < 14; i++) {
    const d = new Date(Date.UTC(2026, 10, 1 + i)).toISOString().slice(0, 10);
    many.push(workout(d, { entries: Array.from({ length: 14 }, (_, k) => ({ id: String(25 + k).padStart(4, '0'), sets: [set(60 + k, 8), set(62.5 + k, 7), set(65 + k, 6), set(67.5 + k, 5)] })) }));
  }
  const r = await log({ from: '2026-11-01', to: '2026-11-14' }, ALL, { ...S, workouts: many });
  assert.ok(JSON.stringify(r).length <= 11000, String(JSON.stringify(r).length));
  assert.ok(r.days.length >= 1);
  JSON.parse(JSON.stringify(r));
});

test('recent workouts carry their minutes and calories', async () => {
  const r = await runTool('get_recent_workouts', { days: 90 }, { S: { ...S, workouts: [workout(new Date().toISOString().slice(0, 10))], bodyweight: [{ d: '2026-01-01', w: 80 }] }, perms: ALL });
  assert.equal(r.workouts[0].minutes, 40);
  assert.ok(r.workouts[0].kcalBurned > 0);
});
