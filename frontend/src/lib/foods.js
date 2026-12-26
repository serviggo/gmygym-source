// The calorie log's foods (afitapp): the table of common foods (api/coach/core/foods.js), the
// user's own foods and their own calories for table foods, the suggestions while typing, and the
// portion of a logged entry (2 spoons, then 3). Pure, like every lib/ helper.
//
//   S.myFoods['t:<food id>'] = { food, per100: { kcal, protein, carbs, fat }, _ts }   own values for a table food
//   S.myFoods['m<id>']       = { name, unit, per: { kcal, protein, carbs, fat }, _ts } a food of the user's own
//   a removed one stays as { gone: true, _ts }, so the removal wins a sync (a stamped map).
//   S.foodLog[id] gains { qty, unit, per, food } (core nutrition.js cleanFood): the totals follow.
import { t, tn, dateLocale } from './i18n-core.js'
import { FOODS, UNITS, foodById, perUnit, fold, cleanQty, cleanUnit, cleanPer, portionTotals, splitPortion, readAmount } from '../../../api/coach/core/foods.js'
import { cleanFood } from '../../../api/coach/core/nutrition.js'

export { FOODS, UNITS, foodById, perUnit, fold, cleanQty, cleanUnit, cleanPer, portionTotals, splitPortion, readAmount }

const isMap = v => !!v && typeof v === 'object' && !Array.isArray(v)

/** "3 pieces", "150 g": an amount in its unit. */
export function unitText(unit, qty) {
  const n = cleanQty(qty)
  let shown = String(n)
  try { shown = new Intl.NumberFormat(dateLocale(), { maximumFractionDigits: 2 }).format(n) } catch { /* the plain number */ }
  switch (cleanUnit(unit)) {
    case 'g': return t('{0} g', shown)
    case 'ml': return t('{0} ml', shown)
    case 'tbsp': return t('{0} tbsp', shown)
    case 'tsp': return t('{0} tsp', shown)
    case 'piece': return tn('{0} piece', '{0} pieces', n).replace(String(n), shown)
    case 'slice': return tn('{0} slice', '{0} slices', n).replace(String(n), shown)
    case 'cup': return tn('{0} cup', '{0} cups', n).replace(String(n), shown)
    case 'glass': return tn('{0} glass', '{0} glasses', n).replace(String(n), shown)
    case 'bowl': return tn('{0} bowl', '{0} bowls', n).replace(String(n), shown)
    case 'handful': return tn('{0} handful', '{0} handfuls', n).replace(String(n), shown)
    case 'scoop': return tn('{0} scoop', '{0} scoops', n).replace(String(n), shown)
    case 'can': return tn('{0} can', '{0} cans', n).replace(String(n), shown)
    default: return tn('{0} portion', '{0} portions', n).replace(String(n), shown)
  }
}
/** The unit on its own, for a picker: "piece", "tbsp". */
export const unitName = unit => {
  const one = unitText(unit, 1)
  return one.replace(/^\s*1\s*/, '').replace(/\s*1\s*$/, '').trim() || one
}

/** A table food's name in `lang`, English when the table has none. */
export const foodName = (f, lang = 'en') => (f ? f.names[String(lang).slice(0, 2)] || f.names.en : '')

const own = S => Object.entries(isMap(S?.myFoods) ? S.myFoods : {}).filter(([, v]) => isMap(v) && !v.gone)

/** Table food `f` with the user's own values, if any: { ...f, per100, changed }. */
export function withOwnValues(S, f) {
  const o = isMap(S?.myFoods?.['t:' + f.id]) && !S.myFoods['t:' + f.id].gone ? S.myFoods['t:' + f.id] : null
  const per100 = o && cleanPer(o.per100)
  return per100 ? { ...f, per100, changed: true } : { ...f, changed: false }
}

/**
 * Something to log, the way the add form takes it:
 * { key, name, food (table id) | null, unit, units: [unit…], per (one unit), perOf(unit), mine, changed }.
 */
function tableChoice(S, f, lang) {
  const g = withOwnValues(S, f)
  return { key: 't:' + f.id, name: foodName(f, lang), food: f.id, unit: f.def, units: Object.keys(f.units), per: perUnit(g, f.def), perOf: u => perUnit(g, u), mine: false, changed: g.changed }
}
function ownChoice(id, v) {
  const per = cleanPer(v.per)
  if (!per || typeof v.name !== 'string') return null
  const unit = cleanUnit(v.unit)
  return { key: id, name: v.name, food: null, unit, units: UNITS, per, perOf: u => (u === unit ? per : null), mine: true, changed: false }
}
/** The user's own foods (not the table overrides), by name. */
export const myFoodList = S => own(S).filter(([id]) => !id.startsWith('t:')).map(([id, v]) => ownChoice(id, v)).filter(Boolean).sort((a, b) => a.name.localeCompare(b.name))
/** The table foods whose values the user changed. */
export const changedFoods = (S, lang) => own(S).filter(([id]) => id.startsWith('t:')).map(([, v]) => foodById(v.food)).filter(Boolean).map(f => tableChoice(S, f, lang))
/** A choice by its key ('t:egg' or an own food's id), or null. */
export function choiceByKey(S, key, lang = 'en') {
  if (typeof key !== 'string') return null
  if (key.startsWith('t:')) { const f = foodById(key.slice(2)); return f ? tableChoice(S, f, lang) : null }
  const v = S?.myFoods?.[key]
  return isMap(v) && !v.gone ? ownChoice(key, v) : null
}

/**
 * Up to `n` foods matching what is being typed: the user's own first, then the table, a name that
 * starts with the words before one that only contains them. Both table languages are searched.
 */
export function searchFoods(S, query, lang = 'en', n = 6) {
  const q = fold(query)
  if (!q) return []
  const words = q.split(/[\s,]+/).filter(Boolean)
  const score = names => {
    let best = 0
    for (const nm of names) {
      const f = fold(nm)
      if (f === q) best = Math.max(best, 4)
      else if (f.startsWith(q)) best = Math.max(best, 3)
      else if (words.every(qw => f.split(/[\s,()%]+/).some(w => w.startsWith(qw)))) best = Math.max(best, 2)
      else if (f.includes(q) || words.every(qw => f.includes(qw))) best = Math.max(best, 1)
    }
    return best
  }
  const mine = myFoodList(S).map(c => ({ c, s: score([c.name]) + 10 })).filter(x => x.s > 10)
  const table = FOODS.map(f => ({ c: f, s: score([foodName(f, lang), ...Object.values(f.names)]) })).filter(x => x.s > 0)
  const out = [...mine, ...table].sort((a, b) => b.s - a.s).slice(0, n)
  return out.map(x => (x.c.key ? x.c : tableChoice(S, x.c, lang)))
}

/* ---------------- the user's own foods and values ---------------- */

const newId = () => 'm' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6)

/** S.myFoods with table food `id` worth `per` for one `unit` (all its units follow); stamped. */
export function withTableValues(S, id, unit, per, now = Date.now()) {
  const f = foodById(id)
  const p = cleanPer(per)
  const g = f && f.units[unit]
  const map = isMap(S?.myFoods) ? S.myFoods : {}
  if (!f || !p || !g) return map
  const k = 100 / g, r = v => Math.round(v * k * 10) / 10
  return { ...map, ['t:' + id]: { food: id, per100: { kcal: r(p.kcal), protein: r(p.protein), carbs: r(p.carbs), fat: r(p.fat) }, _ts: now } }
}
/** S.myFoods with an own food added or changed (matched by name when no key is given); → { myFoods, key }. */
export function withOwnFood(S, { key = null, name, unit, per }, now = Date.now()) {
  const map = isMap(S?.myFoods) ? S.myFoods : {}
  const p = cleanPer(per)
  const nm = typeof name === 'string' ? name.replace(/[\u0000-\u001f\u007f]+/g, ' ').trim().slice(0, 80) : ''
  if (!p || !nm) return { myFoods: map, key: null }
  const same = key || own(S).find(([id, v]) => !id.startsWith('t:') && fold(v.name) === fold(nm))?.[0] || newId()
  return { myFoods: { ...map, [same]: { name: nm, unit: cleanUnit(unit), per: p, _ts: now } }, key: same }
}
/** S.myFoods without `key`: an own food removed, or a table food back to the table's values. */
export function withoutOwnFood(S, key, now = Date.now()) {
  const map = isMap(S?.myFoods) ? S.myFoods : {}
  return isMap(map[key]) ? { ...map, [key]: { gone: true, _ts: now } } : map
}

/* ---------------- a logged entry's portion ---------------- */

/**
 * A logged entry's portion: { qty, unit, per, name }. An entry logged without one reads the amount
 * from its name when the name holds one ("Köfte (2 adet)" is 2 pieces at half the calories each),
 * else counts as 1 portion.
 */
export function portionOf(e) {
  const per = cleanPer(e?.per)
  if (per) return { qty: cleanQty(e.qty), unit: cleanUnit(e.unit), per, name: e.name }
  const tot = k => Number(e?.[k]) || 0
  const split = splitPortion(e?.name)
  const qty = split ? split.qty : 1
  const each = k => Math.round((tot(k) / qty) * 10) / 10
  return { qty, unit: split ? split.unit : 'portion', per: { kcal: each('kcal'), protein: each('protein'), carbs: each('carbs'), fat: each('fat') }, name: split ? split.name : e?.name }
}

/** The − and + step of an amount: 10 g or 50 ml, half a unit up to 1, else a whole one. */
export function stepOf(unit, qty, up) {
  const q = cleanQty(qty)
  if (unit === 'g') return 10
  if (unit === 'ml') return 50
  return (up ? q < 1 : q <= 1) ? 0.5 : 1
}
export function stepped(unit, qty, up) {
  const s = stepOf(unit, qty, up)
  const next = Math.round((cleanQty(qty) + (up ? s : -s)) * 100) / 100
  return Math.max(s, next)
}

/**
 * S.foodLog with entry `id` at a new portion: `qty`, and optionally another `unit` (a table food
 * takes that unit's value; anything else keeps its value per unit) or another value per unit. Stamped.
 */
export function withPortion(S, id, { qty, unit, per } = {}, now = Date.now()) {
  const log = isMap(S?.foodLog) ? S.foodLog : {}
  const e = log[id]
  if (!isMap(e) || e.gone) return log
  const was = portionOf(e)
  const u = unit ? cleanUnit(unit) : was.unit
  let p = per ? cleanPer(per) : was.per
  if (!per && u !== was.unit && e.food) {
    const f = foodById(e.food)
    p = (f && perUnit(withOwnValues(S, f), u)) || was.per
  }
  const clean = cleanFood({ ...e, name: was.name || e.name, qty: qty == null ? was.qty : qty, unit: u, per: p || was.per }, now)
  return clean ? { ...log, [id]: { ...clean, _ts: now } } : log
}
