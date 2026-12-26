import test from 'node:test';
import assert from 'node:assert/strict';
import { aboutOf, setAbout, applyLifeOps, undoLifeOps, dayItemsOn, cleanUrl, searchRefusal, surpriseMinute, toggleDayItem, removeDayItem, putDayItem } from '../coach/core/life.js';
import { webSearch } from '../agent/llm.js';

const D = '2026-11-24';

test('the profile keeps clean lists and starts with surprises off', () => {
  const S = {};
  assert.equal(aboutOf(S).surprises, 'off');
  setAbout(S, 'books', [' Dune ', 'dune', 'Emma'], 5);
  assert.deepEqual(aboutOf(S).books, ['Dune', 'Emma']);
  assert.equal(S.aboutMe.books._ts, 5);
  assert.equal(setAbout(S, 'nope', ['x'], 6), false);
  assert.equal(setAbout(S, 'surprises', 'always', 6), false);
});

test('a coach change is all or nothing, and revert takes back only that change', () => {
  const S = {};
  setAbout(S, 'movies', ['Heat', 'Up'], 1);
  const r = applyLifeOps(S, [
    { op: 'about_add', field: 'movies', value: 'Arrival' }, { op: 'about_remove', field: 'movies', value: 'heat' },
    { op: 'about_notes', value: 'Likes quiet mornings' },
    { op: 'item_add', date: D, at: '07:30', kind: 'stretch', title: 'Morning stretch', mins: 5 },
  ], { coach: 'alex', now: 10, newId: k => 'n' + k });
  assert.ok(!r.errors);
  assert.deepEqual(aboutOf(S).movies, ['Up', 'Arrival']);
  assert.equal(dayItemsOn(S, D)[0].by, 'alex');
  setAbout(S, 'movies', [...aboutOf(S).movies, 'Mine'], 11);   // the person's own edit in between
  undoLifeOps(S, r.undo, 20);
  assert.deepEqual(aboutOf(S).movies, ['Up', 'Mine', 'Heat']);
  assert.equal(aboutOf(S).notes, '');
  assert.equal(dayItemsOn(S, D).length, 0);
  assert.equal(S.dayItems.n3.gone, true);
  assert.ok(applyLifeOps({}, [{ op: 'item_add', date: 'soon', title: 'x' }]).errors);
  assert.ok(applyLifeOps({}, [{ op: 'item_add', date: D, title: 'x', url: 'javascript:alert(1)' }]).errors);
  assert.ok(applyLifeOps({}, [{ op: 'surprises', value: 'often' }]).errors);
});

test('a changed or removed item comes back as it was', () => {
  const S = {};
  putDayItem(S, 'a', { d: D, title: 'Walk', kind: 'walk', at: '18:00' }, 1);
  const r = applyLifeOps(S, [{ op: 'item_change', id: 'a', title: 'Long walk', at: '19:00' }], { now: 2 });
  assert.equal(S.dayItems.a.title, 'Long walk');
  undoLifeOps(S, r.undo, 3);
  assert.equal(S.dayItems.a.title, 'Walk');
  const g = applyLifeOps(S, [{ op: 'item_remove', id: 'a' }], { now: 4 });
  assert.equal(dayItemsOn(S, D).length, 0);
  undoLifeOps(S, g.undo, 5);
  assert.equal(dayItemsOn(S, D)[0].at, '18:00');
  assert.equal(toggleDayItem(S, 'a', 6), true);
  assert.equal(S.dayItems.a.done, true);
  assert.equal(removeDayItem(S, 'a', 7), true);
  assert.equal(toggleDayItem(S, 'a', 8), false);
});

test('only plain https links are kept', () => {
  assert.equal(cleanUrl('https://example.com/a'), 'https://example.com/a');
  for (const u of ['http://example.com', 'javascript:alert(1)', 'https://u:p@example.com', 'nope']) assert.equal(cleanUrl(u), null);
});

test('a web search may only be about the world', () => {
  for (const q of ['uplifting comedy films 2026', 'best science fiction books', 'iyi komedi dizileri', 'gentle morning stretch routine']) assert.equal(searchRefusal(q), null, q);
  for (const q of ['films for {{user}}', 'a@b.co books', 'call +90 555 123 45 67', 'resting 48 bpm fun ideas', 'books for 92 kg man', 'my heart rate is low', 'benim için film', 'x']) assert.ok(searchRefusal(q), q);
});

test('surprises are off by default, at most one a day, inside the day, and stable', () => {
  assert.equal(surpriseMinute('u', D, 'off'), null);
  let some = 0, often = 0;
  for (let i = 1; i <= 300; i++) {
    const date = new Date(Date.UTC(2026, 0, i)).toISOString().slice(0, 10);
    const a = surpriseMinute('u1', date, 'sometimes'), b = surpriseMinute('u1', date, 'often');
    assert.equal(a, surpriseMinute('u1', date, 'sometimes'));
    if (a != null) { some++; assert.ok(a >= 600 && a < 1200); }
    if (b != null) often++;
  }
  assert.ok(some > 50 && some < 140, String(some));
  assert.ok(often > some);
});

test('a web search sends only the query and reads the sources', async () => {
  let body;
  const fetchImpl = async (_u, o) => { body = JSON.parse(o.body); return { ok: true, json: async () => ({
    output: [{ type: 'web_search_call' }, { type: 'message', content: [{ text: 'Paddington 2', annotations: [
      { type: 'url_citation', url: 'https://example.com/p', title: 'P' }, { type: 'url_citation', url: 'https://example.com/p', title: 'again' }, { type: 'url_citation', url: 'http://bad.example', title: 'no' }] }] }],
    usage: { input_tokens: 10, output_tokens: 5 } }) }; };
  const r = await webSearch({ key: 'k', model: 'm', query: 'feel good films', fetchImpl });
  assert.equal(body.store, false);
  assert.deepEqual(body.tools, [{ type: 'web_search', search_context_size: 'low' }]);
  assert.ok(body.input.includes('feel good films'));
  assert.equal(r.text, 'Paddington 2');
  assert.deepEqual(r.sources, [{ title: 'P', url: 'https://example.com/p' }]);
});

// The surprise runs with nobody watching, so what it sends out is checked here on a stand-in database.
function fakeDb(row) {
  const health = [];
  for (let i = 1; i <= 10; i++) health.push({ day: new Date(Date.UTC(2026, 10, 24 - i)).toISOString().slice(0, 10), metrics: { steps: i === 1 ? 1234 : 9000, restingHr: 48 } });
  return { row, query: async (sql, p = []) => {
    if (/select uid, tz, to_char/.test(sql)) return { rows: [{ uid: row.uid, tz: 'UTC', last: row.last }] };
    if (/update agent_profiles set last_surprise/.test(sql)) { if (row.last === p[1]) return { rows: [] }; row.last = p[1]; return { rows: [{ uid: row.uid }] }; }
    if (/from agent_health_days/.test(sql)) return { rows: health.map(h => ({ day: h.day, metrics: h.metrics })) };
    if (/select uid, display_name|select display_name/.test(sql)) return { rows: [{ uid: row.uid, display_name: 'Deniz Kaya', permissions: { life: true, appleHealth: row.health !== false } }] };
    if (/from agent_conversations/.test(sql)) return { rows: [{ id: 1, uid: row.uid, coach: 'alex' }] };
    if (/count\(\*\)/.test(sql)) return { rows: [{ n: 0 }] };
    return { rows: [] };
  } };
}
const { createAgent } = await import('../agent/agent.js');
const moment = (level, S = {}) => {
  // The first day this person draws a surprise, at its minute.
  for (let i = 0; i < 60; i++) {
    const date = new Date(Date.UTC(2026, 10, 24 + i)).toISOString().slice(0, 10);
    const m = surpriseMinute('u1', date, level);
    if (m != null) return { date, ms: Date.parse(date + 'T00:00:00Z') + (m + 5) * 60000 };
  }
  throw new Error('no day');
};

test('a surprise goes out once a day, about the world, with no name or health numbers', async () => {
  const S = { lang: 'tr' };
  setAbout(S, 'movies', ['Arrival'], 1); setAbout(S, 'surprises', 'often', 1);
  const at = moment('often');
  const row = { uid: 'u1', last: null }, sent = [], searched = [];
  const agent = createAgent({ db: fakeDb(row), readState: () => S, userName: () => 'Deniz Kaya', apiKey: () => 'k', now: () => at.ms, log: { error() {} },
    chatFn: async ({ messages }) => { sent.push(JSON.stringify(messages)); return { message: { role: 'assistant', content: sent.length === 1 ? '{"kind":"film","search":"uplifting science fiction films"}' : 'Bu akşam için bir film önerim var.' }, tokens: {} }; },
    searchFn: async ({ query }) => { searched.push(query); return { text: 'Paddington 2', sources: [], tokens: {} }; } });
  const due = await agent.surprisesDue();
  assert.deepEqual(due, [{ uid: 'u1', date: at.date }]);
  assert.equal(await agent.surprise('u1', at.date), 'Bu akşam için bir film önerim var.');
  assert.deepEqual(searched, ['uplifting science fiction films']);
  for (const m of sent) { assert.ok(!m.includes('Deniz')); assert.ok(!m.includes('1234')); assert.ok(!m.includes('48')); }
  assert.ok(sent[0].includes('quieter than usual'));
  assert.equal(await agent.surprise('u1', at.date), null);
  assert.deepEqual(await agent.surprisesDue(), []);
});

test('nobody gets a surprise with the setting off', async () => {
  const off = {}, at = moment('often');
  let calls = 0;
  const agent = createAgent({ db: fakeDb({ uid: 'u1', last: null }), readState: () => off, userName: () => 'Deniz Kaya', apiKey: () => 'k', now: () => at.ms, log: { error() {} },
    chatFn: async () => { calls++; return { message: { role: 'assistant', content: 'x' }, tokens: {} }; }, searchFn: async () => { calls++; return { text: 'x', sources: [], tokens: {} }; } });
  assert.deepEqual(await agent.surprisesDue(), []);
  assert.equal(calls, 0);
});
