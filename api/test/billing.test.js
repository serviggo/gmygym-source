/* Billing (billing/): rights from grants, the credit ledger, Stripe's webhook and its events, and
 * the admin's numbers. The pure parts always run; the rest needs a Postgres that may be written
 * to, named by TEST_DATABASE_URL (the billing tables are dropped first). */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { activeGrant, createBilling, createEntitlements, publicPlans } from '../billing/billing.js';
import { billingRoutes } from '../billing/routes.js';
import { SEED_PLANS } from '../billing/db.js';
import { formEncode, verifyWebhook, signPayload, createStripe } from '../billing/stripe.js';
import { createPlans } from '../plans.js';

const DAY = 86400000;
const PLANS = new Map([['free', { id: 'free', rank: 0, rights: { ai: false, gyms: 2 } }], ['pro', { id: 'pro', rank: 10, rights: { ai: true, gyms: null, credits: 600 } }], ['team', { id: 'team', rank: 100, rights: { ai: true, credits: null } }]]);

test('the best active grant wins: rank first, then the later end; ended, future and revoked ones do not count', () => {
  const now = Date.parse('2026-11-12T12:00:00Z');
  const g = (plan_id, from, to, extra = {}) => ({ plan_id, starts_at: new Date(now + from * DAY), ends_at: to == null ? null : new Date(now + to * DAY), revoked_at: null, ...extra });
  assert.equal(activeGrant([], PLANS, now), null);
  assert.equal(activeGrant([g('pro', -10, -1)], PLANS, now), null);
  assert.equal(activeGrant([g('pro', 1, 30)], PLANS, now), null);
  assert.equal(activeGrant([g('pro', -1, 30, { revoked_at: new Date() })], PLANS, now), null);
  assert.equal(activeGrant([g('pro', -1, 5), g('team', -1, 2)], PLANS, now).plan.id, 'team');
  assert.equal(activeGrant([g('pro', -1, 5), g('pro', -1, null)], PLANS, now).grant.ends_at, null);
  assert.equal(activeGrant([g('gone', -1, 5)], PLANS, now), null);
});

test('the home page sees free and the plans on sale, and nothing a visitor should not', async () => {
  const plans = [...SEED_PLANS.map(p => ({ ...p, active: true })),
    { id: 'old', name: 'Old', rank: 5, active: false, rights: { ai: true } },
    { id: 'plus', name: 'Plus', rank: 20, active: true, rights: { ai: true, gyms: 9, credits: 2000, models: { chat: 'secret-model' } } }];
  const prices = [   // stripe.prices(): only active prices with a Stripe id, of active plans or packs
    { id: 'pro-month', plan: 'pro', name: 'Pro', currency: 'USD', amount: 900, interval: 'month', trialDays: 7, credits: 0 },
    { id: 'pro-year', plan: 'pro', name: 'Pro', currency: 'USD', amount: 9000, interval: 'year', trialDays: 7, credits: 0 },
    { id: 'plus-month', plan: 'plus', name: 'Plus', currency: 'USD', amount: 1900, interval: 'month', trialDays: 0, credits: 0 },
    { id: 'old-month', plan: 'old', name: 'Old', currency: 'USD', amount: 500, interval: 'month', trialDays: 0, credits: 0 },
    { id: 'pack-300', plan: null, name: null, currency: 'USD', amount: 500, interval: null, trialDays: 0, credits: 300 },
  ];
  const out = publicPlans(plans, prices);
  // team has no price (internal), old is off sale, a credit pack is not a plan
  assert.deepEqual(out.map(p => p.id), ['free', 'pro', 'plus']);
  assert.deepEqual(out[0], { id: 'free', name: 'Free', ai: false, gyms: null, channels: false, credits: 0, prices: [] });
  assert.deepEqual(out[1].prices, [{ amount: 900, currency: 'USD', interval: 'month', trialDays: 7 }, { amount: 9000, currency: 'USD', interval: 'year', trialDays: 7 }]);
  assert.equal(out[1].gyms, null);
  assert.equal(JSON.stringify(out).includes('secret-model'), false, 'which model a plan uses is not public');
  assert.equal(JSON.stringify(out).includes('pro-month'), false);
  // Without Stripe only free is left; the route needs no session.
  assert.deepEqual(publicPlans(plans, []).map(p => p.id), ['free']);
  let sent = null;
  const routes = billingRoutes({ json: (res, status, body) => { sent = { status, body }; }, readBody: async () => ({}), readSession: () => null, requireAdmin: () => null, db: null,
    billing: { plans: () => plans }, stripe: { prices: async () => prices } });
  await routes['GET /api/billing/plans']({}, {});
  assert.equal(sent.status, 200);
  assert.deepEqual(sent.body.plans.map(p => p.id), ['free', 'pro', 'plus']);
});

test('Stripe form fields nest, and a webhook is only believed with its signature, in time', () => {
  assert.equal(formEncode({ mode: 'subscription', line_items: [{ price: 'p_1', quantity: 1 }], metadata: { uid: 'u' }, skip: null }).toString(),
    'mode=subscription&line_items%5B0%5D%5Bprice%5D=p_1&line_items%5B0%5D%5Bquantity%5D=1&metadata%5Buid%5D=u');
  const raw = JSON.stringify({ id: 'evt_1', type: 'invoice.paid' });
  const ok = signPayload(raw, 'whsec_x');
  assert.equal(verifyWebhook(raw, ok, 'whsec_x').id, 'evt_1');
  assert.throws(() => verifyWebhook(raw, ok, 'whsec_other'), /bad signature/);
  assert.throws(() => verifyWebhook(raw + ' ', ok, 'whsec_x'), /bad signature/);
  assert.throws(() => verifyWebhook(raw, signPayload(raw, 'whsec_x', Math.floor(Date.now() / 1000) - 3600), 'whsec_x'), /too old/);
  assert.throws(() => verifyWebhook(raw, '', 'whsec_x'), /bad signature/);
  assert.throws(() => verifyWebhook(raw, ok, ''), /bad signature/);
});

test('until the tables are loaded, the PAID_EMAILS rule answers', async () => {
  const e = createEntitlements(createPlans({ PAID_EMAILS: 'a@x.ch' }));
  assert.equal(e.isPaid({ id: 'u', email: 'a@x.ch' }), true);
  assert.equal(e.isPaid({ id: 'v', email: 'b@x.ch' }), false);
  assert.equal(e.canSpend({ id: 'u', email: 'a@x.ch' }, 'chat').ok, true);
  assert.equal(e.billing, null);
});

const url = process.env.TEST_DATABASE_URL;
test('billing on Postgres: grants, credits, Stripe events, the admin view', { skip: !url }, async () => {
  // Its own schema: the agent's tests drop and make agent_usage in the same database, in parallel.
  const pg = (await import('pg')).default;
  const reset = new pg.Client({ connectionString: url });
  await reset.connect();
  await reset.query('drop schema if exists billing_test cascade');
  await reset.query('create schema billing_test');
  await reset.end();
  const own = new URL(url);
  own.searchParams.set('options', '-c search_path=billing_test');
  const { openBillingDb } = await import('../billing/db.js');
  const { billingRoutes } = await import('../billing/routes.js');
  const db = await openBillingDb(own.toString());
  const users = [
    { id: 'owner', name: 'Owner', admin: true, google: { email: 'own@x.ch' } },
    { id: 'friend', name: 'Friend', google: { email: 'friend@x.ch' } },
    { id: 'new', name: 'New', google: { email: 'new@x.ch' } },
  ];
  let clock = Date.now();
  const billing = createBilling({ db, listUsers: () => users, isAdmin: u => !!u.admin, fallback: createPlans({ PAID_EMAILS: 'friend@x.ch' }), now: () => clock, log: { error() {} } });
  await billing.load();

  // The accounts that were paid before billing keep it: the admin without a credit meter.
  assert.deepEqual([billing.rightsOf('owner').plan, billing.rightsOf('friend').plan, billing.rightsOf('new').plan], ['team', 'pro', 'free']);
  assert.equal(billing.planOf(users[0]).credits, null);
  assert.equal(billing.planOf(users[1]).credits, 600);
  const { features, ...freePlan } = billing.planOf(users[2]);
  assert.equal(features.chat, false);
  assert.deepEqual(freePlan, { tier: 'free', plan: 'free', name: 'Free', ai: false, gyms: null, channels: false, until: null, source: null, credits: 0, monthly: 0 });
  // A second start seeds nothing twice.
  await billing.load();
  assert.equal((await db.query("select count(*)::int n from billing_grants where source = 'migration'")).rows[0].n, 2);
  assert.equal((await db.query("select count(*)::int n from billing_credits where reason = 'period'")).rows[0].n, 1);

  // Spending: the cost of the action, never below zero, and a refund gives it back.
  assert.deepEqual(await billing.spend('friend', 'diet', 'job:1'), { ok: true, cost: 20, balance: 580 });
  assert.deepEqual(await billing.spend('owner', 'diet'), { ok: true, cost: 0, balance: 0 });
  assert.equal((await billing.spend('new', 'chat')).code, 'paid');
  await billing.refund('friend', 'diet', 'job:1');
  assert.equal(billing.balanceOf('friend'), 600);
  await billing.addCredits('friend', -595, { reason: 'manual' });
  assert.equal(billing.balanceOf('friend'), 5);
  assert.deepEqual(billing.canSpend('friend', 'plan'), { ok: false, code: 'credits', cost: 10, balance: 5 });
  assert.equal((await billing.spend('friend', 'chat_photo')).balance, 2);
  // Two spends at once cannot both take the last credits.
  const both = await Promise.all([billing.spend('friend', 'adapt'), billing.spend('friend', 'adapt')]);
  assert.deepEqual(both.map(r => r.ok).sort(), [false, true]);
  assert.equal(billing.balanceOf('friend'), 0);

  // A grant by hand, for 7 days: rights now, gone after, and its monthly credits with it.
  const g = await billing.grant({ uid: 'new', plan: 'pro', days: 7, note: 'trial', by: 'owner' });
  assert.equal(billing.rightsOf('new').ai, true);
  assert.equal(billing.balanceOf('new'), 600);
  await assert.rejects(billing.grant({ uid: 'new', plan: 'nope' }), /no such plan/);
  clock += 8 * DAY;
  assert.equal(billing.rightsOf('new').ai, false);
  assert.equal(billing.planOf(users[2]).credits, 0);
  clock -= 8 * DAY;
  assert.equal(await billing.revoke({ id: Number(g.id) }), 1);
  assert.equal(billing.rightsOf('new').plan, 'free');

  /* ---- Stripe ---- */
  await db.query("insert into billing_prices (id, plan_id, provider, provider_price_id, currency, amount_minor, interval, trial_days) values ('pro-month','pro','stripe','price_m','USD',999,'month',7)");
  await db.query("insert into billing_prices (id, provider, provider_price_id, currency, amount_minor, credits) values ('pack-300','stripe','price_p','USD',499,300)");
  const sent = [];
  const end = Math.floor(clock / 1000) + 30 * 86400;
  const subObj = (status, extra = {}) => ({ id: 'sub_1', customer: 'cus_1', status, metadata: { uid: 'new', price: 'pro-month' }, current_period_start: end - 30 * 86400, current_period_end: end, items: { data: [{ price: { id: 'price_m' } }] }, ...extra });
  const api = {
    post: async (path, body) => { sent.push([path, body]); return path === '/customers' ? { id: 'cus_1' } : { url: 'https://stripe.test/' + path.split('/')[1] }; },
    get: async path => { assert.equal(path, '/subscriptions/sub_1'); return subObj('trialing'); },
  };
  const stripe = createStripe({ db, billing, api, origin: 'https://afitapp.test', log: { error() {} } });
  assert.deepEqual((await stripe.prices()).map(p => [p.id, p.amount, p.interval, p.credits]), [['pro-month', 999, 'month', 0], ['pack-300', 499, null, 300]]);
  assert.deepEqual(await stripe.checkout(users[2], 'pro-month'), { url: 'https://stripe.test/checkout' });
  const session = sent.find(s => s[0] === '/checkout/sessions')[1];
  assert.equal(session.mode, 'subscription');
  assert.equal(session.client_reference_id, 'new');
  assert.equal(session.subscription_data.trial_period_days, 7);
  assert.equal(session.line_items[0].price, 'price_m');
  await assert.rejects(stripe.checkout(users[2], 'nope'), /no such price/);

  // Checkout done → the subscription and its grant; the same event again changes nothing.
  const done = { id: 'evt_1', type: 'checkout.session.completed', data: { object: { id: 'cs_1', mode: 'subscription', customer: 'cus_1', subscription: 'sub_1', client_reference_id: 'new', metadata: { uid: 'new', price: 'pro-month' }, customer_details: { email: 'new@x.ch', address: { country: 'TR' } } } } };
  assert.equal(await stripe.handle(done), 'done');
  assert.equal(await stripe.handle(done), 'seen');
  assert.equal(billing.rightsOf('new').source, 'subscription');
  assert.equal(billing.rightsOf('new').plan, 'pro');
  assert.equal(billing.balanceOf('new'), 600);
  await assert.rejects(stripe.checkout(users[2], 'pro-month'), /already have a subscription/);
  // Paid: income. A refund: negative income.
  await stripe.handle({ id: 'evt_2', type: 'invoice.paid', data: { object: { id: 'in_1', customer: 'cus_1', subscription: 'sub_1', amount_paid: 999, currency: 'usd', hosted_invoice_url: 'https://stripe.test/in_1', status_transitions: { paid_at: Math.floor(Date.now() / 1000) }, lines: { data: [{ period: { start: end - 30 * 86400, end } }] } } } });
  await stripe.handle({ id: 'evt_3', type: 'charge.refunded', data: { object: { id: 'ch_1', customer: 'cus_1', amount_refunded: 200, currency: 'usd' } } });
  // A credit pack: 300 on top, and income.
  await stripe.handle({ id: 'evt_4', type: 'checkout.session.completed', data: { object: { id: 'cs_2', mode: 'payment', payment_status: 'paid', customer: 'cus_1', client_reference_id: 'new', amount_total: 499, currency: 'usd', metadata: { uid: 'new', price: 'pack-300' } } } });
  assert.equal(billing.balanceOf('new'), 900);
  // Cancelled at the period end: still paid until then. Deleted: over.
  await stripe.handle({ id: 'evt_5', type: 'customer.subscription.updated', data: { object: subObj('active', { cancel_at_period_end: true }) } });
  assert.equal(billing.rightsOf('new').ai, true);
  assert.ok(Date.parse(billing.rightsOf('new').until) > clock + 30 * DAY);
  await stripe.handle({ id: 'evt_6', type: 'customer.subscription.deleted', data: { object: subObj('canceled', { ended_at: Math.floor(clock / 1000) }) } });
  assert.equal(billing.rightsOf('new').ai, false);
  assert.equal((await db.query('select count(*)::int n from billing_grants where source = \'subscription\'')).rows[0].n, 1);
  assert.deepEqual(await stripe.portal(users[2]), { url: 'https://stripe.test/billing_portal' });

  // The Stripe account bills for another product too: its events reach this endpoint and are
  // taken as read, changing nothing here (no error, so Stripe does not retry; no income counted).
  const before = (await db.query('select count(*)::int n, coalesce(sum(amount_minor),0)::int m from billing_invoices')).rows[0];
  const subsBefore = (await db.query('select count(*)::int n from billing_subscriptions')).rows[0].n;
  assert.equal(await stripe.handle({ id: 'evt_o1', type: 'customer.subscription.created', data: { object: { id: 'sub_other', customer: 'cus_other', status: 'active', items: { data: [{ price: { id: 'price_other_product' } }] } } } }), 'done');
  await stripe.handle({ id: 'evt_o2', type: 'invoice.paid', data: { object: { id: 'in_other', customer: 'cus_other', subscription: 'sub_other', amount_paid: 23000, currency: 'usd' } } });
  await stripe.handle({ id: 'evt_o3', type: 'charge.refunded', data: { object: { id: 'ch_other', customer: 'cus_other', amount_refunded: 500, currency: 'usd' } } });
  await stripe.handle({ id: 'evt_o4', type: 'checkout.session.completed', data: { object: { id: 'cs_other', mode: 'payment', payment_status: 'paid', customer: 'cus_other', client_reference_id: 'friend', amount_total: 12000, currency: 'usd', metadata: {} } } });
  assert.deepEqual((await db.query('select count(*)::int n, coalesce(sum(amount_minor),0)::int m from billing_invoices')).rows[0], before);
  assert.equal((await db.query('select count(*)::int n from billing_subscriptions')).rows[0].n, subsBefore);

  /* ---- the admin's numbers ---- */
  await db.query("insert into agent_usage (uid, kind, model, cost_usd) values ('friend','chat','gpt-5-mini',0.012), ('friend','coach:diet','gpt-5.5',0.21), ('new','chat','gpt-5-mini',0.004)");
  const out = [];
  const json = (res, status, body) => out.push({ status, body });
  const routes = billingRoutes({
    json, readBody: async req => req.body || {}, readSession: req => users.find(u => u.id === req.uid) || null,
    requireAdmin: (req, res) => { const u = users.find(x => x.id === req.uid); if (!u?.admin) { json(res, 403, { error: 'forbidden' }); return null; } return u; },
    db, billing, stripe, webhookSecret: 'whsec_x', listUsers: () => users, isAdmin: u => !!u.admin,
  });
  const call = async (key, req) => { out.length = 0; await routes[key]({ url: '/x', headers: {}, ...req }, {}); return out[0]; };

  assert.equal((await call('GET /api/admin/billing/users', { uid: 'friend' })).status, 403);
  const list = (await call('GET /api/admin/billing/users', { uid: 'owner' })).body;
  const row = id => list.users.find(u => u.id === id);
  assert.equal(row('friend').cost.total, 0.222);
  assert.equal(row('friend').calls, 2);
  assert.deepEqual(row('new').paid, { USD: 999 - 200 + 499 });
  assert.equal(row('owner').credits, null);
  assert.equal(row('friend').email, 'friend@x.ch');
  const over = (await call('GET /api/admin/billing/overview', { uid: 'owner', url: '/api/admin/billing/overview?bucket=month' })).body;
  assert.equal(over.series.length, 12);
  assert.equal(over.totals.costUsd, 0.226);
  assert.deepEqual(over.totals.income, { USD: 1298 });
  assert.equal(over.byKind[0].kind, 'coach:diet');
  assert.ok(over.totals.credits >= 20);
  const one = (await call('GET /api/admin/billing/user', { uid: 'owner', url: '/api/admin/billing/user?uid=new' })).body;
  assert.equal(one.invoices.length, 3);
  assert.ok(one.grants.some(x => x.source === 'subscription'));
  // Give and take by hand.
  const gave = (await call('POST /api/admin/billing/grant', { uid: 'owner', body: { uid: 'new', plan: 'pro', days: 30, note: 'friend' } })).body;
  assert.equal(gave.rights.plan, 'pro');
  assert.equal((await call('POST /api/admin/billing/credits', { uid: 'owner', body: { uid: 'new', credits: 50 } })).body.balance, billing.balanceOf('new'));
  assert.equal((await call('POST /api/admin/billing/grant', { uid: 'owner', body: { uid: 'ghost', plan: 'pro' } })).status, 404);
  assert.equal((await call('POST /api/admin/billing/revoke', { uid: 'owner', body: { uid: 'new' } })).body.rights.plan, 'free');
  // The account's own page.
  const mine = (await call('GET /api/billing', { uid: 'friend' })).body;
  assert.equal(mine.plan.plan, 'pro');
  assert.equal(mine.stripe, true);
  assert.equal(mine.prices.length, 2);
  assert.equal(mine.costs.diet, 20);
  assert.equal((await call('GET /api/billing', {})).status, 401);
  await db.end();
});
