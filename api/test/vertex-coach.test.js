// The Coach's jobs on Serviggo's Google Cloud: with a key file, Vertex is the only real provider,
// needs nothing filed, and a job's request goes to Vertex's Chat Completions with a Google token.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'vxc-'));
const { privateKey } = crypto.generateKeyPairSync('rsa', { modulusLength: 2048 });
fs.writeFileSync(path.join(dir, 'key.json'), JSON.stringify({ type: 'service_account', project_id: 'gmygym-dev', private_key_id: 'k1', client_email: 'sa@gmygym-dev.iam.gserviceaccount.com', private_key: privateKey.export({ type: 'pkcs8', format: 'pem' }) }));
fs.writeFileSync(path.join(dir, 'secret'), 'test-secret');
process.env.DATA_DIR = dir;
process.env.VERTEX_KEY_FILE = path.join(dir, 'key.json');
const realFetch = globalThis.fetch;
globalThis.fetch = async url => (String(url).startsWith('https://oauth2.googleapis.com/')
  ? { ok: true, status: 200, json: async () => ({ access_token: 'gtok', expires_in: 3600 }) }
  : realFetch(url));

const config = await import('../coach/config.js');
const { default: vertex } = await import('../coach/adapters/vertex.js');

test('with a key file the admin card offers only Google Cloud (and the test fixture)', () => {
  assert.deepEqual(Object.keys(config.PROVIDERS).sort(), ['fixture', 'vertex']);
  assert.equal(config.PROVIDERS.vertex.serverOnly, true);
});

test('Vertex needs no filed credential and counts as connected', () => {
  config.save({ enabled: true, provider: 'vertex', models: { vertex: 'google/gemini-4-hydrogen' } });
  assert.equal(config.credentialFor('u1').ok, true);
  assert.equal(config.isConnected(), true);
  assert.equal(config.modelFor(config.load()), 'google/gemini-4-hydrogen');
});

test('a job asks Vertex Chat Completions with the token, plain JSON mode (no schema) and no temperature', async () => {
  let seen;
  const fetchImpl = async (url, init) => { seen = { url, init, body: JSON.parse(init.body) };
    const body = JSON.stringify({ choices: [{ message: { content: '{"ok":true}' }, finish_reason: 'stop' }], usage: { prompt_tokens: 5, completion_tokens: 3, total_tokens: 20 } }); return new Response(body, { status: 200, headers: { 'content-type': 'application/json' } }); };
  const r = await vertex.invoke({ cfg: config.load(), prompt: 'payload', system: 'rules', schema: { type: 'object', properties: { ok: { type: 'boolean' } } }, model: 'google/gemini-4-hydrogen', env: {}, fetch: fetchImpl });
  assert.equal(r.code, 0, r.stderr);
  assert.equal(r.text, '{"ok":true}');
  assert.equal(seen.url, 'https://aiplatform.eu.rep.googleapis.com/v1/projects/gmygym-dev/locations/eu/endpoints/openapi/chat/completions');
  assert.equal(seen.init.headers.authorization, 'Bearer gtok');
  assert.equal(seen.body.model, 'google/gemini-4-hydrogen');
  assert.deepEqual(seen.body.response_format, { type: 'json_object' });
  assert.equal('temperature' in seen.body, false);
  assert.equal(seen.body.max_tokens > 0, true);
});

test('check() reports the project without asking a model', async () => {
  const c = await vertex.check(config.load(), {});
  assert.equal(c.ok, true);
  assert.match(c.version, /aiplatform\.eu\.rep\.googleapis\.com · gmygym-dev/);
  assert.deepEqual((await vertex.models()).models, ['google/gemini-3.5-flash-lite', 'google/gemini-4-hydrogen', 'google/gemini-4-argon']);
});

test('a server that still has OpenAI on file moves to Vertex (not the fixture) and forgets the OpenAI key', () => {
  fs.writeFileSync(path.join(dir, 'coach.json'), JSON.stringify({ enabled: true, provider: 'openai', authMode: 'instance', auth: { openai: { type: 'apikey', data: 'x' } }, models: { openai: 'gpt-5.5' } }));
  config.reset();
  const cfg = config.load();
  assert.equal(cfg.provider, 'vertex');
  assert.deepEqual(cfg.auth, {});
  assert.deepEqual(cfg.models, {});
  assert.equal(config.modelFor(cfg), 'google/gemini-4-hydrogen');
});
