// One-time move of a gmygym server to Serviggo's Google Cloud (owner, 2026-11-30). Run inside the API
// container after it was started with VERTEX_KEY_FILE:  docker exec <api> node scripts/vertex-switch.mjs
//   1. the Coach card: provider Vertex, Gemini 4 Hydrogen for jobs; the OpenAI key leaves coach.json
//   2. the coach's memories: every stored message gets a Gemini Embedding 2 vector (768 numbers) in
//      place of its OpenAI one, its text masked exactly as the agent masks it (names, e-mail, phone)
// Safe to run again: it only redoes memories whose vector is not Gemini's yet.
import path from 'node:path';
import pg from 'pg';
import * as config from '../coach/config.js';
import { vertexFromEnv } from '../agent/vertex.js';
import { embed, VERTEX_DEFAULTS, VERTEX_EMBED_DIM } from '../agent/llm.js';
import { createMasker } from '../agent/anon.js';
import { createStore } from '../store.js';
import { accountEmail } from '../identities.js';

const vx = vertexFromEnv();
if (!vx) { console.error('VERTEX_KEY_FILE is not set: nothing to switch to.'); process.exit(1); }
const conn = await vx.connection();
console.log(`Google Cloud: project ${conn.project}, ${conn.location}, ${conn.account}`);

const cfg = config.load();   // VERTEX_ON: OpenAI and the others are already gone from what load() returns
const models = { ...(cfg.models || {}) };
if (!models.vertex) models.vertex = VERTEX_DEFAULTS.coach;
config.save({ provider: cfg.provider === 'fixture' ? 'fixture' : 'vertex', models, auth: cfg.auth || {}, boundUid: cfg.boundUid || {}, providerOptions: cfg.providerOptions || {} });
const after = config.load();
console.log(`Coach: provider ${after.provider}, model ${config.modelFor(after)}, credentials on file: ${Object.keys(after.auth || {}).join(', ') || 'none'}`);

if (!process.env.DATABASE_URL) { console.log('No DATABASE_URL: no coach memories to redo.'); process.exit(0); }
const DATA = process.env.DATA_DIR || '/data';
let users = [];
try { users = JSON.parse(createStore({ dataDir: DATA }).read(path.join(DATA, 'db.json'))).users || []; } catch (e) { console.warn('users not readable, masking by the agent profile only:', e.message); }
const db = new pg.Pool({ connectionString: process.env.DATABASE_URL });
const rows = (await db.query('select m.id, m.uid, m.text, p.display_name, p.telegram_username, p.whatsapp_number from agent_memories m left join agent_profiles p on p.uid = m.uid where coalesce(array_length(m.embedding, 1), 0) <> $1 order by m.id', [VERTEX_EMBED_DIM])).rows;
console.log(`Memories to redo: ${rows.length}`);
let done = 0, failed = 0, tokens = 0;
const maskers = new Map();
for (const r of rows) {
  if (!maskers.has(r.uid)) {
    const u = users.find(x => x.id === r.uid);
    maskers.set(r.uid, createMasker({ names: [r.display_name, u?.name], email: u ? accountEmail(u) : null, phone: r.whatsapp_number, handle: r.telegram_username }));
  }
  try {
    const e = await embed({ key: await vx.connection(), model: VERTEX_DEFAULTS.embed, input: [maskers.get(r.uid).mask(String(r.text || '').slice(0, 4000))] });
    if (e.vectors[0]?.length !== VERTEX_EMBED_DIM) throw new Error(`got ${e.vectors[0]?.length} numbers`);
    await db.query('update agent_memories set embedding = $2 where id = $1', [r.id, e.vectors[0]]);
    tokens += e.tokens.input; done++;
  } catch (err) { failed++; console.error(`memory ${r.id}: ${err.message.slice(0, 200)}`); }
}
await db.end();
console.log(`Memories redone: ${done}, failed: ${failed}, tokens: ${tokens}`);
process.exit(failed ? 1 : 0);
