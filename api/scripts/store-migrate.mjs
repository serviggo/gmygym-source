#!/usr/bin/env node
// Copies the API's documents between their two homes (store.js): the files under DATA_DIR and
// the Postgres database DATABASE_URL names.
//
//   node scripts/store-migrate.mjs to-db      files → database   (before the first start with DATABASE_URL)
//   node scripts/store-migrate.mjs to-files   database → files   (going back, or a backup you can read)
//   node scripts/store-migrate.mjs check      says what is where, changes nothing
//
// Run it with the API stopped, with the same DATA_DIR and DATABASE_URL the API gets. Nothing is
// deleted on either side: the files stay after to-db, the rows after to-files. A document that is
// already at the destination is overwritten only with --force; without it the run stops before
// writing anything, so a database that is in use is never replaced by older files by accident.
// The session secret, the activity log, uploads, the integrations and the Coach's files are not
// documents: they stay under DATA_DIR in both cases.
import fs from 'node:fs';
import path from 'node:path';
import { fileStore, pgStore } from '../store.js';

const DOC = /^(db\.json|gyms\.json|vapid\.json|state-[a-zA-Z0-9_-]+\.json|watch-[a-zA-Z0-9_-]+\.json)$/;
const [mode, ...flags] = process.argv.slice(2);
const force = flags.includes('--force');
const dataDir = path.resolve(process.env.DATA_DIR || './data');
const url = (process.env.DATABASE_URL || '').trim();
if (!['to-db', 'to-files', 'check'].includes(mode)) { console.error('usage: store-migrate.mjs to-db | to-files | check [--force]'); process.exit(2); }
if (!url) { console.error('DATABASE_URL is not set'); process.exit(2); }

const files = fileStore(), db = pgStore({ url, dataDir });
const onDisk = files.list(dataDir).filter(n => DOC.test(n));
const inDb = db.list().filter(n => DOC.test(n));
const at = n => path.join(dataDir, n);
let code = 0;
try {
  if (mode === 'check') {
    console.log(`files (${dataDir}): ${onDisk.length} documents`);
    console.log(`database: ${inDb.length} documents`);
    for (const n of new Set([...onDisk, ...inDb])) {
      const a = onDisk.includes(n) ? files.read(at(n)) : null, b = inDb.includes(n) ? db.read(at(n)) : null;
      console.log(`  ${n}: ${a === null ? 'database only' : b === null ? 'files only' : a === b ? 'same in both' : 'DIFFERENT'}`);
    }
  } else {
    const [from, to, names, there] = mode === 'to-db' ? [files, db, onDisk, inDb] : [db, files, inDb, onDisk];
    const clash = names.filter(n => there.includes(n) && from.read(at(n)) !== to.read(at(n)));
    if (clash.length && !force) {
      console.error(`${clash.length} documents are already at the destination and differ:\n  ${clash.join('\n  ')}\nNothing was written. Run again with --force to replace them.`);
      code = 1;
    } else {
      fs.mkdirSync(dataDir, { recursive: true });
      for (const n of names) {
        const text = from.read(at(n));
        JSON.parse(text);                       // a document that cannot be read is not carried over as if it could
        to.write(at(n), text, 0o600);
        if (to.read(at(n)) !== text) throw new Error(`${n} did not read back as written`);
      }
      console.log(`${names.length} documents copied ${mode === 'to-db' ? 'into the database' : 'into ' + dataDir}, each read back and compared.`);
    }
  }
} catch (e) { console.error(e.message); code = 1; }
db.close();
process.exit(code);
