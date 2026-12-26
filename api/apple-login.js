/* Sign in with Apple on the website: authorization code flow with a Services ID.
   (The iPhone app signs in natively and needs none of this: POST /api/login/apple/mobile.)

   GET /api/login/apple keeps a state and a nonce on the server (createStateStore, ten minutes) and
   the state in a short cookie, then sends the browser to Apple. Apple answers with a form POST to
   /api/login/apple/callback, the only way it hands over the name and address. That POST comes from
   appleid.apple.com, so the browser leaves the SameSite=Lax session cookie at home: the state
   cookie is SameSite=None for that reason alone, and who was signed in is noted when the trip
   starts, not read when it ends. A callback counts only when its state is the cookie's and still
   on the server: spent on first use, and never finished in another browser.

   Apple's client secret is a short JWT signed (ES256) with the team's .p8 key, made for each
   exchange. On when all four settings are there; the key is read from its file and never logged. */
import crypto from 'node:crypto';
import fs from 'node:fs';
import { STATE_TTL_MS } from './microsoft-login.js';

export const CALLBACK_PATH = '/api/login/apple/callback';
export const AUTHORIZE_URL = 'https://appleid.apple.com/auth/authorize';
export const TOKEN_URL = 'https://appleid.apple.com/auth/token';
export const STATE_COOKIE = 'apple_oauth';
const AUDIENCE = 'https://appleid.apple.com';
const SETTINGS = ['APPLE_WEB_CLIENT_ID', 'APPLE_TEAM_ID', 'APPLE_KEY_ID', 'APPLE_KEY_FILE'];

/**
 * The instance's settings for Apple on the website: { config, warning }. `config` is null when it
 * is off; `warning` says why when only part of it is set (names only, never a value).
 */
export function appleWebConfig(env, origin, readFile = f => fs.readFileSync(f, 'utf8')) {
  const v = Object.fromEntries(SETTINGS.map(k => [k, String(env[k] || '').trim()]));
  const missing = SETTINGS.filter(k => !v[k]);
  if (missing.length === SETTINGS.length) return { config: null, warning: null };
  const off = why => ({ config: null, warning: `Sign in with Apple on the website is OFF: ${why}.` });
  if (missing.length) return off(`${missing.join(', ')} missing`);
  // Apple takes no http address, and the state cookie needs Secure.
  if (!/^https:\/\//i.test(origin)) return off('ORIGIN is not https');
  let key;
  try { key = crypto.createPrivateKey(readFile(v.APPLE_KEY_FILE)); }
  catch { return off('APPLE_KEY_FILE is not a readable .p8 key'); }
  if (key.asymmetricKeyType !== 'ec' || key.asymmetricKeyDetails?.namedCurve !== 'prime256v1') return off('APPLE_KEY_FILE is not an Apple key (P-256)');
  return {
    config: {
      clientId: v.APPLE_WEB_CLIENT_ID, teamId: v.APPLE_TEAM_ID, keyId: v.APPLE_KEY_ID, key,
      redirectUri: origin.replace(/\/+$/, '') + CALLBACK_PATH, tokenUrl: env.APPLE_TOKEN_URL || TOKEN_URL
    },
    warning: null
  };
}

/** Where to send the browser. */
export function appleAuthUrl(cfg, state, nonce) {
  return AUTHORIZE_URL + '?' + new URLSearchParams({
    client_id: cfg.clientId, redirect_uri: cfg.redirectUri, response_type: 'code',
    response_mode: 'form_post', scope: 'name email', state, nonce
  }).toString().replace(/\+/g, '%20');
}

/** Apple's client secret: a five-minute JWT signed with the team's key. */
export function appleClientSecret(cfg, now = Date.now()) {
  const b64 = o => Buffer.from(JSON.stringify(o)).toString('base64url');
  const iat = Math.floor(now / 1000);
  const body = b64({ alg: 'ES256', kid: cfg.keyId }) + '.'
    + b64({ iss: cfg.teamId, iat, exp: iat + 300, aud: AUDIENCE, sub: cfg.clientId });
  return body + '.' + crypto.sign('sha256', Buffer.from(body), { key: cfg.key, dsaEncoding: 'ieee-p1363' }).toString('base64url');
}

/** Swaps the one-time code for the ID token. Throws an Error whose `reason` is Apple's error word. */
export async function appleRedeem(cfg, code, fetchFn = (...a) => fetch(...a)) {
  const fail = reason => Object.assign(new Error('Apple gave no ID token'), { reason });
  let r, body = null;
  try {
    r = await fetchFn(cfg.tokenUrl, {
      method: 'POST', redirect: 'error', signal: AbortSignal.timeout(10000),
      headers: { 'Content-Type': 'application/x-www-form-urlencoded', Accept: 'application/json' },
      body: new URLSearchParams({
        client_id: cfg.clientId, client_secret: appleClientSecret(cfg), code,
        grant_type: 'authorization_code', redirect_uri: cfg.redirectUri
      }).toString()
    });
    body = await r.json().catch(() => null);
  } catch { throw fail('unreachable'); }
  if (!r.ok || typeof body?.id_token !== 'string') throw fail(/^[a-z_]{1,40}$/.test(body?.error) ? body.error : `status ${r.status}`);
  return body.id_token;
}

/** The name Apple posts beside the code, on the first sign-in only. It names, it proves nothing. */
export function appleGivenName(raw) {
  if (typeof raw !== 'string' || raw.length > 2048) return {};
  try {
    const n = JSON.parse(raw)?.name;
    return n && typeof n === 'object' ? { givenName: n.firstName, familyName: n.lastName } : {};
  } catch { return {}; }
}

/** The cookie that ties the trip to this browser. SameSite=None: Apple's answer is a cross-site POST. */
export const stateCookie = state =>
  `${STATE_COOKIE}=${state}; Path=${CALLBACK_PATH}; Max-Age=${STATE_TTL_MS / 1000}; HttpOnly; Secure; SameSite=None`;
export const clearStateCookie = () =>
  `${STATE_COOKIE}=; Path=${CALLBACK_PATH}; Max-Age=0; HttpOnly; Secure; SameSite=None`;

/** The state in the Cookie header, or null. Two copies of the cookie are refused. */
export function readStateCookie(header) {
  const vals = String(header || '').split(';').map(p => p.trim())
    .filter(p => p.startsWith(STATE_COOKIE + '=')).map(p => p.slice(STATE_COOKIE.length + 1));
  return vals.length === 1 && /^[A-Za-z0-9_-]{43}$/.test(vals[0]) ? vals[0] : null;
}
