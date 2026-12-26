// Ankle weights: which ones a gym has.
//
// They are on the gear checklist as their own piece (lib/gear.js), apart from `weighted`, the
// vests and dip belts a body-weight exercise is loaded with: a gym with a pair of 1 kg ankle cuffs
// has no 20 kg vest. Like the dumbbells, what matters is the weights there are, so the tile opens
// a list of them. They are sold in kilograms or in pounds (a 5 lb pair is not a round number of
// kilograms), so the list is kept per unit and a gym says each in the unit it was ticked in:
//
//   ankleWeights: { kg: [0.5, 1, 2] }
//
// A field of the profile like the band strengths (lib/bands.js): it syncs with the entry and a
// shared gym carries it in its inventory as `ankle` (lib/shared-gyms.js, api/gyms.js).

/** The gear id. */
export const ANKLE = 'ankle weight'
/** The weights they are usually sold in, per unit. */
export const ANKLE_PRESETS = { kg: [0.5, 1, 1.5, 2, 2.5, 3, 4, 5], lb: [1, 2, 2.5, 3, 5, 7.5, 10] }
/** The heaviest a cuff can be, per unit, and the most weights one list keeps. */
export const ANKLE_MAX = { kg: 25, lb: 55 }
const MAX_SIZES = 20
const UNITS = ['kg', 'lb']

const isMap = v => !!v && typeof v === 'object' && !Array.isArray(v)
const tidy = w => Math.round(w * 1000) / 1000

/** One unit's list made safe: positive weights up to the most a cuff can be, each once, lightest first. */
export function cleanList(v, unit = 'kg') {
  const max = ANKLE_MAX[unit === 'lb' ? 'lb' : 'kg']
  const out = new Set()
  for (const x of Array.isArray(v) ? v : []) {
    const n = typeof x === 'number' || typeof x === 'string' ? Number(x) : NaN
    if (Number.isFinite(n) && n > 0 && n <= max) out.add(tidy(n))
  }
  return [...out].sort((a, b) => a - b).slice(0, MAX_SIZES)
}

/** A stored `ankleWeights` map made safe: { kg?: [...], lb?: [...] }, or null when it lists none. */
export function cleanAnkle(v) {
  const out = {}
  for (const u of UNITS) {
    const ws = cleanList(isMap(v) && Object.hasOwn(v, u) ? v[u] : null, u)
    if (ws.length) out[u] = ws
  }
  return Object.keys(out).length ? out : null
}

/**
 * The weights in `unit`: → [unit, weights]. With `fallback`, a gym that lists them only in the
 * other unit shows that list in its own unit, rather than looking like it has none.
 */
export function ankleOf(v, unit = 'kg', fallback = true) {
  const u = unit === 'lb' ? 'lb' : 'kg', other = u === 'kg' ? 'lb' : 'kg'
  const m = cleanAnkle(v) || {}
  if (m[u] || !fallback || !m[other]) return [u, m[u] || []]
  return [other, m[other]]
}

/** The map with the list of one unit replaced. A new, clean map ({} when nothing is left). */
export function withAnkle(v, unit, weights) {
  const u = unit === 'lb' ? 'lb' : 'kg'
  return cleanAnkle({ ...(isMap(v) ? v : {}), [u]: weights }) || {}
}

/** The weights the designer offers in `unit`: the usual ones and any the gym has besides. */
export const ankleChoices = (unit, have = []) => cleanList([...ANKLE_PRESETS[unit === 'lb' ? 'lb' : 'kg'], ...have], unit)
