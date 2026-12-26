/* Sign in with Microsoft (website and app) and with Apple (app): the pure pieces
   (microsoft-login.js, id-tokens.js, identities.js) and the real server around them.

   Tokens are signed here with keys made here, served from a JWKS address on this machine
   (MICROSOFT_JWKS_URL / APPLE_JWKS_URL), so nothing talks to Microsoft or Apple. The website's
   code exchange itself needs Microsoft; the server tests stop before it, as the Google ones do. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { boundPort } from './helpers.mjs';
import {
  microsoftConfig, microsoftWarning, createStateStore, stateCookie, readStateCookie, stateMatches,
  createMsal, CALLBACK_PATH, SCOPES
} from '../microsoft-login.js';
import {
  verifyIdToken, keySource, microsoftIdentity, appleIdentity, appleNonceHash, TokenError,
  MICROSOFT_ISSUER, APPLE_ISSUER, CONSUMERS_TENANT
} from '../id-tokens.js';
import { findByIdentity, emailOwner, addIdentity, removeIdentity, outsideWaysIn, accountEmail } from '../identities.js';

const API = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const CLIENT_ID = 'e846e15e-103f-4bc0-b12b-7ac675bfb060';
const BUNDLE = 'com.example.gym';

// ---- keys and tokens ------------------------------------------------------------------------

function makeKey(kid) {
  const { privateKey, publicKey } = crypto.generateKeyPairSync('rsa', { modulusLength: 2048 });
  return { kid, privateKey, jwk: { ...publicKey.export({ format: 'jwk' }), kid, use: 'sig', alg: 'RS256' } };
}
const KEY = makeKey('k1');
const OTHER = makeKey('k1'); // same id, another key: a forgery
const b64 = o => Buffer.from(JSON.stringify(o)).toString('base64url');
function sign(claims, { key = KEY, header = {} } = {}) {
  const h = b64({ alg: 'RS256', typ: 'JWT', kid: key.kid, ...header });
  const p = b64(claims);
  return `${h}.${p}.${crypto.sign('RSA-SHA256', Buffer.from(`${h}.${p}`), key.privateKey).toString('base64url')}`;
}
const now = () => Math.floor(Date.now() / 1000);
const msClaims = (over = {}) => ({
  iss: MICROSOFT_ISSUER, aud: CLIENT_ID, tid: CONSUMERS_TENANT, iat: now(), nbf: now(), exp: now() + 3600,
  oid: '00000000-0000-0000-aaaa-' + 'a'.repeat(12), sub: 'pairwise-sub', name: 'Ada Lovelace',
  email: 'Ada@Outlook.com', preferred_username: 'ada@outlook.com', ...over
});
const RAW_NONCE = 'r'.repeat(43);
const appleClaims = (over = {}) => ({
  iss: APPLE_ISSUER, aud: BUNDLE, iat: now(), exp: now() + 600, sub: '001234.abcdef.0001',
  email: 'x7@privaterelay.appleid.com', email_verified: 'true', nonce: appleNonceHash(RAW_NONCE), ...over
});
const keysOf = (...ks) => async kid => ks.find(k => k.kid === kid)?.jwk || null;
const verifyMs = (jwt, over = {}) => verifyIdToken(jwt, { keys: keysOf(KEY), issuer: MICROSOFT_ISSUER, audience: CLIENT_ID, ...over });
const reason = async p => { try { await p; return 'ok'; } catch (e) { assert.ok(e instanceof TokenError, String(e)); return e.reason; } };

// ---- pure pieces ----------------------------------------------------------------------------

test('Microsoft is on only with both settings, and half of them is named without its value', () => {
  assert.equal(microsoftConfig({}, 'https://gym.example'), null);
  assert.equal(microsoftConfig({ MICROSOFT_CLIENT_ID: CLIENT_ID }, 'https://gym.example'), null);
  assert.equal(microsoftConfig({ MICROSOFT_CLIENT_SECRET: 's3cret' }, 'https://gym.example'), null);
  const cfg = microsoftConfig({ MICROSOFT_CLIENT_ID: CLIENT_ID, MICROSOFT_CLIENT_SECRET: 's3cret' }, 'https://dev.gmygym.com/');
  assert.equal(cfg.redirectUri, 'https://dev.gmygym.com/auth/microsoft/callback');
  assert.equal(cfg.authority, 'https://login.microsoftonline.com/consumers');
  assert.equal(microsoftWarning({}), null);
  assert.equal(microsoftWarning({ MICROSOFT_CLIENT_ID: CLIENT_ID, MICROSOFT_CLIENT_SECRET: 'x' }), null);
  assert.match(microsoftWarning({ MICROSOFT_CLIENT_ID: CLIENT_ID }), /MICROSOFT_CLIENT_SECRET is missing/);
  const w = microsoftWarning({ MICROSOFT_CLIENT_SECRET: 'top-secret-value' });
  assert.match(w, /MICROSOFT_CLIENT_ID is missing/);
  assert.ok(!w.includes('top-secret-value'));
});

test('a state is taken once, and not after its time', () => {
  let t = 1000;
  const store = createStateStore({ ttl: 600000, now: () => t });
  const s = store.put({ verifier: 'v', nonce: 'n', uid: null });
  assert.match(s, /^[A-Za-z0-9_-]{43}$/);
  assert.deepEqual(store.take(s), { verifier: 'v', nonce: 'n', uid: null });
  assert.equal(store.take(s), null, 'spent on first use');
  assert.equal(store.take('never-issued'), null);
  assert.equal(store.take(undefined), null);
  const late = store.put({ verifier: 'v' });
  t += 600001;
  assert.equal(store.take(late), null, 'too late');
});

test('the state store keeps at most its limit, dropping the oldest', () => {
  const store = createStateStore({ max: 3 });
  const [a, b, c, d] = [1, 2, 3, 4].map(i => store.put({ i }));
  assert.equal(store.size, 3);
  assert.equal(store.take(a), null);
  assert.deepEqual([store.take(b), store.take(c), store.take(d)].map(x => x.i), [2, 3, 4]);
});

test('the state cookie goes to the callback only, and reads back only when single and well-formed', () => {
  const s = 'A'.repeat(43);
  const c = stateCookie(s, true);
  assert.match(c, new RegExp(`^ms_oauth=${s}; Path=${CALLBACK_PATH}; Max-Age=600; HttpOnly; Secure; SameSite=Lax$`));
  assert.ok(!stateCookie(s, false).includes('Secure'));
  const pair = c.split(';')[0];
  assert.equal(readStateCookie('x=1; ' + pair), s);
  assert.equal(readStateCookie(pair + '; ' + pair), null, 'two copies');
  assert.equal(readStateCookie('ms_oauth=short'), null);
  assert.equal(readStateCookie(''), null);
  assert.equal(stateMatches(s, s), true);
  assert.equal(stateMatches(s, 'B'.repeat(43)), false);
  assert.equal(stateMatches(s, s + 'x'), false);
  assert.equal(stateMatches(undefined, s), false);
});

test('a good Microsoft token checks out and names the account by its object id', async () => {
  const claims = await verifyMs(sign(msClaims()));
  assert.deepEqual(microsoftIdentity(claims), { providerUserId: msClaims().oid, email: 'ada@outlook.com', name: 'Ada Lovelace' });
  // No oid: the sub. No email claim: the sign-in name, when it is an address.
  assert.equal(microsoftIdentity(msClaims({ oid: undefined })).providerUserId, 'pairwise-sub');
  assert.equal(microsoftIdentity(msClaims({ email: undefined })).email, 'ada@outlook.com');
  assert.equal(microsoftIdentity(msClaims({ email: undefined, preferred_username: '+41 79 000' })).email, null);
  assert.throws(() => microsoftIdentity(msClaims({ tid: 'another-tenant' })), e => e.reason === 'tenant');
  assert.throws(() => microsoftIdentity(msClaims({ oid: undefined, sub: undefined })), e => e.reason === 'subject');
});

test('a Microsoft token that is off in any way is refused, and says how', async () => {
  const good = sign(msClaims());
  const [h, p, s] = good.split('.');
  assert.equal(await reason(verifyMs('nope')), 'token');
  assert.equal(await reason(verifyMs(undefined)), 'token');
  assert.equal(await reason(verifyMs(`${h}.${b64(msClaims({ oid: 'someone-else' }))}.${s}`)), 'signature', 'claims changed after signing');
  assert.equal(await reason(verifyMs(sign(msClaims(), { key: OTHER }))), 'signature', 'signed by another key under the same id');
  assert.equal(await reason(verifyMs(sign(msClaims(), { header: { kid: 'unknown' } }))), 'key');
  assert.equal(await reason(verifyMs(`${b64({ alg: 'none', kid: 'k1' })}.${p}.`)), 'alg');
  assert.equal(await reason(verifyMs(`${b64({ alg: 'HS256', kid: 'k1' })}.${p}.${s}`)), 'alg');
  assert.equal(await reason(verifyMs(sign(msClaims({ iss: 'https://login.microsoftonline.com/some-tenant/v2.0' })))), 'issuer');
  assert.equal(await reason(verifyMs(sign(msClaims({ aud: 'another-app' })))), 'audience');
  assert.equal(await reason(verifyMs(sign(msClaims({ aud: [CLIENT_ID, 'other'], azp: 'other' })))), 'audience');
  assert.equal(await reason(verifyMs(sign(msClaims({ exp: now() - 3600 })))), 'expired');
  assert.equal(await reason(verifyMs(sign(msClaims({ exp: undefined })))), 'expired');
  assert.equal(await reason(verifyMs(sign(msClaims({ nbf: now() + 3600 })))), 'early');
  // The website's sign-in sends a nonce and wants it back.
  assert.equal(await reason(verifyMs(sign(msClaims({ nonce: 'n1' })), { nonce: 'n1' })), 'ok');
  assert.equal(await reason(verifyMs(sign(msClaims({ nonce: 'n1' })), { nonce: 'n2' })), 'nonce');
  assert.equal(await reason(verifyMs(sign(msClaims()), { nonce: 'n1' })), 'nonce');
  assert.equal(await reason(verifyMs(good, { keys: async () => { throw new Error('offline'); } })), 'keys-unavailable');
});

test('an Apple token checks out with its nonce, and its address only when Apple verified it', async () => {
  const v = (jwt, raw = RAW_NONCE) => verifyIdToken(jwt, { keys: keysOf(KEY), issuer: APPLE_ISSUER, audience: BUNDLE, nonce: appleNonceHash(raw) });
  const claims = await v(sign(appleClaims()));
  assert.deepEqual(appleIdentity(claims, { givenName: 'Ada', familyName: 'Lovelace' }),
    { providerUserId: '001234.abcdef.0001', email: 'x7@privaterelay.appleid.com', name: 'Ada Lovelace' });
  assert.equal(appleIdentity(appleClaims({ email_verified: false })).email, null);
  assert.equal(appleIdentity(appleClaims()).name, 'x7');
  assert.equal(await reason(v(sign(appleClaims()), 'another-nonce-of-enough-length')), 'nonce');
  assert.equal(await reason(v(sign(appleClaims({ aud: 'com.other.app' })))), 'audience');
  assert.equal(await reason(v(sign(appleClaims({ iss: 'https://evil.example' })))), 'issuer');
});

test('the issuer\'s keys are fetched once an hour, and again for a new key id at most every five minutes', async () => {
  let t = 0, calls = 0, served = [KEY.jwk];
  const keys = keySource('https://keys.example', async () => { calls++; return { ok: true, json: async () => ({ keys: served }) }; }, () => t);
  assert.equal((await keys('k1')).kid, 'k1');
  assert.equal(await keys('k2'), null);
  assert.equal(calls, 1, 'an unknown id right after a fetch does not fetch again');
  served = [KEY.jwk, { ...KEY.jwk, kid: 'k2' }];
  t += 300001;
  assert.equal((await keys('k2')).kid, 'k2');
  assert.equal(calls, 2);
  await keys('k1');
  assert.equal(calls, 2);
  t += 3600001;
  await keys('k1');
  assert.equal(calls, 3);
});

test('MSAL is asked with PKCE (S256), the state, the nonce and the four scopes, and forgets the tokens after', async () => {
  const seen = {};
  class Client {
    constructor(conf) { seen.conf = conf; }
    async getAuthCodeUrl(r) { seen.url = r; return 'https://login.microsoftonline.com/consumers/oauth2/v2.0/authorize?x'; }
    async acquireTokenByCode(r) { seen.code = r; return { idToken: 'a.b.c', account: { id: 'acct' } }; }
    getTokenCache() { return { removeAccount: async a => { seen.removed = a; } }; }
  }
  class CryptoProvider { async generatePkceCodes() { return { verifier: 'ver', challenge: 'chal' }; } }
  const cfg = microsoftConfig({ MICROSOFT_CLIENT_ID: CLIENT_ID, MICROSOFT_CLIENT_SECRET: 's3cret' }, 'https://dev.gmygym.com');
  const msal = createMsal(cfg, { Client, CryptoProvider });
  assert.deepEqual(await msal.pkce(), { verifier: 'ver', challenge: 'chal' });
  await msal.authUrl({ state: 'st', challenge: 'chal', nonce: 'no' });
  assert.equal(seen.conf.auth.authority, 'https://login.microsoftonline.com/consumers');
  assert.equal(seen.conf.auth.clientSecret, 's3cret');
  assert.deepEqual(seen.url.scopes, ['openid', 'profile', 'email', 'offline_access']);
  assert.deepEqual(SCOPES, seen.url.scopes);
  assert.equal(seen.url.codeChallenge, 'chal');
  assert.equal(seen.url.codeChallengeMethod, 'S256');
  assert.equal(seen.url.state, 'st');
  assert.equal(seen.url.nonce, 'no');
  assert.equal(seen.url.redirectUri, 'https://dev.gmygym.com/auth/microsoft/callback');
  assert.equal(await msal.redeem({ code: 'the-code', verifier: 'ver', nonce: 'no' }), 'a.b.c');
  assert.equal(seen.code.codeVerifier, 'ver');
  assert.equal(seen.code.code, 'the-code');
  assert.equal(seen.code.nonce, 'no');
  assert.deepEqual(seen.removed, { id: 'acct' });
});

/* The real MSAL, with Microsoft's token endpoint played here (MSAL's networkClient). MSAL 7
   checks the ID token's nonce itself while redeeming the code: a sign-in that did not hand it the
   nonce failed on dev.gmygym.com with nonce_mismatch, which the stand-in above could not see. */
test('the real MSAL redeems a code when given the sign-in\'s nonce, and refuses another one', async () => {
  const posts = [];
  const tokenAnswer = nonce => ({
    token_type: 'Bearer', scope: 'openid profile email offline_access', expires_in: 3600, ext_expires_in: 3600,
    access_token: 'at', refresh_token: 'rt',
    client_info: b64({ uid: '00000000-0000-0000-aaaa-aaaaaaaaaaaa', utid: CONSUMERS_TENANT }),
    id_token: sign(msClaims({ nonce }))
  });
  let answer = null;
  const networkClient = {
    async sendGetRequestAsync(url) { throw new Error('unexpected GET ' + url); },
    async sendPostRequestAsync(url, options) {
      posts.push({ url, body: options?.body || '' });
      return { status: 200, headers: {}, body: answer };
    }
  };
  const cfg = microsoftConfig({ MICROSOFT_CLIENT_ID: CLIENT_ID, MICROSOFT_CLIENT_SECRET: 's3cret' }, 'https://dev.gmygym.com');
  const msal = createMsal(cfg, { networkClient });
  const { verifier, challenge } = await msal.pkce();
  const url = new URL(await msal.authUrl({ state: 'st', challenge, nonce: 'the-nonce' }));
  assert.equal(url.searchParams.get('nonce'), 'the-nonce');
  assert.equal(url.searchParams.get('redirect_uri'), 'https://dev.gmygym.com/auth/microsoft/callback');

  answer = tokenAnswer('the-nonce');
  const idToken = await msal.redeem({ code: 'the-code', verifier, nonce: 'the-nonce' });
  assert.equal(JSON.parse(Buffer.from(idToken.split('.')[1], 'base64url')).nonce, 'the-nonce');
  assert.match(posts[0].url, /^https:\/\/login\.microsoftonline\.com\/consumers\/oauth2\/v2\.0\/token/);
  const sent = new URLSearchParams(posts[0].body);
  assert.equal(sent.get('code'), 'the-code');
  assert.equal(sent.get('code_verifier'), verifier);
  assert.equal(sent.get('client_secret'), 's3cret');

  answer = tokenAnswer('someone-elses');
  await assert.rejects(msal.redeem({ code: 'the-code', verifier, nonce: 'the-nonce' }), e => e.errorCode === 'nonce_mismatch');
  answer = tokenAnswer('the-nonce');
  await assert.rejects(msal.redeem({ code: 'the-code', verifier }), e => e.errorCode === 'nonce_mismatch');
});

test('outside accounts: found by id only, refused by address, and counted as ways in', () => {
  const users = [{ id: 'g', google: { sub: '1', email: 'ada@outlook.com' } }, { id: 'p', email: 'bo@x.ch' }];
  assert.equal(emailOwner(users, 'ADA@outlook.com ').id, 'g');
  assert.equal(emailOwner(users, 'bo@x.ch').id, 'p');
  assert.equal(emailOwner(users, 'nobody@x.ch'), null);
  addIdentity(users[1], { provider: 'microsoft', providerUserId: 'oid-1', email: 'Bo@Outlook.com' });
  assert.equal(findByIdentity(users, 'microsoft', 'oid-1').id, 'p');
  assert.equal(findByIdentity(users, 'apple', 'oid-1'), null);
  assert.equal(findByIdentity(users, 'microsoft', ''), null);
  assert.equal(emailOwner(users, 'bo@outlook.com').id, 'p');
  assert.equal(accountEmail({ identities: [{ provider: 'apple', email: 'a@b.ch' }] }), 'a@b.ch');
  const on = { google: true, microsoft: true, apple: false };
  assert.equal(outsideWaysIn(users[1], on), 1);
  assert.equal(outsideWaysIn(users[1], on, 'microsoft'), 0);
  assert.equal(outsideWaysIn(users[0], on), 1);
  assert.equal(outsideWaysIn(users[0], { ...on, google: false }), 0, 'a provider the server does not offer opens nothing');
  assert.equal(removeIdentity(users[1], 'microsoft'), true);
  assert.equal(removeIdentity(users[1], 'microsoft'), false);
  assert.ok(!('identities' in users[1]));
});

// ---- the server -----------------------------------------------------------------------------

const SECRET = crypto.randomBytes(32).toString('hex');
// Same construction as server.js makeSession(): `uid:exp:sv:kind`, HMAC-SHA256 over the secret.
function mintSession(uid, kind = 'b') {
  const payload = `${uid}:${Date.now() + 86400000}:0:${kind}`;
  return payload + '.' + crypto.createHmac('sha256', SECRET).update(payload).digest('base64url');
}
const bearer = uid => ({ Authorization: 'Bearer ' + mintSession(uid) });
const ORIGIN = 'http://localhost:8080';

async function jwksServer(t) {
  const srv = http.createServer((req, res) => { res.writeHead(200, { 'Content-Type': 'application/json' }); res.end(JSON.stringify({ keys: [KEY.jwk] })); });
  await new Promise(r => srv.listen(0, '127.0.0.1', r));
  t.after(() => srv.close());
  return `http://127.0.0.1:${srv.address().port}/keys`;
}

async function startServer(t, env = {}, users = []) {
  const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'gym-ms-'));
  fs.writeFileSync(path.join(dataDir, 'secret'), SECRET, { mode: 0o600 });
  fs.writeFileSync(path.join(dataDir, 'db.json'), JSON.stringify({ users, creds: [], subs: [], invites: [] }));
  const keysUrl = await jwksServer(t);
  const child = spawn(process.execPath, ['server.js'], {
    cwd: API, stdio: ['ignore', 'pipe', 'pipe'],
    env: {
      ...process.env, PORT: '0', DATA_DIR: dataDir, ORIGIN, RP_ID: 'localhost', MEDIA_UPLOADS: '0',
      GOOGLE_CLIENT_ID: '', GOOGLE_CLIENT_SECRET: '', GOOGLE_LOGIN_ONLY: '', GOOGLE_ALLOWED_EMAILS: '',
      PASSWORD_LOGIN: '', INVITE_ONLY: '', FIRST_USER_ADMIN: '', DATABASE_URL: '',
      MICROSOFT_CLIENT_ID: '', MICROSOFT_CLIENT_SECRET: '', APPLE_BUNDLE_IDS: '',
      MICROSOFT_JWKS_URL: keysUrl, APPLE_JWKS_URL: keysUrl, ...env
    }
  });
  const h = { log: '', dataDir };
  child.stdout.on('data', d => h.log += d);
  child.stderr.on('data', d => h.log += d);
  t.after(() => { child.kill('SIGKILL'); fs.rmSync(dataDir, { recursive: true, force: true }); });
  const port = await boundPort(child, () => h.log);
  h.get = (p, init) => fetch(`http://127.0.0.1:${port}${p}`, { redirect: 'manual', ...init });
  h.post = (p, body, headers = {}) => h.get(p, { method: 'POST', headers: { 'Content-Type': 'application/json', ...headers }, body: JSON.stringify(body) });
  h.users = () => JSON.parse(fs.readFileSync(path.join(dataDir, 'db.json'), 'utf8')).users;
  return h;
}
const ON = { MICROSOFT_CLIENT_ID: CLIENT_ID, MICROSOFT_CLIENT_SECRET: 's3cret-value-never-shown', APPLE_BUNDLE_IDS: BUNDLE };
const cookieOf = r => (r.headers.getSetCookie?.() || []).map(c => c.split(';')[0]);
const sessionSet = r => (r.headers.getSetCookie?.() || []).some(c => /gymsid=[^;]+/.test(c) && !/Max-Age=0/.test(c));

test('without both settings the routes are a plain 404, the config says nothing, and half of them is warned about', async t => {
  const h = await startServer(t, { MICROSOFT_CLIENT_ID: CLIENT_ID });
  assert.equal((await h.get('/api/login/microsoft')).status, 404);
  assert.equal((await h.get('/auth/microsoft/callback?code=x&state=y')).status, 404);
  assert.equal((await h.post('/api/login/microsoft/mobile', { idToken: sign(msClaims()) })).status, 404);
  const cfg = await (await h.get('/api/config')).json();
  assert.ok(!('microsoft' in cfg) && !('apple' in cfg));
  assert.match(h.log, /Sign in with Microsoft is OFF: MICROSOFT_CLIENT_ID is set but MICROSOFT_CLIENT_SECRET is missing/);
});

test('with both, the start sends the browser to Microsoft with PKCE and keeps the state on the server and in a cookie', async t => {
  const h = await startServer(t, ON);
  const cfg = await (await h.get('/api/config')).json();
  assert.equal(cfg.microsoft, true);
  assert.equal(cfg.apple, true);
  assert.ok(!h.log.includes('s3cret-value-never-shown'));
  const r = await h.get('/api/login/microsoft');
  assert.equal(r.status, 302);
  const to = new URL(r.headers.get('location'));
  assert.equal(to.origin + to.pathname, 'https://login.microsoftonline.com/consumers/oauth2/v2.0/authorize');
  assert.equal(to.searchParams.get('client_id'), CLIENT_ID);
  assert.equal(to.searchParams.get('redirect_uri'), ORIGIN + '/auth/microsoft/callback');
  assert.equal(to.searchParams.get('response_type'), 'code');
  assert.equal(to.searchParams.get('code_challenge_method'), 'S256');
  assert.match(to.searchParams.get('code_challenge'), /^[A-Za-z0-9_-]{43}$/);
  assert.deepEqual(to.searchParams.get('scope').split(' ').sort(), ['email', 'offline_access', 'openid', 'profile']);
  assert.ok(to.searchParams.get('nonce'));
  assert.ok(!r.headers.get('location').includes('s3cret'), 'the secret never travels with the browser');
  const set = r.headers.get('set-cookie');
  assert.match(set, /^ms_oauth=[A-Za-z0-9_-]{43}; Path=\/auth\/microsoft\/callback; Max-Age=600; HttpOnly; SameSite=Lax$/);
  assert.equal(readStateCookie(set.split(';')[0]), to.searchParams.get('state'));
});

test('state check: a callback this browser did not start, or one already used, goes back signed out', async t => {
  const h = await startServer(t, ON);
  const start = async () => {
    const r = await h.get('/api/login/microsoft');
    return { cookie: r.headers.get('set-cookie').split(';')[0], state: new URL(r.headers.get('location')).searchParams.get('state') };
  };
  const a = await start(), b = await start();
  const back = async (query, cookie) => {
    const r = await h.get('/auth/microsoft/callback?' + query, { headers: cookie ? { cookie } : {} });
    assert.equal(r.status, 302);
    assert.ok(!sessionSet(r), 'no session');
    assert.ok((r.headers.getSetCookie?.() || []).some(c => /^ms_oauth=; .*Max-Age=0/.test(c)), 'the state cookie is cleared');
    return r.headers.get('location');
  };
  const forged = 'F'.repeat(43);
  // No cookie at all: another browser (or someone else) finishing this sign-in.
  assert.equal(await back(`code=abc&state=${a.state}`), ORIGIN + '/?microsoft=expired');
  // This browser's cookie, another sign-in's state.
  assert.equal(await back(`code=abc&state=${b.state}`, a.cookie), ORIGIN + '/?microsoft=expired');
  // A state and cookie that agree but that the server never issued.
  assert.equal(await back(`code=abc&state=${forged}`, `ms_oauth=${forged}`), ORIGIN + '/?microsoft=expired');
  // Two state cookies.
  assert.equal(await back(`code=abc&state=${a.state}`, `${a.cookie}; ${b.cookie}`), ORIGIN + '/?microsoft=expired');
  // The real thing, cancelled at Microsoft: back to the sign-in screen with a word for it...
  assert.equal(await back(`error=access_denied&error_description=cancel&state=${a.state}`, a.cookie), ORIGIN + '/?microsoft=cancelled');
  // ...and the state is spent: the same callback again gets nowhere.
  assert.equal(await back(`code=abc&state=${a.state}`, a.cookie), ORIGIN + '/?microsoft=expired');
  // Another refusal from Microsoft.
  assert.equal(await back(`error=server_error&state=${b.state}`, b.cookie), ORIGIN + '/?microsoft=failed');
  // Linking needs a profile signed in to link to.
  const link = await h.get('/api/login/microsoft?link=1');
  assert.equal(link.headers.get('location'), ORIGIN + '/?microsoft=expired');
  assert.equal(h.users().length, 0);
});

test('mobile: a checked Microsoft token signs in through a pairing code, the same profile every time', async t => {
  const h = await startServer(t, ON);
  const r = await h.post('/api/login/microsoft/mobile', { idToken: sign(msClaims()) }, { Origin: 'capacitor://localhost' });
  assert.equal(r.status, 200, 'the app calls from its own origin: no origin check here');
  const { code } = await r.json();
  const redeemed = await (await h.post('/api/pair/redeem', { code })).json();
  assert.ok(redeemed.token);
  assert.equal(redeemed.user.name, 'Ada Lovelace');
  const [u] = h.users();
  assert.deepEqual(u.identities.map(i => [i.provider, i.providerUserId, i.email]), [['microsoft', msClaims().oid, 'ada@outlook.com']]);
  // Again, with another address on the account: the same profile, matched by its id.
  const again = await h.post('/api/login/microsoft/mobile', { idToken: sign(msClaims({ email: 'ada@hotmail.com' })) });
  const second = await (await h.post('/api/pair/redeem', { code: (await again.json()).code })).json();
  assert.equal(second.user.id, redeemed.user.id);
  assert.equal(h.users().length, 1);
  assert.equal(h.users()[0].identities[0].email, 'ada@hotmail.com');
});

test('mobile: a token that is off is refused and makes no profile', async t => {
  const h = await startServer(t, ON);
  const [hd, , sg] = sign(msClaims()).split('.');
  for (const idToken of [
    sign(msClaims({ aud: 'another-app' })),
    sign(msClaims({ exp: now() - 600 })),
    sign(msClaims({ iss: 'https://login.microsoftonline.com/organizations-tenant/v2.0' })),
    sign(msClaims(), { key: OTHER }),
    `${hd}.${b64(msClaims({ oid: 'swapped' }))}.${sg}`,
    `${b64({ alg: 'none', kid: 'k1' })}.${b64(msClaims())}.`,
    'not-a-token', undefined
  ]) {
    const r = await h.post('/api/login/microsoft/mobile', { idToken });
    assert.equal(r.status, 401);
    assert.equal((await r.json()).code, 'failed');
  }
  assert.equal(h.users().length, 0);
});

test('linking: an address another profile uses is never merged; the signed-in owner links after a yes', async t => {
  const ada = { id: 'u_ada', name: 'Ada', created: new Date().toISOString(), google: { sub: '111', email: 'ada@outlook.com' } };
  const bo = { id: 'u_bo', name: 'Bo', created: new Date().toISOString(), google: { sub: '222', email: 'bo@gmail.com' } };
  const h = await startServer(t, { ...ON, GOOGLE_CLIENT_ID: 'cid.apps.googleusercontent.com', GOOGLE_CLIENT_SECRET: 'g' }, [ada, bo]);
  const token = sign(msClaims());
  // Signed out, same address as Ada's Google account: refused, nothing created, nothing joined.
  const refused = await h.post('/api/login/microsoft/mobile', { idToken: token });
  assert.equal(refused.status, 409);
  assert.equal((await refused.json()).code, 'exists');
  assert.equal(h.users().length, 2);
  assert.ok(h.users().every(u => !u.identities));

  // Ada, signed in, starts the link: it waits for her yes, showing which account it is.
  const offer = await h.post('/api/account/link/mobile', { provider: 'microsoft', idToken: token }, bearer('u_ada'));
  assert.equal(offer.status, 200);
  const o = await offer.json();
  assert.equal(o.email, 'ada@outlook.com');
  assert.equal(o.account, 'Ada');
  const pending = await (await h.get('/api/account/link', { headers: bearer('u_ada') })).json();
  assert.equal(pending.token, o.token);
  assert.ok(h.users().every(u => !u.identities), 'nothing linked before the yes');
  // Not Bo's to confirm, and not without the token.
  assert.equal((await h.post('/api/account/link', { token: o.token }, bearer('u_bo'))).status, 404);
  assert.equal((await h.post('/api/account/link', { token: 'wrong' }, bearer('u_ada'))).status, 404);
  assert.equal((await h.post('/api/account/link', { token: o.token })).status, 401);
  // A browser's yes has to come from the site itself.
  const cross = await h.get('/api/account/link', { method: 'POST', headers: { 'Content-Type': 'application/json', Cookie: 'gymsid=' + mintSession('u_ada', 'c'), Origin: 'https://evil.example' }, body: JSON.stringify({ token: o.token }) });
  assert.equal(cross.status, 403);
  // Her yes.
  const yes = await h.post('/api/account/link', { token: o.token }, bearer('u_ada'));
  assert.equal(yes.status, 200);
  assert.deepEqual((await yes.json()).identities.map(i => i.provider).sort(), ['google', 'microsoft']);
  assert.equal((await h.post('/api/account/link', { token: o.token }, bearer('u_ada'))).status, 404, 'a yes is used once');
  // From now on that Microsoft account signs in to Ada's profile.
  const r = await h.post('/api/login/microsoft/mobile', { idToken: token });
  assert.equal(r.status, 200);
  const signedIn = await (await h.post('/api/pair/redeem', { code: (await r.json()).code })).json();
  assert.equal(signedIn.user.id, 'u_ada');
  // Bo cannot take it over.
  const taken = await h.post('/api/account/link/mobile', { provider: 'microsoft', idToken: token }, bearer('u_bo'));
  assert.equal(taken.status, 409);
  assert.equal((await taken.json()).code, 'taken');
  const mine = await h.post('/api/account/link/mobile', { provider: 'microsoft', idToken: token }, bearer('u_ada'));
  assert.equal((await mine.json()).code, 'linked');
  // Ada keeps Google as a way in, so she may unlink Microsoft.
  const unlink = await h.post('/api/account/unlink', { provider: 'microsoft' }, bearer('u_ada'));
  assert.equal(unlink.status, 200);
  assert.equal((await h.post('/api/account/unlink', { provider: 'microsoft' }, bearer('u_ada'))).status, 404);
});

test('linking: a no drops the waiting link, and an account cannot unlink its only way in', async t => {
  const h = await startServer(t, ON);
  const r = await h.post('/api/login/microsoft/mobile', { idToken: sign(msClaims()) });
  const { user } = await (await h.post('/api/pair/redeem', { code: (await r.json()).code })).json();
  const last = await h.post('/api/account/unlink', { provider: 'microsoft' }, bearer(user.id));
  assert.equal(last.status, 409);
  assert.equal((await last.json()).code, 'last-way-in');
  // An Apple account offered to that profile, and declined.
  const offer = await (await h.post('/api/account/link/mobile', { provider: 'apple', idToken: sign(appleClaims()), nonce: RAW_NONCE }, bearer(user.id))).json();
  assert.equal(offer.provider, 'apple');
  assert.equal((await h.post('/api/account/link', { token: offer.token, cancel: true }, bearer(user.id))).status, 200);
  assert.equal((await h.get('/api/account/link', { headers: bearer(user.id) })).status, 404);
  assert.deepEqual(h.users()[0].identities.map(i => i.provider), ['microsoft']);
});

test('mobile: Apple needs its nonce back and an app id of this server', async t => {
  const h = await startServer(t, ON);
  const ok = await h.post('/api/login/apple/mobile', { idToken: sign(appleClaims()), nonce: RAW_NONCE, name: { givenName: 'Ada', familyName: 'L' } });
  assert.equal(ok.status, 200);
  const { user } = await (await h.post('/api/pair/redeem', { code: (await ok.json()).code })).json();
  assert.equal(user.name, 'Ada L');
  assert.equal((await h.post('/api/login/apple/mobile', { idToken: sign(appleClaims()), nonce: 'x'.repeat(43) })).status, 401);
  assert.equal((await h.post('/api/login/apple/mobile', { idToken: sign(appleClaims()) })).status, 401);
  assert.equal((await h.post('/api/login/apple/mobile', { idToken: sign(appleClaims({ aud: 'com.other' })), nonce: RAW_NONCE })).status, 401);
  assert.equal(h.users().length, 1);
});

test('an allow-listed server lets in only listed addresses, or profiles that have one', async t => {
  const h = await startServer(t, { ...ON, GOOGLE_ALLOWED_EMAILS: 'owner@gmail.com' });
  const r = await h.post('/api/login/microsoft/mobile', { idToken: sign(msClaims()) });
  assert.equal(r.status, 403);
  assert.equal((await r.json()).code, 'invite');
  const listed = await h.post('/api/login/microsoft/mobile', { idToken: sign(msClaims({ email: 'owner@gmail.com', oid: 'owner-oid' })) });
  assert.equal(listed.status, 200);
});
