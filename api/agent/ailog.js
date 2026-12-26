// What the cockpit's request log keeps of a model call (afitapp, billing/cockpit.js): the prompt
// and the answer as text, short enough to store, and never the pixels of a photo. Pure.

export const PROMPT_MAX = 120000, RESPONSE_MAX = 40000;

export const clip = (s, max) => { const t = String(s ?? ''); return t.length > max ? t.slice(0, max) + `\n… [${t.length - max} more characters not kept]` : t; };

/** Chat messages as they were sent, a photo's data replaced by its size: JSON text. */
export function promptText(messages, max = PROMPT_MAX) {
  const lean = (Array.isArray(messages) ? messages : []).map(m => {
    if (!m || !Array.isArray(m.content)) return m;
    return { ...m, content: m.content.map(part => {
      const url = part?.image_url?.url || (typeof part?.image_url === 'string' ? part.image_url : '');
      if (part?.type === 'file' || part?.type === 'input_file') return { type: part.type, file: `[document, about ${Math.round((String(part.file?.file_data || part.file_data || '').length * 3) / 4 / 1024)} KB]` };
      if (part?.type === 'image_url' || part?.type === 'input_image') return { type: part.type, image: `[photo, about ${Math.round((String(url).length * 3) / 4 / 1024)} KB]` };
      return part;
    }) };
  });
  return clip(JSON.stringify(lean), max);
}

/** An assistant message as text: its words, then the tools it called. */
export function responseText(message, max = RESPONSE_MAX) {
  const calls = (message?.tool_calls || []).map(c => `→ ${c.function?.name || 'tool'}(${c.function?.arguments || ''})`);
  return clip([String(message?.content || '').trim(), ...calls].filter(Boolean).join('\n'), max);
}

/**
 * A provider's request and answer over HTTP (the Coach's jobs), as the log keeps them.
 * `body` is the JSON text sent; `json` the parsed answer (Chat Completions or Responses shape).
 */
export function httpPrompt(body, max = PROMPT_MAX) {
  try {
    const j = JSON.parse(body);
    const m = j.messages || j.input;
    return Array.isArray(m) ? promptText(m, max) : clip(typeof m === 'string' ? m : JSON.stringify(m ?? j), max);
  } catch { return clip(body, max); }
}
export function httpResponse(json, max = RESPONSE_MAX) {
  if (!json || typeof json !== 'object') return '';
  const chat = json.choices?.[0]?.message;
  if (chat) return responseText(chat, max);
  if (typeof json.output_text === 'string') return clip(json.output_text, max);
  if (Array.isArray(json.output)) {
    const text = json.output.flatMap(o => (o.content || []).map(c => c.text || '')).filter(Boolean).join('\n');
    if (text) return clip(text, max);
  }
  if (Array.isArray(json.content)) return clip(json.content.map(c => c.text || '').filter(Boolean).join('\n'), max); // Anthropic
  return json.error ? clip(JSON.stringify(json.error), max) : '';
}

// Of everything an OpenAI key lists, the models that answer a chat: not pictures, speech,
// transcription, realtime, moderation or embeddings.
const NOT_CHAT = /(image|audio|realtime|transcribe|whisper|tts|moderation|embedding|^gpt-live|search-api|^dall-e|^sora|^babbage|^davinci|^omni-)/;
export const isChatModel = id => typeof id === 'string' && !NOT_CHAT.test(id) && /^(gpt-|o\d|chatgpt|chat-latest|ft:)/.test(id);
export const isEmbeddingModel = id => typeof id === 'string' && id.includes('embedding');
