// Stripe for afitapp's plans (docs/dev/BILLING.md): hosted Checkout to pay, the Customer Portal to
// change or cancel, and webhooks to hear what happened. Plain fetch against Stripe's REST API and
// the webhook signature checked by hand, so no SDK rides in the image. On with STRIPE_SECRET_KEY.
//
// Every event is stored in billing_events before it is acted on; one already processed is
// skipped, so Stripe's retries are harmless. Card numbers never reach this server.
import crypto from 'node:crypto';
import { accountEmail } from '../identities.js';

const API = 'https://api.stripe.com/v1';
export const API_VERSION = '2024-06-20';

/** Stripe wants form fields: { a: { b: 1 }, c: [2] } → a[b]=1&c[0]=2. */
export function formEncode(obj, prefix = '', out = new URLSearchParams()) {
  for (const [k, v] of Object.entries(obj || {})) {
    if (v === undefined || v === null) continue;
    const key = prefix ? `${prefix}[${k}]` : k;
    if (typeof v === 'object') formEncode(v, key, out); else out.append(key, String(v));
  }
  return out;
}

export function stripeClient({ key, fetch = globalThis.fetch }) {
  const call = async (method, path, params) => {
    const body = params && method !== 'GET' ? formEncode(params).toString() : undefined;
    const url = API + path + (params && method === 'GET' ? '?' + formEncode(params).toString() : '');
    const r = await fetch(url, { method, body, headers: { authorization: 'Bearer ' + key, 'stripe-version': API_VERSION, ...(body ? { 'content-type': 'application/x-www-form-urlencoded' } : {}) } });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw Object.assign(new Error('stripe: ' + (j.error?.message || r.status)), { status: 502, stripe: j.error || null });
    return j;
  };
  return { get: (p, q) => call('GET', p, q), post: (p, b) => call('POST', p, b), del: p => call('DELETE', p) };
}

/**
 * Checks a webhook's Stripe-Signature header ("t=…,v1=…") against the raw body: HMAC-SHA256 of
 * "t.body" with the endpoint's secret, compared in constant time, and no older than `tolerance`
 * seconds. → the parsed event, or throws.
 */
export function verifyWebhook(raw, header, secret, { tolerance = 300, now = Date.now() } = {}) {
  const parts = Object.fromEntries(String(header || '').split(',').map(p => p.trim().split('=')).filter(p => p.length === 2).map(([k, v]) => [k + (k === 'v1' ? ':' + v : ''), v]));
  const t = Number(parts.t);
  const sigs = Object.keys(parts).filter(k => k.startsWith('v1:')).map(k => k.slice(3));
  if (!secret || !Number.isFinite(t) || !sigs.length) throw Object.assign(new Error('bad signature'), { status: 400 });
  if (Math.abs(now / 1000 - t) > tolerance) throw Object.assign(new Error('signature too old'), { status: 400 });
  const want = crypto.createHmac('sha256', secret).update(`${t}.${raw}`).digest();
  const ok = sigs.some(s => { const got = Buffer.from(s, 'hex'); return got.length === want.length && crypto.timingSafeEqual(got, want); });
  if (!ok) throw Object.assign(new Error('bad signature'), { status: 400 });
  return JSON.parse(raw);
}
/** A signature header for `raw`, as Stripe would send it (tests, and nothing else). */
export const signPayload = (raw, secret, t = Math.floor(Date.now() / 1000)) => `t=${t},v1=${crypto.createHmac('sha256', secret).update(`${t}.${raw}`).digest('hex')}`;

const ts = s => (s ? new Date(s * 1000) : null);
const ACTIVE = new Set(['trialing', 'active', 'past_due']);

/**
 * @param db       the billing pool
 * @param billing  billing.js createBilling()
 * @param api      stripeClient()
 * @param origin   https://afitapp.online: where Checkout sends people back
 */
export function createStripe({ db, billing, api, origin, portalConfig = process.env.STRIPE_PORTAL_CONFIG || '', userById = () => null, log = console }) {
  const priceByProviderId = async id => (await db.query('select * from billing_prices where provider = \'stripe\' and provider_price_id = $1', [id])).rows[0] || null;
  const uidOfCustomer = async cus => (await db.query('select uid from billing_customers where provider = \'stripe\' and provider_customer_id = $1', [cus])).rows[0]?.uid || null;

  async function customerFor(user) {
    const had = (await db.query('select provider_customer_id from billing_customers where uid = $1 and provider = \'stripe\'', [user.id])).rows[0];
    if (had) return had.provider_customer_id;
    const email = accountEmail(user) || undefined;
    const c = await api.post('/customers', { email, name: user.name || undefined, metadata: { uid: user.id } });
    await db.query('insert into billing_customers (uid, provider, provider_customer_id, email) values ($1,\'stripe\',$2,$3) on conflict (uid, provider) do nothing', [user.id, c.id, email || null]);
    return c.id;
  }

  /** What can be bought here: [{ id, plan, name, currency, amount, interval, trialDays, credits }]. */
  async function prices() {
    const r = await db.query(`select p.id, p.plan_id, p.currency, p.amount_minor, p.interval, p.trial_days, p.credits, pl.name
      from billing_prices p left join billing_plans pl on pl.id = p.plan_id
      where p.provider = 'stripe' and p.active and p.provider_price_id is not null and (pl.id is null or pl.active) order by p.credits, p.amount_minor`);
    return r.rows.map(p => ({ id: p.id, plan: p.plan_id, name: p.name, currency: p.currency, amount: p.amount_minor, interval: p.interval, trialDays: p.trial_days, credits: p.credits }));
  }

  /**
   * Makes or changes what a plan (or a pack of credits) costs, from the admin cockpit.
   * `id` is ours ('pro-month', 'pack-300'); `amount` in minor units. A changed amount, currency
   * or interval is a new price at Stripe (they cannot be edited): it takes over for new
   * checkouts, and people already subscribed keep the price they signed up at. → the filed row
   */
  async function setPrice({ id, plan = null, amount, currency = 'usd', interval = null, trialDays = 0, credits = 0, active = true }) {
    const pid = String(id || '').trim().toLowerCase();
    const bad = msg => Object.assign(new Error(msg), { status: 400 });
    if (!/^[a-z][a-z0-9-]{1,40}$/.test(pid)) throw bad('a price id is 2 to 40 letters, digits or -');
    const minor = Math.round(Number(amount)), cur = String(currency || 'usd').trim().toLowerCase();
    if (!Number.isFinite(minor) || minor < 50 || minor > 100000000) throw bad('the amount must be at least 0.50');
    if (!/^[a-z]{3}$/.test(cur)) throw bad('the currency is three letters, like usd');
    const every = interval === 'month' || interval === 'year' ? interval : null;
    const pack = Math.max(0, Math.round(Number(credits) || 0)), trial = Math.max(0, Math.min(90, Math.round(Number(trialDays) || 0)));
    const planRow = plan ? (await db.query('select id, name from billing_plans where id = $1', [plan])).rows[0] : null;
    if (plan && !planRow) throw bad('no such plan');
    if (every && !planRow) throw bad('a subscription price belongs to a plan');
    if (!every && !pack) throw bad('a one-time price sells credits: say how many');
    const was = (await db.query('select * from billing_prices where id = $1', [pid])).rows[0];
    let providerId = was?.provider_price_id || null;
    const same = was && providerId && was.amount_minor === minor && was.currency === cur.toUpperCase() && (was.interval || null) === every;
    if (!same) {
      const productId = planRow ? 'afitapp_' + planRow.id.replace(/-/g, '_') : 'afitapp_credits';
      try { await api.get('/products/' + productId); } catch { await api.post('/products', { id: productId, name: planRow ? 'gmygym ' + planRow.name : 'gmygym AI credits' }); }
      const made = await api.post('/prices', { product: productId, currency: cur, unit_amount: minor, lookup_key: 'afitapp_' + pid.replace(/-/g, '_'), transfer_lookup_key: true, ...(every ? { recurring: { interval: every } } : {}) });
      // The old price takes no new checkouts; subscriptions on it run on.
      if (providerId) await api.post('/prices/' + providerId, { active: false }).catch(e => log.error('stripe price archive', e.message));
      providerId = made.id;
    }
    await db.query(`insert into billing_prices (id, plan_id, provider, provider_price_id, currency, amount_minor, interval, trial_days, credits, active)
      values ($1,$2,'stripe',$3,$4,$5,$6,$7,$8,$9)
      on conflict (id) do update set plan_id = excluded.plan_id, provider_price_id = excluded.provider_price_id, currency = excluded.currency, amount_minor = excluded.amount_minor,
        interval = excluded.interval, trial_days = excluded.trial_days, credits = excluded.credits, active = excluded.active`,
      [pid, planRow?.id || null, providerId, cur.toUpperCase(), minor, every, every ? trial : 0, every ? 0 : pack, active !== false]);
    return (await db.query('select * from billing_prices where id = $1', [pid])).rows[0];
  }

  /** A Stripe Checkout page for price `priceId` (ours): a subscription, or a credit pack. → { url } */
  async function checkout(user, priceId) {
    const price = (await db.query('select * from billing_prices where id = $1 and provider = \'stripe\' and active', [priceId])).rows[0];
    if (!price || !price.provider_price_id) throw Object.assign(new Error('no such price'), { status: 404 });
    const customer = await customerFor(user);
    const sub = !!price.interval;
    if (sub) {
      const running = await db.query('select 1 from billing_subscriptions where uid = $1 and status in (\'trialing\',\'active\',\'past_due\') and ended_at is null and (provider <> \'apple\' or current_period_end > now()) limit 1', [user.id]);
      if (running.rowCount) throw Object.assign(new Error('you already have a subscription: change it under Manage'), { status: 409, code: 'subscribed' });
    }
    // A free trial once per account: not again for someone who subscribed before.
    const before = sub && price.trial_days > 0 ? (await db.query('select 1 from billing_subscriptions where uid = $1 limit 1', [user.id])).rowCount : 1;
    const s = await api.post('/checkout/sessions', {
      mode: sub ? 'subscription' : 'payment', customer, client_reference_id: user.id,
      line_items: [{ price: price.provider_price_id, quantity: 1 }],
      success_url: `${origin}/#/membership?paid=1`, cancel_url: `${origin}/#/membership`,
      allow_promotion_codes: true,
      metadata: { uid: user.id, price: price.id },
      ...(sub ? { subscription_data: { metadata: { uid: user.id, price: price.id }, ...(before ? {} : { trial_period_days: price.trial_days }) } }
        : { payment_intent_data: { metadata: { uid: user.id, price: price.id } } }),
    });
    return { url: s.url };
  }

  /** Stripe's own page to change the card, switch plan, cancel, and read invoices. → { url } */
  async function portal(user) {
    const had = (await db.query('select provider_customer_id from billing_customers where uid = $1 and provider = \'stripe\'', [user.id])).rows[0];
    if (!had) throw Object.assign(new Error('nothing to manage yet'), { status: 404 });
    // The account may have another product's portal as its default: ours is named (STRIPE_PORTAL_CONFIG).
    const s = await api.post('/billing_portal/sessions', { customer: had.provider_customer_id, return_url: `${origin}/#/membership`, ...(portalConfig ? { configuration: portalConfig } : {}) });
    return { url: s.url };
  }

  async function upsertSubscription(sub, uidHint = null) {
    const item = sub.items?.data?.[0] || {};
    const price = item.price?.id ? await priceByProviderId(item.price.id) : null;
    // A Stripe account can serve other products too, and every endpoint hears all of its events:
    // a subscription to a price that is not one of ours is not ours.
    if (!price) return null;
    const uid = uidHint || sub.metadata?.uid || await uidOfCustomer(sub.customer);
    if (!uid) throw new Error('subscription ' + sub.id + ' belongs to no account');
    // Newer API versions carry the period on the item.
    const start = sub.current_period_start ?? item.current_period_start, end = sub.current_period_end ?? item.current_period_end;
    const plan = price.plan_id || 'pro';
    await db.query(`insert into billing_subscriptions (uid, provider, provider_subscription_id, plan_id, price_id, status, current_period_start, current_period_end, trial_end, cancel_at_period_end, canceled_at, ended_at, raw)
      values ($1,'stripe',$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)
      on conflict (provider, provider_subscription_id) do update set uid = excluded.uid, plan_id = excluded.plan_id, price_id = excluded.price_id, status = excluded.status,
        current_period_start = excluded.current_period_start, current_period_end = excluded.current_period_end, trial_end = excluded.trial_end,
        cancel_at_period_end = excluded.cancel_at_period_end, canceled_at = excluded.canceled_at, ended_at = excluded.ended_at, raw = excluded.raw, updated_at = now()`,
      [uid, sub.id, plan, price?.id || null, sub.status, ts(start), ts(end), ts(sub.trial_end), !!sub.cancel_at_period_end, ts(sub.canceled_at), ts(sub.ended_at), JSON.stringify(sub)]);
    await billing.syncSubscriptionGrant({ uid, plan, subscriptionId: sub.id, endsAt: ts(end), active: ACTIVE.has(sub.status) && !sub.ended_at });
    return uid;
  }

  async function upsertInvoice(inv, status) {
    const subId = inv.subscription || inv.parent?.subscription_details?.subscription || null;
    // Only invoices of our own customers count (the account may bill for other products).
    const known = await uidOfCustomer(inv.customer);
    if (!known) return;
    const uid = inv.metadata?.uid || inv.subscription_details?.metadata?.uid || inv.parent?.subscription_details?.metadata?.uid || known;
    const line = inv.lines?.data?.[0]?.period || {};
    await db.query(`insert into billing_invoices (uid, provider, provider_invoice_id, subscription_id, amount_minor, currency, tax_minor, status, period_start, period_end, paid_at, hosted_url)
      values ($1,'stripe',$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)
      on conflict (provider, provider_invoice_id) do update set status = excluded.status, amount_minor = excluded.amount_minor, paid_at = coalesce(excluded.paid_at, billing_invoices.paid_at), hosted_url = excluded.hosted_url, uid = coalesce(excluded.uid, billing_invoices.uid)`,
      [uid, inv.id, subId, status === 'paid' ? inv.amount_paid ?? inv.total ?? 0 : inv.amount_due ?? inv.total ?? 0, String(inv.currency || 'usd').toUpperCase(), inv.tax ?? 0, status,
        ts(line.start), ts(line.end), status === 'paid' ? ts(inv.status_transitions?.paid_at) || new Date() : null, inv.hosted_invoice_url || null]);
  }

  /** Acts on one event. Idempotent through billing_events (handle below). */
  async function apply(ev) {
    const o = ev.data?.object || {};
    switch (ev.type) {
      case 'checkout.session.completed': {
        const uid = o.client_reference_id || o.metadata?.uid;
        // Ours only when it bought one of our prices (checkout() puts ours in the metadata).
        if (!uid || !(await db.query('select 1 from billing_prices where id = $1', [o.metadata?.price || ''])).rowCount) return;
        if (uid && o.customer) await db.query('insert into billing_customers (uid, provider, provider_customer_id, email, country) values ($1,\'stripe\',$2,$3,$4) on conflict (uid, provider) do update set country = coalesce(excluded.country, billing_customers.country)', [uid, o.customer, o.customer_details?.email || null, o.customer_details?.address?.country || null]);
        if (o.mode === 'subscription' && o.subscription) await upsertSubscription(await api.get('/subscriptions/' + o.subscription), uid);
        if (o.mode === 'payment' && o.payment_status === 'paid' && uid) {
          // A credit pack: its credits last a year, and it is income like an invoice.
          const price = (await db.query('select * from billing_prices where id = $1', [o.metadata?.price])).rows[0];
          if (price?.credits > 0) await billing.addCredits(uid, price.credits, { reason: 'pack', ref: o.id, expiresAt: new Date(Date.now() + 365 * 86400000) });
          await db.query(`insert into billing_invoices (uid, provider, provider_invoice_id, amount_minor, currency, status, paid_at) values ($1,'stripe',$2,$3,$4,'paid',now()) on conflict (provider, provider_invoice_id) do nothing`,
            [uid, o.id, o.amount_total || 0, String(o.currency || 'usd').toUpperCase()]);
        }
        return;
      }
      case 'customer.subscription.created': case 'customer.subscription.updated': case 'customer.subscription.deleted':
        await upsertSubscription(o); return;
      case 'invoice.paid': await upsertInvoice(o, 'paid'); return;
      case 'invoice.payment_failed': await upsertInvoice(o, 'open'); return;
      case 'charge.refunded': {
        // Money back is negative income on the day it left; the rights follow the subscription.
        const uid = await uidOfCustomer(o.customer);
        if (!uid) return; // another product's refund
        await db.query(`insert into billing_invoices (uid, provider, provider_invoice_id, amount_minor, currency, status, paid_at) values ($1,'stripe',$2,$3,$4,'refunded',now()) on conflict (provider, provider_invoice_id) do update set amount_minor = excluded.amount_minor`,
          [uid, 'refund:' + o.id, -(o.amount_refunded || 0), String(o.currency || 'usd').toUpperCase()]);
        return;
      }
      default: return;
    }
  }

  /** A verified event: stored, then applied once. → 'done' | 'seen' */
  async function handle(ev) {
    const ins = await db.query('insert into billing_events (provider, event_id, type, payload) values (\'stripe\',$1,$2,$3) on conflict (provider, event_id) do nothing', [ev.id, ev.type, JSON.stringify(ev)]);
    if (!ins.rowCount) {
      const was = (await db.query('select processed_at from billing_events where provider = \'stripe\' and event_id = $1', [ev.id])).rows[0];
      if (was?.processed_at) return 'seen';
    }
    try {
      await apply(ev);
      await db.query('update billing_events set processed_at = now(), error = null where provider = \'stripe\' and event_id = $1', [ev.id]);
      return 'done';
    } catch (e) {
      await db.query('update billing_events set error = $2 where provider = \'stripe\' and event_id = $1', [ev.id, String(e.message).slice(0, 500)]);
      log.error('stripe event', ev.type, e.message);
      throw e;
    }
  }

  /** A deleted account stops paying at once: every subscription of theirs still running is cancelled at Stripe
   *  (server.js removeAccount). One that Stripe refuses is logged and the others go on. → how many were cancelled */
  async function endFor(uid) {
    const live = (await db.query(`select provider_subscription_id from billing_subscriptions
      where uid = $1 and provider = 'stripe' and ended_at is null and status not in ('canceled', 'incomplete_expired')`, [uid])).rows;
    let n = 0;
    for (const r of live) {
      try { await upsertSubscription(await api.del('/subscriptions/' + r.provider_subscription_id), uid); n++; }
      catch (e) { log.error('stripe: could not cancel', r.provider_subscription_id, 'of deleted account', uid, e.message); }
    }
    return n;
  }

  return { prices, setPrice, checkout, portal, handle, apply, upsertSubscription, customerFor, endFor };
}
