// Gear: what a gym has, piece by piece, and what each exercise needs of it.
//
// An equipment profile used to say only what the catalogue's `equipment` field can say: "barbell",
// "cable", "leverage machine", plus a bench and a pull-up bar read off the exercise name
// (lib/equipment.js). That cannot tell a flat bench from an incline one, knows no squat rack, no
// dip bars and no preacher bench, and takes every machine for the same machine. A room with two
// dumbbells and a flat bench was offered the incline press and the preacher curl.
//
// So there are two things here:
//   - GEAR, the list a gym is ticked from: every equipment value the catalogue uses (the ids a
//     profile has always stored, so an old profile's list is a gear list already) plus the finer
//     pieces above. One list, kept in the profile's `equipment` as before.
//   - GEAR_NEEDS (gear-data.js, generated): for each exercise the pieces it needs, taken from the
//     exercise details a model wrote for it (scripts/afitapp/llm_meta.mjs: `tools`, the things you
//     pick up, and `equipment`, the things that stay where they are) and brought onto GEAR's ids
//     by scripts/afitapp/build_gear.mjs with the tables below.
//
// An exercise that has needs is offered when the gym has every one of them (gearAvailable). One
// that has none yet (the details are written a batch at a time) is judged as it always was, by the
// catalogue's equipment value. Only a profile saved with the gear checklist (`gearV`) is read this
// way: an older one keeps the exercises it showed until it is saved again.
//
// No imports of the app here: the build script loads this file in plain node.
import { GEAR_NEEDS } from './gear-data.js'

/** The version a profile saved with this checklist carries (`gearV`). */
export const GEAR_V = 1

// The checklist, group by group, most common first inside each. Ids marked in COARSE below are the
// catalogue's own equipment values; the rest came with this file.
export const GEAR_GROUPS = [
  ['Free weights', ['dumbbell', 'barbell', 'olympic barbell', 'ez barbell', 'trap bar', 'kettlebell', 'weight plate', 'weighted', 'weight vest', 'dip belt', 'ankle weight', 'sandbag', 'landmine', 'clubbell', 'macebell']],
  ['Benches and racks', ['flat bench', 'incline bench', 'decline bench', 'squat rack', 'preacher bench', 'hyperextension bench', 'glute-ham raise machine']],
  ['Bars and stations', ['pull-up bar', 'dip bars', "captain's chair", 'suspension trainer', 'gymnastic rings', 'plyo box', 'rope', 'push sled', 'assisted']],
  ['Machines', ['cable', 'cable crossover', 'smith machine', 'leverage machine', 'sled machine', 'hack squat machine', 'lat pulldown machine', 'seated row machine', 'chest press machine', 'shoulder press machine', 'pec deck machine', 'leg press machine', 'leg extension machine', 'leg curl machine', 'calf raise machine', 'hip abduction machine']],
  ['Cardio', ['treadmill', 'stationary bike', 'rowing machine', 'elliptical machine', 'stepmill machine', 'skierg machine', 'upper body ergometer', 'jump rope']],
  ['Small kit', ['band', 'resistance band', 'stability ball', 'medicine ball', 'bosu ball', 'roller', 'massage ball', 'wheel roller', 'sliders', 'exercise mat', 'tire', 'hammer']],
]
export const GEAR = GEAR_GROUPS.flatMap(([, ids]) => ids)
const KNOWN = new Set(GEAR)

// The three benches stand for the one "bench" every older reader knows (lib/equipment.js
// ACCESSORIES): ticking any of them stores `bench` too, so an exercise without needs of its own, an
// older app and the Coach still see that this gym has a bench.
export const BENCHES = ['flat bench', 'incline bench', 'decline bench']
const IMPLIES = { 'flat bench': ['bench'], 'incline bench': ['bench'], 'decline bench': ['bench'] }

// What else does for a need. A gym that ticks "leverage machine" has machines in general, as that
// tick has always meant; a cable station pulls down and rows; a hack sled presses legs.
const MACHINES = ['leverage machine']
export const ANY_OF = {
  barbell: ['olympic barbell'], 'olympic barbell': ['barbell'],
  band: ['resistance band'], 'resistance band': ['band'],
  // A gym ticked before ankle weights had a tile of their own said so with "weighted".
  'ankle weight': ['weighted'],
  'lat pulldown machine': ['cable', ...MACHINES], 'seated row machine': ['cable', ...MACHINES],
  'chest press machine': MACHINES, 'shoulder press machine': MACHINES, 'pec deck machine': MACHINES,
  'leg press machine': ['sled machine', ...MACHINES], 'leg extension machine': MACHINES, 'leg curl machine': MACHINES,
  'calf raise machine': MACHINES,
  // The finer pieces: a gym ticked before they had tiles of their own said so with the broader one.
  'cable crossover': ['cable'], cable: ['cable crossover'],
  'hack squat machine': ['sled machine', ...MACHINES], 'hip abduction machine': MACHINES,
  'glute-ham raise machine': ['hyperextension bench'], "captain's chair": ['dip bars'],
  'weight vest': ['weighted'], 'dip belt': ['weighted'], weighted: ['weight vest', 'dip belt'],
}

// What the details call a thing, and the gear id it is here. null: not a thing to own a gym for (a
// wall, a chair, a towel), or a handle that hangs on the cable machine the exercise needs anyway.
// A name in neither this table nor GEAR is reported by the build script and asks for nothing.
export const GEAR_ALIASES = {
  'ez bar': 'ez barbell', 'ez curl bar': 'ez barbell', 'hex bar': 'trap bar',
  'cable machine': 'cable', 'cable station': 'cable', 'cable crossover machine': 'cable crossover', 'dual cable machine': 'cable crossover', 'functional trainer': 'cable crossover', 'cable pulley machine': 'cable',
  bench: 'flat bench', 'adjustable bench': 'incline bench', 'weight bench': 'flat bench',
  'power rack': 'squat rack', rack: 'squat rack', 'barbell rack': 'squat rack',
  'chin-up bar': 'pull-up bar', 'pull up bar': 'pull-up bar',
  'dip station': 'dip bars', 'parallel bars': 'dip bars', 'dip bar': 'dip bars', 'captains chair': "captain's chair", 'vertical knee raise station': "captain's chair", 'power tower': "captain's chair",
  rings: 'gymnastic rings', 'trx': 'suspension trainer', 'suspension straps': 'suspension trainer',
  step: 'plyo box', 'step platform': 'plyo box', box: 'plyo box', 'aerobic step': 'plyo box',
  'battle rope': 'rope', 'battle ropes': 'rope', 'battling rope': 'rope',
  'landmine attachment': 'landmine',
  sled: 'push sled', 'prowler sled': 'push sled', prowler: 'push sled', 'hip adduction machine': 'hip abduction machine', 'hip abductor machine': 'hip abduction machine', 'hip adductor machine': 'hip abduction machine',
  'glute ham raise machine': 'glute-ham raise machine', 'glute ham developer': 'glute-ham raise machine', 'roman chair': 'hyperextension bench', 'back extension bench': 'hyperextension bench',
  'exercise bike': 'stationary bike', 'spin bike': 'stationary bike', elliptical: 'elliptical machine', 'stair climber': 'stepmill machine',
  rower: 'rowing machine', 'ski erg': 'skierg machine',
  'ab wheel': 'wheel roller', 'ab roller': 'wheel roller', 'foam roller': 'roller',
  'tennis ball': 'massage ball', 'lacrosse ball': 'massage ball',
  'exercise ball': 'stability ball', 'swiss ball': 'stability ball', 'pilates ball': 'stability ball',
  'sledgehammer': 'hammer', 'sledge hammer': 'hammer', 'weighted vest': 'weight vest', 'weight belt': 'dip belt', 'ankle weights': 'ankle weight', 'ankle cuff weights': 'ankle weight',
  // Handles and attachments of the cable machine, and what is in every room.
  'rope attachment': null, 'cable rope attachment': null, 'rope handle': null, 'straight bar': null, 'v-bar': null, 'v-bar attachment': null,
  'd-handle': null, 'stirrup handle': null, 'cable handle': null, handle: null, 'ankle strap': null, 'ankle cuff': null, 'lat bar': null,
  'exercise mat': null, mat: null, towel: null, wall: null, chair: null, 'vertical pole': null, 'arm blaster': null, 'slide board': 'sliders', 'gliding discs': 'sliders',
  'body weight': null,
}

/** The gear id a name from the exercise details stands for, null when it asks for nothing, undefined when unknown. */
export function gearIdOf(name) {
  const n = String(name || '').toLowerCase().trim()
  // The table first: a mat is on the checklist (a gym counts its mats) and still asks for
  // nothing, so no floor exercise is ever withheld for want of one.
  if (Object.hasOwn(GEAR_ALIASES, n)) return GEAR_ALIASES[n]
  return KNOWN.has(n) ? n : undefined
}

/**
 * The needs of one exercise, from what its details list (`names`: tools and equipment together)
 * and the catalogue's own equipment value (`eq`). A press bench holds its own bar, so a bench in
 * the list takes the squat rack out of it, and a "rope" beside a cable machine is the handle on
 * the cable, not the battle rope this list calls so. Details that name nothing we know fall back
 * on the catalogue's value, so a dumbbell exercise never comes out as needing nothing.
 * → { needs: [gear id…], unknown: [name…] }
 */
export function needsFrom(names, eq) {
  const needs = [], unknown = []
  for (const name of Array.isArray(names) ? names : []) {
    const id = gearIdOf(name)
    if (id === undefined) unknown.push(String(name))
    else if (id && !needs.includes(id)) needs.push(id)
  }
  const drop = new Set()
  if (needs.some(n => BENCHES.includes(n))) drop.add('squat rack')
  if (needs.includes('cable')) drop.add('rope')
  const out = needs.filter(n => !drop.has(n))
  if (!out.length && KNOWN.has(eq)) out.push(eq)
  return { needs: out, unknown }
}

/** What exercise `ex` needs, or null when its details are not written yet (or it is the user's own). */
export function gearNeeds(ex, table = GEAR_NEEDS) {
  if (!ex || ex.custom || !Object.hasOwn(table, ex.id)) return null
  return table[ex.id]
}

/** Whether a gym that has `have` covers every one of `needs`. */
export function gearAvailable(have, needs) {
  const own = have instanceof Set ? have : new Set(have || [])
  return (needs || []).every(n => own.has(n) || (ANY_OF[n] || []).some(a => own.has(a)))
}

/**
 * The list a profile stores for what was ticked: the ticks, what they stand for (a bench), and
 * whatever the profile held that this checklist does not show (an older app's value), in a
 * stable order.
 */
export function storedGear(ticked, before = []) {
  const out = new Set()
  for (const id of GEAR) if (ticked.has ? ticked.has(id) : ticked.includes(id)) out.add(id)
  for (const id of [...out]) for (const also of IMPLIES[id] || []) out.add(also)
  const implied = new Set(Object.values(IMPLIES).flat())
  for (const id of before || []) if (!KNOWN.has(id) && !implied.has(id)) out.add(id)
  return [...out]
}

/**
 * What the checklist shows ticked for a stored list. A profile from before the benches were three
 * (`fine` false) has "bench" and means any bench: all three come up ticked.
 */
export function tickedGear(equipment, fine) {
  const have = new Set(equipment || [])
  const out = new Set(GEAR.filter(id => have.has(id)))
  if (!fine && have.has('bench')) for (const b of BENCHES) out.add(b)
  return out
}

/** A stored list, group by group, for showing what a gym has: [[group title, [id…]]…], empty groups left out. */
export function gearByGroup(equipment) {
  const have = new Set(equipment || [])
  return GEAR_GROUPS.map(([title, ids]) => [title, ids.filter(id => have.has(id))]).filter(([, ids]) => ids.length)
}
