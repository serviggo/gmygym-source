// Support requests: the app's calls to the server (api/support/routes.js).
import { api, apiBlob } from './api.js'

const post = (path, body) => api(path, { method: 'POST', body: JSON.stringify(body || {}) })

/** Whether this server takes requests (signed in, with a database): else the app offers the email. */
export const supportOn = st => !!st?.user && !!st?.config?.support

export const myTickets = () => api('/api/support/tickets')
export const myTicket = id => api('/api/support/ticket?id=' + encodeURIComponent(id))
export const newTicket = body => post('/api/support/tickets', body)
export const replyTicket = (id, body, images) => post('/api/support/ticket/reply', { id, body, images })
export const setTicketStatus = (id, status) => post('/api/support/ticket/status', { id, status })
export const rateTicket = (id, rating, note) => post('/api/support/ticket/rate', { id, rating, note })
/** A screenshot as an object URL (the request needs the session, so no plain <img src>). */
export async function supportImage(id, admin = false) {
  return URL.createObjectURL(await apiBlob((admin ? '/api/admin/support/attachment?id=' : '/api/support/attachment?id=') + encodeURIComponent(id)))
}

// The team's side (views/AdminCockpitSupport.jsx).
const qs = params => Object.entries(params || {}).filter(([, v]) => v !== '' && v != null).map(([k, v]) => encodeURIComponent(k) + '=' + encodeURIComponent(v)).join('&')
export const adminTickets = params => api('/api/admin/support/tickets?' + qs(params))
export const adminTicket = id => api('/api/admin/support/ticket?id=' + encodeURIComponent(id))
export const adminReply = body => post('/api/admin/support/reply', body)
export const adminUpdate = body => post('/api/admin/support/update', body)
