// Rights, grants and credits (afitapp, docs/dev/BILLING.md). One question, one answer: what may
// this account do right now? The rights of the best active grant, else the free plan's. A paid
// subscription, an admin's gift and a trial are all grants with a start and an end.
//
// The checks the server already makes are synchronous (isPaid, planOf), so everything they read is
// kept in memory: plans, each account's grants and its credit balance. Every write goes to the
// database first and then refreshes that account. A minute tick lets grants and credits expire.
import { SEED_PLANS } from './db.js';
import { allFeatures, cleanFeatures, planFeatures } from '../coach/core/features.js';

const DAY = 86400000;
export const GRACE_DAYS = 3;        // a card retry should not switch the AI off
export const PERIOD_DAYS = 30;      // a plan's monthly credits last this long
const CLOCK_SLACK_MS = 5 * 60000;

const iso = d => (d ? new Date(d).toISOString() : null);

const SETTING_DEFAULTS = { log: { bodies: true, days: 90 } };

/**
 * A plan's rights, bounded: ai, gyms (own gyms; null = no limit), channels (Telegram, WhatsApp),
 * credits (a month; null = no meter), models ({ chat, coach }: empty = the server's own),
 * features (coach/core/features.js; left out = the plan's defaults).
 */
export function cleanRights(r) {
  const x = r && typeof r === 'object' ? r : {};
  const int = (v, hi) => { const n = Math.round(Number(v)); return Number.isFinite(n) ? Math.max(0, Math.min(hi, n)) : 0; };
  const model = v => (typeof v === 'string' && /^[A-Za-z0-9._:@/-]{1,120}$/.test(v.trim()) ? v.trim() : '');
  const m = x.models && typeof x.models === 'object' ? x.models : {};
  return {
    ai: !!x.ai,
    gyms: x.gyms === null || x.gyms === undefined || x.gyms === '' ? null : int(x.gyms, 1000),
    channels: !!x.channels,
    credits: x.credits === null ? null : int(x.credits, 1000000),
    models: { chat: model(m.chat), coach: model(m.coach) },
    ...(cleanFeatures(x.features) ? { features: cleanFeatures(x.features) } : {}),
  };
}

/**
 * The plans a visitor may see (the home page): free, and every plan with a subscription price on
 * sale, cheapest rank first. Only what a price list shows: no models, no Stripe ids, and no
 * internal plan (team has no price). `prices` is stripe.prices(). Pure.
 */
export function publicPlans(plans, prices) {
  const subs = (prices || []).filter(p => p.plan && (p.interval === 'month' || p.interval === 'year'));
  return (plans || [])
    .filter(p => p.active !== false && (p.id === 'free' || subs.some(s => s.plan === p.id)))
    .sort((a, b) => a.rank - b.rank)
    .map(p => {
      const r = cleanRights(p.rights);
      return {
        id: p.id, name: p.name, ai: r.ai, gyms: r.gyms, channels: r.channels, credits: r.credits,
        prices: subs.filter(s => s.plan === p.id).map(s => ({ amount: s.amount, currency: s.currency, interval: s.interval, trialDays: s.trialDays || 0 })),
      };
    });
}

/** The best grant active at `now` (ms): highest plan rank, then the latest end. Pure. */
export function activeGrant(grants, plans, now) {
  let best = null;
  for (const g of grants || []) {
    if (g.revoked_at) continue;
    // A grant just written carries the database's clock: a few seconds ahead must not hide it.
    if (new Date(g.starts_at).getTime() > now + CLOCK_SLACK_MS) continue;
    if (g.ends_at && new Date(g.ends_at).getTime() <= now) continue;
    const plan = plans.get(g.plan_id);
    if (!plan) continue;
    const end = g.ends_at ? new Date(g.ends_at).getTime() : Infinity;
    if (!best || plan.rank > best.plan.rank || (plan.rank === best.plan.rank && end > best.end)) best = { grant: g, plan, end };
  }
  return best;
}

/**
 * @param db        a pg pool with the billing tables (db.js openBillingDb)
 * @param listUsers () => the accounts ([{ id, name, admin, owner, google: { email }, … }])
 * @param isAdmin   user => boolean
 * @param fallback  plans.js createPlans(): the PAID_EMAILS rule, used once to seed grants
 */
export function createBilling({ db, listUsers = () => [], isAdmin = () => false, fallback = null, now = () => Date.now(), log = console }) {
  let plans = new Map(SEED_PLANS.map(p => [p.id, p]));
  let costs = {};
  const grants = new Map();   // uid → [grant rows]
  const balances = new Map(); // uid → credits left
  let ready = false;
  const kept = {};            // billing_settings, by key

  const free = () => plans.get('free') || SEED_PLANS[0];
  const adminId = uid => { if (!uid) return false; const u = listUsers().find(x => x.id === uid); return !!u && !!isAdmin(u); };

  async function refresh(uid) {
    const g = await db.query('select * from billing_grants where uid = $1 and revoked_at is null and (ends_at is null or ends_at > now() - interval \'1 day\')', [uid]);
    grants.set(uid, g.rows);
    const b = await db.query('select coalesce(sum(remaining), 0)::int as n from billing_credits where uid = $1 and remaining > 0 and (expires_at is null or expires_at > now())', [uid]);
    balances.set(uid, b.rows[0].n);
  }

  /** Rights of `uid` now: { plan, name, tier, ai, gyms, channels, credits (monthly; null = no limit), until, source }. */
  function rightsOf(uid) {
    const hit = uid ? activeGrant(grants.get(uid), plans, now()) : null;
    const plan = hit ? hit.plan : free();
    const r = plan.rights || {};
    // The people who run the place have everything, whatever plan their account is on, and no meter.
    const admin = adminId(uid);
    return {
      plan: plan.id, name: plan.name, tier: r.ai || admin ? 'paid' : 'free',
      ai: !!r.ai || admin, gyms: admin ? null : r.gyms ?? null, channels: !!r.channels || admin, credits: admin ? null : r.credits === undefined ? 0 : r.credits,
      until: hit && hit.grant.ends_at ? iso(hit.grant.ends_at) : null, source: hit ? hit.grant.source : null,
      models: r.models && typeof r.models === 'object' ? r.models : {},
      features: admin ? allFeatures() : planFeatures(plan.id, r), admin,
    };
  }
  const balanceOf = uid => balances.get(uid) || 0;
  const isPaid = user => !!user && rightsOf(user.id).ai;
  /** What /api/config tells the app: the plan, its limits and the credits left (null = no limit). */
  const planOf = user => {
    if (!user) return { tier: 'free', ai: false, gyms: free().rights.gyms ?? null, features: planFeatures('free', free().rights) };
    const r = rightsOf(user.id);
    return { tier: r.tier, plan: r.plan, name: r.name, ai: r.ai, gyms: r.gyms, channels: r.channels, until: r.until, source: r.source,
      credits: r.ai ? (r.credits === null ? null : balanceOf(user.id)) : 0, monthly: r.credits, features: r.features };
  };

  /* ---------------- grants ---------------- */

  /** Give `uid` plan `plan` from now for `days` (or until `until`; neither = no end). → the grant. */
  async function grant({ uid, plan, days = null, until = null, source = 'manual', sourceId = null, note = null, by = null }) {
    if (!plans.has(plan)) throw Object.assign(new Error('no such plan'), { status: 400 });
    const ends = until ? new Date(until) : days ? new Date(now() + days * DAY) : null;
    if (ends && !(ends.getTime() > now())) throw Object.assign(new Error('the end must be in the future'), { status: 400 });
    const r = await db.query('insert into billing_grants (uid, plan_id, source, source_id, ends_at, note, granted_by) values ($1,$2,$3,$4,$5,$6,$7) returning *',
      [uid, plan, source, sourceId, ends, note, by]);
    await refresh(uid);
    await ensurePeriod(uid);
    return r.rows[0];
  }
  /** Take a grant back (by id), or every manual grant of an account. */
  async function revoke({ id = null, uid = null }) {
    const r = id
      ? await db.query('update billing_grants set revoked_at = now() where id = $1 and revoked_at is null returning uid', [id])
      : await db.query('update billing_grants set revoked_at = now() where uid = $1 and revoked_at is null and source <> \'subscription\' returning uid', [uid]);
    for (const u of new Set(r.rows.map(x => x.uid))) await refresh(u);
    return r.rowCount;
  }
  /** The one grant a subscription keeps: its plan, running to `endsAt` (the period end and a grace). */
  async function syncSubscriptionGrant({ uid, plan, subscriptionId, endsAt, active }) {
    const end = active && endsAt ? new Date(new Date(endsAt).getTime() + GRACE_DAYS * DAY) : new Date(now());
    await db.query(`insert into billing_grants (uid, plan_id, source, source_id, ends_at) values ($1,$2,'subscription',$3,$4)
      on conflict (source_id) where source = 'subscription' do update set plan_id = excluded.plan_id, ends_at = excluded.ends_at, uid = excluded.uid, revoked_at = null`,
      [uid, plan, String(subscriptionId), end]);
    await refresh(uid);
    await ensurePeriod(uid);
  }

  /* ---------------- credits ---------------- */

  async function addCredits(uid, n, { reason = 'manual', ref = null, expiresAt = null, kind = null } = {}) {
    const k = Math.round(Number(n));
    if (!Number.isFinite(k) || k === 0) throw Object.assign(new Error('how many credits?'), { status: 400 });
    if (k > 0) await db.query('insert into billing_credits (uid, delta, remaining, reason, kind, ref, expires_at) values ($1,$2,$2,$3,$4,$5,$6)', [uid, k, reason, kind, ref, expiresAt]);
    else await take(uid, -k, { reason, ref, kind, partial: true });
    await refresh(uid);
    return balanceOf(uid);
  }

  /** Takes `n` credits, soonest-expiring first, inside one transaction. → true, or false when short. */
  async function take(uid, n, { reason, ref, kind, partial = false }) {
    const c = await db.connect();
    try {
      await c.query('begin');
      const rows = (await c.query('select id, remaining from billing_credits where uid = $1 and remaining > 0 and (expires_at is null or expires_at > now()) order by expires_at asc nulls last, id asc for update', [uid])).rows;
      const have = rows.reduce((a, r) => a + r.remaining, 0);
      if (have < n && !partial) { await c.query('rollback'); return false; }
      let left = Math.min(n, have);
      const spent = left;
      for (const r of rows) {
        if (!left) break;
        const use = Math.min(left, r.remaining);
        await c.query('update billing_credits set remaining = remaining - $2 where id = $1', [r.id, use]);
        left -= use;
      }
      if (spent) await c.query('insert into billing_credits (uid, delta, reason, kind, ref) values ($1,$2,$3,$4,$5)', [uid, -spent, reason, kind, ref]);
      await c.query('commit');
      return true;
    } catch (e) { await c.query('rollback').catch(() => {}); throw e; } finally { c.release(); }
  }

  /** The plan's monthly credits, when the account has none running: added for the next 30 days. */
  async function ensurePeriod(uid) {
    const r = rightsOf(uid);
    if (!r.ai || !(r.credits > 0)) return;
    const open = await db.query('select 1 from billing_credits where uid = $1 and reason = \'period\' and expires_at > now() limit 1', [uid]);
    if (open.rowCount) return;
    await db.query('insert into billing_credits (uid, delta, remaining, reason, ref, expires_at) values ($1,$2,$2,\'period\',$3,$4)', [uid, r.credits, r.plan, new Date(now() + PERIOD_DAYS * DAY)]);
    await refresh(uid);
  }

  const costOf = kind => (Object.hasOwn(costs, kind) ? costs[kind] : 1);
  /** Whether `uid` can pay for AI action `kind` right now (sync, from memory). */
  function canSpend(uid, kind) {
    const r = rightsOf(uid);
    if (!r.ai) return { ok: false, code: 'paid' };
    if (r.credits === null) return { ok: true, cost: 0 };
    const cost = costOf(kind);
    return balanceOf(uid) >= cost ? { ok: true, cost } : { ok: false, code: 'credits', cost, balance: balanceOf(uid) };
  }
  /** Pays for AI action `kind`. → { ok, cost, balance } or { ok: false, code: 'paid' | 'credits' }. */
  async function spend(uid, kind, ref = null) {
    await ensurePeriod(uid).catch(e => log.error('billing period', e.message));
    const can = canSpend(uid, kind);
    if (!can.ok || !can.cost) return { ...can, balance: balanceOf(uid) };
    const done = await take(uid, can.cost, { reason: 'ai', ref, kind });
    await refresh(uid);
    return done ? { ok: true, cost: can.cost, balance: balanceOf(uid) } : { ok: false, code: 'credits', cost: can.cost, balance: balanceOf(uid) };
  }
  /** Gives back what an AI action cost when it failed on our side. */
  async function refund(uid, kind, ref = null) {
    const r = rightsOf(uid);
    if (r.credits === null || !costOf(kind)) return;
    await db.query('insert into billing_credits (uid, delta, remaining, reason, kind, ref, expires_at) values ($1,$2,$2,\'refund\',$3,$4,$5)', [uid, costOf(kind), kind, ref, new Date(now() + PERIOD_DAYS * DAY)]);
    await refresh(uid);
  }

  /* ---------------- plans, models and settings (the admin cockpit) ---------------- */

  /**
   * The model an account's plan asks for. `purpose`: 'chat' (the coach chat) or a Coach job kind
   * ('create', 'diet', 'review'…), which all read the plan's `coach` model. null = the server's own.
   */
  function modelFor(uid, purpose = 'chat') {
    const m = rightsOf(uid).models || {};
    const v = purpose === 'chat' ? m.chat : m.coach;
    return typeof v === 'string' && v.trim() ? v.trim() : null;
  }

  /** Makes or changes a plan: its name, rank and what it allows. → the plan row. */
  async function savePlan({ id, name, rank, rights, active }) {
    const pid = String(id || '').trim().toLowerCase();
    if (!/^[a-z][a-z0-9_-]{1,31}$/.test(pid)) throw Object.assign(new Error('a plan id is 2 to 32 letters, digits, - or _'), { status: 400 });
    const was = plans.get(pid);
    const r = cleanRights({ ...(was?.rights || {}), ...(rights || {}) });
    const nm = String(name ?? was?.name ?? pid).trim().slice(0, 60) || pid;
    const rk = Number.isFinite(Number(rank)) ? Math.max(0, Math.min(1000, Math.round(Number(rank)))) : was?.rank ?? 10;
    const act = pid === 'free' ? true : active === undefined ? was?.active ?? true : !!active;
    await db.query(`insert into billing_plans (id, name, rank, rights, active) values ($1,$2,$3,$4,$5)
      on conflict (id) do update set name = excluded.name, rank = excluded.rank, rights = excluded.rights, active = excluded.active`,
      [pid, nm, pid === 'free' ? 0 : rk, JSON.stringify(r), act]);
    plans = new Map((await db.query('select * from billing_plans')).rows.map(p => [p.id, p]));
    for (const uid of grants.keys()) await ensurePeriod(uid).catch(() => {});
    return plans.get(pid);
  }
  /** What each AI action costs in credits: { chat: 1, diet: 20, … } (0 = free). */
  async function setCosts(next) {
    for (const [kind, n] of Object.entries(next && typeof next === 'object' ? next : {})) {
      const v = Math.round(Number(n));
      if (!/^[a-z_]{1,40}$/.test(kind) || !Number.isFinite(v) || v < 0 || v > 10000) continue;
      await db.query('insert into billing_credit_costs (kind, credits) values ($1,$2) on conflict (kind) do update set credits = excluded.credits', [kind, v]);
    }
    costs = Object.fromEntries((await db.query('select kind, credits from billing_credit_costs')).rows.map(r => [r.kind, r.credits]));
    return { ...costs };
  }
  /** The admin's settings: { log: { bodies, days }, prices: { model: [in, cached, out] } }. */
  const settings = () => ({ log: { ...SETTING_DEFAULTS.log, ...(kept.log || {}) }, prices: { ...(kept.prices || {}) } });
  async function saveSettings(next) {
    if (next?.log && typeof next.log === 'object') {
      const days = Math.round(Number(next.log.days));
      kept.log = { bodies: next.log.bodies !== false, days: Number.isFinite(days) ? Math.max(1, Math.min(3650, days)) : settings().log.days };
      await db.query(`insert into billing_settings (key, value) values ('log',$1) on conflict (key) do update set value = excluded.value, updated_at = now()`, [JSON.stringify(kept.log)]);
    }
    if (next?.prices && typeof next.prices === 'object') {
      kept.prices = next.prices;
      await db.query(`insert into billing_settings (key, value) values ('prices',$1) on conflict (key) do update set value = excluded.value, updated_at = now()`, [JSON.stringify(kept.prices)]);
    }
    return settings();
  }
  /** Prompts and answers older than the setting says are cleared; the cost line stays. → rows cleared */
  async function trimLog() {
    const r = await db.query(`update agent_usage set prompt = null, response = null where (prompt is not null or response is not null) and created_at < now() - ($1 || ' days')::interval`, [String(settings().log.days)]);
    return r.rowCount;
  }

  /* ---------------- start ---------------- */

  async function load() {
    plans = new Map((await db.query('select * from billing_plans')).rows.map(p => [p.id, p]));
    costs = Object.fromEntries((await db.query('select kind, credits from billing_credit_costs')).rows.map(r => [r.kind, r.credits]));
    for (const r of (await db.query('select key, value from billing_settings')).rows) kept[r.key] = r.value;
    // The accounts PAID_EMAILS named before there were tables keep what they had, as grants with
    // no end: the people who run the place on the team plan, everyone else on Pro. Once per
    // account, so a grant taken back later stays taken back.
    if (fallback && fallback.enabled) {
      for (const u of listUsers()) {
        if (!fallback.isPaid(u) && !isAdmin(u)) continue;
        const had = await db.query('select 1 from billing_grants where uid = $1 and source = \'migration\' limit 1', [u.id]);
        if (had.rowCount) continue;
        await db.query('insert into billing_grants (uid, plan_id, source, note) values ($1,$2,\'migration\',$3)', [u.id, isAdmin(u) ? 'team' : 'pro', 'paid before billing']);
      }
    }
    const uids = new Set([...(await db.query('select distinct uid from billing_grants')).rows.map(r => r.uid), ...(await db.query('select distinct uid from billing_credits')).rows.map(r => r.uid)]);
    for (const uid of uids) { await refresh(uid); await ensurePeriod(uid); }
    ready = true;
  }
  /** Once a minute: expired credits leave the balances, monthly credits come back. */
  async function tick() {
    for (const uid of grants.keys()) { await refresh(uid); await ensurePeriod(uid); }
  }

  return {
    get ready() { return ready; }, enabled: true,
    load, tick, refresh, rightsOf, balanceOf, isPaid, planOf,
    grant, revoke, syncSubscriptionGrant, addCredits, ensurePeriod, canSpend, spend, refund, costOf,
    modelFor, savePlan, setCosts, settings, saveSettings, trimLog,
    plans: () => [...plans.values()], costs: () => ({ ...costs }),
  };
}

/**
 * What the server's checks call: the PAID_EMAILS rule (plans.js) until billing is loaded, then
 * billing. The methods are stable, so they can be handed out before the database answers.
 */
export function createEntitlements(fallback, isAdmin = () => false) {
  let billing = null;
  const on = () => billing && billing.ready;
  /** What this account's plan includes: { chat: true, … }, or null on a server without plans. */
  const featuresOf = user => {
    if (on()) return user ? billing.rightsOf(user.id).features : planFeatures('free', { ai: false });
    if (!fallback.enabled) return null;
    if (user && isAdmin(user)) return allFeatures();
    return fallback.isPaid(user) ? allFeatures() : planFeatures('free', { ai: false });
  };
  return {
    attach(b) { billing = b; },
    get billing() { return on() ? billing : null; },
    get enabled() { return on() || fallback.enabled; },
    isPaid: user => (on() ? billing.isPaid(user) : fallback.isPaid(user)),
    planOf: user => {
      if (on()) return billing.planOf(user);
      const p = fallback.planOf(user);
      return p ? { ...p, features: featuresOf(user) } : p;
    },
    featuresOf,
    /** Sync: may this account start AI action `kind`? → { ok } | { ok: false, code } */
    canSpend: (user, kind) => (on() ? billing.canSpend(user.id, kind) : { ok: fallback.isPaid(user), code: 'paid', cost: 0 }),
    spend: async (user, kind, ref) => (on() ? billing.spend(user.id, kind, ref) : { ok: fallback.isPaid(user), code: 'paid', cost: 0 }),
    refund: async (user, kind, ref) => { if (on()) await billing.refund(user.id, kind, ref); },
    /** The model this account's plan asks for (null = the server's own), and the request log's settings. */
    modelFor: (uid, purpose) => (on() ? billing.modelFor(uid, purpose) : null),
    logBodies: () => (on() ? billing.settings().log.bodies !== false : true),
    prices: () => (on() ? billing.settings().prices : {}),
  };
}
