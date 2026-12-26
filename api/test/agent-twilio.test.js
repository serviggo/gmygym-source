// WhatsApp through Twilio (agent/twilio.js): the signature, the message shape, the 24-hour window,
// the pieces long text goes out in, retries, STOP, delivery statuses, and an echo app end to end.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  twilioConfig, twilioSignature, twilioSigned, parseInbound, isStop, isStart, insideWindow, chunks,
  twilioClient, twilioWebhooks, memoryStore, formParams, WINDOW_MS,
} from '../agent/twilio.js';

const TOKEN = 'test-auth-token';
const cfg = twilioConfig({
  TWILIO_ACCOUNT_SID: 'AC00000000000000000000000000000000', TWILIO_AUTH_TOKEN: TOKEN,
  TWILIO_API_KEY_SID: 'SK11111111111111111111111111111111', TWILIO_API_KEY_SECRET: 'key-secret',
  TWILIO_MESSAGING_SERVICE_SID: 'MG22222222222222222222222222222222', TWILIO_WHATSAPP_FROM: 'whatsapp:+15555550100',
  TWILIO_TEMPLATE_COACH_WAITING_EN: 'HXwaiting', TWILIO_TEMPLATE_REMINDER_EN: 'HXreminder', ORIGIN: 'https://gmygym.test',
});
const NUMBER = '905551234567';

// A Twilio that answers each POST with the next of `answers` (status, body), and writes down what it got.
function fakeTwilio(answers = []) {
  const calls = [];
  let sid = 0;
  const fetchImpl = async (url, init = {}) => {
    calls.push({ url, init, form: init.body ? Object.fromEntries(new URLSearchParams(init.body)) : null });
    const [status, body, headers] = answers.length ? answers.shift() : [201, { sid: 'SM' + (++sid), status: 'queued' }];
    return { ok: status >= 200 && status < 300, status, headers: new Map(Object.entries(headers || {})), json: async () => body, arrayBuffer: async () => new ArrayBuffer(8) };
  };
  return { calls, fetchImpl };
}
const noSleep = async () => {};
const res = () => ({ writeHead(s, h) { this.status = s; this.headers = h; }, end(b) { this.body = b; } });
const signedBody = (path, params) => [new URLSearchParams(params).toString(), twilioSignature(cfg.base + path, params, TOKEN)];

test('the signature is Twilio’s own: its published examples, a changed value, and the default port', () => {
  const url = 'https://mycompany.com/myapp.php?foo=1&bar=2';
  const p = caller => ({ CallSid: 'CA1234567890ABCDE', Caller: caller, Digits: '1234', From: caller, To: '+18005551212' });
  assert.equal(twilioSignature(url, p('+12349013030'), '12345'), '0/KCTR6DLpKmkAf8muzZqo1nDgQ=');
  assert.equal(twilioSignature(url, p('+14158675309'), '12345'), 'RSOYDt4T1cUTdK1PDd93/VVr8B8=');
  assert.ok(twilioSigned(url, p('+14158675309'), 'RSOYDt4T1cUTdK1PDd93/VVr8B8=', '12345'));
  assert.ok(!twilioSigned(url, { ...p('+14158675309'), Digits: '1235' }, 'RSOYDt4T1cUTdK1PDd93/VVr8B8=', '12345'));
  assert.ok(!twilioSigned(url, p('+14158675309'), 'RSOYDt4T1cUTdK1PDd93/VVr8B8=', 'another-token'));
  assert.ok(!twilioSigned(url, p('+14158675309'), '', '12345'));
  // Twilio may sign the address with :443 written out; either form is the same request.
  const sig = twilioSignature('https://gmygym.test:443/api/agent/whatsapp/inbound', { A: '1' }, TOKEN);
  assert.ok(twilioSigned('https://gmygym.test/api/agent/whatsapp/inbound', { A: '1' }, sig, TOKEN));
});

test('an incoming message reads into one shape: media, location, a template button', () => {
  const m = parseInbound({
    MessageSid: 'SM1', From: 'whatsapp:+905551234567', WaId: NUMBER, ProfileName: 'Ozkan', To: 'whatsapp:+15555550100',
    Body: 'look', NumMedia: '2', MediaUrl0: 'https://api.twilio.com/m/0', MediaContentType0: 'image/jpeg',
    MediaUrl1: 'https://api.twilio.com/m/1', MediaContentType1: 'image/png', Latitude: '41.0', Longitude: '29.0', Label: 'Gym',
    ButtonPayload: 'show', ButtonText: 'Show message',
  }, new Date('2026-11-14T10:00:00Z'));
  assert.deepEqual(m, {
    messageSid: 'SM1', from: 'whatsapp:+905551234567', waId: NUMBER, profileName: 'Ozkan', to: 'whatsapp:+15555550100', body: 'look',
    media: [{ url: 'https://api.twilio.com/m/0', contentType: 'image/jpeg' }, { url: 'https://api.twilio.com/m/1', contentType: 'image/png' }],
    location: { latitude: 41, longitude: 29, address: null, label: 'Gym' }, buttonPayload: 'show', buttonText: 'Show message',
    receivedAt: '2026-11-14T10:00:00.000Z',
  });
  // No WaId: the number comes from From; no media, no location.
  const bare = parseInbound({ MessageSid: 'SM2', From: 'whatsapp:+905551234567', Body: 'hi' });
  assert.equal(bare.waId, NUMBER);
  assert.deepEqual(bare.media, []);
  assert.equal(bare.location, null);
});

test('STOP and DUR stop proactive messages, START and BAŞLA turn them back on; a sentence does neither', () => {
  for (const w of ['STOP', 'stop', 'Dur', 'DUR.', 'iptal', 'unsubscribe']) assert.ok(isStop(w), w);
  for (const w of ['START', 'Başla', 'BASLA', 'baslA']) assert.ok(isStart(w), w);
  for (const w of ['stop sending me this', 'durum', 'starting today', '']) { assert.ok(!isStop(w), w); assert.ok(!isStart(w), w); }
});

test('the 24-hour window, a minute short at its end', () => {
  const now = Date.parse('2026-11-14T12:00:00Z');
  assert.ok(insideWindow(new Date(now - 3600e3), now));
  assert.ok(insideWindow(new Date(now - WINDOW_MS + 120e3), now));
  assert.ok(!insideWindow(new Date(now - WINDOW_MS + 30e3), now));
  assert.ok(!insideWindow(null, now));
});

test('long text goes in pieces under 1,500 characters, in order, nothing lost', () => {
  const text = Array.from({ length: 400 }, (_, i) => 'word' + i).join(' ') + '\n' + 'x'.repeat(2000);
  const parts = chunks(text);
  assert.ok(parts.length >= 3);
  for (const p of parts) assert.ok(p.length <= 1500, p.length);
  assert.equal(parts.join(' ').replace(/\s+/g, ''), text.replace(/\s+/g, ''));
  assert.deepEqual(chunks('short'), ['short']);
});

test('free-form messages only inside the window; text in pieces through the Messaging Service, with the status callback', async () => {
  const store = memoryStore();
  const tw = fakeTwilio();
  const c = twilioClient(cfg, { store, fetchImpl: tw.fetchImpl, sleep: noSleep });
  await assert.rejects(c.sendText(NUMBER, 'hello'), { code: 'outside-window' });
  await assert.rejects(c.sendMedia(NUMBER, 'pic', ['https://gmygym.test/a.png']), { code: 'outside-window' });
  assert.equal(tw.calls.length, 0);
  await store.inbound(NUMBER, 'Ozkan');
  const sids = await c.sendText(NUMBER, 'a'.repeat(1400) + ' ' + 'b'.repeat(1400));
  assert.equal(sids.length, 2);
  const [first, second] = tw.calls;
  assert.equal(first.url, 'https://api.twilio.com/2010-04-01/Accounts/AC00000000000000000000000000000000/Messages.json');
  assert.equal(first.init.headers.authorization, 'Basic ' + Buffer.from('SK11111111111111111111111111111111:key-secret').toString('base64'));
  assert.deepEqual({ ...first.form, Body: first.form.Body.slice(0, 3) }, {
    To: 'whatsapp:+905551234567', MessagingServiceSid: 'MG22222222222222222222222222222222', StatusCallback: 'https://gmygym.test/api/agent/whatsapp/status', Body: 'aaa' });
  assert.ok(second.form.Body.startsWith('bbb'));
  assert.equal(store.messages.get(sids[0]).direction, 'out');
});

test('pictures and templates: the caption on the first picture only; a template goes outside the window, not after STOP', async () => {
  const store = memoryStore();
  const tw = fakeTwilio();
  const c = twilioClient(cfg, { store, fetchImpl: tw.fetchImpl, sleep: noSleep });
  await store.inbound(NUMBER, null);
  await c.sendMedia(NUMBER, 'two pictures', ['https://gmygym.test/a.png', 'https://gmygym.test/b.png']);
  assert.deepEqual(tw.calls.map(x => [x.form.MediaUrl, x.form.Body]), [['https://gmygym.test/a.png', 'two pictures'], ['https://gmygym.test/b.png', undefined]]);
  await assert.rejects(c.sendMedia(NUMBER, 'x', ['http://plain.test/a.png']), { code: 'media' });

  const later = memoryStore();   // nobody has written: only a template may go
  const tw2 = fakeTwilio();
  const c2 = twilioClient(cfg, { store: later, fetchImpl: tw2.fetchImpl, sleep: noSleep });
  await c2.sendTemplate(NUMBER, 'HXreminder', { 1: 'Ozkan', 2: 'drink water' }, { proactive: true });
  assert.equal(tw2.calls[0].form.ContentSid, 'HXreminder');
  assert.deepEqual(JSON.parse(tw2.calls[0].form.ContentVariables), { 1: 'Ozkan', 2: 'drink water' });
  await later.optOut(NUMBER, true);
  await assert.rejects(c2.sendTemplate(NUMBER, 'HXreminder', { 1: 'x' }, { proactive: true }), { code: 'opted-out' });
  await later.inbound(NUMBER, null);
  await assert.rejects(c2.sendText(NUMBER, 'reminder', { proactive: true }), { code: 'opted-out' });
  await c2.sendText(NUMBER, 'an answer to what they asked');   // a reply is not proactive
});

test('429 and 5xx are tried again, other refusals are final and say only Twilio’s code', async () => {
  const store = memoryStore();
  await store.inbound(NUMBER, null);
  const slept = [];
  const tw = fakeTwilio([[503, {}], [429, {}, { 'retry-after': '2' }], [201, { sid: 'SM9', status: 'queued' }]]);
  const c = twilioClient(cfg, { store, fetchImpl: tw.fetchImpl, sleep: async ms => { slept.push(ms); } });
  assert.deepEqual(await c.sendText(NUMBER, 'hi'), ['SM9']);
  assert.equal(tw.calls.length, 3);
  assert.ok(slept.includes(2000), 'Retry-After is kept');

  const bad = fakeTwilio([[400, { code: 21211, message: 'The To number whatsapp:+905551234567 is not valid' }]]);
  const c2 = twilioClient(cfg, { store, fetchImpl: bad.fetchImpl, sleep: noSleep });
  await assert.rejects(c2.sendText(NUMBER, 'hi'), e => e.code === 'twilio' && e.twilioCode === 21211 && !e.message.includes('5551234567'));
  assert.equal(bad.calls.length, 1);
});

test('media are read only from Twilio, with the account’s credentials', async () => {
  const tw = fakeTwilio();
  const c = twilioClient(cfg, { store: memoryStore(), fetchImpl: async (url, init) => { tw.calls.push({ url, init }); return { ok: true, status: 200, headers: new Map([['content-type', 'image/png']]), arrayBuffer: async () => new ArrayBuffer(4) }; }, sleep: noSleep });
  const img = await c.download('https://api.twilio.com/2010-04-01/Accounts/AC0/Messages/MM1/Media/ME1');
  assert.equal(img.mime, 'image/png');
  assert.equal(img.bytes.length, 4);
  assert.match(tw.calls[0].init.headers.authorization, /^Basic /);
  await assert.rejects(c.download('https://evil.test/steal'), { code: 'media' });
});

test('the inbound webhook: refused unsigned, answered with empty TwiML, each MessageSid once, STOP and START', async () => {
  const store = memoryStore();
  const seen = [], stops = [];
  const hooks = twilioWebhooks(cfg, { store, onIncomingMessage: async m => { seen.push(m); }, onStopped: async (m, on) => { stops.push(on); }, log: { error() {} } });
  const path = '/api/agent/whatsapp/inbound';
  const params = { MessageSid: 'SMa', From: 'whatsapp:+905551234567', WaId: NUMBER, ProfileName: 'Ozkan', Body: 'hello', NumMedia: '0' };
  const [raw, sig] = signedBody(path, params);

  const no = res();
  await hooks.inbound(path, raw, 'forged', no);
  assert.equal(no.status, 403);
  assert.equal(seen.length, 0);

  const ok = res();
  await hooks.inbound(path, raw, sig, ok);
  assert.equal(ok.status, 200);
  assert.match(ok.headers['content-type'], /^text\/xml/);
  assert.match(ok.body, /<Response\/>$/);
  assert.equal(seen.length, 1);
  assert.equal(seen[0].body, 'hello');
  assert.ok((await store.person(NUMBER)).last_inbound_at, 'the window opens');

  await hooks.inbound(path, raw, sig, res());   // Twilio again, same message
  assert.equal(seen.length, 1);

  const [stopRaw, stopSig] = signedBody(path, { ...params, MessageSid: 'SMb', Body: 'DUR' });
  await hooks.inbound(path, stopRaw, stopSig, res());
  assert.equal((await store.person(NUMBER)).opted_out, true);
  const [startRaw, startSig] = signedBody(path, { ...params, MessageSid: 'SMc', Body: 'Başla' });
  await hooks.inbound(path, startRaw, startSig, res());
  assert.equal((await store.person(NUMBER)).opted_out, false);
  assert.deepEqual(stops, [true, false]);
  assert.equal(seen.length, 1, 'STOP and START are not messages for the app');
});

test('the status callback keeps each message’s status, and a 63016 is passed on', async () => {
  const store = memoryStore();
  const outside = [], logged = [];
  const hooks = twilioWebhooks(cfg, { store, onIncomingMessage: async () => {}, onOutsideWindow: async x => { outside.push(x); }, log: { error: (...a) => logged.push(a.join(' ')) } });
  await store.outbound({ sid: 'SM1', waNumber: NUMBER, kind: 'text', body: 'hi', status: 'queued' });
  const path = '/api/agent/whatsapp/status';
  for (const st of ['sent', 'delivered', 'read']) {
    const [raw, sig] = signedBody(path, { MessageSid: 'SM1', MessageStatus: st, To: 'whatsapp:+905551234567' });
    await hooks.status(path, raw, sig, res());
    assert.equal(store.messages.get('SM1').status, st);
  }
  await store.outbound({ sid: 'SM2', waNumber: NUMBER, kind: 'text', body: 'late', status: 'queued' });
  const [raw, sig] = signedBody(path, { MessageSid: 'SM2', MessageStatus: 'failed', ErrorCode: '63016', ErrorMessage: 'outside the window', To: 'whatsapp:+905551234567' });
  await hooks.status(path, raw, sig, res());
  assert.deepEqual([store.messages.get('SM2').status, store.messages.get('SM2').error_code], ['failed', 63016]);
  assert.deepEqual(outside, [{ sid: 'SM2', waNumber: NUMBER }]);
  assert.ok(logged.some(l => l.includes('63016') && !l.includes('5551234567')), 'the code is logged, not the number');
  const forged = res();
  await hooks.status(path, raw, 'forged', forged);
  assert.equal(forged.status, 403);
});

test('the fallback is checked, logged by id and code only, and answered', async () => {
  const logged = [];
  const hooks = twilioWebhooks(cfg, { store: memoryStore(), onIncomingMessage: async () => {}, log: { error: (...a) => logged.push(a.join(' ')) } });
  const path = '/api/agent/whatsapp/fallback';
  const [raw, sig] = signedBody(path, { MessageSid: 'SMf', ErrorCode: '11200', From: 'whatsapp:+905551234567', Body: 'private words' });
  const r = res();
  await hooks.fallback(path, raw, sig, r);
  assert.equal(r.status, 200);
  assert.deepEqual(logged, ['whatsapp fallback SMf error 11200']);
});

test('an echo app on the module: a message in, the same words out', async () => {
  const store = memoryStore();
  const tw = fakeTwilio();
  const client = twilioClient(cfg, { store, fetchImpl: tw.fetchImpl, sleep: noSleep });
  const hooks = twilioWebhooks(cfg, { store, onIncomingMessage: m => client.sendText(m.waId, 'Echo: ' + m.body) });
  const path = '/api/agent/whatsapp/inbound';
  const [raw, sig] = signedBody(path, { MessageSid: 'SMe', From: 'whatsapp:+905551234567', WaId: NUMBER, Body: 'merhaba', NumMedia: '0' });
  await hooks.inbound(path, raw, sig, res());
  assert.deepEqual([tw.calls.length, tw.calls[0].form.Body, tw.calls[0].form.To], [1, 'Echo: merhaba', 'whatsapp:+905551234567']);
});

test('held messages wait for the person to write again, then go in the order they were kept', async () => {
  const store = memoryStore();
  await store.hold(NUMBER, 'first');
  await store.hold(NUMBER, 'second');
  assert.deepEqual(await store.takeHeld(NUMBER), ['first', 'second']);
  assert.deepEqual(await store.takeHeld(NUMBER), []);
  await store.inbound(NUMBER, 'x');
  await store.forget(NUMBER);
  assert.equal(await store.person(NUMBER), null);
});

test('the config: off without the account, the token or a sender; the form body reads back', () => {
  assert.equal(twilioConfig({ TWILIO_ACCOUNT_SID: 'AC1', TWILIO_WHATSAPP_FROM: 'whatsapp:+1' }), null);
  assert.equal(twilioConfig({ TWILIO_ACCOUNT_SID: 'AC1', TWILIO_AUTH_TOKEN: 't' }), null);
  assert.equal(cfg.number, '15555550100');
  assert.equal(cfg.base, 'https://gmygym.test');
  assert.deepEqual(cfg.templates, { waiting: { en: 'HXwaiting', tr: null }, reminder: { en: 'HXreminder', tr: null } });
  assert.deepEqual(formParams(Buffer.from('A=1&B=x%20y')), { A: '1', B: 'x y' });
});
