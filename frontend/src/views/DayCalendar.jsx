// The next two weeks as a calendar for the whole day: workouts with the small things around them.
import { Navigate, useNavigate } from 'react-router-dom'
import { t, dateLocale } from '../lib/i18n.js'
import { useStore } from '../store/useStore.js'
import { isoOf, todayISO } from '../lib/format.js'
import { effectiveRoutines } from '../lib/history.js'
import { dayItemsOn } from '../../../api/coach/core/life.js'
import { nextNight, sleepSettings } from '../../../api/coach/core/sleep.js'
import { featureOn } from '../lib/coach-features.js'
import Icon from '../components/Icon.jsx'
import { DayItemRow, dayItemSheet } from '../components/DayItems.jsx'
import '../agent.css'

const DAYS = 14

export default function DayCalendar() {
  const nav = useNavigate()
  const S = useStore(s => s.S)
  const today = todayISO()
  const sleepOn = useStore(s => featureOn(s, 'sleep'))
  const lifeOn = useStore(s => featureOn(s, 'life'))
  const calendarOn = useStore(s => featureOn(s, 'calendar'))
  const now = new Date(), night = nextNight(S, today, String(now.getHours()).padStart(2, '0') + ':' + String(now.getMinutes()).padStart(2, '0'))
  const start = new Date(today + 'T12:00:00')
  const days = Array.from({ length: DAYS }, (_, i) => { const d = new Date(start); d.setDate(start.getDate() + i); return { iso: isoOf(d), date: d, i } })
  if (!calendarOn) return <Navigate to="/" replace />
  return <div className="narrow">
    <div className="chat-hdr">
      <button className="iconbtn" data-back="/" onClick={() => nav(-1)} aria-label={t('Back')}><Icon name="chevronLeft" /></button>
      <div className="grow"><h1>{t('Your day')}</h1></div>
      {lifeOn && <button className="iconbtn" onClick={() => nav('/about-me')} aria-label={t('About me')}><Icon name="personCircle" /></button>}
    </div>
    {sleepOn && <button type="button" className="dc-sleep" onClick={() => nav('/sleep')}>
      <Icon name="moon" />
      <span><b>{t('Go to sleep by {0}', night.bed)}</b><small>{t('to wake up at {0}', night.wake)}{sleepSettings(S).on ? '' : ' · ' + t('Reminders off')}</small></span>
      <Icon name="chevronRight" className="chev" />
    </button>}
    {days.map(({ iso, date, i }) => {
      const done = (S.workouts || []).filter(w => w.d === iso)
      const planned = done.length ? [] : effectiveRoutines(S, iso)
      const items = dayItemsOn(S, iso)
      return <section key={iso} className={'dc-day' + (i === 0 ? ' today' : '')}>
        <div className="dc-head">
          <h2>{i === 0 ? t('Today') : i === 1 ? t('Tomorrow') : date.toLocaleDateString(dateLocale(), { weekday: 'long' })}
            <span>{date.toLocaleDateString(dateLocale(), { day: 'numeric', month: 'short' })}</span></h2>
          <button type="button" className="iconbtn" onClick={() => dayItemSheet(iso)} aria-label={t('Add to your day') + ', ' + iso}><Icon name="plus" /></button>
        </div>
        {done.map(w => <div key={w.id} className="dc-work done"><Icon name="checkCircle" /><span>{w.name || t('Workout done')}</span></div>)}
        {planned.map(r => <div key={r.id} className="dc-work"><Icon name="dumbbell" /><span>{r.name}</span></div>)}
        {items.map(x => <DayItemRow key={x.id} item={x} />)}
        {!done.length && !planned.length && !items.length && <div className="dc-free">{t('Nothing planned')}</div>}
      </section>
    })}
  </div>
}
