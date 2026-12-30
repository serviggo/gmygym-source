// Billing over HTTP (afitapp, docs/dev/BILLING.md): an account's own plan, credits and invoices,
// paying through Stripe, and the admin's view: every account with its plan and what it costs,
// AI cost against income by day, week or month, and giving or taking plans and credits by hand.
import { verifyWebhook } from './stripe.js';
import { publicPlans } from './billing.js';
import { accountEmail } from '../identities.js';

const BUCKETS = { day: ['day', 30], week: ['week', 12], month: ['month', 12] };
const num = v => (v == null ? 0 : Number(v));

/** The raw request body as text (a webhook's signature is over the bytes, not the parsed JSON). */
function readRaw(req, max = 1024 * 1024) {
  return new Promise((resolve, reject) => {
    let size = 0; const chunks = [];
    req.on('data', d => { size += d.length; if (size > max) { reject(Object.assign(new Error('body too large'), { status: 413 })); req.destroy(); } else chunks.push(d); });
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    req.on('error', reject);
  });
}

export function billingRoutes({ json, readBody, readSession, requireAdmin, audit = () => {}, db, billing, stripe = null, apple = null, webhookSecret = '', listUsers = () => [], isAdmin = () => false }) {
  const me = (req, res) => { const u = readSession(req); if (!u) json(res, 401, { error: 'not signed in' }); return u; };
  const fail = (res, e) => { if (e && e.status) return json(res, e.status, { error: e.message, ...(e.code ? { code: e.code } : {}) }); throw e; };
  const emailOf = u => accountEmail(u);

  return {
    /* ------------------------------ anyone ------------------------------ */

    // The plans on sale and what they cost, for the home page. No session.
    'GET /api/billing/plans': async (req, res) => {
      json(res, 200, { plans: publicPlans(billing.plans(), stripe ? await stripe.prices() : []) });
    },

    /* ------------------------------ the account's own ------------------------------ */

    'GET /api/billing': async (req, res) => {
      const user = me(req, res); if (!user) return;
      await billing.ensurePeriod(user.id).catch(() => {});
      const sub = (await db.query(`select plan_id, price_id, status, current_period_end, trial_end, cancel_at_period_end, provider from billing_subscriptions
        where uid = $1 and ended_at is null and (provider <> 'apple' or current_period_end > now()) order by updated_at desc limit 1`, [user.id])).rows[0] || null;
      const inv = await db.query('select amount_minor, currency, status, paid_at, hosted_url from billing_invoices where uid = $1 order by coalesce(paid_at, created_at) desc limit 24', [user.id]);
      const next = (await db.query('select min(expires_at) as at from billing_credits where uid = $1 and remaining > 0 and expires_at > now()', [user.id])).rows[0]?.at || null;
      json(res, 200, {
        plan: billing.planOf(user), costs: billing.costs(), creditsExpire: next,
        subscription: sub && { plan: sub.plan_id, price: sub.price_id, status: sub.status, renews: sub.current_period_end, trialEnd: sub.trial_end, cancels: sub.cancel_at_period_end, provider: sub.provider },
        invoices: inv.rows.map(i => ({ amount: i.amount_minor, currency: i.currency, status: i.status, at: i.paid_at, url: i.hosted_url })),
        stripe: !!stripe, prices: stripe ? await stripe.prices() : [],
        // What the iPhone app can sell, and the id StoreKit files the purchase under (it asks with ?store=apple).
        ...(apple && new URL(req.url || '/', 'http://x').searchParams.get('store') === 'apple' ? { apple: { products: apple.products(), token: await apple.tokenFor(user.id) } } : {}),
      });
    },
    'POST /api/billing/checkout': async (req, res) => {
      const user = me(req, res); if (!user) return;
      if (!stripe) return json(res, 503, { error: 'payments are not set up yet', code: 'off' });
      const body = await readBody(req);
      try { json(res, 200, await stripe.checkout(user, String(body.price || ''))); } catch (e) { fail(res, e); }
    },
    'POST /api/billing/portal': async (req, res) => {
      const user = me(req, res); if (!user) return;
      if (!stripe) return json(res, 503, { error: 'payments are not set up yet', code: 'off' });
      try { json(res, 200, await stripe.portal(user)); } catch (e) { fail(res, e); }
    },
    // Stripe calls this. No session: the signature over the raw body is the proof.
    'POST /api/billing/stripe/webhook': async (req, res) => {
      if (!stripe || !webhookSecret) return json(res, 503, { error: 'payments are not set up yet' });
      let ev;
      try { ev = verifyWebhook(await readRaw(req), req.headers['stripe-signature'], webhookSecret); } catch (e) { return json(res, e.status || 400, { error: e.message }); }
      try { json(res, 200, { ok: true, result: await stripe.handle(ev) }); } catch { json(res, 500, { error: 'not processed' }); } // Stripe tries again
    },

    // The iPhone app hands in a transaction Apple signed: a purchase, a renewal it saw, or a restored one.
    'POST /api/billing/apple/verify': async (req, res) => {
      const user = me(req, res); if (!user) return;
      if (!apple) return json(res, 503, { error: 'payments are not set up yet', code: 'off' });
      const body = await readBody(req);
      try { json(res, 200, { ...await apple.claim(user, String(body.transaction || '')), plan: billing.planOf(user) }); } catch (e) { fail(res, e); }
    },
    // Apple calls this (App Store Server Notifications V2). No session: Apple's signature is the proof.
    'POST /api/billing/apple/notify': async (req, res) => {
      if (!apple) return json(res, 503, { error: 'payments are not set up yet' });
      try { json(res, 200, { ok: true, result: await apple.handle(JSON.parse(await readRaw(req)).signedPayload) }); }
      catch (e) { json(res, e.status || (e instanceof SyntaxError ? 400 : 500), { error: 'not processed' }); } // Apple tries again
    },

    /* ------------------------------ admin ------------------------------ */

    // AI cost against income over time. ?bucket=day|week|month (30 days, 12 weeks, 12 months).
    'GET /api/admin/billing/overview': async (req, res) => {
      if (!requireAdmin(req, res)) return;
      const q = new URL(req.url, 'http://x').searchParams;
      const [unit, span] = BUCKETS[q.get('bucket')] || BUCKETS.day;
      const from = `date_trunc('${unit}', now()) - interval '${span - 1} ${unit}'`;
      const cost = await db.query(`select date_trunc('${unit}', created_at) as t, sum(cost_usd)::float as usd, count(*)::int as calls, count(distinct uid)::int as users
        from agent_usage where created_at >= ${from} group by 1`);
      const income = await db.query(`select date_trunc('${unit}', paid_at) as t, currency, sum(amount_minor)::bigint as minor
        from billing_invoices where status in ('paid','refunded') and paid_at >= ${from} group by 1, 2`);
      const credits = await db.query(`select date_trunc('${unit}', created_at) as t, -sum(delta)::int as spent
        from billing_credits where reason = 'ai' and created_at >= ${from} group by 1`);
      const steps = await db.query(`select generate_series(${from}, date_trunc('${unit}', now()), interval '1 ${unit}') as t`);
      const key = d => new Date(d).toISOString();
      const series = steps.rows.map(s => ({ t: key(s.t), costUsd: 0, calls: 0, users: 0, credits: 0, income: {} }));
      const at = new Map(series.map(s => [s.t, s]));
      for (const r of cost.rows) { const s = at.get(key(r.t)); if (s) { s.costUsd = Math.round(num(r.usd) * 1e4) / 1e4; s.calls = r.calls; s.users = r.users; } }
      for (const r of income.rows) { const s = at.get(key(r.t)); if (s) s.income[r.currency] = num(r.minor); }
      for (const r of credits.rows) { const s = at.get(key(r.t)); if (s) s.credits = r.spent; }
      const byKind = await db.query(`select kind, model, sum(cost_usd)::float as usd, count(*)::int as calls from agent_usage where created_at >= ${from} group by 1, 2 order by usd desc limit 40`);
      const subs = await db.query(`select plan_id, status, count(*)::int as n from billing_subscriptions where ended_at is null group by 1, 2`);
      const paying = billing ? listUsers().filter(u => billing.rightsOf(u.id).ai).length : 0;
      json(res, 200, {
        bucket: unit, series,
        totals: {
          costUsd: Math.round(series.reduce((a, s) => a + s.costUsd, 0) * 1e4) / 1e4, calls: series.reduce((a, s) => a + s.calls, 0),
          credits: series.reduce((a, s) => a + s.credits, 0),
          income: series.reduce((a, s) => { for (const [c, m] of Object.entries(s.income)) a[c] = (a[c] || 0) + m; return a; }, {}),
        },
        byKind: byKind.rows.map(r => ({ kind: r.kind, model: r.model, usd: Math.round(num(r.usd) * 1e4) / 1e4, calls: r.calls })),
        accounts: { all: listUsers().length, withAi: paying, subscriptions: subs.rows },
      });
    },

    // Every account: its plan and until when, credits, what its AI cost, what it paid.
    'GET /api/admin/billing/users': async (req, res) => {
      if (!requireAdmin(req, res)) return;
      const usage = await db.query(`select uid, sum(cost_usd)::float as total, count(*)::int as calls, max(created_at) as last,
          sum(case when created_at >= now() - interval '30 days' then cost_usd else 0 end)::float as d30,
          sum(case when created_at >= now() - interval '7 days' then cost_usd else 0 end)::float as d7,
          sum(case when created_at >= date_trunc('day', now()) then cost_usd else 0 end)::float as today
        from agent_usage where uid is not null group by uid`);
      const paid = await db.query(`select uid, currency, sum(amount_minor)::bigint as minor, max(paid_at) as last from billing_invoices where status in ('paid','refunded') and uid is not null group by 1, 2`);
      const spent = await db.query(`select uid, -sum(delta)::int as n from billing_credits where reason = 'ai' and created_at >= now() - interval '30 days' group by uid`);
      const subs = await db.query(`select distinct on (uid) uid, status, current_period_end, cancel_at_period_end, provider from billing_subscriptions where ended_at is null order by uid, updated_at desc`);
      const U = new Map(usage.rows.map(r => [r.uid, r])), C = new Map(spent.rows.map(r => [r.uid, r.n])), S = new Map(subs.rows.map(r => [r.uid, r]));
      const P = new Map();
      for (const r of paid.rows) { const x = P.get(r.uid) || { by: {}, last: null }; x.by[r.currency] = num(r.minor); if (!x.last || r.last > x.last) x.last = r.last; P.set(r.uid, x); }
      const r4 = v => Math.round(num(v) * 1e4) / 1e4;
      json(res, 200, {
        plans: billing.plans().map(p => ({ id: p.id, name: p.name, rank: p.rank, rights: p.rights })), costs: billing.costs(),
        users: listUsers().map(u => {
          const r = billing.rightsOf(u.id), us = U.get(u.id), sub = S.get(u.id);
          return {
            id: u.id, name: u.name || '', email: emailOf(u), admin: isAdmin(u), created: u.created || null,
            plan: r.plan, planName: r.name, ai: r.ai, until: r.until, source: r.source,
            credits: r.credits === null ? null : billing.balanceOf(u.id), monthly: r.credits, creditsSpent30: C.get(u.id) || 0,
            cost: { today: r4(us?.today), d7: r4(us?.d7), d30: r4(us?.d30), total: r4(us?.total) }, calls: us?.calls || 0, lastAi: us?.last || null,
            paid: P.get(u.id)?.by || {}, lastPaid: P.get(u.id)?.last || null,
            subscription: sub ? { status: sub.status, renews: sub.current_period_end, cancels: sub.cancel_at_period_end, provider: sub.provider } : null,
          };
        }),
      });
    },

    // One account: its grants, its credit ledger, its AI use by day and kind, its invoices.
    'GET /api/admin/billing/user': async (req, res) => {
      if (!requireAdmin(req, res)) return;
      const uid = new URL(req.url, 'http://x').searchParams.get('uid') || '';
      const u = listUsers().find(x => x.id === uid);
      if (!u) return json(res, 404, { error: 'no such account' });
      const grants = await db.query('select id, plan_id, source, source_id, starts_at, ends_at, note, granted_by, revoked_at from billing_grants where uid = $1 order by id desc limit 50', [uid]);
      const ledger = await db.query('select delta, remaining, reason, kind, ref, expires_at, created_at from billing_credits where uid = $1 order by id desc limit 60', [uid]);
      const days = await db.query(`select date_trunc('day', created_at) as t, sum(cost_usd)::float as usd, count(*)::int as calls from agent_usage where uid = $1 and created_at >= now() - interval '30 days' group by 1 order by 1`, [uid]);
      const kinds = await db.query('select kind, model, sum(cost_usd)::float as usd, count(*)::int as calls, sum(input_tokens)::bigint as tin, sum(output_tokens)::bigint as tout from agent_usage where uid = $1 group by 1, 2 order by usd desc', [uid]);
      const inv = await db.query('select amount_minor, currency, status, paid_at, hosted_url from billing_invoices where uid = $1 order by coalesce(paid_at, created_at) desc limit 50', [uid]);
      json(res, 200, {
        id: u.id, name: u.name || '', email: emailOf(u), rights: billing.rightsOf(uid), credits: billing.rightsOf(uid).credits === null ? null : billing.balanceOf(uid),
        grants: grants.rows.map(g => ({ id: Number(g.id), plan: g.plan_id, source: g.source, from: g.starts_at, until: g.ends_at, note: g.note, by: g.granted_by, revoked: g.revoked_at })),
        ledger: ledger.rows.map(l => ({ delta: l.delta, left: l.remaining, reason: l.reason, kind: l.kind, expires: l.expires_at, at: l.created_at })),
        days: days.rows.map(d => ({ t: d.t, usd: Math.round(num(d.usd) * 1e4) / 1e4, calls: d.calls })),
        kinds: kinds.rows.map(k => ({ kind: k.kind, model: k.model, usd: Math.round(num(k.usd) * 1e4) / 1e4, calls: k.calls, tokensIn: num(k.tin), tokensOut: num(k.tout) })),
        invoices: inv.rows.map(i => ({ amount: i.amount_minor, currency: i.currency, status: i.status, at: i.paid_at, url: i.hosted_url })),
      });
    },

    // Give a plan: { uid, plan, days } (or { until: ISO }; neither = no end), with a note.
    'POST /api/admin/billing/grant': async (req, res) => {
      const admin = requireAdmin(req, res); if (!admin) return;
      const b = await readBody(req);
      if (!listUsers().some(u => u.id === b.uid)) return json(res, 404, { error: 'no such account' });
      const days = b.days == null || b.days === '' ? null : Number(b.days);
      if (days != null && !(days > 0 && days <= 3660)) return json(res, 400, { error: 'days must be between 1 and 3660' });
      try {
        const g = await billing.grant({ uid: b.uid, plan: String(b.plan || ''), days, until: b.until || null, source: 'manual', note: b.note ? String(b.note).slice(0, 200) : null, by: admin.id });
        audit(req, 'billing.grant', { user: admin, target: b.uid, plan: g.plan_id, until: g.ends_at });
        json(res, 200, { ok: true, grant: { id: Number(g.id), plan: g.plan_id, until: g.ends_at }, rights: billing.rightsOf(b.uid) });
      } catch (e) { fail(res, e); }
    },
    // Take it back: { id } one grant, or { uid } every grant given by hand (a subscription is
    // cancelled at the provider, not here).
    'POST /api/admin/billing/revoke': async (req, res) => {
      const admin = requireAdmin(req, res); if (!admin) return;
      const b = await readBody(req);
      const n = await billing.revoke(b.id ? { id: Number(b.id) } : { uid: String(b.uid || '') });
      audit(req, 'billing.revoke', { user: admin, target: b.uid || null, grant: b.id || null, n });
      json(res, 200, { ok: true, revoked: n, ...(b.uid ? { rights: billing.rightsOf(b.uid) } : {}) });
    },
    // Add or remove credits: { uid, credits (±), note }. Added ones last a year.
    'POST /api/admin/billing/credits': async (req, res) => {
      const admin = requireAdmin(req, res); if (!admin) return;
      const b = await readBody(req);
      if (!listUsers().some(u => u.id === b.uid)) return json(res, 404, { error: 'no such account' });
      const n = Math.round(Number(b.credits));
      if (!Number.isFinite(n) || n === 0 || Math.abs(n) > 100000) return json(res, 400, { error: 'credits must be a number between -100000 and 100000' });
      try {
        const balance = await billing.addCredits(b.uid, n, { reason: 'manual', ref: admin.id, expiresAt: new Date(Date.now() + 365 * 86400000), kind: b.note ? String(b.note).slice(0, 80) : null });
        audit(req, 'billing.credits', { user: admin, target: b.uid, credits: n });
        json(res, 200, { ok: true, balance });
      } catch (e) { fail(res, e); }
    },
  };
}
