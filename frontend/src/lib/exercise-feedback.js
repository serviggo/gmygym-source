// What someone thinks of an exercise: a thumbs up or down and a comment, on the detail sheet
// (components/ExerciseFeedback.jsx). Kept in the synced state as S.exFeedback[exId] =
// { v: 1 | -1 | 0, c: comment, on: '3d' | 'clip' (what was showing when they rated it, so a rating
// of the animation can be told from one of the exercise), orig: true when they want the original
// clip instead of the 3D movement, _ts }, one stamped entry per exercise (sync-merge.js
// STAMPED_MAPS), so the phone's thumbs down and the laptop's comment on another exercise both survive a sync. Clearing keeps the
// key with v 0 and no comment, so a sync cannot bring the old rating back.
//
// A thumbs down given while the 3D movement was showing means the movement looked wrong to them:
// the exercise falls back to its original clip and still for them (components/Media.jsx), until
// they switch back. The coach agent reads the ratings (api/agent/tools.js exercise_feedback) and
// the owner sees them all (GET /api/admin/exercise-feedback).

export const COMMENT_MAX = 500

const isMap = v => !!v && typeof v === 'object' && !Array.isArray(v)

/** The person's feedback on exercise `id`: { v, c, orig, on? } or null when they gave none. */
export function feedbackOf(S, id) {
  const f = isMap(S?.exFeedback) ? S.exFeedback[id] : null
  if (!isMap(f)) return null
  const v = f.v === 1 || f.v === -1 ? f.v : 0
  const c = typeof f.c === 'string' ? f.c : ''
  if (!v && !c && !f.orig) return null
  return { v, c, orig: f.orig === true, ...(f.on === '3d' || f.on === 'clip' ? { on: f.on } : {}) }
}

/** S.exFeedback with exercise `id` changed by `patch` ({ v?, c?, orig?, on? }), stamped `now`. */
export function withFeedback(S, id, patch, now = Date.now()) {
  const map = isMap(S?.exFeedback) ? S.exFeedback : {}
  const was = feedbackOf(S, id) || { v: 0, c: '', orig: false }
  const next = { ...was, ...patch }
  const v = next.v === 1 || next.v === -1 ? next.v : 0
  const c = String(next.c ?? '').slice(0, COMMENT_MAX)
  const on = next.on === '3d' || next.on === 'clip' ? next.on : undefined
  return { ...map, [id]: { v, c, ...(on ? { on } : {}), ...(next.orig ? { orig: true } : {}), _ts: now } }
}

/** A tap on a thumb: the same one again takes it back. With `on3d`, a thumbs down there switches to the original clip. */
export function withThumb(S, id, v, { on3d = false } = {}, now = Date.now()) {
  const was = feedbackOf(S, id)
  const same = was?.v === v
  return withFeedback(S, id, { v: same ? 0 : v, on: on3d ? '3d' : 'clip', ...(v === -1 && on3d && !same ? { orig: true } : {}) }, now)
}

/** Whether exercise `id` should show its original clip instead of the 3D movement. */
export const wantsOriginal = (S, id) => feedbackOf(S, id)?.orig === true

/** The exercises they rated down, for anything that suggests exercises (swaps, the picker). */
export function ratedDown(S) {
  const out = new Set()
  if (isMap(S?.exFeedback)) for (const id of Object.keys(S.exFeedback)) if (feedbackOf(S, id)?.v === -1) out.add(id)
  return out
}
