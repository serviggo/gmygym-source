// Serviggo's Google Cloud (Vertex AI): the key file → token step, and the agent's chat, memory and
// web search on Vertex, against a fake Google. No network.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { vertexFromEnv, hostFor, readKey } from '../agent/vertex.js';
import { chat, embed, webSearch, listModels, withSignatures, costOf, DEFAULT_PRICES, VERTEX_EMBED_DIM } from '../agent/llm.js';

function keyFile() {
  const { privateKey } = crypto.generateKeyPairSync('rsa', { modulusLength: 2048 });
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'vx-'));
  const file = path.join(dir, 'key.json');
  fs.writeFileSync(file, JSON.stringify({ type: 'service_account', project_id: 'gmygym-dev', private_key_id: 'k1', client_email: 'gmygym-ai-dev@gmygym-dev.iam.gserviceaccount.com', private_key: privateKey.export({ type: 'pkcs8', format: 'pem' }), token_uri: 'https://oauth2.googleapis.com/token' }));
  return file;
}
const jsonRes = (body, status = 200) => ({ ok: status < 300, status, json: async () => body, clone() { return this; } });

test('hosts: eu and us multi-regions, global, one region', () => {
  assert.equal(hostFor('eu'), 'aiplatform.eu.rep.googleapis.com');
  assert.equal(hostFor('global'), 'aiplatform.googleapis.com');
  assert.equal(hostFor('europe-west4'), 'europe-west4-aiplatform.googleapis.com');
});

test('no key file: no Vertex; a key file that is not a service account is refused without quoting it', () => {
  assert.equal(vertexFromEnv({}), null);
  const f = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'vx-')), 'k.json');
  fs.writeFileSync(f, JSON.stringify({ type: 'authorized_user', private_key: 'SECRET' }));
  assert.throws(() => readKey(f), e => /not a service-account key/.test(e.message) && !/SECRET/.test(e.message));
});

test('a signed JWT becomes a token, cached until 15 minutes before it ends', async () => {
  const file = keyFile();
  let calls = 0, sent = null, t = 1_000_000_000_000;
  const fetchImpl = async (url, init) => { calls++; sent = { url, body: String(init.body) }; return jsonRes({ access_token: 'tok' + calls, expires_in: 3600 }); };
  const v = vertexFromEnv({ VERTEX_KEY_FILE: file }, { fetchImpl, now: () => t });
  const c = await v.connection();
  assert.equal(c.token, 'tok1');
  assert.equal(c.project, 'gmygym-dev');
  assert.equal(c.openai, 'https://aiplatform.eu.rep.googleapis.com/v1/projects/gmygym-dev/locations/eu/endpoints/openapi');
  assert.equal(sent.url, 'https://oauth2.googleapis.com/token');
  const form = new URLSearchParams(sent.body);
  assert.equal(form.get('grant_type'), 'urn:ietf:params:oauth:grant-type:jwt-bearer');
  const [h, p, sig] = form.get('assertion').split('.');
  const claims = JSON.parse(Buffer.from(p, 'base64url'));
  assert.equal(claims.iss, 'gmygym-ai-dev@gmygym-dev.iam.gserviceaccount.com');
  assert.equal(claims.scope, 'https://www.googleapis.com/auth/cloud-platform');
  const pub = crypto.createPublicKey(JSON.parse(fs.readFileSync(file, 'utf8')).private_key);
  assert.ok(crypto.verify('RSA-SHA256', Buffer.from(h + '.' + p), pub, Buffer.from(sig, 'base64url')));
  t += 40 * 60000;
  assert.equal((await v.connection()).token, 'tok1');
  t += 10 * 60000;   // 50 minutes in: less than 15 left
  assert.equal((await v.connection()).token, 'tok2');
});

test('a refused key says why, without the key', async () => {
  const v = vertexFromEnv({ VERTEX_KEY_FILE: keyFile() }, { fetchImpl: async () => jsonRes({ error: 'invalid_grant', error_description: 'Invalid JWT Signature.' }, 400) });
  await assert.rejects(v.connection(), /Google refused the key \(400 Invalid JWT Signature/);
});

const conn = { kind: 'vertex', token: 'tok', base: 'https://aiplatform.eu.rep.googleapis.com/v1/projects/p/locations/eu', openai: 'https://aiplatform.eu.rep.googleapis.com/v1/projects/p/locations/eu/endpoints/openapi' };

test('chat goes to Vertex Chat Completions with the token; thinking counts as output', async () => {
  let seen;
  const fetchImpl = async (url, init) => { seen = { url, init, body: JSON.parse(init.body) }; return jsonRes({ choices: [{ message: { role: 'assistant', content: 'hi' } }], usage: { prompt_tokens: 100, completion_tokens: 10, total_tokens: 150, prompt_tokens_details: { cached_tokens: 20 } } }); };
  const r = await chat({ key: conn, model: 'google/gemini-3.5-flash-lite', messages: [{ role: 'user', content: 'hello' }], maxTokens: 900, effort: 'minimal', fetchImpl });
  assert.equal(seen.url, conn.openai + '/chat/completions');
  assert.equal(seen.init.headers.authorization, 'Bearer tok');
  assert.equal(seen.body.model, 'google/gemini-3.5-flash-lite');
  assert.equal(seen.body.max_tokens, 900);
  assert.equal(seen.body.reasoning_effort, 'low');
  assert.deepEqual(r.tokens, { input: 100, cached: 20, output: 50 });
  assert.equal(r.message.content, 'hi');
});

test('thought signatures: Gemini\'s own stay, an older tool call gets Google\'s stand-in', () => {
  const own = { id: 'a', type: 'function', function: { name: 'x', arguments: '{}' }, extra_content: { google: { thought_signature: 'SIG' } } };
  const old = { id: 'b', type: 'function', function: { name: 'y', arguments: '{}' } };
  const out = withSignatures([{ role: 'user', content: 'q' }, { role: 'assistant', content: '', tool_calls: [own, old] }, { role: 'tool', tool_call_id: 'a', content: '1' }]);
  assert.equal(out[1].tool_calls[0].extra_content.google.thought_signature, 'SIG');
  assert.equal(out[1].tool_calls[1].extra_content.google.thought_signature, 'skip_thought_signature_validator');
  assert.equal(out[0].content, 'q');
});

test('memory: one embedContent call per text, 768 numbers asked for', async () => {
  const urls = [];
  const fetchImpl = async (url, init) => { urls.push(url); const b = JSON.parse(init.body); assert.equal(b.embedContentConfig.outputDimensionality, VERTEX_EMBED_DIM); return jsonRes({ embedding: { values: [0.1, 0.2] }, usageMetadata: { promptTokenCount: 3 } }); };
  const r = await embed({ key: conn, model: 'gemini-embedding-2', input: ['a', 'b'], fetchImpl });
  assert.equal(urls[0], conn.base + '/publishers/google/models/gemini-embedding-2:embedContent');
  assert.equal(r.vectors.length, 2);
  assert.equal(r.tokens.input, 6);
});

test('web search: Gemini with Google Search, only the query, sources from the grounding', async () => {
  let seen;
  const fetchImpl = async (url, init) => { seen = { url, body: JSON.parse(init.body) }; return jsonRes({
    candidates: [{ content: { parts: [{ text: 'thinking', thought: true }, { text: 'Dune (1965)' }] }, groundingMetadata: { groundingChunks: [{ web: { uri: 'https://vertexaisearch.cloud.google.com/x', title: 'example.com' } }, { web: { uri: 'https://vertexaisearch.cloud.google.com/x', title: 'dup' } }] } }],
    usageMetadata: { promptTokenCount: 12, candidatesTokenCount: 5, thoughtsTokenCount: 7 } }); };
  const r = await webSearch({ key: conn, model: 'google/gemini-3.5-flash-lite', query: 'best sci-fi novels', fetchImpl });
  assert.equal(seen.url, conn.base + '/publishers/google/models/gemini-3.5-flash-lite:generateContent');
  assert.deepEqual(seen.body.tools, [{ googleSearch: {} }]);
  assert.match(seen.body.contents[0].parts[0].text, /best sci-fi novels/);
  assert.equal(r.text, 'Dune (1965)');
  assert.deepEqual(r.sources, [{ title: 'example.com', url: 'https://vertexaisearch.cloud.google.com/x' }]);
  assert.deepEqual(r.tokens, { input: 12, cached: 0, output: 12 });
});

test('the cockpit lists only Google\'s three tiers, and each one has a price', async () => {
  const ids = (await listModels({ key: conn })).map(m => m.id);
  assert.deepEqual(ids, ['google/gemini-3.5-flash-lite', 'google/gemini-4-hydrogen', 'google/gemini-4-argon']);
  for (const id of ids) assert.equal(costOf(id, { input: 1e6, output: 0 }, DEFAULT_PRICES).priced, true);
  assert.equal(costOf('google/gemini-4-hydrogen', { input: 1e6, cached: 0, output: 1e6 }, DEFAULT_PRICES).usd, 9.9);
});

test('a Google error keeps its status and words', async () => {
  const fetchImpl = async () => jsonRes([{ error: { code: 400, message: 'Function call is missing a thought_signature' } }], 400);
  await assert.rejects(chat({ key: conn, model: 'google/gemini-4-hydrogen', messages: [], fetchImpl }), e => e.status === 400 && /thought_signature/.test(e.message));
});

test('memory: Gemini vectors (768) need 0.7, OpenAI ones 0.3; old 1536 vectors never match a Gemini query', async () => {
  const { recall } = await import('../agent/memory.js');
  const g = n => Array.from({ length: 768 }, (_, i) => (i === 0 ? 1 : i === 1 ? n : 0));
  const mems = [{ message_id: 1, embedding: g(0.5) }, { message_id: 2, embedding: g(1.5) }, { message_id: 3, embedding: Array(1536).fill(1) }];
  // cos(g(0), g(0.5)) = 0.89, cos(g(0), g(1.5)) = 0.55
  assert.deepEqual(recall(mems, g(0)).map(m => m.message_id), [1]);
});

test('a 429 from Google is tried again; a 400 is not', async () => {
  const llm = await import('../agent/llm.js');
  llm.VERTEX_RETRY_MS.splice(0, 3, 1, 1, 1);
  let n = 0;
  const flaky = async () => (++n < 3 ? jsonRes([{ error: { code: 429, message: 'Resource exhausted' } }], 429) : jsonRes({ choices: [{ message: { content: 'ok' } }], usage: {} }));
  const r = await chat({ key: conn, model: 'google/gemini-3.5-flash-lite', messages: [], fetchImpl: flaky });
  assert.equal(r.message.content, 'ok');
  assert.equal(n, 3);
  n = 0;
  const bad = async () => { n++; return jsonRes([{ error: { code: 400, message: 'bad' } }], 400); };
  await assert.rejects(chat({ key: conn, model: 'x', messages: [], fetchImpl: bad }));
  assert.equal(n, 1);
});
