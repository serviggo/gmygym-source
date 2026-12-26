/* Sign in with Microsoft on the website: personal accounts only (the "consumers" authority),
   authorization code flow with PKCE through MSAL for Node as a confidential client.

   GET /api/login/microsoft keeps a state, a PKCE verifier and a nonce on the server (a Map, ten
   minutes) and the state in a short cookie, then sends the browser to Microsoft. Microsoft sends
   it back to /auth/microsoft/callback, the address registered in Azure for this app. A callback
   counts only when its state is the cookie's and still on the server: spent on first use, it
   cannot be replayed, and a sign-in started in one browser cannot be finished in another.

   On when MICROSOFT_CLIENT_ID and MICROSOFT_CLIENT_SECRET are both set; the secret is read from
   the environment only and never logged. The pure pieces are here so they can be tested without
   Microsoft. */
import crypto from 'node:crypto';
import { MICROSOFT_ISSUER, MICROSOFT_JWKS } from './id-tokens.js';

export const AUTHORITY = 'https://login.microsoftonline.com/consumers';
export const SCOPES = ['openid', 'profile', 'email', 'offline_access'];
export const CALLBACK_PATH = '/auth/microsoft/callback';
export const STATE_COOKIE = 'ms_oauth';
export const STATE_TTL_MS = 10 * 60000;

// What MSAL would otherwise look up on its first sign-in (the consumers authority's OpenID
// configuration and the cloud's aliases), given so a sign-in never waits on that lookup.
// The addresses are Microsoft's published ones (read 2026-11-25); MSAL still checks them.
const AUTHORITY_METADATA = JSON.stringify({
  authorization_endpoint: `${AUTHORITY}/oauth2/v2.0/authorize`,
  token_endpoint: `${AUTHORITY}/oauth2/v2.0/token`,
  end_session_endpoint: `${AUTHORITY}/oauth2/v2.0/logout`,
  issuer: MICROSOFT_ISSUER,
  jwks_uri: MICROSOFT_JWKS
});
const CLOUD_METADATA = JSON.stringify({
  tenant_discovery_endpoint: `${AUTHORITY}/v2.0/.well-known/openid-configuration`,
  'api-version': '1.1',
  metadata: [{
    preferred_network: 'login.microsoftonline.com', preferred_cache: 'login.windows.net',
    aliases: ['login.microsoftonline.com', 'login.windows.net', 'login.microsoft.com', 'sts.windows.net']
  }]
});

/** The instance's Microsoft settings, or null when it has not got both (the routes are then absent). */
export function microsoftConfig(env, origin) {
  const clientId = String(env.MICROSOFT_CLIENT_ID || '').trim();
  const clientSecret = String(env.MICROSOFT_CLIENT_SECRET || '').trim();
  if (!clientId || !clientSecret) return null;
  return { clientId, clientSecret, authority: AUTHORITY, redirectUri: origin.replace(/\/+$/, '') + CALLBACK_PATH };
}

/** The start-up warning for half the settings (names only, never a value), or null. */
export function microsoftWarning(env) {
  const id = !!String(env.MICROSOFT_CLIENT_ID || '').trim();
  const secret = !!String(env.MICROSOFT_CLIENT_SECRET || '').trim();
  if (id === secret) return null;
  return `Sign in with Microsoft is OFF: ${id ? 'MICROSOFT_CLIENT_ID' : 'MICROSOFT_CLIENT_SECRET'} is set but ${id ? 'MICROSOFT_CLIENT_SECRET' : 'MICROSOFT_CLIENT_ID'} is missing.`;
}

const token = () => crypto.randomBytes(32).toString('base64url');

/**
 * Sign-ins under way: state -> what the callback needs (verifier, nonce, who is linking).
 * Each state is taken once; one past its ten minutes is gone. At most `max` at a time, the
 * oldest dropped first, so a flood of starts costs memory only up to that.
 */
export function createStateStore({ ttl = STATE_TTL_MS, max = 5000, now = () => Date.now() } = {}) {
  const m = new Map();
  const sweep = () => { const t = now(); for (const [k, v] of m) if (v.exp <= t) m.delete(k); };
  const timer = setInterval(sweep, 60000);
  timer.unref?.();
  return {
    put(data) {
      if (m.size >= max) sweep();
      while (m.size >= max) m.delete(m.keys().next().value);
      const state = token();
      m.set(state, { ...data, exp: now() + ttl });
      return state;
    },
    take(state) {
      if (typeof state !== 'string' || !m.has(state)) return null;
      const v = m.get(state);
      m.delete(state);
      if (v.exp <= now()) return null;
      const { exp, ...data } = v;
      return data;
    },
    get size() { return m.size; }
  };
}

/** The cookie that ties the trip to Microsoft to this browser. Sent back only to the callback. */
export function stateCookie(state, secure) {
  return `${STATE_COOKIE}=${state}; Path=${CALLBACK_PATH}; Max-Age=${STATE_TTL_MS / 1000}; HttpOnly;${secure ? ' Secure;' : ''} SameSite=Lax`;
}
export const clearStateCookie = secure =>
  `${STATE_COOKIE}=; Path=${CALLBACK_PATH}; Max-Age=0; HttpOnly;${secure ? ' Secure;' : ''} SameSite=Lax`;

/** The state in the Cookie header, or null. Two copies of the cookie are refused. */
export function readStateCookie(header) {
  const vals = String(header || '').split(';').map(p => p.trim())
    .filter(p => p.startsWith(STATE_COOKIE + '=')).map(p => p.slice(STATE_COOKIE.length + 1));
  if (vals.length !== 1 || !/^[A-Za-z0-9_-]{43}$/.test(vals[0])) return null;
  return vals[0];
}

/** Whether the callback's state is the cookie's. */
export function stateMatches(fromQuery, fromCookie) {
  if (typeof fromQuery !== 'string' || typeof fromCookie !== 'string') return false;
  const a = Buffer.from(fromQuery), b = Buffer.from(fromCookie);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

/**
 * MSAL for this instance, made on first use. `Client` is MSAL's ConfidentialClientApplication;
 * the tests pass a stand-in. The three things the routes need:
 *   pkce()                         a verifier and its S256 challenge
 *   authUrl({ state, challenge, nonce })   where to send the browser
 *   redeem({ code, verifier, nonce })   the ID token for the code (MSAL's cache is emptied after)
 * MSAL 7 rejects an ID token whose nonce it was not given (nonce_mismatch), so redeem passes the
 * sign-in's nonce on; the callback still checks it again with the signature. `networkClient` is
 * for the tests, which run the real MSAL against a stand-in Microsoft.
 */
export function createMsal(cfg, { Client, CryptoProvider, networkClient } = {}) {
  let app = null, lib = null;
  const load = async () => {
    if (!Client || !CryptoProvider) {
      lib ||= await import('@azure/msal-node');
      Client ||= lib.ConfidentialClientApplication;
      CryptoProvider ||= lib.CryptoProvider;
    }
    app ||= new Client({
      auth: {
        clientId: cfg.clientId, clientSecret: cfg.clientSecret, authority: cfg.authority,
        authorityMetadata: AUTHORITY_METADATA, cloudDiscoveryMetadata: CLOUD_METADATA
      },
      // MSAL logs nothing unless asked; personal data never.
      system: { loggerOptions: { piiLoggingEnabled: false }, ...(networkClient ? { networkClient } : {}) }
    });
    return app;
  };
  return {
    async pkce() {
      await load();
      return new CryptoProvider().generatePkceCodes();
    },
    async authUrl({ state, challenge, nonce }) {
      return (await load()).getAuthCodeUrl({
        scopes: SCOPES, redirectUri: cfg.redirectUri, responseMode: 'query',
        codeChallenge: challenge, codeChallengeMethod: 'S256', state, nonce, prompt: 'select_account'
      });
    },
    async redeem({ code, verifier, nonce }) {
      const msal = await load();
      const r = await msal.acquireTokenByCode({ code, scopes: SCOPES, redirectUri: cfg.redirectUri, codeVerifier: verifier, nonce });
      // Only the sign-in matters here: forget the tokens MSAL kept for the account.
      if (r?.account) await msal.getTokenCache?.().removeAccount(r.account).catch(() => {});
      return r?.idToken || null;
    }
  };
}
