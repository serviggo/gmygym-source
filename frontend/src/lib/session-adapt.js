// A session fitted to where it is trained (afitapp). The plan says what to train; the place says
// with what. When a session starts at a gym (found from the phone's location, lib/gym-locate.js),
// every exercise that place cannot do is swapped for one it can that works the same muscles, and
// a muscle group far behind its weekly target with nothing in the session gets one exercise.
// Pure: the caller builds the entries (sheets.jsx adaptSessionToPlace).
import { relatedSubstitutes } from './exercise-substitutes.js'
import { groupOf } from './week-targets.js'

/**
 * Which planned exercises to swap, and for what.
 * `entries` the session's, `exOf(id)` an exercise, `can(ex)` whether this place can do it, `pool`
 * the exercises this place can do (catalogue order: the common ones first), `backups(entry)` the
 * slot's own planned backups. → [{ index, from, to }]; an entry with nothing that fits stays.
 */
export function planSwaps(entries, { exOf, can, pool, backups = () => [] }) {
  const out = []
  const taken = new Set((entries || []).map(e => e?.id))
  ;(entries || []).forEach((en, index) => {
    const ex = exOf(en?.id)
    if (!ex || can(ex) || (en.sets || []).some(s => s?.done)) return
    const own = backups(en).map(exOf).filter(b => b && can(b) && !taken.has(b.id))
    const pick = own[0] || relatedSubstitutes(pool.filter(p => !taken.has(p.id)), ex).find(p => can(p))
    if (!pick) return
    taken.add(pick.id)
    out.push({ index, from: ex.id, to: pick.id })
  })
  return out
}

/**
 * One exercise to add for each group far behind this week that the session does not touch, at
 * most `max`. `behind` the groups most behind first (week-targets behindGroups). → [exercise id]
 */
export function planFills(entries, { exOf, behind, pool, max = 1 }) {
  const touched = new Set((entries || []).map(e => groupOf(exOf(e?.id))).filter(Boolean))
  const ids = new Set((entries || []).map(e => e?.id))
  const out = []
  for (const g of behind || []) {
    if (out.length >= max || touched.has(g)) continue
    const pick = pool.find(p => groupOf(p) === g && !ids.has(p.id) && p.cat !== 'stretching' && p.cat !== 'yoga')
    if (pick) { out.push(pick.id); ids.add(pick.id) }
  }
  return out
}
