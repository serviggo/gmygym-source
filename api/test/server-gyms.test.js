/* /api/gyms through a real server: sharing a gym, finding and joining it from another profile,
 * the owner's changes reaching the member, the config flag, GYM_SHARING=0, and an account that is
 * deleted taking its gyms along. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { boundPort } from './helpers.mjs';

const API = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const SECRET = crypto.randomBytes(32).toString('hex');
const mint = uid => { const p = `${uid}:${Date.now() + 86400000}:0`; return p + '.' + crypto.createHmac('sha256', SECRET).update(p).digest('base64url'); };
const asUser = uid => ({ Cookie: `gymsid=${mint(uid)}`, 'Content-Type': 'application/json' });

async function startServer(t, env = {}) {
  const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'gym-list-srv-'));
  fs.writeFileSync(path.join(dataDir, 'secret'), SECRET, { mode: 0o600 });
  const created = new Date().toISOString();
  fs.writeFileSync(path.join(dataDir, 'db.json'), JSON.stringify({
    users: [{ id: 'u_a', name: 'A', created }, { id: 'u_b', name: 'B', created }, { id: 'u_admin', name: 'Admin', created, admin: true, owner: true }],
    creds: [], subs: [], invites: []
  }));
  const child = spawn(process.execPath, ['server.js'], {
    cwd: API, stdio: ['ignore', 'pipe', 'pipe'],
    env: { ...process.env, PORT: '0', DATA_DIR: dataDir, ORIGIN: 'http://localhost:8080', RP_ID: 'localhost', ...env }
  });
  const h = { log: '', dataDir };
  child.stdout.on('data', d => h.log += d);
  child.stderr.on('data', d => h.log += d);
  t.after(() => { child.kill('SIGKILL'); fs.rmSync(dataDir, { recursive: true, force: true }); });
  h.api = `http://127.0.0.1:${await boundPort(child, () => h.log)}`;
  h.call = async (method, p, body, uid = 'u_a') => {
    const r = await fetch(h.api + p, { method, headers: uid ? asUser(uid) : { 'Content-Type': 'application/json' }, ...(body ? { body: JSON.stringify(body) } : {}) });
    return { status: r.status, body: await r.json().catch(() => null), headers: r.headers };
  };
  return h;
}

const CLUB = { name: 'Iron Yard', kind: 'club', address: 'Bağdat Cd. 1, İstanbul', lat: 40.9634, lng: 29.0661, equipment: ['barbell', 'squat rack', 'flat bench', 'bench'], inventory: { dumbbells: { kg: [5, 10, 15] } }, visibility: 'public' };

test('every route wants a session', async t => {
  const h = await startServer(t);
  for (const [m, p] of [['GET', '/api/gyms'], ['GET', '/api/gyms/find'], ['GET', '/api/gyms/gym?id=x'], ['POST', '/api/gyms/save'], ['POST', '/api/gyms/delete'], ['POST', '/api/gyms/join'], ['POST', '/api/gyms/leave'], ['POST', '/api/gyms/review'], ['POST', '/api/gyms/review/delete'], ['POST', '/api/gyms/report'], ['POST', '/api/gyms/block'], ['POST', '/api/gyms/unblock'], ['GET', '/api/admin/gyms/reports'], ['POST', '/api/admin/gyms/report']]) {
    const r = await h.call(m, p, m === 'POST' ? {} : null, null);
    assert.equal(r.status, 401, `${m} ${p}`);
  }
});

test('the config says the server has a gym list, to a session only', async t => {
  const h = await startServer(t);
  assert.equal((await h.call('GET', '/api/config')).body.gyms, true);
  assert.equal('gyms' in (await h.call('GET', '/api/config', null, null)).body, false);
});

test('share, find, join, change, leave', async t => {
  const h = await startServer(t);
  const made = await h.call('POST', '/api/gyms/save', CLUB);
  assert.equal(made.status, 200);
  const gym = made.body.gym;
  assert.equal(gym.mine, true);
  assert.equal(typeof gym.code, 'string');

  const found = await h.call('GET', '/api/gyms/find?q=iron&lat=40.97&lng=29.06', null, 'u_b');
  assert.equal(found.status, 200);
  assert.equal(found.body.gyms.length, 1);
  assert.ok(found.body.gyms[0].km < 2);
  assert.equal('code' in found.body.gyms[0], false);
  assert.equal('inventory' in found.body.gyms[0], false, 'the list is the short form');

  const joined = await h.call('POST', '/api/gyms/join', { id: gym.id }, 'u_b');
  assert.equal(joined.status, 200);
  assert.equal(joined.body.gym.joined, true);
  assert.deepEqual(joined.body.gym.inventory, { dumbbells: { kg: [5, 10, 15] } });
  assert.equal(joined.body.gym.members, 2);

  const changed = await h.call('POST', '/api/gyms/save', { ...CLUB, id: gym.id, equipment: [...CLUB.equipment, 'cable'] });
  assert.equal(changed.body.gym.rev, 2);
  const mine = await h.call('GET', '/api/gyms', null, 'u_b');
  assert.equal(mine.body.gyms[0].rev, 2);
  assert.ok(mine.body.gyms[0].equipment.includes('cable'));

  assert.equal((await h.call('POST', '/api/gyms/save', { ...CLUB, id: gym.id, name: 'Taken' }, 'u_b')).status, 404, 'a member cannot change it');
  assert.equal((await h.call('POST', '/api/gyms/leave', { id: gym.id }, 'u_b')).status, 200);
  assert.deepEqual((await h.call('GET', '/api/gyms', null, 'u_b')).body.gyms, []);
  assert.equal((await h.call('POST', '/api/gyms/leave', { id: gym.id })).status, 400, 'the owner does not leave');
});

test('a gym by code: only the code opens it', async t => {
  const h = await startServer(t);
  const gym = (await h.call('POST', '/api/gyms/save', { name: 'Spare room', kind: 'home', equipment: ['dumbbell'] })).body.gym;
  assert.equal(gym.visibility, 'code');
  assert.deepEqual((await h.call('GET', '/api/gyms/find', null, 'u_b')).body.gyms, []);
  assert.equal((await h.call('GET', '/api/gyms/gym?id=' + gym.id, null, 'u_b')).status, 404);
  const seen = await h.call('GET', '/api/gyms/gym?code=' + gym.code.toLowerCase(), null, 'u_b');
  assert.equal(seen.status, 200);
  assert.equal(seen.body.gym.name, 'Spare room');
  const wrong = await h.call('POST', '/api/gyms/join', { code: 'ZZZZ2222' }, 'u_b');
  assert.equal(wrong.status, 404);
  assert.equal(wrong.body.code, 'code');
  assert.equal((await h.call('POST', '/api/gyms/join', { code: gym.code }, 'u_b')).body.gym.joined, true);
});

test('tries at a code are counted', async t => {
  const h = await startServer(t);
  let last;
  for (let i = 0; i < 31; i++) last = await h.call('GET', '/api/gyms/gym?code=AAAA2222', null, 'u_b');
  assert.equal(last.status, 429);
  assert.ok(Number(last.headers.get('retry-after')) > 0);
  assert.equal((await h.call('GET', '/api/gyms/gym?code=AAAA2222')).status, 404, 'another profile has its own budget');
});

test('a gym that cannot be saved is a 400 with its reason', async t => {
  const h = await startServer(t);
  const noName = await h.call('POST', '/api/gyms/save', { name: '' });
  assert.equal(noName.status, 400);
  assert.equal(noName.body.code, 'name');
  assert.equal((await h.call('POST', '/api/gyms/save', { name: 'x', lat: 41 })).body.code, 'place');
});

test('an admin takes any gym off the list, and it is in the activity log', async t => {
  const h = await startServer(t);
  const gym = (await h.call('POST', '/api/gyms/save', CLUB)).body.gym;
  assert.equal((await h.call('POST', '/api/gyms/delete', { id: gym.id }, 'u_b')).status, 404);
  assert.equal((await h.call('POST', '/api/gyms/delete', { id: gym.id }, 'u_admin')).status, 200);
  assert.deepEqual((await h.call('GET', '/api/gyms')).body.gyms, []);
  const evs = (await h.call('GET', '/api/admin/audit', null, 'u_admin')).body.events.map(e => e.ev);
  assert.ok(evs.includes('gym.share') && evs.includes('admin.gym.delete'), JSON.stringify(evs));
});

test('a deleted account takes its gyms along', async t => {
  const h = await startServer(t);
  const gym = (await h.call('POST', '/api/gyms/save', CLUB)).body.gym;
  await h.call('POST', '/api/gyms/join', { id: gym.id }, 'u_b');
  assert.equal((await h.call('POST', '/api/admin/user/delete', { id: 'u_a' }, 'u_admin')).status, 200);
  assert.deepEqual((await h.call('GET', '/api/gyms', null, 'u_b')).body.gyms, []);
  assert.deepEqual((await h.call('GET', '/api/gyms/find', null, 'u_b')).body.gyms, []);
});

test('a disabled owner’s gym is off the public list', async t => {
  const h = await startServer(t);
  await h.call('POST', '/api/gyms/save', CLUB);
  assert.equal((await h.call('POST', '/api/admin/user/disable', { id: 'u_a', disabled: true }, 'u_admin')).status, 200);
  assert.deepEqual((await h.call('GET', '/api/gyms/find', null, 'u_b')).body.gyms, []);
});

test('rating a gym: a member rates and comments, everyone who sees the gym reads it', async t => {
  const h = await startServer(t);
  const gym = (await h.call('POST', '/api/gyms/save', CLUB)).body.gym;
  assert.deepEqual(gym.rating, { avg: null, count: 0 });
  assert.equal((await h.call('POST', '/api/gyms/review', { id: gym.id, stars: 5 }, 'u_b')).status, 404, 'not before joining');
  await h.call('POST', '/api/gyms/join', { id: gym.id }, 'u_b');
  assert.equal((await h.call('POST', '/api/gyms/review', { id: gym.id, stars: 7 }, 'u_b')).body.code, 'stars');
  const rated = await h.call('POST', '/api/gyms/review', { id: gym.id, stars: 4, text: 'Plenty of racks', name: 'Bea' }, 'u_b');
  assert.equal(rated.status, 200);
  assert.deepEqual(rated.body.gym.rating, { avg: 4, count: 1 });
  assert.equal(rated.body.gym.reviews[0].mine, true);

  const own = await h.call('POST', '/api/gyms/review', { id: gym.id, stars: 5 });
  assert.equal(own.status, 403);
  assert.equal(own.body.code, 'owner');

  const seen = (await h.call('GET', '/api/gyms/gym?id=' + gym.id, null, 'u_admin')).body.gym;
  assert.equal(seen.reviews.length, 1);
  assert.deepEqual({ ...seen.reviews[0], id: '', at: 0 }, { id: '', stars: 4, text: 'Plenty of racks', name: 'Bea', at: 0 });
  assert.deepEqual((await h.call('GET', '/api/gyms/find', null, 'u_admin')).body.gyms[0].rating, { avg: 4, count: 1 });

  // The owner cannot take it down; the author can; so can an admin, and that is logged.
  assert.equal((await h.call('POST', '/api/gyms/review/delete', { id: gym.id, review: seen.reviews[0].id })).status, 404);
  assert.equal((await h.call('POST', '/api/gyms/review/delete', { id: gym.id, review: seen.reviews[0].id }, 'u_admin')).body.gym.rating.count, 0);
  const evs = (await h.call('GET', '/api/admin/audit', null, 'u_admin')).body.events.map(e => e.ev);
  assert.ok(evs.includes('admin.gym.review.delete'), JSON.stringify(evs));
  await h.call('POST', '/api/gyms/review', { id: gym.id, stars: 2 }, 'u_b');
  assert.equal((await h.call('POST', '/api/gyms/review/delete', { id: gym.id }, 'u_b')).body.gym.rating.count, 0);
  assert.equal((await h.call('POST', '/api/gyms/review/delete', { id: gym.id }, 'u_b')).body.code, 'review');
});

test('a gym and a rating are reported, and an admin settles it', async t => {
  const h = await startServer(t);
  const gym = (await h.call('POST', '/api/gyms/save', CLUB)).body.gym;
  await h.call('POST', '/api/gyms/join', { id: gym.id }, 'u_b');
  const review = (await h.call('POST', '/api/gyms/review', { id: gym.id, stars: 1, text: 'Rude words', name: 'Bea' }, 'u_b')).body.gym.reviews[0].id;
  assert.equal((await h.call('POST', '/api/gyms/report', { id: gym.id })).body.code, 'own');
  assert.equal((await h.call('POST', '/api/gyms/report', { id: gym.id, review, reason: 'Harassment or hate' })).status, 200);
  assert.equal((await h.call('POST', '/api/gyms/report', { id: gym.id, reason: 'Spam or scam' }, 'u_b')).status, 200);
  assert.equal((await h.call('GET', '/api/admin/gyms/reports', null, 'u_b')).status, 403);
  assert.equal((await h.call('POST', '/api/admin/gyms/report', { id: 'x', action: 'remove' }, 'u_b')).status, 403);
  const open = (await h.call('GET', '/api/admin/gyms/reports', null, 'u_admin')).body.reports;
  assert.deepEqual(open.map(r => [r.kind, r.reason, r.gym]), [['gym', 'Spam or scam', 'Iron Yard'], ['rating', 'Harassment or hate', 'Iron Yard']]);
  assert.equal(open[1].text, 'Bea: Rude words');
  await h.call('POST', '/api/admin/gyms/report', { id: open[1].id, action: 'remove' }, 'u_admin');
  assert.equal((await h.call('GET', '/api/gyms/gym?id=' + gym.id)).body.gym.rating.count, 0);
  await h.call('POST', '/api/admin/gyms/report', { id: open[0].id, action: 'remove' }, 'u_admin');
  assert.equal((await h.call('GET', '/api/gyms/gym?id=' + gym.id)).status, 404);
  assert.deepEqual((await h.call('GET', '/api/admin/gyms/reports', null, 'u_admin')).body.reports, []);
});

test('a blocked person’s gyms are gone from the list until the block is taken back', async t => {
  const h = await startServer(t);
  const gym = (await h.call('POST', '/api/gyms/save', CLUB)).body.gym;
  assert.equal((await h.call('POST', '/api/gyms/block', { id: gym.id }, 'u_b')).status, 200);
  const found = (await h.call('GET', '/api/gyms/find', null, 'u_b')).body;
  assert.deepEqual(found, { gyms: [], blocked: 1 });
  await h.call('POST', '/api/gyms/unblock', {}, 'u_b');
  assert.equal((await h.call('GET', '/api/gyms/find', null, 'u_b')).body.gyms.length, 1);
});

test('GYM_SHARING=0: no routes, no flag', async t => {
  const h = await startServer(t, { GYM_SHARING: '0' });
  assert.equal((await h.call('GET', '/api/gyms')).status, 404);
  assert.equal((await h.call('POST', '/api/gyms/save', CLUB)).status, 404);
  assert.equal('gyms' in (await h.call('GET', '/api/config')).body, false);
});
