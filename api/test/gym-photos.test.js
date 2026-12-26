import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createGymPhotos, decodeJpeg, parseScan, scanMessages } from '../gym-photos.js';
import { gymRoutes } from '../gym-routes.js';
import { cleanGym } from '../gyms.js';

const JPEG = 'data:image/jpeg;base64,' + Buffer.from([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3]).toString('base64');
const store = () => createGymPhotos({ dataDir: fs.mkdtempSync(path.join(os.tmpdir(), 'gym-photos-')) });

function memoryBlobs() {
  const m = new Map();
  return { putBuffer: async (k, b) => { m.set(k, b); }, getBuffer: async k => m.get(k) ?? null, has: async k => m.has(k), del: async k => { m.delete(k); },
    list: async pre => [...m.keys()].filter(k => k.startsWith(pre)), delPrefix: async pre => { for (const k of [...m.keys()]) if (k.startsWith(pre)) m.delete(k); } };
}

test('only a JPEG is taken', async () => {
  assert.ok(decodeJpeg(JPEG));
  assert.equal(decodeJpeg('data:image/jpeg;base64,' + Buffer.from('<svg>').toString('base64')), null);
  assert.equal(decodeJpeg('data:image/svg+xml;base64,AAAA'), null);
  await assert.rejects(store().save('u1', 'nope'), e => e.status === 400);
});

for (const [where, make] of [['on disk', store], ['in S3', () => createGymPhotos({ dataDir: fs.mkdtempSync(path.join(os.tmpdir(), 'gym-photos-')), blobs: memoryBlobs() })]]) {
  test(`a photo is its owner's to use and delete, and goes with the account (${where})`, async () => {
    const p = make(), id = await p.save('u1', JPEG);
    assert.ok(await p.read(id));
    assert.equal(await p.owns('u1', id), true);
    assert.equal(await p.owns('u2', id), false);
    await p.remove('u2', id);
    assert.ok(await p.read(id), 'somebody else cannot delete it');
    await p.removeUser('u1');
    assert.equal(await p.read(id), null);
  });
}

test('an id cannot walk out of the folder', async () => {
  const p = store();
  for (const bad of ['../../etc/passwd', 'a_b', '', null, '0123456789abcdef_../x']) assert.equal(await p.read(bad), null);
});

test('the model can only name pieces of the list', () => {
  const found = parseScan('Here: {"found":[{"id":"Flat Bench","count":2.4,"sure":true},{"id":"rocket","count":1},{"id":"flat bench","count":3,"sure":false},{"id":"dumbbell","count":0,"sure":false}]}', ['flat bench', 'dumbbell']);
  assert.deepEqual(found, [{ id: 'flat bench', count: 3, sure: true }, { id: 'dumbbell', count: 1, sure: false }]);
  assert.throws(() => parseScan('no json', ['dumbbell']));
  assert.equal(scanMessages([Buffer.from('x')], ['dumbbell'])[1].content.length, 2);
});

test('a save without the field leaves the cover, null takes it off', () => {
  const id = '0123456789abcdef_' + '0'.repeat(32);
  assert.equal(Object.hasOwn(cleanGym({ name: 'A' }), 'cover'), false);
  assert.equal(cleanGym({ name: 'A', cover: id }).cover, id);
  assert.equal(cleanGym({ name: 'A', cover: null }).cover, null);
  assert.equal(cleanGym({ name: 'A', cover: '../x' }).cover, null);
});

function call(routes, key, body) {
  return new Promise(resolve => {
    const res = {};
    routes[key]({ url: '/x', body }, res).then(() => resolve(res.out));
  });
}
const routesWith = ({ paid = true, run, credits = null, on = true, allowed = true }) => {
  const r = gymRoutes({
    json: (res, status, body) => { res.out = { status, body }; },
    readBody: async req => req.body, readSession: () => ({ id: 'u1' }),
    gyms: {}, photos: store(), isPaid: () => paid, aiAllowed: () => allowed, credits, scan: { on: () => on, run },
  });
  return r;
};

test('the scan is for paid accounts, and a failed one gives its credits back', async () => {
  const body = { images: [JPEG], allowed: ['dumbbell'] };
  assert.equal((await call(routesWith({ paid: false }), 'POST /api/gyms/scan', body)).body.code, 'paid');
  assert.equal((await call(routesWith({ on: false }), 'POST /api/gyms/scan', body)).status, 503);
  assert.equal((await call(routesWith({ allowed: false, run: async () => { throw new Error('must not run'); } }), 'POST /api/gyms/scan', body)).body.code, 'consent');
  const log = [];
  const credits = { canSpend: () => ({ ok: true }), spend: async () => { log.push('spend'); return { ok: true }; }, refund: async () => { log.push('refund'); } };
  const ok = await call(routesWith({ credits, run: async () => [{ id: 'dumbbell', count: 2, sure: true }] }), 'POST /api/gyms/scan', body);
  assert.deepEqual(ok.body.found, [{ id: 'dumbbell', count: 2, sure: true }]);
  assert.deepEqual(log, ['spend']);
  const err = console.error; console.error = () => {};
  const bad = await call(routesWith({ credits, run: async () => { throw new Error('down'); } }), 'POST /api/gyms/scan', body);
  console.error = err;
  assert.equal(bad.status, 502);
  assert.deepEqual(log, ['spend', 'spend', 'refund']);
});
