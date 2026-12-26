/* The Coach's jobs (plans, reviews, meal plans...) on Serviggo's Google Cloud (Vertex AI).
 *
 * The same Chat Completions request as openai.js, sent to Vertex's OpenAI-compatible endpoint
 * (…/v1/projects/<p>/locations/<l>/endpoints/openapi/chat/completions) with a 1-hour access token
 * that agent/vertex.js makes from the server's key file. Server only: the phones never list it
 * (config.js VERTEX_PROVIDER, not core/providers.js), and nothing is filed on the admin card.
 * No temperature is sent: Gemini 3 and later are meant to run at their default.
 */
import { httpAdapter } from '../core/adapters/http.js';
import { chatCompletionsSpec } from '../core/adapters/openai.js';
import { VERTEX_PROVIDER } from '../config.js';
import { vertexFromEnv } from '../../agent/vertex.js';
import { VERTEX_MODELS } from '../../agent/llm.js';

// Plain JSON mode, never a response schema. Measured 2026-11-30 on a real plan request: with a schema,
// Gemini 4 Hydrogen thinking at its default or medium depth answers an empty but valid object
// ({"coach_contract":1,"week":{},"routines":[]}, 3,000 tokens of thinking for nothing), every time;
// in JSON mode it writes the whole plan (3 routines, 6 exercises each). The prompts describe the
// shape anyway (the CLI providers get no schema either), and validate.js judges every answer.
// (The schema also had to lose maxItems / minItems: Vertex refuses them with 400.)
const openaiShape = chatCompletionsSpec('vertex', { maxTokensField: 'max_tokens', compatLadder: true });
const spec = { ...openaiShape, body: args => openaiShape.body({ ...args, schema: null }) };
const inner = httpAdapter(spec, VERTEX_PROVIDER);

let vertex;
const vx = () => (vertex === undefined ? (vertex = vertexFromEnv()) : vertex);

/** The job's cfg and env with this server's endpoint and token in place. */
async function prepared(cfg, env) {
  const v = vx();
  if (!v) throw new Error('Google Cloud is not configured on this server (VERTEX_KEY_FILE)');
  const c = await v.connection();
  return {
    c,
    cfg: { ...(cfg || {}), providerOptions: { ...((cfg && cfg.providerOptions) || {}), vertex: { baseUrl: c.openai } } },
    env: { ...(env || {}), [VERTEX_PROVIDER.apiKeyEnv]: c.token },
  };
}

const adapter = {
  ...inner,
  baseUrl: () => { const v = vx(); return v ? `Google Cloud (${v.location})` : ''; },
  /** Reachable = Google gave this server a token for its key. No model is asked. */
  async check(cfg, env) {
    try {
      const { c } = await prepared(cfg, env);
      return { ok: true, version: `HTTPS · ${c.host} · ${c.project}`, models: VERTEX_MODELS.map(m => m.id) };
    } catch (e) { return { ok: false, error: String(e.message || e).slice(0, 200) }; }
  },
  async models() { return { ok: true, models: VERTEX_MODELS.map(m => m.id) }; },
  async invoke(opts) {
    let p;
    try { p = await prepared(opts.cfg, opts.env); } catch (e) { return { code: -1, text: '', stderr: String(e.message || e), spawnError: true }; }
    return inner.invoke({ ...opts, cfg: p.cfg, env: p.env });
  },
};
export default adapter;
