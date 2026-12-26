// The Postgres side of store.js: runs in a worker thread, answers one call at a time and wakes
// the thread that is waiting for it. One connection, opened on the first call and again after it
// drops, so a database restart costs the calls made while it is down and nothing after.
import { workerData } from 'node:worker_threads';
import pg from 'pg';

const { url, port, flag } = workerData;
let client = null;

async function connect() {
  if (client) return client;
  const c = new pg.Client({ connectionString: url, connectionTimeoutMillis: 8000, statement_timeout: 12000, application_name: 'afitapp-api' });
  c.on('error', () => { if (client === c) client = null; });
  await c.connect();
  client = c;
  return c;
}
const missing = () => Object.assign(new Error('no such document'), { code: 'ENOENT' });

const ops = {
  async init(c) {
    await c.query(`create table if not exists docs (
      name text primary key,
      body text not null,
      size integer not null,
      updated_at timestamptz not null default clock_timestamp()
    )`);
  },
  async read(c, { name }) {
    const r = await c.query('select body from docs where name = $1', [name]);
    if (!r.rowCount) throw missing();
    return r.rows[0].body;
  },
  async write(c, { name, text }) {
    await c.query(`insert into docs (name, body, size, updated_at) values ($1, $2, $3, clock_timestamp())
      on conflict (name) do update set body = excluded.body, size = excluded.size, updated_at = clock_timestamp()`, [name, text, Buffer.byteLength(text)]);
  },
  async stat(c, { name }) {
    const r = await c.query('select size, extract(epoch from updated_at) * 1000 as ms from docs where name = $1', [name]);
    if (!r.rowCount) throw missing();
    return { size: r.rows[0].size, mtimeMs: Number(r.rows[0].ms) };
  },
  async unlink(c, { name }) {
    const r = await c.query('delete from docs where name = $1', [name]);
    if (!r.rowCount) throw missing();
  },
  async list(c) { return (await c.query('select name from docs order by name')).rows.map(r => r.name); },
  async close() { const c = client; client = null; if (c) await c.end(); },
};

port.on('message', async m => {
  let out;
  try {
    const c = m.op === 'close' ? null : await connect();
    out = { id: m.id, value: await ops[m.op](c, m) };
  } catch (e) {
    // A dropped connection is not this document's fault: the next call opens a new one.
    if (e && e.code !== 'ENOENT') { const c = client; client = null; if (c) c.end().catch(() => {}); }
    out = { id: m.id, error: { message: String(e?.message || e), code: e?.code === 'ENOENT' ? 'ENOENT' : 'ESTORE' } };
  }
  port.postMessage(out);
  Atomics.store(flag, 0, 1);
  Atomics.notify(flag, 0);
});
