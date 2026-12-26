// Signing the phone app in to the server it is built for (VITE_SERVER_URL, the gmygym builds) with
// Google. Google refuses its sign-in page inside the app's web view, so the page opens in Apple's own
// sign-in browser (ios/App/App/WebSignInPlugin.swift) at the server's /api/login/google?app=<challenge>.
// The server sends that browser back to <scheme>://auth?code=<pairing code> (or ?error=<why>), and the
// code is redeemed like any pairing code (lib/remote.js connect), with the secret behind the challenge:
// a code caught on its way back is no use without it (PKCE, RFC 7636, api/google-login.js).
import { MOBILE } from './mobile.js'
import { APP_NAME } from './brand.js'
import { normalizeServerUrl } from './remote.js'

const ENV = import.meta.env || {}

/** The server this build belongs to, or null for a build that asks (plain gmygym). */
export const HOME_SERVER = normalizeServerUrl(ENV.VITE_SERVER_URL || '')

/** The address the server sends the sign-in browser back to (api/server.js APP_SCHEME). */
export const APP_SCHEME = APP_NAME.toLowerCase().replace(/[^a-z0-9]/g, '')

const b64url = bytes => btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')

/** A fresh secret (43 characters of base64url) and its S256 challenge. */
export async function makeVerifier(cryptoImpl = globalThis.crypto) {
  const verifier = b64url(cryptoImpl.getRandomValues(new Uint8Array(32)))
  const hash = await cryptoImpl.subtle.digest('SHA-256', new TextEncoder().encode(verifier))
  return { verifier, challenge: b64url(new Uint8Array(hash)) }
}

/** Where the sign-in starts. */
export const startUrl = (base, challenge) => `${base}/api/login/google?app=${encodeURIComponent(challenge)}`

/**
 * What the server's answer says: { code } signed in, { error } why not ('cancelled', 'invite',
 * 'unverified', 'failed'), or { error: 'failed' } for anything that is not its answer at all.
 */
export function readCallback(url, scheme = APP_SCHEME) {
  let u
  try { u = new URL(url) } catch { return { error: 'failed' } }
  if (u.protocol !== scheme + ':') return { error: 'failed' }
  const code = u.searchParams.get('code')
  if (code && /^[A-Z0-9]{8}$/.test(code)) return { code }
  const why = u.searchParams.get('error')
  return { error: ['cancelled', 'invite', 'unverified'].includes(why) ? why : 'failed' }
}

// The iPhone app has the sign-in browser (WebSignInPlugin.swift); Android has no such plugin yet.
// The plugin is handed out inside an object, as lib/device-auth.js does: a Capacitor plugin answers
// every method name, `then` too, so returned bare from an async function it is awaited as a promise
// and calls a native `then` that does not exist (which hid the Google button on 2026-11-18).
let pluginP = null
const webSignIn = () => pluginP || (pluginP = (async () => {
  if (!MOBILE) return null
  const { Capacitor, registerPlugin } = await import('@capacitor/core')
  return Capacitor.getPlatform() === 'ios' ? { WebSignIn: registerPlugin('WebSignIn') } : null
})().catch(() => null))

/** Whether this app can sign in with Google here (a gmygym build, on a phone with the sign-in browser). */
export async function googleSignInAvailable() {
  return !!(HOME_SERVER && await webSignIn())
}

/**
 * Signs in with Google and connects to HOME_SERVER through `connectToServer` (the store's, which
 * adopts the profile and asks `ask` about this phone's data). Resolves to 'ok' or 'cancelled';
 * throws an Error whose `code` is 'invite', 'unverified' or 'failed' otherwise.
 */
export async function signInWithGoogle(connectToServer, ask) {
  const plugin = await webSignIn()
  if (!plugin || !HOME_SERVER) throw Object.assign(new Error('Google sign-in is not available here'), { code: 'failed' })
  const { verifier, challenge } = await makeVerifier()
  let back
  try { back = (await plugin.WebSignIn.start({ url: startUrl(HOME_SERVER, challenge), scheme: APP_SCHEME })).url }
  catch (e) {
    if (e && e.code === 'cancelled') return 'cancelled'
    throw Object.assign(new Error(e?.message || 'failed'), { code: 'failed' })
  }
  const r = readCallback(back)
  if (r.error === 'cancelled') return 'cancelled'
  if (r.error) throw Object.assign(new Error(r.error), { code: r.error })
  await connectToServer(HOME_SERVER, r.code, ask, verifier)
  return 'ok'
}
