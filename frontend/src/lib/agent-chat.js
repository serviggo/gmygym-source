// The coach chat's rules (views/AgentChat.jsx): the thread grouped by day, where a message came
// from, and how big a photo goes out. Pure.

export const CHANNELS = ['app']
export const MAX_IMAGES = 4
/** The longest side of a photo sent to the coach, and of the profile photo. */
export const CHAT_IMAGE_PX = 1280
export const PROFILE_IMAGE_PX = 512

/** A day key (YYYY-MM-DD, local) for a message time. */
export const dayKey = ms => { const d = new Date(ms); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0') }

/** The thread as [{ day, messages }], oldest first; a message gets `via` when its channel differs from the one before it. */
export function groupByDay(messages) {
  const out = []
  let prev = null
  for (const m of Array.isArray(messages) ? messages : []) {
    const day = dayKey(m.at)
    if (!out.length || out[out.length - 1].day !== day) out.push({ day, messages: [] })
    out[out.length - 1].messages.push({ ...m, via: m.channel !== 'app' && m.channel !== prev ? m.channel : null })
    prev = m.channel
  }
  return out
}

/** Messages merged by id, older pages first, no doubles. */
export function mergeMessages(have, incoming) {
  const by = new Map()
  for (const m of [...(have || []), ...(incoming || [])]) if (m && m.id != null) by.set(m.id, m)
  return [...by.values()].sort((a, b) => a.id - b.id)
}

/** The size to draw a w × h photo at so its longest side is at most `max`. */
export function fitSize(w, h, max) {
  const s = Math.min(1, max / Math.max(w, h || 1))
  return { w: Math.max(1, Math.round(w * s)), h: Math.max(1, Math.round(h * s)) }
}

/** A photo file shrunk to `max` px as a JPEG data URL (the browser does the drawing). */
export async function shrinkImage(file, max = CHAT_IMAGE_PX, quality = 0.82) {
  const url = URL.createObjectURL(file)
  try {
    const img = await new Promise((resolve, reject) => { const i = new Image(); i.onload = () => resolve(i); i.onerror = reject; i.src = url })
    const { w, h } = fitSize(img.naturalWidth || img.width, img.naturalHeight || img.height, max)
    const c = document.createElement('canvas')
    c.width = w; c.height = h
    c.getContext('2d').drawImage(img, 0, 0, w, h)
    return c.toDataURL('image/jpeg', quality)
  } finally { URL.revokeObjectURL(url) }
}

// A message that could not be sent from a notification waits here for the chat's text box.
let draft = ''
export const setChatDraft = text => { draft = String(text || '') }
export const takeChatDraft = () => { const d = draft; draft = ''; return d }
