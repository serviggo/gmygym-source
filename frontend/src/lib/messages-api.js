// The Message Center's routes (api/messages/): people, real trainers and dietitians, notices, files.
import { api, apiBlob } from './api.js'

const send = (path, method, body) => api(path, { method, body: JSON.stringify(body || {}) })
export const messagesOn = st => !!st?.user && !!st?.config?.messages

export const msgThreads = () => api('/api/messages/threads')
export const msgUnread = () => api('/api/messages/unread')
export const msgThread = (id, before = null) => api(`/api/messages/thread?id=${encodeURIComponent(id)}${before ? '&before=' + before : ''}`)
export const msgSend = (thread, text, files = []) => send('/api/messages/send', 'POST', { thread, text, files })
export const msgRead = thread => send('/api/messages/read', 'POST', { thread })
export const msgUpload = (thread, name, data) => send('/api/messages/upload', 'POST', { thread, name, data })
export const msgFileBlob = id => apiBlob('/api/messages/file?id=' + encodeURIComponent(id))
export const msgInvite = kind => send('/api/messages/invite', 'POST', { kind })
export const msgPreview = code => send('/api/messages/invite/preview', 'POST', { code })
export const msgRedeem = (code, access = null) => send('/api/messages/redeem', 'POST', { code, access })
export const msgBlock = (uid, on = true) => send('/api/messages/block', 'POST', { uid, on })
export const msgReport = (message, reason) => send('/api/messages/report', 'POST', { message, reason })
export const proGet = () => api('/api/messages/pro')
export const proApply = body => send('/api/messages/pro', 'PUT', body)
export const proClients = () => api('/api/messages/clients')
export const proClient = uid => api('/api/messages/client?uid=' + encodeURIComponent(uid))
export const proPropose = (uid, summary, changes, area = 'training') => send('/api/messages/client/propose', 'POST', { uid, summary, changes, area })
export const careAccess = (pro, access) => send('/api/messages/care', 'PUT', { pro, access })
export const careEnd = uid => send('/api/messages/care/end', 'POST', { uid })
export const adminMessages = () => api('/api/admin/messages')
export const adminPro = (uid, status) => send('/api/admin/messages/pro', 'POST', { uid, status })
export const adminReport = (id, action) => send('/api/admin/messages/report', 'POST', { id, action })
export const adminBroadcast = (title, body, audience) => send('/api/admin/messages/broadcast', 'POST', { title, body, audience })

/** The file picked, as a data URL for the upload: a photo is shrunk first, a PDF goes as it is. */
export const MAX_FILE_BYTES = 3.5 * 1024 * 1024
export const readDataUrl = file => new Promise((resolve, reject) => {
  const r = new FileReader()
  r.onload = () => resolve(String(r.result))
  r.onerror = () => reject(r.error)
  r.readAsDataURL(file)
})
