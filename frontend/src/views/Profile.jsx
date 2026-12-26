// Your profile (afitapp): everything the Coach, the dietitian and the coach chat work from,
// filled in once, here, instead of answered in a chat. Until it is complete (lib/profile-complete.js)
// those screens send people here (`?then=coach|nutrition|chat` brings them back after).
//
//   About you      sex, birth year, height            S.nutrition.profile
//   Training       goal, experience, days, length     S.coach.profile
//   Food           weight goal, activity, diet…       S.nutrition.profile
//   Your day       wake-up and bedtime, the weekend   S.nutrition.profile
//   Where you live country                           S.country
// and, with the coach agent on (api/agent/): photo and the name the coach uses. Everything about AI
// (the go-ahead, who coaches, what it may see) is in Settings → AI Settings.
import { DEFAULT_USER } from '../lib/brand.js'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { t, getLang } from '../lib/i18n.js'
import { useStore } from '../store/useStore.js'
import { useUI } from '../store/useUI.js'
import { Section, Row, Button, Switch, SelectRow, Segmented, TextField, NumberField } from '../components/ui.jsx'
import Icon from '../components/Icon.jsx'
import RangeField from '../components/RangeField.jsx'
import { emptyCoach, defaultTrainingDays, CONSENT_VERSION } from '../lib/coach.js'
import { personaCard, personaIdOf } from '../lib/coach-personas.js'
import { requestPlan, isDeclined, JOB_ERRORS } from '../lib/coach-api.js'
import { AiSharingSwitches } from '../components/AiSharing.jsx'
import { featureOn } from '../lib/coach-features.js'
import { MEALS_TEXT } from '../lib/meals-text.js'
import { agentOn, agentStatus, agentSaveProfile, agentSavePhoto, agentImage, PHOTO_PATH } from '../lib/agent-api.js'
import { shrinkImage, PROFILE_IMAGE_PX } from '../lib/agent-chat.js'
import { profileGaps } from '../lib/profile-complete.js'
import { ACTIVITY, DIET_GOALS, DIETS, cleanNutrition, COUNTRY_CODES, countryOf, countryName, defaultWeekend, targetsFor, manualWaterMl, withWaterMode } from '../lib/nutrition.js'
import { volUnitOf, volNumber, volLabel, volText, mlFrom } from '../lib/volume.js'
import { menuSheet } from '../sheets.jsx'
import '../agent.css'
import { ProfilePhoto, rememberProfilePhoto } from '../components/ProfilePhoto.jsx'

const said = e => (e && e.status && e.message) || t('The server didn’t answer. Try again in a moment.')
const GOALS = () => [['strength', t('Get stronger')], ['muscle', t('Build muscle')], ['shape', t('Shape and tone')], ['general', t('General fitness')], ['fatloss', t('Lose fat')], ['cardio', t('Cardio and stamina')], ['endurance', t('Endurance')]]
const EXPERIENCE = () => [['new', t('New to lifting')], ['returning', t('Coming back after a break')], ['regular', t('Training regularly')]]
const ACTIVITY_TEXT = () => ({ sedentary: t('Mostly sitting'), light: t('Lightly active'), moderate: t('Active'), active: t('Very active'), athlete: t('Hard physical work or two sessions a day') })
const WEIGHT_GOAL = () => ({ lose: t('Lose fat'), maintain: t('Keep my weight'), gain: t('Gain weight') })
const DIET_TEXT = () => ({ omnivore: t('Everything'), vegetarian: t('Vegetarian'), vegan: t('Vegan'), pescatarian: t('Pescatarian'), halal: t('Halal'), lowcarb: t('Low carb') })
const GAP_TEXT = () => ({ sex: t('Sex'), birthYear: t('Birth year'), heightCm: t('Height'), goal: t('Goal'), experience: t('Experience'), daysPerWeek: t('Days a week'), sessionMin: t('Session length'), consent: t('The go-ahead for the AI coach') })
const SHORT_DAY = d => new Date(2024, 0, 7 + d).toLocaleDateString(getLang(), { weekday: 'short' })


// A text that is written to the profile when the field is left, not on every key.
function TextRow({ label, value, onCommit, placeholder, max = 200 }) {
  const [v, setV] = useState(value || '')
  useEffect(() => { setV(value || '') }, [value])
  return <>
    <label className="lrow"><span className="lrow-m"><span className="lrow-t">{label}</span></span></label>
    <div className="lrow"><TextField value={v} maxLength={max} placeholder={placeholder} aria-label={label} onChange={e => setV(e.target.value)} onBlur={() => { if (v !== (value || '')) onCommit(v) }} /></div>
  </>
}
// One choice of a few, nothing picked until one is: a segmented control would show its first option as chosen.
function Chips({ value, onChange, options, label }) {
  return <span className="chips prof-chips" role="radiogroup" aria-label={label}>
    {options.map(([v, text]) => <button key={v} type="button" role="radio" aria-checked={value === v} className={'chip' + (value === v ? ' on' : '')} onClick={() => onChange(v)}>{text}</button>)}
  </span>
}
function TimeRow({ label, value, onChange }) {
  return <label className="lrow"><span className="lrow-m"><span className="lrow-t">{label}</span></span>
    <input type="time" className="lrow-in prof-time" value={value || ''} aria-label={label} onChange={e => e.target.value && onChange(e.target.value)} /></label>
}

export default function ProfilePage() {
  const nav = useNavigate()
  const [params] = useSearchParams()
  const then = params.get('then')
  const toast = useUI(s => s.toast)
  const user = useStore(s => s.user)
  const S = useStore(s => s.S)
  const update = useStore(s => s.update)
  const on = useStore(s => agentOn(s))
  const lifeOn = useStore(s => featureOn(s, 'life'))
  const [st, setSt] = useState(null)
  const [photo, setPhoto] = useState(null)
  const [busy, setBusy] = useState(false)
  const file = useRef(null)

  const load = async () => {
    try {
      const s = await agentStatus()
      setSt(s)
      if (s.profile.hasPhoto) agentImage(PHOTO_PATH + '?v=' + Date.now()).then(url => { setPhoto(url); rememberProfilePhoto(user?.id, url) }).catch(() => {})
    } catch (e) { setSt({ error: said(e) }) }
  }
  useEffect(() => { if (on) load() }, [on])

  const n = cleanNutrition(S.nutrition?.profile)
  const c = S.coach?.profile || {}
  const country = countryOf(S)
  const weekend = n.weekend.length ? n.weekend : defaultWeekend(country)
  const gaps = profileGaps(S, CONSENT_VERSION)
  const lang = getLang()
  const countries = useMemo(() => COUNTRY_CODES.map(k => ({ value: k, label: countryName(k, lang) })).sort((a, b) => a.label.localeCompare(b.label, lang)), [lang])

  const setUnit = useStore(s => s.setUnit)
  const plan = useStore(s => s.config?.plan) || null
  const lb = S.unit === 'lb'
  // The same two honest choices as Settings: convert the stored weights, or only the label.
  const switchUnit = v => {
    if (v === (S.unit || 'kg')) return
    menuSheet({
      title: t('Convert to {0}?', v),
      subtitle: t('Every stored weight (logged sets, working weights, routine targets, body weight, bar weights) is in {0}. Convert the numbers, or keep them and only change the label?', S.unit || 'kg'),
      items: [
        { icon: 'calculator', label: t('Convert the numbers'), onClick: () => setUnit(v) },
        { icon: 'pencil', label: t('Keep the numbers, change the label'), onClick: () => setUnit(v, { convert: false }) },
      ],
    })
  }
  const water = S.nutrition?.water || {}
  const manualMl = manualWaterMl(S)
  const tg = targetsFor(S)
  const autoMl = tg && !tg.missing ? (tg.waterAuto ?? tg.waterMl) : null
  const setWater = (mode, ml) => update(s => { s.nutrition = { ...(s.nutrition || {}), water: withWaterMode(s, mode, ml) } })
  const setFood = patch => update(s => { const x = s.nutrition || {}; s.nutrition = { ...x, profile: cleanNutrition({ ...(x.profile || {}), ...patch }) } })
  const setTraining = patch => update(s => {
    const co = s.coach || emptyCoach()
    const next = { ...(co.profile || {}), ...patch }
    if (patch.daysPerWeek) next.preferredDays = defaultTrainingDays(patch.daysPerWeek)
    if (!Array.isArray(next.equipment)) next.equipment = []
    s.coach = { ...co, profile: next }
  })
  const toggleWeekend = d => setFood({ weekend: weekend.includes(d) ? weekend.filter(x => x !== d) : [...weekend, d] })

  const saveAgent = async patch => {
    const p = { displayName: st.profile.displayName, preferredChannel: st.profile.preferredChannel, permissions: st.profile.permissions, ...patch }
    try { const r = await agentSaveProfile(p); setSt(s => ({ ...s, profile: r.profile })) } catch (e) { toast(said(e)) }
  }
  const pickPhoto = async e => {
    const f = e.target.files?.[0]
    e.target.value = ''
    if (!f) return
    setBusy(true)
    try { const url = await shrinkImage(f, PROFILE_IMAGE_PX, 0.85); await agentSavePhoto(url); setPhoto(url); rememberProfilePhoto(user?.id, url); toast(t('Photo saved')) } catch (err) { toast(said(err)) }
    setBusy(false)
  }
  const buildPlan = async () => {
    setBusy(true)
    try { await requestPlan(S.coach.profile); nav('/coach', { replace: true }) } catch (e) { if (!isDeclined(e)) toast(JOB_ERRORS[e.data?.code] || e.message || t('Could not ask the Coach')) }
    setBusy(false)
  }
  const persona = personaIdOf(S)
  const coach = personaCard(persona)
  const p = st?.profile
  const paid = !!st?.paid

  return <div className="narrow profile">
    <div className="hdr">
      <button className="iconbtn" data-back="/home" onClick={() => (window.history.state?.idx > 0 ? nav(-1) : nav('/home'))} aria-label={t('Back')}><Icon name="chevronLeft" /></button>
      <div style={{ flex: 1, marginInlineStart: 12 }}><h1>{t('Your profile')}</h1></div>
    </div>
    <div className="prof-top">
      <button type="button" className="prof-photo-btn" onClick={() => file.current?.click()} disabled={!on || busy} aria-label={t('Change photo')}>
        <ProfilePhoto src={photo} name={p?.displayName || user?.name || DEFAULT_USER} />
        {on && <span className="prof-photo-edit"><Icon name="camera" /></span>}
      </button>
      <input ref={file} type="file" accept="image/*" hidden onChange={pickPhoto} />
      <div className="prof-name">{p?.displayName || user?.name || DEFAULT_USER || t('You')}</div>
    </div>

    {gaps.length > 0
      ? <div className="card prof-todo" role="status">
        <b>{t('Finish your profile to use the Coach, the dietitian and the coach chat.')}</b>
        <div className="small muted">{t('Still missing: {0}', gaps.map(g => GAP_TEXT()[g]).join(', '))}</div>
      </div>
      : then && <div className="card prof-todo done">
        <b>{t('Your profile is complete.')}</b>
        <div className="row" style={{ gap: 8, marginTop: 8, flexWrap: 'wrap' }}>
          {then === 'coach' && !(S.routines || []).length && <Button variant="primary" icon="sparkles" disabled={busy} onClick={buildPlan}>{t('Build my plan')}</Button>}
          <Button onClick={() => nav(then === 'nutrition' ? '/nutrition' : then === 'chat' ? '/coach/chat' : '/coach', { replace: true })}>{t('Continue')}</Button>
        </div>
      </div>}

    <Section title={t('About you')}>
      <div className="lrow"><span className="lrow-m"><span className="lrow-t">{t('Sex')}</span></span>
        <Chips value={n.sex} onChange={v => setFood({ sex: v })} options={[['female', t('Female')], ['male', t('Male')], ['other', t('Other')]]} label={t('Sex')} /></div>
      <label className="lrow"><span className="lrow-m"><span className="lrow-t">{t('Birth year')}</span></span>
        <RangeField className="lrow-in" value={n.birthYear ?? null} min={1900} max={new Date().getFullYear() - 10} placeholder="1990" aria-label={t('Birth year')} onCommit={v => setFood({ birthYear: v })} /></label>
      <label className="lrow"><span className="lrow-m"><span className="lrow-t">{t('Height')}</span><span className="lrow-s">{lb ? 'in' : 'cm'}</span></span>
        <RangeField className="lrow-in" value={n.heightCm == null ? null : lb ? Math.round(n.heightCm / 2.54) : n.heightCm} min={lb ? 40 : 100} max={lb ? 98 : 250} placeholder={lb ? '67' : '170'} aria-label={t('Height')}
          onCommit={v => setFood({ heightCm: v == null ? null : Math.round(v * (lb ? 2.54 : 1)) })} /></label>
      {on && p && <TextRow label={t('Name your coach calls you')} value={p.displayName} placeholder={user?.name} max={60} onCommit={v => saveAgent({ displayName: v })} />}
    </Section>

    {plan && <Section title={t('Membership')}>
      <Row icon="star" iconTint="var(--acc)" title={plan.name || (plan.ai ? 'Pro' : t('Free'))} accessory="chevron" onClick={() => nav('/membership')}
        subtitle={plan.ai ? (plan.credits == null ? t('AI credits: no limit') : t('{0} AI credits left', plan.credits)) : t('AI coach, dietitian and AI plans are part of Pro')} />
    </Section>}

    <Section title={t('Units')} footer={t('Lengths follow the weight unit: centimetres with kg, inches with lb. Everything is stored the same way, so you can switch at any time.')}>
      <div className="lrow"><span className="lrow-m"><span className="lrow-t">{t('Weight')}</span></span>
        <Segmented value={S.unit === 'lb' ? 'lb' : 'kg'} onChange={switchUnit} options={[{ value: 'kg', label: 'kg' }, { value: 'lb', label: 'lb' }]} /></div>
      <div className="lrow"><span className="lrow-m"><span className="lrow-t">{t('Water and drinks')}</span></span>
        <Segmented value={volUnitOf(S)} onChange={v => update(s => { s.volUnit = v })} options={[{ value: 'ml', label: 'l' }, { value: 'oz', label: 'fl oz' }]} /></div>
    </Section>

    <Section title={t('Training')} footer={t('Your equipment comes from your gym, set it up under Choose your gym.')}>
      <SelectRow icon="target" iconTint="var(--acc)" title={t('Goal')} value={c.goal || ''} onChange={v => setTraining({ goal: v })}
        options={[...(c.goal ? [] : [{ value: '', label: t('Pick one') }]), ...GOALS().map(([value, label]) => ({ value, label }))]} />
      <SelectRow icon="trophy" iconTint="var(--yellow)" title={t('Experience')} value={c.experience || ''} onChange={v => setTraining({ experience: v })}
        options={[...(c.experience ? [] : [{ value: '', label: t('Pick one') }]), ...EXPERIENCE().map(([value, label]) => ({ value, label }))]} />
      <div className="lrow"><span className="lrow-m"><span className="lrow-t">{t('Days a week')}</span></span>
        <Chips value={c.daysPerWeek ? String(c.daysPerWeek) : null} onChange={v => setTraining({ daysPerWeek: Number(v) })} options={['1', '2', '3', '4', '5', '6', '7'].map(v => [v, v])} label={t('Days a week')} /></div>
      <SelectRow icon="timer" iconTint="var(--orange)" title={t('Session length')} value={String(c.sessionMin || '')} onChange={v => setTraining({ sessionMin: Number(v) })}
        options={[...(c.sessionMin ? [] : [{ value: '', label: t('Pick one') }]), ...[20, 30, 45, 60, 75, 90, 120].map(m => ({ value: String(m), label: t('{0} min', m) }))]} />
      <TextRow label={t('Injuries or limits')} value={c.limitations} placeholder={t('For example: sore left knee, no overhead pressing')} max={300} onCommit={v => setTraining({ limitations: v })} />
    </Section>

    <Section title={t('Food')} footer={t('Allergies are checked in every recipe the dietitian writes. Separate them with commas.')}>
      <SelectRow icon="scale" iconTint="var(--teal)" title={t('Weight goal')} value={n.goal} options={DIET_GOALS.map(k => ({ value: k, label: WEIGHT_GOAL()[k] }))} onChange={v => setFood({ goal: v })} />
      <SelectRow icon="figureRun" iconTint="var(--green)" title={t('How active are you?')} value={n.activity} options={Object.keys(ACTIVITY).map(k => ({ value: k, label: ACTIVITY_TEXT()[k] }))} onChange={v => setFood({ activity: v })} stackedValue />
      <SelectRow icon="bowl" iconTint="var(--orange)" title={t('Diet')} value={n.diet} options={DIETS.map(k => ({ value: k, label: DIET_TEXT()[k] }))} onChange={v => setFood({ diet: v })} />
      <TextRow label={t('Allergies and intolerances')} value={n.allergies.join(', ')} placeholder={t('For example: peanuts, lactose, gluten')} max={300} onCommit={v => setFood({ allergies: v })} />
      <TextRow label={t('Foods you like')} value={n.likes} placeholder={t('For example: chicken, lentils, soups')} onCommit={v => setFood({ likes: v })} />
      <TextRow label={t('Foods you don’t like')} value={n.dislikes} placeholder={t('For example: mushrooms, liver')} onCommit={v => setFood({ dislikes: v })} />
      <TextRow label={t('Health conditions')} value={n.conditions} placeholder={t('For example: type 2 diabetes, pregnancy')} onCommit={v => setFood({ conditions: v })} />
      <Row icon="bowl" iconTint="var(--orange)" title={t('Meal check-ins')} subtitle={t('When you open the app, it asks about the water after waking and the meal whose time has come')}>
        <Switch checked={S.nutrition?.checkins?.on !== false} onChange={v => update(s => { s.nutrition = { ...(s.nutrition || {}), checkins: { on: v } } })} aria-label={t('Meal check-ins')} />
      </Row>
      <div className="lrow"><span className="lrow-m"><span className="lrow-t">{t('Meals a day')}</span><span className="lrow-s">{MEALS_TEXT()[n.mealsPerDay]}</span></span>
        <Segmented value={String(n.mealsPerDay)} onChange={v => setFood({ mealsPerDay: Number(v) })} options={['3', '4', '5', '6'].map(v => ({ value: v, label: v }))} /></div>
      <SelectRow icon="timer" iconTint="var(--yellow)" title={t('Time to cook')} value={String(n.cookMin)} options={[15, 30, 45, 60, 90].map(m => ({ value: String(m), label: t('Up to {0} min', m) }))} onChange={v => setFood({ cookMin: Number(v) })} />
      <div className="lrow"><span className="lrow-m"><span className="lrow-t">{t('Water target')}</span>
        <span className="lrow-s">{water.mode === 'manual' ? t('Used as it is every day, training days included') : autoMl ? t('Automatic: {0} on a rest day, about 0.5 l more per hour of training', volText(autoMl, S)) : t('Automatic once your weight and height are in')}</span></span>
        <Segmented value={water.mode === 'manual' ? 'manual' : 'auto'} onChange={v => setWater(v, water.ml ?? autoMl ?? 2500)} options={[{ value: 'auto', label: t('Automatic') }, { value: 'manual', label: t('Manual') }]} /></div>
      {water.mode === 'manual' && <label className="lrow"><span className="lrow-m"><span className="lrow-t">{t('Your daily water')}</span><span className="lrow-s">{autoMl ? t('Automatic would be {0}', volText(autoMl, S)) : volLabel(S)}</span></span>
        <RangeField className="lrow-in" decimal={volUnitOf(S) !== 'oz'} value={volNumber(manualMl ?? water.ml ?? 2500, S)} min={volUnitOf(S) === 'oz' ? 17 : 0.5} max={volUnitOf(S) === 'oz' ? 270 : 8} aria-label={t('Your daily water')} onCommit={v => v != null && setWater('manual', mlFrom(v, S))} /><span className="lrow-s" style={{ marginInlineStart: 6 }}>{volLabel(S)}</span></label>}
      <div className="lrow"><span className="lrow-m"><span className="lrow-t">{t('Budget')}</span></span>
        <Segmented value={n.budget} onChange={v => setFood({ budget: v })} options={[{ value: 'low', label: t('Low') }, { value: 'medium', label: t('Medium') }, { value: 'high', label: t('High') }]} /></div>
    </Section>

    <Section title={t('Your day')} footer={t('Water and meal reminders follow these times, and the weekend ones on your weekend days.')}>
      <TimeRow label={t('Wake up')} value={n.wake} onChange={v => setFood({ wake: v })} />
      <TimeRow label={t('Go to sleep')} value={n.sleep} onChange={v => setFood({ sleep: v })} />
      <div className="lrow prof-weekend"><span className="lrow-m"><span className="lrow-t">{t('Your weekend')}</span></span>
        <span className="chips">{[1, 2, 3, 4, 5, 6, 0].map(d => <button key={d} type="button" className={'chip' + (weekend.includes(d) ? ' on' : '')} aria-pressed={weekend.includes(d)} onClick={() => toggleWeekend(d)}>{SHORT_DAY(d)}</button>)}</span></div>
      <TimeRow label={t('Wake up on the weekend')} value={n.wakeWeekend || n.wake} onChange={v => setFood({ wakeWeekend: v })} />
      <TimeRow label={t('Go to sleep on the weekend')} value={n.sleepWeekend || n.sleep} onChange={v => setFood({ sleepWeekend: v })} />
    </Section>

    <Section title={t('Where you live')} footer={t('The dietitian cooks with what is normal and easy to buy there.')}>
      <SelectRow icon="globe" iconTint="var(--blue)" title={t('Country')} value={country || ''} options={countries} search
        onChange={v => update(s => { s.country = v })} />
    </Section>

    <Section>
{lifeOn && <Row icon="personCircle" iconTint="var(--indigo)" title={t('About me')} subtitle={t('What you enjoy, for your coach')} accessory="chevron" onClick={() => nav('/about-me')} />}
      <Row icon="sparkles" iconTint="var(--purple)" title={t('AI Settings')} subtitle={coach.name + ' · ' + coach.kind} value={gaps.includes('consent') ? t('Off') : t('On')} accessory="chevron" onClick={() => nav('/settings/ai')} />
    </Section>
    {on && st?.error && <Section><Row icon="warning" iconTint="var(--orange)" title={st.error} /></Section>}
  </div>
}
