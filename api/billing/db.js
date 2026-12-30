// Plans, subscriptions, credits and rights (afitapp): the tables. docs/dev/BILLING.md has the
// design. Postgres only, in the same database as the coach agent's tables; a server without
// DATABASE_URL keeps the plain PAID_EMAILS rule (plans.js).
//
//   billing_plans          what can be sold or granted, each with its rights as data
//   billing_prices         how a plan (or a credit pack) is paid for at a provider
//   billing_credit_costs   what each AI action costs in credits
//   billing_customers      who an account is at Stripe / Apple
//   billing_subscriptions  a running subscription, as the provider reports it
//   billing_grants         rights with a duration: the one table the app's checks read
//   billing_credits        the credit ledger: buckets added (with what is left of each) and spends
//   billing_invoices       what was paid (and refunded)
//   billing_events         every webhook, stored before it is acted on
//   billing_settings       the admin's settings: the AI request log, model prices
import pg from 'pg';
import { SCHEMA as AGENT_SCHEMA } from '../agent/db.js';
import { makeSchema } from '../pg-schema.js';

export const SCHEMA = `
create table if not exists billing_plans (
  id text primary key, name text not null, rank integer not null default 0,
  rights jsonb not null default '{}'::jsonb, active boolean not null default true,
  created_at timestamptz not null default now()
);
create table if not exists billing_prices (
  id text primary key, plan_id text references billing_plans(id),
  provider text not null, provider_price_id text,
  currency text not null, amount_minor integer not null,
  interval text, interval_count integer not null default 1, trial_days integer not null default 0,
  credits integer not null default 0, active boolean not null default true,
  created_at timestamptz not null default now()
);
create unique index if not exists billing_prices_provider on billing_prices (provider, provider_price_id) where provider_price_id is not null;
create table if not exists billing_credit_costs (kind text primary key, credits integer not null);
create table if not exists billing_customers (
  uid text not null, provider text not null, provider_customer_id text not null,
  email text, country text, created_at timestamptz not null default now(),
  primary key (uid, provider), unique (provider, provider_customer_id)
);
create table if not exists billing_subscriptions (
  id bigserial primary key, uid text not null,
  provider text not null, provider_subscription_id text not null,
  plan_id text, price_id text, status text not null,
  current_period_start timestamptz, current_period_end timestamptz, trial_end timestamptz,
  cancel_at_period_end boolean not null default false, canceled_at timestamptz, ended_at timestamptz,
  raw jsonb, created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  unique (provider, provider_subscription_id)
);
create index if not exists billing_subscriptions_uid on billing_subscriptions (uid);
create table if not exists billing_grants (
  id bigserial primary key, uid text not null, plan_id text not null references billing_plans(id),
  source text not null, source_id text,
  starts_at timestamptz not null default now(), ends_at timestamptz,
  note text, granted_by text, revoked_at timestamptz, created_at timestamptz not null default now()
);
create index if not exists billing_grants_uid on billing_grants (uid);
create unique index if not exists billing_grants_subscription on billing_grants (source_id) where source = 'subscription';
create table if not exists billing_credits (
  id bigserial primary key, uid text not null,
  delta integer not null, remaining integer not null default 0,
  reason text not null, kind text, ref text, expires_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists billing_credits_uid on billing_credits (uid, created_at);
create index if not exists billing_credits_open on billing_credits (uid, expires_at) where remaining > 0;
create table if not exists billing_invoices (
  id bigserial primary key, uid text, provider text not null, provider_invoice_id text not null,
  subscription_id text, amount_minor integer not null, currency text not null, tax_minor integer not null default 0,
  status text not null, period_start timestamptz, period_end timestamptz, paid_at timestamptz,
  hosted_url text, created_at timestamptz not null default now(),
  unique (provider, provider_invoice_id)
);
create index if not exists billing_invoices_paid on billing_invoices (paid_at);
create table if not exists billing_settings (
  key text primary key, value jsonb not null, updated_at timestamptz not null default now()
);
create table if not exists billing_events (
  provider text not null, event_id text not null, type text not null, payload jsonb not null,
  received_at timestamptz not null default now(), processed_at timestamptz, error text,
  primary key (provider, event_id)
);
`;

// What exists from the first start. `rights`: ai (the AI coach, dietitian and plans), gyms (own
// gyms that can be shared; null = no limit), channels (Telegram and WhatsApp), credits (AI
// credits added each month; null = no limit, 0 = none).
export const SEED_PLANS = [
  { id: 'free', name: 'Free', rank: 0, rights: { ai: false, gyms: null, channels: false, credits: 0 } },
  { id: 'pro', name: 'Pro', rank: 10, rights: { ai: true, gyms: null, channels: true, credits: 600 } },
  { id: 'ultra', name: 'Ultra', rank: 50, rights: { ai: true, gyms: null, channels: true, credits: 2000 } },
  // The people who run the place: everything, and no credit meter on their own instance.
  { id: 'team', name: 'Team', rank: 100, rights: { ai: true, gyms: null, channels: true, credits: null } },
];
// Credits per AI action: about in step with what each costs at the provider.
export const SEED_COSTS = { chat: 1, chat_photo: 3, menu: 3, gym_scan: 5, ask: 1, adapt: 2, debrief: 3, review: 5, plan: 10, diet: 20 };

/** A pool on DATABASE_URL with the billing tables (and the agent's usage table) made, or null. */
/** A deleted account's plan (server.js removeAccount): what it may use (grants) and its AI credits go. The payment
 *  records stay, as bookkeeping law asks: the customer link, the subscriptions' history and the invoices, which hold
 *  ids and amounts, no training or health data (the privacy policy says so). */
export async function forgetPerson(db, uid) {
  await db.query('delete from billing_grants where uid = $1', [uid]);
  await db.query('delete from billing_credits where uid = $1', [uid]);
}

export async function openBillingDb(url = process.env.DATABASE_URL) {
  if (!url) return null;
  const pool = new pg.Pool({ connectionString: url, max: 4, application_name: 'afitapp-billing' });
  pool.on('error', e => console.error('billing db:', e.message));
  // The agent makes its tables at the same moment: one at a time, under the schema lock (pg-schema.js).
  await makeSchema(pool, AGENT_SCHEMA); // agent_usage: the AI cost the dashboard sets against income
  await makeSchema(pool, SCHEMA);
  for (const p of SEED_PLANS) await pool.query('insert into billing_plans (id, name, rank, rights) values ($1,$2,$3,$4) on conflict (id) do nothing', [p.id, p.name, p.rank, JSON.stringify(p.rights)]);
  // The app is free and only the AI is paid (owner, 2026-12-29): the free plan's old limit of 2 gyms goes, once, so a
  // limit the admin sets later stays.
  const opened = await pool.query(`insert into billing_settings (key, value) values ('free_gyms_open', 'true') on conflict (key) do nothing`);
  if (opened.rowCount) await pool.query(`update billing_plans set rights = jsonb_set(rights, '{gyms}', 'null') where id = 'free' and rights->'gyms' = '2'`);
  for (const [kind, credits] of Object.entries(SEED_COSTS)) await pool.query('insert into billing_credit_costs (kind, credits) values ($1,$2) on conflict (kind) do nothing', [kind, credits]);
  return pool;
}
