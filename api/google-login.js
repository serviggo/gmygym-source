/* Sign in with Google (OpenID Connect, authorization-code flow), for an instance that sets
   GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET. No dependency: the browser is sent to Google, comes
   back with a one-time code, and the server swaps that code for an ID token straight from
   Google's token endpoint. A token fetched that way, over TLS, from the issuer itself, needs no
   signature check (OpenID Connect Core 3.1.3.7); its claims are still checked here.

   The pure pieces live in this file so they can be tested without a server or a network. */
import crypto from 'node:crypto';

const AUTH_URL = 'https://accounts.google.com/o/oauth2/v2/auth';
const TOKEN_URL = 'https://oauth2.googleapis.com/token';
const ISSUERS = new Set(['https://accounts.google.com', 'accounts.google.com']);
const STATE_COOKIE = 'g_oauth';
const STATE_TTL = 600; // seconds a sign-in may take between leaving and coming back

/** The instance's Google settings, or null when it has none (the routes are then absent). */
function googleConfig(env, origin) {
  const clientId = String(env.GOOGLE_CLIENT_ID || '').trim();
  const clientSecret = String(env.GOOGLE_CLIENT_SECRET || '').trim();
  if (!clientId || !clientSecret) return null;
  return {
    clientId, clientSecret,
    redirectUri: origin.replace(/\/+$/, '') + '/api/login/google/callback',
    only: /^(1|true|yes|on)$/i.test(env.GOOGLE_LOGIN_ONLY || '')
  };
}

const randomToken = () => crypto.randomBytes(24).toString('base64url');

function authUrl(cfg, state, nonce) {
  const q = new URLSearchParams({
    client_id: cfg.clientId, redirect_uri: cfg.redirectUri, response_type: 'code',
    scope: 'openid email profile', state, nonce, prompt: 'select_account'
  });
  return AUTH_URL + '?' + q;
}

/** The cookie that ties the trip to Google to this browser: "state.nonce", readable only here.
    A sign-in started by the phone app (?app=, the hash of a secret the app keeps) adds that hash
    as a third part, so the way back knows to hand the app a code instead of a cookie. */
function stateCookie(state, nonce, secure, app = '') {
  return `${STATE_COOKIE}=${state}.${nonce}${app ? '.' + app : ''}; Path=/api/login/google; Max-Age=${STATE_TTL}; HttpOnly;${secure ? ' Secure;' : ''} SameSite=Lax`;
}
const clearStateCookie = secure =>
  `${STATE_COOKIE}=; Path=/api/login/google; Max-Age=0; HttpOnly;${secure ? ' Secure;' : ''} SameSite=Lax`;

/** { state, nonce } (and `app` when the phone app started it) from the Cookie header, or null.
    Two copies of the cookie are refused. */
function readStateCookie(header) {
  const vals = String(header || '').split(';').map(p => p.trim())
    .filter(p => p.startsWith(STATE_COOKIE + '=')).map(p => p.slice(STATE_COOKIE.length + 1));
  if (vals.length !== 1) return null;
  const m = /^([A-Za-z0-9_-]{16,64})\.([A-Za-z0-9_-]{16,64})(?:\.([A-Za-z0-9_-]{43}))?$/.exec(vals[0]);
  if (!m) return null;
  return m[3] ? { state: m[1], nonce: m[2], app: m[3] } : { state: m[1], nonce: m[2] };
}

/** The app's challenge from ?app=: the base64url SHA-256 of its secret (43 characters), or ''. */
const appChallenge = v => (/^[A-Za-z0-9_-]{43}$/.test(String(v || '')) ? String(v) : '');

/** Whether `verifier` is the secret whose hash is `challenge` (PKCE's S256, RFC 7636 4.6). */
function verifierMatches(verifier, challenge) {
  if (typeof verifier !== 'string' || !/^[A-Za-z0-9._~-]{43,128}$/.test(verifier)) return false;
  return sameText(crypto.createHash('sha256').update(verifier).digest('base64url'), challenge);
}

const sameText = (a, b) => {
  const x = Buffer.from(String(a)), y = Buffer.from(String(b));
  return x.length === y.length && crypto.timingSafeEqual(x, y);
};

/** The claims of an ID token (its middle part), or null when it is not one. */
function decodeIdToken(jwt) {
  const parts = String(jwt || '').split('.');
  if (parts.length !== 3) return null;
  try {
    const claims = JSON.parse(Buffer.from(parts[1], 'base64url').toString('utf8'));
    return claims && typeof claims === 'object' && !Array.isArray(claims) ? claims : null;
  } catch { return null; }
}

/**
 * Who the token says signed in: { sub, email, name }, or { error } naming what was wrong.
 * An address Google has not verified is refused, since the address is what the person sees.
 */
function checkClaims(claims, { clientId, nonce, now = Date.now() }) {
  if (!claims) return { error: 'token' };
  if (!ISSUERS.has(claims.iss)) return { error: 'issuer' };
  const aud = Array.isArray(claims.aud) ? claims.aud : [claims.aud];
  if (!aud.includes(clientId) || (aud.length > 1 && claims.azp !== clientId)) return { error: 'audience' };
  if (typeof claims.exp !== 'number' || claims.exp * 1000 <= now - 60000) return { error: 'expired' };
  if (typeof claims.nonce !== 'string' || !sameText(claims.nonce, nonce)) return { error: 'nonce' };
  if (typeof claims.sub !== 'string' || !/^[0-9]{1,255}$/.test(claims.sub)) return { error: 'subject' };
  if (typeof claims.email !== 'string' || claims.email_verified !== true) return { error: 'email' };
  const email = claims.email.trim().toLowerCase().slice(0, 254);
  const shown = typeof claims.name === 'string' ? claims.name.trim() : '';
  return { sub: claims.sub, email, name: (shown || email.split('@')[0]).slice(0, 40) };
}

/** Swaps the one-time code for Google's answer. Resolves to the ID token, or null. */
async function exchangeCode(cfg, code, fetchFn = fetch) {
  let r;
  try {
    r = await fetchFn(TOKEN_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded', Accept: 'application/json' },
      body: new URLSearchParams({
        code, client_id: cfg.clientId, client_secret: cfg.clientSecret,
        redirect_uri: cfg.redirectUri, grant_type: 'authorization_code'
      }).toString(),
      signal: AbortSignal.timeout(10000)
    });
  } catch { return null; }
  if (!r.ok) return null;
  const body = await r.json().catch(() => null);
  return body && typeof body.id_token === 'string' ? body.id_token : null;
}

export {
  googleConfig, randomToken, authUrl, stateCookie, clearStateCookie, readStateCookie, sameText,
  appChallenge, verifierMatches, decodeIdToken, checkClaims, exchangeCode, STATE_COOKIE, AUTH_URL, TOKEN_URL
};
