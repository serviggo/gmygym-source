/* A session for today from body regions and an effort (core/quick-session.js): which exercises,
 * how many sets and reps, what rest, what weight. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { LIBRARY, LIB_BY_ID } from '../coach/core/library.js';
import { REGIONS, EFFORTS, EFFORT_LEVELS, regionOf, pickExercises, prescribe, totalsOf } from '../coach/core/quick-session.js';
import { patternOf } from '../coach/core/exercise-energy.js';

const names = picks => picks.map(p => p.row.n);
const MAN = { bodyKg: 80, sex: 'male' };
const BENCH = LIB_BY_ID.get('0025'), CURL = LIB_BY_ID.get('0294'), PUSHUP = LIB_BY_ID.get('0662'), PULLUP = LIB_BY_ID.get('0652'), PLANK = LIB_BY_ID.get('0463');

test('every exercise the plan names is in the library, in the region it is named for', async () => {
  const src = await import('node:fs').then(fs => fs.readFileSync(new URL('../coach/core/quick-session.js', import.meta.url), 'utf8'));
  const ids = [...src.slice(src.indexOf('const PLAN'), src.indexOf('const EQ_RANK')).matchAll(/'(\d{4})'/g)].map(m => m[1]);
  assert.ok(ids.length > 50);
  for (const id of ids) assert.ok(LIB_BY_ID.has(id), id + ' is in the library');
  for (const region of REGIONS) {
    const picks = pickExercises(LIBRARY, [region], 'extreme');
    assert.ok(picks.length >= 4, region + ' has a full session');
    for (const p of picks) assert.equal(regionOf(p.row), region, p.row.n);
  }
});

test('the count follows the effort, dealt round the regions and never fewer than one each', () => {
  assert.deepEqual(EFFORT_LEVELS.map(e => pickExercises(LIBRARY, ['chest', 'arms'], e).length), [4, 5, 6, 7]);
  const heavy = pickExercises(LIBRARY, ['arms', 'chest'], 'heavy');
  assert.deepEqual(heavy.map(p => p.region), ['chest', 'chest', 'chest', 'arms', 'arms', 'arms'], 'three each, region by region, in body order');
  assert.deepEqual(pickExercises(LIBRARY, REGIONS, 'light').map(p => p.region), REGIONS);
  assert.deepEqual(pickExercises(LIBRARY, [], 'heavy'), []);
  assert.deepEqual(pickExercises(LIBRARY, ['nose'], 'heavy'), []);
  assert.equal(new Set(names(pickExercises(LIBRARY, REGIONS, 'extreme'))).size, pickExercises(LIBRARY, REGIONS, 'extreme').length, 'no exercise twice');
});

test('the well-known lift first; what they cannot do or rated down gives way to the next', () => {
  assert.equal(names(pickExercises(LIBRARY, ['chest'], 'medium'))[0], 'barbell bench press');
  assert.equal(names(pickExercises(LIBRARY, ['chest'], 'medium', { avoid: new Set(['0025']) }))[0], 'dumbbell bench press');
  const home = pickExercises(LIBRARY, ['chest', 'legs'], 'heavy', { can: r => r.eq === 'body weight' });
  assert.ok(home.length >= 4);
  for (const p of home) assert.equal(p.row.eq, 'body weight', p.row.n);
  assert.equal(names(home)[0], 'push-up');
  // Equipment nothing is named for: the plainest exercise of the region doing the movement.
  const bands = pickExercises(LIBRARY, ['arms'], 'medium', { can: r => r.eq === 'band' });
  assert.ok(bands.length >= 2);
  assert.equal(patternOf(bands[0].row), 'curl');
  assert.deepEqual(pickExercises(LIBRARY, ['arms'], 'medium', { can: () => false }), []);
});

test('sets, reps and rest follow the effort and the kind of exercise', () => {
  assert.deepEqual(EFFORT_LEVELS.map(e => { const r = prescribe(BENCH, e, MAN); return [r.sets, r.reps, r.rest]; }), [[2, 12, 60], [3, 10, 75], [4, 8, 120], [5, 6, 150]]);
  assert.deepEqual(EFFORT_LEVELS.map(e => { const r = prescribe(CURL, e, MAN); return [r.sets, r.reps, r.rest]; }), [[2, 15, 45], [3, 12, 60], [3, 12, 75], [4, 10, 90]]);
  assert.deepEqual(EFFORT_LEVELS.map(e => prescribe(PUSHUP, e, MAN).reps), [8, 12, 15, 20]);
  assert.deepEqual(EFFORT_LEVELS.map(e => prescribe(PULLUP, e, MAN).reps), [4, 6, 8, 10], 'a hard body-weight move: half');
  const plank = prescribe(PLANK, 'heavy', { ...MAN, hold: true });
  assert.deepEqual([plank.sets, plank.reps, plank.sec], [4, 0, 45]);
  // The app says whether it times the exercise; an isometric one is timed when it does not say.
  assert.equal(prescribe(PLANK, 'heavy', { ...MAN, hold: false }).reps, 15);
  assert.equal(prescribe(PLANK, 'heavy', MAN).sec, 45);
  assert.equal(prescribe(null, 'heavy', MAN), null);
  assert.deepEqual(prescribe(BENCH, 'nonsense', MAN).sets, EFFORTS.medium.main[0]);
});

test('the weight grows with the effort and the body, from their own sets when there are any', () => {
  // 80 kg man, bench: a guessed max of 40 kg. 59 %, 65 %, 70 %, 73 % of it, rounded down to the plates.
  assert.deepEqual(EFFORT_LEVELS.map(e => prescribe(BENCH, e, MAN).weight), [22.5, 25, 27.5, 27.5]);
  assert.ok(prescribe(BENCH, 'heavy', { bodyKg: 100, sex: 'male' }).weight > prescribe(BENCH, 'heavy', { bodyKg: 60, sex: 'male' }).weight);
  assert.ok(prescribe(BENCH, 'heavy', { bodyKg: 70, sex: 'male' }).weight > prescribe(BENCH, 'heavy', { bodyKg: 70, sex: 'female' }).weight);
  // Their own estimated max of 100: 64 %, 70 %, 75 %, 81 %.
  assert.deepEqual(EFFORT_LEVELS.map(e => prescribe(BENCH, e, { ...MAN, e1rm: 100 }).weight), [62.5, 67.5, 75, 80]);
  const curl = prescribe(CURL, 'medium', MAN);
  assert.deepEqual([curl.weight, curl.each], [5, true]);
  assert.equal(prescribe(PUSHUP, 'extreme', MAN).weight, null);
  // No body weight: the prescription stands, with no weight and no calories on it.
  const blind = prescribe(BENCH, 'heavy', {});
  assert.deepEqual([blind.sets, blind.reps, blind.weight, blind.kcal], [4, 8, null, null]);
  assert.ok(blind.minutes > 0);
});

test('a session adds up', () => {
  const items = pickExercises(LIBRARY, ['chest', 'arms'], 'medium').map(p => prescribe(p.row, 'medium', MAN));
  const t = totalsOf(items);
  assert.equal(t.sets, 15);
  assert.ok(t.minutes > 15 && t.minutes < 45, String(t.minutes));
  assert.ok(t.kcal > 30);
  assert.deepEqual(totalsOf([]), { minutes: 0, kcal: null, sets: 0 });
  assert.equal(totalsOf([prescribe(BENCH, 'light', {})]).kcal, null);
});
