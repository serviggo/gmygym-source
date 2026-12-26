/* Sign in with Google: the pure pieces (google-login.js) and what the server does around them.
   The exchange with Google itself is given a stand-in fetch; the server tests stop where the
   network would begin (the redirect out, and a callback that never matches). */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { boundPort } from './helpers.mjs';
import {
  googleConfig, authUrl, stateCookie, readStateCookie, decodeIdToken, checkClaims, exchangeCode,
  appChallenge, verifierMatches
} from '../google-login.js';

const API = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const CFG = googleConfig({ GOOGLE_CLIENT_ID: 'cid.apps.googleusercontent.com', GOOGLE_CLIENT_SECRET: 's3cret' }, 'https://gym.example/');
const NONCE = 'n'.repeat(32);
const jwt = claims => ['h', Buffer.from(JSON.stringify(claims)).toString('base64url'), 's'].join('.');
const good = (over = {}) => ({
  iss: 'https://accounts.google.com', aud: CFG.clientId, exp: Math.floor(Date.now() / 1000) + 600,
  nonce: NONCE, sub: '1234567890', email: 'Ada@Example.com', email_verified: true, name: 'Ada Lovelace', ...over
});
const check = claims => checkClaims(claims, { clientId: CFG.clientId, nonce: NONCE });

test('no settings, no Google', () => {
  assert.equal(googleConfig({}, 'https://gym.example'), null);
  assert.equal(googleConfig({ GOOGLE_CLIENT_ID: 'x' }, 'https://gym.example'), null);
  assert.equal(CFG.redirectUri, 'https://gym.example/api/login/google/callback');
  assert.equal(CFG.only, false);
  assert.equal(googleConfig({ GOOGLE_CLIENT_ID: 'x', GOOGLE_CLIENT_SECRET: 'y', GOOGLE_LOGIN_ONLY: '1' }, 'http://a').only, true);
});

test('the address Google is asked at carries the state, the nonce and no secret', () => {
  const u = new URL(authUrl(CFG, 'st', 'no'));
  assert.equal(u.origin + u.pathname, 'https://accounts.google.com/o/oauth2/v2/auth');
  assert.equal(u.searchParams.get('state'), 'st');
  assert.equal(u.searchParams.get('nonce'), 'no');
  assert.equal(u.searchParams.get('redirect_uri'), CFG.redirectUri);
  assert.equal(u.searchParams.get('scope'), 'openid email profile');
  assert.ok(!u.toString().includes('s3cret'));
});

test('the state cookie reads back, and a doubled or mangled one does not', () => {
  const st = 'a'.repeat(32), no = 'b'.repeat(32);
  const pair = stateCookie(st, no, true).split(';')[0];
  assert.match(stateCookie(st, no, true), /HttpOnly; Secure; SameSite=Lax$/);
  assert.deepEqual(readStateCookie('x=1; ' + pair), { state: st, nonce: no });
  assert.equal(readStateCookie(pair + '; ' + pair), null);
  assert.equal(readStateCookie('g_oauth=short.short'), null);
  assert.equal(readStateCookie(undefined), null);
});

// The app's secret and its S256 challenge (RFC 7636 4.2: base64url of the SHA-256, 43 characters).
const VERIFIER = 'kM3pQ7vXz1aB9cD2eF4gH6jK8mN0pR5sT7uW9yZ1bC3';
const CHALLENGE = crypto.createHash('sha256').update(VERIFIER).digest('base64url');

test('a sign-in the app started keeps its challenge in the cookie, and only a well-formed one', () => {
  const st = 'a'.repeat(32), no = 'b'.repeat(32);
  const pair = stateCookie(st, no, true, CHALLENGE).split(';')[0];
  assert.deepEqual(readStateCookie(pair), { state: st, nonce: no, app: CHALLENGE });
  assert.equal(readStateCookie(pair + 'x'), null);
  assert.equal(appChallenge(CHALLENGE), CHALLENGE);
  assert.equal(appChallenge('short'), '');
  assert.equal(appChallenge(CHALLENGE + '=' ), '');
  assert.equal(appChallenge(null), '');
});

test('the code for the app needs the secret behind its challenge', () => {
  assert.equal(verifierMatches(VERIFIER, CHALLENGE), true);
  assert.equal(verifierMatches(VERIFIER.slice(0, -1) + 'x', CHALLENGE), false);
  assert.equal(verifierMatches(undefined, CHALLENGE), false);
  assert.equal(verifierMatches('too-short', CHALLENGE), false);
});

test('a good token names the person', () => {
  assert.deepEqual(check(decodeIdToken(jwt(good()))), { sub: '1234567890', email: 'ada@example.com', name: 'Ada Lovelace' });
  assert.equal(check(good({ name: undefined })).name, 'ada');
});

test('a token that is off in any way is refused, and says how', () => {
  assert.equal(check(decodeIdToken('nope')).error, 'token');
  assert.equal(check(good({ iss: 'https://evil.example' })).error, 'issuer');
  assert.equal(check(good({ aud: 'someone-else' })).error, 'audience');
  assert.equal(check(good({ aud: [CFG.clientId, 'other'], azp: 'other' })).error, 'audience');
  assert.equal(check(good({ exp: Math.floor(Date.now() / 1000) - 3600 })).error, 'expired');
  assert.equal(check(good({ nonce: 'x'.repeat(32) })).error, 'nonce');
  assert.equal(check(good({ sub: 'not-a-number' })).error, 'subject');
  assert.equal(check(good({ email_verified: false })).error, 'email');
  assert.equal(check(good({ email_verified: 'true' })).error, 'email');
});

test('the code is swapped at Google, with the secret in the body only', async () => {
  let seen;
  const token = await exchangeCode(CFG, 'the-code', async (url, init) => {
    seen = { url, init };
    return { ok: true, json: async () => ({ id_token: 'a.b.c' }) };
  });
  assert.equal(token, 'a.b.c');
  assert.equal(seen.url, 'https://oauth2.googleapis.com/token');
  const body = new URLSearchParams(seen.init.body);
  assert.equal(body.get('code'), 'the-code');
  assert.equal(body.get('client_secret'), 's3cret');
  assert.equal(body.get('grant_type'), 'authorization_code');
  assert.equal(await exchangeCode(CFG, 'c', async () => ({ ok: false })), null);
  assert.equal(await exchangeCode(CFG, 'c', async () => { throw new Error('offline'); }), null);
  assert.equal(await exchangeCode(CFG, 'c', async () => ({ ok: true, json: async () => ({}) })), null);
});

async function startServer(t, env = {}) {
  const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'gym-google-'));
  const child = spawn(process.execPath, ['server.js'], {
    cwd: API, stdio: ['ignore', 'pipe', 'pipe'],
    env: { ...process.env, PORT: '0', DATA_DIR: dataDir, ORIGIN: 'http://localhost:8080', RP_ID: 'localhost', MEDIA_UPLOADS: '0',
      GOOGLE_CLIENT_ID: '', GOOGLE_CLIENT_SECRET: '', GOOGLE_LOGIN_ONLY: '', PASSWORD_LOGIN: '', INVITE_ONLY: '', ...env }
  });
  t.after(() => { child.kill('SIGKILL'); fs.rmSync(dataDir, { recursive: true, force: true }); });
  const port = await boundPort(child);
  return (p, init) => fetch(`http://127.0.0.1:${port}${p}`, { redirect: 'manual', ...init });
}
const ON = { GOOGLE_CLIENT_ID: 'cid.apps.googleusercontent.com', GOOGLE_CLIENT_SECRET: 's3cret' };

test('without the settings the routes are a plain 404 and the config says nothing', async t => {
  const get = await startServer(t);
  assert.equal((await get('/api/login/google')).status, 404);
  assert.equal((await get('/api/login/google/callback?code=x&state=y')).status, 404);
  const cfg = await (await get('/api/config')).json();
  assert.ok(!('google_login' in cfg) && !('google_only' in cfg));
});

test('with them, the start sends the browser to Google and keeps the state in a cookie', async t => {
  const get = await startServer(t, ON);
  const cfg = await (await get('/api/config')).json();
  assert.equal(cfg.google_login, true);
  assert.ok(!('google_only' in cfg));
  const r = await get('/api/login/google');
  assert.equal(r.status, 302);
  const to = new URL(r.headers.get('location'));
  assert.equal(to.hostname, 'accounts.google.com');
  assert.equal(to.searchParams.get('redirect_uri'), 'http://localhost:8080/api/login/google/callback');
  const kept = readStateCookie(r.headers.get('set-cookie').split(';')[0]);
  assert.equal(kept.state, to.searchParams.get('state'));
  assert.equal(kept.nonce, to.searchParams.get('nonce'));
});

test('a callback this browser did not start goes back to the sign-in screen, signed out', async t => {
  const get = await startServer(t, ON);
  const start = await get('/api/login/google');
  const cookie = start.headers.get('set-cookie').split(';')[0];
  for (const [url, headers, reason] of [
    ['/api/login/google/callback?code=abc&state=' + 'z'.repeat(32), { cookie }, 'failed'],
    ['/api/login/google/callback?code=abc&state=whatever', {}, 'failed'],
    ['/api/login/google/callback?error=access_denied', { cookie }, 'cancelled']
  ]) {
    const r = await get(url, { headers });
    assert.equal(r.status, 302);
    assert.equal(r.headers.get('location'), 'http://localhost:8080/?google=' + reason);
    assert.ok(!/gym_session|__Host/.test(r.headers.get('set-cookie') || '') || /Max-Age=0/.test(r.headers.get('set-cookie')));
  }
});

test('Google only: the config says so and no other road creates a profile', async t => {
  const get = await startServer(t, { ...ON, GOOGLE_LOGIN_ONLY: '1', PASSWORD_LOGIN: '1' });
  const cfg = await (await get('/api/config')).json();
  assert.equal(cfg.google_only, true);
  assert.equal(cfg.allow_guest, false);
  assert.ok(!('password_login' in cfg));
  const post = (p, body) => get(p, { method: 'POST', headers: { 'Content-Type': 'application/json', Origin: 'http://localhost:8080' }, body: JSON.stringify(body) });
  assert.equal((await post('/api/register/options', { name: 'Eve' })).status, 404);
  assert.equal((await post('/api/register/verify', {})).status, 404);
  assert.equal((await post('/api/register/password', { name: 'Eve', password: 'correct horse battery' })).status, 404);
  assert.equal((await post('/api/login/password', { name: 'Eve', password: 'x' })).status, 404);
});

test('started by the app, the start keeps its challenge and a cancel goes back to the app', async t => {
  const get = await startServer(t, { ...ON, APP_NAME: 'gmygym' });
  const r = await get('/api/login/google?app=' + CHALLENGE);
  assert.equal(r.status, 302);
  const cookie = r.headers.get('set-cookie').split(';')[0];
  assert.equal(readStateCookie(cookie).app, CHALLENGE);
  // A malformed challenge is a plain browser sign-in.
  const plain = await get('/api/login/google?app=nope');
  assert.ok(!('app' in readStateCookie(plain.headers.get('set-cookie').split(';')[0])));
  const back = await get('/api/login/google/callback?error=access_denied', { headers: { cookie } });
  assert.equal(back.status, 302);
  assert.equal(back.headers.get('location'), 'gmygym://auth?error=cancelled');
});

test('a pairing code without the secret it was made for is refused', async t => {
  const get = await startServer(t, ON);
  const r = await get('/api/pair/redeem', { method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ code: 'ABCDEFGH', verifier: VERIFIER }) });
  assert.equal(r.status, 400);
});
