/* What deleting an account takes with it beyond the profile itself (server.js removeAccount; App Store rule 5.1.1(v)
   and the privacy policy's "we remove your profile and everything in it"): the coach's chat, pictures, memories and
   reminders, the support requests, the plan and credits, and a running Stripe subscription is cancelled. Payment
   records stay. The first test is the guard: a new agent_* table that holds a person's data has to be forgotten
   somewhere, or this fails. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { SCHEMA as AGENT_SCHEMA, FORGET_DELETES, forgetPerson as forgetAgent } from '../agent/db.js';
import { forgetPerson as forgetSupport } from '../support/db.js';
import { forgetPerson as forgetBilling } from '../billing/db.js';
import { createStripe } from '../billing/stripe.js';

const recorder = (rows = []) => { const q = []; return { q, query: async (sql, args) => { q.push([sql.replace(/\s+/g, ' ').trim(), args]); return { rows }; } }; };
const tablesWithUid = schema => [...schema.matchAll(/create table if not exists (\w+) \(([\s\S]*?)\n\);/g)]
  .filter(m => /(^|[\s,(])uid text/.test(m[2])).map(m => m[1]);

test('every agent table that holds a person\'s data is forgotten with the account', () => {
  // forgotten elsewhere: agent.forgetPlan (plan versions, cards, actions) and forgetHealth (Apple Health days)
  const elsewhere = ['agent_plan_versions', 'agent_cards', 'agent_actions', 'agent_health_days'];
  const kept = ['agent_usage'];   // the cost books: its rows lose the person and the text instead
  const all = tablesWithUid(AGENT_SCHEMA);
  assert.ok(all.includes('agent_messages') && all.includes('agent_memories'), 'the schema was read');
  const missing = all.filter(t => !FORGET_DELETES.includes(t) && !elsewhere.includes(t) && !kept.includes(t));
  assert.deepEqual(missing, []);
});

test('the coach forgets the chat, and the AI log keeps no person and no text', async () => {
  const db = recorder();
  await forgetAgent(db, 'u1');
  for (const t of FORGET_DELETES) assert.ok(db.q.some(([sql, a]) => sql === `delete from ${t} where uid = $1` && a[0] === 'u1'), t);
  const log = db.q.find(([sql]) => sql.startsWith('update agent_usage'));
  assert.match(log[0], /uid = null/); assert.match(log[0], /prompt = null/); assert.match(log[0], /response = null/);
  assert.ok(!db.q.some(([sql]) => /delete from agent_usage/.test(sql)));
});

test('support requests go, with files never attached', async () => {
  const db = recorder();
  await forgetSupport(db, 'u1');
  assert.deepEqual(db.q.map(x => x[0]), ['delete from support_attachments where uid = $1', 'delete from support_tickets where uid = $1']);
});

test('the plan and credits go, the payment records stay', async () => {
  const db = recorder();
  await forgetBilling(db, 'u1');
  const sql = db.q.map(x => x[0]).join(' | ');
  assert.match(sql, /delete from billing_grants/); assert.match(sql, /delete from billing_credits/);
  assert.doesNotMatch(sql, /billing_invoices|billing_subscriptions|billing_customers/);
});

test('a running subscription is cancelled at Stripe, and one refusal does not stop the next', async () => {
  const db = recorder([{ provider_subscription_id: 'sub_a' }, { provider_subscription_id: 'sub_b' }]);
  const cancelled = [];
  const api = { del: async p => { if (p.endsWith('sub_a')) throw new Error('no such subscription'); cancelled.push(p); return { id: 'sub_b', status: 'canceled', items: { data: [] } }; }, get: async () => ({}), post: async () => ({}) };
  const errors = [];
  const stripe = createStripe({ db, billing: { load: async () => {}, grantFromSubscription: async () => {} }, api, origin: 'https://x.test', log: { error: (...a) => errors.push(a.join(' ')), log() {}, warn() {} } });
  const n = await stripe.endFor('u1');
  assert.deepEqual(cancelled, ['/subscriptions/sub_b']);
  assert.equal(errors.length >= 1, true);
  assert.equal(n, 1);
  assert.match(db.q[0][0], /from billing_subscriptions where uid = \$1 and provider = 'stripe' and ended_at is null/);
});
