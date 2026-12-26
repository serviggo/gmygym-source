// When to go to sleep to wake up on time: the sleep goal, the wake-up times and the reminders
// (api/coach/core/sleep.js). Works without AI, so a plan can include it without the coach.
import { useNavigate } from 'react-router-dom'
import { t, dateLocale } from '../lib/i18n.js'
import { useStore } from '../store/useStore.js'
import { useUI } from '../store/useUI.js'
import { todayISO } from '../lib/format.js'
import { MOBILE, syncReminder } from '../lib/mobile.js'
import { enablePush, pushSupported } from '../lib/push.js'
import { featureOn } from '../lib/coach-features.js'
import { SLEEP_HOURS, WIND_DOWN_MIN, FALL_ASLEEP_MIN, nextNight, setWakeOn, shiftDay, sleepSettings, wakeOn } from '../../../api/coach/core/sleep.js'
import Icon from '../components/Icon.jsx'
import { Button, Row, Section, Segmented, SelectRow, Switch } from '../components/ui.jsx'
import '../agent.css'

const clock = () => { const d = new Date(); return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0') }
const tzNow = () => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone } catch { return 'UTC' } }
export const dayName = (date, today) => (date === today ? t('Today') : date === shiftDay(today, 1) ? t('Tomorrow')
  : new Date(date + 'T12:00:00').toLocaleDateString(dateLocale(), { weekday: 'long' }))

export default function SleepPlan() {
  const nav = useNavigate()
  const S = useStore(s => s.S)
  const update = useStore(s => s.update)
  const allowed = useStore(s => featureOn(s, 'sleep'))
  const toast = useUI(s => s.toast)
  const set = sleepSettings(S)
  const p = S.nutrition?.profile || {}
  const today = todayISO(), tomorrow = shiftDay(today, 1)
  const night = nextNight(S, today, clock())
  const once = wakeOn(S, tomorrow).from === 'day' ? wakeOn(S, tomorrow).wake : ''
  const save = patch => update(s => {
    const n = s.nutrition || {}, r = n.reminders || {}
    s.nutrition = { ...n, reminders: { ...r, tz: tzNow(), sleep: { ...sleepSettings(s), ...patch } } }
  })
  const setProfile = patch => update(s => { const n = s.nutrition || {}; s.nutrition = { ...n, profile: { ...(n.profile || {}), ...patch } } })
  const toggle = async v => {
    save({ on: v })
    if (MOBILE) {
      const ok = await syncReminder(useStore.getState().S, v)
      if (v && !ok) toast(t('Notifications are off for this app. Turn them on in the phone’s settings.'))
    } else if (v && pushSupported()) { try { await enablePush() } catch { toast(t('This browser did not allow notifications.')) } }
    else if (v) toast(t('This browser can’t show reminders. The phone app can.'))
  }
  const back = <div className="chat-hdr">
    <button className="iconbtn" data-back="/day" onClick={() => nav(-1)} aria-label={t('Back')}><Icon name="chevronLeft" /></button>
    <div className="grow"><h1>{t('Sleep')}</h1></div>
  </div>
  if (!allowed) return <div className="narrow">{back}
    <div className="sp-empty">{t('Sleep reminders are not in your plan.')}</div>
    <div style={{ textAlign: 'center' }}><Button variant="tinted" onClick={() => nav('/membership')}>{t('Membership')}</Button></div>
  </div>
  return <div className="narrow">
    {back}
    <div className="card sl-hero">
      <span className="lbl2">{t('Go to sleep by')}</span>
      <div className="sl-times">
        <span><Icon name="moon" /><b>{night.bed}</b><i>{dayName(night.bedDate, today)}</i></span>
        <span className="sl-line" aria-hidden="true"><i>{t('{0} h', String(night.hours))}</i></span>
        <span><Icon name="sunrise" /><b>{night.wake}</b><i>{dayName(night.wakeDate, today)}</i></span>
      </div>
      <p>{t('This gives you {0} hours of sleep, with {1} minutes to fall asleep.', String(night.hours), FALL_ASLEEP_MIN)}</p>
    </div>
    <Section footer={t('Reminders work out your bedtime from your next wake-up, and follow your weekend times.')}>
      <Row icon="bell" iconTint="var(--indigo)" title={t('Sleep reminders')} subtitle={t('Tells you when to go to sleep to wake up on time')}>
        <Switch checked={set.on} onChange={toggle} aria-label={t('Sleep reminders')} />
      </Row>
      <SelectRow icon="moon" iconTint="var(--purple)" title={t('Wind-down reminder')} value={String(set.windDown)}
        options={WIND_DOWN_MIN.map(m => ({ value: String(m), label: m ? t('{0} min before', m) : t('Off') }))} onChange={v => save({ windDown: Number(v) })} />
    </Section>
    <Section title={t('Sleep goal')} footer={t('Most adults need at least 7 hours a night.')}>
      <div className="am-box"><Segmented value={String(set.hours)} onChange={v => save({ hours: Number(v) })}
        options={SLEEP_HOURS.map(h => ({ value: String(h), label: t('{0} h', String(h)) }))} /></div>
    </Section>
    <Section title={t('Wake-up times')}>
      <label className="lrow sl-wake"><span className="lrow-m"><span className="lrow-t">{t('Wake up')}</span></span>
        <input type="time" className="lrow-in" value={p.wake || '07:00'} aria-label={t('Wake up')} onChange={e => e.target.value && setProfile({ wake: e.target.value })} /></label>
      <label className="lrow sl-wake"><span className="lrow-m"><span className="lrow-t">{t('Wake up on the weekend')}</span></span>
        <input type="time" className="lrow-in" value={p.wakeWeekend || p.wake || '07:00'} aria-label={t('Wake up on the weekend')} onChange={e => e.target.value && setProfile({ wakeWeekend: e.target.value })} /></label>
      <label className="lrow sl-wake"><span className="lrow-m"><span className="lrow-t">{t('Tomorrow only')}</span>
        <span className="lrow-s">{once ? t('Your usual time comes back after tomorrow.') : t('Set a different time for one morning.')}</span></span>
        <input type="time" className="lrow-in" value={once} aria-label={t('Tomorrow only')} onChange={e => update(s => { setWakeOn(s, tomorrow, e.target.value || null) })} /></label>
      {once && <Row icon="undo" iconTint="var(--grey)" title={t('Back to my usual time')} onClick={() => update(s => { setWakeOn(s, tomorrow, null) })} />}
    </Section>
  </div>
}
