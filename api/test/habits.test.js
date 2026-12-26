import { test } from 'node:test';
import assert from 'node:assert/strict';
import { habitSchedule, dueHabit, habitPush, plannedMeal, slotsFor, mealSettled } from '../habits.js';

const S = (reminders, extra = {}) => ({ lang: 'tr', nutrition: { profile: { wake: '07:00', sleep: '22:00', mealsPerDay: 3 }, reminders, ...extra } });

test('nothing asked, nothing scheduled', () => {
  assert.equal(habitSchedule({}), null);
  assert.equal(habitSchedule(S({ water: { on: false }, meals: { on: false } })), null);
});

test('water every two hours across the waking day, or at the dietitian’s times', () => {
  const s = habitSchedule(S({ tz: 'Europe/Istanbul', water: { on: true, every: 120 } }));
  assert.deepEqual(s.times.map(t => t.at), ['07:00', '08:00', '10:00', '12:00', '14:00', '16:00', '18:00', '20:00']);   // a glass on waking first
  assert.equal(s.times[0].wake, true);
  assert.equal(s.tz, 'Europe/Istanbul');
  const p = habitSchedule(S({ water: { on: true } }, { plan: { waterTimes: ['09:00', 'nope', '15:00'] } }));
  assert.deepEqual(p.times.map(t => t.at), ['07:00', '09:00', '15:00']);
});

test('meals at the slots the profile eats, its own times first', () => {
  const s = habitSchedule(S({ meals: { on: true, times: { lunch: '12:30' } } }));
  assert.deepEqual(s.times.map(t => [t.at, t.slot || t.kind]), [['07:00', 'water'], ['08:00', 'breakfast'], ['12:30', 'lunch'], ['19:30', 'dinner']]);   // the glass on waking first
  assert.deepEqual(slotsFor(5), ['breakfast', 'snack1', 'lunch', 'snack2', 'dinner']);
  assert.deepEqual(slotsFor(4), ['breakfast', 'lunch', 'snack2', 'dinner']);
});

test('due: the latest time passed within the window, once', () => {
  const s = habitSchedule(S({ water: { on: true, every: 120 } }));
  assert.equal(dueHabit(s, { date: '2026-11-11', hhmm: '07:59' }), null);
  assert.equal(dueHabit(s, { date: '2026-11-11', hhmm: '10:05' }).at, '10:00');
  assert.equal(dueHabit(s, { date: '2026-11-11', hhmm: '10:05' }, '2026-11-11 10:00'), null);
  assert.equal(dueHabit(s, { date: '2026-11-12', hhmm: '10:05' }, '2026-11-11 20:00').at, '10:00');
  assert.equal(dueHabit(s, { date: '2026-11-11', hhmm: '10:45' }), null);
});

test('the push names the dish of the slot, in the profile’s language', () => {
  const plan = { days: [{ day: 3, meals: [{ slot: 'lunch', recipe: 'm1' }] }], recipes: [{ id: 'm1', name: 'Mercimek çorbası' }] };
  assert.equal(plannedMeal(plan, 3, 'lunch'), 'Mercimek çorbası');
  assert.equal(plannedMeal(plan, 0, 'lunch'), '');
  assert.equal(habitPush('tr', { kind: 'meal', slot: 'lunch' }, 'Mercimek çorbası').body, 'Öğle yemeği: Mercimek çorbası');
  assert.match(habitPush('xx', { kind: 'water' }).title, /glass of water/);
});

test('a weekend day follows its own wake-up and bedtime, the weekend picked or the country’s', async () => {
  const { defaultWeekend, cleanNutrition } = await import('../coach/core/nutrition.js');
  assert.deepEqual(defaultWeekend('SA'), [5, 6]);
  assert.deepEqual(defaultWeekend('TR'), [6, 0]);
  assert.deepEqual(defaultWeekend('IR'), [4, 5]);
  assert.deepEqual(cleanNutrition({ weekend: [6, 5, 5, 9], wakeWeekend: '09:30', sleepWeekend: 'late' }).weekend, [5, 6]);
  const S = { country: 'SA', nutrition: { profile: { wake: '06:00', sleep: '22:00', wakeWeekend: '09:00', sleepWeekend: '23:30', mealsPerDay: 3 }, reminders: { water: { on: true, every: 240 }, meals: { on: true } } } };
  const at = d => habitSchedule(S, d).times.map(t => t.at + ' ' + (t.slot || t.kind));
  assert.deepEqual(at(1), ['06:00 water', '07:00 water', '08:00 breakfast', '11:00 water', '13:00 lunch', '15:00 water', '19:00 water', '19:30 dinner']);
  assert.deepEqual(at(5), ['09:00 water', '10:00 water', '11:00 breakfast', '13:00 lunch', '14:00 water', '18:00 water', '19:30 dinner', '22:00 water']);
  assert.deepEqual(at(0), at(1));
  const own = { ...S, nutrition: { ...S.nutrition, profile: { ...S.nutrition.profile, weekend: [0] } } };
  assert.deepEqual(habitSchedule(own, 0).times[0].at, '09:00');
  assert.deepEqual(habitSchedule(own, 5).times[0].at, '06:00');
});

test('a meal eaten or skipped needs no reminder', () => {
  const st = { habitLog: { '2026-11-11': { meals: ['lunch'], skipped: ['dinner'] } } };
  assert.equal(mealSettled(st, '2026-11-11', 'lunch'), true);
  assert.equal(mealSettled(st, '2026-11-11', 'dinner'), true);
  assert.equal(mealSettled(st, '2026-11-11', 'breakfast'), false);
  assert.equal(mealSettled(st, '2026-11-12', 'lunch'), false);
  assert.equal(mealSettled({}, '2026-11-11', 'lunch'), false);
});
