// gmygym offers only exercises with a 3D movement, and so does its coach (owner, 2026-12-04): the library slices the
// model picks from, the agent's plan changes and the system prompt follow coach/core/library.js offerOnly3d.
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { LIBRARY, offerOnly3d, offers, offeredLibrary, librarySlice, swapSlice } from '../coach/core/library.js';
import { WITH_3D } from '../coach/core/library-data.js';
import { applyOps } from '../agent/plan-versions.js';
import { systemPrompt } from '../agent/agent.js';

after(() => offerOnly3d(null));
const approved = new Set(WITH_3D.approved.split(' ')), more = WITH_3D.more.split(' ').filter(Boolean);
const without = LIBRARY.find(e => !approved.has(e.id) && !more.includes(e.id)).id;      // no movement at all
const withOne = [...approved][0];

test('the generated library knows which exercises have a 3D movement', () => {
  assert.ok(approved.size > 1000 && approved.size < LIBRARY.length);
  for (const id of [...approved].slice(0, 50)) assert.ok(LIBRARY.some(e => e.id === id), id);
});

test('unset, the whole catalogue is offered (openGym)', () => {
  offerOnly3d(null);
  assert.equal(offeredLibrary().length, LIBRARY.length);
  assert.ok(offers(without));
});

test("'approved' and 'all' offer only exercises with a movement", () => {
  assert.equal(offerOnly3d('approved'), approved.size);
  assert.ok(offers(withOne) && !offers(without));
  if (more.length) assert.ok(!offers(more[0]));
  assert.equal(offerOnly3d('all'), approved.size + more.length);
  if (more.length) assert.ok(offers(more[0]));
  assert.ok(offeredLibrary().every(e => approved.has(e.id) || more.includes(e.id)));
});

test('the slices the model picks from hold only offered exercises, plus what the person already trains', () => {
  offerOnly3d('approved');
  const slice = librarySlice({}, [], { max: 400 });
  assert.ok(slice.length > 20 && slice.every(e => e.custom || approved.has(e.id)));
  const pinned = librarySlice({}, [], { keep: [without], max: 400 });
  assert.ok(pinned.some(e => e.id === without), 'an exercise already in the plan stays usable');
  assert.ok(pinned.filter(e => e.id !== without).every(e => approved.has(e.id)));
  assert.ok(swapSlice({}, [], withOne).every(e => approved.has(e.id)));
});

test('the agent cannot add or swap in an exercise the app does not offer', () => {
  offerOnly3d('approved');
  const plan = { routines: [{ id: 'r1', name: 'Push', ex: [{ id: withOne, sets: 3, reps: 10 }] }] };
  assert.match(applyOps(plan, [{ op: 'add', routine: 'r1', exercise: without }]).errors[0], /not offered/);
  assert.match(applyOps(plan, [{ op: 'swap', routine: 'r1', exercise: withOne, to: without }]).errors[0], /not offered/);
  const other = [...approved][1];
  assert.ok(!applyOps(plan, [{ op: 'add', routine: 'r1', exercise: other }]).errors?.length);
  offerOnly3d(null);
  assert.ok(!applyOps(plan, [{ op: 'add', routine: 'r1', exercise: without }]).errors?.length);
});

test('the agent is told to name only exercises the app has, only where that is the rule', () => {
  const said = () => systemPrompt({ persona: null, name: 'A', tz: 'UTC', today: '2026-12-04', channel: 'app' });
  offerOnly3d('approved');
  assert.match(said(), /Recommend only exercises this app has/);
  offerOnly3d(null);
  assert.doesNotMatch(said(), /Recommend only exercises this app has/);
});
