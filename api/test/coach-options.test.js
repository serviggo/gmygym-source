/* Three plans to choose from (the `options` task): a fresh plan asked for as alternatives gets
 * the plan rules plus options.md and the options schema, every plan is judged by the plan
 * validator, and the proposal carries them all with the first as its bundle. */
import { test } from 'node:test';
import assert from 'node:assert/strict';

const payloadLib = await import('../coach/core/payload.js');
const { runPipeline } = await import('../coach/core/pipeline.js');
const { taskOf, buildPromptParts } = await import('../coach/core/prompt.js');
const { SCHEMAS } = await import('../coach/core/schemas.js');

const intake = { goal: 'shape', experience: 'new', daysPerWeek: 2, sessionMin: 45, equipment: ['body weight', 'dumbbell', 'barbell'] };
const S = { unit: 'kg', workouts: [], routines: [], bodyweight: [{ d: '2026-11-01', w: 82 }], coach: {} };
const build = (opts = {}) => payloadLib.build(S, { handle: 'h'.repeat(16), kind: 'create', intake, ...opts });

const plan = (payload, name, k) => {
  const ids = payload.library.filter(e => !e.custom).slice(k, k + 6).map(e => e.id);
  const ex = part => part.map(id => ({ id, sets: 3, mode: 'reps', reps: 10, why: 'fits the goal' }));
  return {
    opengym_plan: 1, name, summary: name + ' in short.', basedOn: 'no history yet', week: { 1: 'r1', 4: 'r2' },
    routines: [{ id: 'r1', name: 'Day A', ex: ex(ids.slice(0, 3)) }, { id: 'r2', name: 'Day B', ex: ex(ids.slice(3, 6)) }], customEx: []
  };
};

test('a fresh plan asked for as a choice carries how many, a revision never does', () => {
  assert.equal(build({ alternatives: true }).alternatives, 3);
  assert.equal(build().alternatives, undefined);
  assert.equal(build({ alternatives: true, refine: 'shorter', previous: { routines: [] } }).alternatives, undefined);
  assert.equal(payloadLib.build(S, { handle: 'h'.repeat(16), kind: 'review', alternatives: true }).alternatives, undefined);
  assert.equal(build({ alternatives: true }).coachProfile.goal, 'shape');
});

test('the options task: plan rules, then options.md, with its own schema', () => {
  const payload = build({ alternatives: true });
  assert.equal(taskOf('create', payload), 'options');
  const parts = buildPromptParts('create', payload, null);
  assert.match(parts.system, /# Task: build a weekly training plan/);
  assert.match(parts.system, /# Task: three alternative plans to choose from/);
  assert.match(parts.system, /`shape` \(a toned, balanced look/);
  assert.equal(SCHEMAS.options.properties.options.minItems, 3);
  assert.equal(taskOf('create', build()), 'create');
});

test('three valid plans come back as alternatives, the first as the bundle', async () => {
  const payload = build({ alternatives: true });
  const calls = [];
  const answer = { coach_contract: 1, opengym_options: 1, options: [plan(payload, 'Full body', 0), plan(payload, 'Upper lower', 6), plan(payload, 'Circuits', 12)] };
  const adapter = { spawns: false, async invoke(req) { calls.push(req); return { code: 0, text: JSON.stringify(answer) }; } };
  const r = await runPipeline({ adapter, cfg: {}, kind: 'create', payload });
  assert.equal(r.ok, true);
  assert.equal(calls[0].schema, SCHEMAS.options);
  assert.deepEqual(r.result.alternatives.map(b => b.name), ['Full body', 'Upper lower', 'Circuits']);
  assert.equal(r.result.bundle, r.result.alternatives[0]);
  assert.equal(r.result.bundle.routines.length, 2);
});

test('two plans, or one that names an exercise that does not exist, go to the repair round and then fail', async () => {
  const payload = build({ alternatives: true });
  const bad = plan(payload, 'Made up', 0); bad.routines[0].ex[0].id = 'zz-nope';
  for (const options of [[plan(payload, 'A', 0), plan(payload, 'B', 6)], [plan(payload, 'A', 0), bad, plan(payload, 'C', 12)]]) {
    const calls = [];
    const adapter = { spawns: false, async invoke(req) { calls.push(req); return { code: 0, text: JSON.stringify({ coach_contract: 1, options }) }; } };
    const r = await runPipeline({ adapter, cfg: {}, kind: 'create', payload });
    assert.equal(r.ok, false);
    assert.equal(calls.length, 2);
    assert.ok(r.errors.some(e => /options/.test(e)), r.errors.join('; '));
  }
});

test('a single plan answered where three were asked is still a plan', async () => {
  const payload = build({ alternatives: true });
  const adapter = { spawns: false, async invoke() { return { code: 0, text: JSON.stringify({ coach_contract: 1, ...plan(payload, 'Only one', 0) }) }; } };
  const r = await runPipeline({ adapter, cfg: {}, kind: 'create', payload });
  assert.equal(r.ok, true);
  assert.equal(r.result.alternatives, undefined);
  assert.equal(r.result.bundle.name, 'Only one');
});
