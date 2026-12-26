#!/usr/bin/env node
// The job of llm_author.mjs (author one exercise animation, or correct an existing one) done by a
// Claude model through the Anthropic Messages API. Same command line, same tools, same sandbox and
// the same summary line on stdout, so results compare one to one with the DeepSeek runs.
//
//   CLAUDE_MODEL=claude-haiku-5-5 node anthropic_author.mjs --id 0294 --name dumbbell_curl_0294 \
//        --title "dumbbell curl" --tag compare/haiku [--deny a.json] [--max-steps 80]
//        [--revise-from <animation.json> --feedback "what a reviewer wants changed"]
//
// Settings (environment): CLAUDE_MODEL (default claude-sonnet-5-5), CLAUDE_EFFORT (default medium),
// ANTHROPIC_API_KEY or the file named by ANTHROPIC_KEY_FILE (default ~/.config/afitapp/anthropic.key).
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import Anthropic from '@anthropic-ai/sdk'

const APP = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..')
const GEN = path.resolve(process.env.ANIM_GENERATOR || path.join(APP, '..', '3dAnimationGenerator'))
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d }
const ID = arg('id'), NAME = arg('name'), TITLE = arg('title'), TAG = arg('tag', 'llm_trial')
const DENY = new Set(String(arg('deny', '')).split(',').filter(Boolean))
const MAX_STEPS = +arg('max-steps', 80)
const REVISE = arg('revise-from'), FEEDBACK = arg('feedback', '')
if (!ID || !NAME || !TITLE) { console.error('usage: anthropic_author.mjs --id <catalogue id> --name <file stem> --title "<exercise>" [--tag t] [--deny a.json,b.json]'); process.exit(2) }

const MODEL = process.env.CLAUDE_MODEL || 'claude-sonnet-5-5'
const EFFORT = process.env.CLAUDE_EFFORT || 'medium'
const SHARED = (process.env.CLAUDE_CACHE || 'shared') === 'shared', CACHE_TTL = process.env.CLAUDE_CACHE_TTL || '5m'
const keyFile = process.env.ANTHROPIC_KEY_FILE || path.join(os.homedir(), '.config', 'afitapp', 'anthropic.key')
const KEY = process.env.ANTHROPIC_API_KEY || (fs.existsSync(keyFile) ? fs.readFileSync(keyFile, 'utf8').trim() : '')
if (!KEY) { console.error(`no API key: set ANTHROPIC_API_KEY or put the key in ${keyFile}`); process.exit(2) }
const client = new Anthropic({ apiKey: KEY, maxRetries: 5, timeout: 10 * 60 * 1000 })

// $ per million tokens: input, output, cache read, cache write (5 minute TTL). An estimate, not the invoice.
const PRICES = {
  'claude-haiku-5-5': { input: 0.10, output: 0.50, cacheRead: 0.01, cacheWrite: 0.125 },
  'claude-sonnet-5-5': { input: 2.00, output: 10.00, cacheRead: 0.10, cacheWrite: 2.50 },
  'claude-opus-5-5': { input: 4.00, output: 20.00, cacheRead: 0.20, cacheWrite: 5.00 },
}
// Sonnet 5.5 can hand a declined request to another model on the server; Haiku 5.5 has no such fallback.
const FALLBACK = MODEL === 'claude-sonnet-5-5' || MODEL === 'claude-opus-5-5'

const OUT_REL = `out/${TAG}`, FILE_REL = `${OUT_REL}/${NAME}.json`
fs.mkdirSync(path.join(GEN, OUT_REL, NAME), { recursive: true })
const LOG = path.join(GEN, OUT_REL, `${NAME}.log.jsonl`)
if (REVISE) fs.copyFileSync(path.resolve(REVISE), path.join(GEN, FILE_REL))
const log = o => fs.appendFileSync(LOG, JSON.stringify({ t: new Date().toISOString(), ...o }) + '\n')

// ---- what the model may touch (the same rules as llm_author.mjs)
const EXERCISES = path.join(APP, 'catalogue', 'exercises')
function readable(p) {
  const abs = path.resolve(GEN, p)
  if (abs.startsWith(path.join(APP, 'catalogue', 'media'))) throw new Error('the pictures in catalogue/media are off limits')
  const inGen = abs === GEN || abs.startsWith(GEN + path.sep), inEx = abs.startsWith(EXERCISES + path.sep)
  if (!inGen && !inEx) throw new Error('outside the allowed folders')
  if (inGen && /(^|\/)(node_modules|\.venv|\.git|data)(\/|$)/.test(path.relative(GEN, abs))) throw new Error('not a project file')
  if (path.dirname(abs) === path.join(GEN, 'animations') && DENY.has(path.basename(abs))) throw new Error('this file is off limits for the trial: work it out yourself')
  return abs
}
function writable(p) {
  const abs = path.resolve(GEN, p)
  if (!abs.startsWith(path.join(GEN, OUT_REL) + path.sep)) throw new Error(`you may only write under ${OUT_REL}/`)
  return abs
}
const clip = (s, n = 14000) => (s.length > n ? s.slice(0, n) + `\n… [${s.length - n} more characters cut]` : s)
function runNode(script, args) {
  if (!Array.isArray(args) || args.some(a => typeof a !== 'string')) throw new Error('args must be a list of strings')
  for (const a of args) if (/\.json$/.test(a) && path.dirname(path.resolve(GEN, a)) === path.join(GEN, 'animations') && DENY.has(path.basename(a))) throw new Error('that animation is off limits for the trial')
  const o = args.indexOf('--out'), r = args.indexOf('--render')
  for (const i of [o, r]) if (i >= 0) writable(args[i + 1] || '')
  try { return execFileSync('node', [script, ...args], { cwd: GEN, encoding: 'utf8', timeout: 300000, stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 32 << 20 }) }
  catch (e) { return ((e.stdout || '') + (e.stderr || '') || String(e.message)) }
}
function jpeg(abs) {
  // Downscaled JPEG through the generator's Python (Pillow), so one sheet stays a small input.
  const py = path.join(GEN, '.venv', 'bin', 'python')
  const code = 'import sys,io,base64\nfrom PIL import Image\nim=Image.open(sys.argv[1]).convert("RGB")\nim.thumbnail((1024,1024))\nb=io.BytesIO(); im.save(b,"JPEG",quality=82)\nsys.stdout.write(base64.b64encode(b.getvalue()).decode())'
  return execFileSync(py, ['-I', '-c', code, abs], { encoding: 'utf8', maxBuffer: 32 << 20 })
}

const obj = (properties, required = Object.keys(properties)) => ({ type: 'object', properties, required, additionalProperties: false })
const argsSchema = { args: { type: 'array', items: { type: 'string' } } }
const TOOLS = [
  { name: 'read_file', description: 'Read a text file. Paths are relative to the generator project root (docs/LLM_GUIDE.md, animations/squat.json, …).', input_schema: obj({ path: { type: 'string' } }) },
  { name: 'list_dir', description: 'List a folder of the generator project, e.g. animations.', input_schema: obj({ path: { type: 'string' } }) },
  { name: 'catalogue_exercise', description: 'The catalogue text (movement, steps, muscles) of the exercise you are authoring.', input_schema: obj({}) },
  { name: 'write_file', description: SHARED ? 'Write a whole file. Only under your output folder, named in the first message, where your animation also goes.' : `Write a whole file. Only under ${OUT_REL}/. Your animation goes to ${FILE_REL}.`, input_schema: obj({ path: { type: 'string' }, content: { type: 'string' } }) },
  { name: 'anim', description: 'Run `node bin/anim.js <args>`: describe, muscles [query], equipment <type>, validate <file> [--body json] [--view clothed], angles <file> --times 0,1.2, render <file> --times … --views side,iso --view clothed --size 420 --out <png under your out folder>.', input_schema: obj(argsSchema) },
  { name: 'check', description: `Run \`node tools/check.mjs <file> --render <prefix>\`: validates on the four reference bodies and writes <prefix>.png (clothed: start, mid, end range) and <prefix>_anatomy.png. ${SHARED ? 'Use the prefix named in the first message.' : `Use prefix ${OUT_REL}/${NAME}/sheet.`}`, input_schema: obj(argsSchema) },
  { name: 'view_image', description: 'Look at a PNG you rendered (a review sheet). The picture comes back as the tool result.', input_schema: obj({ path: { type: 'string' } }) },
]

// Returns the content of a tool_result: a string, or text plus an image for view_image.
function callTool(name, a) {
  try {
    if (name === 'read_file') return clip(fs.readFileSync(readable(a.path), 'utf8'), 60000)
    if (name === 'list_dir') return fs.readdirSync(readable(a.path)).filter(f => !DENY.has(f)).join('\n')
    if (name === 'catalogue_exercise') return fs.readFileSync(path.join(EXERCISES, ID + '.json'), 'utf8')
    if (name === 'write_file') { const abs = writable(a.path); fs.mkdirSync(path.dirname(abs), { recursive: true }); fs.writeFileSync(abs, a.content); return `wrote ${a.path} (${a.content.length} characters)` }
    if (name === 'anim') return clip(runNode('bin/anim.js', a.args)) || '(no output)'
    if (name === 'check') return clip(runNode('tools/check.mjs', a.args)) || '(no output)'
    if (name === 'view_image') {
      const abs = readable(a.path)
      if (!/\.png$/i.test(abs) || !fs.existsSync(abs)) return 'no such PNG'
      return [{ type: 'text', text: a.path }, { type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: jpeg(abs) } }]
    }
    return 'unknown tool'
  } catch (e) { return 'ERROR: ' + e.message }
}

// CLAUDE_CACHE=shared (default): everything before the first message is the same for every exercise
// (generic tools, the instructions, the authoring guide and brief inlined), so one cache entry serves
// all runs within its lifetime; what is particular to this exercise comes in the first message.
// CLAUDE_CACHE=legacy keeps the old layout (exercise named in the system prompt and tools), for comparison.
const GUIDE = ['docs/RULES.md', 'docs/LLM_GUIDE.md', 'docs/BATCH_BRIEF.md'].map(f => `<file path="${f}">\n${fs.readFileSync(path.join(GEN, f), 'utf8')}\n</file>`).join('\n\n')
const STATIC_NEW = `You author one 3D exercise animation at a time for an animation engine, as a JSON file. You work only through the tools you are given; there is no shell. The first message names the exercise, its catalogue id, the file to write and the review-sheet prefix.

The rules (docs/RULES.md: follow them in order), the authoring manual (docs/LLM_GUIDE.md) and the process brief (docs/BATCH_BRIEF.md) are below in full: do not read them again with the tools. Start with the catalogue text of the exercise (catalogue_exercise), then the reference animation RULES.md section 2 names for this kind of exercise, and copy its structure. Some files are off limits because this is a trial of what you produce on your own; the tools will tell you. The file must contain "meta": {"opengym_id": "<the catalogue id>"}.

The loop: write the file, then run the check tool on it with "--render" and the sheet prefix. It validates on four reference bodies and writes review sheets. After every meaningful edit, look at <prefix>.png with view_image and judge it: hands on the grips, feet or seat in contact, the path of the weight right for the exercise, posture right, nothing passing through the body or the equipment. Use the anim tool ("describe", "equipment", "muscles", "angles") when you need facts. Iterate until all four bodies print "valid, no warnings", the "advice" line prints "none", and the pose reads as the named exercise. "Valid" alone is not done. Stop after at most 12 check rounds even if it is not perfect.

When you are finished, reply without calling a tool: the final check output for the four bodies, how many check rounds you ran, what you saw and fixed, and the remaining flaws. Say plainly if it is not done.`
const STATIC_REVISE = `You correct existing 3D exercise animations for an animation engine. They are JSON files. You work only through the tools you are given; there is no shell. The first message names the exercise, the file to edit (write the whole corrected file back to the same path), the review-sheet prefix and what a reviewer asks for.

The rules (docs/RULES.md), the authoring manual (docs/LLM_GUIDE.md) and the process brief (docs/BATCH_BRIEF.md) are below in full: do not read them again with the tools. Read the animation file and the catalogue text of the exercise. Change what the reviewer asks for and nothing they did not ask about, unless the change needs it. If you believe the request cannot be met by the engine, get as close as you can and say so. Keep "meta": {"opengym_id": …}.

After every edit run the check tool on the file with "--render" and the sheet prefix, look at <prefix>.png with view_image and judge whether the reviewer's point is fixed and nothing else broke. All four bodies must still print "valid, no warnings" and "advice" must print "none". Stop after at most 8 check rounds.

When you are finished, reply without calling a tool, in a few plain sentences a non-programmer can read: what you changed, whether the reviewer's point is fixed, the final check result, and anything that is still off.`
const FIRST_MESSAGE = REVISE
  ? `Exercise: "${TITLE}" (catalogue id ${ID}). Edit ${FILE_REL}. Sheet prefix: ${OUT_REL}/${NAME}/sheet. Write only under ${OUT_REL}/.\n\nThe reviewer asks for this change:\n"""\n${FEEDBACK}\n"""`
  : `Exercise: "${TITLE}" (catalogue id ${ID}). Write the animation to ${FILE_REL}. Sheet prefix: ${OUT_REL}/${NAME}/sheet. Write only under ${OUT_REL}/. Begin.`

const SYSTEM_NEW = `You are authoring one 3D exercise animation for an animation engine, as a JSON file. You work only through the tools you are given; there is no shell.

Exercise: "${TITLE}" (catalogue id ${ID}). Write the animation to ${FILE_REL}. It must contain "meta": {"opengym_id": "${ID}"}.

Start by reading docs/RULES.md (the rules, with the numbers a correct repetition hits and the reference animation to copy), then docs/LLM_GUIDE.md fully (the authoring manual), then docs/BATCH_BRIEF.md (process), then the catalogue text of the exercise, then two or three existing animations in animations/ that are closest in equipment or posture as examples of the format. Some files are off limits because this is a trial of what you produce on your own; the tools will tell you.

The loop: write the file, then run the check tool with args ["${FILE_REL}", "--render", "${OUT_REL}/${NAME}/sheet"]. It validates on four reference bodies and writes review sheets. After every meaningful edit, look at ${OUT_REL}/${NAME}/sheet.png with view_image and judge it: hands on the grips, feet or seat in contact, the path of the weight right for the exercise, posture right, nothing passing through the body or the equipment. Use the anim tool ("describe", "equipment", "muscles", "angles") when you need facts. Iterate until all four bodies print "valid, no warnings", the "advice" line prints "none", and the pose reads as the named exercise. "Valid" alone is not done. Stop after at most 12 check rounds even if it is not perfect.

When you are finished, reply without calling a tool: the final check output for the four bodies, how many check rounds you ran, what you saw and fixed, and the remaining flaws. Say plainly if it is not done.`

const SYSTEM_REVISE = `You are correcting an existing 3D exercise animation for an animation engine. It is a JSON file. You work only through the tools you are given; there is no shell.

Exercise: "${TITLE}" (catalogue id ${ID}). The animation is at ${FILE_REL}: edit that file (write the whole corrected file back to the same path). Keep "meta": {"opengym_id": "${ID}"}.

A reviewer watched it and asks for this change:
"""
${FEEDBACK}
"""

Start by reading docs/RULES.md, then docs/LLM_GUIDE.md fully (the authoring manual), then ${FILE_REL}, then the catalogue text of the exercise. Change what the reviewer asks for and nothing they did not ask about, unless the change needs it. If you believe the request cannot be met by the engine, get as close as you can and say so.

After every edit run the check tool with args ["${FILE_REL}", "--render", "${OUT_REL}/${NAME}/sheet"]. Look at ${OUT_REL}/${NAME}/sheet.png with view_image and judge whether the reviewer's point is fixed and nothing else broke. Use the anim tool ("describe", "equipment", "muscles", "angles") when you need facts. All four bodies must still print "valid, no warnings" and "advice" must print "none". Stop after at most 8 check rounds.

When you are finished, reply without calling a tool, in a few plain sentences a non-programmer can read: what you changed, whether the reviewer's point is fixed, the final check result, and anything that is still off.`

// The history is only ever appended to: these models check that earlier turns are unchanged.
const messages = [{ role: 'user', content: SHARED ? FIRST_MESSAGE : 'Begin.' }]
const SYSTEM = SHARED
  ? [{ type: 'text', text: REVISE ? STATIC_REVISE : STATIC_NEW }, { type: 'text', text: GUIDE, cache_control: { type: 'ephemeral', ...(CACHE_TTL === '1h' ? { ttl: '1h' } : {}) } }]
  : (REVISE ? SYSTEM_REVISE : SYSTEM_NEW)
const usage = { prompt_tokens: 0, completion_tokens: 0, cache_hit: 0, cache_write: 0, calls: 0 }
let checks = 0, final = null, nudges = 0, fallbackRan = false, error = null

async function ask() {
  const req = {
    model: MODEL, max_tokens: 16000, system: SYSTEM, tools: TOOLS, messages,
    output_config: { effort: EFFORT }, cache_control: { type: 'ephemeral' },
  }
  return FALLBACK
    ? client.beta.messages.create({ ...req, betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default' })
    : client.messages.create(req)
}

try {
  for (let step = 1; step <= MAX_STEPS; step++) {
    const res = await ask()
    const u = res.usage || {}
    usage.calls++
    usage.prompt_tokens += (u.input_tokens || 0) + (u.cache_read_input_tokens || 0) + (u.cache_creation_input_tokens || 0)
    usage.completion_tokens += u.output_tokens || 0
    usage.cache_hit += u.cache_read_input_tokens || 0
    usage.cache_write += u.cache_creation_input_tokens || 0
    if ((u.iterations || []).some(x => x.type === 'fallback_message')) fallbackRan = true
    messages.push({ role: 'assistant', content: res.content })
    const text = res.content.filter(b => b.type === 'text').map(b => b.text).join('\n')
    const calls = res.content.filter(b => b.type === 'tool_use')
    log({ step, stop: res.stop_reason, served_by: res.model, content: text, calls: calls.map(c => [c.name, JSON.stringify(c.input).slice(0, 300)]), usage: u })

    if (res.stop_reason === 'refusal') { final = `(the model declined: ${res.stop_details?.category || 'no category'}) ${text}`; break }
    if (!calls.length) {
      if (!text.trim() && nudges++ < 3) { messages.push({ role: 'user', content: 'Your reply was empty. Carry on with the tools: read what you still need, make the change, run the check. When the work is done, write your report.' }); continue }
      final = text; break
    }
    const results = []
    for (const c of calls) {
      if (c.name === 'check') checks++
      results.push({ type: 'tool_result', tool_use_id: c.id, content: callTool(c.name, c.input || {}) })
      process.stderr.write(`[${step}] ${c.name} ${JSON.stringify(c.input).slice(0, 90).replace(/\s+/g, ' ')}\n`)
    }
    if (checks > 14) results.push({ type: 'text', text: 'You have used your check rounds. Finish now with your report, without calling a tool.' })
    messages.push({ role: 'user', content: results })
  }
} catch (e) {
  // A failed request ends the run, but what was written so far still counts and the summary still prints.
  error = `${e.constructor?.name || 'Error'}: ${String(e.message).slice(0, 400)}`
  log({ error })
  process.stderr.write(error + '\n')
}

const p = PRICES[MODEL]
const fresh = usage.prompt_tokens - usage.cache_hit - usage.cache_write
const cost = p ? +((fresh * p.input + usage.cache_hit * p.cacheRead + usage.cache_write * p.cacheWrite + usage.completion_tokens * p.output) / 1e6).toFixed(5) : null
const summary = { model: MODEL, effort: EFFORT, cache: SHARED ? `shared/${CACHE_TTL}` : 'legacy', exercise: NAME, ...(REVISE ? { revised: true } : {}), file: FILE_REL, exists: fs.existsSync(path.join(GEN, FILE_REL)), check_rounds: checks, ...usage, cost_usd: cost, finished: final !== null, ...(fallbackRan ? { fallback_ran: true } : {}), ...(error ? { error } : {}) }
log({ summary, final })
console.log(JSON.stringify(summary))
console.log('\n--- model report ---\n' + (final ?? (error ? `(stopped by an error: ${error})` : '(stopped at the step limit without a report)')))
