/* App Store subscriptions (billing/apple.js): only what Apple signed counts, one subscription belongs to one account,
 * and notices that arrive late or twice change nothing. A throwaway certificate chain stands in for Apple's (made with
 * the openssl command). The part that files subscriptions needs a Postgres named by TEST_DATABASE_URL. */
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { verifyAppleJws, subscriptionState, createApple, APPLE_PRODUCTS } from '../billing/apple.js';
import { createStripe } from '../billing/stripe.js';

const DAY = 86400000;
let dir, chain, plain;
const ssl = (...a) => execFileSync('openssl', a, { cwd: dir, stdio: 'pipe' });
function makeChain(name, leafMark) {
  const f = x => name + '-' + x;
  const key = x => ssl('ecparam', '-name', 'prime256v1', '-genkey', '-noout', '-out', f(x + '.key'));
  const cert = (x, by, ext) => {
    fs.writeFileSync(path.join(dir, f(x + '.ext')), ext);
    ssl('req', '-new', '-key', f(x + '.key'), '-subj', '/CN=' + f(x), '-out', f(x + '.csr'));
    ssl('x509', '-req', '-in', f(x + '.csr'), '-days', '3650', '-extfile', f(x + '.ext'), '-out', f(x + '.pem'),
      ...(by ? ['-CA', f(by + '.pem'), '-CAkey', f(by + '.key'), '-set_serial', String(x.length)] : ['-signkey', f(x + '.key')]));
    return new crypto.X509Certificate(fs.readFileSync(path.join(dir, f(x + '.pem'))));
  };
  for (const x of ['root', 'mid', 'leaf']) key(x);
  const root = cert('root', null, 'basicConstraints=critical,CA:TRUE\n');
  const mid = cert('mid', 'root', 'basicConstraints=critical,CA:TRUE\n1.2.840.113635.100.6.2.1=ASN1:NULL\n');
  const leaf = cert('leaf', 'mid', 'basicConstraints=critical,CA:FALSE\n' + (leafMark ? '1.2.840.113635.100.6.11.1=ASN1:NULL\n' : ''));
  return { root: root.fingerprint256, x5c: [leaf, mid, root].map(c => c.raw.toString('base64')), key: crypto.createPrivateKey(fs.readFileSync(path.join(dir, f('leaf.key')))) };
}
const b64 = o => Buffer.from(JSON.stringify(o)).toString('base64url');
function sign(body, c = chain, head = {}) {
  const text = b64({ alg: 'ES256', x5c: c.x5c, ...head }) + '.' + b64({ signedDate: Date.now(), ...body });
  return text + '.' + crypto.sign('sha256', Buffer.from(text), { key: c.key, dsaEncoding: 'ieee-p1363' }).toString('base64url');
}
before(() => { dir = fs.mkdtempSync(path.join(os.tmpdir(), 'apple-')); chain = makeChain('a', true); plain = makeChain('b', false); });
after(() => fs.rmSync(dir, { recursive: true, force: true }));

test('a purchase is believed only when Apple signed it', () => {
  const root = chain.root, jws = sign({ hello: 1 });
  assert.equal(verifyAppleJws(jws, { root }).hello, 1);
  const no = (x, opt = { root }) => assert.throws(() => verifyAppleJws(x, opt), e => e.status === 400);
  no(jws, {});                                                   // a chain of somebody's own: the real root is asked for
  const [h, , s] = jws.split('.');
  no([h, b64({ hello: 2, signedDate: Date.now() }), s].join('.')); // the body changed
  no(sign({}, plain), { root: plain.root });                     // the right root, not an App Store certificate
  no(sign({}, { ...chain, key: plain.key }));                    // signed by another key
  no(sign({}, { ...chain, x5c: [plain.x5c[0], chain.x5c[1], chain.x5c[2]], key: plain.key })); // a leaf the chain never issued
  no(sign({}, chain, { alg: 'none' }));
  no(sign({ signedDate: Date.now() + DAY }));
  no(sign({ signedDate: Date.now() - 30 * DAY }));               // before the certificate existed
  no(''); no(null); no('a.b.c');
});

test('what a transaction says about the subscription', () => {
  const now = Date.now(), tx = { expiresDate: now + DAY };
  assert.deepEqual(subscriptionState(tx, null, now), { active: true, end: now + DAY, status: 'active', trialEnd: null, endedAt: null });
  assert.equal(subscriptionState({ ...tx, offerDiscountType: 'FREE_TRIAL' }, null, now).status, 'trialing');
  assert.equal(subscriptionState({ expiresDate: now - 1 }, null, now).status, 'expired');
  assert.equal(subscriptionState({ expiresDate: now - 1 }, { gracePeriodExpiresDate: now + DAY }, now).status, 'past_due');
  const back = subscriptionState({ ...tx, revocationDate: now - 5 }, null, now);
  assert.equal(back.active, false); assert.equal(back.endedAt, now - 5);
});

const url = process.env.TEST_DATABASE_URL;
test('App Store subscriptions on Postgres', { skip: !url }, async () => {
  const pg = (await import('pg')).default;
  const reset = new pg.Client({ connectionString: url });
  await reset.connect(); await reset.query('drop schema if exists billing_apple_test cascade'); await reset.query('create schema billing_apple_test'); await reset.end();
  const own = new URL(url); own.searchParams.set('options', '-c search_path=billing_apple_test');
  const { openBillingDb } = await import('../billing/db.js');
  const { createBilling } = await import('../billing/billing.js');
  const db = await openBillingDb(own.href);
  try {
    const users = [{ id: 'u1' }, { id: 'u2' }, { id: 'u3' }];
    const billing = createBilling({ db, listUsers: () => users });
    await billing.load();
    const apple = createApple({ db, billing, bundleIds: ['com.serviggo.gmygym'], userById: id => users.find(u => u.id === id) || null, verify: j => verifyAppleJws(j, { root: chain.root }), log: { error() {} } });
    const token = await apple.tokenFor('u1');
    assert.match(token, /^[0-9a-f-]{36}$/); assert.equal(await apple.tokenFor('u1'), token);
    const now = Date.now();
    const t1 = { bundleId: 'com.serviggo.gmygym', productId: 'com.serviggo.gmygym.pro.month', originalTransactionId: '100', transactionId: '100', appAccountToken: token,
      purchaseDate: now - 1000, expiresDate: now + 30 * DAY, price: 9990, currency: 'USD', environment: 'Production', signedDate: now - 900 };
    const bought = sign(t1);

    const r = await apple.claim(users[0], bought);
    assert.equal(r.active, true);
    assert.equal(billing.planOf(users[0]).plan, 'pro'); assert.equal(billing.planOf(users[0]).credits, 600);
    await apple.claim(users[0], bought);   // twice is once
    assert.deepEqual((await db.query('select amount_minor, currency, status from billing_invoices')).rows, [{ amount_minor: 999, currency: 'USD', status: 'paid' }]);

    // Another account cannot use the same purchase, nor another app's.
    await assert.rejects(apple.claim(users[1], bought), e => e.status === 409 && e.code === 'other-account');
    await assert.rejects(apple.claim(users[1], sign({ ...t1, originalTransactionId: '101', bundleId: 'com.other' })), e => e.status === 400);
    await assert.rejects(apple.claim(users[1], sign({ ...t1, originalTransactionId: '101', productId: 'com.other.month' })), e => e.status === 400);
    assert.equal(billing.isPaid(users[1]), false);

    // Subscribed through Apple: the web does not sell a second one.
    await db.query(`insert into billing_prices (id, plan_id, provider, provider_price_id, currency, amount_minor, interval) values ('pro-month','pro','stripe','price_1','USD',999,'month')`);
    const stripe = createStripe({ db, billing, api: { post: async (p, b) => ({ id: 'cus_' + b?.metadata?.uid, url: 'https://pay' }) }, origin: 'https://x.test' });
    await assert.rejects(stripe.checkout(users[0], 'pro-month'), e => e.code === 'subscribed');
    assert.equal((await stripe.checkout(users[1], 'pro-month')).url, 'https://pay');

    const note = (id, type, tx, renewal) => apple.handle(sign({ notificationUUID: id, notificationType: type, data: { signedTransactionInfo: sign(tx), ...(renewal ? { signedRenewalInfo: sign(renewal) } : {}) } }));
    const sub = async () => (await db.query(`select * from billing_subscriptions where provider_subscription_id = '100'`)).rows[0];
    await note('n1', 'DID_CHANGE_RENEWAL_STATUS', { ...t1, signedDate: now - 500 }, { autoRenewStatus: 0, signedDate: now - 500 });
    assert.equal((await sub()).cancel_at_period_end, true); assert.equal(billing.isPaid(users[0]), true);

    // A renewal, then a refund of the month before: this month is still paid.
    const t2 = { ...t1, transactionId: '102', purchaseDate: now - 400, expiresDate: now + 60 * DAY, signedDate: now - 300 };
    assert.equal(await note('n2', 'DID_RENEW', t2, { autoRenewStatus: 1, signedDate: now - 300 }), 'done');
    assert.equal(await note('n2', 'DID_RENEW', t2), 'seen');
    await note('n3', 'REFUND', { ...t1, revocationDate: now - 250, signedDate: now - 200 });
    assert.equal(billing.isPaid(users[0]), true); assert.equal((await sub()).cancel_at_period_end, false);
    // This month refunded: Pro ends, and handing in the receipt from before the refund does not bring it back.
    await note('n4', 'REFUND', { ...t2, revocationDate: now - 150, signedDate: now - 100 });
    assert.equal(billing.isPaid(users[0]), false);
    assert.equal((await apple.claim(users[0], sign(t2))).active, false);
    assert.equal(billing.isPaid(users[0]), false);
    assert.equal((await db.query('select sum(amount_minor)::int as n from billing_invoices')).rows[0].n, 0);

    // A sandbox purchase (App Review, TestFlight) works and is not income. A notice first, the app after.
    const box = { ...t1, originalTransactionId: '200', transactionId: '200', environment: 'Sandbox', appAccountToken: await apple.tokenFor('u3') };
    await note('n5', 'SUBSCRIBED', box);
    assert.equal(billing.isPaid(users[2]), true);
    assert.equal((await db.query(`select 1 from billing_invoices where subscription_id = '200'`)).rowCount, 0);
    // The account is deleted: Apple's next renewal gives nobody a plan, and a new account may take the subscription.
    users.splice(2, 1);
    await db.query(`delete from billing_grants where uid = 'u3'`);
    await note('n6', 'DID_RENEW', { ...box, transactionId: '201', purchaseDate: now - 50, signedDate: now - 40 });
    assert.equal((await db.query(`select 1 from billing_grants where uid = 'u3'`)).rowCount, 0);
    assert.equal((await apple.claim(users[1], sign({ ...box, transactionId: '201', purchaseDate: now - 50, signedDate: now - 30 }))).active, true);
    assert.equal(billing.isPaid(users[1]), true);

    // Not ours, or a test from App Store Connect: stored, nothing else.
    assert.equal(await apple.handle(sign({ notificationUUID: 'n7', notificationType: 'TEST', data: {} })), 'done');
    await assert.rejects(apple.handle('x.y.z'), e => e.status === 400);
    assert.deepEqual(apple.products().map(p => p.id), Object.keys(APPLE_PRODUCTS));
  } finally { await db.end(); }
});
