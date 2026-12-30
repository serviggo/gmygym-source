// Pro bought through Apple, in the iPhone app (ios/App/App/PurchasesPlugin.swift, api/billing/apple.js). StoreKit shows
// the price and takes the payment; what it hands back is a transaction signed by Apple, which the server checks and
// turns into the plan. A transaction is finished only after the server has it: until then StoreKit keeps it and
// hands it over again at the next start, so a payment is never lost to a dropped connection.
import { MOBILE } from './mobile.js'
import { api } from './api.js'

let pluginP = null
// Handed out inside an object: a Capacitor plugin answers `then` too (lib/app-signin.js).
const plugin = () => pluginP || (pluginP = (async () => {
  if (!MOBILE) return null
  const { Capacitor, registerPlugin } = await import('@capacitor/core')
  if (Capacitor.getPlatform() !== 'ios' || !Capacitor.isPluginAvailable('Purchases')) return null
  return { p: registerPlugin('Purchases') }
})().catch(() => null))

// Tells StoreKit the server has it. Nobody waits for the answer: it can stay away for a long time, and the plan is on
// already. One that never got through is handed over again at the next start, which changes nothing on the server.
const finish = (l, id) => { Promise.resolve(l.p.finish({ id })).catch(() => {}) }

const toServer = transaction => api('/api/billing/apple/verify', { method: 'POST', body: JSON.stringify({ transaction }) })

/** The products with Apple's own price text: [{ id, plan, interval, price, trialDays }]; [] when there is nothing to sell. */
export async function appleOffers(products, loaded = plugin) {
  const l = await loaded()
  if (!l || !products?.length) return []
  const r = await l.p.products({ ids: products.map(x => x.id) })
  return products.flatMap(x => { const hit = (r.products || []).find(y => y.id === x.id); return hit ? [{ ...x, price: hit.price, trialDays: hit.trialDays || 0 }] : [] })
}

/** Buys `id` for the account `token` stands for. → 'bought' | 'cancelled' | 'pending' (a parent has to agree first). */
export async function buyApple(id, token, { loaded = plugin, send = toServer } = {}) {
  const l = await loaded()
  if (!l) throw new Error('not available')
  const r = await l.p.purchase({ id, token })
  if (r.state !== 'bought') return r.state
  await send(r.transaction)
  finish(l, r.transactionId)
  return 'bought'
}

/**
 * Hands the server what StoreKit still holds: at the start, unfinished ones only; with `restore`, everything this
 * Apple account has paid for here. → { active: whether one of them gives Pro, other: whether one is another account's }
 */
export async function settleApple({ restore = false, loaded = plugin, send = toServer } = {}) {
  const out = { active: false, other: false }
  const l = await loaded()
  if (!l) return out
  const { transactions = [] } = restore ? await l.p.restore() : await l.p.unfinished()
  let failed = null
  for (const x of transactions) {
    try {
      const r = await send(x.transaction)
      if (r?.active) out.active = true
      finish(l, x.transactionId)
    } catch (e) { if (e?.data?.code === 'other-account') out.other = true; else failed = e }
  }
  // Someone who asked for a restore hears that the server could not be reached; the quiet check tries again later.
  if (failed && restore && !out.active) throw failed
  return out
}

/** Calls `cb` when StoreKit reports a transaction by itself: a renewal, or a purchase a parent agreed to. → stop */
export async function onAppleTransaction(cb, loaded = plugin) {
  const l = await loaded()
  if (!l) return () => {}
  const h = await l.p.addListener('transaction', cb)
  return () => h.remove()
}

export const APPLE_SUBSCRIPTIONS = 'https://apps.apple.com/account/subscriptions'
/** Apple's page to change or cancel: its own sheet in the app, the web page elsewhere. */
export async function manageApple(loaded = plugin) {
  const l = await loaded()
  if (l) { try { await l.p.manage(); return } catch { /* the web page does the same */ } }
  window.open(APPLE_SUBSCRIPTIONS, '_blank', 'noopener')
}
