#!/usr/bin/env node
// Runs llm_author.mjs over pending exercises of the generator's manifest, a few at a time, until
// the API account's balance is used up (or --limit exercises were tried).
//
//   node scripts/afitapp/llm_batch.mjs --tag deepseek_batch [--tier 1] [--parallel 4] [--limit 200]
//        [--min-balance 0.25] [--max-steps 80]
//
// Results land in <generator>/out/<tag>/: one <name>.json per exercise, its renders, a log, and
// results.jsonl with one line per exercise. Nothing is written to animations/ or the manifest:
// what passes review is promoted separately. An exercise that already has a result line is skipped,
// so the batch can be restarted.
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { spawn } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const HERE = path.dirname(fileURLToPath(import.meta.url))
const APP = path.resolve(HERE, '..', '..')
const GEN = path.resolve(process.env.ANIM_GENERATOR || path.join(APP, '..', '3dAnimationGenerator'))
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d }
const TAG = arg('tag', 'deepseek_batch'), TIER = +arg('tier', 1), PARALLEL = +arg('parallel', 4), LIMIT = +arg('limit', 1e9)
const MIN_BALANCE = +arg('min-balance', 0.25), MAX_STEPS = arg('max-steps', '80')
const BASE = (process.env.LLM_BASE_URL || 'https://api.deepseek.com').replace(/\/+$/, '')
const keyFile = process.env.LLM_KEY_FILE || path.join(os.homedir(), '.config', 'afitapp', 'deepseek.key')
const KEY = process.env.LLM_API_KEY || fs.readFileSync(keyFile, 'utf8').trim()

const OUT = path.join(GEN, 'out', TAG)
fs.mkdirSync(OUT, { recursive: true })
const RESULTS = path.join(OUT, 'results.jsonl')
const done = new Set(fs.existsSync(RESULTS) ? fs.readFileSync(RESULTS, 'utf8').split('\n').filter(Boolean).map(l => JSON.parse(l).id) : [])
const say = s => console.log(`${new Date().toISOString().slice(11, 19)} ${s}`)

const manifest = JSON.parse(fs.readFileSync(path.join(GEN, 'catalogue', 'manifest.json'), 'utf8'))
const slug = s => s.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 48)
const queue = manifest.exercises
  .filter(e => e.tier === TIER && e.status === 'pending' && !done.has(e.id))
  .slice(0, LIMIT)
  .map(e => ({ id: e.id, name: `${slug(e.name)}_${e.id}`, title: `${e.name} (equipment: ${e.equipment}; body part: ${e.bodyPart}; target: ${e.target})` }))

async function balance() {
  try {
    const r = await fetch(BASE + '/user/balance', { headers: { Authorization: 'Bearer ' + KEY }, signal: AbortSignal.timeout(20000) })
    const j = await r.json()
    return +((j.balance_infos || []).find(b => b.currency === 'USD') || j.balance_infos?.[0] || {}).total_balance
  } catch { return NaN }   // a failed lookup must not stop or extend the batch by itself
}

let stop = false, started = 0, finished = 0
const startBalance = await balance()
say(`${queue.length} tier ${TIER} exercises queued, ${PARALLEL} at a time, balance $${startBalance}`)

function runOne(job) {
  return new Promise(resolve => {
    const t0 = Date.now()
    const child = spawn('node', [path.join(HERE, 'llm_author.mjs'), '--id', job.id, '--name', job.name, '--title', job.title, '--tag', TAG, '--max-steps', MAX_STEPS], { cwd: APP, stdio: ['ignore', 'pipe', 'pipe'] })
    let out = '', err = ''
    child.stdout.on('data', d => { out += d }); child.stderr.on('data', d => { err = (err + d).slice(-2000) })
    child.on('close', code => {
      let summary = null
      try { summary = JSON.parse(out.split('\n')[0]) } catch { /* the run died before its summary line */ }
      const row = { id: job.id, name: job.name, title: job.title, minutes: +((Date.now() - t0) / 60000).toFixed(1), exit: code, ...(summary || { error: err.split('\n').filter(Boolean).pop() || 'no output' }) }
      fs.appendFileSync(RESULTS, JSON.stringify(row) + '\n')
      // Out of money (or a rejected key) ends the batch: every later exercise would fail the same way.
      if (!summary && /API (401|402)/.test(err)) stop = true
      resolve(row)
    })
  })
}

async function worker() {
  while (!stop && queue.length) {
    const b = await balance()
    if (b < MIN_BALANCE) { stop = true; say(`balance $${b} is under $${MIN_BALANCE}: no more exercises are started`); break }
    const job = queue.shift(); started++
    const row = await runOne(job); finished++
    say(`[${finished}] ${row.name}: ${row.error ? 'FAILED ' + row.error.slice(0, 80) : `finished=${row.finished} rounds=${row.check_rounds}`} in ${row.minutes} min, balance $${await balance()}`)
  }
}
await Promise.all(Array.from({ length: PARALLEL }, worker))
say(`batch over: ${finished} exercises tried, balance $${await balance()} (started at $${startBalance})`)
