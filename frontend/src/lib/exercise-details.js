// What the exercise library knows about an exercise beyond the catalogue's own fields: its level and
// effort, the muscles in plain words, the gear, form cues, common mistakes, ways to make it harder or
// easier, who should take care, the usual sets and reps (catalogue/details/, through
// scripts/catalogue/build.mjs into exercise-details/<n>.js). The detail sheet shows them
// (components/ExerciseAbout.jsx). They come in 16 packs by id, each fetched the first time one of its
// exercises is opened; the text is English only for now.
const PACKS = 16                   // scripts/catalogue/build.mjs DETAIL_PACKS
const packs = import.meta.glob('../exercise-details/*.js')
const loaded = new Map()           // pack number -> { id: details } (or null when it failed: asked again next time)
const pending = new Map()

export const packOf = id => Number(id) % PACKS

/** The details of exercise `id` if its pack is already here: an object, null for none, undefined while unknown. */
export function detailsNow(id) {
  if (!/^\d{4,5}$/.test(String(id ?? ''))) return null
  const p = loaded.get(packOf(id))
  return p ? (p[id] ?? null) : undefined
}

/** Fetch the pack exercise `id` is in. Resolves to its details or null. */
export function loadDetails(id, from = packs) {
  const now = detailsNow(id)
  if (now !== undefined) return Promise.resolve(now)
  const n = packOf(id), key = `../exercise-details/${n}.js`
  if (!from[key]) return Promise.resolve(null)
  if (!pending.has(n)) pending.set(n, from[key]().then(m => { loaded.set(n, m.default || {}) }, () => {}).finally(() => pending.delete(n)))
  return pending.get(n).then(() => detailsNow(id) ?? null)
}

/** A range as people write it: "3" when both ends agree, "2–4" otherwise; null when there is none. */
export function rangeText([lo, hi] = []) {
  lo = Number(lo) || 0; hi = Number(hi) || 0
  if (!lo && !hi) return null
  if (!lo || !hi || lo === hi) return String(lo || hi)
  return `${Math.min(lo, hi)}–${Math.max(lo, hi)}`
}

/** The usual dose as parts for a sentence: { sets, reps | hold, rest } (text), or null when it says nothing useful. */
export function doseOf(rx) {
  if (!rx) return null
  const sets = rangeText(rx.sets)
  if (!sets) return null
  const rest = Number(rx.rest) > 0 ? String(rx.rest) : null
  if (rx.time) return Number(rx.hold) > 0 ? { sets, hold: String(rx.hold), rest } : null
  const reps = rangeText(rx.reps)
  return reps ? { sets, reps, rest } : null
}

// for tests: forget what was loaded
export function _resetDetails() { loaded.clear(); pending.clear() }
