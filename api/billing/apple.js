// App Store subscriptions (docs/dev/BILLING.md, "Apple"): the iPhone app buys with StoreKit 2 and sends the signed
// transaction here (POST /api/billing/apple/verify); Apple sends renewals, cancellations and refunds to
// POST /api/billing/apple/notify (App Store Server Notifications V2). Both are JWS signed by Apple, checked here with
// node:crypto against Apple's own root certificate, so there is no key to keep and no SDK. A subscription becomes the
// same grant as one from Stripe.
import crypto from 'node:crypto';

// Apple Root CA - G3, SHA-256 (https://www.apple.com/certificateauthority/).
export const APPLE_ROOT = '63:34:3A:BF:B8:9A:6A:03:EB:B5:7E:9B:3F:5F:A7:BE:7C:4F:5C:75:6F:30:17:B3:A8:C4:88:C3:65:3E:91:79';
// The marks Apple puts in the certificates that sign App Store data (1.2.840.113635.100.6.11.1 on the leaf,
// .6.2.1 on the one above it), as DER: other certificates under the same root must not count.
const LEAF_OID = Buffer.from('060a2a864886f76364060b01', 'hex');
const MID_OID = Buffer.from('060a2a864886f76364060201', 'hex');

// What the iPhone app sells: the product ids as they are made in App Store Connect. The price is set there.
export const APPLE_PRODUCTS = Object.freeze({
  'com.serviggo.gmygym.pro.month': { plan: 'pro', interval: 'month' },
  'com.serviggo.gmygym.pro.year': { plan: 'pro', interval: 'year' },
});

const bad = (msg, status = 400, code) => Object.assign(new Error(msg), { status, ...(code ? { code } : {}) });
const parse = b64 => JSON.parse(Buffer.from(b64, 'base64url').toString('utf8'));

/** The payload of a JWS Apple signed, or throws (400). `root` is another root's fingerprint in the tests only. */
export function verifyAppleJws(jws, { root = APPLE_ROOT, now = Date.now() } = {}) {
  try {
    const parts = String(jws || '').split('.');
    if (parts.length !== 3) throw new Error('not a JWS');
    const head = parse(parts[0]);
    if (head.alg !== 'ES256' || !Array.isArray(head.x5c) || head.x5c.length !== 3) throw new Error('header');
    const [leaf, mid, top] = head.x5c.map(c => new crypto.X509Certificate(Buffer.from(c, 'base64')));
    if (top.fingerprint256 !== root) throw new Error('not Apple\'s root');
    if (!mid.ca || !leaf.checkIssued(mid) || !mid.checkIssued(top)) throw new Error('chain');
    if (!leaf.verify(mid.publicKey) || !mid.verify(top.publicKey)) throw new Error('chain signature');
    if (!leaf.raw.includes(LEAF_OID) || !mid.raw.includes(MID_OID)) throw new Error('not an App Store certificate');
    const good = crypto.verify('sha256', Buffer.from(parts[0] + '.' + parts[1]), { key: leaf.publicKey, dsaEncoding: 'ieee-p1363' }, Buffer.from(parts[2], 'base64url'));
    if (!good) throw new Error('signature');
    const body = parse(parts[1]);
    // The certificates had to be valid when it was signed: Apple replaces them, and old receipts stay good.
    const at = Number(body.signedDate);
    if (!Number.isFinite(at) || at > now + 5 * 60000) throw new Error('signed date');
    for (const c of [leaf, mid, top]) if (at < Date.parse(c.validFrom) || at > Date.parse(c.validTo)) throw new Error('certificate dates');
    return body;
  } catch (e) { throw bad('not signed by Apple: ' + e.message); }
}

/** What a transaction (with its renewal info, when Apple sent it) says about the subscription now. Pure. */
export function subscriptionState(tx, renewal, now = Date.now()) {
  const grace = Number(renewal?.gracePeriodExpiresDate) || 0;
  const paidTo = Number(tx.expiresDate) || 0;
  const revoked = Number(tx.revocationDate) || 0;
  const end = revoked || Math.max(paidTo, grace);
  const active = !revoked && end > now;
  const trial = tx.offerDiscountType === 'FREE_TRIAL';
  const status = revoked ? 'canceled' : !active ? 'expired' : paidTo <= now ? 'past_due' : trial ? 'trialing' : 'active';
  return { active, end, status, trialEnd: trial ? paidTo : null, endedAt: active ? null : end };
}

/**
 * @param bundleIds  the app ids whose purchases count (APPLE_BUNDLE_IDS)
 * @param userById   id → the account, or null when it is gone
 * @param verify     verifyAppleJws (the tests hand in their own root)
 */
export function createApple({ db, billing, bundleIds = [], userById = () => null, verify = verifyAppleJws, now = () => Date.now(), log = console }) {
  const date = ms => (ms ? new Date(Number(ms)) : null);

  /** The UUID StoreKit files an account's purchases under (appAccountToken): made once, says nothing about them. */
  async function tokenFor(uid) {
    await db.query('insert into billing_customers (uid, provider, provider_customer_id) values ($1,\'apple\',$2) on conflict (uid, provider) do nothing', [uid, crypto.randomUUID()]);
    return (await db.query('select provider_customer_id from billing_customers where uid = $1 and provider = \'apple\'', [uid])).rows[0].provider_customer_id;
  }
  const uidOfToken = async token => (token ? (await db.query('select uid from billing_customers where provider = \'apple\' and provider_customer_id = $1', [String(token).toLowerCase()])).rows[0]?.uid || null : null);
  const rowOf = async id => (await db.query('select * from billing_subscriptions where provider = \'apple\' and provider_subscription_id = $1', [id])).rows[0] || null;
  const ours = tx => bundleIds.includes(tx.bundleId) && Object.hasOwn(APPLE_PRODUCTS, tx.productId) && !!tx.originalTransactionId && Number(tx.expiresDate) > 0;

  /** Files one transaction for `uid`: the subscription, what was paid or refunded, and the grant. */
  async function file(uid, tx, renewal) {
    const { plan } = APPLE_PRODUCTS[tx.productId];
    const id = String(tx.originalTransactionId);
    const s = subscriptionState(tx, renewal, now());
    const was = await rowOf(id);
    const cancels = renewal ? renewal.autoRenewStatus === 0 : was?.raw?.tx?.transactionId === tx.transactionId ? was.cancel_at_period_end : false;
    const raw = { purchaseDate: Number(tx.purchaseDate) || 0, signedDate: Math.max(Number(tx.signedDate) || 0, Number(renewal?.signedDate) || 0), tx, renewal: renewal || null };
    // Notices arrive out of order, and a receipt from before a refund stays validly signed. Only the latest period,
    // as last signed, says what the subscription is: anything older changes nothing here.
    const r = await db.query(`insert into billing_subscriptions (uid, provider, provider_subscription_id, plan_id, price_id, status, current_period_start, current_period_end, trial_end, cancel_at_period_end, canceled_at, ended_at, raw)
      values ($1,'apple',$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)
      on conflict (provider, provider_subscription_id) do update set uid = excluded.uid, plan_id = excluded.plan_id, price_id = excluded.price_id, status = excluded.status,
        current_period_start = excluded.current_period_start, current_period_end = excluded.current_period_end, trial_end = excluded.trial_end,
        cancel_at_period_end = excluded.cancel_at_period_end, canceled_at = excluded.canceled_at, ended_at = excluded.ended_at, raw = excluded.raw, updated_at = now()
      where ((billing_subscriptions.raw->>'purchaseDate')::bigint, (billing_subscriptions.raw->>'signedDate')::bigint) <= ((excluded.raw->>'purchaseDate')::bigint, (excluded.raw->>'signedDate')::bigint)`,
      [uid, id, plan, tx.productId, s.status, date(tx.purchaseDate), date(s.end), date(s.trialEnd), cancels, date(tx.revocationDate), date(s.endedAt), JSON.stringify(raw)]);
    // Purchases in Apple's sandbox (TestFlight, App Review) work like real ones, but nobody paid.
    const minor = Math.round((Number(tx.price) || 0) / 10);   // Apple counts in thousandths
    if (tx.environment === 'Production' && minor > 0) {
      const line = (key, amount, status, at) => db.query(`insert into billing_invoices (uid, provider, provider_invoice_id, subscription_id, amount_minor, currency, status, period_start, period_end, paid_at)
        values ($1,'apple',$2,$3,$4,$5,$6,$7,$8,$9) on conflict (provider, provider_invoice_id) do nothing`,
        [uid, key, id, amount, String(tx.currency || 'USD').toUpperCase(), status, date(tx.purchaseDate), date(tx.expiresDate), date(at)]);
      await line(String(tx.transactionId), minor, 'paid', tx.purchaseDate);
      if (tx.revocationDate) await line('refund:' + tx.transactionId, -minor, 'refunded', tx.revocationDate);
    }
    // A deleted account gets no plan back, however long Apple keeps renewing.
    if (r.rowCount && userById(uid)) await billing.syncSubscriptionGrant({ uid, plan, subscriptionId: 'apple:' + id, endsAt: date(s.end), active: s.active });
    return s;
  }

  /** The app's own purchase (or a restored one), for the account signed in. → { active, until } */
  async function claim(user, jws) {
    const tx = verify(jws);
    if (!ours(tx)) throw bad('not one of our subscriptions');
    const owner = (await rowOf(String(tx.originalTransactionId)))?.uid || await uidOfToken(tx.appAccountToken);
    // One subscription, one account. It can move only when the account it was bought for no longer exists.
    if (owner && owner !== user.id && userById(owner)) throw bad('this subscription belongs to another account', 409, 'other-account');
    await file(user.id, tx, null);
    const row = await rowOf(String(tx.originalTransactionId));
    return { active: !row.ended_at && row.current_period_end > new Date(now()), until: row.current_period_end };
  }

  /** One App Store Server Notification: checked, stored, then applied once. → 'done' | 'seen' */
  async function handle(signedPayload) {
    const n = verify(signedPayload);
    if (!n.notificationUUID || !n.notificationType) throw bad('not a notification');
    const data = n.data || {};
    const tx = data.signedTransactionInfo ? verify(data.signedTransactionInfo) : null;
    const renewal = data.signedRenewalInfo ? verify(data.signedRenewalInfo) : null;
    const type = n.notificationType + (n.subtype ? '.' + n.subtype : '');
    const key = [String(n.notificationUUID)];
    await db.query('insert into billing_events (provider, event_id, type, payload) values (\'apple\',$1,$2,$3) on conflict (provider, event_id) do nothing', [...key, type, JSON.stringify({ tx, renewal })]);
    const had = (await db.query('select processed_at from billing_events where provider = \'apple\' and event_id = $1', key)).rows[0];
    if (had?.processed_at) return 'seen';
    try {
      if (tx && ours(tx)) {
        const uid = (await rowOf(String(tx.originalTransactionId)))?.uid || await uidOfToken(tx.appAccountToken);
        // Bought without our token and not claimed yet: the app claims it when it next opens.
        if (uid) await file(uid, tx, renewal);
      }
      await db.query('update billing_events set processed_at = now(), error = null where provider = \'apple\' and event_id = $1', key);
      return 'done';
    } catch (e) {
      await db.query('update billing_events set error = $2 where provider = \'apple\' and event_id = $1', [...key, String(e.message).slice(0, 500)]);
      log.error('apple event', type, e.message);
      throw e;
    }
  }

  return { products: () => Object.entries(APPLE_PRODUCTS).map(([id, p]) => ({ id, ...p })), tokenFor, claim, handle };
}
