/* The admin cockpit: the request log's text helpers and model list (pure), then on Postgres the
 * routes: requests with filters, one request in full, models and their test, settings, plans,
 * prices and credit costs. TEST_DATABASE_URL names a database that may be written to. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { promptText, responseText, httpPrompt, httpResponse, isChatModel, clip } from '../agent/ailog.js';
import { priceTable, cleanPrices, costOf, chat, toResponsesInput, toResponsesTools, fromResponses } from '../agent/llm.js';
import { cleanRights, createBilling } from '../billing/billing.js';
import { createPlans } from '../plans.js';

test('the log keeps a prompt as text, a photo as its size, and clips what is too long', () => {
  const p = promptText([{ role: 'system', content: 'You are a coach.' }, { role: 'user', content: [{ type: 'text', text: 'my lunch' }, { type: 'image_url', image_url: { url: 'data:image/jpeg;base64,' + 'A'.repeat(4000) } }] }]);
  assert.ok(p.includes('my lunch') && p.includes('[photo, about 3 KB]') && !p.includes('AAAA'));
  assert.equal(responseText({ content: ' Logged it. ', tool_calls: [{ function: { name: 'log_food', arguments: '{"items":[]}' } }] }), 'Logged it.\n→ log_food({"items":[]})');
  assert.ok(clip('x'.repeat(50), 10).startsWith('xxxxxxxxxx\n… [40 more'));
  assert.ok(httpPrompt(JSON.stringify({ model: 'm', messages: [{ role: 'user', content: 'plan my week' }] })).includes('plan my week'));
  assert.ok(httpPrompt(JSON.stringify({ model: 'm', input: 'a week of meals' })).includes('a week of meals'));
  assert.equal(httpPrompt('not json'), 'not json');
  assert.equal(httpResponse({ choices: [{ message: { content: '{"ok":1}' } }] }), '{"ok":1}');
  assert.equal(httpResponse({ output_text: 'hello' }), 'hello');
  assert.equal(httpResponse({ output: [{ content: [{ text: 'a' }, { text: 'b' }] }] }), 'a\nb');
  assert.ok(httpResponse({ error: { message: 'no such model' } }).includes('no such model'));
});

test('of what a key lists, the chat models are told from the rest', () => {
  for (const id of ['gpt-6.1-sol', 'gpt-6-luna', 'gpt-5.6-terra', 'gpt-5.5', 'gpt-5-mini', 'gpt-4.1', 'o3', 'chat-latest', 'ft:gpt-4o-mini-2024-07-18:personal:x:y']) assert.equal(isChatModel(id), true, id);
  for (const id of ['gpt-image-2.6-flare', 'gpt-realtime-2.1', 'gpt-audio-1.5', 'gpt-transcribe', 'gpt-live-1', 'whisper-1', 'tts-1', 'text-embedding-3-small', 'omni-moderation-latest', 'gpt-4o-mini-tts', 'gpt-5-search-api']) assert.equal(isChatModel(id), false, id);
});

test('prices: the admin\'s own win, a model nobody priced costs nothing and says so', () => {
  const t = priceTable({}, { 'gpt-6.1-sol': [3, 0.3, 12], bad: [1, 2], worse: ['x', 1, 2] });
  assert.deepEqual(t['gpt-6.1-sol'], [3, 0.3, 12]);
  assert.equal(t.bad, undefined);
  assert.deepEqual(cleanPrices({ m: [1, 0.1, 4] }), { m: [1, 0.1, 4] });
  assert.deepEqual(costOf('gpt-6.1-sol', { input: 1000000, cached: 0, output: 1000000 }, t), { usd: 15, priced: true });
  assert.deepEqual(costOf('gpt-9-nova', { input: 1000, output: 1000 }, t), { usd: 0, priced: false });
  // The Coach's model has its own row: it is not costed like the plain gpt-5 it starts with.
  assert.deepEqual(costOf('gpt-5.5', { input: 1000000, cached: 0, output: 1000000 }, t), { usd: 35, priced: true });
  assert.deepEqual(costOf('gpt-5.5-2026-04-23', { input: 1000000, cached: 1000000, output: 0 }, t), { usd: 0.5, priced: true });
  assert.deepEqual(costOf('gpt-5.5-pro', { input: 1000000, cached: 0, output: 0 }, t), { usd: 30, priced: true });
  assert.deepEqual(costOf('gpt-5-mini', { input: 1000000, cached: 0, output: 1000000 }, t), { usd: 2.25, priced: true });
});

test('a model that only takes tools through the Responses API is asked there, with the same messages', async () => {
  const messages = [
    { role: 'system', content: 'You are a coach.' },
    { role: 'user', content: [{ type: 'text', text: 'my lunch' }, { type: 'image_url', image_url: { url: 'data:image/jpeg;base64,AAAA' } }] },
    { role: 'assistant', content: null, tool_calls: [{ id: 'call_1', type: 'function', function: { name: 'log_food', arguments: '{"items":[]}' } }] },
    { role: 'tool', tool_call_id: 'call_1', content: '{"ok":true}' },
    { role: 'assistant', content: 'Logged.' },
  ];
  assert.deepEqual(toResponsesInput(messages), [
    { role: 'system', content: 'You are a coach.' },
    { role: 'user', content: [{ type: 'input_text', text: 'my lunch' }, { type: 'input_image', image_url: 'data:image/jpeg;base64,AAAA' }] },
    { type: 'function_call', call_id: 'call_1', name: 'log_food', arguments: '{"items":[]}' },
    { type: 'function_call_output', call_id: 'call_1', output: '{"ok":true}' },
    { role: 'assistant', content: 'Logged.' },
  ]);
  const tools = [{ type: 'function', function: { name: 'log_food', description: 'Logs food.', parameters: { type: 'object', properties: { items: { type: 'array' } } } } }];
  assert.deepEqual(toResponsesTools(tools), [{ type: 'function', name: 'log_food', description: 'Logs food.', parameters: { type: 'object', properties: { items: { type: 'array' } } }, strict: false }]);
  assert.deepEqual(fromResponses({ output: [{ type: 'reasoning' }, { type: 'function_call', call_id: 'call_9', name: 'get_weight', arguments: '{}' }], usage: { input_tokens: 90, input_tokens_details: { cached_tokens: 40 }, output_tokens: 14 } }),
    { message: { role: 'assistant', content: '', tool_calls: [{ id: 'call_9', type: 'function', function: { name: 'get_weight', arguments: '{}' } }] }, tokens: { input: 90, cached: 40, output: 14 } });

  // The first call is refused with the pointer to /v1/responses; it is answered there, and the
  // model is asked there directly from then on. Another model stays on Chat Completions.
  const seen = [];
  const fetchImpl = async (url, init) => {
    const body = JSON.parse(init.body);
    seen.push([new URL(url).pathname, body.model]);
    if (url.endsWith('/v1/chat/completions') && body.model === 'gpt-6.1-sol') return new Response(JSON.stringify({ error: { message: "Function tools with reasoning_effort are not supported for gpt-6.1-sol in /v1/chat/completions. To use function tools, use /v1/responses or set reasoning_effort to 'none'." } }), { status: 400 });
    if (url.endsWith('/v1/responses')) {
      assert.equal(body.max_output_tokens, 700);
      assert.equal(body.tools[0].name, 'log_food');
      assert.equal(body.input[0].role, 'system');
      return new Response(JSON.stringify({ output: [{ type: 'message', content: [{ type: 'output_text', text: 'About 520 kcal.' }] }], usage: { input_tokens: 50, output_tokens: 6 } }), { status: 200 });
    }
    return new Response(JSON.stringify({ choices: [{ message: { role: 'assistant', content: 'hi' } }], usage: { prompt_tokens: 5, completion_tokens: 1 } }), { status: 200 });
  };
  const first = await chat({ key: 'k', model: 'gpt-6.1-sol', messages, tools, maxTokens: 700, fetchImpl });
  assert.deepEqual(first, { message: { role: 'assistant', content: 'About 520 kcal.' }, tokens: { input: 50, cached: 0, output: 6 } });
  await chat({ key: 'k', model: 'gpt-6.1-sol', messages, tools, maxTokens: 700, fetchImpl });
  assert.equal((await chat({ key: 'k', model: 'gpt-5-mini', messages, tools, fetchImpl })).message.content, 'hi');
  assert.deepEqual(seen, [['/v1/chat/completions', 'gpt-6.1-sol'], ['/v1/responses', 'gpt-6.1-sol'], ['/v1/responses', 'gpt-6.1-sol'], ['/v1/chat/completions', 'gpt-5-mini']]);
  // Any other refusal is still an error.
  await assert.rejects(chat({ key: 'k', model: 'nope', messages, fetchImpl: async () => new Response(JSON.stringify({ error: { message: 'The model does not exist' } }), { status: 404 }) }), /openai 404/);
});

test('a plan\'s rights are bounded', () => {
  assert.deepEqual(cleanRights({ ai: 1, gyms: '', channels: 0, credits: '250.4', models: { chat: ' gpt-6.1-sol ', coach: 'rm -rf /; x' } }),
    { ai: true, gyms: null, channels: false, credits: 250, models: { chat: 'gpt-6.1-sol', coach: '' } });
  assert.deepEqual(cleanRights({ gyms: 2, credits: null }), { ai: false, gyms: 2, channels: false, credits: null, models: { chat: '', coach: '' } });
});

test('a Coach job\'s provider call is reported with its time, prompt and answer; a plan may name its model', async () => {
  const jobs = await import('../coach/jobs.js');
  const seen = [];
  jobs.setJobHooks({ onUsage: (job, u) => seen.push({ job: job.id, ...u }) });
  const inner = async () => new Response(JSON.stringify({ model: 'gpt-5.5', usage: { prompt_tokens: 900, prompt_tokens_details: { cached_tokens: 100 }, completion_tokens: 300 }, choices: [{ message: { content: '{"name":"Week"}' } }] }), { status: 200 });
  const f = jobs.meteredFetch(inner, { id: 'j1', uid: 'u', kind: 'diet' }, 'gpt-5.5');
  await f('https://api.openai.com/v1/chat/completions', { method: 'POST', body: JSON.stringify({ model: 'gpt-6.1-sol', messages: [{ role: 'user', content: 'a week of meals' }] }) });
  assert.equal(seen.length, 1);
  assert.deepEqual([seen[0].model, seen[0].input, seen[0].cached, seen[0].output, seen[0].ok, seen[0].response], ['gpt-6.1-sol', 900, 100, 300, true, '{"name":"Week"}']);
  assert.ok(seen[0].ms >= 0 && seen[0].prompt.includes('a week of meals'));
  // A refusal is logged too, with why.
  const bad = jobs.meteredFetch(async () => new Response(JSON.stringify({ error: { message: 'model not found' } }), { status: 404 }), { id: 'j2', uid: 'u', kind: 'ask' }, 'gpt-5.5');
  await bad('https://x', { body: '{"model":"nope","messages":[]}' });
  assert.equal(seen[1].ok, false);
  assert.match(seen[1].error, /HTTP 404.*model not found/);
  await assert.rejects(jobs.meteredFetch(async () => { throw new Error('timeout'); }, { id: 'j3', uid: 'u', kind: 'ask' }, 'm')('https://x', { body: '{}' }), /timeout/);
  assert.deepEqual([seen[2].ok, seen[2].error], [false, 'timeout']);
  jobs.setModelResolver((uid, kind) => (uid === 'vip' ? 'gpt-6.1-sol' : null));
  assert.equal(jobs.jobModel({ uid: 'vip', kind: 'diet' }, { provider: 'openai', models: { openai: 'gpt-5.5' } }), 'gpt-6.1-sol');
  assert.equal(jobs.jobModel({ uid: 'other', kind: 'diet' }, { provider: 'openai', models: { openai: 'gpt-5.5' } }), 'gpt-5.5');
  assert.notEqual(jobs.jobModel({ uid: 'vip', kind: 'diet' }, { provider: 'anthropic', models: { anthropic: 'claude-x' } }), 'gpt-6.1-sol');
  jobs.setModelResolver(null); jobs.setJobHooks(null);
});

const url = process.env.TEST_DATABASE_URL;
test('the cockpit on Postgres: requests, models, settings, plans, prices and costs', { skip: !url }, async () => {
  // A schema of its own: the Postgres tests of other files run at the same time, on the same
  // database, and some of them make and drop the same tables.
  const pg = (await import('pg')).default;
  const reset = new pg.Client({ connectionString: url });
  await reset.connect();
  await reset.query('drop schema if exists cockpit_test cascade');
  await reset.query('create schema cockpit_test');
  await reset.end();
  const own = new URL(url);
  own.searchParams.set('options', '-c search_path=cockpit_test');
  const { openBillingDb } = await import('../billing/db.js');
  const { cockpitRoutes } = await import('../billing/cockpit.js');
  const { createStripe } = await import('../billing/stripe.js');
  const db = await openBillingDb(own.toString());
  const users = [{ id: 'owner', name: 'Owner', admin: true }, { id: 'ali', name: 'Ali' }, { id: 'vip', name: 'Vera' }];
  const billing = createBilling({ db, listUsers: () => users, isAdmin: u => !!u.admin, fallback: createPlans({ PLANS: '1' }), log: { error() {} } });
  await billing.load();
  assert.deepEqual(billing.settings(), { log: { bodies: true, days: 90 }, prices: {} });

  // In the order they happened: the log's ids grow with time.
  await db.query(`insert into agent_usage (uid, kind, model, channel, input_tokens, output_tokens, cost_usd, duration_ms, ok, error, prompt, response, created_at) values
    ('ali','chat','gpt-5-mini','app',100,10,0.0001,700,true,null,'old prompt','old answer', now() - interval '200 days'),
    ('ali','chat','gpt-5-mini','app',1200,200,0.0007,1800,true,null,'[{"role":"user","content":"what should I eat after training?"}]','Protein and carbs within two hours.', now() - interval '3 hours'),
    ('ali','chat_photo','gpt-5-mini','telegram',2500,300,0.0012,4200,true,null,'[{"role":"user","content":[{"type":"image_url","image":"[photo, about 80 KB]"}]}]','About 520 kcal.', now() - interval '2 hours'),
    ('vip','coach:diet','gpt-5.5','app',9000,6000,0.071,61000,true,null,'[{"role":"user","content":"a week of meals"}]','{"name":"Week"}', now() - interval '1 hour'),
    ('vip','coach:diet','gpt-9-nova','app',0,0,0,900,false,'HTTP 404 model not found','[]',null, now() - interval '30 minutes')`);

  const out = [], audits = [];
  const json = (res, status, body) => out.push({ status, body });
  const sent = [];
  const api = { get: async p => { if (p.startsWith('/products/')) throw new Error('none'); return {}; }, post: async (p, b) => { sent.push([p, b]); return p === '/prices' ? { id: 'price_' + sent.length } : { id: 'x' }; } };
  const stripe = createStripe({ db, billing, api, origin: 'https://afitapp.test', log: { error() {} } });
  const asked = [];
  const routes = cockpitRoutes({
    json, readBody: async req => req.body || {}, audit: (req, ev, f) => audits.push([ev, f.target?.id || null]),
    requireAdmin: (req, res) => { const u = users.find(x => x.id === req.uid); if (!u?.admin) { json(res, 403, { error: 'forbidden' }); return null; } return u; },
    db, billing, stripe, listUsers: () => users, openaiKey: () => 'sk-test', env: {},
    defaults: () => ({ chat: 'gpt-5-mini', coach: 'gpt-5.5', provider: 'openai' }),
    listFn: async () => [{ id: 'gpt-6.1-sol', created: 3 }, { id: 'gpt-5-mini', created: 2 }, { id: 'gpt-image-2', created: 1 }],
    chatFn: async ({ model }) => { asked.push(model); if (model === 'gpt-9-nova') throw new Error('openai 404 model not found'); return { message: { content: 'ready' }, tokens: { input: 9, output: 1 } }; },
  });
  const call = async (key, req = {}) => { out.length = 0; await routes[key]({ url: '/x', headers: {}, uid: 'owner', ...req }, {}); return out[0]; };

  /* ---- requests ---- */
  assert.equal((await call('GET /api/admin/ai/requests', { uid: 'ali' })).status, 403);
  const all = (await call('GET /api/admin/ai/requests')).body;
  assert.deepEqual(all.rows.map(r => r.kind), ['coach:diet', 'coach:diet', 'chat_photo', 'chat', 'chat']);
  assert.deepEqual([all.rows[0].ok, all.rows[0].error, all.rows[0].name, all.rows[0].priced], [false, 'HTTP 404 model not found', 'Vera', false]);
  assert.equal(all.rows[2].ms, 4200);
  assert.equal(all.rows[2].prompt, undefined);
  assert.deepEqual([all.totals.requests, all.totals.failed, all.totals.usd], [5, 1, 0.073]);
  assert.deepEqual(all.kinds, ['chat', 'chat_photo', 'coach:diet']);
  const q = async qs => (await call('GET /api/admin/ai/requests', { url: '/api/admin/ai/requests?' + qs })).body;
  assert.equal((await q('uid=ali')).rows.length, 3);
  assert.equal((await q('kind=coach:diet&ok=0')).rows.length, 1);
  assert.equal((await q('model=gpt-5.5')).totals.usd, 0.071);
  assert.deepEqual((await q('q=after training')).rows.map(r => r.kind), ['chat']);
  const page = await q('limit=2');
  assert.equal(page.rows.length, 2);
  assert.deepEqual((await q('limit=2&before=' + page.next)).rows.map(r => r.kind), ['chat_photo', 'chat']);
  const one = (await call('GET /api/admin/ai/request', { url: '/api/admin/ai/request?id=' + all.rows[3].id })).body;
  assert.equal(one.response, 'Protein and carbs within two hours.');
  assert.ok(one.prompt.includes('after training'));
  assert.deepEqual(audits.pop(), ['admin.ai.view', 'ali']);
  const stats = (await call('GET /api/admin/ai/stats', { url: '/api/admin/ai/stats?days=30' })).body;
  assert.deepEqual(stats.byKind.find(k => k.key === 'coach:diet'), { key: 'coach:diet', requests: 2, usd: 0.071, avgMs: 30950, p95Ms: 57995, failed: 1, tokensIn: 9000, tokensOut: 6000 });

  /* ---- models, their prices and a try ---- */
  let m = (await call('GET /api/admin/ai/models')).body;
  assert.deepEqual(m.models.map(x => [x.id, x.chat, !!x.price]), [['gpt-6.1-sol', true, true], ['gpt-5-mini', true, true], ['gpt-image-2', false, false]]);
  assert.deepEqual(m.defaults, { chat: 'gpt-5-mini', coach: 'gpt-5.5', provider: 'openai' });
  assert.equal((await call('POST /api/admin/ai/models/test', { body: { model: 'gpt-6.1-sol' } })).body.ok, true);
  const no = (await call('POST /api/admin/ai/models/test', { body: { model: 'gpt-9-nova' } })).body;
  assert.deepEqual([no.ok, /404/.test(no.error)], [false, true]);
  assert.equal((await call('POST /api/admin/ai/models/test', { body: { model: 'a b' } })).status, 400);
  const saved = (await call('POST /api/admin/ai/settings', { body: { log: { bodies: false, days: 30 }, prices: { 'gpt-6.1-sol': [3, 0.3, 12] } } })).body;
  assert.deepEqual(saved.log, { bodies: false, days: 30 });
  m = (await call('GET /api/admin/ai/models')).body;
  assert.deepEqual(m.models[0].price, [3, 0.3, 12]);
  assert.equal(m.models[0].own, true);
  // Prompts past the keep time are cleared; the cost line stays.
  assert.equal(await billing.trimLog(), 1);
  assert.deepEqual((await db.query("select prompt, response, cost_usd::float c from agent_usage where created_at < now() - interval '100 days'")).rows[0], { prompt: null, response: null, c: 0.0001 });

  /* ---- plans: what a group may do and which models it uses ---- */
  let plans = (await call('GET /api/admin/billing/plans')).body;
  assert.deepEqual(plans.plans.map(p => [p.id, p.accounts]), [['free', 2], ['pro', 0], ['team', 1]]);
  const vip = (await call('POST /api/admin/billing/plan', { body: { id: 'VIP', name: 'VIP', rank: 20, rights: { ai: true, gyms: null, channels: true, credits: 2000, models: { chat: 'gpt-6.1-sol', coach: 'gpt-6.1-terra' } } } })).body;
  assert.equal(vip.plan.id, 'vip');
  assert.equal((await call('POST /api/admin/billing/plan', { body: { id: 'x y' } })).status, 400);
  await billing.grant({ uid: 'vip', plan: 'vip', days: 30 });
  assert.equal(billing.modelFor('vip', 'chat'), 'gpt-6.1-sol');
  assert.equal(billing.modelFor('vip', 'diet'), 'gpt-6.1-terra');
  assert.equal(billing.modelFor('ali', 'chat'), null);
  assert.equal(billing.balanceOf('vip'), 2000);
  // The free plan can be opened up too: a little AI for everyone.
  await call('POST /api/admin/billing/plan', { body: { id: 'free', rights: { ai: true, credits: 20, models: { chat: 'gpt-5-nano' } } } });
  assert.deepEqual([billing.rightsOf('ali').ai, billing.modelFor('ali', 'chat'), billing.rightsOf('ali').gyms], [true, 'gpt-5-nano', 2]);
  assert.equal((await billing.spend('ali', 'chat')).balance, 19);

  /* ---- prices and credit costs ---- */
  const price = (await call('POST /api/admin/billing/price', { body: { id: 'vip-month', plan: 'vip', amount: 2999, currency: 'usd', interval: 'month', trialDays: 3 } })).body;
  assert.deepEqual(price.price, { id: 'vip-month', plan: 'vip', currency: 'USD', amount: 2999, interval: 'month', trialDays: 3, credits: 0, active: true });
  assert.deepEqual(sent.map(x => x[0]), ['/products', '/prices']);
  assert.equal(sent[1][1].lookup_key, 'afitapp_vip_month');
  // The same amount again only files the trial; a new amount is a new price and retires the old.
  await call('POST /api/admin/billing/price', { body: { id: 'vip-month', plan: 'vip', amount: 2999, currency: 'usd', interval: 'month', trialDays: 14 } });
  assert.equal(sent.length, 2);
  await call('POST /api/admin/billing/price', { body: { id: 'vip-month', plan: 'vip', amount: 3999, currency: 'usd', interval: 'month', trialDays: 14 } });
  assert.deepEqual(sent.slice(2).map(x => x[0]), ['/products', '/prices', '/prices/price_2']);
  assert.equal((await call('POST /api/admin/billing/price', { body: { id: 'vip-month', plan: 'nope', amount: 999, interval: 'month' } })).status, 400);
  assert.equal((await call('POST /api/admin/billing/price', { body: { id: 'pack-x', amount: 499 } })).status, 400);
  const costs = (await call('POST /api/admin/billing/costs', { body: { costs: { chat: 2, diet: 30, 'bad kind': 5, plan: -1 } } })).body.costs;
  assert.deepEqual([costs.chat, costs.diet, costs.plan, costs['bad kind']], [2, 30, 10, undefined]);
  plans = (await call('GET /api/admin/billing/plans')).body;
  assert.deepEqual(plans.prices.map(p => [p.id, p.amount, p.trialDays]), [['vip-month', 3999, 14]]);
  await db.end();
});
