/* WhatsApp through Twilio in the coach's routes (agent/routes.js), on Postgres: linking a number,
 * a turn, a reminder and a coach message outside the 24-hour window, held messages, STOP, unlink.
 * TEST_DATABASE_URL names one that may be written to (in a schema of its own, dropped first). */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Readable } from 'node:stream';
import { twilioConfig, twilioSignature } from '../agent/twilio.js';

const url = process.env.TEST_DATABASE_URL;
const NUMBER = '905551234567';
const TOKEN = 'route-test-token';

test('WhatsApp through Twilio on Postgres: link, a turn, the window, held messages, STOP, unlink', { skip: !url }, async () => {
  const pg = (await import('pg')).default;
  // A schema of its own: agent.test.js drops and makes the same tables, and the files run side by side.
  const reset = new pg.Client({ connectionString: url });
  await reset.connect();
  await reset.query('drop schema if exists wa_route_test cascade');
  await reset.query('create schema wa_route_test');
  await reset.end();
  const own = url + (url.includes('?') ? '&' : '?') + 'options=' + encodeURIComponent('-c search_path=wa_route_test');
  const { openAgentDb } = await import('../agent/db.js');
  const { agentRoutes } = await import('../agent/routes.js');
  const db = await openAgentDb(own);
  assert.equal((await db.query('select current_schema() s')).rows[0].s, 'wa_route_test');

  // A coach that answers with what it was told, and a Twilio that writes down what it was asked to send.
  const turns = [], notes = [], pushes = [], sent = [];
  const agent = {
    async profile(uid) { await db.query('insert into agent_profiles (uid) values ($1) on conflict do nothing', [uid]); return (await db.query('select * from agent_profiles where uid = $1', [uid])).rows[0]; },
    async handleMessage({ uid, channel, text }) { turns.push([uid, channel, text]); return { reply: 'coach: ' + text }; },
    async note(uid, channel, text) { notes.push([channel, text]); },
  };
  const fetchImpl = async (u, init) => {
    const form = Object.fromEntries(new URLSearchParams(init.body));
    sent.push(form);
    return { ok: true, status: 201, headers: new Map(), json: async () => ({ sid: 'SM' + sent.length, status: 'queued' }) };
  };
  const twilio = { ...twilioConfig({ TWILIO_ACCOUNT_SID: 'AC1', TWILIO_AUTH_TOKEN: TOKEN, TWILIO_WHATSAPP_FROM: 'whatsapp:+15555550100',
    TWILIO_TEMPLATE_COACH_WAITING_EN: 'HXwait', TWILIO_TEMPLATE_COACH_WAITING_TR: 'HXbekle', TWILIO_TEMPLATE_REMINDER_TR: 'HXhatirla', ORIGIN: 'https://gmygym.test' }), gapMs: 0 };
  const user = { id: 'u1', name: 'Öz Can' };
  const json = (res, status, body) => { res.status = status; res.body = body; };
  const a = agentRoutes({ json, readBody: async req => req.body, readSession: () => user, isPaid: () => true, isAdmin: () => true, agent, db,
    channels: { telegram: null, whatsapp: null, twilio }, userById: () => user, sendPush: (uid, p) => pushes.push(p), fetchImpl, log: { error() {} } });
  const settle = () => new Promise(r => setTimeout(r, 150));
  let n = 0;
  const inbound = async (body, extra = {}) => {
    const path = '/api/agent/whatsapp/inbound';
    const params = { MessageSid: 'SMin' + (++n), From: 'whatsapp:+' + NUMBER, WaId: NUMBER, ProfileName: 'Öz', Body: body, NumMedia: '0', ...extra };
    const raw = new URLSearchParams(params).toString();
    const req = Object.assign(Readable.from([Buffer.from(raw)]), { url: path, headers: { 'x-twilio-signature': twilioSignature('https://gmygym.test' + path, params, TOKEN) } });
    const res = { writeHead(s) { this.status = s; }, end(b) { this.body = b; } };
    await a.routes['POST /api/agent/whatsapp/inbound'](req, res);
    await settle();
    return res;
  };

  // Linking: the app's code, sent from the person's WhatsApp.
  const link = {};
  await a.routes['POST /api/agent/link']({ body: { kind: 'whatsapp' } }, link);
  assert.match(link.body.url, /^https:\/\/wa\.me\/15555550100\?text=LINK%20[A-Z2-9]{8}$/);
  const r1 = await inbound('LINK ' + link.body.code);
  assert.equal(r1.status, 200);
  const prof = await agent.profile('u1');
  assert.equal(prof.whatsapp_number, NUMBER);
  assert.equal(prof.preferred_channel, 'whatsapp');
  assert.ok(sent.some(f => f.Body === 'coach: I just connected WhatsApp. Say hello and tell me in one line what you can help me with.' && f.To === 'whatsapp:+' + NUMBER));

  // A turn, answered on WhatsApp.
  await inbound('How many sets today?');
  assert.deepEqual(turns.at(-1), ['u1', 'whatsapp', 'How many sets today?']);
  assert.ok(sent.some(f => f.Body === 'coach: How many sets today?'));

  // Two days later: a reminder goes as the Turkish template (a +90 number), a coach message is
  // kept back behind the coach-waiting template.
  await db.query("update agent_wa_users set last_inbound_at = now() - interval '2 days' where wa_number = $1", [NUMBER]);
  await db.query("insert into agent_reminders (uid, text, due_at) values ('u1', 'Bacak günü', now() - interval '1 minute')");
  assert.equal(await a.remindersTick(), 1);
  await settle();
  const rem = sent.find(f => f.ContentSid === 'HXhatirla');
  assert.deepEqual(JSON.parse(rem.ContentVariables), { 1: 'Öz', 2: 'Bacak günü' });
  assert.equal(await a.deliver('u1', 'Your plan for next week is ready.'), 'whatsapp');
  assert.ok(sent.some(f => f.ContentSid === 'HXbekle'));
  assert.ok(!sent.some(f => f.Body === 'Your plan for next week is ready.'), 'not sent outside the window');

  // The person taps Show message: the kept message goes, and the coach is not asked anything.
  const before = turns.length;
  await inbound('Mesajı göster', { ButtonPayload: 'show', ButtonText: 'Mesajı göster' });
  assert.ok(sent.some(f => f.Body === 'Your plan for next week is ready.'));
  assert.equal(turns.length, before);

  // A message Twilio sends twice is answered once.
  const dupParams = { MessageSid: 'SMdup', Body: 'once' };
  await inbound('once', dupParams);
  await inbound('once', dupParams);
  assert.equal(turns.filter(t => t[2] === 'once').length, 1);

  // DUR: no more coach messages here; they go to the app instead. BAŞLA: back on.
  await inbound('DUR');
  assert.ok(sent.some(f => /artık buraya hatırlatma/.test(f.Body || '')));
  assert.equal(await a.deliver('u1', 'A tip for today.'), 'app');
  assert.ok(pushes.some(p => p.body === 'A tip for today.'));
  await inbound('Başla');
  assert.equal(await a.deliver('u1', 'Back on.'), 'whatsapp');

  // A failed message for the window (63016) is kept back and the waiting template goes.
  await db.query("update agent_wa_users set last_inbound_at = now() - interval '2 days' where wa_number = $1", [NUMBER]);
  await db.query("insert into agent_wa_messages (sid, direction, wa_number, body, status) values ('SMlate', 'out', $1, 'Late answer', 'sent')", [NUMBER]);
  const st = { MessageSid: 'SMlate', MessageStatus: 'failed', ErrorCode: '63016', To: 'whatsapp:+' + NUMBER };
  const stRaw = new URLSearchParams(st).toString();
  const stReq = Object.assign(Readable.from([Buffer.from(stRaw)]), { url: '/api/agent/whatsapp/status', headers: { 'x-twilio-signature': twilioSignature('https://gmygym.test/api/agent/whatsapp/status', st, TOKEN) } });
  await a.routes['POST /api/agent/whatsapp/status'](stReq, { writeHead() {}, end() {} });
  await settle();
  const late = (await db.query("select status, error_code, held from agent_wa_messages where sid = 'SMlate'")).rows[0];
  assert.deepEqual(late, { status: 'failed', error_code: 63016, held: true });

  // Unlinking forgets the number's messages and its STOP.
  await a.routes['POST /api/agent/unlink']({ body: { kind: 'whatsapp' } }, {});
  const left = (await db.query('select count(*)::int n from agent_wa_messages where wa_number = $1', [NUMBER])).rows[0].n;
  assert.equal(left, 0);
  assert.equal((await agent.profile('u1')).whatsapp_number, null);
  await db.end();
});
