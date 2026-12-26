// The coach agent's routes (api/agent/routes.js): the one conversation, the profile, the
// channels. Thin: lib/agent-chat.js holds the rules the screens follow.
import { api, apiBlob } from './api.js'
import { featureOn } from './coach-features.js'

const send = (path, method, body) => api(path, { method, body: JSON.stringify(body || {}) })

/** Whether this server runs the coach agent for a signed-in account (GET /api/config `agent`). */
export const agentOn = st => !!st?.user && !!st?.config?.agent && featureOn(st, 'chat')

export const agentStatus = () => api('/api/agent/status')
export const agentMessages = (coach = null, before = null) => {
  const q = new URLSearchParams()
  if (coach) q.set('coach', coach)
  if (before) q.set('before', before)
  const s = q.toString()
  return api('/api/agent/messages' + (s ? '?' + s : ''))
}
// The device's time zone goes along, so "remind me at 7" means 7 where the person is.
const deviceTz = () => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone || null } catch { return null } }
export const agentSend = (text, images = [], coach = null, context = null) => send('/api/agent/messages', 'POST', { text, images, coach, tz: deviceTz(), ...(context ? { context } : {}) })
// The shared plan's saved versions (api/agent/plan-versions.js), and taking it back to one.
export const planHistory = () => api('/api/agent/plan/history')
export const planRestore = (version, domain = 'training') => send('/api/agent/plan/restore', 'POST', { version, domain })
// A coach's card in the chat: accept, reject or revert (api/agent/cards.js).
export const cardDecide = (id, decision, pick = 0) => send('/api/agent/cards/decide', 'POST', { id, decision, pick })
// Everything coaches read or did, and flagging a look as unnecessary.
export const agentActivity = (coach = null) => api('/api/agent/activity' + (coach ? '?coach=' + encodeURIComponent(coach) : ''))
export const activityReport = (id, reported = true, reason = '') => send('/api/agent/activity/report', 'POST', { id, reported, reason })
export const agentSaveProfile = profile => send('/api/agent/profile', 'PUT', profile)
export const agentSavePhoto = dataUrl => send('/api/agent/profile/photo', 'PUT', { image: dataUrl })
export const agentLink = kind => send('/api/agent/link', 'POST', { kind })
export const agentUnlink = kind => send('/api/agent/unlink', 'POST', { kind })
/** An image of the conversation, or the profile photo, as an object URL (the session goes along). */
export async function agentImage(path) {
  const blob = await apiBlob(path)
  return URL.createObjectURL(blob)
}
export const attachmentPath = id => '/api/agent/attachment?id=' + encodeURIComponent(id)
export const PHOTO_PATH = '/api/agent/profile/photo'

/** A restaurant menu read and picked from for the next meal (POST /api/agent/menu): { url } or { images } or { pdf }. */
export const readMenu = body => send('/api/agent/menu', 'POST', body)
