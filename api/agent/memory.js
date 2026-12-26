// What the coach agent remembers and how much of it fits (afitapp). Pure.
//
// One conversation per person, forever. What goes to the model on each turn is:
//   the system prompt (who the coach is, the rules, the tools), the running summary of everything
//   compacted so far, a few older messages recalled by meaning (embeddings, cosine similarity),
//   and as many recent messages as fit the budget, oldest first.
// When the messages not yet compacted outgrow COMPACT_AT tokens, the oldest of them (all but the
// last KEEP_RECENT) are folded into the summary by the model and marked compacted: the person
// never starts over, and the context stays the same size.

export const BUDGET = 12000;        // tokens of recent messages sent per turn
export const COMPACT_AT = 16000;    // uncompacted tokens that start a compaction
export const KEEP_RECENT = 12;      // messages a compaction always leaves as they are
export const RECALL = 4;            // older messages recalled by meaning
export const MIN_SIMILARITY = 0.3;
// Gemini Embedding 2 (768 numbers, Vertex AI) scores everything higher: measured 2026-11-30 on coach
// messages, the right memory 0.71-0.85, unrelated ones 0.51-0.67.
export const MIN_SIMILARITY_GEMINI = 0.7;
const minFor = query => (Array.isArray(query) && query.length === 768 ? MIN_SIMILARITY_GEMINI : MIN_SIMILARITY);

/** About how many tokens `text` is (4 characters a token, images 800 each). */
export const tokensOf = (text, images = 0) => Math.ceil(String(text || '').length / 4) + images * 800;

export function cosine(a, b) {
  if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length || !a.length) return 0;
  let dot = 0, na = 0, nb = 0;
  for (let i = 0; i < a.length; i++) { dot += a[i] * b[i]; na += a[i] * a[i]; nb += b[i] * b[i]; }
  return na && nb ? dot / Math.sqrt(na * nb) : 0;
}

/**
 * The memories most like `query`, best first: at most `k`, at least `min` similar, none of the
 * messages already in the window (`skipIds`).
 */
export function recall(memories, query, { k = RECALL, min = minFor(query), skipIds = new Set() } = {}) {
  return (memories || [])
    .filter(m => !skipIds.has(m.message_id))
    .map(m => ({ ...m, score: cosine(m.embedding, query) }))
    .filter(m => m.score >= min)
    .sort((a, b) => b.score - a.score)
    .slice(0, k);
}

/** The newest messages that fit `budget` tokens, oldest first. Tool turns stay with their call. */
export function window(messages, budget = BUDGET) {
  const out = [];
  let used = 0;
  for (let i = messages.length - 1; i >= 0; i--) {
    const m = messages[i];
    const n = m.tokens || tokensOf(m.content, (m.attachments || []).length);
    if (out.length && used + n > budget) break;
    out.unshift(m);
    used += n;
  }
  // A window must not start on a tool answer whose call it cut off.
  while (out.length && out[0].role === 'tool') out.shift();
  return out;
}

/** Which messages a compaction folds into the summary: all but the last `keep`, or none. */
export function toCompact(messages, { at = COMPACT_AT, keep = KEEP_RECENT } = {}) {
  const live = messages.filter(m => !m.compacted);
  const total = live.reduce((a, m) => a + (m.tokens || tokensOf(m.content)), 0);
  if (total < at || live.length <= keep) return [];
  let cut = live.length - keep;
  // Never split a tool call from its answers.
  while (cut < live.length && live[cut].role === 'tool') cut++;
  return live.slice(0, cut);
}
