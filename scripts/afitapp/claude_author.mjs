#!/usr/bin/env node
// The same job as llm_author.mjs (author one exercise animation, or correct an existing one), done
// by Claude Code running headless on this machine's Claude subscription instead of a pay-per-token
// API. Same command line, same summary line on stdout, so the studio treats both alike.
//
//   CLAUDE_MODEL=haiku node claude_author.mjs --id 0294 --name dumbbell_curl_0294 --title "dumbbell curl" --tag candidates
//        [--revise-from file.json --feedback "…"] [--deny a.json,b.json] [--max-steps 80]
//
// Claude Code is given only what the job needs: it may read and write files, and run the two engine
// tools (bin/anim.js, tools/check.mjs). Web access and sub-agents are off, and the licensed
// reference pictures are denied by rule.
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const APP = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..')
const GEN = path.resolve(process.env.ANIM_GENERATOR || path.join(APP, '..', '3dAnimationGenerator'))
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d }
const ID = arg('id'), NAME = arg('name'), TITLE = arg('title'), TAG = arg('tag', 'candidates')
const DENY = String(arg('deny', '')).split(',').filter(Boolean), REVISE = arg('revise-from'), FEEDBACK = arg('feedback', '')
const MODEL = process.env.CLAUDE_MODEL || 'haiku', TURNS = String(Math.max(20, +arg('max-steps', 80)))
if (!ID || !NAME || !TITLE) { console.error('usage: claude_author.mjs --id <id> --name <file stem> --title "<exercise>" [--tag t]'); process.exit(2) }
const OUT_REL = `out/${TAG}`, FILE_REL = `${OUT_REL}/${NAME}.json`
fs.mkdirSync(path.join(GEN, OUT_REL, NAME), { recursive: true })
if (REVISE) fs.copyFileSync(path.resolve(REVISE), path.join(GEN, FILE_REL))
const exFile = path.join(APP, 'catalogue', 'exercises', ID + '.json')
const catalogue = fs.existsSync(exFile) ? fs.readFileSync(exFile, 'utf8') : '(no catalogue text)'

const rules = `Rules for this job:
- Work in the current folder (the animation generator). Run only these two commands: \`node bin/anim.js …\` and \`node tools/check.mjs …\`. No other shell commands.
- Write only under ${OUT_REL}/. Do not edit src/, bin/, tools/, docs/, animations/ or catalogue/.
- Do not open any picture or video of the exercise from outside this project. Work from the catalogue text below and from your own renders.${DENY.length ? `\n- Do not read these files, this is a test of what you produce on your own: ${DENY.map(d => 'animations/' + d).join(', ')}.` : ''}
- The loop: write the file, run \`node tools/check.mjs ${FILE_REL} --render ${OUT_REL}/${NAME}/sheet\`, then LOOK at ${OUT_REL}/${NAME}/sheet.png with the Read tool and judge it (hands on the grips, feet or seat in contact, the path of the weight, posture, nothing passing through the body or the equipment). All four bodies must print "valid, no warnings" and the "advice" line must print "none". "Valid" alone is not done.
- Stop after at most 12 check rounds, even if it is not perfect.
- End with a short report in plain sentences: the final check output for the four bodies, how many check rounds you ran, what you saw and fixed, what is still off. Say plainly if it is not done.

Catalogue text of the exercise (id ${ID}):
${catalogue}`
const prompt = REVISE
  ? `You are correcting an existing 3D exercise animation for an animation engine. It is a JSON file.

Exercise: "${TITLE}" (catalogue id ${ID}). The animation is at ${FILE_REL}: edit that file. Keep "meta": {"opengym_id": "${ID}"}.

A reviewer asks for this:
"""
${FEEDBACK}
"""

Read docs/RULES.md first, then docs/LLM_GUIDE.md fully, then ${FILE_REL}. Change what is asked and nothing else, unless the change needs it. If the engine cannot do what is asked, get as close as you can and say so.

${rules}`
  : `You are authoring one 3D exercise animation for an animation engine, as a JSON file.

Exercise: "${TITLE}" (catalogue id ${ID}). Write the animation to ${FILE_REL}. It must contain "meta": {"opengym_id": "${ID}"}.

Read docs/RULES.md first (the rules, the numbers a correct repetition hits, and in section 2 the reference animation to copy), then docs/LLM_GUIDE.md fully (the authoring manual), then docs/BATCH_BRIEF.md, then the reference animation and one or two more in animations/ that are closest in equipment or posture.

${rules}`

const media = path.join(os.homedir(), 'projects', 'afitapp-reference-media')
const settings = JSON.stringify({ permissions: { deny: [`Read(/${media}/**)`, `Read(/${path.join(APP, 'catalogue', 'media')}/**)`, ...DENY.map(d => `Read(/${path.join(GEN, 'animations', d)})`)] } })
const r = spawnSync('claude', ['-p', prompt, '--model', MODEL, '--output-format', 'json', '--max-turns', TURNS,
  '--allowedTools', 'Read', 'Write', 'Edit', 'Glob', 'Grep', 'Bash(node bin/anim.js:*)', 'Bash(node tools/check.mjs:*)',
  '--disallowedTools', 'WebFetch', 'WebSearch', 'Agent', 'Task', '--settings', settings],
  { cwd: GEN, encoding: 'utf8', maxBuffer: 64 << 20, timeout: 45 * 60000, env: { ...process.env, PATH: `${path.join(os.homedir(), '.local', 'bin')}:${process.env.PATH}` } })
let res = null; try { res = JSON.parse(r.stdout) } catch { /* not JSON: the CLI failed before answering */ }
if (!res) { console.error((r.stderr || r.stdout || 'claude did not answer').trim().split('\n').pop()); process.exit(1) }
const u = res.usage || {}, exists = fs.existsSync(path.join(GEN, FILE_REL))
const failed = !!res.is_error
console.log(JSON.stringify({ model: 'claude-' + MODEL, exercise: NAME, ...(REVISE ? { revised: true } : {}), file: FILE_REL, exists: exists && !failed, check_rounds: null,
  prompt_tokens: (u.input_tokens || 0) + (u.cache_creation_input_tokens || 0) + (u.cache_read_input_tokens || 0), completion_tokens: u.output_tokens || 0, cache_hit: u.cache_read_input_tokens || 0,
  cost_usd: res.total_cost_usd ?? null, turns: res.num_turns ?? null, finished: !failed && res.subtype === 'success' }))
console.log('\n--- model report ---\n' + String(res.result || (failed ? 'Claude Code ended with an error: ' + (res.subtype || '') : '')).trim())
