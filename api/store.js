// Where the API keeps its documents: the accounts (db.json), each profile's state
// (state-<uid>.json), the watch mailboxes (watch-<uid>.json), the shared gyms (gyms.json) and the
// push keys (vapid.json).
//
// Two homes, chosen by the environment:
//   - files under DATA_DIR, as always. The default, and what every self-hosted instance has.
//   - a Postgres database, when DATABASE_URL is set (`postgres://user:pass@host:5432/name`): one
//     row per document in the table `docs`, named as the file would be. The database can be the
//     one beside the API in compose or one somewhere else; only the URL says which.
//
// Either way the calls are the ones the files always got: read, write, stat, unlink, all
// synchronous. That is on purpose. PUT /api/data compares a revision and writes with nothing
// awaited in between, the caches ask "did it change" before every read, and loadDb decides at
// boot whether the server may start; none of that should be rewritten to move a document. So the
// database is asked from a worker thread (store-pg-worker.js) while this thread waits for the
// answer, the way it waits for the disk. A query that does not answer in STORE_TIMEOUT_MS fails
// like a disk that cannot be read: the caller answers 503, or refuses to start.
//
// What stays on disk in both cases: the session secret, the activity log (appended, a line at a
// time), uploaded photos and videos (media.js), the integrations and the Coach's files.
// scripts/store-migrate.mjs copies the documents from one home to the other.
import fs from 'node:fs';
import path from 'node:path';
import { Worker, MessageChannel, receiveMessageOnPort } from 'node:worker_threads';
import { atomicWrite } from './durable.js';

const gone = name => Object.assign(new Error(`ENOENT: no such document, '${name}'`), { code: 'ENOENT' });

/** The documents as files, exactly as before. */
export function fileStore() {
  return {
    kind: 'files',
    read: file => fs.readFileSync(file, 'utf8'),
    write: (file, text, mode) => atomicWrite(file, text, mode),
    stat: file => { const s = fs.statSync(file); return { mtimeMs: s.mtimeMs, size: s.size }; },
    unlink: file => fs.unlinkSync(file),
    list: dir => { try { return fs.readdirSync(dir); } catch { return []; } },
    close() {},
  };
}

/**
 * The documents in Postgres. `dataDir` is what a document's name is taken relative to, so
 * DATA_DIR/state-u1.json is the row `state-u1.json`.
 */
export function pgStore({ url, dataDir, timeoutMs = Math.max(1000, +(process.env.STORE_TIMEOUT_MS || 15000) || 15000) }) {
  const flag = new Int32Array(new SharedArrayBuffer(4));
  const { port1, port2 } = new MessageChannel();
  const worker = new Worker(new URL('./store-pg-worker.js', import.meta.url), { workerData: { url, port: port2, flag }, transferList: [port2] });
  worker.unref(); port1.unref();
  let dead = null;
  worker.on('error', e => { dead = e; });
  let seq = 0;
  function call(op, name, text) {
    if (dead) throw Object.assign(new Error('document store: ' + dead.message), { code: 'ESTORE' });
    const id = ++seq;
    Atomics.store(flag, 0, 0);
    port1.postMessage({ id, op, name, text });
    const end = Date.now() + timeoutMs;
    for (;;) {
      let m;
      while ((m = receiveMessageOnPort(port1))) {
        const r = m.message;
        if (r.id !== id) continue;          // the late answer to a call that timed out
        if (r.error) throw r.error.code === 'ENOENT' ? gone(name) : Object.assign(new Error('document store: ' + r.error.message), { code: r.error.code || 'ESTORE' });
        return r.value;
      }
      const left = end - Date.now();
      if (left <= 0) throw Object.assign(new Error(`document store: no answer to ${op} ${name || ''} in ${timeoutMs} ms`), { code: 'ESTORE' });
      // Sleeps until the worker says an answer is there (it sets the flag after posting it), then
      // looks again: an answer posted before this line leaves the flag set and the wait returns
      // at once.
      Atomics.wait(flag, 0, 0, left);
      Atomics.store(flag, 0, 0);
    }
  }
  const nameOf = file => path.relative(dataDir, file).split(path.sep).join('/');
  call('init');
  return {
    kind: 'postgres',
    read: file => call('read', nameOf(file)),
    write: (file, text) => { call('write', nameOf(file), String(text)); },
    stat: file => call('stat', nameOf(file)),
    unlink: file => { call('unlink', nameOf(file)); },
    list: () => call('list'),
    close() { try { call('close'); } catch { /* going away anyway */ } worker.terminate(); },
  };
}

/** The store the environment asks for. */
export function createStore({ dataDir, env = process.env } = {}) {
  const url = (env.DATABASE_URL || '').trim();
  return url ? pgStore({ url, dataDir }) : fileStore();
}
