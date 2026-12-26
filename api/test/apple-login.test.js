/* Sign in with Apple on the website: the pure pieces (apple-login.js) and the real server around
   them, with a stand-in Apple on this machine (APPLE_TOKEN_URL, APPLE_JWKS_URL) that checks the
   client secret as Apple does. Nothing talks to Apple. */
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
import { appleWebConfig, appleClientSecret, appleGivenName, readStateCookie } from '../apple-login.js';

const API = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const ORIGIN = 'https://gym.example';
const SERVICE = 'com.example.gym.web';
const ec = crypto.generateKeyPairSync('ec', { namedCurve: 'P-256' });
const P8 = ec.privateKey.export({ type: 'pkcs8', format: 'pem' });
const rsa = crypto.generateKeyPairSync('rsa', { modulusLength: 2048 });
const forger = crypto.generateKeyPairSync('rsa', { modulusLength: 2048 });
const b64 = o => Buffer.from(JSON.stringify(o)).toString('base64url');
const now = () => Math.floor(Date.now() / 1000);
const idToken = (claims, key = rsa.privateKey) => {
  const b = b64({ alg: 'RS256', kid: 'a1' }) + '.' + b64({ iss: 'https://appleid.apple.com', aud: SERVICE, iat: now(), exp: now() + 600, sub: '001.apple', email: 'ada@example.com', email_verified: true, ...claims });
  return b + '.' + crypto.sign('RSA-SHA256', Buffer.from(b), key).toString('base64url');
};
const SETTINGS = { APPLE_WEB_CLIENT_ID: SERVICE, APPLE_TEAM_ID: 'TEAM123456', APPLE_KEY_ID: 'KEY1234567', APPLE_KEY_FILE: '/key.p8' };

test('on only with all four settings, https and a real Apple key; the warning names no value', () => {
  const read = () => P8;
  assert.deepEqual(appleWebConfig({}, ORIGIN, read), { config: null, warning: null });
  assert.ok(appleWebConfig(SETTINGS, ORIGIN, read).config);
  const part = appleWebConfig({ ...SETTINGS, APPLE_KEY_ID: '' }, ORIGIN, read);
  assert.equal(part.config, null);
  assert.match(part.warning, /APPLE_KEY_ID missing/);
  assert.ok(!part.warning.includes('TEAM123456'));
  assert.match(appleWebConfig(SETTINGS, 'http://localhost:8080', read).warning, /not https/);
  assert.match(appleWebConfig(SETTINGS, ORIGIN, () => { throw new Error('no file'); }).warning, /not a readable/);
  const rsaPem = rsa.privateKey.export({ type: 'pkcs8', format: 'pem' });
  assert.match(appleWebConfig(SETTINGS, ORIGIN, () => rsaPem).warning, /not an Apple key/);
});

test('the client secret is a short ES256 JWT that the key\'s public half verifies', () => {
  const [h, p, s] = appleClientSecret(appleWebConfig(SETTINGS, ORIGIN, () => P8).config).split('.');
  assert.deepEqual(JSON.parse(Buffer.from(h, 'base64url')), { alg: 'ES256', kid: 'KEY1234567' });
  const c = JSON.parse(Buffer.from(p, 'base64url'));
  assert.equal(c.iss, 'TEAM123456'); assert.equal(c.sub, SERVICE); assert.equal(c.aud, 'https://appleid.apple.com'); assert.equal(c.exp - c.iat, 300);
  assert.ok(crypto.verify('sha256', Buffer.from(h + '.' + p), { key: ec.publicKey, dsaEncoding: 'ieee-p1363' }, Buffer.from(s, 'base64url')));
});

test('the posted name is only a name: anything odd is no name', () => {
  assert.deepEqual(appleGivenName('{"name":{"firstName":"Ada","lastName":"L"}}'), { givenName: 'Ada', familyName: 'L' });
  for (const x of [null, '', 'x', 'null', '[]', '{"name":7}', '"' + 'a'.repeat(3000) + '"']) assert.deepEqual(appleGivenName(x), {});
});

async function start(t, env = {}, users = []) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'gym-apple-'));
  const SECRET = crypto.randomBytes(32).toString('hex');
  fs.writeFileSync(path.join(dir, 'secret'), SECRET); fs.writeFileSync(path.join(dir, 'k.p8'), P8);
  fs.writeFileSync(path.join(dir, 'db.json'), JSON.stringify({ users, creds: [], subs: [], invites: [] }));
  const h = { log: '', next: () => ({}), exchanges: [] };
  const apple = http.createServer((req, res) => {
    let b = ''; req.on('data', d => b += d); req.on('end', () => {
      if (req.url === '/keys') return res.end(JSON.stringify({ keys: [{ ...rsa.publicKey.export({ format: 'jwk' }), kid: 'a1' }] }));
      const q = new URLSearchParams(b), [a, p, s] = q.get('client_secret').split('.');
      h.exchanges.push(q);
      const ok = crypto.verify('sha256', Buffer.from(a + '.' + p), { key: ec.publicKey, dsaEncoding: 'ieee-p1363' }, Buffer.from(s, 'base64url'));
      const r = ok && q.get('redirect_uri') === ORIGIN + '/api/login/apple/callback' ? h.next() : { error: 'invalid_client' };
      res.writeHead(r.error ? 400 : 200, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(r));
    });
  });
  await new Promise(r => apple.listen(0, '127.0.0.1', r));
  const at = `http://127.0.0.1:${apple.address().port}`;
  const child = spawn(process.execPath, ['server.js'], { cwd: API, stdio: ['ignore', 'pipe', 'pipe'], env: {
    ...process.env, PORT: '0', DATA_DIR: dir, ORIGIN, RP_ID: 'gym.example', MEDIA_UPLOADS: '0', DATABASE_URL: '',
    GOOGLE_CLIENT_ID: '', GOOGLE_CLIENT_SECRET: '', GOOGLE_LOGIN_ONLY: '', GOOGLE_ALLOWED_EMAILS: '', PASSWORD_LOGIN: '', INVITE_ONLY: '',
    FIRST_USER_ADMIN: '', MICROSOFT_CLIENT_ID: '', MICROSOFT_CLIENT_SECRET: '', APPLE_BUNDLE_IDS: '',
    ...SETTINGS, APPLE_KEY_FILE: path.join(dir, 'k.p8'), APPLE_TOKEN_URL: at + '/token', APPLE_JWKS_URL: at + '/keys', ...env } });
  child.stdout.on('data', d => h.log += d); child.stderr.on('data', d => h.log += d);
  t.after(() => { child.kill('SIGKILL'); apple.close(); fs.rmSync(dir, { recursive: true, force: true }); });
  const port = await boundPort(child, () => h.log);
  h.get = (p, init) => fetch(`http://127.0.0.1:${port}${p}`, { redirect: 'manual', ...init });
  h.users = () => JSON.parse(fs.readFileSync(path.join(dir, 'db.json'), 'utf8')).users;
  h.session = uid => { const p = `${uid}:${Date.now() + 86400000}:0:c`; return 'gymsid=' + p + '.' + crypto.createHmac('sha256', SECRET).update(p).digest('base64url'); };
  h.begin = async (q = '', cookie) => {
    const r = await h.get('/api/login/apple' + q, { headers: cookie ? { cookie } : {} });
    const to = new URL(r.headers.get('location'));
    return { r, to, set: r.headers.get('set-cookie'), cookie: r.headers.get('set-cookie').split(';')[0], state: to.searchParams.get('state'), nonce: to.searchParams.get('nonce') };
  };
  // As a browser does it: Apple's origin, cross-site, and never the Lax session cookie.
  h.back = async (fields, cookie, headers = {}) => {
    const r = await h.get('/api/login/apple/callback', { method: 'POST', body: new URLSearchParams(fields).toString(),
      headers: { 'Content-Type': 'application/x-www-form-urlencoded', Origin: 'https://appleid.apple.com', 'Sec-Fetch-Site': 'cross-site', ...(cookie ? { cookie } : {}), ...headers } });
    const sets = r.headers.getSetCookie();
    return { status: r.status, to: r.headers.get('location'), session: sets.map(c => c.split(';')[0]).find(c => /^(__Host-)?gymsid=.+/.test(c)) || null, sets };
  };
  return h;
}
const user = (id, email) => ({ id, name: id, created: '2026-01-01', google: { sub: 'g-' + id, email } });

test('off: plain 404s and no word in the config', async t => {
  const h = await start(t, { APPLE_WEB_CLIENT_ID: '', APPLE_TEAM_ID: '', APPLE_KEY_ID: '', APPLE_KEY_FILE: '' });
  assert.equal((await h.get('/api/login/apple')).status, 404);
  assert.equal((await h.back({ code: 'x', state: 'y' })).status, 404);
  assert.ok(!('apple_web' in await (await h.get('/api/config')).json()));
});

test('the start, then a first sign-in and a second one to the same profile', async t => {
  const h = await start(t);
  assert.equal((await (await h.get('/api/config')).json()).apple_web, true);
  const a = await h.begin();
  assert.equal(a.r.status, 302);
  assert.equal(a.to.origin + a.to.pathname, 'https://appleid.apple.com/auth/authorize');
  assert.equal(a.to.searchParams.get('response_mode'), 'form_post');
  assert.equal(a.to.searchParams.get('redirect_uri'), ORIGIN + '/api/login/apple/callback');
  assert.match(a.set, /^apple_oauth=[\w-]{43}; Path=\/api\/login\/apple\/callback; Max-Age=600; HttpOnly; Secure; SameSite=None$/);
  assert.equal(readStateCookie(a.cookie), a.state);
  h.next = () => ({ id_token: idToken({ nonce: a.nonce }) });
  const r = await h.back({ code: 'c1', state: a.state, user: '{"name":{"firstName":"Ada","lastName":"Lovelace"}}' }, a.cookie);
  assert.equal(r.to, ORIGIN + '/?app'); assert.ok(r.session);
  assert.equal((await h.get('/api/me', { headers: { cookie: r.session } })).status, 200);
  assert.equal(h.users().length, 1); assert.equal(h.users()[0].name, 'Ada Lovelace');
  const b = await h.begin();
  h.next = () => ({ id_token: idToken({ nonce: b.nonce, email: 'changed@example.com' }) });
  assert.ok((await h.back({ code: 'c2', state: b.state }, b.cookie)).session);
  assert.equal(h.users().length, 1);
  assert.ok(!h.log.includes('PRIVATE KEY'));
});

test('attacks: no cookie, another state, replay, forged or foreign tokens never sign in', async t => {
  const h = await start(t);
  const a = await h.begin(), b = await h.begin();
  h.next = () => ({ id_token: idToken({ nonce: a.nonce }) });
  const refused = async (p, to) => { const r = await p; assert.equal(r.to, ORIGIN + '/?apple=' + to); assert.equal(r.session, null); };
  await refused(h.back({ code: 'c', state: a.state }), 'expired');                       // a victim's browser, the attacker's code
  await refused(h.back({ code: 'c', state: b.state }, a.cookie), 'expired');
  await refused(h.back({ code: 'c', state: a.state }, a.cookie + '; ' + b.cookie), 'expired');
  const made = 'F'.repeat(43);
  await refused(h.back({ code: 'c', state: made }, 'apple_oauth=' + made), 'expired');   // never issued here
  assert.equal(h.exchanges.length, 0, 'none of these reached Apple');
  await refused(h.back({ error: 'user_cancelled_authorize', state: b.state }, b.cookie), 'cancelled');
  assert.ok((await h.back({ code: 'c', state: a.state }, a.cookie)).session);
  await refused(h.back({ code: 'c', state: a.state }, a.cookie), 'expired');             // replay
  const bad = { nonce: s => idToken({ nonce: 'other' }), audience: s => idToken({ nonce: s.nonce, aud: 'com.other' }), issuer: s => idToken({ nonce: s.nonce, iss: 'https://evil.example' }),
    expired: s => idToken({ nonce: s.nonce, exp: now() - 900 }), signature: s => idToken({ nonce: s.nonce }, forger.privateKey), nothing: () => undefined };
  for (const [name, make] of Object.entries(bad)) {
    const s = await h.begin(); h.next = () => ({ id_token: make(s) });
    const r = await h.back({ code: 'c', state: s.state }, s.cookie);
    assert.equal(r.to, ORIGIN + '/?apple=failed', name); assert.equal(r.session, null, name);
  }
  assert.equal(h.users().length, 1);
});

test('the callback takes a small form and nothing else; other routes still refuse a cross-site POST', async t => {
  const h = await start(t, {}, [user('u1', 'u1@example.com')]);
  assert.equal((await h.back({}, null, { 'Content-Type': 'application/json' })).status, 415);
  assert.equal((await h.back({ code: 'x'.repeat(20000) })).status, 413);
  assert.equal((await h.get('/api/login/apple/callback')).status, 404);
  const r = await h.get('/api/account/unlink', { method: 'POST', body: '{}', headers: { 'Content-Type': 'application/json', Origin: 'https://appleid.apple.com', 'Sec-Fetch-Site': 'cross-site', cookie: h.session('u1') } });
  assert.equal(r.status, 403);
});

test('invite-only makes no profile, an address in use is never merged, and a linked account still gets in', async t => {
  const linked = { ...user('u2', 'u2@example.com'), identities: [{ provider: 'apple', providerUserId: '002.apple', email: null, linked: '2026-01-01' }] };
  const h = await start(t, { INVITE_ONLY: '1' }, [user('u1', 'ada@example.com'), linked]);
  const go = async claims => { const s = await h.begin(); h.next = () => ({ id_token: idToken({ nonce: s.nonce, ...claims }) }); return h.back({ code: 'c', state: s.state }, s.cookie); };
  assert.equal((await go({ sub: 'new', email: 'new@example.com' })).to, ORIGIN + '/?apple=invite');
  assert.equal((await go({ sub: 'new2' })).to, ORIGIN + '/?apple=exists');
  assert.equal((await go({ sub: 'new3', email_verified: false })).to, ORIGIN + '/?apple=noemail');
  assert.ok((await go({ sub: '002.apple' })).session);
  assert.equal(h.users().length, 2);
});

test('linking: offered to the profile that started it, done only after its own yes', async t => {
  const h = await start(t, {}, [user('u1', 'ada@example.com'), user('u2', 'u2@example.com')]);
  assert.equal((await h.begin('?link=1').catch(() => null))?.state ?? null, null, 'signed out: no trip');
  const s = await h.begin('?link=1', h.session('u1'));
  h.next = () => ({ id_token: idToken({ nonce: s.nonce }) });
  const r = await h.back({ code: 'c', state: s.state }, s.cookie);
  assert.equal(r.to, ORIGIN + '/?apple=link'); assert.equal(r.session, null);
  assert.ok(!h.users()[0].identities, 'not before the yes');
  assert.equal((await h.get('/api/account/link', { headers: { cookie: h.session('u2') } })).status, 404, 'another profile sees nothing');
  const offer = await (await h.get('/api/account/link', { headers: { cookie: h.session('u1') } })).json();
  assert.equal(offer.provider, 'apple');
  const yes = who => h.get('/api/account/link', { method: 'POST', body: JSON.stringify({ token: offer.token }), headers: { 'Content-Type': 'application/json', Origin: ORIGIN, cookie: h.session(who) } });
  assert.equal((await yes('u2')).status, 404);
  assert.equal((await yes('u1')).status, 200);
  assert.equal(h.users()[0].identities[0].providerUserId, '001.apple');
  const again = await h.begin('?link=1', h.session('u2'));
  h.next = () => ({ id_token: idToken({ nonce: again.nonce }) });
  assert.equal((await h.back({ code: 'c', state: again.state }, again.cookie)).to, ORIGIN + '/?apple=taken');
});
