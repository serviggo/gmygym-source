// Making tables at start. The coach agent, billing and support each make theirs when the server
// starts, at the same moment and partly the same ones (billing makes the agent's usage table
// too). Two "create ... if not exists" of one table or index racing each other can deadlock or
// collide in the catalogue, and the loser started with that part switched off ("agent: off,
// deadlock detected", 2026-11-13). So every schema is made under one advisory lock, one at a time.
const LOCK = 0x61666974; // 'afit'

/** Runs `sql` (statements separated by ;) in one transaction holding the schema lock. */
export async function makeSchema(pool, sql) {
  const c = await pool.connect();
  try {
    await c.query('begin');
    await c.query('select pg_advisory_xact_lock($1)', [LOCK]);
    await c.query(sql);
    await c.query('commit');
  } catch (e) {
    await c.query('rollback').catch(() => {});
    throw e;
  } finally {
    c.release();
  }
}
