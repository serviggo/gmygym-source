// Designing a gym (views/GymDesign.jsx): what a place has, piece by piece, with how many of each
// and, for the weights, which sizes.
//
// A gym is still an equipment profile (lib/equipment.js, lib/gym-inventory.js). Its `equipment`
// list keeps saying which kinds of gear are there, which is what the library, the picker and the
// Coach read. The designer adds to it:
//
//   gearQty: { treadmill: 6, 'flat bench': 3 }   how many, for a piece there is more than one of
//
// and edits the two size lists a gym has always had, through their own helpers so every reader
// keeps working: the dumbbells (lib/dumbbells.js, which bells there are) and the plates
// (lib/plates.js, pairs per size). Both are kept per unit and belong to the gym: the active gym's
// are the top-level S.dumbbells / S.plates, any other gym's are fields of its profile
// (lib/gym-inventory.js says why).
//
// The bands open a list too, of strengths and their colours (lib/bands.js), and so do the ankle
// weights, of weights (lib/ankle-weights.js). Neither has an older home, so each is a field of
// the profile like the counts:
//
//   bands: { band: { light: 'red', medium: 'blue' }, 'resistance band': { heavy: 'purple' } }
//   ankleWeights: { kg: [1, 2] }
//
// The page works on a draft (draftOf) and writes it in one go (applyDraft), so leaving without
// saving changes nothing. Everything here is pure.
import { MEDIA_ROOT } from './media-url.js'
import { GEAR, storedGear, tickedGear, GEAR_V } from './gear.js'
import { ACC_V, newProfile, profileEquipment, readsGear } from './equipment.js'
import { GEAR_MEDIA } from './gear-media-data.js'
import { BAND_KINDS, cleanBands, withBands } from './bands.js'
import { ANKLE, cleanAnkle } from './ankle-weights.js'

/** The most of one piece a gym counts. */
export const MAX_COUNT = 99
/** The gear whose tile opens a list of sizes, and the inventory that list is. */
export const SIZED = { dumbbell: 'dumbbells', 'weight plate': 'plates', ...Object.fromEntries(BAND_KINDS.map(k => [k, 'bands'])), [ANKLE]: 'ankleWeights' }

const isMap = v => !!v && typeof v === 'object' && !Array.isArray(v)
const clone = v => JSON.parse(JSON.stringify(v))
const whole = n => Math.max(0, Math.min(MAX_COUNT, Math.round(Number(n) || 0)))

/** How many of each piece profile `p` has: { id: n } for the pieces it has, one unless it says more. */
export function gearCounts(p) {
  const out = {}
  if (!p) return out
  const qty = isMap(p.gearQty) ? p.gearQty : {}
  for (const id of tickedGear(profileEquipment(p), readsGear(p))) out[id] = Math.max(1, whole(qty[id]) || 1)
  return out
}

/** → { kinds, pieces }: how many different pieces, and how many altogether. */
export function totals(counts) {
  const ns = Object.values(counts || {}).filter(n => n > 0)
  return { kinds: ns.length, pieces: ns.reduce((a, n) => a + n, 0) }
}

// The size lists of gym `p` as they are now: the active gym's (and a new gym's, which starts
// from what is set now) are the top-level ones.
const invOf = (S, p, k) => (p && S?.activeEquipId !== p.id && isMap(p[k]) ? p[k] : isMap(S?.[k]) ? S[k] : {})

/**
 * What the page edits for gym `p` (null: a new one).
 * → { name, counts, bands, ankle, inv: { dumbbells, plates }, dirty: { dumbbells, plates } }
 * `inv` holds both lists in their stored shape, so lib/dumbbells.js and lib/plates.js read and
 * write them through `{ unit, ...draft.inv }`. `bands` is the strengths per kind of band, `ankle`
 * the ankle weights per unit.
 */
export function draftOf(S, p) {
  return {
    name: String(p?.name || ''),
    cover: p?.cover || null,
    counts: gearCounts(p),
    bands: cleanBands(p?.bands) || {},
    ankle: cleanAnkle(p?.ankleWeights) || {},
    inv: { dumbbells: clone(invOf(S, p, 'dumbbells')), plates: clone(invOf(S, p, 'plates')) },
    dirty: { dumbbells: false, plates: false },
  }
}

/** The draft with `n` of piece `id` (0 takes it out). A new object. */
export function withCount(draft, id, n) {
  const counts = { ...draft.counts }
  const v = whole(n)
  if (v > 0) counts[id] = v; else delete counts[id]
  return { ...draft, counts }
}

/** The draft with the strengths of one kind of band replaced (`kind`: a band's gear id). A new object. */
export const withBandLevels = (draft, kind, levels) => ({ ...draft, bands: withBands(draft.bands, kind, levels) })

/** The draft with one of its size lists replaced (`kind`: 'dumbbells' | 'plates'), marked changed. */
export const withInv = (draft, kind, value) => ({ ...draft, inv: { ...draft.inv, [kind]: value }, dirty: { ...draft.dirty, [kind]: true } })

/**
 * Writes the draft. Mutates `S` (inside an update). `id` null makes a new gym, which becomes the
 * active one when there was none. A name that is empty writes nothing. → the gym's id, or null.
 */
export function applyDraft(S, id, draft) {
  const name = String(draft?.name || '').trim().slice(0, 40)
  if (!name) return null
  S.equipProfiles = Array.isArray(S.equipProfiles) ? S.equipProfiles : []
  let p = id == null ? null : S.equipProfiles.find(x => x && x.id === id)
  if (id != null && !p) return null
  if (!p) { p = newProfile(name); S.equipProfiles.push(p); if (!S.activeEquipId) S.activeEquipId = p.id }
  const have = Object.keys(draft.counts || {}).filter(k => draft.counts[k] > 0)
  p.name = name
  p.equipment = storedGear(have, p.equipment)
  p.accV = ACC_V; p.gearV = GEAR_V
  // null, not gone, once there was one: the server is told to take it off a shared gym too.
  if (draft.cover) p.cover = draft.cover; else if (p.cover) p.cover = null
  const qty = {}
  for (const k of GEAR) { const n = whole(draft.counts?.[k]); if (n > 1) qty[k] = n }
  if (Object.keys(qty).length) p.gearQty = qty; else delete p.gearQty
  // The strengths of the bands the gym has; a band taken out takes its list with it.
  const bands = cleanBands(Object.fromEntries(BAND_KINDS.filter(k => have.includes(k)).map(k => [k, draft.bands?.[k]])))
  if (bands) p.bands = bands; else delete p.bands
  // The ankle weights, the same way.
  const ankle = have.includes(ANKLE) ? cleanAnkle(draft.ankle) : null
  if (ankle) p.ankleWeights = ankle; else delete p.ankleWeights
  for (const k of ['dumbbells', 'plates']) {
    if (!draft.dirty?.[k]) continue
    if (S.activeEquipId === p.id) S[k] = clone(draft.inv[k])
    else p[k] = clone(draft.inv[k])
  }
  return p.id
}

/* ---------------- the pictures ---------------- */

const KG_PER_LB = 0.45359237
const BASE = ((typeof import.meta !== 'undefined' && import.meta.env && import.meta.env.VITE_OWN_BASE) || MEDIA_ROOT + 'own/') + 'gear/'

/**
 * The picture of piece `id`: its file name, or null when there is none. With a weight (`w` in
 * `unit`) the picture of the nearest size that was drawn, so a 22.5 kg bell shows the 20 kg one.
 * With a name (a band's strength, 'heavy') the picture of exactly that one, or the piece's own
 * when it has not been drawn.
 */
export function pictureOf(id, w = null, unit = 'kg', table = GEAR_MEDIA) {
  const m = Object.hasOwn(table, id) ? table[id] : null
  if (!m) return null
  if (typeof w === 'string') return (isMap(m.sizes) && Object.hasOwn(m.sizes, w) && m.sizes[w]) || m.file || null
  if (w != null && isMap(m.sizes)) {
    const kg = Number(w) * (unit === 'lb' ? KG_PER_LB : 1)
    let best = null
    for (const k of Object.keys(m.sizes)) if (best === null || Math.abs(Number(k) - kg) < Math.abs(Number(best) - kg)) best = k
    if (best !== null) return m.sizes[best]
  }
  return m.file || null
}
/** Where a picture is served from. */
export const gearSrc = name => (name ? BASE + encodeURIComponent(name) + '.webp' : null)
