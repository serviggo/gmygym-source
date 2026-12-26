// The calorie log's food pieces (afitapp): the add form that suggests foods while you type and
// takes an amount in a unit, a logged entry whose amount you change with − and + (or open to change
// its unit and calories), and the editor of a food's calories per unit (views/Nutrition.jsx
// MyFoodsPage). The rules are lib/foods.js.
import { useState } from 'react'
import { t, getLang } from '../lib/i18n.js'
import { Button, NumberField, TextField, Check, MenuButton } from './ui.jsx'
import Icon from './Icon.jsx'
import {
  UNITS, foodById, searchFoods, unitText, unitName, portionOf, withPortion, stepped, withTableValues, withOwnFood, cleanQty, perUnit,
} from '../lib/foods.js'
import { withFood, withoutFood, withDayTarget } from '../lib/nutrition.js'
import { fmtNum } from '../lib/format.js'
import { useFoodFor } from '../lib/checkins.js'
const FOR_SLOT = () => ({ breakfast: t('Breakfast'), snack1: t('Snack'), lunch: t('Lunch'), snack2: t('Snack'), dinner: t('Dinner'), snack3: t('Snack before bed') })

const r1 = n => Math.round((Number(n) || 0) * 10) / 10

/** A unit picker: the units this food can be counted in (the app's own sheet, not a <select>). */
export function UnitSelect({ value, units = UNITS, onChange, label }) {
  return <MenuButton className="food-unit" title={label || t('Unit')} value={value} options={units.map(u => ({ value: u, label: unitName(u) }))} onChange={onChange} />
}

/** − amount +, the amount typed in between. */
export function Amount({ unit, qty, onChange }) {
  return <span className="food-amt">
    <button type="button" className="iconbtn" aria-label={t('Less')} onClick={() => onChange(stepped(unit, qty, false))}><Icon name="minus" /></button>
    <NumberField className="input food-qty" value={qty} decimal style={{ width: Math.max(4, String(qty).length + 2) + 'ch' }} aria-label={t('Amount')} onChange={v => onChange(cleanQty(v, qty))} />
    <button type="button" className="iconbtn" aria-label={t('More')} onClick={() => onChange(stepped(unit, qty, true))}><Icon name="plus" /></button>
  </span>
}

/** The values per unit of a choice in another unit, the user's changes kept in proportion. */
function scaledPer(choice, unit, kcal, protein) {
  const base = choice?.perOf(unit) || null
  if (!base) return { kcal: r1(kcal), protein: r1(protein), carbs: 0, fat: 0 }
  const k = base.kcal > 0 ? kcal / base.kcal : 1
  return { kcal: r1(kcal), protein: r1(protein), carbs: r1(base.carbs * k), fat: r1(base.fat * k) }
}

/** What did you eat? Suggestions while typing, an amount and a unit, the calories per unit. */
export function FoodAdd({ S, update, date, goal }) {
  const forSlot = useFoodFor(st => (st.date === date ? st.slot : null))
  const [name, setName] = useState('')
  const [pick, setPick] = useState(null)
  const [qty, setQty] = useState(1)
  const [unit, setUnit] = useState('portion')
  const [kcal, setKcal] = useState(null)
  const [protein, setProtein] = useState(null)
  const [remember, setRemember] = useState(true)
  const lang = getLang()
  const suggestions = !pick && name.trim() ? searchFoods(S, name, lang, 6) : []
  const choose = c => {
    setPick(c); setName(c.name); setUnit(c.unit); setQty(1); setKcal(c.per.kcal); setProtein(c.per.protein); setRemember(true)
  }
  const reset = () => { setName(''); setPick(null); setQty(1); setUnit('portion'); setKcal(null); setProtein(null); setRemember(true) }
  const changeUnit = u => {
    setUnit(u)
    const p = pick?.perOf(u)
    if (p) { setKcal(p.kcal); setProtein(p.protein) }
  }
  const base = pick?.perOf(unit) || null
  const differs = pick ? !base || r1(kcal) !== base.kcal || r1(protein || 0) !== base.protein : true
  const total = kcal == null ? null : Math.round(kcal * qty)
  const add = () => {
    if (!name.trim() || !(kcal >= 0)) return
    const per = scaledPer(pick, unit, kcal, protein || 0)
    update(s => {
      s.foodLog = withFood(s, { d: date, name: name.trim(), qty, unit, per, food: pick?.food || undefined, src: 'me', ...(forSlot ? { slot: forSlot } : {}) }).foodLog
      if (goal) s.habitLog = withDayTarget(s, date, goal)
      // Remembered for next time: a table food's own value, or a food of the user's own.
      if (remember && differs) {
        if (pick?.food && pick.perOf(unit)) s.myFoods = withTableValues(s, pick.food, unit, per)
        else s.myFoods = withOwnFood(s, { key: pick?.mine ? pick.key : null, name: name.trim(), unit, per }).myFoods
      }
    })
    reset()
    useFoodFor.getState().clear()
  }
  return <>
    {forSlot && <div className="lrow food-for"><Icon name="bowl" /><span>{t('Instead of your {0}', FOR_SLOT()[forSlot] || forSlot)}</span>
      <button type="button" className="iconbtn" aria-label={t('Clear')} onClick={() => useFoodFor.getState().clear()}><Icon name="xmark" /></button></div>}
    <div className="lrow food-name">
      <TextField id="food-name" value={name} maxLength={80} placeholder={t('What did you eat?')} aria-label={t('What did you eat?')} autoComplete="off"
        onChange={e => { setName(e.target.value); if (pick) setPick(null) }} />
      {(pick || name) && <button type="button" className="iconbtn" aria-label={t('Clear')} onClick={reset}><Icon name="xmark" /></button>}
    </div>
    {suggestions.length > 0 && <div className="food-sugg" role="listbox" aria-label={t('Suggestions')}>
      {suggestions.map(c => <button key={c.key} type="button" role="option" aria-selected="false" className="food-opt" onClick={() => choose(c)}>
        <span className="food-opt-n">{c.name}{c.mine || c.changed ? <span className="food-mine">{t('yours')}</span> : null}</span>
        <span className="food-opt-s">{t('{0} kcal per {1}', fmtNum(c.per.kcal), unitName(c.unit))}</span>
      </button>)}
    </div>}
    <div className="lrow food-portion">
      <Amount unit={unit} qty={qty} onChange={setQty} />
      <UnitSelect value={unit} units={pick?.food ? pick.units : UNITS} onChange={changeUnit} />
    </div>
    <div className="lrow kcal-add">
      <label className="food-per"><span>{t('kcal per {0}', unitName(unit))}</span>
        <NumberField className="input kcal-n" decimal nullable value={kcal} placeholder="kcal" aria-label={t('kcal per {0}', unitName(unit))} onChange={setKcal} /></label>
      <label className="food-per"><span>{t('protein g per {0}', unitName(unit))}</span>
        <NumberField className="input kcal-n" decimal nullable value={protein} placeholder={t('protein g')} aria-label={t('protein g per {0}', unitName(unit))} onChange={setProtein} /></label>
    </div>
    {name.trim() && differs && kcal != null && <div className="lrow food-remember">
      <Check checked={remember} onChange={setRemember} label={t('Remember')} />
      <span className="lrow-s">{pick?.food && base ? t('Use {0} kcal per {1} for {2} from now on', fmtNum(r1(kcal)), unitName(unit), pick.name) : t('Save {0} to my foods', name.trim())}</span>
    </div>}
    <div className="lrow kcal-add">
      <span className="lrow-m"><span className="lrow-s">{total == null ? t('Pick a food or type its calories.') : t('{0} = {1} kcal', unitText(unit, qty), fmtNum(total))}</span></span>
      <Button size="sm" variant="primary" icon="plus" onClick={add} disabled={!name.trim() || kcal == null} aria-label={t('Add')}>{t('Add')}</Button>
    </div>
  </>
}

/** A logged food: its amount changed with − and +, or opened to change the unit and calories. */
export function FoodEntry({ e, S, update }) {
  const [open, setOpen] = useState(false)
  const p = portionOf(e)
  const f = e.food ? foodById(e.food) : null
  const set = patch => update(s => { s.foodLog = withPortion(s, e.id, patch) })
  const sub = [unitText(p.unit, p.qty), t('{0} kcal', e.kcal), e.protein ? t('protein {0} g', e.protein) : '', e.src !== 'me' ? t('logged by your coach') : ''].filter(Boolean).join(' · ')
  return <div className={'food-entry' + (open ? ' open' : '')}>
    <div className="lrow">
      <span className="lrow-i" style={{ '--tint': e.src === 'me' ? 'var(--orange)' : 'var(--purple)' }}><Icon name={e.src === 'photo' ? 'camera' : e.src === 'coach' ? 'chat' : 'bowl'} /></span>
      <button type="button" className="food-entry-m" onClick={() => setOpen(o => !o)} aria-expanded={open} aria-label={t('Change {0}', p.name || e.name)}>
        <span className="lrow-t">{p.name || e.name}</span>
        <span className="lrow-s">{sub}</span>
      </button>
      <Amount unit={p.unit} qty={p.qty} onChange={q => set({ qty: q })} />
    </div>
    {open && <div className="food-edit">
      <div className="lrow food-portion">
        <span className="lrow-m"><span className="lrow-s">{t('Unit')}</span></span>
        <UnitSelect value={p.unit} units={f ? Object.keys(f.units) : UNITS} onChange={u => set({ unit: u })} />
      </div>
      <div className="lrow kcal-add">
        <label className="food-per"><span>{t('kcal per {0}', unitName(p.unit))}</span>
          <NumberField className="input kcal-n" decimal value={p.per.kcal} aria-label={t('kcal per {0}', unitName(p.unit))} onChange={v => set({ per: { ...p.per, kcal: Number(v) || 0 } })} /></label>
        <label className="food-per"><span>{t('protein g per {0}', unitName(p.unit))}</span>
          <NumberField className="input kcal-n" decimal value={p.per.protein} aria-label={t('protein g per {0}', unitName(p.unit))} onChange={v => set({ per: { ...p.per, protein: Number(v) || 0 } })} /></label>
      </div>
      <div className="lrow food-edit-act">
        <Button size="sm" variant="plain" icon="trash" onClick={() => update(s => { s.foodLog = withoutFood(s, e.id) })}>{t('Remove')}</Button>
        <Button size="sm" variant="primary" icon="check" onClick={() => setOpen(false)}>{t('Done')}</Button>
      </div>
    </div>}
  </div>
}

/** A food's calories per unit, to change: a table food (all its units follow) or one of your own. */
export function FoodEditor({ choice, S, update, onDone }) {
  const [unit, setUnit] = useState(choice.unit)
  const start = choice.perOf(unit) || choice.per
  const [kcal, setKcal] = useState(start.kcal)
  const [protein, setProtein] = useState(start.protein)
  const changeUnit = u => {
    setUnit(u)
    const p = choice.perOf(u)
    if (p) { setKcal(p.kcal); setProtein(p.protein) }
  }
  const table = choice.food ? perUnit(foodById(choice.food), unit) : null
  const save = () => {
    const per = scaledPer(choice, unit, kcal || 0, protein || 0)
    update(s => {
      if (choice.food) s.myFoods = withTableValues(s, choice.food, unit, per)
      else s.myFoods = withOwnFood(s, { key: choice.key, name: choice.name, unit, per }).myFoods
    })
    onDone?.()
  }
  return <div className="food-edit">
    <div className="lrow food-portion">
      <span className="lrow-m"><span className="lrow-s">{t('Unit')}</span></span>
      <UnitSelect value={unit} units={choice.food ? choice.units : UNITS} onChange={changeUnit} />
    </div>
    <div className="lrow kcal-add">
      <label className="food-per"><span>{t('kcal per {0}', unitName(unit))}</span>
        <NumberField className="input kcal-n" decimal value={kcal} aria-label={t('kcal per {0}', unitName(unit))} onChange={setKcal} /></label>
      <label className="food-per"><span>{t('protein g per {0}', unitName(unit))}</span>
        <NumberField className="input kcal-n" decimal value={protein} aria-label={t('protein g per {0}', unitName(unit))} onChange={setProtein} /></label>
    </div>
    {table && <div className="lrow"><span className="lrow-s">{t('The table says {0} kcal per {1}.', fmtNum(table.kcal), unitName(unit))}</span></div>}
    <div className="lrow food-edit-act">
      <Button size="sm" variant="plain" onClick={() => onDone?.()}>{t('Cancel')}</Button>
      <Button size="sm" variant="primary" icon="check" onClick={save} disabled={kcal == null}>{t('Save')}</Button>
    </div>
  </div>
}

