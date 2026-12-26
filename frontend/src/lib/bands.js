// Resistance bands: their strengths and their colours.
//
// A band is on the gear checklist twice, as the catalogue names them: `band`, the closed flat
// loop (a latex "aerobic" or mini band), and `resistance band`, the tube with handles
// (lib/gear.js). What a tick could not say is how strong the bands are, and a band is its
// strength the way a dumbbell is its weight: a pull-apart with the thin one and with the thick
// one are two different sets.
//
// There is no standard behind the strengths. Every maker has its own kilograms for "medium", and
// its own colour for it: one sells medium in green, the next in blue with heavy in purple. What
// is shared is the ladder of names that is printed on the packet, extra light to extra heavy. So
// a strength here is a rung of that ladder and no number is claimed for it, and its colour is
// whatever the band in the gym is: picked from the colours bands are sold in, starting from the
// commonest one for that rung.
//
// A gym keeps the strengths it has and the colour of each, per kind of band, on its profile
// (lib/gym-design.js):
//
//   bands: { band: { medium: 'blue', heavy: 'purple' }, 'resistance band': { light: 'red' } }
//
// A kind without an entry says nothing: the gym has bands, of whatever strength. The map rides
// with the profile like its piece counts do: it syncs as one field of the entry
// (lib/sync-merge.js), and a shared gym carries it in its inventory (lib/shared-gyms.js,
// api/gyms.js, which keeps the same ladder and colours by hand).
import { t } from './i18n-core.js'

/** The gear ids that are bands. */
export const BAND_KINDS = ['band', 'resistance band']
/** The ladder, lightest first: the id a gym stores, and the colour a band of that strength starts in. */
export const BAND_LEVELS = [
  { id: 'xlight', color: 'yellow' },
  { id: 'light', color: 'red' },
  { id: 'medium', color: 'green' },
  { id: 'heavy', color: 'blue' },
  { id: 'xheavy', color: 'black' },
]
export const BAND_LEVEL_IDS = BAND_LEVELS.map(l => l.id)
/** The colours bands are sold in: the id a gym stores (and a picture is named by), and how it is shown. */
export const BAND_COLORS = [
  { id: 'yellow', hex: '#f5c518' },
  { id: 'orange', hex: '#f08c00' },
  { id: 'red', hex: '#e5383b' },
  { id: 'pink', hex: '#f06595' },
  { id: 'purple', hex: '#9c36b5' },
  { id: 'blue', hex: '#1c7ed6' },
  { id: 'green', hex: '#2f9e44' },
  { id: 'black', hex: '#2b2d31' },
]
export const BAND_COLOR_IDS = BAND_COLORS.map(c => c.id)

// Written out one by one so scripts/check-source-strings.mjs sees every one of them.
const LABELS = {
  xlight: () => t('Extra light band'),
  light: () => t('Light band'),
  medium: () => t('Medium band'),
  heavy: () => t('Heavy band'),
  xheavy: () => t('Extra heavy band'),
}
const COLOR_LABELS = {
  yellow: () => t('Yellow'),
  orange: () => t('Orange'),
  red: () => t('Red'),
  pink: () => t('Pink'),
  purple: () => t('Purple'),
  blue: () => t('Blue'),
  green: () => t('Green'),
  black: () => t('Black'),
}

const isMap = v => !!v && typeof v === 'object' && !Array.isArray(v)
const isColor = c => typeof c === 'string' && BAND_COLOR_IDS.includes(c)

export const isBandKind = id => BAND_KINDS.includes(id)
/** What a strength is called, in the app's language. '' for one this ladder does not have. */
export const bandLabel = id => (Object.hasOwn(LABELS, id) ? LABELS[id]() : '')
/** What a colour is called, in the app's language. '' for one bands do not come in here. */
export const colorLabel = id => (Object.hasOwn(COLOR_LABELS, id) ? COLOR_LABELS[id]() : '')
/** The colour a band of this strength starts in, or null for a strength the ladder does not have. */
export const defaultColor = level => BAND_LEVELS.find(l => l.id === level)?.color || null
/** How a colour is drawn ('#rrggbb'), or null. */
export const colorHex = id => BAND_COLORS.find(c => c.id === id)?.hex || null

/**
 * The strengths of one kind of band made safe: { strength: colour }, the strengths the ladder
 * has, lightest first, each in a colour bands come in (its usual one when none, or none we know,
 * is given). A plain list of strengths, which is what the first version of this stored, reads as
 * those strengths in their usual colours.
 */
export function cleanLevels(v) {
  const given = Array.isArray(v) ? Object.fromEntries(v.filter(x => typeof x === 'string').map(x => [x, null])) : isMap(v) ? v : {}
  const out = {}
  for (const { id, color } of BAND_LEVELS) if (Object.hasOwn(given, id)) out[id] = isColor(given[id]) ? given[id] : color
  return out
}

/**
 * A stored `bands` map made safe: the kinds that are bands, each with the strengths it names.
 * null when it names none, so a profile never carries an empty map.
 */
export function cleanBands(v) {
  const out = {}
  for (const kind of BAND_KINDS) {
    const levels = cleanLevels(isMap(v) && Object.hasOwn(v, kind) ? v[kind] : null)
    if (Object.keys(levels).length) out[kind] = levels
  }
  return Object.keys(out).length ? out : null
}

/** The strengths gym profile `p` has of one kind of band, each with its colour; none listed is {}. */
export const bandsOf = (p, kind) => (isBandKind(kind) && isMap(p?.bands) && Object.hasOwn(p.bands, kind) ? cleanLevels(p.bands[kind]) : {})

/** A `bands` map with the strengths of one kind replaced. A new, clean map ({} when nothing is left). */
export function withBands(bands, kind, levels) {
  if (!isBandKind(kind)) return cleanBands(bands) || {}
  return cleanBands({ ...(isMap(bands) ? bands : {}), [kind]: levels }) || {}
}

/** `levels` with one strength switched: added in its usual colour when it was not there, taken out when it was. */
export function toggleLevel(levels, id) {
  const now = cleanLevels(levels)
  if (Object.hasOwn(now, id)) { delete now[id]; return now }
  return defaultColor(id) ? cleanLevels({ ...now, [id]: defaultColor(id) }) : now
}

/** `levels` with the colour of one strength it has set. A strength it does not have, or a colour bands do not come in, changes nothing. */
export function withColor(levels, id, color) {
  const now = cleanLevels(levels)
  if (Object.hasOwn(now, id) && isColor(color)) now[id] = color
  return now
}
