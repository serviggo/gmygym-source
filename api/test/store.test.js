/* The document store (store.js): the same calls over files and over Postgres.
 * The file side always runs. The Postgres side runs when TEST_DATABASE_URL names a database that
 * may be written to (CI has none; scripts/store-migrate.mjs is tried against the same one). */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { fileStore, pgStore, createStore } from '../store.js';

const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'store-'));

function behaves(name, make) {
  test(`${name}: reads back what was written, and says when there is nothing`, () => {
    const dir = tmp(), s = make(dir), f = path.join(dir, 'state-u1.json');
    try {
      assert.throws(() => s.read(f), e => e.code === 'ENOENT');
      assert.throws(() => s.stat(f), e => e.code === 'ENOENT');
      assert.throws(() => s.unlink(f), e => e.code === 'ENOENT');
      const text = JSON.stringify({ _rev: 7, note: 'çğış 日本 \u0000x', big: 'x'.repeat(200000) });
      s.write(f, text, 0o600);
      assert.equal(s.read(f), text);
      const a = s.stat(f);
      assert.equal(a.size, Buffer.byteLength(text));
      assert.ok(a.mtimeMs > 0);
      s.write(f, text.replace('"_rev":7', '"_rev":8'), 0o600);
      assert.equal(JSON.parse(s.read(f))._rev, 8);
      assert.ok(s.list(dir).includes('state-u1.json'));
      s.unlink(f);
      assert.throws(() => s.read(f), e => e.code === 'ENOENT');
    } finally { s.close(); fs.rmSync(dir, { recursive: true, force: true }); }
  });
}

behaves('files', () => fileStore());
test('no DATABASE_URL means files', () => {
  assert.equal(createStore({ dataDir: '/x', env: {} }).kind, 'files');
});

const url = process.env.TEST_DATABASE_URL;
const pgTest = url ? test : test.skip;
if (url) behaves('postgres', dir => pgStore({ url, dataDir: dir }));

pgTest('postgres: a write changes what stat says, even back to back at the same size', () => {
  const dir = tmp(), s = pgStore({ url, dataDir: dir }), f = path.join(dir, 'state-stat.json');
  try {
    const seen = new Set();
    for (let i = 0; i < 20; i++) { s.write(f, `{"_rev":${10 + i}}`); seen.add(s.stat(f).mtimeMs); }
    assert.equal(seen.size, 20);
    s.unlink(f);
  } finally { s.close(); }
});

pgTest('postgres: a database that is not there fails the call, it does not hang', () => {
  assert.throws(() => pgStore({ url: 'postgres://nobody:nothing@127.0.0.1:1/none', dataDir: '/x', timeoutMs: 20000 }), e => e.code === 'ESTORE');
});

pgTest('store-migrate: files to the database and back, refusing to replace what differs', () => {
  const dir = tmp(), back = tmp();
  const script = fileURLToPath(new URL('../scripts/store-migrate.mjs', import.meta.url));
  const run = (mode, dataDir, ...flags) => execFileSync(process.execPath, [script, mode, ...flags], { env: { ...process.env, DATA_DIR: dataDir, DATABASE_URL: url }, encoding: 'utf8', stdio: 'pipe' });
  const s = pgStore({ url, dataDir: dir });
  try {
    for (const n of s.list()) s.unlink(path.join(dir, n));
    fs.writeFileSync(path.join(dir, 'db.json'), '{"users":[{"id":"u1"}]}');
    fs.writeFileSync(path.join(dir, 'state-u1.json'), '{"_rev":3}');
    fs.writeFileSync(path.join(dir, 'secret'), 'not a document');
    assert.match(run('to-db', dir), /2 documents copied into the database/);
    assert.deepEqual(s.list(), ['db.json', 'state-u1.json']);
    assert.equal(s.read(path.join(dir, 'state-u1.json')), '{"_rev":3}');
    // The database moved on: older files do not replace it unless told to.
    s.write(path.join(dir, 'state-u1.json'), '{"_rev":4}');
    assert.throws(() => run('to-db', dir), e => /already at the destination/.test(e.stderr));
    assert.equal(s.read(path.join(dir, 'state-u1.json')), '{"_rev":4}');
    assert.match(run('to-files', back), /2 documents copied/);
    assert.equal(fs.readFileSync(path.join(back, 'state-u1.json'), 'utf8'), '{"_rev":4}');
    assert.match(run('check', back), /state-u1\.json: same in both/);
    for (const n of s.list()) s.unlink(path.join(dir, n));
  } finally { s.close(); fs.rmSync(dir, { recursive: true, force: true }); fs.rmSync(back, { recursive: true, force: true }); }
});

test('the Coach reads a profile through the reader the server hands it, not the old file', async () => {
  const jobs = await import('../coach/jobs.js');
  jobs.useStateReader(uid => (uid === 'u1' ? { coach: { consent: { agreedAt: '2026-11-12T10:11:18Z', version: 2 } } } : null));
  assert.equal(jobs.readState('u1').coach.consent.version, 2);
  assert.equal(jobs.readState('nobody'), null);
  jobs.useStateReader(() => { throw new Error('db down'); });
  assert.equal(jobs.readState('u1'), null);
  jobs.useStateReader(null);
});
