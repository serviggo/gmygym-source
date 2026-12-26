#!/usr/bin/env node
// Animation studio: the place where exercise animations are made and corrected.
//   - every animation as a GPU-rendered clip, from any camera angle, on either figure, clothed, as
//     bare skin or as the muscle figure with the working muscles lit
//   - a job queue for the model (author a catalogue exercise, regenerate one from scratch, apply a
//     reviewer's correction) that can be paused, resumed, stopped and emptied
//   - drafts beside the original, accepted into the library or discarded
//   - every generation of an exercise kept as a version: make any one the primary, remove the rest;
//     openGym's reference is always listed beside them and cannot be removed
//   - a record per exercise (what was asked, what the model answered, reviews, hand edits) that the
//     model is given when it improves an animation, and the animation's source, editable by hand
//   - model providers (any OpenAI-compatible API) with their own keys
//   - a live 3D view of any animation (the generator's viewer, drawn on the visitor's device): turn
//     the camera freely, switch figure, body, outfit and muscle view while it plays
//   - the pool: every exercise of the catalogue with openGym's reference clip beside ours, so the
//     whole picture is visible (how many are animated, which are not, what each should look like)
// Runs next to the generator, on the machine with the GPU, and listens on the tailnet only: it
// binds to this machine's Tailscale address (127.0.0.1 without one), never to a public one, and
// has no login of its own.
//
//   node studio_server.mjs
//
// ANIM_GENERATOR   the generator checkout (default ../../../3dAnimationGenerator)
// STUDIO_HOST / STUDIO_PORT (default 8792)      RENDER_URL  the GPU render endpoint
// Providers and their keys live in ~/.config/afitapp/providers.json (readable by this user only).
// STUDIO_REFERENCE  openGym's 180 px reference media (default ~/projects/afitapp-reference-media).
//   Those pictures are licensed from Gym visual for openGym. They are shown to the person at the
//   screen and to nobody else: they sit outside the generator, the model's tools cannot read them,
//   and nothing here ever puts one in a prompt.
import http from 'node:http'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import crypto from 'node:crypto'
import { execFile, execFileSync, spawn } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const HERE = path.dirname(fileURLToPath(import.meta.url))
const GEN = path.resolve(process.env.ANIM_GENERATOR || path.join(HERE, '..', '..', '..', '3dAnimationGenerator'))
const PORT = +(process.env.STUDIO_PORT || 8792)
function tailscaleIp() { try { return execFileSync('tailscale', ['ip', '-4'], { encoding: 'utf8', timeout: 5000 }).trim().split('\n')[0] } catch { return '' } }
const HOST = process.env.STUDIO_HOST || tailscaleIp() || '127.0.0.1'
const RENDER = (process.env.RENDER_URL || `http://${HOST}:8791`).replace(/\/+$/, '')
const CONF = path.join(os.homedir(), '.config', 'afitapp')
const RENDER_TOKEN = fs.readFileSync(process.env.RENDER_TOKEN_FILE || path.join(CONF, 'render.token'), 'utf8').trim()
const ANIMS = path.join(GEN, 'animations'), MANIFEST = path.join(GEN, 'catalogue', 'manifest.json')
const REF = path.resolve(process.env.STUDIO_REFERENCE || path.join(os.homedir(), 'projects', 'afitapp-reference-media'))
const NEW_TAG = 'candidates'                                     // where newly authored exercises land
const CAND_TAGS = [NEW_TAG, ...(process.env.STUDIO_CANDIDATES || 'deepseek_batch').split(',')]
const STUDIO = path.join(GEN, 'out', 'studio'); fs.mkdirSync(path.join(STUDIO, 'backup'), { recursive: true })
fs.mkdirSync(path.join(GEN, 'out', NEW_TAG), { recursive: true })
const readJson = (f, d) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')) } catch { return d } }
const writeJson = (f, o, mode) => { const t = f + '.tmp'; fs.writeFileSync(t, JSON.stringify(o, null, 1) + '\n', mode ? { mode } : undefined); fs.renameSync(t, f) }
const slug = s => s.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 48)
const fail = (status, message) => Object.assign(new Error(message), { status })
const manifest = () => readJson(MANIFEST, { exercises: [] })

// ---------------------------------------------------------------- providers
const PROVIDERS = path.join(CONF, 'providers.json')
// US dollars per million tokens: input the provider had not seen before, input it had cached, and
// output. DeepSeek Flash's list prices outside peak hours; they are editable under Settings, and a
// cost shown in the studio is tokens times these, an estimate, not the provider's invoice.
const DEEPSEEK_FLASH_PRICES = { input: 0.15, cached: 0.003, output: 0.6 }
const cleanPrices = v => ({ input: Math.max(0, +v?.input || 0), cached: Math.max(0, +v?.cached || 0), output: Math.max(0, +v?.output || 0) })
const costOf = (prices, u) => (prices && u ? +(((Math.max(0, u.prompt - u.cached) * prices.input) + (u.cached * prices.cached) + (u.output * prices.output)) / 1e6).toFixed(5) : null)
function loadProviders() {
  let p = readJson(PROVIDERS, null)
  if (p && Object.values(p.providers).some(v => !v.prices)) {      // from before prices were kept
    for (const [id, v] of Object.entries(p.providers)) if (!v.prices) v.prices = /deepseek/i.test(v.baseUrl) && /flash/i.test(v.model) ? { ...DEEPSEEK_FLASH_PRICES } : { input: 0, cached: 0, output: 0 }
    if (p.providers.deepseek?.label === 'DeepSeek Flash') p.providers.deepseek.label = 'DeepSeek Flash (lite)'
    writeJson(PROVIDERS, p, 0o600)
  }
  if (!p) {                 // first start: the DeepSeek key that is already on this machine
    const keyFile = path.join(CONF, 'deepseek.key')
    p = { active: 'deepseek', providers: { deepseek: { label: 'DeepSeek Flash (lite)', baseUrl: 'https://api.deepseek.com', model: 'deepseek-flash', vision: true, prices: { ...DEEPSEEK_FLASH_PRICES }, key: fs.existsSync(keyFile) ? fs.readFileSync(keyFile, 'utf8').trim() : '' } } }
    fs.mkdirSync(CONF, { recursive: true, mode: 0o700 }); writeJson(PROVIDERS, p, 0o600)
  }
  return p
}
const saveProviders = p => { writeJson(PROVIDERS, p, 0o600); fs.chmodSync(PROVIDERS, 0o600) }
// What the page may see of a provider: never the key itself, only whether there is one and its tail.
// kind 'claude-code': Claude Code run headless on this machine's Claude subscription (claude_author.mjs). It needs no key and no
// prices: it draws on the subscription's usage limits, and reports what the same tokens would cost at API rates.
const usable = v => !!v && (v.kind === 'claude-code' || !!v.key)
const publicProvider = (id, v, active) => ({ id, kind: v.kind || 'api', label: v.label, baseUrl: v.baseUrl || '', model: v.model, vision: !!v.vision, prices: cleanPrices(v.prices), hasKey: usable(v), keyHint: v.key ? '…' + v.key.slice(-4) : '', active: id === active })
const balanceCache = new Map()
async function balanceOf(id) {            // only DeepSeek tells an API key its balance
  const v = loadProviders().providers[id]
  if (!v || !v.key || !/deepseek/i.test(v.baseUrl)) return null
  const c = balanceCache.get(id); if (c && Date.now() - c.at < 30000) return c.value
  let value = null
  try {
    const j = await (await fetch(v.baseUrl.replace(/\/+$/, '') + '/user/balance', { headers: { Authorization: 'Bearer ' + v.key }, signal: AbortSignal.timeout(15000) })).json()
    const b = (j.balance_infos || []).find(x => x.currency === 'USD') || (j.balance_infos || [])[0]
    value = b ? { amount: +b.total_balance, currency: b.currency } : null
  } catch { /* unknown is not zero */ }
  balanceCache.set(id, { at: Date.now(), value }); return value
}

// ---------------------------------------------------------------- what there is
const KEY = /^(lib|cand):[a-z0-9_]+$/
function sourceOf(key) {
  if (!KEY.test(key)) return null
  const [kind, name] = key.split(':')
  if (kind === 'lib') { const f = path.join(ANIMS, name + '.json'); return fs.existsSync(f) ? f : null }
  for (const tag of CAND_TAGS) { const f = path.join(GEN, 'out', tag, name + '.json'); if (fs.existsSync(f)) return f }
  return null
}
const draftName = key => key.replace(':', '__')
const draftOf = key => path.join(STUDIO, draftName(key) + '.json')
const historyOf = key => path.join(STUDIO, draftName(key) + '.history.jsonl')
const history = key => fs.existsSync(historyOf(key)) ? fs.readFileSync(historyOf(key), 'utf8').split('\n').filter(Boolean).map(l => JSON.parse(l)) : []
// The record of an exercise: everything that was asked of the model about it and what it answered,
// every review and every hand edit, kept by catalogue id beside the generator's own files. It
// follows the exercise from candidate to library, and it is what the model is handed when it is
// asked to improve the animation, so it fixes what exists instead of starting blind.
const RECORDS = path.join(GEN, 'exercise_records'); fs.mkdirSync(RECORDS, { recursive: true })
const isId = id => /^\d{4,5}$/.test(id || '')
const recordFile = id => path.join(RECORDS, `${id}.jsonl`)
const record = id => isId(id) && fs.existsSync(recordFile(id)) ? fs.readFileSync(recordFile(id), 'utf8').split('\n').filter(Boolean).map(l => JSON.parse(l)) : []
const addRecord = (id, entry) => { if (isId(id)) fs.appendFileSync(recordFile(id), JSON.stringify({ at: new Date().toISOString(), ...entry }) + '\n') }
// What an exercise has cost so far: its authoring run(s) and every correction, from its record.
// A run that was stopped or died before it reported has no figure and is counted as unknown.
function costSummary(rec) {
  const runs = rec.filter(r => ['generate', 'regenerate', 'revise', 'improve', 'meta'].includes(r.type))
  const sum = list => +list.reduce((a, r) => a + (r.cost || 0), 0).toFixed(4)
  const authoring = runs.filter(r => r.type === 'generate' || r.type === 'regenerate'), corrections = runs.filter(r => r.type === 'revise' || r.type === 'improve')
  return { total: sum(runs), details: sum(runs.filter(r => r.type === 'meta')), authoring: sum(authoring), corrections: sum(corrections), authoringRuns: authoring.length, correctionRuns: corrections.length, unknown: runs.filter(r => r.cost == null).length,
    tokens: runs.reduce((a, r) => a + (r.tokens || 0), 0) }
}
// Every generation of an exercise is kept: each finished authoring, regeneration and correction,
// and each animation that was primary before another replaced it. One of them is the primary (the
// file the library or the candidate list holds); the others stay until a person removes them.
const VERSIONS = path.join(GEN, 'exercise_versions'); fs.mkdirSync(VERSIONS, { recursive: true })
const VER = /^\d{13}_[a-z]+\.json$/
const versionsDir = id => path.join(VERSIONS, id)
const versionIndex = id => readJson(path.join(versionsDir(id), 'index.json'), [])
function saveVersion(id, file, meta) {
  if (!isId(id) || !fs.existsSync(file)) return null
  const text = fs.readFileSync(file, 'utf8'), dir = versionsDir(id); fs.mkdirSync(dir, { recursive: true })
  const idx = versionIndex(id).filter(v => fs.existsSync(path.join(dir, v.file)))
  const same = idx.find(v => fs.readFileSync(path.join(dir, v.file), 'utf8') === text); if (same) return same.file
  const name = `${Date.now()}_${String(meta.type || 'version').replace(/[^a-z]/g, '') || 'version'}.json`
  fs.writeFileSync(path.join(dir, name), text); idx.push({ file: name, at: new Date().toISOString(), ...meta }); writeJson(path.join(dir, 'index.json'), idx)
  return name
}
function versionsOf(key) {
  const id = exIdOf(key), src = sourceOf(key), dir = versionsDir(id), primary = src ? fs.readFileSync(src, 'utf8') : null
  if (src) saveVersion(id, src, { type: 'primary' })           // the primary is always in the list
  if (fs.existsSync(draftOf(key)) && !activeJob(key)) saveVersion(id, draftOf(key), { type: 'draft' })      // and so is a draft from before versions were kept
  return versionIndex(id).filter(v => fs.existsSync(path.join(dir, v.file))).map(v => {
    const f = path.join(dir, v.file)
    return { ...v, primary: fs.readFileSync(f, 'utf8') === primary, valid: validation(f), v: Math.round(fs.statSync(f).mtimeMs) }
  }).sort((a, b) => (a.at < b.at ? 1 : -1))
}
const versionFile = (key, name) => { if (!VER.test(name || '')) return null; const f = path.join(versionsDir(exIdOf(key)), name); return fs.existsSync(f) ? f : null }
function makePrimary(key, name) {
  const src = sourceOf(key), f = versionFile(key, name); if (!src || !f) throw fail(404, 'no such version')
  if (activeJob(key)) throw fail(409, 'the model is still working on this one')
  saveVersion(exIdOf(key), src, { type: 'primary' })           // what is being replaced stays in the list
  fs.copyFileSync(f, src); addRecord(exIdOf(key), { type: 'primary', file: name })
}
function removeVersion(key, name) {
  const src = sourceOf(key), f = versionFile(key, name); if (!f) throw fail(404, 'no such version')
  if (src && fs.readFileSync(f, 'utf8') === fs.readFileSync(src, 'utf8')) throw fail(409, 'this is the primary: make another one primary first')
  const id = exIdOf(key); fs.rmSync(f); writeJson(path.join(versionsDir(id), 'index.json'), versionIndex(id).filter(v => v.file !== name))
}
const exIdOf = key => { const src = sourceOf(key); return (src && readJson(src, {}).meta?.opengym_id) || key.split('_').pop() }
// first start after the batch: its reports become the first entry of each exercise's record
for (const tag of CAND_TAGS) {
  const dir = path.join(GEN, 'out', tag)
  for (const f of fs.existsSync(dir) ? fs.readdirSync(dir).filter(f => /_\d{4,5}\.log\.jsonl$/.test(f)) : []) {
    const id = f.replace('.log.jsonl', '').split('_').pop()
    if (fs.existsSync(recordFile(id))) continue
    try { const last = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8').trim().split('\n').pop()); if (last.final) fs.writeFileSync(recordFile(id), JSON.stringify({ at: last.t, type: 'generate', state: 'done', model: last.summary?.model, report: String(last.final).slice(0, 6000) }) + '\n') } catch { /* a log that was cut off */ }
  }
}
{
  const flash = DEEPSEEK_FLASH_PRICES
  for (const tag of CAND_TAGS) {
    const f = path.join(GEN, 'out', tag, 'results.jsonl')
    for (const line of fs.existsSync(f) ? fs.readFileSync(f, 'utf8').split('\n').filter(Boolean) : []) {
      let r; try { r = JSON.parse(line) } catch { continue }
      if (!isId(r.id) || !r.prompt_tokens) continue
      const rec = record(r.id), usage = { prompt: r.prompt_tokens, cached: r.cache_hit || 0, output: r.completion_tokens || 0 }
      if (rec.some(e => e.cost != null && e.type === 'generate')) continue
      const first = rec.find(e => e.type === 'generate' && e.cost == null)
      const fill = { usage, tokens: usage.prompt + usage.output, cost: costOf(flash, usage), rounds: r.check_rounds ?? null }
      if (first) { Object.assign(first, fill); fs.writeFileSync(recordFile(r.id), rec.map(e => JSON.stringify(e)).join('\n') + '\n') }
      else fs.writeFileSync(recordFile(r.id), [{ at: new Date(0).toISOString(), type: 'generate', state: 'done', model: r.model || 'deepseek-flash', report: '', ...fill }, ...rec].map(e => JSON.stringify(e)).join('\n') + '\n')
    }
  }
}
const activeJob = key => Q.jobs.find(j => j.key === key && (j.state === 'running' || j.state === 'queued'))

function items() {
  const m = manifest()
  const byFile = new Map(m.exercises.filter(e => e.file).map(e => [e.file, e])), byId = new Map(m.exercises.map(e => [e.id, e]))
  const out = []
  for (const f of fs.readdirSync(ANIMS).filter(f => f.endsWith('.json')).sort()) {
    const name = f.slice(0, -5), e = byFile.get(f), doc = readJson(path.join(ANIMS, f), {})
    out.push({ key: 'lib:' + name, kind: 'library', name, id: e?.id || doc.meta?.opengym_id || '', title: e?.name || doc.name || name.replace(/_/g, ' '), equipment: e?.equipment || '', target: e?.target || '' })
  }
  const inLibrary = new Set(out.map(i => i.id).filter(Boolean)), seen = new Set()
  for (const tag of CAND_TAGS) {
    const dir = path.join(GEN, 'out', tag)
    for (const f of fs.existsSync(dir) ? fs.readdirSync(dir).filter(f => f.endsWith('.json')).sort() : []) {
      const name = f.slice(0, -5), id = name.split('_').pop(), e = byId.get(id)
      // the models leave scratch files beside their results; a real one is named <exercise>_<id>
      if (!/_\d{4,5}$/.test(name) || inLibrary.has(id) || seen.has(name)) continue
      seen.add(name)
      out.push({ key: 'cand:' + name, kind: 'candidate', name, id, title: e?.name || name.replace(/_\d+$/, '').replace(/_/g, ' '), equipment: e?.equipment || '', target: e?.target || '' })
    }
  }
  for (const i of out) {
    const src = sourceOf(i.key), d = draftOf(i.key), j = activeJob(i.key)
    i.valid = validation(src); i.draft = fs.existsSync(d) && !(j && j.state === 'running') ? { valid: validation(d), v: Math.round(fs.statSync(d).mtimeMs) } : null
    i.v = src ? Math.round(fs.statSync(src).mtimeMs) : 0
    i.job = j ? { id: j.id, state: j.state, type: j.type } : null
    i.review = reviewOf(i.key, i.v)
    const rec = record(i.id); i.revisions = rec.length; i.cost = costSummary(rec).total
  }
  return out
}

// ---------------------------------------------------------------- reviews
// A person's verdict on an animation against openGym's reference: it matches, or it differs (with
// a note). A verdict belongs to one version of the file: after a change the animation is unreviewed again.
const REVIEWS_FILE = path.join(STUDIO, 'reviews.json')
const reviews = readJson(REVIEWS_FILE, {})
const reviewOf = (key, v) => (reviews[key] && reviews[key].v === v ? { verdict: reviews[key].verdict, note: reviews[key].note, at: reviews[key].at } : null)

// ---------------------------------------------------------------- validation, cached
// Validation results are kept on disk, by file and modification time: without that every restart of
// the studio re-checked every animation at once, hundreds of engine runs that swamped the machine.
const VALID_FILE = path.join(STUDIO, 'validation.json')
const validCache = new Map(Object.entries(readJson(VALID_FILE, {})).filter(([, v]) => v && v.state === 'done')), validQueue = []; let validRunning = 0
let validSave = null
const saveValid = () => { clearTimeout(validSave); validSave = setTimeout(() => { const keep = {}; for (const [k, v] of validCache) if (v.state === 'done' && fs.existsSync(k.slice(0, k.lastIndexOf(':')))) keep[k] = v; writeJson(VALID_FILE, keep) }, 3000) }
const VALID_AT_ONCE = +(process.env.STUDIO_VALIDATIONS || 3)       // each is two engine runs; kept low so checking never competes with the jobs
function validation(file) {
  if (!file || !fs.existsSync(file)) return null
  const k = file + ':' + fs.statSync(file).mtimeMs
  if (validCache.has(k)) return validCache.get(k)
  validCache.set(k, { state: 'checking' }); validQueue.push([k, file]); pumpValid()
  return validCache.get(k)
}
function runValidate(file, body) {
  return new Promise(resolve => execFile('node', ['bin/anim.js', 'validate', path.relative(GEN, file), '--body', JSON.stringify(body), '--view', 'clothed'], { cwd: GEN, timeout: 120000, maxBuffer: 8 << 20 }, (e, so, se) => {
    const lines = ((so || '') + (se || '')).split('\n').filter(l => /^(WARNING|ERROR)/.test(l) || /valid/.test(l))
    if (lines.some(l => /valid, no warnings/.test(l))) return resolve({ ok: true, text: 'valid' })
    const errors = lines.filter(l => l.startsWith('ERROR')).length, warnings = lines.filter(l => l.startsWith('WARNING')).length
    resolve({ ok: false, text: errors ? `${errors} errors` : `${warnings} warnings`, first: (lines.find(l => /^(ERROR|WARNING)/.test(l)) || lines[0] || 'no output').slice(0, 240) })
  }))
}
// The same check, awaited: a job that hands the validator's findings to the model must have them.
async function ensureValid(file) {
  const k = file + ':' + fs.statSync(file).mtimeMs
  if (validCache.get(k)?.state === 'done') return
  const [male, female] = await Promise.all([runValidate(file, {}), runValidate(file, { sex: 'female' })])
  validCache.set(k, { state: 'done', male, female, ok: male.ok && female.ok }); saveValid()
}
function pumpValid() {
  while (validRunning < VALID_AT_ONCE && validQueue.length) {
    const [k, file] = validQueue.shift(); validRunning++
    Promise.all([runValidate(file, {}), runValidate(file, { sex: 'female' })]).then(([male, female]) => { validCache.set(k, { state: 'done', male, female, ok: male.ok && female.ok }); saveValid() })
      .finally(() => { validRunning--; pumpValid() })
  }
}

// ---------------------------------------------------------------- the queue
// One list, kept on disk so a restart loses nothing that was waiting. A job that was running when
// the studio stopped is marked as interrupted: its model process died with it.
const QUEUE_FILE = path.join(STUDIO, 'queue.json')
const Q = readJson(QUEUE_FILE, { paused: false, reason: '', concurrency: 4, minBalance: 0.15, jobs: [] })
// A job's model process is started on its own, writing to files, so it outlives this server: after a
// restart the studio picks up the jobs that are still running and collects the ones that finished.
const JOBS_DIR = path.join(STUDIO, 'jobs'); fs.mkdirSync(JOBS_DIR, { recursive: true })
const jobOut = j => path.join(JOBS_DIR, j.id + '.out'), jobErr = j => path.join(JOBS_DIR, j.id + '.err')
const alive = pid => { if (!pid) return false; try { process.kill(pid, 0); return /llm_(author|meta)|claude_author/.test(fs.readFileSync(`/proc/${pid}/cmdline`, 'utf8')) } catch { return false } }
let saveTimer = null
const saveQueue = () => { clearTimeout(saveTimer); saveTimer = setTimeout(() => { const done = Q.jobs.filter(j => !['queued', 'running'].includes(j.state)); if (done.length > 400) Q.jobs = Q.jobs.filter(j => !done.slice(0, done.length - 400).includes(j)); writeJson(QUEUE_FILE, Q) }, 300) }
const running = () => Q.jobs.filter(j => j.state === 'running').length
const LOAD_LIMIT = +(process.env.STUDIO_LOAD_LIMIT || Math.round(os.cpus().length * 0.55))      // other work lives on this machine too

function enqueue({ type, key, exId, prompt = '', provider }) {
  const p = loadProviders(); provider = provider && p.providers[provider] ? provider : p.active
  // details extraction talks to an API directly, so it goes to a provider that has one
  if (type === 'meta' && p.providers[provider]?.kind === 'claude-code') provider = Object.keys(p.providers).find(k => p.providers[k].kind !== 'claude-code' && p.providers[k].key) || provider
  if (!usable(p.providers[provider]) || (type === 'meta' && p.providers[provider].kind === 'claude-code')) throw fail(409, 'the provider has no API key yet: add one under Settings')
  const m = manifest()
  let title, name
  if (type === 'meta') {                 // the facts an app filters on: tools, position, muscles, energy (llm_meta.mjs)
    const e = m.exercises.find(x => x.id === exId); if (!e) throw fail(404, 'no such exercise')
    key = 'meta:' + exId; title = e.name
  } else if (type === 'generate') {
    const e = m.exercises.find(x => x.id === exId); if (!e) throw fail(404, 'no such exercise')
    if (e.status === 'done') throw fail(409, 'this exercise is in the library: open it and regenerate it there')
    name = `${slug(e.name)}_${e.id}`; key = 'cand:' + name; title = e.name
  } else {
    const src = sourceOf(key); if (!src) throw fail(404, 'no such animation')
    const doc = readJson(src, {}); exId = doc.meta?.opengym_id || key.split('_').pop()
    title = m.exercises.find(x => x.id === exId)?.name || doc.name || key.split(':')[1].replace(/_/g, ' ')
    if (type === 'revise' && prompt.trim().length < 4) throw fail(400, 'say what should change')
  }
  if (activeJob(key)) throw fail(409, 'this one is already in the queue')
  const job = { id: crypto.randomBytes(6).toString('hex'), type, key, exId, title, prompt: prompt.trim().slice(0, 2000), provider, model: p.providers[provider].model, state: 'queued', created: new Date().toISOString(), steps: 0, report: '' }
  Q.jobs.push(job); saveQueue(); pump()
  return job
}

const META = path.join(GEN, 'exercise_meta')
const META_V = 2          // details from before tools, equipment and the extra hand were told apart are extracted again
const metaOf = id => { const m = isId(id) ? readJson(path.join(META, id + '.json'), null) : null; return m && m.v === META_V ? m : null }
function jobArgs(job) {
  if (job.type === 'meta') { const ours = items().find(i => i.id === job.exId), f = ours && sourceOf(ours.key); return ['--id', job.exId, ...(f ? ['--anim', f] : [])] }
  const e = manifest().exercises.find(x => x.id === job.exId)
  const brief = e ? `${e.name} (equipment: ${e.equipment}; body part: ${e.bodyPart}; target: ${e.target})` : job.title
  if (job.type === 'generate') return ['--id', job.exId, '--name', job.key.split(':')[1], '--title', brief, '--tag', NEW_TAG, '--max-steps', '80']
  const src = sourceOf(job.key)
  if (job.type === 'regenerate')          // a fresh take, written as a draft; the current file is kept out of sight
    return ['--id', job.exId, '--name', draftName(job.key), '--title', brief, '--tag', 'studio', '--max-steps', '80', ...(job.key.startsWith('lib:') ? ['--deny', path.basename(src)] : [])]
  const from = fs.existsSync(draftOf(job.key)) ? draftOf(job.key) : src        // a second note builds on the draft
  if (job.type === 'improve') job.feedback = improveBrief(job, from)
  const start = path.join(STUDIO, draftName(job.key) + '.start.json'); fs.copyFileSync(from, start)
  return ['--id', job.exId, '--name', draftName(job.key), '--title', job.title, '--tag', 'studio', '--revise-from', start, '--feedback', job.feedback || job.prompt, '--max-steps', '50']
}

// What the model is told when asked to improve an animation that exists: what the validator says
// about it now, what a person said when reviewing it, what earlier runs left unsolved, and
// anything the person adds. All of it is text from this project; no reference picture is involved.
function improveBrief(job, file) {
  const v = validCache.get(file + ':' + fs.statSync(file).mtimeMs), parts = []
  if (v?.state === 'done' && !v.ok) parts.push('The validator reports: ' + [v.male, v.female].filter(x => !x.ok).map(x => x.first).join(' | '))
  const rev = reviews[job.key]; if (rev?.verdict === 'differs' && rev.note) parts.push('A reviewer compared it with the reference exercise and says it differs: ' + rev.note)
  const rec = record(job.exId).filter(r => r.report), last = rec[rec.length - 1]
  if (last) parts.push(`Notes from the last run on this exercise (${last.type}${last.model ? ', ' + last.model : ''}), including what it left unsolved:\n${last.report.slice(0, 2500)}`)
  const asked = record(job.exId).filter(r => r.prompt && ['revise', 'improve'].includes(r.type)).slice(-4).map(r => '- ' + r.prompt)
  if (asked.length) parts.push('Corrections asked for before (keep them satisfied):\n' + asked.join('\n'))
  if (job.prompt) parts.push('The reviewer adds now: ' + job.prompt)
  return 'Improve this animation: keep what is right and fix what is wrong, do not start over.\n\n' + (parts.join('\n\n') || 'No problem is on record. Check it against the catalogue text of the exercise: equipment, starting position, range of motion, tempo, which muscles work. Fix what does not hold.')
}

async function pump() {
  if (pump.busy) return; pump.busy = true
  try {
    while (!Q.paused && running() < Q.concurrency) {
      // Never pile work onto a machine that is already busy: above the limit nothing new starts, and
      // the queue picks up again by itself when the load has come down.
      if (os.loadavg()[0] > LOAD_LIMIT) { Q.holding = `Holding: the machine's load is ${os.loadavg()[0].toFixed(0)}, above the limit of ${LOAD_LIMIT}. New jobs start when it drops.`; break }
      Q.holding = ''
      // the short details jobs go ahead of the long animation jobs, so they are not stuck behind hours of work
      const job = Q.jobs.find(j => j.state === 'queued' && j.type === 'meta') || Q.jobs.find(j => j.state === 'queued'); if (!job) break
      const prov = loadProviders().providers[job.provider]
      if (!usable(prov)) { job.state = 'failed'; job.report = 'The provider it was queued for has no key any more.'; job.ended = new Date().toISOString(); continue }
      const bal = await balanceOf(job.provider)
      if (bal && bal.amount < Q.minBalance) { Q.paused = true; Q.reason = `Paused by the studio: the ${prov.label} balance is ${bal.amount} ${bal.currency}. Top it up, then press Resume.`; break }
      if (job.type === 'improve') { const f = fs.existsSync(draftOf(job.key)) ? draftOf(job.key) : sourceOf(job.key); if (f) await ensureValid(f) }
      let args; try { args = jobArgs(job) } catch (e) { job.state = 'failed'; job.report = String(e.message); job.ended = new Date().toISOString(); continue }
      job.state = 'running'; job.started = new Date().toISOString()
      const out = fs.openSync(jobOut(job), 'w'), err = fs.openSync(jobErr(job), 'w')
      const child = spawn('node', [path.join(HERE, job.type === 'meta' ? 'llm_meta.mjs' : prov.kind === 'claude-code' ? 'claude_author.mjs' : 'llm_author.mjs'), ...args], { cwd: path.join(HERE, '..', '..'), detached: true, stdio: ['ignore', out, err],
        env: { ...process.env, ANIM_GENERATOR: GEN, LLM_BASE_URL: prov.baseUrl || '', LLM_MODEL: prov.model, LLM_API_KEY: prov.key || '', LLM_VISION: prov.vision ? '1' : '0', CLAUDE_MODEL: prov.model } })
      fs.closeSync(out); fs.closeSync(err); child.unref(); job.pid = child.pid
      saveQueue()
    }
  } finally { pump.busy = false }
}
// Called when a job's process is gone: read what it wrote and close the job.
function finishJob(job) {
  if (job.ended) return
  const read = f => { try { return fs.readFileSync(f, 'utf8') } catch { return '' } }
  const out = read(jobOut(job)), err = read(jobErr(job)), prov = loadProviders().providers[job.provider]
  let summary = null; try { summary = JSON.parse(out.split('\n')[0]) } catch { /* died before its summary */ }
  job.steps = err.split('\n').filter(l => /^\[\d+\]/.test(l)).length
  if (job.state !== 'cancelled') {
    job.report = summary ? (out.split('--- model report ---\n')[1] || '').trim().slice(0, 6000) : (err.split('\n').filter(Boolean).pop() || 'the model run ended without a result')
    job.state = summary && summary.exists ? 'done' : 'failed'
    job.finished = summary ? !!summary.finished : false
    job.tokens = summary ? (summary.prompt_tokens || 0) + (summary.completion_tokens || 0) : 0
    job.usage = summary ? { prompt: summary.prompt_tokens || 0, cached: summary.cache_hit || 0, output: summary.completion_tokens || 0 } : null
    job.cost = summary?.cost_usd ?? costOf(prov?.prices, job.usage)
    job.rounds = summary?.check_rounds ?? null
    // a subscription that has hit its limit fails every job the same way: stop, do not burn through the list
    if (job.state === 'failed' && /usage limit|rate limit|limit reached|quota|credit balance|overloaded|insufficient balance|API 40[12]/i.test(out + err)) { Q.paused = true; Q.reason = `Paused: ${prov?.label || 'the provider'} refused the job (no balance left, a usage limit, or a rejected key). Top up or switch provider under Settings, then press Resume.` }
  }
  job.ended = new Date().toISOString()
  // A correction that changed nothing is not a result: say so, and leave no draft that is only a copy.
  const startFile = path.join(STUDIO, draftName(job.key) + '.start.json'), draft = draftOf(job.key)
  if (['revise', 'improve'].includes(job.type) && job.state === 'done' && fs.existsSync(startFile) && fs.existsSync(draft) && fs.readFileSync(startFile, 'utf8') === fs.readFileSync(draft, 'utf8')) {
    job.state = 'failed'; job.report = 'The model made no change to the animation.' + (job.report ? '\n\n' + job.report : '')
    const src = sourceOf(job.key); if (src && fs.readFileSync(src, 'utf8') === fs.readFileSync(draft, 'utf8')) fs.rmSync(draft)
  }
  fs.rmSync(startFile, { force: true })
  // every finished generation is kept as a version of the exercise
  const result = job.type === 'generate' ? sourceOf(job.key) : draft
  if (job.state === 'done' && result && fs.existsSync(result)) saveVersion(job.exId, result, { type: job.type, model: job.model, prompt: job.prompt, cost: job.cost ?? null })
  addRecord(job.exId, { type: job.type, prompt: job.prompt, state: job.state, model: job.model, report: job.report.slice(0, 6000), tokens: job.tokens, usage: job.usage || null, cost: job.cost ?? null, rounds: job.rounds })
  fs.rmSync(jobOut(job), { force: true }); fs.rmSync(jobErr(job), { force: true })
  // a newly authored exercise gets its details extracted as well, once
  if (job.type === 'generate' && job.state === 'done' && !metaOf(job.exId)) { try { enqueue({ type: 'meta', exId: job.exId }) } catch { /* no key, or already queued */ } }
  balanceCache.delete(job.provider); saveQueue()
}
// The studio watches its jobs by process, not by a handle it would lose on a restart.
setInterval(() => {
  let changed = false
  for (const job of Q.jobs) {
    if (job.state !== 'running' && !(job.state === 'cancelled' && !job.ended)) continue
    if (alive(job.pid)) { try { job.steps = fs.readFileSync(jobErr(job), 'utf8').split('\n').filter(l => /^\[\d+\]/.test(l)).length } catch { /* not written yet */ } }
    else { finishJob(job); changed = true }
  }
  if (changed || (!Q.paused && running() < Q.concurrency && Q.jobs.some(j => j.state === 'queued'))) pump()
}, 2000)

function cancel(job) {
  if (job.state === 'queued') { job.state = 'cancelled'; job.ended = new Date().toISOString() }
  else if (job.state === 'running') { job.state = 'cancelled'; job.report = 'Stopped from the studio.'; try { process.kill(job.pid, 'SIGTERM') } catch { /* already gone */ } }
  saveQueue()
}

function accept(key) {
  const src = sourceOf(key); if (!src) throw fail(404, 'no such animation')
  if (activeJob(key)) throw fail(409, 'the model is still working on this one')
  const draft = draftOf(key), from = fs.existsSync(draft) ? draft : src
  const [kind, name] = key.split(':')
  const doc = readJson(from, null); if (!doc) throw fail(422, 'the file is not readable JSON')
  const m = readJson(MANIFEST, null)
  let file
  if (kind === 'lib') {
    file = name + '.json'
    if (from === src) return { file, unchanged: true }
    fs.copyFileSync(src, path.join(STUDIO, 'backup', `${name}.${Date.now()}.json`))       // the version being replaced
    saveVersion(doc.meta?.opengym_id || name.split('_').pop(), src, { type: 'primary' })
  } else {
    const id = doc.meta?.opengym_id || name.split('_').pop(), e = m?.exercises.find(x => x.id === id)
    if (!e) throw fail(422, 'this exercise is not in the catalogue manifest')
    file = (e.file && fs.existsSync(path.join(ANIMS, e.file))) ? e.file : `${slug(e.name)}_${id}.json`
    if (e.status !== 'done') { e.status = 'done'; e.file = file; m.done = m.exercises.filter(x => x.status === 'done').length; writeJson(MANIFEST, m) }
  }
  fs.copyFileSync(from, path.join(ANIMS, file))
  if (fs.existsSync(draft)) fs.rmSync(draft)
  addRecord(doc.meta?.opengym_id || name.split('_').pop(), { type: 'accept', file, from: path.relative(GEN, from) })
  return { file }
}

function pendingExercises(q, tier) {
  const words = String(q || '').toLowerCase().split(/\s+/).filter(Boolean)
  const have = new Set(items().filter(i => i.kind === 'candidate').map(i => i.id)), queued = new Set(Q.jobs.filter(j => ['queued', 'running'].includes(j.state) && j.type === 'generate').map(j => j.exId))
  return manifest().exercises.filter(e => e.status !== 'done' && (!tier || e.tier === tier) && words.every(w => (e.name + ' ' + e.id + ' ' + e.equipment + ' ' + e.target).toLowerCase().includes(w)))
    .map(e => ({ id: e.id, title: e.name, equipment: e.equipment, target: e.target, tier: e.tier, candidate: have.has(e.id), queued: queued.has(e.id) }))
}

// ---------------------------------------------------------------- tools and equipment
// One list of everything the exercises need (from their details) joined with what the engine can
// draw: its model, its snapping points (where hands, feet and the body attach) and its moving
// parts. An entry with no model is a gap: the exercise cannot be animated properly until one exists.
const ENGINE_NAMES = {       // what people call it -> the engine's model
  barbell: 'barbell', 'ez bar': 'ez_bar', dumbbell: 'dumbbell', kettlebell: 'kettlebell', 'medicine ball': 'medicine_ball', 'stability ball': 'stability_ball', 'pilates ball': 'stability_ball', 'exercise ball': 'stability_ball', 'swiss ball': 'stability_ball',
  'exercise mat': 'mat', mat: 'mat', 'plyo box': 'plyo_box', box: 'plyo_box', 'flat bench': 'bench', 'incline bench': 'bench', 'decline bench': 'bench', bench: 'bench', 'squat rack': 'squat_rack', 'power rack': 'squat_rack', 'smith machine': 'smith_machine',
  'cable machine': 'cable_machine', 'lat pulldown machine': 'lat_pulldown', 'seated row machine': 'seated_row', 'leg press machine': 'leg_press', 'leg extension machine': 'leg_extension', 'leg curl machine': 'leg_curl', 'lying leg curl machine': 'lying_leg_curl',
  'chest press machine': 'chest_press', 'shoulder press machine': 'shoulder_press', 'pec deck machine': 'pec_deck', 'calf raise machine': 'calf_raise', 'pull-up bar': 'pull_up_bar', 'dip bars': 'dip_bars', treadmill: 'treadmill', 'walking pad': 'treadmill',
  'exercise bike': 'exercise_bike', 'stationary bike': 'exercise_bike', 'rowing machine': 'rowing_machine',
  // the cable machine's own attachments: the engine draws a straight bar, a single handle and a rope on its cable
  'rope attachment': 'cable_machine', 'rope handle': 'cable_machine', 'straight bar': 'cable_machine', 'd-handle': 'cable_machine', 'cable handle': 'cable_machine', handle: 'cable_machine', 'stirrup handle': 'cable_machine',
  step: 'plyo_box', 'step platform': 'plyo_box', 'aerobic step': 'plyo_box',
  'v-bar': 'cable_machine', 'v-bar attachment': 'cable_machine', 'cable rope attachment': 'cable_machine', 'ankle strap': 'cable_machine', 'ankle cuff': 'cable_machine', 'lat bar': 'cable_machine', 'ez curl attachment': 'cable_machine',
  'cable crossover': 'cable_crossover', 'dual cable machine': 'cable_crossover', 'functional trainer': 'cable_crossover',
  'trap bar': 'trap_bar', 'hex bar': 'trap_bar', 'weight plate': 'weight_plate', plate: 'weight_plate', sandbag: 'sandbag', 'ab wheel': 'ab_wheel', 'ab roller': 'ab_wheel', 'wheel roller': 'ab_wheel', towel: 'towel',
  'resistance band': 'resistance_band', band: 'resistance_band', 'loop band': 'resistance_band', 'suspension trainer': 'suspension_trainer', trx: 'suspension_trainer', 'gymnastic rings': 'gymnastic_rings', rings: 'gymnastic_rings',
  'battle rope': 'battle_rope', 'battle ropes': 'battle_rope', rope: 'battle_rope', landmine: 'landmine', 'landmine attachment': 'landmine', 't-bar row machine': 'landmine', sled: 'sled', 'push sled': 'sled', prowler: 'sled',
  'preacher bench': 'preacher_bench', 'preacher curl bench': 'preacher_bench', 'hyperextension bench': 'hyperextension_bench', 'back extension bench': 'hyperextension_bench', 'roman chair': 'hyperextension_bench',
  'glute-ham raise machine': 'glute_ham_raise', 'glute ham developer': 'glute_ham_raise', 'captains chair': 'captains_chair', "captain's chair": 'captains_chair', 'vertical knee raise station': 'captains_chair',
  'assisted pull-up machine': 'assisted_machine', 'assisted dip machine': 'assisted_machine', 'hack squat machine': 'hack_squat', 'sled machine': 'hack_squat',
  'hip abduction machine': 'hip_machine', 'hip adduction machine': 'hip_machine', 'hip abductor machine': 'hip_machine', 'hip adductor machine': 'hip_machine',
  'bosu ball': 'bosu_ball', bosu: 'bosu_ball', 'foam roller': 'foam_roller', roller: 'foam_roller', 'massage ball': 'massage_ball', 'lacrosse ball': 'massage_ball', 'tennis ball': 'massage_ball',
  sliders: 'sliders', 'gliding discs': 'sliders', 'slide board': 'sliders', chair: 'chair', wall: 'wall', 'arm blaster': 'arm_blaster', 'weight vest': 'weight_vest', 'weighted vest': 'weight_vest', 'dip belt': 'dip_belt', 'weight belt': 'dip_belt',
  'olympic barbell': 'barbell', 'straight barbell': 'barbell', 'ez barbell': 'ez_bar', 'ez curl bar': 'ez_bar' }
let engineCatalogue = null
function engineEquipment() {
  if (engineCatalogue) return engineCatalogue
  try {
    const names = Object.keys(JSON.parse(execFileSync('node', ['bin/anim.js', 'equipment'], { cwd: GEN, encoding: 'utf8', maxBuffer: 32 << 20, timeout: 60000 })))
    engineCatalogue = JSON.parse(execFileSync('node', ['bin/anim.js', 'equipment', ...names], { cwd: GEN, encoding: 'utf8', maxBuffer: 64 << 20, timeout: 120000 }))
  } catch { engineCatalogue = {} }
  return engineCatalogue
}
const EQ_IMG = path.join(GEN, 'out', 'equipment'); fs.mkdirSync(EQ_IMG, { recursive: true })
let eqRendering = false
function renderEquipmentImages() {          // one picture per model, made once, in the background
  if (eqRendering) return; eqRendering = true
  const todo = Object.keys(engineEquipment()).filter(t => !fs.existsSync(path.join(EQ_IMG, t + '.png')))
  const next = () => { const t = todo.shift(); if (!t) { eqRendering = false; return } execFile('node', ['bin/anim.js', 'equipment', t, '--render', '--out', path.join('out', 'equipment', t + '.png')], { cwd: GEN, timeout: 120000 }, next) }
  next()
}
let eqCache = null
function equipmentDb() {
  if (eqCache && Date.now() - eqCache.at < 20000) return eqCache.value
  const engine = engineEquipment(), byName = new Map(), m = manifest()
  const add = (name, kind, e, field) => { const k = name; if (!byName.has(k)) byName.set(k, { name, kind, exercises: 0, optional: 0, sample: [], tiers: { 1: 0, 2: 0, 3: 0, 4: 0 } }); const r = byName.get(k); if (field === 'optional') r.optional++; else { r.exercises++; r.tiers[e.tier]++; if (r.sample.length < 6) r.sample.push(e.name) } }
  let withDetails = 0, helpers = 0
  for (const e of m.exercises) {
    const d = metaOf(e.id); if (!d) continue; withDetails++
    if (d.extra_hand_needed) helpers++
    for (const t of d.tools) add(t, 'tool', e); for (const t of d.equipment) add(t, 'equipment', e); for (const t of d.tools_optional) add(t, byName.get(t)?.kind || 'tool', e, 'optional')
  }
  const used = new Set()
  const rows = [...byName.values()].map(r => { const type = ENGINE_NAMES[r.name] || (engine[r.name.replace(/ /g, '_')] ? r.name.replace(/ /g, '_') : null); if (type) used.add(type); const eq = type ? engine[type] : null
    return { ...r, model: type, doc: eq?.doc || '', use: eq?.use || '', anchors: eq ? Object.entries(eq.anchors || {}).map(([n, a]) => ({ name: n, kind: a.kind, position: a.position, doc: a.doc })) : [], moving_parts: eq ? Object.keys(eq.moving_parts || {}) : [], params: eq ? Object.keys(eq.params || {}) : [], grips: eq?.grips || null, image: !!type && fs.existsSync(path.join(EQ_IMG, type + '.png')) }
  }).sort((a, b) => b.exercises - a.exercises)
  for (const [type, eq] of Object.entries(engine)) if (!used.has(type)) rows.push({ name: type.replace(/_/g, ' '), kind: /bar|bell|ball|mat|box/.test(type) ? 'tool' : 'equipment', exercises: 0, optional: 0, sample: [], tiers: { 1: 0, 2: 0, 3: 0, 4: 0 }, model: type, doc: eq.doc || '', use: eq.use || '',
    anchors: Object.entries(eq.anchors || {}).map(([n, a]) => ({ name: n, kind: a.kind, position: a.position, doc: a.doc })), moving_parts: Object.keys(eq.moving_parts || {}), params: Object.keys(eq.params || {}), grips: eq.grips || null, image: fs.existsSync(path.join(EQ_IMG, type + '.png')) })
  const value = { exercisesWithDetails: withDetails, exercisesTotal: m.exercises.length, needingExtraHand: helpers, models: Object.keys(engine).length, missing: rows.filter(r => !r.model && r.exercises).length, rows }
  fs.writeFileSync(path.join(GEN, 'equipment_db.json'), JSON.stringify(value, null, 1) + '\n')         // the same list as a file, for the app and for the model
  eqCache = { at: Date.now(), value }; renderEquipmentImages()
  return value
}

// ---------------------------------------------------------------- the pool: the whole catalogue
function pool(q) {
  const its = items(), lib = new Map(its.filter(i => i.kind === 'library').map(i => [i.id, i])), cand = new Map(its.filter(i => i.kind === 'candidate').map(i => [i.id, i]))
  const queued = new Set(Q.jobs.filter(j => ['queued', 'running'].includes(j.state) && j.type !== 'meta').map(j => j.exId))
  const all = manifest().exercises.map(e => {
    const ours = lib.get(e.id) || cand.get(e.id)
    const md = metaOf(e.id)
    return { id: e.id, title: e.name, equipment: e.equipment, bodyPart: e.bodyPart, target: e.target, tier: e.tier, tools: md ? md.tools_required : null, helper: md ? md.extra_hand : '', met: md ? md.met : null,
      status: lib.has(e.id) ? 'library' : cand.has(e.id) ? 'candidate' : queued.has(e.id) ? 'queued' : 'none',
      key: ours?.key || null, v: ours?.v || 0, ok: ours?.valid?.state === 'done' ? !!ours.valid.ok : null, draft: !!ours?.draft, working: !!ours?.job || queued.has(e.id) }
  })
  const count = list => ({ details: list.filter(x => x.tools).length, total: list.length, library: list.filter(x => x.status === 'library').length, candidate: list.filter(x => x.status === 'candidate').length, queued: list.filter(x => x.status === 'queued').length, none: list.filter(x => x.status === 'none').length })
  const tiers = [1, 2, 3, 4].map(t => ({ tier: t, ...count(all.filter(x => x.tier === t)) }))
  const words = String(q.get('q') || '').toLowerCase().split(/\s+/).filter(Boolean), tier = +q.get('tier') || 0, status = q.get('status') || '', part = q.get('part') || ''
  const list = all.filter(x => (!tier || x.tier === tier) && (!status || x.status === status) && (!part || x.bodyPart === part) && words.every(w => (x.title + ' ' + x.id + ' ' + x.equipment + ' ' + x.target + ' ' + x.bodyPart).toLowerCase().includes(w)))
  const offset = Math.max(0, +q.get('offset') || 0), limit = Math.min(120, Math.max(1, +q.get('limit') || 48))
  return { summary: count(all), tiers, parts: [...new Set(all.map(x => x.bodyPart))].sort(), reference: fs.existsSync(path.join(REF, 'still')), matches: list.length, offset, rows: list.slice(offset, offset + limit) }
}

function spentSoFar() {
  let total = 0, runs = 0, unknown = 0
  for (const f of fs.readdirSync(RECORDS)) { const c = costSummary(record(f.replace('.jsonl', ''))); total += c.total; runs += c.authoringRuns + c.correctionRuns; unknown += c.unknown }
  return { total: +total.toFixed(2), runs, unknown }
}

// ---------------------------------------------------------------- http
const ANGLES = { front: [0, 8], threeq: [40, 12], side: [90, 8], rear: [140, 12], back: [180, 8], top: [20, 70] }
const json = (res, code, obj) => { res.writeHead(code, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }); res.end(JSON.stringify(obj)) }
const readBody = req => new Promise((resolve, reject) => { const c = []; let n = 0; req.on('data', d => { n += d.length; if (n > 1 << 20) { reject(fail(413, 'too large')); req.destroy() } else c.push(d) }); req.on('end', () => { try { resolve(JSON.parse(Buffer.concat(c).toString('utf8') || '{}')) } catch { reject(fail(400, 'not JSON')) } }); req.on('error', reject) })
// A page on another site must not be able to make this server act: writes have to come from the
// studio's own page, which a browser states in the Origin header.
const sameOrigin = req => { const o = req.headers.origin; return !o || o === `http://${req.headers.host}` }
const jobView = j => ({ cost: j.cost ?? null, usage: j.usage || null, id: j.id, type: j.type, key: j.key, exId: j.exId, title: j.title, prompt: j.prompt, model: j.model, state: j.state, created: j.created, started: j.started, ended: j.ended, steps: j.steps, tokens: j.tokens, rounds: j.rounds, finished: j.finished, report: j.report })

http.createServer(async (req, res) => {
  let url; try { url = new URL(req.url, 'http://x') } catch { return json(res, 400, { error: 'bad request' }) }
  const q = url.searchParams, p = url.pathname
  try {
    if (req.method === 'GET') {
      if (p === '/') { res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' }); return res.end(fs.readFileSync(path.join(HERE, 'studio.html'))) }
      if (p === '/api/state') {
        const pr = loadProviders(), a = pr.providers[pr.active]
        return json(res, 200, { items: items(), queue: { paused: Q.paused, reason: Q.reason || Q.holding || '', holding: Q.holding || '', loadLimit: LOAD_LIMIT, load: +os.loadavg()[0].toFixed(1), concurrency: Q.concurrency, running: running(), queued: Q.jobs.filter(j => j.state === 'queued').length },
          provider: a ? publicProvider(pr.active, a, pr.active) : null, balance: await balanceOf(pr.active), spent: spentSoFar(), angles: Object.keys(ANGLES) })
      }
      if (p === '/api/pool') return json(res, 200, pool(q))
      if (p === '/api/equipment') return json(res, 200, equipmentDb())
      const eqi = /^\/equipment-img\/([a-z0-9_]+)\.png$/.exec(p)
      if (eqi) { const f = path.join(EQ_IMG, eqi[1] + '.png'); if (!fs.existsSync(f)) return json(res, 404, { error: 'no picture yet' }); res.writeHead(200, { 'Content-Type': 'image/png', 'Cache-Control': 'private, max-age=3600' }); return fs.createReadStream(f).pipe(res) }
      if (p === '/api/doc') {             // the animation file itself, for the live 3D view
        const key = q.get('key') || '', file = !KEY.test(key) ? null : q.get('ver') ? versionFile(key, q.get('ver')) : q.get('draft') === '1' ? draftOf(key) : sourceOf(key)
        if (!KEY.test(key) || !file || !fs.existsSync(file)) return json(res, 404, { error: 'no such animation' })
        res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }); return res.end(fs.readFileSync(file))
      }
      if (p === '/viewer' || p.startsWith('/viewer/')) {      // the generator's interactive 3D viewer, drawn by the visitor's own device
        const root = path.join(GEN, 'dist'), rel = decodeURIComponent(p.slice('/viewer'.length)).replace(/^\/+/, '') || 'index.html'
        if (p === '/viewer') { res.writeHead(302, { Location: '/viewer/' + (url.search || '') }); return res.end() }
        const f = path.join(root, rel)
        if (!f.startsWith(root + path.sep) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) return json(res, 404, { error: 'not found' })
        const type = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.bin': 'application/octet-stream' }[path.extname(f)] || 'application/octet-stream'
        res.writeHead(200, { 'Content-Type': type, 'Content-Length': fs.statSync(f).size, 'Cache-Control': rel === 'index.html' ? 'no-store' : 'private, max-age=3600' })
        return fs.createReadStream(f).pipe(res)
      }
      const ref = /^\/ref\/(still|clip)\/(\d{4,5})\.(webp|mp4)$/.exec(p)
      if (ref) {            // openGym's reference picture of an exercise: for the eyes of the person here only
        const f = path.join(REF, ref[1], `${ref[2]}.${ref[3]}`)
        if ((ref[1] === 'still') !== (ref[3] === 'webp') || !fs.existsSync(f)) return json(res, 404, { error: 'no reference for this exercise' })
        res.writeHead(200, { 'Content-Type': ref[3] === 'webp' ? 'image/webp' : 'video/mp4', 'Content-Length': fs.statSync(f).size, 'Cache-Control': 'private, max-age=86400', 'Cross-Origin-Resource-Policy': 'same-origin', 'X-Robots-Tag': 'noindex' })
        return fs.createReadStream(f).pipe(res)
      }
      if (p === '/api/queue') return json(res, 200, { jobs: Q.jobs.slice(-250).reverse().map(jobView) })
      if (p === '/api/pending') { const all = pendingExercises(q.get('q'), +q.get('tier') || 0); return json(res, 200, { total: all.length, pending: all.slice(0, 80) }) }
      if (p === '/api/providers') { const pr = loadProviders(); return json(res, 200, { providers: Object.entries(pr.providers).map(([id, v]) => publicProvider(id, v, pr.active)) }) }
      if (p === '/api/item') {
        const key = q.get('key') || '', src = sourceOf(key); if (!src) return json(res, 404, { error: 'no such animation' })
        const last = Q.jobs.filter(j => j.key === key).pop()
        const d = draftOf(key), id = exIdOf(key)
        const hist = [...history(key).map(h => (h.accepted ? { ...h, type: 'accept' } : h)), ...record(id)].sort((a, b) => (a.at < b.at ? -1 : 1))
        return json(res, 200, { key, exId: id, meta: metaOf(id), versions: versionsOf(key), reference: fs.existsSync(path.join(REF, 'clip', id + '.mp4')), cost: costSummary(record(id)), history: hist, job: last ? jobView(last) : null, description: readJson(src, {}).description || '',
          source: fs.readFileSync(fs.existsSync(d) ? d : src, 'utf8'), sourceIsDraft: fs.existsSync(d), sourcePath: path.relative(GEN, src), recordPath: path.relative(GEN, recordFile(id)) })
      }
      if (p === '/clip' || p === '/export') {
        const key = q.get('key') || '', file = !KEY.test(key) ? null : q.get('ver') ? versionFile(key, q.get('ver')) : q.get('draft') === '1' ? draftOf(key) : sourceOf(key)
        if (!KEY.test(key) || !file || !fs.existsSync(file)) return json(res, 404, { error: 'no such animation' })
        const sex = q.get('sex') === 'female' ? 'female' : 'male', angle = ANGLES[q.get('angle')] ? q.get('angle') : 'threeq', [az, el] = ANGLES[angle]
        const exp = p === '/export', big = exp || q.get('big') === '1'
        const size = exp ? Math.min(1440, Math.max(240, +q.get('size') || 1080)) : big ? 720 : 360, fps = exp ? Math.min(60, Math.max(12, +q.get('fps') || 30)) : big ? 30 : 20
        const lookView = ['skin', 'anatomy'].includes(q.get('view')) ? q.get('view') : 'clothed', hl = encodeURIComponent(String(q.get('highlight') || '').slice(0, 300))
        const r = await fetch(`${RENDER}/render?sex=${sex}&size=${size}&fps=${fps}&quality=${exp ? 88 : big ? 80 : 70}&camera=${az},${el}&view=${lookView}&highlight=${hl}${q.get('still') === '1' ? '&still=1' : ''}`, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + RENDER_TOKEN }, body: fs.readFileSync(file), signal: AbortSignal.timeout(600000) })
        if (!r.ok) return json(res, r.status, await r.json().catch(() => ({ error: 'render failed' })))
        res.writeHead(200, { 'Content-Type': 'image/webp', 'Cache-Control': 'private, max-age=31536000, immutable',     // the URL carries the file's version
          ...(exp ? { 'Content-Disposition': `attachment; filename="${key.split(':')[1]}_${sex}_${angle}${lookView === 'clothed' ? '' : '_' + lookView}_${size}.webp"` } : {}) })
        return res.end(Buffer.from(await r.arrayBuffer()))
      }
    }
    if (req.method === 'POST') {
      if (!sameOrigin(req)) return json(res, 403, { error: 'cross-origin request refused' })
      const b = await readBody(req)
      if (p === '/api/enqueue') return json(res, 200, jobView(enqueue({ type: ['generate', 'regenerate', 'revise', 'improve', 'meta'].includes(b.type) ? b.type : 'revise', key: String(b.key || ''), exId: String(b.id || ''), prompt: String(b.prompt || '') })))
      if (p === '/api/enqueue-pending') {
        const list = pendingExercises(b.q, +b.tier || 0).filter(e => !e.queued && (b.includeCandidates || !e.candidate)).slice(0, Math.min(2500, Math.max(1, +b.count || 10)))
        let n = 0; for (const e of list) { try { enqueue({ type: 'generate', exId: e.id }); n++ } catch (err) { if (err.status === 409 && /key/.test(err.message)) throw err } }
        return json(res, 200, { added: n })
      }
      if (p === '/api/enqueue-meta') {     // details for every exercise of a tier that has none yet
        const tier = +b.tier || 0, queued = new Set(Q.jobs.filter(j => ['queued', 'running'].includes(j.state) && j.type === 'meta').map(j => j.exId))
        const list = manifest().exercises.filter(e => (!tier || e.tier === tier) && !queued.has(e.id) && !metaOf(e.id)).slice(0, Math.min(6000, Math.max(1, +b.count || 6000)))
        let n = 0; for (const e of list) { enqueue({ type: 'meta', exId: e.id }); n++ }
        return json(res, 200, { added: n })
      }
      if (p === '/api/queue/provider') {     // hand every waiting animation job to another provider
        const pr = loadProviders(); if (!usable(pr.providers[b.id])) return json(res, 404, { error: 'no such provider, or it has no key' })
        let n = 0; for (const j of Q.jobs) if (j.state === 'queued' && j.type !== 'meta') { j.provider = b.id; j.model = pr.providers[b.id].model; n++ }
        saveQueue(); return json(res, 200, { moved: n })
      }
      if (p === '/api/queue/pause') { Q.paused = true; Q.reason = 'Paused by you. Running jobs finish; nothing new starts.'; saveQueue(); return json(res, 200, { ok: true }) }
      if (p === '/api/queue/resume') { Q.paused = false; Q.reason = ''; balanceCache.clear(); saveQueue(); pump(); return json(res, 200, { ok: true }) }
      if (p === '/api/queue/stop') { Q.paused = true; Q.reason = 'Stopped by you. Running jobs were ended; waiting ones are kept.'; for (const j of Q.jobs) if (j.state === 'running') cancel(j); saveQueue(); return json(res, 200, { ok: true }) }
      if (p === '/api/queue/clear') { let n = 0; for (const j of Q.jobs) if (j.state === 'queued') { cancel(j); n++ } return json(res, 200, { cleared: n }) }
      if (p === '/api/queue/concurrency') { Q.concurrency = Math.min(48, Math.max(1, Math.round(+b.n) || 1)); saveQueue(); pump(); return json(res, 200, { concurrency: Q.concurrency }) }
      if (p === '/api/job/cancel') { const j = Q.jobs.find(x => x.id === b.id); if (!j) return json(res, 404, { error: 'no such job' }); cancel(j); return json(res, 200, { ok: true }) }
      if (p === '/api/review') {
        const k = String(b.key || ''), src = sourceOf(k); if (!src) return json(res, 404, { error: 'no such animation' })
        const verdict = b.verdict === 'match' ? 'match' : b.verdict === 'differs' ? 'differs' : null, note = String(b.note || '').trim().slice(0, 2000)
        if (!verdict) { delete reviews[k]; writeJson(REVIEWS_FILE, reviews); return json(res, 200, { cleared: true }) }
        addRecord(exIdOf(k), { type: 'review', verdict, note })
        reviews[k] = { verdict, note, at: new Date().toISOString(), v: Math.round(fs.statSync(src).mtimeMs) }; writeJson(REVIEWS_FILE, reviews)
        let job = null
        if (verdict === 'differs' && b.fix && note.length >= 4) { try { job = jobView(enqueue({ type: 'revise', key: k, prompt: note })) } catch (e) { return json(res, 200, { saved: true, queued: false, why: e.message }) } }
        return json(res, 200, { saved: true, queued: !!job })
      }
      if (p === '/api/source') {           // a hand edit of the animation file: it becomes the draft, like a model's change
        const k = String(b.key || ''); if (!sourceOf(k)) return json(res, 404, { error: 'no such animation' })
        if (activeJob(k)) return json(res, 409, { error: 'the model is still working on this one' })
        let doc; try { doc = JSON.parse(String(b.text || '')) } catch (e) { return json(res, 422, { error: 'not valid JSON: ' + e.message }) }
        if (!doc || typeof doc !== 'object' || !Array.isArray(doc.keyframes)) return json(res, 422, { error: 'an animation needs a "keyframes" list' })
        fs.writeFileSync(draftOf(k), JSON.stringify(doc, null, 1) + '\n'); addRecord(exIdOf(k), { type: 'edit', prompt: String(b.note || '').slice(0, 500) })
        return json(res, 200, { saved: true })
      }
      if (p === '/api/version/primary') { makePrimary(String(b.key || ''), String(b.file || '')); return json(res, 200, { ok: true }) }
      if (p === '/api/version/remove') { removeVersion(String(b.key || ''), String(b.file || '')); return json(res, 200, { ok: true }) }
      if (p === '/api/accept') return json(res, 200, accept(String(b.key || '')))
      if (p === '/api/discard') { const k = String(b.key || ''); if (!KEY.test(k)) return json(res, 404, { error: 'no such animation' }); if (activeJob(k)) return json(res, 409, { error: 'the model is still working on this one' }); fs.rmSync(draftOf(k), { force: true }); return json(res, 200, { ok: true }) }
      if (p === '/api/providers') {
        const pr = loadProviders(), id = slug(String(b.id || b.label || '')); if (!id) return json(res, 400, { error: 'give the provider a name' })
        const base = String(b.baseUrl || '').trim().replace(/\/+$/, ''), model = String(b.model || '').trim()
        const kind = b.kind === 'claude-code' ? 'claude-code' : 'api'
        if ((kind === 'api' && !/^https?:\/\/[^\s]+$/.test(base)) || !model) return json(res, 400, { error: 'a base URL (https://…) and a model name are needed' })
        const old = pr.providers[id] || {}
        pr.providers[id] = { kind, label: String(b.label || id).slice(0, 60), baseUrl: base, model, vision: !!b.vision, prices: cleanPrices(b.prices ?? old.prices), key: typeof b.key === 'string' && b.key.trim() ? b.key.trim() : (old.key || '') }
        if (!pr.active) pr.active = id
        saveProviders(pr); balanceCache.clear(); return json(res, 200, publicProvider(id, pr.providers[id], pr.active))
      }
      if (p === '/api/providers/active') { const pr = loadProviders(); if (!pr.providers[b.id]) return json(res, 404, { error: 'no such provider' }); pr.active = b.id; saveProviders(pr); return json(res, 200, { active: b.id }) }
      if (p === '/api/providers/delete') { const pr = loadProviders(); if (pr.active === b.id) return json(res, 409, { error: 'choose another provider first' }); delete pr.providers[b.id]; saveProviders(pr); return json(res, 200, { ok: true }) }
    }
    json(res, 404, { error: 'not found' })
  } catch (e) { json(res, e.status || 500, { error: String(e.message).split('\n')[0] }) }
}).listen(PORT, HOST, () => { console.log(`${new Date().toISOString()} studio on http://${HOST}:${PORT} (generator ${GEN}, render ${RENDER})`); pump() })
