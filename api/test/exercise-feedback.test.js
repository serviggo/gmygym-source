/* Everyone's feedback on exercises, put together for the owner (exercise-feedback.js). */
import test from 'node:test';
import assert from 'node:assert/strict';
import { tempData } from './helpers.mjs';
import { feedbackSummary } from '../exercise-feedback.js';
import { LIBRARY } from '../coach/core/library.js';

const [A, B] = LIBRARY;
tempData();

test('per exercise, the most disliked first, the newest comment first', () => {
  const rows = feedbackSummary([
    { id: 'u1', name: 'Ada', S: { exFeedback: { [A.id]: { v: 1, _ts: 1 }, [B.id]: { v: -1, c: 'the arm goes through the bench', on: '3d', orig: true, _ts: 5 } } } },
    { id: 'u2', name: 'Bo', S: { exFeedback: { [B.id]: { v: -1, c: 'too hard', on: 'clip', _ts: 9 }, [A.id]: { v: 0, c: '', _ts: 3 } } } },
    { id: 'u3', name: 'Cy', S: { exFeedback: 'junk' } },
    { id: 'u4', name: 'Di', S: { customEx: [{ id: 'cx1', n: 'My row' }], exFeedback: { cx1: { v: 1, _ts: 2 } } } },
  ]);
  assert.deepEqual(rows.map(r => [r.id, r.up, r.down]), [[B.id, 0, 2], [A.id, 1, 0], ['cx1', 1, 0]]);
  assert.equal(rows[0].name, B.n);
  assert.equal(rows[0].original, 1);
  assert.equal(rows[0].down3d, 1, 'only the thumbs down given on the 3D movement');
  assert.deepEqual(rows[0].comments.map(c => c.on), ['clip', '3d']);
  assert.deepEqual(rows[0].comments.map(c => c.who), ['Bo', 'Ada']);
  assert.equal(rows[2].name, 'My row');
});

test('the animations rated down on 3D come first, ahead of exercises merely disliked', () => {
  const rows = feedbackSummary([
    { id: 'u1', S: { exFeedback: { [A.id]: { v: -1, on: 'clip', _ts: 1 }, [B.id]: { v: -1, on: '3d', _ts: 1 } } } },
    { id: 'u2', S: { exFeedback: { [A.id]: { v: -1, on: 'clip', _ts: 1 } } } },
  ]);
  assert.deepEqual(rows.map(r => r.id), [B.id, A.id]);
});

test('nobody said anything: nothing to show', () => {
  assert.deepEqual(feedbackSummary([{ id: 'u1', S: {} }, { id: 'u2', S: { exFeedback: { [A.id]: { v: 0, c: '  ', _ts: 1 } } } }]), []);
  assert.deepEqual(feedbackSummary(null), []);
});

test('the Coach is not offered what they rated down, and the ratings stay behind', async () => {
  const { librarySlice, swapSlice, LIB_BY_ID: BY } = await import('../coach/core/library.js');
  const payload = await import('../coach/core/payload.js');
  const { handleFor } = await import('../coach/handle.js');
  const all = librarySlice({}, []);
  const [down, up] = all;
  const S = { exFeedback: { [down.id]: { v: -1, c: 'hurts my knee', _ts: 2 }, [up.id]: { v: 1, _ts: 1 } } };
  assert.ok(!librarySlice(S, []).some(e => e.id === down.id), 'left out of a new plan');
  assert.ok(librarySlice(S, [], { keep: [down.id] }).some(e => e.id === down.id), 'still named when it is in the plan');
  const focus = BY.get(up.id);
  assert.ok(!swapSlice(S, [], focus.id).some(e => e.id === down.id));
  // The ratings and the comment themselves do not travel with a plan: they are not on its consent screen.
  const p = payload.build({ ...S, coach: { profile: { goal: 'muscle', daysPerWeek: 3 } } }, { handle: handleFor('u1'), kind: 'create' });
  assert.equal(p.exerciseFeedback, undefined);
  assert.ok(!JSON.stringify(p).includes('hurts my knee'));
  assert.ok(!p.library.some(e => e.id === down.id));
});
