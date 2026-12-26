#!/usr/bin/env node
// Asks a model for the facts about one catalogue exercise that an app filters on: the tools it
// needs, position, movement pattern, working muscles, difficulty and an energy estimate. The model
// reads the catalogue's own text for the exercise (and, when there is one, what our animation
// uses) and answers in JSON; this checks the answer and writes <generator>/exercise_meta/<id>.json.
//
//   node llm_meta.mjs --id 0043 [--anim path/to/animation.json]
//
// Same settings as llm_author.mjs: LLM_BASE_URL, LLM_MODEL, LLM_API_KEY (or LLM_KEY_FILE).
// One short request per exercise, no tools, no images.
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'
import { fileURLToPath } from 'node:url'

const APP = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..')
const GEN = path.resolve(process.env.ANIM_GENERATOR || path.join(APP, '..', '3dAnimationGenerator'))
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d }
const ID = arg('id'); if (!/^\d{4,5}$/.test(ID || '')) { console.error('usage: llm_meta.mjs --id <catalogue id>'); process.exit(2) }
const BASE = (process.env.LLM_BASE_URL || 'https://api.deepseek.com').replace(/\/+$/, ''), MODEL = process.env.LLM_MODEL || 'deepseek-flash'
const keyFile = process.env.LLM_KEY_FILE || path.join(os.homedir(), '.config', 'afitapp', 'deepseek.key')
const KEY = process.env.LLM_API_KEY || (fs.existsSync(keyFile) ? fs.readFileSync(keyFile, 'utf8').trim() : '')
if (!KEY) { console.error('no API key'); process.exit(2) }
const ex = JSON.parse(fs.readFileSync(path.join(APP, 'catalogue', 'exercises', ID + '.json'), 'utf8'))
const animFile = arg('anim'), anim = animFile && fs.existsSync(animFile) ? JSON.parse(fs.readFileSync(animFile, 'utf8')) : null
const OUT = path.join(GEN, 'exercise_meta'); fs.mkdirSync(OUT, { recursive: true })

const ENUM = {
  position: ['standing', 'seated', 'kneeling', 'lying on the back', 'lying face down', 'lying on the side', 'hanging', 'on hands and feet', 'bent over', 'moving'],
  pattern: ['push', 'pull', 'squat', 'hinge', 'lunge', 'carry', 'rotation', 'core', 'isolation', 'cardio', 'stretch', 'jump'],
  mechanics: ['compound', 'isolation'], force: ['push', 'pull', 'static', 'mixed'], sides: ['both together', 'one side at a time', 'alternating'],
  difficulty: ['beginner', 'intermediate', 'advanced'], intensity: ['light', 'moderate', 'vigorous'],
}
const SYSTEM = `You describe gym exercises for a fitness app's filters. You are given one exercise from a catalogue (name, equipment, body part, target, steps). Answer with one JSON object and nothing else, with exactly these fields:

{
 "tools": ["…"],                // TOOLS the exercise needs: small things a person picks up, holds, wears, or stands, sits or lies on, and can carry away (dumbbell, barbell, kettlebell, weight plate, resistance band, medicine ball, pilates ball, stability ball, balance board, ab wheel, jump rope, foam roller). [] when none.
 "equipment": ["…"],            // EQUIPMENT the exercise needs: furniture and machines that stay where they are (bench, squat rack, pull-up bar, dip bars, cable machine, any weight machine, treadmill, walking pad, exercise bike, rowing machine). [] when none.
 "tools_optional": ["…"],       // things that help but are not needed (a mat for floor work, straps, a belt). May be [].
 "extra_hand_needed": true|false, // true when a second person is needed to do it at all, or to do it safely
 "extra_hand": "…",             // what that person does, in a few words ("spotter behind the bar", "partner holds the feet", "partner throws the ball"). "" when nobody is needed.
 "bodyweight_only": true|false, // true when tools and equipment are both empty
 "home_friendly": true|false,   // doable at home with no gym machine: bodyweight, dumbbells, kettlebell, bands, a bench or a mat count as home
 "position": one of ${JSON.stringify(ENUM.position)},
 "pattern": one of ${JSON.stringify(ENUM.pattern)},
 "mechanics": one of ${JSON.stringify(ENUM.mechanics)},   // compound = more than one joint does the work
 "force": one of ${JSON.stringify(ENUM.force)},
 "sides": one of ${JSON.stringify(ENUM.sides)},
 "muscles_primary": ["…"], "muscles_secondary": ["…"], "muscles_stabilizers": ["…"],   // plain anatomical or gym names, lowercase
 "difficulty": one of ${JSON.stringify(ENUM.difficulty)},
 "intensity": one of ${JSON.stringify(ENUM.intensity)},
 "met": number,                 // metabolic equivalent while doing it, see the table
 "summary": "one plain sentence on what the exercise is"
}

Tool names: lowercase singular nouns. Use these when they fit: barbell, ez bar, dumbbell, kettlebell, weight plate, flat bench, incline bench, decline bench, squat rack, smith machine, cable machine, lat pulldown machine, seated row machine, leg press machine, leg extension machine, leg curl machine, chest press machine, shoulder press machine, pec deck machine, calf raise machine, hyperextension bench, preacher bench, pull-up bar, dip bars, resistance band, medicine ball, stability ball, bosu ball, ab wheel, foam roller, plyo box, jump rope, suspension trainer, battle rope, sled, treadmill, exercise bike, rowing machine, elliptical, stair climber, exercise mat. Otherwise a short lowercase noun of your own. Name the tool the steps describe even when the catalogue's equipment field says only "body weight" (a "45° side bend" on a hyperextension bench needs that bench). A weight held in each hand is one entry, "dumbbell". A barbell is a tool; the bench it is pressed from and the rack it sits in are equipment. A spotter is wanted for heavy barbell work over the face or on the back taken to the limit (bench press, squat); do not ask for one otherwise.

MET (energy cost, 1 = sitting still). Pick the nearest and adjust a little for the exercise:
stretching 2.3 · light floor or machine isolation work 2.8 · resistance training, moderate effort 3.5 · calisthenics, moderate (push-ups, sit-ups, lunges) 3.8 · circuit or heavy compound lifts, vigorous 6.0 · calisthenics, vigorous (burpees, jumping) 8.0 · kettlebell swings 9.8 · running 9.8 · rowing machine vigorous 8.5 · stationary bike moderate 6.8 · jump rope 11.0.

Base everything on the exercise as described. Do not invent equipment the steps do not need.`
const user = JSON.stringify({ id: ID, name: ex.name, equipment: ex.equipment, bodyPart: ex.bodyPart, target: ex.target, secondaryMuscles: ex.secondaryMuscles, category: ex.category, description: ex.description, instructions: ex.instructions,
  ...(anim ? { our_animation_uses: { equipment: (anim.equipment || []).map(e => e.type), muscles: anim.muscles } } : {}) })

async function ask() {
  for (let attempt = 0; ; attempt++) {
    const r = await fetch(BASE + '/chat/completions', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + KEY },
      body: JSON.stringify({ model: MODEL, messages: [{ role: 'system', content: SYSTEM }, { role: 'user', content: user }], temperature: 0, max_tokens: 2500, response_format: { type: 'json_object' } }), signal: AbortSignal.timeout(120000) })
    if (r.ok) return r.json()
    if ((r.status === 429 || r.status >= 500) && attempt < 4) { await new Promise(s => setTimeout(s, 3000 * 2 ** attempt)); continue }
    throw new Error(`API ${r.status}: ${(await r.text()).slice(0, 300)}`)
  }
}
const names = v => (Array.isArray(v) ? [...new Set(v.map(s => String(s).toLowerCase().trim().slice(0, 40)).filter(Boolean))].slice(0, 12) : [])
const pick = (v, k) => (ENUM[k].includes(v) ? v : null)

const res = await ask(), u = res.usage || {}
let m; try { m = JSON.parse(res.choices[0].message.content) } catch { m = null }
const problems = []
let meta = null
if (!m || typeof m !== 'object') problems.push('the answer was not JSON')
else {
  const hand = names(m.tools), fixed = names(m.equipment).filter(t => !hand.includes(t)), tools = [...hand, ...fixed]
  const helper = String(m.extra_hand || '').trim().slice(0, 120)
  meta = { v: 2, id: ID, name: ex.name,
    tool_needed: hand.length > 0, tools: hand, equipment_needed: fixed.length > 0, equipment: fixed,
    extra_hand_needed: !!m.extra_hand_needed && helper.length > 0, extra_hand: m.extra_hand_needed ? helper : '',
    tools_required: tools, tools_optional: names(m.tools_optional).filter(t => !tools.includes(t)), bodyweight_only: tools.length === 0, home_friendly: !!m.home_friendly,
    position: pick(m.position, 'position'), pattern: pick(m.pattern, 'pattern'), mechanics: pick(m.mechanics, 'mechanics'), force: pick(m.force, 'force'), sides: pick(m.sides, 'sides'),
    muscles_primary: names(m.muscles_primary), muscles_secondary: names(m.muscles_secondary), muscles_stabilizers: names(m.muscles_stabilizers),
    difficulty: pick(m.difficulty, 'difficulty'), intensity: pick(m.intensity, 'intensity'),
    met: Number.isFinite(+m.met) && +m.met >= 1 && +m.met <= 18 ? Math.round(+m.met * 10) / 10 : null,
    summary: String(m.summary || '').slice(0, 300),
    // energy: kcal per minute = met x 3.5 x body weight in kg / 200. An estimate from published activity tables, not a measurement.
    catalogue: { equipment: ex.equipment, bodyPart: ex.bodyPart, target: ex.target }, source: { model: MODEL, at: new Date().toISOString() } }
  for (const k of ['position', 'pattern', 'mechanics', 'force', 'sides', 'difficulty', 'intensity', 'met']) if (meta[k] == null) problems.push(`${k}: "${m[k]}" is not one of the allowed values`)
  if (!meta.muscles_primary.length) problems.push('no primary muscle')
}
const ok = !!meta && problems.length <= 2          // a field or two the model fumbled stays empty; more than that is not an answer
if (ok) fs.writeFileSync(path.join(OUT, ID + '.json'), JSON.stringify(meta, null, 1) + '\n')
console.log(JSON.stringify({ model: MODEL, exercise: ID, meta: true, exists: ok, finished: ok && !problems.length, check_rounds: 0, prompt_tokens: u.prompt_tokens || 0, completion_tokens: u.completion_tokens || 0, cache_hit: u.prompt_cache_hit_tokens ?? u.prompt_tokens_details?.cached_tokens ?? 0 }))
console.log('\n--- model report ---\n' + (ok ? `${meta.summary}\nTools: ${meta.tools.join(', ') || 'none'}. Equipment: ${meta.equipment.join(', ') || 'none'}. Extra hand: ${meta.extra_hand || 'no'}. Position: ${meta.position}. Pattern: ${meta.pattern}. MET ${meta.met}.` : 'Not usable.') + (problems.length ? '\nProblems: ' + problems.join('; ') : ''))
