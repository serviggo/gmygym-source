#!/usr/bin/env node
// Switches the AI Coach on for an HTTPS provider and files its API key, from the command line:
// what the admin dashboard's Coach card does, for a server being set up without a browser.
//
//   COACH_KEY=sk-… node scripts/coach-connect.mjs openai [model]
//
// The key is read from the environment (never an argument, which a process list shows), encrypted
// with the instance's secret and written to DATA_DIR/coach.json like any key the card files.
// Run it with the API's DATA_DIR and restart the API afterwards: it reads the file at start.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import * as cfg from '../coach/config.js';

// A data folder the API has never started on has no secret yet: made here the way server.js makes it.
const dataDir = process.env.DATA_DIR || '/data';
const secretFile = path.join(dataDir, 'secret');
if (!fs.existsSync(secretFile)) { fs.mkdirSync(dataDir, { recursive: true }); fs.writeFileSync(secretFile, crypto.randomBytes(32).toString('hex'), { mode: 0o600 }); }

const [provider = 'openai', model = ''] = process.argv.slice(2);
const token = (process.env.COACH_KEY || '').trim();
const meta = cfg.PROVIDERS[provider];
if (!meta || !meta.apiKeyEnv) { console.error(`"${provider}" is not a provider that takes an API key`); process.exit(2); }
if (!token) { console.error('COACH_KEY is not set'); process.exit(2); }
cfg.saveAuth(provider, { type: 'apikey', account: '', data: cfg.encrypt({ token }), connectedAt: new Date().toISOString() });
if (model) cfg.saveModel(provider, model);
cfg.save({ enabled: true, provider });
console.log(`Coach: ${meta.label} connected and switched on${model ? ', model ' + model : ''}. Restart the API.`);
