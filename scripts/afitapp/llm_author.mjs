#!/usr/bin/env node
// Lets a model behind an OpenAI-compatible API author one exercise animation in the 3D animation
// generator, with the same loop the Claude agents use: read the guide, write a JSON file, run the
// validator, look at the rendered sheets, correct. Used to compare cheaper models.
//
//   node scripts/afitapp/llm_author.mjs --id 0294 --name dumbbell_curl --title "dumbbell biceps curl" \
//        --tag deepseek_trial [--deny dumbbell_curl.json,dumbbell_hammer_curl.json] [--max-steps 60]
//
// To correct an animation that exists instead of writing a new one, add
//        --revise-from <animation.json> --feedback "what a reviewer wants changed"
// The file is copied to out/<tag>/<name>.json and the model edits that copy.
//
// Settings (environment): LLM_BASE_URL (default https://api.deepseek.com), LLM_MODEL (default
// deepseek-flash), LLM_API_KEY or the file named by LLM_KEY_FILE (default ~/.config/afitapp/deepseek.key),
// LLM_VISION=0 to never send images.
//
// The model can only: read files in the generator and the exercise text of the app's catalogue,
// write under out/<tag>/, and run bin/anim.js and tools/check.mjs. It cannot run a shell, and it
// cannot open the licensed pictures in catalogue/media/.
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const APP = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..')
const GEN = path.resolve(process.env.ANIM_GENERATOR || path.join(APP, '..', '3dAnimationGenerator'))
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d }
const ID = arg('id'), NAME = arg('name'), TITLE = arg('title'), TAG = arg('tag', 'llm_trial')
const DENY = new Set(String(arg('deny', '')).split(',').filter(Boolean))
const MAX_STEPS = +arg('max-steps', 60)
const REVISE = arg('revise-from'), FEEDBACK = arg('feedback', '')
if (!ID || !NAME || !TITLE) { console.error('usage: llm_author.mjs --id <catalogue id> --name <file stem> --title "<exercise>" [--tag t] [--deny a.json,b.json]'); process.exit(2) }

const BASE = (process.env.LLM_BASE_URL || 'https://api.deepseek.com').replace(/\/+$/, '')
const MODEL = process.env.LLM_MODEL || 'deepseek-flash'
const VISION = process.env.LLM_VISION !== '0'
const keyFile = process.env.LLM_KEY_FILE || path.join(os.homedir(), '.config', 'afitapp', 'deepseek.key')
const KEY = process.env.LLM_API_KEY || (fs.existsSync(keyFile) ? fs.readFileSync(keyFile, 'utf8').trim() : '')
if (!KEY) { console.error(`no API key: set LLM_API_KEY or put the key in ${keyFile}`); process.exit(2) }

const OUT_REL = `out/${TAG}`, FILE_REL = `${OUT_REL}/${NAME}.json`
fs.mkdirSync(path.join(GEN, OUT_REL, NAME), { recursive: true })
const LOG = path.join(GEN, OUT_REL, `${NAME}.log.jsonl`)
if (REVISE) fs.copyFileSync(path.resolve(REVISE), path.join(GEN, FILE_REL))
const log = o => fs.appendFileSync(LOG, JSON.stringify({ t: new Date().toISOString(), ...o }) + '\n')

// ---- what the model may touch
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
function imagePart(abs) {
  // Downscaled JPEG through the generator's Python (Pillow), so one sheet stays a small input.
  const py = path.join(GEN, '.venv', 'bin', 'python')
  const code = 'import sys,io,base64\nfrom PIL import Image\nim=Image.open(sys.argv[1]).convert("RGB")\nim.thumbnail((1024,1024))\nb=io.BytesIO(); im.save(b,"JPEG",quality=82)\nsys.stdout.write(base64.b64encode(b.getvalue()).decode())'
  const b64 = execFileSync(py, ['-I', '-c', code, abs], { encoding: 'utf8', maxBuffer: 32 << 20 })
  return { type: 'image_url', image_url: { url: 'data:image/jpeg;base64,' + b64 } }
}

const TOOLS = [
  { name: 'read_file', description: 'Read a text file. Paths are relative to the generator project root (docs/LLM_GUIDE.md, animations/squat.json, …). The exercise text of the catalogue is at catalogue_exercise.', parameters: { type: 'object', properties: { path: { type: 'string' } }, required: ['path'] } },
  { name: 'list_dir', description: 'List a folder of the generator project, e.g. animations.', parameters: { type: 'object', properties: { path: { type: 'string' } }, required: ['path'] } },
  { name: 'catalogue_exercise', description: 'The catalogue text (movement, steps, muscles) of the exercise you are authoring.', parameters: { type: 'object', properties: {} } },
  { name: 'write_file', description: `Write a file. Only under ${OUT_REL}/. Your animation goes to ${FILE_REL}.`, parameters: { type: 'object', properties: { path: { type: 'string' }, content: { type: 'string' } }, required: ['path', 'content'] } },
  { name: 'anim', description: 'Run `node bin/anim.js <args>`: describe, muscles [query], equipment <type>, validate <file> [--body json] [--view clothed], angles <file> --times 0,1.2, render <file> --times … --views side,iso --view clothed --size 420 --out <png under your out folder>.', parameters: { type: 'object', properties: { args: { type: 'array', items: { type: 'string' } } }, required: ['args'] } },
  { name: 'check', description: `Run \`node tools/check.mjs <file> --render <prefix>\`: validates on the four reference bodies and writes <prefix>.png (clothed: start, mid, end range) and <prefix>_anatomy.png. Use prefix ${OUT_REL}/${NAME}/sheet.`, parameters: { type: 'object', properties: { args: { type: 'array', items: { type: 'string' } } }, required: ['args'] } },
  { name: 'view_image', description: 'Look at a PNG you rendered (a review sheet). The picture arrives in the next message.', parameters: { type: 'object', properties: { path: { type: 'string' } }, required: ['path'] } },
].map(f => ({ type: 'function', function: f }))

const pendingImages = []
function callTool(name, a) {
  try {
    if (name === 'read_file') return clip(fs.readFileSync(readable(a.path), 'utf8'), 60000)
    if (name === 'list_dir') return fs.readdirSync(readable(a.path)).filter(f => !DENY.has(f)).join('\n')
    if (name === 'catalogue_exercise') return fs.readFileSync(path.join(EXERCISES, ID + '.json'), 'utf8')
    if (name === 'write_file') { const abs = writable(a.path); fs.mkdirSync(path.dirname(abs), { recursive: true }); fs.writeFileSync(abs, a.content); return `wrote ${a.path} (${a.content.length} characters)` }
    if (name === 'anim') return clip(runNode('bin/anim.js', a.args))
    if (name === 'check') return clip(runNode('tools/check.mjs', a.args))
    if (name === 'view_image') {
      const abs = readable(a.path)
      if (!/\.png$/i.test(abs) || !fs.existsSync(abs)) return 'no such PNG'
      if (!VISION) return 'images are not available to you in this run: judge from validate and angles output'
      pendingImages.push({ path: a.path, part: imagePart(abs) }); return 'the image follows in the next message'
    }
    return 'unknown tool'
  } catch (e) { return 'ERROR: ' + e.message }
}

const SYSTEM_NEW = `You are authoring one 3D exercise animation for an animation engine, as a JSON file. You work only through the tools you are given; there is no shell.

Exercise: "${TITLE}" (catalogue id ${ID}). Write the animation to ${FILE_REL}. It must contain "meta": {"opengym_id": "${ID}"}.

Start by reading docs/RULES.md (the rules, with the numbers a correct repetition hits and the reference animation to copy), then docs/LLM_GUIDE.md fully (the authoring manual), then docs/BATCH_BRIEF.md (process), then the catalogue text of the exercise, then two or three existing animations in animations/ that are closest in equipment or posture as examples of the format. Some files are off limits because this is a trial of what you produce on your own; the tools will tell you.

The loop: write the file, then run the check tool with args ["${FILE_REL}", "--render", "${OUT_REL}/${NAME}/sheet"]. It validates on four reference bodies and writes review sheets. ${VISION ? `After every meaningful edit, look at ${OUT_REL}/${NAME}/sheet.png with view_image and judge it: hands on the grips, feet or seat in contact, the path of the weight right for the exercise, posture right, nothing passing through the body or the equipment.` : 'You cannot see images in this run, so use the anim tool with "angles" to read the solved joint angles and effector positions and reason about the pose from numbers.'} Use the anim tool ("describe", "equipment", "muscles", "angles") when you need facts. Iterate until all four bodies print "valid, no warnings", the "advice" line prints "none", and the pose reads as the named exercise. "Valid" alone is not done. Stop after at most 12 check rounds even if it is not perfect.

When you are finished, reply without calling a tool: the final check output for the four bodies, how many check rounds you ran, what you saw and fixed, and the remaining flaws. Say plainly if it is not done.`

const SYSTEM_REVISE = `You are correcting an existing 3D exercise animation for an animation engine. It is a JSON file. You work only through the tools you are given; there is no shell.

Exercise: "${TITLE}" (catalogue id ${ID}). The animation is at ${FILE_REL}: edit that file (write the whole corrected file back to the same path). Keep "meta": {"opengym_id": "${ID}"}.

A reviewer watched it and asks for this change:
"""
${FEEDBACK}
"""

Start by reading docs/RULES.md, then docs/LLM_GUIDE.md fully (the authoring manual), then ${FILE_REL}, then the catalogue text of the exercise. Change what the reviewer asks for and nothing they did not ask about, unless the change needs it. If you believe the request cannot be met by the engine, get as close as you can and say so.

After every edit run the check tool with args ["${FILE_REL}", "--render", "${OUT_REL}/${NAME}/sheet"]. ${VISION ? `Look at ${OUT_REL}/${NAME}/sheet.png with view_image and judge whether the reviewer's point is fixed and nothing else broke.` : 'You cannot see images in this run, so use the anim tool with "angles" to check the pose from numbers.'} Use the anim tool ("describe", "equipment", "muscles", "angles") when you need facts. All four bodies must still print "valid, no warnings" and "advice" must print "none". Stop after at most 8 check rounds.

When you are finished, reply without calling a tool, in a few plain sentences a non-programmer can read: what you changed, whether the reviewer's point is fixed, the final check result, and anything that is still off.`
const SYSTEM = REVISE ? SYSTEM_REVISE : SYSTEM_NEW

const messages = [{ role: 'system', content: SYSTEM }, { role: 'user', content: 'Begin.' }]
const usage = { prompt_tokens: 0, completion_tokens: 0, cache_hit: 0, calls: 0 }
let checks = 0

async function chat() {
  for (let attempt = 0; ; attempt++) {
    const r = await fetch(BASE + '/chat/completions', {
      method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + KEY },
      body: JSON.stringify({ model: MODEL, messages, tools: TOOLS, temperature: 0.2, max_tokens: 8000 }),
      signal: AbortSignal.timeout(600000),
    })
    if (r.ok) return r.json()
    const body = (await r.text()).slice(0, 500)
    if ((r.status === 429 || r.status >= 500) && attempt < 4) { await new Promise(s => setTimeout(s, 4000 * 2 ** attempt)); continue }
    throw new Error(`API ${r.status}: ${body}`)
  }
}

let final = null, nudges = 0
for (let step = 1; step <= MAX_STEPS; step++) {
  const res = await chat()
  const u = res.usage || {}
  usage.calls++; usage.prompt_tokens += u.prompt_tokens || 0; usage.completion_tokens += u.completion_tokens || 0
  usage.cache_hit += u.prompt_cache_hit_tokens ?? u.prompt_tokens_details?.cached_tokens ?? 0
  const msg = res.choices[0].message
  messages.push({ role: 'assistant', content: msg.content || '', ...(msg.tool_calls ? { tool_calls: msg.tool_calls } : {}), ...(msg.reasoning_content ? { reasoning_content: msg.reasoning_content } : {}) })
  log({ step, content: msg.content, calls: (msg.tool_calls || []).map(c => [c.function.name, c.function.arguments.slice(0, 300)]), usage: u })
  if (!msg.tool_calls?.length) {
    // An empty reply is not a report: some models stop like this in the middle of the work.
    if (!(msg.content || '').trim() && nudges++ < 3) { messages.push({ role: 'user', content: 'Your reply was empty. Carry on with the tools: read what you still need, make the change, run the check. When the work is done, write your report.' }); continue }
    final = msg.content || ''; break
  }
  for (const c of msg.tool_calls) {
    let a = {}; try { a = JSON.parse(c.function.arguments || '{}') } catch { a = null }
    if (c.function.name === 'check') checks++
    const out = a === null ? 'ERROR: the arguments were not valid JSON' : callTool(c.function.name, a)
    messages.push({ role: 'tool', tool_call_id: c.id, content: String(out) })
    process.stderr.write(`[${step}] ${c.function.name} ${String(c.function.arguments).slice(0, 90).replace(/\s+/g, ' ')}\n`)
  }
  if (pendingImages.length) {
    // Tool results are text only, so the pictures go in a user message. Older pictures are dropped
    // from the history to keep the conversation small.
    for (const m of messages) if (Array.isArray(m.content)) m.content = '[an earlier image, removed]'
    messages.push({ role: 'user', content: [{ type: 'text', text: 'Image(s): ' + pendingImages.map(p => p.path).join(', ') }, ...pendingImages.map(p => p.part)] })
    pendingImages.length = 0
  }
  if (checks > 14) messages.push({ role: 'user', content: 'You have used your check rounds. Finish now with your report, without calling a tool.' })
}
const summary = { model: MODEL, exercise: NAME, ...(REVISE ? { revised: true } : {}), file: FILE_REL, exists: fs.existsSync(path.join(GEN, FILE_REL)), check_rounds: checks, ...usage, finished: final !== null }
log({ summary, final })
console.log(JSON.stringify(summary))
console.log('\n--- model report ---\n' + (final ?? '(stopped at the step limit without a report)'))
