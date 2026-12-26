import test from 'node:test';
import assert from 'node:assert/strict';
import { FEATURE_IDS, activeFeatures, allFeatures, cleanFeatures, planFeatures, setFeatureOff, toolFeature, toolOffered, JOB_FEATURE } from '../coach/core/features.js';
import { nightBefore, nextNight, sleepInput, sleepRemindersOn, sleepSettings, setWakeOn, wakeOn } from '../coach/core/sleep.js';
import { sleepWords } from '../coach/core/sleep-copy.js';
import { cleanRights, createBilling, createEntitlements } from '../billing/billing.js';
import { runTool, TOOLS } from '../agent/tools.js';
import { createPlans } from '../plans.js';

const on = (o = {}) => ({ nutrition: { profile: { wake: '07:00', wakeWeekend: '09:00', weekend: [0, 6], ...o.p }, reminders: { sleep: { on: true, hours: 8, windDown: 30, ...o.s } } }, habitLog: o.log || {} });

test('free has no AI at all, Pro some, Ultra more, Team everything', () => {
  const free = planFeatures('free', { ai: false }), pro = planFeatures('pro', { ai: true }), ultra = planFeatures('ultra', { ai: true }), team = planFeatures('team', { ai: true });
  assert.deepEqual(Object.keys(free).filter(k => free[k]).sort(), ['calendar', 'sleep']);
  assert.ok(pro.chat && pro.training_plans && !pro.meal_plans && !pro.web_search && !pro.surprises);
  assert.ok(ultra.meal_plans && ultra.web_search && ultra.surprises && ultra.apple_health && ultra.life);
  assert.ok(FEATURE_IDS.every(id => team[id]));
  for (const id of FEATURE_IDS) if (pro[id]) assert.ok(ultra[id], id + ' in Pro but not Ultra');
});

test('an admin choice wins over the defaults, but a plan with no AI can never hold an AI feature', () => {
  assert.equal(planFeatures('pro', { ai: true, features: { web_search: true, chat: false } }).web_search, true);
  assert.equal(planFeatures('pro', { ai: true, features: { chat: false } }).chat, false);
  const f = planFeatures('free', { ai: false, features: { chat: true, sleep: false } });
  assert.equal(f.chat, false); assert.equal(f.sleep, false);
  assert.deepEqual(cleanFeatures({ chat: true, nonsense: true, sleep: 'yes' }), { chat: true });
  const r = cleanRights({ ai: true, features: { chat: false, junk: true } });
  assert.deepEqual(r.features, { chat: false });
  assert.equal('features' in cleanRights({ ai: true }), false);
});

test('a person can turn off what the plan includes, never turn on what it does not', () => {
  const allowed = planFeatures('pro', { ai: true }), S = {};
  assert.equal(activeFeatures(allowed, S).chat, true);
  setFeatureOff(S, 'food_log', true, 5);
  assert.equal(activeFeatures(allowed, S).food_log, false);
  setFeatureOff(S, 'web_search', false, 6);
  assert.equal(activeFeatures(allowed, S).web_search, false);
  setFeatureOff(S, 'food_log', false, 7);
  assert.equal(activeFeatures(allowed, S).food_log, true);
  assert.equal(setFeatureOff(S, 'nope', true), false);
});

test('switching off the chat switches off what works through it, and nothing else', () => {
  const S = {}; setFeatureOff(S, 'chat', true);
  const a = activeFeatures(allFeatures(), S);
  for (const id of ['photos', 'food_log', 'reminders', 'apple_health', 'documents', 'life', 'web_search', 'surprises']) assert.equal(a[id], false, id);
  for (const id of ['training_plans', 'meal_plans', 'gym_scan', 'calendar', 'sleep']) assert.equal(a[id], true, id);
  assert.ok(FEATURE_IDS.every(id => activeFeatures(null, {})[id]));
});

test('every coach tool that changes or reads a gated area is mapped, and a refused tool does nothing', async () => {
  const names = new Set(TOOLS.map(t => t.function.name));
  for (const n of ['log_food', 'log_drink', 'log_meal', 'set_reminder', 'change_plan', 'change_diet', 'get_health_records', 'create_pdf', 'change_life', 'web_search', 'get_sleep_plan', 'set_wake_time']) {
    assert.ok(names.has(n), n); assert.ok(toolFeature(n), n);
  }
  assert.equal(toolFeature('start_coach_job', { kind: 'meals' }), 'meal_plans');
  assert.equal(toolFeature('start_coach_job', { kind: 'plan' }), 'training_plans');
  const a = { ...allFeatures(), web_search: false, meal_plans: false };
  assert.equal(toolOffered('web_search', a), false);
  assert.equal(toolOffered('start_coach_job', a), true);
  assert.equal(toolOffered('get_plan', a), true);
  let searched = false;
  const r = await runTool('web_search', { query: 'good films' }, { S: {}, perms: {}, features: a, webSearch: async () => { searched = true; } });
  assert.ok(r.refused); assert.equal(searched, false);
  const job = await runTool('start_coach_job', { kind: 'meals' }, { S: {}, perms: {}, features: a, startCoachJob: async () => { throw new Error('must not run'); } });
  assert.ok(job.refused);
  assert.equal(JOB_FEATURE.diet, 'meal_plans');
});

test('an admin has every feature and no credit meter on any plan', async () => {
  const users = [{ id: 'boss', admin: true }, { id: 'u' }];
  const db = { query: async () => ({ rows: [{ n: 0 }], rowCount: 0 }) };
  const b = createBilling({ db, listUsers: () => users, isAdmin: u => u.admin === true, log: { error() {} } });
  const admin = b.rightsOf('boss'), free = b.rightsOf('u');
  assert.ok(FEATURE_IDS.every(id => admin.features[id]));
  assert.equal(admin.ai, true); assert.equal(admin.credits, null);
  assert.equal(b.canSpend('boss', 'diet').ok, true);
  assert.equal(free.ai, false); assert.equal(free.features.chat, false); assert.equal(free.features.sleep, true);
  assert.equal(b.canSpend('u', 'chat').ok, false);
  assert.equal(b.isPaid(users[0]), true); assert.equal(b.isPaid(users[1]), false);
});

test('a server without plans keeps everything; with plans, a free account has no AI', () => {
  assert.equal(createEntitlements(createPlans({})).featuresOf({ id: 'x' }), null);
  const e = createEntitlements(createPlans({ PAID_EMAILS: 'p@x.co' }), u => u?.admin === true);
  assert.equal(e.featuresOf({ id: 'f', email: 'f@x.co' }).chat, false);
  assert.equal(e.featuresOf({ id: 'p', email: 'p@x.co' }).chat, true);
  assert.equal(e.featuresOf({ id: 'a', admin: true }).surprises, true);
  assert.equal(e.planOf({ id: 'f', email: 'f@x.co' }).features.sleep, true);
});

test('bedtime is worked back from the next wake-up with time to fall asleep', () => {
  const n = nightBefore(on(), '2026-11-25');   // a Wednesday
  assert.deepEqual([n.bedDate, n.bed, n.windDate, n.wind, n.wake], ['2026-11-24', '22:45', '2026-11-24', '22:15', '07:00']);
  const noWind = nightBefore(on({ s: { windDown: 0 } }), '2026-11-25');
  assert.equal(noWind.wind, null);
});

test('Friday night follows Saturday\'s wake-up, and Sunday night Monday\'s', () => {
  assert.equal(nightBefore(on(), '2026-11-28').bed, '00:45');            // Saturday 09:00 wake-up
  assert.equal(nightBefore(on(), '2026-11-28').bedDate, '2026-11-28');   // after midnight, on Saturday
  assert.equal(nightBefore(on(), '2026-11-30').bed, '22:45');            // Monday 07:00
  assert.equal(nightBefore(on(), '2026-11-30').bedDate, '2026-11-29');
});

test('reminders land on the right calendar day, also after midnight', () => {
  const fri = sleepRemindersOn(on(), '2026-11-27').map(x => x.at + ' ' + x.kind);
  assert.deepEqual(fri, []);                                             // Friday night's bedtime is 00:45 on Saturday
  const sat = sleepRemindersOn(on(), '2026-11-28').map(x => x.at + ' ' + x.kind);
  assert.deepEqual(sat.slice(0, 2), ['00:15 winddown', '00:45 sleep']);
  assert.equal(sat.filter(x => x === '00:45 sleep').length, 1);
  assert.deepEqual(sleepRemindersOn(on({ s: { on: false } }), '2026-11-24'), []);
  const tue = sleepRemindersOn(on(), '2026-11-24');
  assert.deepEqual(tue.map(x => x.at + ' ' + x.kind + ' ' + x.night.wakeDate), ['22:15 winddown 2026-11-25', '22:45 sleep 2026-11-25']);
});

test('a wake-up set for one morning moves only that night', () => {
  const S = on();
  setWakeOn(S, '2026-11-25', '05:30', 9);
  assert.deepEqual(wakeOn(S, '2026-11-25'), { wake: '05:30', from: 'day' });
  assert.equal(nightBefore(S, '2026-11-25').bed, '21:15');
  assert.equal(nightBefore(S, '2026-11-26').bed, '22:45');
  assert.equal(sleepInput(S).habitLog['2026-11-25'].wake, '05:30');
  setWakeOn(S, '2026-11-25', null, 10);
  assert.equal(wakeOn(S, '2026-11-25').from, 'usual');
  assert.equal(S.habitLog['2026-11-25']._ts, 10);
  assert.equal(setWakeOn(S, 'soon', '05:30'), false);
  assert.equal(setWakeOn(S, '2026-11-25', '25:00'), false);
});

test('the next night is the one still ahead', () => {
  assert.equal(nextNight(on(), '2026-11-24', '12:00').wakeDate, '2026-11-25');
  assert.equal(nextNight(on(), '2026-11-24', '23:30').wakeDate, '2026-11-26');   // tonight's bedtime passed
  assert.equal(nextNight(on(), '2026-11-28', '00:10').bed, '00:45');
});

test('bad settings fall back, and the words carry the times', () => {
  assert.deepEqual(sleepSettings({ nutrition: { reminders: { sleep: { on: 'yes', hours: 3, windDown: 7 } } } }), { on: false, hours: 8, windDown: 30 });
  const item = sleepRemindersOn(on({ s: { hours: 7.5 } }), '2026-11-24').find(x => x.kind === 'sleep');
  const [title, body] = sleepWords('en', item);
  assert.equal(title, 'Time to sleep');
  assert.ok(body.includes('7.5') && body.includes('07:00'));
  assert.equal(sleepInput({ nutrition: {} }), null);
});

// The switches have to hold on the server, whatever an old or altered app sends.
const { agentRoutes } = await import('../agent/routes.js');
const { gymRoutes } = await import('../gym-routes.js');
function agentHarness(off) {
  const said = [], user = { id: 'u' };
  const json = (_res, code, data) => { said.push({ code, data }); };
  const agent = { profile: async () => ({ permissions: { appleHealth: true } }), handleMessage: async () => { said.push({ code: 'answered' }); return { reply: 'x', id: 1 }; }, coachOf: () => 'alex', note: async () => {} };
  const r = agentRoutes({ json, readBody: async () => ({ text: 'hello', images: [], days: [] }), readSession: () => user, isPaid: () => true, isAdmin: () => false, agent, db: { query: async () => ({ rows: [] }) }, channels: {}, userById: () => user, canUse: (_u, id) => !off.includes(id), log: { error() {} } });
  return { r, said };
}
test('the server refuses a message when the chat is off, and health data when insights are off', async () => {
  const a = agentHarness(['chat']);
  await a.r.routes['POST /api/agent/messages']({ url: '/x', headers: {} }, {});
  assert.equal(a.said[0].code, 403); assert.equal(a.said[0].data.code, 'feature');
  assert.ok(!a.said.some(x => x.code === 'answered'));
  const h = agentHarness(['apple_health']);
  await h.r.routes['PUT /api/agent/health']({ url: '/x', headers: {} }, {});
  assert.equal(h.said[0].code, 403); assert.equal(h.said[0].data.code, 'feature');
});
test('the server refuses a gym scan a plan does not include', async () => {
  const said = [];
  const routes = gymRoutes({ json: (_r, code, data) => { said.push({ code, data }); }, readBody: async () => ({}), readSession: () => ({ id: 'u' }), gyms: {}, isPaid: () => true, aiAllowed: () => true, canUse: () => false, scan: { on: () => true } });
  await routes['POST /api/gyms/scan']({ url: '/x', headers: {} }, {});
  assert.equal(said[0].code, 403); assert.equal(said[0].data.code, 'feature');
});
