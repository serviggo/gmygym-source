/* ID tokens from Microsoft and Apple, checked here rather than trusted.

   The phone apps sign in natively (MSAL for iOS, Sign in with Apple) and send the ID token they
   got; the server checks it the way OpenID Connect Core 3.1.3.7 says: an RS256 signature by one
   of the issuer's published keys, the issuer, the audience (this app), the expiry, and the nonce
   when there is one. The website's Microsoft sign-in runs its token through the same check,
   although it came straight from Microsoft's token endpoint.

   No dependency: node:crypto reads a JWK as a public key. Everything that touches the network
   is a function passed in, so the tests sign their own tokens with their own keys. */
import crypto from 'node:crypto';

/** Microsoft's tenant for personal accounts: every token the consumers authority signs names it. */
export const CONSUMERS_TENANT = '9188040d-6c67-4c5b-b112-36a304b66dad';
export const MICROSOFT_ISSUER = `https://login.microsoftonline.com/${CONSUMERS_TENANT}/v2.0`;
export const MICROSOFT_JWKS = 'https://login.microsoftonline.com/consumers/discovery/v2.0/keys';
export const APPLE_ISSUER = 'https://appleid.apple.com';
export const APPLE_JWKS = 'https://appleid.apple.com/auth/keys';

const SKEW_S = 120; // clocks differ; two minutes either way
const EMAIL_RE = /^[^\s@]{1,64}@[^\s@]{1,190}\.[^\s@]{1,63}$/;

/** A refusal, with a short reason the audit log spells out (frontend lib/audit.js). */
export class TokenError extends Error {
  constructor(reason) { super('id token refused: ' + reason); this.reason = reason; }
}

/**
 * The issuer's signing keys by key id, from its JWKS address. Kept for an hour, and asked again
 * sooner (at most every five minutes) when a token names a key not seen yet: issuers roll keys.
 * Resolves to the JWK, or null.
 */
export function keySource(url, fetchFn = (...a) => fetch(...a), now = () => Date.now()) {
  let cache = { at: -Infinity, keys: [] }; // never fetched
  let pending = null;
  const load = async () => {
    const r = await fetchFn(url, { headers: { Accept: 'application/json' }, signal: AbortSignal.timeout(10000) });
    if (!r.ok) throw new Error(`signing keys answered ${r.status}`);
    const body = await r.json();
    cache = { at: now(), keys: Array.isArray(body?.keys) ? body.keys : [] };
  };
  return async kid => {
    const find = () => cache.keys.find(k => k && k.kid === kid) || null;
    const age = now() - cache.at;
    if (age > 3600000 || (!find() && age > 300000)) {
      // One fetch for every token that arrives while it runs.
      pending ||= load().finally(() => { pending = null; });
      try { await pending; } catch (e) { if (!cache.keys.length) throw e; }
    }
    return find();
  };
}

const part = s => { try { return JSON.parse(Buffer.from(s, 'base64url').toString('utf8')); } catch { return null; } };

/**
 * The claims of a verified ID token. Throws a TokenError otherwise.
 * `keys(kid)` gives the issuer's JWK; `nonce` is checked when it is not undefined.
 */
export async function verifyIdToken(jwt, { keys, issuer, audience, nonce, now = Date.now() }) {
  if (typeof jwt !== 'string' || jwt.length > 16384) throw new TokenError('token');
  const parts = jwt.split('.');
  if (parts.length !== 3) throw new TokenError('token');
  const [head, body, sig] = parts;
  const header = part(head), claims = part(body);
  if (!header || !claims || typeof claims !== 'object' || Array.isArray(claims)) throw new TokenError('token');
  // Only RS256: never "none", never an HMAC keyed with something public.
  if (header.alg !== 'RS256') throw new TokenError('alg');
  if (typeof header.kid !== 'string' || !header.kid) throw new TokenError('key');
  let jwk;
  try { jwk = await keys(header.kid); } catch { throw new TokenError('keys-unavailable'); }
  if (!jwk || jwk.kty !== 'RSA' || typeof jwk.n !== 'string' || typeof jwk.e !== 'string') throw new TokenError('key');
  let ok = false;
  try {
    const key = crypto.createPublicKey({ key: { kty: 'RSA', n: jwk.n, e: jwk.e }, format: 'jwk' });
    ok = crypto.verify('RSA-SHA256', Buffer.from(head + '.' + body), key, Buffer.from(sig, 'base64url'));
  } catch { ok = false; }
  if (!ok) throw new TokenError('signature');
  const t = now / 1000;
  if (claims.iss !== issuer) throw new TokenError('issuer');
  const aud = Array.isArray(claims.aud) ? claims.aud : [claims.aud];
  if (!audience || !aud.includes(audience) || (aud.length > 1 && claims.azp !== audience)) throw new TokenError('audience');
  if (typeof claims.exp !== 'number' || claims.exp < t - SKEW_S) throw new TokenError('expired');
  if (typeof claims.nbf === 'number' && claims.nbf > t + SKEW_S) throw new TokenError('early');
  if (typeof claims.iat === 'number' && claims.iat > t + SKEW_S) throw new TokenError('early');
  if (nonce !== undefined && (typeof claims.nonce !== 'string' || !sameText(claims.nonce, nonce))) throw new TokenError('nonce');
  return claims;
}

const sameText = (a, b) => {
  const x = crypto.createHash('sha256').update(String(a)).digest();
  const y = crypto.createHash('sha256').update(String(b)).digest();
  return crypto.timingSafeEqual(x, y);
};

const cleanEmail = v => (typeof v === 'string' && EMAIL_RE.test(v.trim()) ? v.trim().toLowerCase() : null);
const cleanName = v => (typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, 40) : '');

/**
 * Who a Microsoft token names: its object id ("oid"; "sub" only when there is none), the
 * address (`email`, or the sign-in name when that is an address) and the name.
 * A personal account's token always comes from the consumers tenant; anything else is refused.
 */
export function microsoftIdentity(claims) {
  if (claims.tid !== undefined && claims.tid !== CONSUMERS_TENANT) throw new TokenError('tenant');
  const id = typeof claims.oid === 'string' && claims.oid ? claims.oid : typeof claims.sub === 'string' ? claims.sub : '';
  if (!id || id.length > 128) throw new TokenError('subject');
  const email = cleanEmail(claims.email) || cleanEmail(claims.preferred_username);
  return { providerUserId: id, email, name: cleanName(claims.name) || (email ? email.split('@')[0].slice(0, 40) : '') };
}

/** The nonce Apple puts in its token: the SHA-256, in hex, of the one the app made. */
export const appleNonceHash = raw => crypto.createHash('sha256').update(String(raw)).digest('hex');

/**
 * Who an Apple token names: its `sub` (stable per developer team), the address when Apple says
 * it is verified (a relay address counts), and the name the app passes along, which Apple hands
 * the app on the first sign-in only and never puts in the token.
 */
export function appleIdentity(claims, given = {}) {
  const id = typeof claims.sub === 'string' ? claims.sub : '';
  if (!id || id.length > 128) throw new TokenError('subject');
  const verified = claims.email_verified === true || claims.email_verified === 'true';
  const email = verified ? cleanEmail(claims.email) : null;
  const shown = cleanName([given.givenName, given.familyName].filter(v => typeof v === 'string').join(' '));
  return { providerUserId: id, email, name: shown || (email ? email.split('@')[0].slice(0, 40) : '') };
}
