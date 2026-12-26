/* The coach agent (agent/): the pure rules always; the whole turn against a real Postgres when
 * TEST_DATABASE_URL names one that may be written to (the tables are dropped first). */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';

const { costOf, priceOf, DEFAULT_PRICES } = await import('../agent/llm.js');
const { cosine, recall, window, toCompact, tokensOf } = await import('../agent/memory.js');
const { parseTelegram, parseWhatsApp, whatsappSigned, linkUrl, channelConfig, split, makeLinkCode } = await import('../agent/channels.js');
const { localToDate, runTool, permissionsOf, TOOLS } = await import('../agent/tools.js');
const { decodeImage } = await import('../agent/routes.js');
const { systemPrompt } = await import('../agent/agent.js');

test('costs: by model or its family, cached tokens cheaper, unknown models flagged', () => {
  // Its own row when it has one, else the longest name it starts with.
  assert.deepEqual(priceOf('gpt-5.5', DEFAULT_PRICES), DEFAULT_PRICES['gpt-5.5']);
  assert.deepEqual(priceOf('gpt-5.5-2026-04-23', DEFAULT_PRICES), DEFAULT_PRICES['gpt-5.5']);
  assert.deepEqual(priceOf('gpt-5.3-codex', DEFAULT_PRICES), DEFAULT_PRICES['gpt-5']);
  assert.deepEqual(priceOf('gpt-5-mini-2025', DEFAULT_PRICES), DEFAULT_PRICES['gpt-5-mini']);
  assert.deepEqual(costOf('gpt-5', { input: 1_000_000, cached: 0, output: 100_000 }), { usd: 2.25, priced: true });
  assert.equal(costOf('gpt-5', { input: 1_000_000, cached: 1_000_000 }).usd, 0.125);
  assert.deepEqual(costOf('mystery', { input: 10 }), { usd: 0, priced: false });
});

test('memory: recall by meaning, a window that fits, a compaction that keeps the newest', () => {
  assert.equal(Math.round(cosine([1, 0], [1, 0]) * 100), 100);
  assert.equal(cosine([1, 0], [0, 1]), 0);
  const mems = [{ message_id: 1, embedding: [1, 0] }, { message_id: 2, embedding: [0.9, 0.1] }, { message_id: 3, embedding: [0, 1] }];
  assert.deepEqual(recall(mems, [1, 0], { skipIds: new Set([1]) }).map(m => m.message_id), [2]);
  const msgs = Array.from({ length: 30 }, (_, i) => ({ id: i + 1, role: i % 2 ? 'assistant' : 'user', content: 'x'.repeat(400), tokens: 100 }));
  assert.equal(window(msgs, 1000).length, 10);
  assert.equal(window(msgs, 1000).at(-1).id, 30);
  assert.equal(window([{ id: 1, role: 'tool', tokens: 1 }, { id: 2, role: 'assistant', tokens: 1 }], 10)[0].id, 2);
  assert.deepEqual(toCompact(msgs, { at: 10000 }), []);
  const fold = toCompact(msgs, { at: 1000, keep: 12 });
  assert.equal(fold.length, 18);
  assert.equal(fold.at(-1).id, 18);
  assert.equal(tokensOf('abcd', 1), 801);
});

test('Telegram: a start with a code, a photo, a group chat ignored', () => {
  const u = parseTelegram({ message: { chat: { id: 42, type: 'private' }, from: { username: 'oz', first_name: 'Öz' }, text: '/start abcd-2345' } });
  assert.deepEqual([u.chatId, u.start, u.code, u.text], ['42', true, 'ABCD2345', '']);
  const p = parseTelegram({ message: { chat: { id: 42, type: 'private' }, caption: 'form?', photo: [{ file_id: 's' }, { file_id: 'big' }] } });
  assert.deepEqual([p.text, p.photo, p.start], ['form?', 'big', false]);
  assert.equal(parseTelegram({ message: { chat: { id: 1, type: 'group' }, text: 'hi' } }), null);
});

test('WhatsApp: signed bodies only, LINK codes, images', () => {
  const raw = Buffer.from('{"a":1}');
  const sig = 'sha256=' + crypto.createHmac('sha256', 's3').update(raw).digest('hex');
  assert.equal(whatsappSigned(raw, sig, 's3'), true);
  assert.equal(whatsappSigned(raw, sig, 'other'), false);
  assert.equal(whatsappSigned(raw, sig, ''), false);
  const body = { entry: [{ changes: [{ value: { contacts: [{ wa_id: '905551112233', profile: { name: 'Ö' } }], messages: [
    { from: '905551112233', id: 'm1', type: 'text', text: { body: 'link k7mr2pxd' } },
    { from: '905551112233', id: 'm2', type: 'image', image: { id: 'img1', caption: 'my lunch' } },
  ] } }] }] };
  const [a, b] = parseWhatsApp(body);
  assert.deepEqual([a.code, a.text, a.name], ['K7MR2PXD', '', 'Ö']);
  assert.deepEqual([b.image, b.text], ['img1', 'my lunch']);
  const cfg = channelConfig({ TELEGRAM_BOT_TOKEN: 't', TELEGRAM_BOT_USERNAME: '@afitapp_bot', WHATSAPP_TOKEN: 'w', WHATSAPP_PHONE_ID: '1', WHATSAPP_NUMBER: '+90 555 000 11 22' }, 'sec');
  assert.equal(linkUrl('telegram', 'ABCD2345', cfg), 'https://t.me/afitapp_bot?start=ABCD2345');
  assert.equal(linkUrl('whatsapp', 'ABCD2345', cfg), 'https://wa.me/905550001122?text=LINK%20ABCD2345');
  assert.equal(cfg.telegram.secret.length, 48);
  assert.equal(channelConfig({}).telegram, null);
  assert.match(makeLinkCode(), /^[A-Z2-9]{8}$/);
  assert.deepEqual(split('aaa bbb ccc', 7), ['aaa bbb', 'ccc']);
});

test('tools: health stays private until allowed; local times; images', async () => {
  assert.deepEqual(permissionsOf(null), { training: true, feedback: true, gyms: true, life: true, weight: false, health: false, nutrition: false, appleHealth: false });
  // A choice from before body weight and exercise ratings had switches of their own carries over.
  assert.deepEqual(permissionsOf({ training: false, gyms: true, health: true, nutrition: false }), { training: false, feedback: false, gyms: true, life: true, weight: true, health: true, nutrition: false, appleHealth: false });
  assert.deepEqual(permissionsOf({ health: true, weight: false, training: false, feedback: true, junk: 1, gyms: 'yes' }), { training: false, feedback: true, gyms: true, life: true, weight: false, health: true, nutrition: false, appleHealth: false });
  const S = { unit: 'kg', bodyweight: [{ d: '2026-11-10', w: 82 }], nutrition: { profile: { sex: 'male', birthYear: 1990, heightCm: 180 } }, equipProfiles: [{ id: 'g1', name: 'Home', equipment: ['dumbbell', 'band'], gearQty: { dumbbell: 2 }, bands: { band: { medium: 'blue', heavy: 'purple' } } }], activeEquipId: 'g1', dumbbells: { kg: { weights: [10, 20] } } };
  const closed = await runTool('get_body', {}, { S, perms: permissionsOf({}) });
  assert.match(closed.refused, /Settings, under AI Settings/);
  const open = await runTool('get_body', {}, { S, perms: permissionsOf({ health: true }) });
  assert.equal(open.weights[0].weight, 82);
  const ov = await runTool('get_overview', {}, { S, perms: permissionsOf({}) });
  assert.equal(ov.health, 'not shared');
  assert.equal(ov.weight, 'not shared');
  // Body weight and the health details are two switches.
  const justWeight = await runTool('get_overview', {}, { S, perms: permissionsOf({ weight: true }) });
  assert.equal(justWeight.health, 'not shared');
  assert.notEqual(justWeight.weight, 'not shared');
  const justHealth = await runTool('get_overview', {}, { S, perms: permissionsOf({ health: true, weight: false }) });
  assert.equal(justHealth.weight, 'not shared');
  assert.ok('sex' in justHealth);
  assert.ok((await runTool('get_body', {}, { S, perms: permissionsOf({ health: true, weight: false }) })).refused);
  assert.ok((await runTool('exercise_feedback', {}, { S, perms: permissionsOf({ feedback: false }) })).refused);
  assert.ok(!(await runTool('exercise_feedback', {}, { S, perms: permissionsOf({}) })).refused);
  const gyms = await runTool('get_gyms', {}, { S, perms: permissionsOf({}) });
  assert.deepEqual(gyms.gyms[0].dumbbells, [10, 20]);
  assert.deepEqual(gyms.gyms[0].bands, { band: { medium: 'blue', heavy: 'purple' } }, 'the coach can see which strengths the bands come in, and their colours');
  assert.equal(localToDate('2026-11-12T09:00', 'Europe/Istanbul').toISOString(), '2026-11-12T06:00:00.000Z');
  assert.equal(localToDate('tomorrow'), null);
  assert.equal(decodeImage('data:image/png;base64,iVBORw0KGgo=').mime, 'image/png');
  assert.equal(decodeImage('data:text/html;base64,PGI+'), null);
  assert.ok(TOOLS.every(t => t.type === 'function' && t.function.parameters.type === 'object'));
  assert.match(systemPrompt({ persona: 'easy', name: 'Öz', tz: 'Europe/Istanbul', today: 'Thursday', channel: 'telegram' }), /Alex[\s\S]*gmygym app[\s\S]*not a doctor/);
});

const url = process.env.TEST_DATABASE_URL;
test('the whole agent on Postgres: one conversation across channels, tools, reminders, compaction, costs', { skip: !url }, async () => {
  const pg = (await import('pg')).default;
  const reset = new pg.Client({ connectionString: url });
  await reset.connect();
  await reset.query('drop table if exists agent_messages, agent_attachments, agent_memories, agent_usage, agent_reminders, agent_link_codes, agent_conversations, agent_profiles cascade');
  await reset.end();
  const { openAgentDb } = await import('../agent/db.js');
  const { createAgent } = await import('../agent/agent.js');
  const { agentRoutes } = await import('../agent/routes.js');
  const db = await openAgentDb(url);
  const S = { unit: 'kg', lang: 'en', reminder: { tz: 'Europe/Istanbul' }, equipProfiles: [{ id: 'g1', name: 'Home', equipment: ['dumbbell'] }], coach: { persona: 'intense' } };
  const seen = [];
  let step = 0;
  // A fake model: asks for the gyms, then for a reminder, then answers; and answers summaries.
  const chatFn = async ({ messages, tools }) => {
    seen.push(messages);
    if (!tools) return { message: { content: 'Summary: likes dumbbells, wants mornings.' }, tokens: { input: 500, cached: 0, output: 50 } };
    step++;
    if (step === 1) return { message: { content: null, tool_calls: [{ id: 'c1', type: 'function', function: { name: 'get_gyms', arguments: '{}' } }] }, tokens: { input: 1000, cached: 200, output: 20 } };
    if (step === 2) return { message: { content: null, tool_calls: [{ id: 'c2', type: 'function', function: { name: 'set_reminder', arguments: JSON.stringify({ text: 'Leg day', at: '2099-01-01T08:00', repeat: 'daily' }) } }] }, tokens: { input: 1200, cached: 0, output: 30 } };
    return { message: { content: 'You train at Home with dumbbells. Reminder set for 08:00.' }, tokens: { input: 1300, cached: 0, output: 40 } };
  };
  const embedFn = async ({ input }) => ({ vectors: input.map(t => [t.length % 7, 1, t.includes('dumbbell') ? 1 : 0]), tokens: { input: 5 } });
  const agent = createAgent({ db, readState: () => S, apiKey: () => 'k', model: 'gpt-5-mini', chatFn, embedFn, userName: () => 'Öz' });

  const r = await agent.handleMessage({ uid: 'u1', channel: 'telegram', text: 'What do I have at home? Remind me of leg day.', images: [{ mime: 'image/png', bytes: Buffer.from([1, 2, 3]) }] });
  assert.match(r.reply, /Reminder set/);
  assert.match(seen[0][0].content, /You are Alex/);
  assert.equal(seen[0].at(-1).content[1].type, 'image_url');
  const tool = seen[1].find(m => m.role === 'tool');
  assert.match(tool.content, /"name":"Home"/);
  const rem = (await db.query('select * from agent_reminders where uid = $1', ['u1'])).rows;
  assert.equal(rem.length, 1);
  assert.equal(new Date(rem[0].due_at).toISOString(), '2099-01-01T05:00:00.000Z');
  // Another channel, the same conversation.
  step = 2;
  await agent.handleMessage({ uid: 'u1', channel: 'whatsapp', text: 'And on WhatsApp?' });
  const thread = await agent.messages('u1');
  assert.deepEqual(thread.map(m => [m.role, m.channel]), [['user', 'telegram'], ['assistant', 'telegram'], ['user', 'whatsapp'], ['assistant', 'whatsapp']]);
  assert.equal(thread[0].images.length, 1);
  const conv = (await db.query('select count(*)::int n from agent_conversations')).rows[0].n;
  assert.equal(conv, 1);
  await new Promise(r2 => setTimeout(r2, 50));
  const usage = (await db.query("select kind, sum(cost_usd)::float usd, sum(input_tokens)::int input from agent_usage where uid = 'u1' group by kind order by kind")).rows;
  assert.deepEqual(usage.map(u => u.kind), ['chat', 'chat_photo', 'embedding']);
  // The request log: each call with how long it took, what was asked and what came back, and a
  // photo as a word, never its pixels.
  const logged = (await db.query("select kind, duration_ms, ok, prompt, response from agent_usage where uid = 'u1' and kind like 'chat%' order by id")).rows;
  assert.ok(logged.length >= 2 && logged.every(l => l.ok === true && l.duration_ms >= 0 && l.prompt && l.prompt.startsWith('[')));
  assert.ok(logged.some(l => /\[photo, about/.test(l.prompt)) && !logged.some(l => /base64,/.test(l.prompt)));
  assert.ok(logged.some(l => l.response && l.response.length > 0));
  assert.ok(usage[0].usd > 0);
  const mem = (await db.query("select count(*)::int n from agent_memories where uid = 'u1'")).rows[0].n;
  assert.ok(mem >= 3);

  // Compaction: a long conversation is folded into the summary, the newest kept.
  const c = await agent.conversation('u1');
  for (let i = 0; i < 40; i++) await db.query("insert into agent_messages (conversation_id, uid, role, content, tokens) values ($1, 'u1', $2, $3, 600)", [c.id, i % 2 ? 'assistant' : 'user', 'long message ' + i]);
  assert.equal(await agent.compact('u1', await agent.conversation('u1')), true);
  const after = await agent.conversation('u1');
  assert.match(after.summary, /likes dumbbells/);
  const live = (await db.query('select count(*)::int n from agent_messages where conversation_id = $1 and not compacted', [c.id])).rows[0].n;
  assert.ok(live >= 12 && live < 40);

  // Linking Telegram through the webhook, and a reminder going off there.
  const sent = [];
  const fetchImpl = async (u2, init) => { sent.push([String(u2), JSON.parse(init?.body || '{}')]); return { ok: true, json: async () => ({ ok: true, result: {} }) }; };
  const out = {};
  const json = (res, status, body) => { res.status = status; res.body = body; };
  const user = { id: 'u1', name: 'Öz' };
  const routes = agentRoutes({ json, readBody: async req => req.body, readSession: () => user, isPaid: () => true, isAdmin: () => true, agent, db,
    channels: channelConfig({ TELEGRAM_BOT_TOKEN: 'tok', TELEGRAM_BOT_USERNAME: 'afit_bot' }, 'sec'), userById: () => user, fetchImpl, log: { error() {} } });
  await routes.routes['POST /api/agent/link']({ body: { kind: 'telegram' } }, out);
  assert.match(out.body.url, /^https:\/\/t\.me\/afit_bot\?start=[A-Z2-9]{8}$/);
  const secret = channelConfig({ TELEGRAM_BOT_TOKEN: 'tok' }, 'sec').telegram.secret;
  const bad = {};
  await routes.routes['POST /api/agent/telegram']({ headers: {}, body: {} }, bad);
  assert.equal(bad.status, 403);
  step = 2;
  await routes.routes['POST /api/agent/telegram']({ headers: { 'x-telegram-bot-api-secret-token': secret }, body: { message: { chat: { id: 777, type: 'private' }, from: { username: 'oz' }, text: '/start ' + out.body.code } } }, {});
  await new Promise(r2 => setTimeout(r2, 100));
  const prof = await agent.profile('u1');
  assert.equal(prof.telegram_chat_id, '777');
  assert.equal(prof.preferred_channel, 'telegram');
  await db.query("update agent_reminders set due_at = now() - interval '1 minute' where uid = 'u1'");
  assert.equal(await routes.remindersTick(), 1);
  assert.ok(sent.some(([u2, b]) => u2.endsWith('/sendMessage') && b.chat_id === '777' && /Leg day/.test(b.text)));
  const next = (await db.query("select due_at from agent_reminders where uid = 'u1' and sent_at is null")).rows;
  assert.equal(next.length, 1);
  await db.end();
});

test('log_food: needs the nutrition permission, writes the food log and the day’s target, answers the day so far', async () => {
  let S = { unit: 'kg', reminder: { tz: 'UTC' }, bodyweight: [{ d: '2026-11-10', w: 80 }], nutrition: { profile: { sex: 'male', birthYear: 1990, heightCm: 180, goal: 'lose' } } };
  const patchState = (uid, fn) => { const next = JSON.parse(JSON.stringify(S)); fn(next); S = next; return next; };
  const ctx = perms => ({ uid: 'u', S, perms: permissionsOf(perms), patchState, hadPhoto: true, now: Date.now() });
  const no = await runTool('log_food', { items: [{ name: 'Simit', kcal: 280 }] }, ctx({}));
  assert.match(no.refused, /nutrition/);
  const r = await runTool('log_food', { date: '2026-11-12', items: [{ name: 'Simit', kcal: 280, protein: 9 }, { name: 'Çay', kcal: 0 }, { name: '', kcal: 50 }] }, ctx({ nutrition: true }));
  assert.equal(r.ok, true);
  assert.deepEqual(r.logged.map(i => i.name), ['Simit', 'Çay']);
  assert.equal(r.eatenToday.kcal, 280);
  assert.ok(r.target > 1500);
  const entries = Object.values(S.foodLog);
  assert.equal(entries.length, 2);
  assert.ok(entries.every(e => e.d === '2026-11-12' && e.src === 'photo' && e._ts > 0));
  assert.equal(S.habitLog['2026-11-12'].kcalTarget, r.target);
});

test('log_food: a portion the coach names can be changed later (3 spoons, not 2)', async () => {
  let S = { reminder: { tz: 'UTC' } };
  const patchState = (uid, fn) => { const next = JSON.parse(JSON.stringify(S)); fn(next); S = next; return next; };
  await runTool('log_food', { date: '2026-11-12', items: [{ name: 'Pilav', kcal: 66, protein: 1, qty: 2, unit: 'tbsp' }, { name: 'Soup', kcal: 175, qty: 1, unit: 'spoonful' }] }, { uid: 'u', S, perms: permissionsOf({ nutrition: true }), patchState });
  const [pilav, soup] = Object.values(S.foodLog).sort((a, b) => a.at - b.at);
  assert.deepEqual({ qty: pilav.qty, unit: pilav.unit, kcal: pilav.kcal, per: pilav.per.kcal }, { qty: 2, unit: 'tbsp', kcal: 66, per: 33 });
  assert.equal(soup.unit, 'portion');
});

test('log_food: an amount written into the name becomes the portion, and leaves the name', async () => {
  let S = { reminder: { tz: 'UTC' } };
  const patchState = (uid, fn) => { const next = JSON.parse(JSON.stringify(S)); fn(next); S = next; return next; };
  await runTool('log_food', { date: '2026-11-12', items: [{ name: 'Zeytinyağlı fasulye (2 kaşık)', kcal: 80, qty: 1, unit: 'portion' }, { name: 'Köfte (3 adet)', kcal: 450, qty: 3, unit: 'piece' }, { name: 'Domates ve salatalık (küçük porsiyon)', kcal: 15, qty: 1, unit: 'portion' }] }, { uid: 'u', S, perms: permissionsOf({ nutrition: true }), patchState });
  const got = Object.values(S.foodLog).sort((a, b) => a.at - b.at).map(e => [e.name, e.qty, e.unit, e.kcal, e.per.kcal]);
  assert.deepEqual(got, [['Zeytinyağlı fasulye', 2, 'tbsp', 80, 40], ['Köfte', 3, 'piece', 450, 150], ['Domates ve salatalık (küçük porsiyon)', 1, 'portion', 15, 15]]);
});

test('log_drink: adds servings to the day and answers the caffeine and the fluid it counts as water', async () => {
  let S = { reminder: { tz: 'UTC' }, habitLog: { '2026-11-12': { water: 500, meals: [], drinks: { tea: 1 }, _ts: 1 } } };
  const patchState = (uid, fn) => { const next = JSON.parse(JSON.stringify(S)); fn(next); S = next; return next; };
  const r = await runTool('log_drink', { date: '2026-11-12', drinks: [{ kind: 'espresso', count: 2 }, { kind: 'whisky', count: 1 }] }, { uid: 'u', S, perms: permissionsOf({ nutrition: true }), patchState });
  assert.deepEqual(r.drinks, { tea: 1, espresso: 2 });
  assert.equal(r.caffeineMg, 166);
  assert.equal(r.countedAsWaterMl, 260);
  assert.equal(S.habitLog['2026-11-12'].water, 500);
});

test('log_drink: plain water goes on the day\'s water, in ml or as glasses', async () => {
  let S = { reminder: { tz: 'UTC' }, habitLog: { '2026-11-12': { water: 500, meals: ['lunch'], drinks: { tea: 1 }, _ts: 1 } } };
  const patchState = (uid, fn) => { const next = JSON.parse(JSON.stringify(S)); fn(next); S = next; return next; };
  const drink = args => runTool('log_drink', { date: '2026-11-12', ...args }, { uid: 'u', S, perms: permissionsOf({ nutrition: true }), patchState });
  const a = await drink({ waterMl: 330 });
  assert.deepEqual([a.addedWaterMl, a.waterMl, a.waterTodayMl], [330, 830, 1030]);
  assert.equal((await drink({ drinks: [{ kind: 'water', count: 1 }] })).waterMl, 1080);
  // Both ways at once is one drink, not two.
  assert.equal((await drink({ waterMl: 250, drinks: [{ kind: 'water', count: 1 }] })).waterMl, 1330);
  assert.deepEqual([S.habitLog['2026-11-12'].meals, S.habitLog['2026-11-12'].drinks], [['lunch'], { tea: 1 }]);
  assert.ok((await drink({ drinks: [{ kind: 'whisky', count: 1 }] })).error);
  assert.ok((await drink({})).error);
  assert.equal(S.habitLog['2026-11-12'].water, 1330);
});

test('an empty answer: asked again with the tools, so what it was about to do still happens', { skip: !url }, async () => {
  const { openAgentDb } = await import('../agent/db.js');
  const { createAgent } = await import('../agent/agent.js');
  const db = await openAgentDb(url);
  const tokens = { input: 1, cached: 0, output: 1 };
  let S = { lang: 'tr', reminder: { tz: 'UTC' } };
  const patchState = (uid, fn) => { const next = JSON.parse(JSON.stringify(S)); fn(next); S = next; return next; };
  const run = async (uid, answers) => {
    const offered = [];
    const agent = createAgent({ db, readState: () => S, patchState, apiKey: () => 'k', embedFn: async ({ input }) => ({ vectors: input.map(() => [1]), tokens: { input: 1 } }),
      // The suggestions asked for after the answer are not part of the turn.
      chatFn: async ({ messages, tools }) => {
        if (String(messages[0].content).startsWith('You suggest what')) return { message: { content: '[]' }, tokens };
        offered.push(!!tools);
        return { message: answers[offered.length - 1], tokens };
      } });
    await agent.profile(uid);
    await db.query("update agent_profiles set permissions = '{\"nutrition\":true}' where uid = $1", [uid]);
    const r = await agent.handleMessage({ uid, channel: 'app', text: 'Bir bardak su içtim onu kaydeder misin' });
    await new Promise(r2 => setTimeout(r2, 50));
    return { reply: r.reply, offered };
  };
  const call = { content: null, tool_calls: [{ id: 'w1', type: 'function', function: { name: 'log_drink', arguments: '{"drinks":[{"count":1,"kind":"water"}],"say":"1 bardak suyu kaydediyorum."}' } }] };
  const saved = await run('blank-1', [{ content: null }, call, { content: 'Kaydettim.' }]);
  assert.deepEqual(saved, { reply: 'Kaydettim.', offered: [true, true, true] });
  assert.equal(Object.values(S.habitLog)[0].water, 250);
  // Never any words: two more tries, the last without tools, then one line in their language.
  const lost = await run('blank-2', [{ content: null }, { content: '' }, { content: null }]);
  assert.deepEqual(lost, { reply: 'Üzgünüm, cevap veremedim. Tekrar yazar mısın?', offered: [true, true, false] });
  await db.end();
});

test('without the person\'s go-ahead the agent neither reads nor answers, in the app or on Telegram', async () => {
  const { agentRoutes } = await import('../agent/routes.js');
  const { channelConfig } = await import('../agent/channels.js');
  const asked = [], sent = [];
  const agent = { handleMessage: async m => { asked.push(m); return { reply: 'x' }; }, profile: async () => ({}), messages: async () => [] };
  const db = { query: async () => ({ rows: [{ uid: 'u1' }], rowCount: 1 }) };
  const fetchImpl = async (u, init) => { sent.push(JSON.parse(init?.body || '{}')); return { ok: true, json: async () => ({ ok: true, result: {} }) }; };
  const json = (res, status, body) => { res.status = status; res.body = body; };
  const user = { id: 'u1', name: 'Öz' };
  let allowed = false;
  const credits = { canSpend: () => { throw new Error('nothing to charge'); }, spend: async () => { throw new Error('nothing to charge'); } };
  const { routes } = agentRoutes({ json, readBody: async req => req.body, readSession: () => user, isPaid: () => true, isAdmin: () => false, aiAllowed: () => allowed, credits, agent, db,
    channels: channelConfig({ TELEGRAM_BOT_TOKEN: 'tok', TELEGRAM_BOT_USERNAME: 'afit_bot' }, 'sec'), userById: () => user, fetchImpl, log: { error() {} } });
  for (const key of ['GET /api/agent/messages', 'POST /api/agent/messages', 'POST /api/agent/link']) {
    const res = {};
    await routes[key]({ url: '/x', body: { text: 'hi', kind: 'telegram' } }, res);
    assert.equal(res.status, 403, key);
    assert.equal(res.body.code, 'consent', key);
  }
  const secret = channelConfig({ TELEGRAM_BOT_TOKEN: 'tok' }, 'sec').telegram.secret;
  await routes['POST /api/agent/telegram']({ headers: { 'x-telegram-bot-api-secret-token': secret }, body: { message: { chat: { id: 777, type: 'private' }, from: { id: 777 }, text: 'how much protein?' } } }, {});
  await new Promise(r => setTimeout(r, 30));
  assert.equal(asked.length, 0);
  assert.ok(sent.some(b => /AI is switched off/.test(b.text || '')));
});

test('apple health: only believable daily totals are kept, and the numbers are worked out by formula', async () => {
  const { cleanHealthDays, summarizeHealth, bodyNumbers } = await import('../agent/health.js');
  const { restingEnergy } = await import('../coach/core/nutrition.js');
  assert.deepEqual(cleanHealthDays([{ day: '2026-11-20', steps: 8000, restingHr: 999, junk: 5, weightKg: 80.123 }, { day: 'nope', steps: 1 }, { day: '2026-11-21' }]),
    [{ day: '2026-11-20', metrics: { steps: 8000, weightKg: 80.12 } }]);
  const s = summarizeHealth([{ day: '2026-11-01', steps: 4000 }, { day: '2026-11-02' }, { day: '2026-11-03', steps: 8000 }], ['steps', 'hrv']);
  assert.deepEqual(s, { steps: { days: 2, avg: 6000, min: 4000, max: 8000, first: 4000, last: 8000, change: 4000 } });
  const series = [0, 7, 14, 21, 28].map((d, i) => ({ day: new Date(Date.UTC(2026, 9, 1 + d)).toISOString().slice(0, 10), kg: 82 - i * 0.5 }));
  const n = bodyNumbers({ kg: 80, cm: 180, age: 36, sex: 'male', activityFactor: 1.4, restingEnergy, series });
  assert.equal(n.bmi, 24.69);
  assert.equal(n.bmiCategory, 'healthy range');
  assert.equal(n.restingKcal, 1750);
  assert.equal(n.maintenanceKcal, 2450);
  assert.equal(n.weightTrend.last28Days.kgPerWeek, -0.5);
});
test('apple health: the tool stays shut without its own switch', async () => {
  const out = await runTool('get_health_records', {}, { S: {}, perms: permissionsOf({ health: true, weight: true }) });
  assert.match(out.refused, /AI Settings/);
});

test('privacy: the provider gets markers, the person gets their name back', async () => {
  const { createMasker } = await import('../agent/anon.js');
  const m = createMasker({ names: ['Özkan', 'Özkan Yazgan'], email: 'oz@example.com', phone: '+905551112233', handle: 'ozk_fit' });
  const out = m.mask('I am Ozkan YAZGAN, özkan\'ın maili oz@example.com, other a.b@c.io, tel +90 555 111 22 33, @ozk_fit');
  for (const leak of [/zkan/i, /yazgan/i, /example/, /a\.b@c/, /555/, /ozk_fit/]) assert.doesNotMatch(out, leak);
  assert.match(out, /\{\{user\}\} \{\{user_2\}\}/);
  assert.equal(m.unmask('Hi {{user}}, well done {{ user }}!'), 'Hi Özkan, well done Özkan!');
  assert.equal(m.unmask(m.mask('write to a.b@c.io')), 'write to a.b@c.io');
  // A name that is also a word: the sentence survives, the name in a sentence does not.
  const can = createMasker({ names: ['Can'] });
  assert.equal(can.mask('Can I train? I can. Thanks Can!'), 'Can I train? I can. Thanks {{user}}!');
  // No name known: the marker never reaches the person.
  assert.equal(createMasker().unmask('Hi {{user}}, ready?'), 'Hi, ready?');
  const pic = { role: 'user', content: [{ type: 'text', text: 'Özkan here' }, { type: 'image_url', image_url: { url: 'data:image/png;base64,Özkan' } }] };
  const [sent] = createMasker({ names: ['Özkan'] }).maskMessages([pic]);
  assert.equal(sent.content[0].text, '{{user}} here');
  assert.equal(sent.content[1].image_url.url, 'data:image/png;base64,Özkan');
});

test('plan versions: edits follow fixed limits, all or none', async () => {
  const { applyOps, applyPlan, planOf, planHash } = await import('../agent/plan-versions.js');
  const plan = { routines: [{ id: 'r1', name: 'Push', ex: [{ id: '0009', sets: 3, reps: 10, mode: 'reps', weight: 40 }, { id: '0025', sets: 3, reps: 10, mode: 'reps' }] }], week: { 1: 'r1' }, rotation: null };
  const ok = applyOps(plan, [{ op: 'set', routine: 'push', exercise: '0009', weight: 50, sets: 5 }]);
  assert.equal(ok.plan.routines[0].ex[0].weight, 50);
  assert.equal(plan.routines[0].ex[0].weight, 40);
  assert.match(applyOps(plan, [{ op: 'set', routine: 'r1', exercise: '0009', weight: 51 }]).errors[0], /25%/);
  assert.ok(applyOps(plan, [{ op: 'set', routine: 'r1', exercise: '0009', sets: 11 }]).errors);
  const mixed = applyOps(plan, [{ op: 'set', routine: 'r1', exercise: '0009', sets: 4 }, { op: 'remove', routine: 'r1', exercise: 'nope' }]);
  assert.ok(mixed.errors && !mixed.plan);
  const s = { routines: [{ ...plan.routines[0], _ts: 5 }], week: { 1: 'r1' } };
  const hashBefore = planHash(planOf(s));
  const before = planOf(s);
  applyPlan(s, ok.plan, 1000);
  assert.equal(s.routines[0]._ts, 1000);
  assert.equal(s.routines[0]._f.ex, 1000);
  applyPlan(s, before, 2000);
  assert.equal(planHash(planOf(s)), hashBefore);
  assert.equal(s.routines[0]._ts, 2000);
});

test('a failed model call fails that turn only, and does not take the server down', async t => {
  const url = process.env.TEST_DATABASE_URL || process.env.AGENT_TEST_DATABASE_URL;
  if (!url) return t.skip('needs a test database');
  const { openAgentDb } = await import('../agent/db.js');
  const { createAgent } = await import('../agent/agent.js');
  const db = await openAgentDb(url);
  let stray = null;
  const seen = e => { stray = e; };
  process.on('unhandledRejection', seen);
  const agent = createAgent({ db, readState: () => ({}), apiKey: () => 'k', chatFn: async () => { throw Object.assign(new Error('openai 400'), { status: 400 }); }, embedFn: async () => ({ vectors: [[1]], tokens: { input: 1 } }) });
  await assert.rejects(agent.handleMessage({ uid: 'fail-turn', channel: 'app', text: 'hello' }), /openai 400/);
  await new Promise(r => setTimeout(r, 20));
  process.off('unhandledRejection', seen);
  assert.equal(stray, null);
  await db.end();
});

test('diet changes: allergies are absolute, limits hold, and a revert undoes only that change', async () => {
  const { applyDietOps, revertNutrition } = await import('../agent/diet-ops.js');
  const R = (id, name, kcal, item) => ({ id, name, kcal, protein: 30, carbs: 50, fat: 10, minutes: 10, ingredients: [{ item, qty: '100 g' }], steps: [], tags: [] });
  const recipes = [R('a', 'Oats', 600, 'oats'), R('b', 'Chicken rice', 700, 'chicken'), R('c', 'Bulgur', 700, 'bulgur')];
  const day = d => ({ day: d, kcal: 2000, meals: [{ slot: 'breakfast', recipe: 'a', servings: 1 }, { slot: 'lunch', recipe: 'b', servings: 1 }, { slot: 'dinner', recipe: 'c', servings: 1 }] });
  const base = { diet: { opengym_diet: 1, name: 'Week', summary: '', days: [1, 2, 3, 4, 5, 6, 7].map(day), recipes, habits: [], waterTimes: [], shopping: [{ item: 'oats', qty: '1 kg' }, { item: 'chicken', qty: '1 kg' }, { item: 'bulgur', qty: '1 kg' }], notes: [] },
    water: null, prefs: { allergies: ['peanut'], dislikes: '', likes: '', diet: 'omnivore', mealsPerDay: 3, cookMin: 30, budget: 'medium', exerciseLikes: '', exerciseDislikes: '' } };
  const dish = (name, item, kcal = 650) => ({ name, kcal, protein: 40, carbs: 50, fat: 15, ingredients: [{ item, qty: '100 g' }] });
  assert.match(applyDietOps(base, [{ op: 'swap_meal', day: 1, slot: 'lunch', newRecipe: dish('Satay', 'peanut butter') }]).errors[0], /allergic/);
  assert.match(applyDietOps(base, [{ op: 'swap_meal', day: 1, slot: 'lunch', newRecipe: dish('Soup', 'lentil', 20) }, { op: 'swap_meal', day: 1, slot: 'dinner', newRecipe: dish('Broth', 'stock', 20) }]).errors[0], /floor/);
  assert.match(applyDietOps(base, [{ op: 'set_water', ml: 9000 }]).errors[0], /water/);
  assert.equal(applyDietOps(base, [{ op: 'set_preferences', removeAllergies: ['peanut'] }]).mustAsk, true);
  const swap = applyDietOps(base, [{ op: 'swap_meal', day: 1, slot: 'lunch', newRecipe: dish('Fish', 'salmon') }, { op: 'set_water', ml: 3000 }]);
  assert.equal(swap.state.diet.days[0].kcal, 1950);
  assert.equal(swap.state.water.ml, 3000);
  assert.ok(swap.state.diet.shopping.some(i => i.item === 'salmon'));
  assert.equal(base.diet.days[0].meals[1].recipe, 'b');
  const later = applyDietOps(swap.state, [{ op: 'set_preferences', dislikes: 'liver', addAllergies: ['salmon'] }]);
  assert.match(later.warnings[0], /Fish/);
  const back = revertNutrition(later.state, base, swap.state);
  assert.equal(back.state.diet.days[0].meals[1].recipe, 'b');
  assert.equal(back.state.water, null);
  assert.equal(back.state.prefs.dislikes, 'liver');
  assert.ok(!back.state.diet.recipes.some(r => r.name === 'Fish'));
});

test('an allergy is caught across languages, without crying wolf', async () => {
  const { allergenIn } = await import('../coach/core/validate-diet.js');
  const dish = (name, ...items) => ({ name, ingredients: items.map(item => ({ item })) });
  assert.ok(allergenIn(dish('Fıstık ezmeli tavuk', 'tavuk'), ['peanut']));
  assert.ok(allergenIn(dish('Chicken satay', 'peanut butter'), ['fıstık']));
  assert.ok(allergenIn(dish('Lorlu yulaf', 'yulaf', 'lor peyniri'), ['milk']));
  assert.ok(allergenIn(dish('Menemen', 'yumurta'), ['egg']));
  assert.ok(allergenIn(dish('Tavuklu bulgur', 'bulgur'), ['gluten']));
  assert.ok(allergenIn(dish('Somon', 'somon'), ['balık']));
  assert.equal(allergenIn(dish('Grilled eggplant', 'eggplant'), ['egg']), null);
  assert.equal(allergenIn(dish('Curry', 'coconut milk', 'rice'), ['milk']), null);
  assert.equal(allergenIn(dish('Tavuklu pilav', 'tavuk', 'pirinç'), ['peanut', 'milk']), null);
});

test('a meal: skipped, replaced, corrected and reverted, as the app counts it', async () => {
  const { applyDayLog, undoDayLog } = await import('../agent/diet-ops.js');
  const date = '2026-11-23';                 // a Monday
  const S = { nutrition: { plan: { days: [{ day: 1, meals: [{ slot: 'breakfast', recipe: 'r1', servings: 1 }] }], recipes: [{ id: 'r1', name: 'Oats', kcal: 600 }] } },
    habitLog: { [date]: { water: 500, meals: ['breakfast'], skipped: [], kcalTarget: 2000 } } };
  const egg = { d: date, name: 'Eggs', kcal: 200, protein: 12, carbs: 1, fat: 14, src: 'coach', slot: 'breakfast' };
  const a = applyDayLog(S, { date, slot: 'breakfast', action: 'ate_instead', items: [egg], now: 10 });
  assert.deepEqual(S.habitLog[date].meals, []);
  assert.deepEqual(S.habitLog[date].skipped, ['breakfast']);
  assert.equal(S.habitLog[date].water, 500);
  assert.equal(S.foodLog[a.undo.added[0]].name, 'Eggs');
  // A correction replaces the first answer: it never counts twice.
  const b = applyDayLog(S, { date, slot: 'breakfast', action: 'ate_instead', items: [{ ...egg, name: 'Toast', kcal: 150 }], now: 20 });
  assert.equal(S.foodLog[a.undo.added[0]].gone, true);
  assert.equal(Object.values(S.foodLog).filter(e => !e.gone).length, 1);
  undoDayLog(S, b.undo, 30);
  assert.equal(S.foodLog[a.undo.added[0]].name, 'Eggs');
  assert.equal(S.foodLog[b.undo.added[0]].gone, true);
  undoDayLog(S, a.undo, 40);
  assert.deepEqual(S.habitLog[date].meals, ['breakfast']);
  assert.deepEqual(S.habitLog[date].skipped, []);
  assert.equal(Object.values(S.foodLog).filter(e => !e.gone).length, 0);
  // A snack with nothing planned skips nothing.
  applyDayLog(S, { date, slot: 'snack1', action: 'ate_instead', items: [{ ...egg, name: 'Apple', kcal: 80, slot: 'snack1' }], now: 50 });
  assert.deepEqual(S.habitLog[date].skipped, []);
  assert.match(applyDayLog(S, { date, slot: 'dinner', action: 'skipped' }).error, /nothing is planned/);
});

test('suggested questions: only short, distinct plain lines get through', async () => {
  const { parseSuggestions } = await import('../agent/agent.js');
  assert.deepEqual(parseSuggestions('["Akşam ne yiyeyim?", "Su hedefim kaç?", "Haftamı özetle", "Dördüncü"]'), ['Akşam ne yiyeyim?', 'Su hedefim kaç?', 'Haftamı özetle']);
  assert.deepEqual(parseSuggestions('Here you go:\n```json\n["One thing?", "one thing?", "Other  thing"]\n```'), ['One thing?', 'Other thing']);
  assert.deepEqual(parseSuggestions('no list here'), []);
  assert.deepEqual(parseSuggestions('[1, null, "' + 'x'.repeat(80) + '"]'), []);
  assert.deepEqual(parseSuggestions('["broken'), []);
});

test('the overview gives the chat their questionnaire answers, within what they share', async () => {
  const { answersOf } = await import('../agent/tools.js');
  const S = { coach: { profile: { goal: 'shape', experience: 'new', daysPerWeek: 3, sessionMin: 45, equipment: ['dumbbell'], limitations: 'left shoulder', likes: 'rows' } } };
  const all = answersOf(S, { training: true, health: true });
  assert.equal(all.answers.experience, 'new');
  assert.equal(all.answers.daysPerWeek, 3);
  assert.equal(all.limitations, 'left shoulder');
  const some = answersOf(S, { training: true, health: false });
  assert.equal(some.limitations, 'not shared');
  assert.ok(!JSON.stringify(some).includes('shoulder'));
  assert.ok(!JSON.stringify(answersOf(S, { training: false, health: false })).includes('rows'));
  assert.equal(answersOf({}, { training: true }).answers, 'not filled in yet');
});
