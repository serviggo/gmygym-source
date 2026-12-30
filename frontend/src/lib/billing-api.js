// Plans, credits and payments (api/billing/routes.js): an account's own plan page, and the
// admin's view of every account with its AI cost against what it paid. Thin, plus the few pure
// helpers the screens share.
import { api } from './api.js'

const post = (path, body) => api(path, { method: 'POST', body: JSON.stringify(body || {}) })

/** `store` 'apple' (the iPhone app): also what can be bought through Apple, and the id the purchase is filed under. */
export const billingMine = store => api('/api/billing' + (store ? '?store=' + store : ''))
export const billingCheckout = price => post('/api/billing/checkout', { price })
export const billingPortal = () => post('/api/billing/portal')

export const adminBillingOverview = bucket => api('/api/admin/billing/overview?bucket=' + encodeURIComponent(bucket))
export const adminBillingUsers = () => api('/api/admin/billing/users')
export const adminBillingUser = uid => api('/api/admin/billing/user?uid=' + encodeURIComponent(uid))
export const adminGrant = (uid, plan, days, note) => post('/api/admin/billing/grant', { uid, plan, days: days || null, note })
export const adminRevoke = body => post('/api/admin/billing/revoke', body)
export const adminCredits = (uid, credits, note) => post('/api/admin/billing/credits', { uid, credits, note })

/** 1499, 'USD' → "$14.99" in the reader's locale; a currency Intl does not know falls back to "14.99 XXX". */
export function money(minor, currency, locale) {
  const v = (Number(minor) || 0) / 100
  try { return new Intl.NumberFormat(locale || undefined, { style: 'currency', currency: String(currency || 'USD').toUpperCase() }).format(v) } catch { return v.toFixed(2) + ' ' + currency }
}
/** { USD: 999, EUR: 500 } → "$9.99 + €5.00"; nothing paid → "". */
export const moneyOf = (by, locale) => Object.entries(by || {}).filter(([, m]) => m).map(([c, m]) => money(m, c, locale)).join(' + ')
/** US dollars with enough decimals to see a cent's fraction: 0.0123 → "$0.012". */
export const usd = v => { const n = Number(v) || 0; return '$' + (Math.abs(n) >= 10 ? n.toFixed(0) : Math.abs(n) >= 1 ? n.toFixed(2) : n.toFixed(3)) }
/** Income in US dollars only (what can be set against the AI cost), in dollars. */
export const usdIncome = by => ((by && by.USD) || 0) / 100
/**
 * A series' bars scaled to one height: [{ t, cost, income, other }], `max` the tallest of cost and
 * USD income. Income in another currency cannot share the axis and is named beside the chart.
 */
export function chartOf(series) {
  const rows = (series || []).map(s => ({ t: s.t, cost: Number(s.costUsd) || 0, income: usdIncome(s.income), calls: s.calls || 0, other: Object.keys(s.income || {}).some(c => c !== 'USD' && s.income[c]) }))
  return { rows, max: Math.max(0.0001, ...rows.map(r => Math.max(r.cost, r.income))) }
}
/** Days left until `until` (ISO), at least 0; null without an end. */
export const daysLeft = (until, now = Date.now()) => (until ? Math.max(0, Math.ceil((Date.parse(until) - now) / 86400000)) : null)
