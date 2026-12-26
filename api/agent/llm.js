// The coach agent's calls to its model: Serviggo's Google Cloud (Vertex AI) on gmygym, OpenAI on a
// self-hosted openGym. A chat turn with tools (and images), embeddings and a web search. Plain
// fetch, like the Coach's adapters. Every call returns its token counts, and costOf turns them
// into money with the price table, so each one can be recorded (agent_usage).

const BASE = 'https://api.openai.com';

// US dollars per million tokens: [input, cached input, output]. OpenAI's standard rates as its
// pricing page listed them on 2026-11-12 (developers.openai.com/api/docs/pricing), at the
// short-context rate: a prompt over 272K input tokens costs more on the gpt-5.4 to gpt-6 rows,
// which the coach never comes near. Prices change (gpt-5.6-sol was on a promotion until
// 2026-11-30): the admin sets the current ones in the cockpit (Models), or AGENT_PRICES (JSON of
// the same shape, by model name or prefix) does. A model the table does not know costs 0 and says
// so (`priced: false`).
export const DEFAULT_PRICES = Object.freeze({
  'gpt-6.1-sol': [2.0, 0.1, 10.0],
  'gpt-6.1-terra': [1.0, 0.05, 5.0],
  'gpt-6-sol': [2.0, 0.2, 10.0],
  'gpt-6-luna': [0.1, 0.01, 0.5],
  'gpt-6-astra': [10.0, 1.0, 50.0],
  'gpt-5.6-sol': [4.0, 0.4, 20.0],
  'gpt-5.6-terra': [2.0, 0.2, 12.0],
  'gpt-5.6-luna': [0.2, 0.02, 1.2],
  'gpt-5.5-pro': [30.0, 30.0, 180.0],   // no cached rate is listed: cached input at the full price
  'gpt-5.5': [5.0, 0.5, 30.0],
  'gpt-5.4-mini': [0.75, 0.075, 4.5],
  'gpt-5.4-nano': [0.2, 0.02, 1.25],
  'gpt-5.4': [2.5, 0.25, 15.0],
  'gpt-5.2': [1.75, 0.175, 14.0],
  'gpt-5.1': [1.25, 0.125, 10.0],
  'gpt-5-mini': [0.25, 0.025, 2.0],
  'gpt-5-nano': [0.05, 0.005, 0.4],
  'gpt-5': [1.25, 0.125, 10.0],
  'gpt-4.1-mini': [0.4, 0.1, 1.6],
  'gpt-4.1': [2.0, 0.5, 8.0],
  'gpt-4o-mini': [0.15, 0.075, 0.6],
  'gpt-4o': [2.5, 1.25, 10.0],
  'o3': [2.0, 0.5, 8.0],
  'text-embedding-3-small': [0.02, 0.02, 0],
  'text-embedding-3-large': [0.13, 0.13, 0],
  // Serviggo's Google Cloud (Vertex AI, location eu = Google's "regional" rate, 10 % over global), read
  // from Google's price list (Cloud Billing Catalog, service Vertex AI) on 2026-11-30. Cached input at a
  // tenth of the input rate, as Google bills implicit caching.
  'google/gemini-3.5-flash-lite': [0.33, 0.033, 2.75],
  'google/gemini-4-hydrogen': [1.65, 0.165, 8.25],
  'google/gemini-4-argon': [4.4, 0.44, 22.0],
  'gemini-embedding-2': [0.22, 0.22, 0],
});

/* ---------------- Serviggo's Google Cloud (Vertex AI) ---------------- */
// `key` is either an OpenAI key (a string, for a self-hosted openGym) or a Vertex connection from
// vertex.js ({ kind: 'vertex', token, base, openai }). gmygym runs on Vertex only (owner, 2026-11-30).
// Chat goes through Vertex's OpenAI-compatible Chat Completions, embeddings and web search through
// Google's own generateContent / embedContent. Model names keep Vertex's `google/` prefix.
export const isVertex = key => !!key && typeof key === 'object' && key.kind === 'vertex';
/** The Google models the cockpit offers (tiers chosen by the owner for Serviggo, 2026-11-30). */
export const VERTEX_MODELS = Object.freeze([
  { id: 'google/gemini-3.5-flash-lite', tier: 'cheap' },
  { id: 'google/gemini-4-hydrogen', tier: 'medium' },
  { id: 'google/gemini-4-argon', tier: 'expensive' },
]);
export const VERTEX_DEFAULTS = Object.freeze({ chat: 'google/gemini-3.5-flash-lite', coach: 'google/gemini-4-hydrogen', embed: 'gemini-embedding-2' });
// The size of a memory's vector. Not OpenAI's 1536, on purpose: older OpenAI vectors then simply
// never match (memory.js cosine needs equal lengths) until scripts/agent-reembed.mjs redoes them.
export const VERTEX_EMBED_DIM = 768;
const bareModel = m => String(m || '').replace(/^google\//, '');
// Gemini sends a thought signature with each tool call and refuses the next step without it
// ("Function call is missing a thought_signature"). The agent stores tool calls whole, so Gemini's
// own come back as they were; a tool call from before the move (OpenAI's) gets Google's documented
// stand-in value.
const SKIP_SIGNATURE = 'skip_thought_signature_validator';
export function withSignatures(messages) {
  return (messages || []).map(m => {
    if (!m || m.role !== 'assistant' || !Array.isArray(m.tool_calls) || !m.tool_calls.length) return m;
    if (m.tool_calls.every(c => c?.extra_content?.google?.thought_signature)) return m;
    return { ...m, tool_calls: m.tool_calls.map(c => (c?.extra_content?.google?.thought_signature ? c
      : { ...c, extra_content: { ...(c?.extra_content || {}), google: { ...(c?.extra_content?.google || {}), thought_signature: SKIP_SIGNATURE } } })) };
  });
}
// Gemini's thinking is billed as output; the OpenAI-compatible usage puts it in total_tokens.
function vertexTokens(u = {}) {
  const input = u.prompt_tokens || 0;
  const output = Math.max(u.completion_tokens || 0, (u.total_tokens || 0) - input);
  return { input, cached: u.prompt_tokens_details?.cached_tokens || 0, output };
}
const failVertex = async r => {
  let msg = '';
  try { const j = await r.json(); msg = JSON.stringify(Array.isArray(j) ? j[0] : j).slice(0, 600); } catch { /* not json */ }
  return Object.assign(new Error(`vertex ${r.status} ${msg}`), { status: r.status });
};
const EFFORT = { minimal: 'low', low: 'low', medium: 'medium', high: 'high' };
// Gemini on Vertex shares Google's capacity: a 429 "Resource exhausted" (or a 503) now and then is
// normal and Google says to retry with backoff. Three more tries, about 1.5, 4 and 9 seconds apart.
export const VERTEX_RETRY_MS = [1500, 4000, 9000];
async function postVertex(fetchImpl, url, init, delays = VERTEX_RETRY_MS) {
  for (let i = 0; ; i++) {
    const r = await fetchImpl(url, init);
    if (r.ok || ![429, 500, 502, 503, 504].includes(r.status) || i >= delays.length || init.signal?.aborted) return r;
    await new Promise(res => setTimeout(res, delays[i]));
  }
}
async function chatVertex({ key, model, messages, tools, maxTokens, effort, fetchImpl, signal }) {
  const r = await postVertex(fetchImpl, key.openai + '/chat/completions', {
    method: 'POST', signal,
    headers: { authorization: 'Bearer ' + key.token, 'content-type': 'application/json' },
    body: JSON.stringify({ model, messages: withSignatures(messages), ...(tools && tools.length ? { tools, tool_choice: 'auto' } : {}), max_tokens: maxTokens, ...(effort && EFFORT[effort] ? { reasoning_effort: EFFORT[effort] } : {}) })
  });
  if (!r.ok) throw await failVertex(r);
  const j = await r.json();
  return { message: j.choices?.[0]?.message || { role: 'assistant', content: '' }, tokens: vertexTokens(j.usage) };
}
async function embedVertex({ key, model, input, fetchImpl, signal }) {
  const vectors = [];
  let tokens = 0;
  for (const text of input) {
    const r = await postVertex(fetchImpl, `${key.base}/publishers/google/models/${bareModel(model)}:embedContent`, {
      method: 'POST', signal,
      headers: { authorization: 'Bearer ' + key.token, 'content-type': 'application/json' },
      body: JSON.stringify({ content: { parts: [{ text: String(text || ' ') }] }, embedContentConfig: { outputDimensionality: VERTEX_EMBED_DIM } })
    });
    if (!r.ok) throw await failVertex(r);
    const j = await r.json();
    vectors.push(j.embedding?.values || []);
    tokens += j.usageMetadata?.promptTokenCount || 0;
  }
  return { vectors, tokens: { input: tokens } };
}
// Google Search through Gemini ("Grounding with Google Search"): only the query is sent, as before.
async function searchVertex({ key, model, query, fetchImpl, signal }) {
  const r = await postVertex(fetchImpl, `${key.base}/publishers/google/models/${bareModel(model)}:generateContent`, {
    method: 'POST', signal,
    headers: { authorization: 'Bearer ' + key.token, 'content-type': 'application/json' },
    body: JSON.stringify({
      contents: [{ role: 'user', parts: [{ text: SEARCH_PROMPT(query) }] }],
      tools: [{ googleSearch: {} }],
      generationConfig: { maxOutputTokens: 5000 },
    })
  });
  if (!r.ok) throw await failVertex(r);
  const j = await r.json();
  const c = j.candidates?.[0] || {};
  const text = (c.content?.parts || []).filter(p => !p.thought).map(p => p.text || '').join('').trim();
  const seen = new Set(), sources = [];
  for (const g of c.groundingMetadata?.groundingChunks || []) {
    const w = g.web || {};
    if (!/^https:\/\//.test(w.uri || '') || seen.has(w.uri)) continue;
    seen.add(w.uri); sources.push({ title: String(w.title || w.domain || '').slice(0, 120), url: w.uri.slice(0, 500) });
    if (sources.length === 6) break;
  }
  const u = j.usageMetadata || {};
  return { text, sources, tokens: { input: u.promptTokenCount || 0, cached: u.cachedContentTokenCount || 0, output: (u.candidatesTokenCount || 0) + (u.thoughtsTokenCount || 0) } };
}
const SEARCH_PROMPT = query => 'Search the web for: ' + query + '\nAnswer with at most five real options that exist and are available now. For each: its exact title, who made it, the year, and one line on why it is good. Plain text, no links in the text.';

/** The built-in estimates, then AGENT_PRICES, then what the admin set in the cockpit (`extra`). */
export function priceTable(env = process.env, extra = null) {
  let own = {};
  try { own = env.AGENT_PRICES ? JSON.parse(env.AGENT_PRICES) : {}; } catch { own = {}; }
  return { ...DEFAULT_PRICES, ...own, ...cleanPrices(extra) };
}
/** { model: [input, cached, output] } with only whole rows of sane numbers (USD per million tokens). */
export function cleanPrices(table) {
  const out = {};
  for (const [model, row] of Object.entries(table && typeof table === 'object' ? table : {})) {
    if (typeof model !== 'string' || !model || model.length > 120 || !Array.isArray(row) || row.length !== 3) continue;
    const r = row.map(Number);
    if (r.every(n => Number.isFinite(n) && n >= 0 && n <= 10000)) out[model] = r;
  }
  return out;
}

/** The price row of `model`: its own, else the longest name it starts with ("gpt-5.5" → "gpt-5"). */
export function priceOf(model, table = DEFAULT_PRICES) {
  if (table[model]) return table[model];
  const hit = Object.keys(table).filter(k => String(model).startsWith(k)).sort((a, b) => b.length - a.length)[0];
  return hit ? table[hit] : null;
}

/** → { usd, priced } for one call's tokens. */
export function costOf(model, { input = 0, cached = 0, output = 0 }, table = DEFAULT_PRICES) {
  const p = priceOf(model, table);
  if (!p) return { usd: 0, priced: false };
  const fresh = Math.max(0, input - cached);
  return { usd: Math.round(((fresh * p[0] + cached * p[1] + output * p[2]) / 1e6) * 1e6) / 1e6, priced: true };
}

const fail = async r => {
  let msg = '';
  try { msg = JSON.stringify(await r.json()).slice(0, 600); } catch { /* not json */ }
  return Object.assign(new Error(`openai ${r.status} ${msg}`), { status: r.status });
};

/* ---------------- the two ways OpenAI takes a chat ---------------- */
// Chat Completions is what the agent speaks. The model families from gpt-5.6 on refuse function
// tools there ("To use function tools, use /v1/responses"), so a model that says so is asked
// through the Responses API from then on, with the same messages and tools translated. Checked
// against gpt-6.1-sol and gpt-5-mini on 2026-11-12: system, user and assistant messages, a photo
// part, a tool call and its result all round-trip.

const viaResponses = new Set();   // models that asked for /v1/responses, remembered while the process runs
const WANTS_RESPONSES = /use \/v1\/responses/i;

/** Chat Completions messages as Responses API input items. */
export function toResponsesInput(messages) {
  const out = [];
  for (const m of Array.isArray(messages) ? messages : []) {
    if (!m) continue;
    if (m.role === 'tool') { out.push({ type: 'function_call_output', call_id: m.tool_call_id, output: typeof m.content === 'string' ? m.content : JSON.stringify(m.content ?? '') }); continue; }
    const content = Array.isArray(m.content)
      ? m.content.map(p => (p?.type === 'image_url' ? { type: 'input_image', image_url: typeof p.image_url === 'string' ? p.image_url : p.image_url?.url }
        : p?.type === 'file' ? { type: 'input_file', filename: p.file?.filename || 'file.pdf', file_data: p.file?.file_data }
          : { type: 'input_text', text: String(p?.text ?? '') }))
      : m.content;
    if (content != null && content !== '') out.push({ role: m.role, content });
    for (const c of m.tool_calls || []) out.push({ type: 'function_call', call_id: c.id, name: c.function?.name, arguments: c.function?.arguments || '{}' });
  }
  return out;
}
/** Chat Completions function tools as Responses API tools. Not strict: the agent's schemas have optional fields. */
export const toResponsesTools = tools => (tools || []).map(t => ({ type: 'function', name: t.function?.name, description: t.function?.description, parameters: t.function?.parameters, strict: false }));
/** A Responses API answer as a Chat Completions assistant message and token counts. */
export function fromResponses(j) {
  const items = Array.isArray(j?.output) ? j.output : [];
  const text = items.filter(o => o.type === 'message').flatMap(o => (o.content || []).map(c => c.text || '')).join('');
  const calls = items.filter(o => o.type === 'function_call').map(o => ({ id: o.call_id, type: 'function', function: { name: o.name, arguments: o.arguments || '{}' } }));
  const u = j?.usage || {};
  return {
    message: { role: 'assistant', content: text, ...(calls.length ? { tool_calls: calls } : {}) },
    tokens: { input: u.input_tokens || 0, cached: u.input_tokens_details?.cached_tokens || 0, output: u.output_tokens || 0 },
  };
}

async function chatResponses({ key, model, messages, tools, maxTokens, effort = null, fetchImpl, signal }) {
  const r = await fetchImpl(BASE + '/v1/responses', {
    method: 'POST', signal,
    headers: { authorization: 'Bearer ' + key, 'content-type': 'application/json' },
    body: JSON.stringify({ model, input: toResponsesInput(messages), ...(tools && tools.length ? { tools: toResponsesTools(tools), tool_choice: 'auto' } : {}), max_output_tokens: maxTokens, ...(effort && thinks(model) ? { reasoning: { effort } } : {}), store: false })
  });
  if (!r.ok) throw await fail(r);
  return fromResponses(await r.json());
}

/**
 * One web search by the model's provider, nothing else in the request but the query.
 * → { text, sources: [{ title, url }], tokens }
 */
export async function webSearch({ key, model, query, fetchImpl = fetch, signal }) {
  if (isVertex(key)) return searchVertex({ key, model, query, fetchImpl, signal });
  const r = await fetchImpl(BASE + '/v1/responses', {
    method: 'POST', signal,
    headers: { authorization: 'Bearer ' + key, 'content-type': 'application/json' },
    body: JSON.stringify({
      model, store: false, max_output_tokens: 5000, tools: [{ type: 'web_search', search_context_size: 'low' }], tool_choice: 'required',
      // A reasoning model can spend the whole output limit thinking and leave no answer.
      ...(/^(gpt-5|o\d)/.test(String(model)) ? { reasoning: { effort: 'low' } } : {}),
      input: SEARCH_PROMPT(query),
    })
  });
  if (!r.ok) throw await fail(r);
  const j = await r.json();
  const parts = (Array.isArray(j?.output) ? j.output : []).filter(o => o.type === 'message').flatMap(o => o.content || []);
  const seen = new Set(), sources = [];
  for (const a of parts.flatMap(c => c.annotations || [])) {
    if (a.type !== 'url_citation' || !/^https:\/\//.test(a.url || '') || seen.has(a.url)) continue;
    seen.add(a.url); sources.push({ title: String(a.title || '').slice(0, 120), url: a.url.slice(0, 500) });
    if (sources.length === 6) break;
  }
  const u = j?.usage || {};
  return { text: parts.map(c => c.text || '').join('').trim(), sources, tokens: { input: u.input_tokens || 0, cached: u.input_tokens_details?.cached_tokens || 0, output: u.output_tokens || 0 } };
}

/**
 * One chat turn. `messages` in Chat Completions shape (content may be an array with
 * { type: 'image_url' } parts), `tools` as function tools. → { message, tokens: { input, cached, output } }
 */
// How much a reasoning model may think before it answers ('minimal', 'low', …), for the models that take it.
const thinks = model => /^(gpt-5|o\d)/.test(String(model));
export async function chat({ key, model, messages, tools, maxTokens = 2500, effort = null, fetchImpl = fetch, signal }) {
  if (isVertex(key)) return chatVertex({ key, model, messages, tools, maxTokens, effort, fetchImpl, signal });
  if (viaResponses.has(model)) return chatResponses({ key, model, messages, tools, maxTokens, effort, fetchImpl, signal });
  const r = await fetchImpl(BASE + '/v1/chat/completions', {
    method: 'POST', signal,
    headers: { authorization: 'Bearer ' + key, 'content-type': 'application/json' },
    body: JSON.stringify({ model, messages, ...(tools && tools.length ? { tools, tool_choice: 'auto' } : {}), max_completion_tokens: maxTokens, ...(effort && thinks(model) ? { reasoning_effort: effort } : {}) })
  });
  if (!r.ok) {
    const e = await fail(r);
    if (r.status === 400 && WANTS_RESPONSES.test(e.message)) { viaResponses.add(model); return chatResponses({ key, model, messages, tools, maxTokens, effort, fetchImpl, signal }); }
    throw e;
  }
  const j = await r.json();
  const u = j.usage || {};
  return {
    message: j.choices?.[0]?.message || { role: 'assistant', content: '' },
    tokens: { input: u.prompt_tokens || 0, cached: u.prompt_tokens_details?.cached_tokens || 0, output: u.completion_tokens || 0 }
  };
}

/** Embeddings of `input` (strings). → { vectors: number[][], tokens: { input } } */
export async function embed({ key, model = 'text-embedding-3-small', input, fetchImpl = fetch, signal }) {
  if (isVertex(key)) return embedVertex({ key, model, input, fetchImpl, signal });
  const r = await fetchImpl(BASE + '/v1/embeddings', {
    method: 'POST', signal,
    headers: { authorization: 'Bearer ' + key, 'content-type': 'application/json' },
    body: JSON.stringify({ model, input })
  });
  if (!r.ok) throw await fail(r);
  const j = await r.json();
  return { vectors: (j.data || []).map(d => d.embedding), tokens: { input: j.usage?.prompt_tokens || 0 } };
}

/** The models this key can use, newest first: [{ id, created (ms) }]. */
export async function listModels({ key, fetchImpl = fetch, signal }) {
  if (isVertex(key)) return VERTEX_MODELS.map(m => ({ id: m.id, created: 0, tier: m.tier }));
  const r = await fetchImpl(BASE + '/v1/models', { signal, headers: { authorization: 'Bearer ' + key } });
  if (!r.ok) throw await fail(r);
  const j = await r.json();
  return (j.data || []).filter(m => m && typeof m.id === 'string').map(m => ({ id: m.id, created: (Number(m.created) || 0) * 1000 })).sort((a, b) => b.created - a.created || a.id.localeCompare(b.id));
}
