// Asked when the app is opened (lib/checkins.js): the morning glass of water before breakfast, then
// the closest meal or snack whose time has come. One question per opening; "Later" asks again next time.
import { useEffect, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { t } from '../lib/i18n.js'
import { useStore } from '../store/useStore.js'
import { useUI } from '../store/useUI.js'
import { onAppActive } from '../lib/mobile.js'
import { todayISO, fmtNum } from '../lib/format.js'
import { glassMlOf } from '../lib/volume.js'
import { checkinDue, useFoodFor, withCheckinsOffToday } from '../lib/checkins.js'
import { eatMeal, withSkip, withWakeWater } from '../lib/nutrition.js'
import { Button } from './ui.jsx'
import Icon from './Icon.jsx'

const SLOT = () => ({ breakfast: t('Breakfast'), snack1: t('Snack'), lunch: t('Lunch'), snack2: t('Snack'), dinner: t('Dinner'), snack3: t('Snack before bed') })
const ASK = () => ({ breakfast: t('Did you have your breakfast?'), lunch: t('Did you have your lunch?'), dinner: t('Did you have your dinner?'), snack1: t('Did you have your snack?'), snack2: t('Did you have your snack?'), snack3: t('Did you have your snack?') })
const HERE = /^\/(home|nutrition|plan|stats)?$/
const clock = () => { const d = new Date(); return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0') }

function Question({ item, date, close, later }) {
  const update = useStore(s => s.update)
  const nav = useNavigate()
  const toast = useUI(s => s.toast)
  const done = fn => { update(fn); close() }
  const stopToday = () => done(s => { s.habitLog = withCheckinsOffToday(s, date) })
  const stopAll = () => { done(s => { s.nutrition = { ...(s.nutrition || {}), checkins: { on: false } } }); toast(t('Check-ins are off. You can turn them back on in your Profile.')) }
  const footer = <div className="ci-off">
    <button type="button" onClick={stopToday}>{t('Don’t remind me today')}</button>
    <button type="button" onClick={stopAll}>{t('Never remind me')}</button>
  </div>
  if (item.kind === 'water') return <div className="ci">
    <span className="ci-i water"><Icon name="drop" /></span>
    <h3>{t('Good morning')}</h3>
    <p>{t('Did you drink a glass of water after waking up?')}</p>
    <div className="ci-btns">
      <Button variant="primary" onClick={() => done(s => { s.habitLog = withWakeWater(s, date, true, glassMlOf(s)) })}>{t('Yes, I did')}</Button>
      <Button variant="tinted" onClick={() => { later('water'); close() }}>{t('Not yet')}</Button>
    </div>
    {footer}
  </div>
  const m = item.meal
  const dish = m.recipe.name + (m.servings !== 1 ? ' ×' + fmtNum(m.servings) : '')
  return <div className="ci">
    <span className="ci-i meal"><Icon name="bowl" /></span>
    <h3>{ASK()[m.slot] || SLOT()[m.slot]}</h3>
    <p><b>{dish}</b><br /><span>{m.at}{m.portion ? ' · ' + m.portion : ''}</span></p>
    <div className="ci-btns col">
      <Button variant="primary" onClick={() => done(s => { eatMeal(s, date, m, true) })}>{t('Yes, I ate it')}</Button>
      <Button variant="tinted" onClick={() => { done(s => { s.habitLog = withSkip(s, date, m.slot, true) }); toast(t('The rest of today is adjusted.')) }}>{t('I skipped it')}</Button>
      <Button variant="tinted" onClick={() => {
        done(s => { s.habitLog = withSkip(s, date, m.slot, true) })
        useFoodFor.getState().set(date, m.slot)
        nav('/nutrition')
        setTimeout(() => { const f = document.getElementById('food-name'); f?.scrollIntoView?.({ block: 'center', behavior: 'smooth' }); f?.focus?.({ preventScroll: true }) }, 350)
      }}>{t('I ate something else')}</Button>
      <Button variant="ghost" onClick={() => { later(m.slot); close() }}>{t('Later')}</Button>
    </div>
    {footer}
  </div>
}

/** Mounted once in the app shell. */
export default function Checkins() {
  const loc = useLocation()
  const ready = useStore(s => s.ready)
  const S = useStore(s => s.S)
  const [opened, setOpened] = useState(0)
  const shown = useRef(new Set()), later = useRef(new Set()), asked = useRef(false)
  useEffect(() => {
    // A new opening: everything may be asked again, "Later" included.
    const fresh = () => { shown.current = new Set(); later.current = new Set(); asked.current = false; setOpened(x => x + 1) }
    onAppActive(fresh)
    const vis = () => { if (document.visibilityState === 'visible') fresh() }
    document.addEventListener('visibilitychange', vis)
    return () => document.removeEventListener('visibilitychange', vis)
  }, [])
  useEffect(() => {
    if (asked.current || !ready || S.active || !HERE.test(loc.pathname) || useUI.getState().sheets.length) return
    const date = todayISO()
    const item = checkinDue(S, date, clock(), later.current)
    if (!item) return
    const key = item.kind === 'water' ? 'water' : item.meal.slot
    if (shown.current.has(key)) return
    // Marked as asked only once it is on the screen: a change in the meantime cancels this timer and asks again.
    const id = setTimeout(() => {
      if (asked.current || shown.current.has(key) || useUI.getState().sheets.length) return
      shown.current.add(key); asked.current = true
      useUI.getState().openSheet(close => <Question item={item} date={date} close={close} later={k => later.current.add(k)} />)
    }, 700)
    return () => clearTimeout(id)
  }, [opened, ready, loc.pathname, S.nutrition?.plan, S.habitLog?.[todayISO()]])
  return null
}
