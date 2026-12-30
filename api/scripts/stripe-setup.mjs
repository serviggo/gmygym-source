#!/usr/bin/env node
// Sets afitapp's plans up at Stripe and files them in the billing tables (docs/dev/BILLING.md):
// the Pro product with a monthly and a yearly price, and the webhook endpoint. A pack of extra AI credits
// only when --pack names its price: none is sold for now (owner, 2026-12-29).
// Safe to run again: prices are found by their lookup key, the webhook by its URL.
//
//   docker compose -p opengym exec api node scripts/stripe-setup.mjs
//   … --currency usd --month 3.99 --year 35.99 --trial 7 [--pack 4.99 --pack-credits 300]
//
// Needs STRIPE_SECRET_KEY (start with a test key, sk_test_… or rk_test_…), DATABASE_URL and
// ORIGIN in the environment. Prints the webhook's signing secret once, for STRIPE_WEBHOOK_SECRET.
import { openBillingDb } from '../billing/db.js';
import { stripeClient, API_VERSION } from '../billing/stripe.js';

const arg = (name, dflt) => { const i = process.argv.indexOf('--' + name); return i > 0 && process.argv[i + 1] ? process.argv[i + 1] : dflt; };
const key = process.env.STRIPE_SECRET_KEY, origin = (process.env.ORIGIN || '').replace(/\/$/, '');
if (!key) { console.error('STRIPE_SECRET_KEY is not set.'); process.exit(1); }
if (!/^https:\/\//.test(origin)) { console.error('ORIGIN must be the https address of the site.'); process.exit(1); }
const currency = String(arg('currency', 'usd')).toLowerCase();
const minor = v => Math.round(Number(v) * 100);
const PLAN = { month: minor(arg('month', '3.99')), year: minor(arg('year', '35.99')), trial: Number(arg('trial', '7')) };
const PACK = { amount: minor(arg('pack', '4.99')), credits: Number(arg('pack-credits', '300')) };
const live = !/_test_/.test(key);

const api = stripeClient({ key });
const db = await openBillingDb(process.env.DATABASE_URL);
if (!db) { console.error('DATABASE_URL is not set.'); process.exit(1); }

async function product(id, name, description) {
  try { return await api.get('/products/' + id); } catch { return api.post('/products', { id, name, description }); }
}
async function price(lookup, productId, amount, recurring) {
  const had = (await api.get('/prices', { lookup_keys: [lookup], active: true })).data?.[0];
  if (had && had.unit_amount === amount && had.currency === currency) return had;
  // A changed amount is a new price that takes the lookup key over; the old one keeps its subscribers.
  return api.post('/prices', { product: productId, currency, unit_amount: amount, lookup_key: lookup, transfer_lookup_key: true, ...(recurring ? { recurring: { interval: recurring } } : {}) });
}
const file = (id, plan, p, interval, extra = {}) => db.query(`insert into billing_prices (id, plan_id, provider, provider_price_id, currency, amount_minor, interval, trial_days, credits)
  values ($1,$2,'stripe',$3,$4,$5,$6,$7,$8)
  on conflict (id) do update set provider_price_id = excluded.provider_price_id, currency = excluded.currency, amount_minor = excluded.amount_minor, trial_days = excluded.trial_days, credits = excluded.credits, active = true`,
  [id, plan, p.id, currency.toUpperCase(), p.unit_amount, interval, extra.trial || 0, extra.credits || 0]);

console.log(`Stripe ${live ? 'LIVE' : 'test'} mode, ${currency.toUpperCase()}`);
// A price already filed (by an earlier run, or changed since in the admin cockpit) stays as it
// is unless this run names an amount for it: running the setup again must not undo the cockpit.
const named = flag => process.argv.includes('--' + flag);
const filed = async id => (await db.query("select 1 from billing_prices where id = $1 and provider = 'stripe' and provider_price_id is not null", [id])).rowCount > 0;

const pro = await product('afitapp_pro', 'gmygym Pro', 'AI coach, dietitian and training plans, with monthly AI credits');
if (named('month') || !(await filed('pro-month'))) { const m = await price('afitapp_pro_month', pro.id, PLAN.month, 'month'); await file('pro-month', 'pro', m, 'month', { trial: PLAN.trial }); }
if (named('year') || !(await filed('pro-year'))) { const y = await price('afitapp_pro_year', pro.id, PLAN.year, 'year'); await file('pro-year', 'pro', y, 'year', { trial: PLAN.trial }); }
if (named('pack')) {
  const packProduct = await product('afitapp_credits', 'gmygym AI credits', 'Extra AI credits, valid for a year');
  const packId = 'pack-' + PACK.credits;
  const pk = await price('afitapp_pack_' + PACK.credits, packProduct.id, PACK.amount, null); await file(packId, null, pk, null, { credits: PACK.credits });
}
for (const r of (await db.query("select id, amount_minor, currency, interval, trial_days, credits from billing_prices where provider = 'stripe' and active order by amount_minor")).rows) {
  console.log(`  ${r.id}: ${(r.amount_minor / 100).toFixed(2)} ${r.currency}${r.interval ? ' a ' + r.interval + (r.trial_days ? ', ' + r.trial_days + '-day trial' : '') : ', ' + r.credits + ' credits'}`);
}

const url = origin + '/api/billing/stripe/webhook';
const hooks = (await api.get('/webhook_endpoints', { limit: 100 })).data || [];
if (hooks.some(h => h.url === url && h.status === 'enabled')) {
  console.log('  Webhook already there: ' + url + (process.env.STRIPE_WEBHOOK_SECRET ? '' : '\n  STRIPE_WEBHOOK_SECRET is not set: copy the signing secret from the Stripe dashboard (Developers, Webhooks).'));
} else {
  const h = await api.post('/webhook_endpoints', {
    url, api_version: API_VERSION,
    enabled_events: ['checkout.session.completed', 'customer.subscription.created', 'customer.subscription.updated', 'customer.subscription.deleted', 'invoice.paid', 'invoice.payment_failed', 'charge.refunded'],
  });
  console.log('  Webhook made: ' + url);
  console.log('\nPut this line in .env, then restart the api (shown once):\nSTRIPE_WEBHOOK_SECRET=' + h.secret);
}
// afitapp's own Customer Portal configuration (the account's default may be another product's):
// cancel at the period end, change the card, see invoices. Its id goes in STRIPE_PORTAL_CONFIG.
try {
  const all = (await api.get('/billing_portal/configurations', { limit: 100 })).data || [];
  let cfg = all.find(c => c.metadata?.app === 'afitapp' && c.active);
  if (!cfg) {
    cfg = await api.post('/billing_portal/configurations', {
      business_profile: { headline: 'gmygym membership' }, metadata: { app: 'afitapp' }, default_return_url: origin,
      features: { invoice_history: { enabled: true }, payment_method_update: { enabled: true }, subscription_cancel: { enabled: true, mode: 'at_period_end' } },
    });
    console.log('  Customer Portal configured for gmygym.');
  }
  console.log('STRIPE_PORTAL_CONFIG=' + cfg.id);
} catch (e) { console.log('  Customer Portal: set it up in the Stripe dashboard (' + e.message + ').'); }
await db.end();
console.log('\nDone.');
