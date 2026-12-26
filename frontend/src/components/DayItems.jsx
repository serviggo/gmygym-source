// The small things on someone's day beside the workouts: a stretch, a walk, a film for tonight
// (api/coach/core/life.js). They can be written by the person or by a coach, and all are optional.
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { t } from '../lib/i18n.js'
import { useStore } from '../store/useStore.js'
import { useUI } from '../store/useUI.js'
import { fmtDate, todayISO } from '../lib/format.js'
import { personaCard, isCoachId } from '../lib/coach-personas.js'
import { ITEM_KINDS, cleanDayItem, dayItemsOn, putDayItem, removeDayItem, toggleDayItem } from '../../../api/coach/core/life.js'
import { nextNight, sleepSettings } from '../../../api/coach/core/sleep.js'
import { featureOn } from '../lib/coach-features.js'
import CardHead from './CardHead.jsx'
import Icon from './Icon.jsx'
import { Button, TextArea, TextField } from './ui.jsx'

export const KIND_ICON = { stretch: 'stretch', walk: 'steps', mind: 'leaf', read: 'note', watch: 'play', listen: 'speaker', social: 'chat', outdoors: 'sun', sleep: 'moon', other: 'star' }
export const kindLabel = () => ({ stretch: t('Stretch'), walk: t('Walk'), mind: t('Calm'), read: t('Read'), watch: t('Watch'), listen: t('Listen'), social: t('People'), outdoors: t('Outdoors'), sleep: t('Wind down'), other: t('Other') })
const newId = () => 'i' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7)

function ItemForm({ date, item, close }) {
  const update = useStore(s => s.update)
  const labels = kindLabel()
  const [f, setF] = useState({ title: item?.title || '', kind: item?.kind || 'stretch', d: item?.d || date, at: item?.at || '', note: item?.note || '' })
  const set = patch => setF(x => ({ ...x, ...patch }))
  const valid = !!cleanDayItem({ ...f })
  const save = () => {
    if (!valid) return
    update(s => { putDayItem(s, item?.id || newId(), { ...item, ...f, at: f.at || undefined, note: f.note }, Date.now(), item?.by || 'you') })
    close()
  }
  return <div className="di-form">
    <h3>{item ? t('Edit') : t('Add to your day')}</h3>
    <TextField value={f.title} maxLength={80} placeholder={t('For example, a 5 minute stretch')} aria-label={t('Title')} onChange={e => set({ title: e.target.value })} />
    <div className="di-kinds" role="group" aria-label={t('Type')}>
      {ITEM_KINDS.map(k => <button key={k} type="button" className={'di-kind' + (f.kind === k ? ' on' : '')} aria-pressed={f.kind === k} onClick={() => set({ kind: k })}><Icon name={KIND_ICON[k]} /><span>{labels[k]}</span></button>)}
    </div>
    <div className="di-when">
      <input type="date" className="field" value={f.d} aria-label={t('Day')} onChange={e => e.target.value && set({ d: e.target.value })} />
      <input type="time" className="field" value={f.at} aria-label={t('Time')} onChange={e => set({ at: e.target.value })} />
    </div>
    <TextArea rows={2} maxLength={240} value={f.note} placeholder={t('Note')} aria-label={t('Note')} onChange={e => set({ note: e.target.value })} />
    <div className="di-btns">
      {item && <Button variant="ghost" className="danger" icon="trash" onClick={() => { update(s => { removeDayItem(s, item.id) }); close() }}>{t('Delete')}</Button>}
      <Button variant="primary" disabled={!valid} onClick={save}>{t('Save')}</Button>
    </div>
  </div>
}
export const dayItemSheet = (date, item = null) => useUI.getState().openSheet(close => <ItemForm date={date} item={item} close={close} />)

/** One item: tick it off, tap it to edit, and its link when a coach found one. */
export function DayItemRow({ item }) {
  const update = useStore(s => s.update)
  const who = isCoachId(item.by) ? personaCard(item.by).name : null
  const label = kindLabel()[item.kind] || item.kind
  return <div className={'di-row' + (item.done ? ' done' : '')}>
    <button type="button" className="di-check" role="checkbox" aria-checked={!!item.done} aria-label={item.title} onClick={() => update(s => { toggleDayItem(s, item.id) })}>
      <Icon name={item.done ? 'check' : KIND_ICON[item.kind] || 'star'} />
    </button>
    <button type="button" className="di-main" aria-label={t('Edit') + ': ' + item.title} onClick={() => dayItemSheet(item.d, item)}>
      <span className="di-title">{item.title}</span>
      <span className="di-sub">{[item.at, item.mins ? t('{0} min', item.mins) : null, label, who].filter(Boolean).join(' · ')}</span>
      {item.note && <span className="di-note">{item.note}</span>}
    </button>
    {item.url && <a className="iconbtn di-link" href={item.url} target="_blank" rel="noopener noreferrer" aria-label={t('Open link') + ': ' + item.title}><Icon name="link" /></a>}
  </div>
}

/** Today's small things on Home, with the calendar one tap away. */
export function YourDayCard({ S }) {
  const nav = useNavigate()
  const today = todayISO()
  const items = dayItemsOn(S, today)
  const done = items.filter(x => x.done).length
  const sleepOn = useStore(st => featureOn(st, 'sleep'))
  const clock = new Date(), night = nextNight(S, today, String(clock.getHours()).padStart(2, '0') + ':' + String(clock.getMinutes()).padStart(2, '0'))
  return <div className="card tap-host your-day">
    <CardHead icon="sunrise" tint="var(--indigo)" eyebrow={t('Your day')}
      title={items.length ? t('{0} of {1} done', done, items.length) : t('Add something small for today')}
      sub={items.length ? fmtDate(today) : t('A stretch, a walk, a film. Your coach can suggest some too.')}
      open={{ onClick: () => nav('/day') }}
      action={<button type="button" className="iconbtn" onClick={() => dayItemSheet(today)} aria-label={t('Add to your day')}><Icon name="plus" /></button>} />
    {items.length > 0 && <div className="di-list">{items.slice(0, 4).map(x => <DayItemRow key={x.id} item={x} />)}</div>}
    {sleepOn && <button type="button" className="dc-sleep in-card" onClick={() => nav('/sleep')}>
      <Icon name="moon" />
      <span><b>{t('Go to sleep by {0}', night.bed)}</b><small>{t('to wake up at {0}', night.wake)}{sleepSettings(S).on ? '' : ' · ' + t('Reminders off')}</small></span>
      <Icon name="chevronRight" className="chev" />
    </button>}
  </div>
}
