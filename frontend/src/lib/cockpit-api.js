// The admin cockpit (views/AdminCockpit.jsx): its calls to the server (api/billing/cockpit.js,
// api/billing/routes.js, the admin user routes of api/server.js) and the pure helpers its tables,
// chart and forms share. English only, like the rest of the admin area.
import { api } from './api.js'

const post = (path, body) => api(path, { method: 'POST', body: JSON.stringify(body || {}) })
const qs = params => Object.entries(params || {}).filter(([, v]) => v !== '' && v != null).map(([k, v]) => encodeURIComponent(k) + '=' + encodeURIComponent(v)).join('&')

export const aiRequests = params => api('/api/admin/ai/requests?' + qs(params))
export const aiRequest = id => api('/api/admin/ai/request?id=' + encodeURIComponent(id))
export const aiStats = days => api('/api/admin/ai/stats?days=' + encodeURIComponent(days))
export const aiModels = refresh => api('/api/admin/ai/models' + (refresh ? '?refresh=1' : ''))
export const aiModelTest = model => post('/api/admin/ai/models/test', { model })
export const aiSaveSettings = body => post('/api/admin/ai/settings', body)
export const adminPlans = () => api('/api/admin/billing/plans')
export const adminSavePlan = plan => post('/api/admin/billing/plan', plan)
export const adminSavePrice = price => post('/api/admin/billing/price', price)
export const adminSaveCosts = costs => post('/api/admin/billing/costs', { costs })
export const adminAccounts = () => api('/api/admin/users')
export const adminBan = (id, disabled) => post('/api/admin/user/disable', { id, disabled })
export const adminExerciseFeedback = () => api('/api/admin/exercise-feedback')

/* ---------------- numbers as the cockpit prints them ---------------- */

/** 420 → "420 ms", 1800 → "1.8 s", 61000 → "1 min 1 s"; nothing measured → "–". */
export function duration(ms) {
  if (ms == null || !Number.isFinite(Number(ms))) return '–'
  const n = Math.max(0, Math.round(Number(ms)))
  if (n < 1000) return n + ' ms'
  if (n < 60000) return (n / 1000).toFixed(n < 10000 ? 1 : 0) + ' s'
  return Math.floor(n / 60000) + ' min ' + Math.round((n % 60000) / 1000) + ' s'
}
/** 1284 → "1,284", 12940 → "12.9K", 4200000 → "4.2M". */
export function compact(n) {
  const v = Number(n) || 0
  if (Math.abs(v) < 10000) return Math.round(v).toLocaleString('en-US')
  if (Math.abs(v) < 1e6) return (v / 1000).toFixed(v < 100000 ? 1 : 0) + 'K'
  return (v / 1e6).toFixed(1) + 'M'
}
/** A cost in US dollars with the decimals its size needs: 0.00071 → "$0.0007", 0.071 → "$0.071", 12.5 → "$12.50". */
export function cost(v) {
  const n = Number(v) || 0, a = Math.abs(n)
  if (a === 0) return '$0'
  return (n < 0 ? '-$' : '$') + (a >= 100 ? a.toFixed(0) : a >= 1 ? a.toFixed(2) : a >= 0.01 ? a.toFixed(3) : a.toFixed(4))
}
/** A date and time for a table row: "12 Nov, 20:15". */
export const when = (d, locale) => (d ? new Date(d).toLocaleString(locale, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', hour12: false }) : '–')
export const dayOf = (d, locale) => (d ? new Date(d).toLocaleDateString(locale, { day: 'numeric', month: 'short', year: 'numeric' }) : '–')

/** Clean axis steps from 0 up to at least `max`: niceTicks(0.83) → [0, 0.25, 0.5, 0.75, 1]. */
export function niceTicks(max, count = 4) {
  const m = Number(max) > 0 ? Number(max) : 1
  const raw = m / count, pow = 10 ** Math.floor(Math.log10(raw)), f = raw / pow
  const step = (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10) * pow
  const out = []
  for (let v = 0; v < m + step * 0.999; v += step) out.push(Math.round(v * 1e6) / 1e6)
  return out
}

/* ---------------- accounts ---------------- */

/**
 * The accounts of the instance (GET /api/admin/users) with what billing knows of each
 * (GET /api/admin/billing/users), one row per account. Billing off → the plan columns are empty.
 */
export function mergeUsers(accounts, billing) {
  const by = new Map((billing || []).map(b => [b.id, b]))
  return (accounts || []).map(a => {
    const b = by.get(a.id) || {}
    return {
      id: a.id, name: a.name || b.name || '', email: b.email || a.email || '', created: a.created || b.created || null,
      banned: !!a.disabled, admin: !!a.admin, owner: !!a.owner, workouts: a.workouts || 0, lastSync: a.lastSync || null,
      plan: b.plan || 'free', planName: b.planName || 'Free', ai: !!b.ai, until: b.until || null, source: b.source || null,
      credits: b.credits === undefined ? 0 : b.credits, monthly: b.monthly ?? 0,
      cost30: b.cost?.d30 || 0, costTotal: b.cost?.total || 0, costToday: b.cost?.today || 0, calls: b.calls || 0, lastAi: b.lastAi || null,
      paid: b.paid || {}, paidUsd: ((b.paid || {}).USD || 0) / 100, subscription: b.subscription || null,
    }
  })
}
/** `status`: '' | 'active' | 'banned' | 'admin' | 'paying'. `q` matches the name, e-mail or id. */
export function filterUsers(rows, { q = '', plan = '', status = '' } = {}) {
  const f = q.trim().toLowerCase()
  return rows.filter(u => (!f || u.name.toLowerCase().includes(f) || u.email.toLowerCase().includes(f) || u.id.toLowerCase().includes(f))
    && (!plan || u.plan === plan)
    && (!status || (status === 'banned' ? u.banned : status === 'active' ? !u.banned : status === 'admin' ? u.admin : status === 'paying' ? !!u.subscription : true)))
}
const SORT = {
  name: u => u.name.toLowerCase(), plan: u => u.planName.toLowerCase(), credits: u => (u.credits == null ? Infinity : u.credits),
  cost30: u => u.cost30, costTotal: u => u.costTotal, paid: u => u.paidUsd, calls: u => u.calls, lastAi: u => u.lastAi || '',
  workouts: u => u.workouts, lastSync: u => u.lastSync || 0, created: u => u.created || '',
}
/** Sorted copy by column `key`; `dir` 1 ascending, -1 descending. Ties keep their order. */
export function sortUsers(rows, key, dir = -1) {
  const get = SORT[key] || SORT.name
  return rows.map((u, i) => [u, i]).sort(([a, i], [b, j]) => { const x = get(a), y = get(b); return (x < y ? -1 : x > y ? 1 : 0) * dir || i - j }).map(([u]) => u)
}

/* ---------------- a logged request ---------------- */

/**
 * The prompt of a logged request as the parts to show: [{ role, text, tools }]. The log keeps a
 * chat as the JSON of its messages (api/agent/ailog.js); anything else is shown as it is.
 */
export function promptParts(prompt) {
  if (!prompt) return []
  let j
  try { j = JSON.parse(prompt) } catch { return [{ role: 'prompt', text: String(prompt), tools: [] }] }
  if (!Array.isArray(j)) return [{ role: 'prompt', text: typeof j === 'string' ? j : JSON.stringify(j, null, 2), tools: [] }]
  return j.map(m => {
    const c = m?.content
    const text = typeof c === 'string' ? c : Array.isArray(c) ? c.map(p => (typeof p === 'string' ? p : p?.text || p?.image || (p?.type ? '[' + p.type + ']' : ''))).filter(Boolean).join('\n') : c == null ? '' : JSON.stringify(c, null, 2)
    return { role: String(m?.role || 'message'), text, tools: (m?.tool_calls || []).map(t => `${t?.function?.name || 'tool'}(${t?.function?.arguments || ''})`) }
  })
}

/* ---------------- models and money ---------------- */

/** A model id that names a dated snapshot of another ("gpt-5.5-2026-04-23"). */
export const isSnapshot = id => /-\d{4}-\d{2}-\d{2}$/.test(id)
/** The chat models to offer in a picker: no dated snapshots unless asked, newest first as given. */
export const pickable = (models, { snapshots = false } = {}) => (models || []).filter(m => m.chat && (snapshots || !isSnapshot(m.id)))
/** [1.25, 0.125, 10] → "$1.25 / $0.125 / $10" (input, cached input, output per million tokens). */
export const priceText = p => (Array.isArray(p) ? p.map(v => '$' + Number(v)).join(' / ') : 'no price set')
/** "9.99" → 999 minor units; not a positive amount → null. */
export function toMinor(text) {
  const n = Number(String(text ?? '').replace(',', '.').trim())
  return Number.isFinite(n) && n > 0 ? Math.round(n * 100) : null
}
export const fromMinor = minor => (minor == null ? '' : (Number(minor) / 100).toFixed(2))
/** The price of a plan for an interval, of what the server lists: prices → { month, year }. */
export function planPrices(prices, planId) {
  const mine = (prices || []).filter(p => p.plan === planId && p.provider === 'stripe')
  return { month: mine.find(p => p.interval === 'month') || null, year: mine.find(p => p.interval === 'year') || null }
}
