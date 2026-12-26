import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createPlans, FREE_GYMS } from '../plans.js';

test('no plans without PAID_EMAILS: everyone may do everything', () => {
  const p = createPlans({});
  assert.equal(p.enabled, false);
  assert.equal(p.isPaid({ id: 'u' }), true);
  assert.equal(p.planOf({ id: 'u' }), null);
});

test('a paid account is one whose address is named, however it is written, or that is marked paid', () => {
  const p = createPlans({ PAID_EMAILS: ' Ada@Example.com , bob@example.com,,not-an-address' });
  assert.equal(p.enabled, true);
  assert.equal(p.isPaid({ google: { email: 'ada@example.com' } }), true);
  assert.equal(p.isPaid({ email: 'BOB@example.com' }), true);
  assert.equal(p.isPaid({ google: { email: 'eve@example.com' } }), false);
  assert.equal(p.isPaid({ name: 'not-an-address' }), false);
  assert.equal(p.isPaid({ paid: true }), true);
  assert.equal(p.isPaid(null), false);
  assert.deepEqual(p.planOf({ email: 'eve@example.com' }), { tier: 'free', ai: false, gyms: FREE_GYMS });
  assert.deepEqual(p.planOf({ email: 'ada@example.com' }), { tier: 'paid', ai: true, gyms: null });
});

test('PLANS=1 alone makes everyone free until somebody is marked paid', () => {
  const p = createPlans({ PLANS: '1' });
  assert.equal(p.isPaid({ email: 'a@b.c' }), false);
  assert.equal(p.isPaid({ paid: true }), true);
});

// The two places a plan is enforced on the server: the Coach's routes and sharing a gym.
test('the Coach answers 402 to a free account and works for a paid one', async () => {
  process.env.DATA_DIR = (await import('node:fs')).mkdtempSync((await import('node:path')).join((await import('node:os')).tmpdir(), 'plans-'));
  const cfg = await import('../coach/config.js');
  const { coachRoutes } = await import('../coach/routes.js');
  cfg.reset(); cfg.save({ enabled: true, provider: 'fixture', auth: {}, models: {}, providerOptions: {}, boundUid: {} });
  const plans = createPlans({ PAID_EMAILS: 'ada@example.com' });
  const as = user => coachRoutes({ json: (res, status, body) => { res.status = status; res.body = body; }, readBody: async r => r.body || {}, readSession: () => user, requireAdmin: () => true, isPaid: plans.isPaid });
  const res = {};
  await as({ id: 'u-free', email: 'eve@example.com' })['GET /api/coach/status']({}, res);
  assert.equal(res.status, 402);
  assert.equal(res.body.code, 'paid');
  const ok = {};
  await as({ id: 'u-paid', google: { email: 'Ada@example.com' } })['GET /api/coach/status']({}, ok);
  assert.equal(ok.status, 200);
});

test('a free account shares up to its limit of gyms; changing one it shares is always allowed', async () => {
  const { gymRoutes } = await import('../gym-routes.js');
  const saved = [];
  const gyms = { mine: () => [{ id: 'g1', mine: true }, { id: 'g2', mine: true }, { id: 'j1', joined: true }], save: (uid, body) => { saved.push(body); return { id: body.id || 'g3', name: body.name, visibility: 'code' }; } };
  const routes = gymRoutes({ json: (res, status, body) => { res.status = status; res.body = body; }, readBody: async r => r.body, readSession: () => ({ id: 'u' }), gyms, gymLimit: () => 2 });
  const res = {};
  await routes['POST /api/gyms/save']({ body: { name: 'Third' } }, res);
  assert.equal(res.status, 402);
  assert.equal(res.body.code, 'plan');
  const upd = {};
  await routes['POST /api/gyms/save']({ body: { id: 'g1', name: 'First, renamed' } }, upd);
  assert.equal(upd.status, 200);
  assert.equal(saved.length, 1);
});
