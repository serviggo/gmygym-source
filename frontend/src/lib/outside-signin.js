// Signing in with Microsoft and Apple (website and iPhone app).
//
// The website goes to the server (/api/login/microsoft), the server on to Microsoft and back to
// its callback (api/microsoft-login.js), which sends the browser to /?app signed in, or to
// /?microsoft=<what happened>: the sign-in screen words that when signed out, the app when a link
// from Settings comes back (components/OutsideSignIn.jsx). Apple on the website is the same trip
// (/api/login/apple, api/apple-login.js), back with ?apple=.
//
// The iPhone app signs in natively (MSAL for iOS and Sign in with Apple, the MicrosoftSignIn and
// AppleSignIn plugins in ios/App/App) and posts the ID token to the server it is built for. The
// answer is a pairing code, redeemed like the app's Google sign-in (lib/app-signin.js), so the
// phone gets the same session every paired phone has.
import { MOBILE } from './mobile.js'
import { HOME_SERVER } from './app-signin.js'
import { t } from './i18n.js'

/** What the server's ?microsoft= (or ?apple=) says, or null: a short lowercase word, nothing else. */
export function readReturn(search, provider = 'microsoft') {
  const v = new URLSearchParams(search || '').get(provider)
  return v && /^[a-z]{2,12}$/.test(v) ? v : null
}

/** Which provider's sign-in came back, and what it says: { provider, reason }, or null. */
export function readAnyReturn(search) {
  for (const provider of ['microsoft', 'apple']) {
    const reason = readReturn(search, provider)
    if (reason) return { provider, reason }
  }
  return null
}

/** The address bar's search without ?microsoft= and ?apple=, for history.replaceState. */
export function withoutReturn(search) {
  const q = new URLSearchParams(search || '')
  q.delete('microsoft')
  q.delete('apple')
  const s = q.toString()
  return s ? '?' + s.replace(/=(&|$)/g, '$1') : ''
}

/** Where the website's sign-in starts; `link` to link the account to the signed-in profile. */
export const startUrl = (base, link = false, provider = 'microsoft') => String(base || '/').replace(/\/+$/, '') + '/api/login/' + provider + (link ? '?link=1' : '')

const NAMES = { microsoft: 'Microsoft', apple: 'Apple', google: 'Google' }
export const providerName = p => NAMES[p] || p

/** The sentence for what happened (a server's reason, or the app's error code). */
export function returnMessage(reason, provider = 'microsoft') {
  switch (reason) {
    case 'cancelled': return t('{0} sign-in was cancelled.', providerName(provider))
    case 'expired': return t('The sign-in took too long or was started in another browser. Try again.')
    case 'exists': return t('A profile with this email address already exists. Sign in the way you usually do, then link this account in Settings.')
    case 'noemail': return t('This account doesn’t share an email address, so it can’t make a profile here.')
    case 'invite': return t('This account can’t sign in here.')
    case 'linked': return t('This account is already linked to your profile.')
    case 'taken': return t('This account is linked to another profile.')
    default: return t('{0} sign-in did not work. Try again.', providerName(provider))
  }
}

// ---- the iPhone app ----------------------------------------------------------------------------

// The plugins are handed out inside an object, as lib/app-signin.js explains: a Capacitor plugin
// answers every method name, `then` too, so returned bare it would be awaited as a promise.
let pluginsP = null
const plugins = () => pluginsP || (pluginsP = (async () => {
  if (!MOBILE) return null
  const { Capacitor, registerPlugin } = await import('@capacitor/core')
  if (Capacitor.getPlatform() !== 'ios') return null
  // An app built before these plugins has neither: the buttons stay away instead of failing.
  return {
    microsoft: Capacitor.isPluginAvailable('MicrosoftSignIn') ? registerPlugin('MicrosoftSignIn') : null,
    apple: Capacitor.isPluginAvailable('AppleSignIn') ? registerPlugin('AppleSignIn') : null
  }
})().catch(() => null))

/**
 * Which of Microsoft and Apple this phone can use with a server, from that server's config
 * (`config`, or asked at `base`): { microsoft, apple }, both false off the iPhone.
 */
export async function appProviders({ config, base = HOME_SERVER, fetchImpl = globalThis.fetch } = {}) {
  const p = await plugins()
  if (!p || (!config && !base)) return { microsoft: false, apple: false }
  let cfg = config
  if (!cfg) {
    try { cfg = await (await fetchImpl(base + '/api/config', { headers: { Accept: 'application/json' } })).json() } catch { cfg = {} }
  }
  return { microsoft: !!(cfg && cfg.microsoft && p.microsoft), apple: !!(cfg && cfg.apple && p.apple) }
}

/** The ID token from the native sign-in, as the server takes it; null when the person cancelled. */
export async function nativeToken(provider, loaded = plugins) {
  const p = await loaded()
  const plugin = p && p[provider]
  if (!plugin) throw Object.assign(new Error('not available'), { code: 'failed' })
  try {
    if (provider === 'microsoft') {
      const r = await plugin.signIn()
      return { idToken: r.idToken }
    }
    const r = await plugin.signIn()
    return { idToken: r.identityToken, nonce: r.nonce, name: { givenName: r.givenName || '', familyName: r.familyName || '' } }
  } catch (e) {
    if (e && e.code === 'cancelled') return null
    throw Object.assign(new Error(e?.message || 'failed'), { code: 'failed' })
  }
}

/**
 * Signs in with `provider` on this phone and connects to `base` through `connectToServer` (the
 * store's, which adopts the profile and asks `ask` about this phone's data). Resolves to 'ok' or
 * 'cancelled'; throws an Error whose `code` is the server's reason ('exists', 'invite', 'noemail')
 * or 'failed'.
 */
export async function signInNatively(provider, connectToServer, ask, { base = HOME_SERVER, fetchImpl = globalThis.fetch, loaded = plugins } = {}) {
  const token = await nativeToken(provider, loaded)
  if (!token) return 'cancelled'
  let r, body = {}
  try {
    r = await fetchImpl(`${base}/api/login/${provider}/mobile`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(token)
    })
    body = await r.json().catch(() => ({}))
  } catch { throw Object.assign(new Error('failed'), { code: 'failed' }) }
  if (!r.ok || typeof body.code !== 'string' || !/^[A-Z0-9]{8}$/.test(body.code)) {
    throw Object.assign(new Error(body.error || 'failed'), { code: body.code || 'failed' })
  }
  await connectToServer(base, body.code, ask)
  return 'ok'
}

/** The app's link: the native token to its server (`apiFn`, lib/api.js api), which keeps it waiting for a yes. Null when cancelled. */
export async function linkNatively(provider, apiFn, loaded = plugins) {
  const token = await nativeToken(provider, loaded)
  if (!token) return null
  return apiFn('/api/account/link/mobile', { method: 'POST', body: JSON.stringify({ provider, ...token }) })
}
