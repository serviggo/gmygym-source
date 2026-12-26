// The admin cockpit over HTTP (afitapp): every AI request with its type, model, duration, cost,
// prompt and answer; the models the OpenAI key offers, which plan uses which, and what they cost;
// and what each plan allows and sells for. Beside routes.js (accounts, grants, credits, income).
//
// Prompts and answers hold what people told their coach, health included. They are for the
// admins only, opening one is written to the audit log, and they are cleared after the number of
// days the settings say (billing.js trimLog); the cost line stays.
import { listModels, priceOf, priceTable, chat } from '../agent/llm.js';
import { isChatModel } from '../agent/ailog.js';

const MODELS_TTL = 60 * 60000;
const num = v => (v == null ? 0 : Number(v));
const r4 = v => Math.round(num(v) * 1e4) / 1e4;

/**
 * @param db        the billing pool (the agent's usage table is in the same database)
 * @param billing   billing.js createBilling()
 * @param stripe    stripe.js createStripe(), or null without a key
 * @param openaiKey () => the instance's OpenAI key (throws without one)
 * @param defaults  () => { chat, coach, provider }: the models used when a plan names none
 */
export function cockpitRoutes({ json, readBody, requireAdmin, audit = () => {}, db, billing, stripe = null, listUsers = () => [], openaiKey, defaults = () => ({}), env = process.env, listFn = listModels, chatFn = chat }) {
  let cache = { at: 0, models: null, error: null };
  const nameOf = uid => listUsers().find(u => u.id === uid)?.name || '';
  const fail = (res, e) => { if (e && e.status) return json(res, e.status, { error: e.message, ...(e.code ? { code: e.code } : {}) }); throw e; };
  const prices = () => priceTable(env, billing.settings().prices);

  async function models(refresh = false) {
    if (!refresh && cache.models && Date.now() - cache.at < MODELS_TTL) return cache;
    try { cache = { at: Date.now(), models: await listFn({ key: await openaiKey() }), error: null }; }
    catch (e) { cache = { at: Date.now(), models: cache.models, error: String(e.message || e).slice(0, 200) }; }
    return cache;
  }

  return {
    /* ------------------------------ AI requests ------------------------------ */

    // The log, newest first. Filters: uid, kind, model, ok (1|0), q (in the prompt or the answer),
    // from / to (ISO), before (an id, for the next page), limit (up to 200).
    'GET /api/admin/ai/requests': async (req, res) => {
      if (!requireAdmin(req, res)) return;
      const q = new URL(req.url, 'http://x').searchParams;
      const where = [], args = [];
      const add = (sql, v) => { args.push(v); where.push(sql.replace('?', '$' + args.length)); };
      if (q.get('uid')) add('uid = ?', q.get('uid'));
      if (q.get('kind')) add('kind = ?', q.get('kind'));
      if (q.get('model')) add('model = ?', q.get('model'));
      if (q.get('ok') === '1') where.push('ok'); else if (q.get('ok') === '0') where.push('not ok');
      if (q.get('q')) add("(prompt ilike '%' || ? || '%' or response ilike '%' || $" + (args.length + 1) + " || '%')", q.get('q').slice(0, 100));
      const day = v => { const d = new Date(v); return Number.isNaN(d.getTime()) ? null : d; };
      if (q.get('from') && day(q.get('from'))) add('created_at >= ?', day(q.get('from')));
      if (q.get('to') && day(q.get('to'))) add('created_at < ?', day(q.get('to')));
      const span = where.length ? 'where ' + where.join(' and ') : '';
      const sums = (await db.query(`select count(*)::int as n, coalesce(sum(cost_usd),0)::float as usd, coalesce(avg(duration_ms),0)::float as ms,
        count(*) filter (where not ok)::int as failed, coalesce(sum(input_tokens),0)::bigint as tin, coalesce(sum(output_tokens),0)::bigint as tout from agent_usage ${span}`, args)).rows[0];
      if (Number(q.get('before')) > 0) add('id < ?', Number(q.get('before')));
      const limit = Math.max(1, Math.min(200, Number(q.get('limit')) || 50));
      const rows = (await db.query(`select id, uid, kind, model, channel, input_tokens, cached_tokens, output_tokens, cost_usd::float as usd, duration_ms, ok, error, ref, created_at,
          (prompt is not null or response is not null) as bodies
        from agent_usage ${where.length ? 'where ' + where.join(' and ') : ''} order by id desc limit ${limit + 1}`, args)).rows;
      const more = rows.length > limit;
      const facets = (await db.query(`select kind, model, count(*)::int as n from agent_usage where created_at >= now() - interval '90 days' group by 1, 2`)).rows;
      json(res, 200, {
        rows: rows.slice(0, limit).map(r => ({
          id: Number(r.id), at: r.created_at, uid: r.uid, name: nameOf(r.uid), kind: r.kind, model: r.model, channel: r.channel,
          ms: r.duration_ms, tokens: { in: r.input_tokens, cached: r.cached_tokens, out: r.output_tokens }, usd: Math.round(num(r.usd) * 1e6) / 1e6,
          ok: r.ok, error: r.error, bodies: r.bodies, priced: !!priceOf(r.model, prices()),
        })),
        next: more ? Number(rows[limit - 1].id) : null,
        totals: { requests: sums.n, usd: r4(sums.usd), avgMs: Math.round(num(sums.ms)), failed: sums.failed, tokensIn: num(sums.tin), tokensOut: num(sums.tout) },
        kinds: [...new Set(facets.map(f => f.kind))].sort(), models: [...new Set(facets.map(f => f.model))].sort(),
      });
    },

    // One request in full, prompt and answer included. Written to the audit log.
    'GET /api/admin/ai/request': async (req, res) => {
      const admin = requireAdmin(req, res); if (!admin) return;
      const id = Number(new URL(req.url, 'http://x').searchParams.get('id'));
      const r = (await db.query('select * from agent_usage where id = $1', [id])).rows[0];
      if (!r) return json(res, 404, { error: 'no such request' });
      const owner = listUsers().find(u => u.id === r.uid);
      audit(req, 'admin.ai.view', { user: admin, ...(owner ? { target: owner } : {}), msg: 'request ' + id });
      json(res, 200, {
        id: Number(r.id), at: r.created_at, uid: r.uid, name: nameOf(r.uid), kind: r.kind, model: r.model, channel: r.channel, ref: r.ref,
        ms: r.duration_ms, tokens: { in: r.input_tokens, cached: r.cached_tokens, out: r.output_tokens }, usd: Math.round(num(r.cost_usd) * 1e6) / 1e6,
        ok: r.ok, error: r.error, prompt: r.prompt, response: r.response,
      });
    },

    // Speed, errors and cost by type and by model over `days` (default 30).
    'GET /api/admin/ai/stats': async (req, res) => {
      if (!requireAdmin(req, res)) return;
      const days = Math.max(1, Math.min(365, Number(new URL(req.url, 'http://x').searchParams.get('days')) || 30));
      const by = async col => (await db.query(`select ${col} as k, count(*)::int as n, sum(cost_usd)::float as usd, avg(duration_ms)::float as ms,
          percentile_cont(0.95) within group (order by duration_ms) as p95, count(*) filter (where not ok)::int as failed,
          sum(input_tokens)::bigint as tin, sum(output_tokens)::bigint as tout
        from agent_usage where created_at >= now() - ($1 || ' days')::interval group by 1 order by usd desc nulls last`, [String(days)])).rows
        .map(r => ({ key: r.k, requests: r.n, usd: r4(r.usd), avgMs: Math.round(num(r.ms)), p95Ms: Math.round(num(r.p95)), failed: r.failed, tokensIn: num(r.tin), tokensOut: num(r.tout) }));
      json(res, 200, { days, byKind: await by('kind'), byModel: await by('model') });
    },

    /* ------------------------------ models ------------------------------ */

    // What the OpenAI key offers (read live, kept an hour; ?refresh=1 asks again), the price
    // each one is costed at, and the models in use when a plan names none.
    'GET /api/admin/ai/models': async (req, res) => {
      if (!requireAdmin(req, res)) return;
      const c = await models(new URL(req.url, 'http://x').searchParams.get('refresh') === '1');
      const table = prices(), own = billing.settings().prices;
      const row = id => { const p = priceOf(id, table); return { price: p, exact: !!table[id], own: !!own[id] }; };
      json(res, 200, {
        checkedAt: c.at, error: c.error, defaults: defaults(),
        models: (c.models || []).map(m => ({ id: m.id, created: m.created, chat: isChatModel(m.id), ...row(m.id) })),
        log: billing.settings().log,
      });
    },
    // Whether a model answers the way the coach calls it: one tiny question. Costs a few tokens.
    'POST /api/admin/ai/models/test': async (req, res) => {
      const admin = requireAdmin(req, res); if (!admin) return;
      const model = String((await readBody(req)).model || '').trim();
      if (!/^[A-Za-z0-9._:@/-]{1,120}$/.test(model)) return json(res, 400, { error: 'which model?' });
      const t0 = Date.now();
      try {
        const r = await chatFn({ key: await openaiKey(), model, maxTokens: 200, messages: [{ role: 'user', content: 'Answer with the one word: ready' }],
          tools: [{ type: 'function', function: { name: 'noop', description: 'Does nothing.', parameters: { type: 'object', properties: {}, additionalProperties: false } } }] });
        json(res, 200, { ok: true, ms: Date.now() - t0, reply: String(r.message?.content || '').slice(0, 80), tokens: r.tokens });
      } catch (e) { json(res, 200, { ok: false, ms: Date.now() - t0, error: String(e.message || e).slice(0, 300) }); }
    },
    // { log: { bodies, days } } and/or { prices: { model: [input, cached, output] } } (USD per
    // million tokens; a model left out goes back to the built-in estimate).
    'POST /api/admin/ai/settings': async (req, res) => {
      const admin = requireAdmin(req, res); if (!admin) return;
      const b = await readBody(req);
      const s = await billing.saveSettings({ ...(b.log ? { log: b.log } : {}), ...(b.prices ? { prices: b.prices } : {}) });
      audit(req, 'admin.ai.settings', { user: admin, msg: [b.log ? 'log' : '', b.prices ? 'prices' : ''].filter(Boolean).join(' ') });
      json(res, 200, { ok: true, ...s });
    },

    /* ------------------------------ plans and prices ------------------------------ */

    'GET /api/admin/billing/plans': async (req, res) => {
      if (!requireAdmin(req, res)) return;
      const pr = (await db.query('select id, plan_id, provider, currency, amount_minor, interval, trial_days, credits, active, provider_price_id is not null as live from billing_prices order by plan_id nulls last, interval nulls last, amount_minor')).rows;
      const users = listUsers();
      const count = {};
      for (const u of users) { const p = billing.rightsOf(u.id).plan; count[p] = (count[p] || 0) + 1; }
      json(res, 200, {
        plans: billing.plans().sort((a, b) => a.rank - b.rank).map(p => ({ id: p.id, name: p.name, rank: p.rank, active: p.active !== false, rights: p.rights, accounts: count[p.id] || 0 })),
        prices: pr.map(p => ({ id: p.id, plan: p.plan_id, provider: p.provider, currency: p.currency, amount: p.amount_minor, interval: p.interval, trialDays: p.trial_days, credits: p.credits, active: p.active, live: p.live })),
        costs: billing.costs(), stripe: !!stripe, defaults: defaults(),
      });
    },
    // { id, name, rank, active, rights: { ai, gyms, channels, credits, models: { chat, coach } } }
    'POST /api/admin/billing/plan': async (req, res) => {
      const admin = requireAdmin(req, res); if (!admin) return;
      const b = await readBody(req);
      try {
        const p = await billing.savePlan({ id: b.id, name: b.name, rank: b.rank, rights: b.rights, active: b.active });
        audit(req, 'admin.billing.plan', { user: admin, msg: p.id });
        json(res, 200, { ok: true, plan: { id: p.id, name: p.name, rank: p.rank, active: p.active !== false, rights: p.rights } });
      } catch (e) { fail(res, e); }
    },
    // { id, plan, amount (minor units), currency, interval: 'month' | 'year' | null, trialDays, credits, active }
    'POST /api/admin/billing/price': async (req, res) => {
      const admin = requireAdmin(req, res); if (!admin) return;
      if (!stripe) return json(res, 503, { error: 'payments are not set up on this server', code: 'off' });
      const b = await readBody(req);
      try {
        const p = await stripe.setPrice({ id: b.id, plan: b.plan || null, amount: b.amount, currency: b.currency, interval: b.interval || null, trialDays: b.trialDays, credits: b.credits, active: b.active });
        audit(req, 'admin.billing.price', { user: admin, msg: `${p.id} ${p.amount_minor} ${p.currency}` });
        json(res, 200, { ok: true, price: { id: p.id, plan: p.plan_id, currency: p.currency, amount: p.amount_minor, interval: p.interval, trialDays: p.trial_days, credits: p.credits, active: p.active } });
      } catch (e) { fail(res, e); }
    },
    // { costs: { chat: 1, diet: 20, … } }: credits per AI action.
    'POST /api/admin/billing/costs': async (req, res) => {
      const admin = requireAdmin(req, res); if (!admin) return;
      const b = await readBody(req);
      const costs = await billing.setCosts(b.costs);
      audit(req, 'admin.billing.costs', { user: admin });
      json(res, 200, { ok: true, costs });
    },
  };
}
