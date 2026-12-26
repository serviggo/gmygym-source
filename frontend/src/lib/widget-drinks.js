// The water and caffeine widget (ios/App/OpenGymWidgets, "Water and caffeine"), the page's side.
//
// What the widget shows comes in the snapshot (lib/widgets.js `drinks`): today's water against its
// target, training counted (lib/water-day.js), the fluid of coffee and tea counted as water, the
// caffeine against the 400 mg a day, the glass the app adds, and the two drinks this person has
// most (the widget's own buttons). The widget works out the rest itself, so it stays right while
// the app is closed: a new day starts at zero, and the pace (how much should be in by this hour)
// moves with the clock.
//
// Its + Glass and + coffee buttons log without opening the app (iOS 17 interactive widgets). The
// tap waits in the App Group ({ id, kind, ml, at, d }; WidgetViews.swift DrinkPending), the widget
// counts it at once, and the page brings it in when it starts or comes back, once by its id
// (importPendingDrinks), as the Nutrition card's own buttons would.
import { t } from './i18n.js'
import { isoOf } from './format.js'
import { DRINKS, CAFFEINE_LIMIT_MG, withWater, withDrink, targetsFor } from './nutrition.js'
import { waterDay } from './water-day.js'
import { glassMlOf, volUnitOf } from './volume.js'

// The ids already brought in, so a tap the phone failed to clear is not logged twice.
const SEEN_KEY = 'og_drink_taps_seen'
const SEEN_MAX = 200
const DAY = 86400000
// How far back "the drinks this person has most" looks.
export const FAVOURITE_DAYS = 14
// The widget's drink buttons before there is any history: the commonest cups.
const DEFAULT_DRINKS = ['coffee', 'tea', 'espresso']

// The Nutrition card's words for each drink (views/Nutrition.jsx DRINK_TEXT).
const drinkName = k => ({ espresso: t('Espresso'), double: t('Double espresso'), coffee: t('Coffee'), turkish: t('Turkish coffee'), latte: t('Latte'), tea: t('Tea'), green: t('Green tea'), cola: t('Cola'), energy: t('Energy drink') })[k] || k

/** The two drinks logged most over the last FAVOURITE_DAYS days, the common ones filling in. */
export function favouriteDrinks (S, today, n = 2) {
  const count = {}
  const d = new Date(today + 'T12:00:00')
  for (let i = 0; i < FAVOURITE_DAYS; i++) {
    const day = S?.habitLog?.[isoOf(d)]?.drinks
    if (day && typeof day === 'object') for (const [k, c] of Object.entries(day)) if (Object.hasOwn(DRINKS, k) && c > 0) count[k] = (count[k] || 0) + c
    d.setDate(d.getDate() - 1)
  }
  const ranked = Object.keys(count).sort((a, b) => count[b] - count[a] || a.localeCompare(b))
  for (const k of DEFAULT_DRINKS) if (!ranked.includes(k)) ranked.push(k)
  return ranked.slice(0, n)
}

/** The snapshot's `drinks` block (lib/widgets.js), or null when there is nothing to go by. */
export function drinksOfWidget (S, today) {
  let target = null
  try { const x = targetsFor(S, today); target = x && !x.missing ? x : null } catch { target = null }
  let w
  try { w = waterDay(S, today, target) } catch { return null }
  const oz = volUnitOf(S) === 'oz'
  return {
    date: today,
    goalMl: Math.round(w.goal),
    // A new day before the app opens: the target without today's training, which is not known yet.
    baseMl: Math.round(w.base),
    drunkMl: Math.round(w.drunk),
    caffeineMg: Math.round(w.caffeine),
    limitMg: CAFFEINE_LIMIT_MG,
    glassMl: glassMlOf(S),
    oz,
    quick: favouriteDrinks(S, today).map(k => ({ kind: k, name: drinkName(k), ml: DRINKS[k].ml, mg: DRINKS[k].mg })),
    labels: {
      water: t('Water today'),
      glass: t('Glass'),
      goalReached: t('Goal reached'),
      onTrack: t('On track'),
      behind: t('{0} behind'),
      caffeine: t('{0} mg caffeine'),
      unit: oz ? 'fl oz' : 'l',
    },
  }
}

// One tap as the phone wrote it, checked; null for one that cannot be used.
function cleanTap (p, now) {
  if (!p || typeof p !== 'object') return null
  const id = typeof p.id === 'string' ? p.id.trim().slice(0, 64) : ''
  if (!id) return null
  const kind = p.kind === 'water' || Object.hasOwn(DRINKS, p.kind) ? p.kind : null
  if (!kind) return null
  const at = Number(p.at)
  if (!Number.isFinite(at) || at <= 0 || at > now + DAY) return null
  const ml = Math.round(Number(p.ml))
  if (kind === 'water' && !(ml > 0 && ml <= 1000)) return null
  // The day where the phone was when it was tapped; never one ahead of today here.
  let d = typeof p.d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(p.d) ? p.d : isoOf(new Date(at))
  const today = isoOf(new Date(now))
  if (d > today) d = today
  return { id, kind, ml, at, d }
}

/**
 * Brings the widget's taps into the state `s` (mutated; inside the store's update). `seen` holds
 * the ids brought in before. Returns { logged, ids }: `ids` is every id looked at, used or not, so
 * the phone can forget them all.
 */
export function importPendingDrinks (s, items, { now = Date.now(), seen = [] } = {}) {
  const done = new Set(seen)
  const ids = [], list = []
  for (const raw of Array.isArray(items) ? items : []) {
    if (raw && typeof raw.id === 'string' && raw.id) ids.push(raw.id)
    const p = cleanTap(raw, now)
    if (p) list.push(p)
  }
  list.sort((a, b) => a.at - b.at)
  let logged = 0
  for (const p of list) {
    if (done.has(p.id)) continue
    done.add(p.id)
    s.habitLog = p.kind === 'water' ? withWater(s, p.d, p.ml, p.at) : withDrink(s, p.d, p.kind, 1, p.at)
    logged++
  }
  return { logged, ids: [...new Set(ids)] }
}

export function readSeen () {
  try { const v = JSON.parse(localStorage.getItem(SEEN_KEY) || '[]'); return Array.isArray(v) ? v.filter(x => typeof x === 'string') : [] } catch { return [] }
}
export function writeSeen (ids) {
  try { localStorage.setItem(SEEN_KEY, JSON.stringify([...new Set([...readSeen(), ...ids])].slice(-SEEN_MAX))) } catch { /* private mode: the phone's clear still holds */ }
}
