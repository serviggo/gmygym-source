import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useStore } from '../store/useStore.js'
import { useUI } from '../store/useUI.js'
import { t } from '../lib/i18n.js'
import { agentOn, agentStatus, agentSaveProfile } from '../lib/agent-api.js'
import { featureOn, featureRows, setFeatureOff } from '../lib/coach-features.js'
import { aiAllowed } from '../lib/profile-complete.js'
import { personaCard, personaIdOf } from '../lib/coach-personas.js'
import { emptyCoach, CONSENT_VERSION } from '../lib/coach.js'
import { Section, Row, SelectRow, Switch, Button } from './ui.jsx'
import Icon from './Icon.jsx'
import { coachHealthAvailable, askCoachHealth, syncCoachHealth, stopCoachHealth } from '../lib/health-coach.js'
import { enableRead } from '../lib/health-sync.js'
import { isOn, setModule } from '../lib/modules.js'

// Settings → AI Settings: the one place for AI. The go-ahead comes first (the server checks it on
// every AI route and channel), then who coaches, where you talk to them, and what the AI may see,
// switch by switch. Six kinds of information, each on or off; the chat coach reads only what is on,
// and only when it needs it to answer (api/agent/tools.js: every tool checks its switch). The
// choice is kept with the account on the server (PUT /api/agent/profile), so it holds on every
// device. The rules that pick exercises, weights and calories
// are not AI and send nothing anywhere.
const FEATURE_TEXT = () => ({
  chat: ['chat', t('Coach chat'), t('Talk with your AI coach')], photos: ['camera', t('Photos in chat'), t('Send meals, labels and form checks')],
  food_log: ['bowl', t('Food logging by coach'), t('Tell it what you ate and it records it')], reminders: ['bell', t('Coach reminders'), t('Reminders your coach sets for you')],
  training_plans: ['dumbbell', t('AI training plans'), t('New plans, reviews and workout changes')], meal_plans: ['clipboard', t('AI meal plans'), t('Weekly menus and diet changes')],
  gym_scan: ['image', t('Gym photo scan'), t('Read your equipment from photos')], apple_health: ['heart', t('Apple Health insights'), t('Your coach reads your daily health totals')],
  documents: ['file', t('PDF documents'), t('Menus and plans as PDF files')], life: ['personCircle', t('Life coaching'), t('Your coach uses About me and your calendar')],
  web_search: ['globe', t('Web recommendations'), t('Books, films and series from the web')], surprises: ['gift', t('Coach surprises'), t('A small idea now and then')],
  menu_picks: ['qr', t('Restaurant menu picks'), t('Your coach reads a menu and picks for you')],
  calendar: ['calendar', t('Day calendar'), t('Small things around your workouts')], sleep: ['moon', t('Sleep reminders'), t('Tells you when to go to sleep to wake up on time')],
})

/** Everything the coach can do: what the plan includes, and a switch for each. */
export function CoachFeatures() {
  const nav = useNavigate()
  const S = useStore(s => s.S)
  const config = useStore(s => s.config)
  const update = useStore(s => s.update)
  const text = FEATURE_TEXT()
  const flip = (id, v) => {
    if (id === 'sleep') { nav('/sleep'); return }
    update(s => { setFeatureOff(s, id, !v) })
  }
  const planName = config?.plan?.name
  return <Section title={t('Coach features')} footer={t('Turn off anything you do not want. Features your plan does not include are marked with a lock.')}>
    {featureRows(config, S).map(f => { const [icon, title, sub] = text[f.id]; return <Row key={f.id} icon={icon} iconTint={f.included ? 'var(--indigo)' : 'var(--grey)'} title={title}
      subtitle={f.blockedBy ? t('Needs {0}', text[f.blockedBy][1]) : sub} accessory={f.id === 'sleep' && f.included ? 'chevron' : 'none'} onClick={f.id === 'sleep' && f.included ? () => nav('/sleep') : !f.included ? () => nav('/membership') : undefined}>
      {!f.included ? <span className="fe-lock" title={planName}><Icon name="lock" />{t('Upgrade')}</span>
        : f.id === 'sleep' ? <span className="lrow-v">{f.on ? t('On') : t('Off')}</span>
          : <Switch checked={f.on} disabled={!!f.blockedBy} onChange={v => flip(f.id, v)} aria-label={title} />}
    </Row> })}
  </Section>
}

export const SHARE_KEYS = ['training', 'feedback', 'gyms', 'life', 'weight', 'health', 'nutrition']
const KINDS = () => [
  ['training', 'dumbbell', 'var(--acc)', t('Training'), t('Your plan, logged workouts and the calories they burned')],
  ['feedback', 'thumbUp', 'var(--blue)', t('Exercise ratings'), t('Your thumbs up and down and comments on exercises')],
  ['gyms', 'house', 'var(--teal)', t('Gyms and equipment'), t('What your gyms have, dumbbells and plates')],
  ['life', 'personCircle', 'var(--indigo)', t('About me and your day'), t('What you enjoy and your day calendar')],
  ['weight', 'scale', 'var(--green)', t('Body weight'), t('Weigh-ins, goal weight and body measurements')],
  ['health', 'heart', 'var(--red)', t('Health details'), t('Age, sex, height and health conditions')],
  ['nutrition', 'bowl', 'var(--orange)', t('Nutrition'), t('Targets, food log, water and your week of meals')],
]
export const allShared = on => Object.fromEntries(SHARE_KEYS.map(k => [k, !!on]))

/** The switches and the two buttons. `permissions`: { training, … }; `onChange(next)` gets the whole set. */
export function AiSharingSwitches({ permissions, onChange, busy = false }) {
  // About me is on unless switched off, as on the server (api/agent/tools.js), also for a choice saved before it existed.
  const p = { life: true, ...(permissions || {}) }
  const on = SHARE_KEYS.filter(k => p[k]).length
  return <Section title={t('What your coach may look at')} footer={t('Your coach reads only what is switched on here, and only when it needs it to answer you. Nothing here changes what the app itself shows you.')}>
    {KINDS().map(([k, icon, tint, title, sub]) => <Row key={k} icon={icon} iconTint={tint} title={title} subtitle={sub}>
      <Switch checked={!!p[k]} disabled={busy} onChange={v => onChange({ ...allShared(false), ...p, [k]: v })} aria-label={title} />
    </Row>)}
    <div className="row ai-share-all">
      <Button size="sm" disabled={busy || on === SHARE_KEYS.length} onClick={() => onChange({ ...p, ...allShared(true) })}>{t('Share everything')}</Button>
      <Button size="sm" disabled={busy || (on === 0 && !p.appleHealth)} onClick={() => onChange({ ...p, ...allShared(false), ...(p.appleHealth ? { appleHealth: false } : {}) })}>{t('Share nothing')}</Button>
    </div>
  </Section>
}

/** Settings → Share with AI: the go-ahead for AI at all, then what the coach may look at. */
export default function AiSharingPage() {
  const nav = useNavigate()
  const toast = useUI(s => s.toast)
  const S = useStore(s => s.S)
  const update = useStore(s => s.update)
  const plan = useStore(s => s.config?.plan) || null
  const on = useStore(s => agentOn(s))
  const healthOn = useStore(s => featureOn(s, 'apple_health'))
  const [status, setStatus] = useState(null)
  const [failed, setFailed] = useState(false)
  const [busy, setBusy] = useState(false)
  const [hasHealth, setHasHealth] = useState(false)
  useEffect(() => { coachHealthAvailable().then(setHasHealth).catch(() => {}) }, [])
  // Apple's sheet first, then the server's switch, and only then does anything leave the phone.
  const setAppleHealth = async v => {
    if (!v) { stopCoachHealth(); return saveProfile({ permissions: { ...profile.permissions, appleHealth: false } }) }
    try {
      await askCoachHealth()
      await saveProfile({ permissions: { ...profile.permissions, appleHealth: true } })
      await syncCoachHealth({ force: true })
      // A smart scale's weigh-ins come into the log too, under the same Apple Health sheet.
      if (!isOn(useStore.getState().S, 'health')) update(s => { setModule(s, 'health', true) })
      await enableRead('weight', () => useStore.getState().S).catch(() => {})
    } catch { toast(t('Apple Health could not be read. Check its permissions in the Health app.')) }
  }
  const load = () => agentStatus().then(s => { setStatus(s); setFailed(false) }).catch(() => setFailed(true))
  useEffect(() => { if (on) load() }, [on])
  const profile = status?.profile || null
  const paid = !!status?.paid
  const consent = aiAllowed(S, CONSENT_VERSION)
  const persona = personaIdOf(S), coach = personaCard(persona)
  const setConsent = v => update(s => { const co = s.coach || emptyCoach(); s.coach = { ...co, consent: v ? { agreedAt: new Date().toISOString(), version: CONSENT_VERSION } : null } })
  const saveProfile = async patch => {
    const was = profile
    setStatus(x => ({ ...x, profile: { ...x.profile, ...patch } }))     // the switch moves at once; a failed save moves it back
    setBusy(true)
    try { const r = await agentSaveProfile({ displayName: was.displayName, preferredChannel: was.preferredChannel, permissions: was.permissions, ...(was.access ? { access: was.access } : {}), ...patch }); setStatus(x => ({ ...x, profile: r.profile })) }
    catch { setStatus(x => ({ ...x, profile: was })); toast(t('Could not save. Check your connection and try again.')) }
    setBusy(false)
  }
  return <>
    <Section footer={t('A plan or a review the coach writes works from your plan, your workouts, your body weight and your profile answers. With this off, the app writes none and the coach chat in the app stays closed.')}>
      <Row icon="shield" iconTint="var(--green)" title={t('Use the AI coach')} subtitle={t('Your profile, your training and what you allow below go to the AI provider to write plans and answer you. AI can be wrong and is not medical advice.') + ' ' + t('Your AI provider is Google Cloud (Vertex AI) in the EU. It does not train on your data.')}>
        <Switch checked={consent} onChange={setConsent} aria-label={t('Use the AI coach')} />
      </Row>
    </Section>
    {consent && <>
      <Section title={t('Your coach')} footer={coach.about}>
        {on && paid && <Row icon="chat" iconTint="var(--acc)" title={t('Open the chat')} subtitle={coach.name + ' · ' + coach.kind} accessory="chevron" onClick={() => nav('/coach/chat')} />}
        <Row icon="clipboard" iconTint="var(--indigo)" title={t('Coach')} subtitle={t('Plans, suggestions and debriefs, kept')} accessory="chevron" onClick={() => nav('/coach/history')} />
      </Section>
      {on && profile && !paid && <div className="card"><div className="row" style={{ gap: 10, alignItems: 'flex-start' }}>
        <span className="lrow-i" style={{ background: 'var(--purple)' }}><Icon name="chat" /></span>
        <div><div className="lbl2">{t('Paid plan')}</div><b>{t('Your coach, anywhere')}</b>
          <div className="small muted">{t('Chat with your coach in the app, with reminders and photos. Payments are coming soon.')}</div></div>
      </div></div>}
      {on && profile && <AiSharingSwitches permissions={profile.permissions} onChange={permissions => saveProfile({ permissions })} busy={busy} />}
      {on && profile && hasHealth && healthOn && <Section title="Apple Health" footer={t('With this on, daily totals from Apple Health are stored with your account and sent to the AI provider when your coach needs them. Switching it off deletes them from our server. Apple Health itself is not changed.') + ' ' + t('Your AI provider is Google Cloud (Vertex AI) in the EU. It does not train on your data.')}>
        <Row icon="heart" iconTint="var(--red)" title={t('Apple Health records')} subtitle={t('Steps, sleep, heart, body and workouts, as daily totals. Off unless you switch it on.')}>
          <Switch checked={!!profile.permissions?.appleHealth} disabled={busy} onChange={setAppleHealth} aria-label={t('Apple Health records')} />
        </Row>
      </Section>}
      {on && profile && <Section title={t('What your coach may change')} footer={t('Every change is saved in Plan history and can be reverted.')}>
        {[['training', 'dumbbell', 'var(--acc)', t('Training')], ['nutrition', 'bowl', 'var(--orange)', t('Diet plan')], ['life', 'calendar', 'var(--indigo)', t('About me and your day')], ['reminders', 'bell', 'var(--blue)', t('Reminders')]].map(([k, icon, tint, title]) =>
          <SelectRow key={k} icon={icon} iconTint={tint} title={title} value={profile.access?.[k] || (k === 'reminders' || k === 'life' ? 'full' : 'suggest')}
            options={[{ value: 'read', label: t('Read only') }, ...(k === 'reminders' ? [] : [{ value: 'suggest', label: t('Ask me first') }]), { value: 'full', label: t('Can change it itself') }]}
            onChange={v => saveProfile({ access: { ...(profile.access || {}), [k]: v } })} />)}
        <Row icon="history" iconTint="var(--indigo)" title={t('Plan history')} accessory="chevron" onClick={() => nav('/coach/plan-history')} />
        <Row icon="clipboard" iconTint="var(--teal)" title={t('Agent activity')} accessory="chevron" onClick={() => nav('/coach/activity')} />
      </Section>}
      {on && !profile && <div className="sp-empty">{failed ? t('Could not load your choices. Check your connection and try again.') : t('Loading…')}</div>}
      {plan && <Section><Row icon="star" iconTint="var(--acc)" title={t('Membership')} value={plan.name || (plan.ai ? 'Pro' : t('Free'))} accessory="chevron" onClick={() => nav('/membership')} /></Section>}
    </>}
    <CoachFeatures />
    <p className="small dim ai-share-note">{t('Picking exercises, weights, rest times and calories is done by fixed rules on your device and the server. No AI is involved, and nothing is shared for it.')}</p>
  </>
}
