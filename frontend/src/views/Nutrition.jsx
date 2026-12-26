// afitapp's health coach: food, water and the week (lib/nutrition.js keeps the rules).
//
//   /nutrition              today: water, the day's targets, today's meals from the dietitian's
//                           week, the dietitian, the reminders
//   /nutrition/week         the week: training days, meals, habits, the shopping list, as a PDF too
//   /nutrition/recipe/:id   one recipe, as a PDF too
//   /nutrition/profile      what the targets and the dietitian work from, and the country
//
// The dietitian is the Coach's `diet` job (api/coach/prompts/diet.md): its answer arrives as the
// pending proposal, and this screen takes it into S.nutrition.plan the moment it sees it (the one
// before is kept as prevPlan), so the week is in the synced state, on every device, from then on.
// The targets and the water log are the app's own and need no AI, so the free plan has them too.
import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate, useParams, Navigate } from 'react-router-dom'
import { t, getLang } from '../lib/i18n.js'
import { useStore } from '../store/useStore.js'
import { useUI } from '../store/useUI.js'
import { Section, Row, Button, Switch, Segmented, SelectRow, TextArea, TextField, NumberField, Check, SearchField } from '../components/ui.jsx'
import Icon from '../components/Icon.jsx'
import AiWarning from '../components/AiWarning.jsx'
import RangeField from '../components/RangeField.jsx'
import { FoodAdd, FoodEntry, FoodEditor } from '../components/FoodLog.jsx'
import { searchFoods, myFoodList, changedFoods, withOwnFood, withoutOwnFood, unitName } from '../lib/foods.js'
import { UnitSelect } from '../components/FoodLog.jsx'
import { glassMlOf, volNumber, volLabel, volText, smallVolText } from '../lib/volume.js'
import { RESET_STEPS, resetOn, withResetStep, weightJump } from '../lib/water-reset.js'
import { waterDay } from '../lib/water-day.js'
import '../menu.css'
import { confirmSheet } from '../sheets.jsx'
import { MOBILE, syncReminder } from '../lib/mobile.js'
import { DEMO } from '../lib/demo.js'
import { todayISO, isoOf, fmtNum } from '../lib/format.js'
import { effectiveRoutineIds } from '../lib/history.js'
import { coachAvailable, CONSENT_VERSION } from '../lib/coach.js'
import { personaCard, personaIdOf } from '../lib/coach-personas.js'
import { CoachAvatar } from '../components/CoachPicker.jsx'
import { setChatDraft } from '../lib/agent-chat.js'
import { menuSheet } from '../components/MenuPicks.jsx'
import { MEALS_TEXT } from '../lib/meals-text.js'
import { agentOn } from '../lib/agent-api.js'
import { featureOn } from '../lib/coach-features.js'
import { profileComplete, aiAllowed } from '../lib/profile-complete.js'
import { burnedOf } from '../lib/week-targets.js'
import { useCoachStatus, requestDiet, resolvePending, jobErrorText, isDeclined, JOB_ERRORS } from '../lib/coach-api.js'
import { coachIsPaidOnly } from '../lib/plan.js'
import { pushSupported, enablePush } from '../lib/push.js'
import { printDocument } from '../lib/print-doc.js'
import { recipePrintHtml, weekPrintHtml } from '../lib/recipe-print.js'
import {
  foodOn, GLASS_ML, ACTIVITY, DIET_GOALS, DIETS, profileOf, targetsFor, dayLog, withWater, withMeal, withSkip, waterDays, waterBaseOf, withWaterMode, manualWaterMl, WATER_MANUAL_MIN, WATER_MANUAL_MAX,
  planDay, planDayNumber, recipeOf, recipeDays, DRINKS, CAFFEINE_LIMIT_MG, drinksOn, withDrink, waterGoal, dayIntake, intakeDays, withFood, withoutFood, withDayTarget, withWakeWater, dayMenu, SNACKS_BY_ID, eatMeal, countryOf, countryName, COUNTRY_CODES, slotsFor, DEFAULT_MEAL_TIMES, cleanNutrition
} from '../lib/nutrition.js'

const DRINK_ICON = { espresso: 'espresso', double: 'doubleEspresso', coffee: 'mug', turkish: 'cezve', latte: 'latte', tea: 'tea', green: 'greenTea', cola: 'can', energy: 'energyCan' }
const DRINK_TEXT = () => ({ espresso: t('Espresso'), double: t('Double espresso'), coffee: t('Coffee'), turkish: t('Turkish coffee'), latte: t('Latte'), tea: t('Tea'), green: t('Green tea'), cola: t('Cola'), energy: t('Energy drink') })
const SLOT = () => ({ breakfast: t('Breakfast'), snack1: t('Snack'), lunch: t('Lunch'), snack2: t('Snack'), dinner: t('Dinner'), snack3: t('Snack before bed') })
const DAYS = () => [null, t('Monday'), t('Tuesday'), t('Wednesday'), t('Thursday'), t('Friday'), t('Saturday'), t('Sunday')]
const tz = () => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC' } catch { return 'UTC' } }

function Header({ title, sub, back, children }) {
  const nav = useNavigate()
  return <div className="hdr">
    {back && <button className="iconbtn" data-back={back} onClick={() => nav(back)} aria-label={t('Back')}><Icon name="chevronLeft" /></button>}
    <div style={{ flex: 1, marginInlineStart: back ? 12 : 0, minWidth: 0 }}><h1>{title}</h1>{sub && <div className="sub">{sub}</div>}</div>
    {children}
  </div>
}

/** The dietitian on this device: on, paid only, or not here. */
function useDietitian() {
  const config = useStore(s => s.config)
  const user = useStore(s => s.user)
  const coachMode = useStore(s => s.coachLocal?.mode)
  const on = coachAvailable(config, user, { demo: DEMO, mobile: MOBILE, coachMode }) && !DEMO
  return { on, paidOnly: !on && coachIsPaidOnly(config) }
}

/* ---------------- water ---------------- */

export function WaterCard({ S, update, target, compact = false }) {
  const today = todayISO()
  // Tea, coffee and the rest count as water; training adds to the target (lib/water-day.js).
  const w = waterDay(S, today, target)
  const ml = w.drunk
  const glass = glassMlOf(S)
  const goal = w.goal
  const drinks = drinksOn(S, today)
  const drink = (k, d) => update(s => { s.habitLog = withDrink(s, today, k, d) })
  const pct = Math.min(100, Math.round((ml / goal) * 100))
  const add = d => update(s => { s.habitLog = withWater(s, today, d) })
  const week = waterDays(S, today, 7)
  const top = Math.max(goal, ...week.map(d => d.ml))
  return <div className="card water-card">
    <div className="water-top">
      <span className="water-ic" aria-hidden="true"><Icon name="drop" /></span>
      <span className="water-t">
        <span className="lbl2">{t('Water today')}{w.training ? ' · ' + t('training +{0}', smallVolText(w.training, S)) : ''}</span>
        <span className="water-v"><b>{fmtNum(volNumber(ml, S))}</b> / {fmtNum(volNumber(goal, S))} {volLabel(S)}</span>
      </span>
      <button type="button" className="iconbtn" onClick={() => add(-glass)} disabled={!w.water} aria-label={t('One glass less')}><Icon name="minus" /></button>
      <button type="button" className="water-add" onClick={() => add(glass)}><Icon name="plus" />{t('Glass')}</button>
    </div>
    <div className="water-bar" role="progressbar" aria-valuemin={0} aria-valuemax={goal} aria-valuenow={ml} aria-label={t('Water today')}><b style={{ width: pct + '%' }} /></div>
    {!compact && <>
      <div className="drinks-h"><span className="lbl2">{t('Coffee, tea and more')}</span>
        {w.caffeine > 0 && <span className={'drinks-sum' + (w.caffeine > CAFFEINE_LIMIT_MG ? ' over' : '')}>{t('{0} mg caffeine', w.caffeine)}{w.drinksMl ? ' · ' + t('{0} counted as water', smallVolText(w.drinksMl, S)) : ''}</span>}</div>
      <div className="drinks" role="group" aria-label={t('Coffee, tea and more')}>
        {Object.keys(DRINKS).map(k => <span key={k} className={'drink' + (drinks[k] ? ' on' : '')}>
          <button type="button" className="drink-add" onClick={() => drink(k, 1)} aria-label={t('Add one: {0}', DRINK_TEXT()[k])}><Icon name={DRINK_ICON[k]} className={'drink-ic drink-ic-' + k} />{DRINK_TEXT()[k]}{drinks[k] ? <b> ×{drinks[k]}</b> : null}</button>
          {!!drinks[k] && <button type="button" className="drink-less" onClick={() => drink(k, -1)} aria-label={t('One less: {0}', DRINK_TEXT()[k])}><Icon name="minus" /></button>}
        </span>)}
      </div>
      {w.caffeine > CAFFEINE_LIMIT_MG && <div className="drinks-warn small">{t('That is more than 400 mg of caffeine today, the usual daily limit for adults. Less is better in pregnancy or with heart problems.')}</div>}
    </>}
    {!compact && <div className="water-week" aria-hidden="true">
      {week.map(d => <span key={d.date} className={'water-day' + (d.ml >= goal ? ' met' : '')}>
        <b style={{ height: Math.max(3, Math.round((d.ml / top) * 36)) + 'px' }} />
        <i>{new Date(d.date + 'T12:00:00').toLocaleDateString(getLang(), { weekday: 'narrow' })}</i>
      </span>)}
    </div>}
  </div>
}

/* ---------------- targets ---------------- */

function Targets({ target, eaten }) {
  const nav = useNavigate()
  if (!target || target.missing) {
    return <Section title={t('Your daily targets')}>
      <Row icon="pencil" iconTint="var(--orange)" title={t('Fill in your profile')} subtitle={t('Height, birth year and a weigh-in are all the targets need.')} accessory="chevron" onClick={() => nav('/profile')} />
    </Section>
  }
  const tile = (label, value, unit, done) => <div className="nt-tile">
    <span className="lbl2">{label}</span>
    <span className="nt-v">{done != null ? <>{fmtNum(done)}<i>/ {fmtNum(value)} {unit}</i></> : <>{fmtNum(value)}<i>{unit}</i></>}</span>
  </div>
  return <Section title={t('Your daily targets')} footer={t('Worked out from your profile, weight and training days. A starting point for a healthy adult, not a prescription.')}>
    <div className="nt-grid">
      {tile(t('Energy'), target.kcal, 'kcal', eaten?.kcal)}
      {tile(t('Protein'), target.protein, 'g', eaten?.protein)}
      {tile(t('Carbs'), target.carbs, 'g', eaten?.carbs)}
      {tile(t('Fat'), target.fat, 'g', eaten?.fat)}
    </div>
  </Section>
}

/* ---------------- calories: the target and what was eaten ---------------- */

function Calories({ S, update, target }) {
  const nav = useNavigate()
  const today = todayISO()
  const goal = target && !target.missing ? target.kcal : null
  const day = dayIntake(S, today, goal)
  const agent = useStore(s => agentOn(s) && aiAllowed(s.S, CONSENT_VERSION))
  const left = day.target ? day.target - day.kcal : null
  // About what today's workouts burned (lib/week-targets.js), next to what was eaten.
  const burned = (S.workouts || []).filter(w => w?.d === today).reduce((a, w) => a + burnedOf(S, w), 0)
  const pct = day.target ? Math.min(100, Math.round((day.kcal / day.target) * 100)) : 0
  const days = intakeDays(S, today, 14, goal)
  const top = Math.max(1, ...days.map(d => Math.max(d.kcal, d.target || 0)))
  return <Section title={t('Calories today')} footer={t('Meals from your week that you tick as eaten count here too. Skipped a meal? Add what you ate instead. Your coach can log food for you: tell it what you ate or send a photo.')}>
    <div className="lrow kcal-head">
      <span className="lrow-m">
        <span className="kcal-v"><b>{fmtNum(day.kcal)}</b>{day.target ? <> / {fmtNum(day.target)} kcal</> : ' kcal'}</span>
        <span className="lrow-s">{left == null ? t('Fill in your profile for a daily target.') : left >= 0 ? t('{0} kcal left', fmtNum(left)) : t('{0} kcal over', fmtNum(-left))}{day.protein ? ' · ' + t('protein {0} g', day.protein) : ''}{burned ? ' · ' + t('about {0} kcal burned training', fmtNum(burned)) : ''}</span>
      </span>
    </div>
    {day.target ? <div className="lrow"><div className={'water-bar kcal-bar' + (left < 0 ? ' over' : '')} style={{ flex: 1, margin: 0 }}><b style={{ width: pct + '%' }} /></div></div> : null}
    {day.entries.map(e => <FoodEntry key={e.id} e={e} S={S} update={update} />)}
    <FoodAdd S={S} update={update} date={today} goal={goal} />
    <Row icon="list" iconTint="var(--orange)" title={t('My foods')} subtitle={t('Your own foods, and your calories for the table’s')} accessory="chevron" onClick={() => nav('/nutrition/foods')} />
    {agent && <Row icon="camera" iconTint="var(--purple)" title={t('Send a photo of your meal to your coach')} subtitle={t('It estimates the calories and logs them for you.')} accessory="chevron" onClick={() => nav('/coach/chat')} />}
    <div className="lrow kcal-days" aria-hidden="true">
      {days.map(d => <span key={d.date} className={'kcal-day' + (d.target && d.kcal > d.target ? ' over' : d.kcal ? ' some' : '')}>
        <span className="kcal-col"><b style={{ height: Math.round((d.kcal / top) * 48) + 'px' }} />{d.target ? <i style={{ bottom: Math.round((d.target / top) * 48) + 'px' }} /> : null}</span>
        <em>{new Date(d.date + 'T12:00:00').toLocaleDateString(getLang(), { weekday: 'narrow' })}</em>
      </span>)}
    </div>
  </Section>
}

/* ---------------- the dietitian ---------------- */

function Dietitian({ S, update }) {
  const nav = useNavigate()
  const toast = useUI(s => s.toast)
  const { on, paidOnly } = useDietitian()
  const mealsOn = useStore(s => featureOn(s, 'meal_plans'))
  const st = useCoachStatus(on)
  const [note, setNote] = useState('')
  const [asked, setAsked] = useState(null)
  const plan = S.nutrition?.plan || null
  const taken = useRef(null)

  // The week arrived: into the state at once (the one before kept for undo), then the slot is
  // given back to whatever was waiting behind it.
  useEffect(() => {
    const p = st.pending
    if (!p || p.kind !== 'diet' || !p.diet || taken.current === p.id) return
    taken.current = p.id
    update(s => {
      const n = s.nutrition || {}
      s.nutrition = { ...n, prevPlan: n.plan || null, plan: { ...p.diet, id: p.id, at: Date.now() } }
    })
    resolvePending({ accepted: ['diet'] }).catch(() => {}).finally(() => st.refresh())
    setAsked(null)
    toast(t('Your week of meals is ready'))
  }, [st.pending?.id])
  // A run that ended without a week: say why, once.
  useEffect(() => {
    if (!asked || st.job) return
    const last = st.last
    if (last && last.id === asked && last.outcome === 'failed') { toast(jobErrorText(last.errorClass, last.detail)); setAsked(null) }
  }, [st.job, st.last?.id])

  if (paidOnly) return <div className="card">
    <div className="row" style={{ gap: 10, alignItems: 'flex-start' }}>
      <span className="lrow-i" style={{ background: 'var(--purple)' }}><Icon name="sparkles" /></span>
      <div><div className="lbl2">{t('Paid plan')}</div><b>{t('AI dietitian')}</b>
        <div className="small muted">{t('A week of meals and recipes for your targets, your country and your allergies, with water and meal reminders. Payments are coming soon.')}</div></div>
    </div>
  </div>
  if (!on || !mealsOn) return null

  const ready = profileComplete(S, CONSENT_VERSION, 'nutrition')
  const running = st.job?.kind === 'diet' || (!!asked && !!st.job)
  const ask = async () => {
    if (!ready) { nav('/profile?then=nutrition'); return }
    try {
      const r = await requestDiet(note.trim())
      setAsked(r?.job?.id || null)
      setNote('')
      st.refresh()
    } catch (e) {
      if (isDeclined(e)) return
      toast(JOB_ERRORS[e.data?.code] || e.message || t('Could not ask the dietitian'))
    }
  }
  return <Section title={t('AI dietitian')} footer={running ? null : t('Plans seven days of meals for your targets, your country, your diet and your allergies, with recipes, a shopping list and daily habits.')}>
    {running
      ? <Row icon="hourglass" iconTint="var(--purple)" className="diet-busy" title={t('Planning your week…')} subtitle={t('This takes a minute or two. Feel free to leave, it keeps going.')} />
      : <>
        <div className="lrow diet-note">
          <TextArea value={note} rows={2} maxLength={500} placeholder={t('Anything to add? For example: more soups, quick breakfasts, no fish on weekdays.')} aria-label={t('Anything to add?')} onChange={e => setNote(e.target.value)} />
        </div>
        <Row icon="sparkles" iconTint="var(--purple)" title={plan ? t('Plan a new week') : t('Plan my week of meals')} subtitle={ready ? null : t('Finish your profile first.')} accessory="chevron" onClick={ask} />
      </>}
  </Section>
}

/* ---------------- reminders ---------------- */

function Reminders({ S, update }) {
  const toast = useUI(s => s.toast)
  const r = S.nutrition?.reminders || {}
  const profile = profileOf(S)
  const set = async patch => {
    update(s => { const n = s.nutrition || {}; s.nutrition = { ...n, reminders: { ...(n.reminders || {}), tz: tz(), ...patch } } })
    const on = patch.water?.on || patch.meals?.on
    if (!on) { if (MOBILE) syncReminder(useStore.getState().S).catch(() => {}); return }
    if (MOBILE) { const ok = await syncReminder(useStore.getState().S, true); if (!ok) toast(t('Notifications are off for this app. Turn them on in the phone’s settings.')) }
    else if (pushSupported()) { try { await enablePush() } catch { toast(t('This browser did not allow notifications.')) } }
    else toast(t('This browser can’t show reminders. The phone app can.'))
  }
  const every = Number(r.water?.every) || 120
  return <Section title={t('Reminders')} footer={t('Water reminders follow the dietitian’s times when you have a week of meals, otherwise they come every few hours while you are awake.')}>
    <Row icon="drop" iconTint="var(--blue)" title={t('Drink water')}>
      <Switch checked={!!r.water?.on} onChange={v => set({ water: { ...(r.water || {}), on: v, every } })} />
    </Row>
    {!!r.water?.on && !S.nutrition?.plan?.waterTimes?.length && <SelectRow icon="clock" iconTint="var(--blue)" title={t('Every')} value={String(every)}
      options={[60, 90, 120, 180, 240].map(m => ({ value: String(m), label: m < 120 ? t('{0} min', m) : t('{0} hours', m / 60) }))}
      onChange={v => set({ water: { ...(r.water || {}), on: true, every: Number(v) } })} />}
    <Row icon="bowl" iconTint="var(--orange)" title={t('Meals')}>
      <Switch checked={!!r.meals?.on} onChange={v => set({ meals: { ...(r.meals || {}), on: v } })} />
    </Row>
    {!!r.meals?.on && slotsFor(profile.mealsPerDay).map(slot => <label key={slot} className="lrow meal-time">
      <span className="lrow-m"><span className="lrow-t">{SLOT()[slot]}</span></span>
      <input type="time" className="lrow-in" value={r.meals?.times?.[slot] || DEFAULT_MEAL_TIMES[slot]} aria-label={SLOT()[slot]}
        onChange={e => e.target.value && set({ meals: { ...(r.meals || {}), on: true, times: { ...(r.meals?.times || {}), [slot]: e.target.value } } })} />
    </label>)}
  </Section>
}

/* ---------------- today ---------------- */

function MealRow({ m, eaten, skipped, instead = [], onTick, onSkip }) {
  const nav = useNavigate()
  const kcal = Math.round(m.recipe.kcal * (m.servings || 1))
  const off = !!m.cancelled
  const tag = m.cancelled ? t('Cancelled today') : m.state === 'open' && m.servings > m.planned ? t('Bigger today') : m.state === 'open' && m.servings < m.planned ? t('Smaller today') : m.addon ? t('More protein') : m.movedFrom ? t('Earlier today') : null
  return <div className={'lrow meal-row' + (eaten ? ' eaten' : '') + (skipped || off ? ' skipped' : '') + (m.adapted ? ' adapted' : '')}>
    {m.at && <span className="menu-at">{m.movedFrom && <s>{m.movedFrom}</s>}{m.at}</span>}
    <Check checked={eaten} onChange={onTick} label={t('Eaten')} />
    <button type="button" className="meal-main" onClick={() => nav('/nutrition/recipe/' + encodeURIComponent(m.recipe.id))}>
      <span className="lbl2">{SLOT()[m.slot]}{skipped ? ' · ' + t('Skipped') : ''}{m.past && !eaten && !skipped ? ' · ' + t('Did you have it?') : ''}{tag && !eaten ? <b className={'menu-adj' + (off ? ' off' : '')}>{tag}</b> : null}</span>
      <span className="lrow-t">{m.recipe.name}{m.servings && m.servings !== 1 ? ' ×' + fmtServ(m.servings) : ''}</span>
      {m.portion && !skipped && !off && <span className="menu-portion">{m.portion}{m.servings && m.servings !== 1 ? ' ×' + fmtServ(m.servings) : ''}</span>}
      {m.addon && !skipped && !off && <span className="menu-plus">+ {PROTEIN_NAME()[m.addon.id]}{m.addon.servings > 1 ? ' ×' + m.addon.servings : ''} · {PROTEIN_PORTION()[m.addon.id]}</span>}
      <span className="lrow-s">{skipped && instead.length ? t('Instead: {0}', instead.map(e => e.name).join(', ')) + ' · ' + t('{0} kcal', instead.reduce((a, e) => a + (Number(e.kcal) || 0), 0)) : skipped ? t('Not counted. Add what you ate instead below.') : t('{0} kcal', kcal + (m.addon ? m.addon.kcal * m.addon.servings : 0)) + ' · ' + t('protein {0} g', Math.round(m.recipe.protein * (m.servings || 1) + (m.addon ? m.addon.protein * m.addon.servings : 0)))}</span>
    </button>
    {!eaten && !off && <button type="button" className={'meal-skip' + (skipped ? ' on' : '')} onClick={() => onSkip(!skipped)}
      aria-label={skipped ? t('Undo skip') : t('Skip this meal')}>{skipped ? t('Undo') : t('Skip')}</button>}
  </div>
}

// A portion as it is: 1.25 stays 1.25.
const fmtServ = v => Number(v).toLocaleString(getLang(), { maximumFractionDigits: 2 })
const SNACK_NAME = () => ({ almonds: t('Raw almonds'), walnuts: t('Walnuts'), kefir: t('Kefir with raw almonds'), apricots: t('Dried apricots and walnuts'), fruit: t('A piece of fruit'), yogurt: t('Plain yogurt'), milk: t('A glass of milk'), cheese: t('Whole-wheat bread and white cheese'), eggs: t('Two boiled eggs'), hummus: t('Hummus with carrot sticks') })
const SNACK_PORTION = () => ({ almonds: t('10 almonds'), walnuts: t('2 whole walnuts'), kefir: t('1 glass of kefir and 6 almonds'), apricots: t('3 dried apricots and 2 walnuts'), fruit: t('1 medium apple, pear or orange'), yogurt: t('1 small bowl, about 150 g'), milk: t('1 glass, about 200 ml'), cheese: t('1 slice and a matchbox-size piece'), eggs: t('2 eggs'), hummus: t('3 tablespoons with one carrot') })
const PROTEIN_NAME = () => ({ chicken: t('Chicken or turkey breast'), fish: t('White fish or tuna'), eggs: t('Two eggs'), yogurt: t('Strained yogurt'), tofu: t('Tofu'), lentils: t('Cooked lentils') })
const PROTEIN_PORTION = () => ({ chicken: t('1 palm, about 100 g'), fish: t('1 palm, about 100 g'), eggs: t('2 eggs, boiled or as an omelette'), yogurt: t('1 cupped hand, about 150 g'), tofu: t('1 palm, about 150 g'), lentils: t('1 fist, about 150 g') })

/** One change the replanning made, in plain words (api/coach/core/day-menu.js). */
function changeText(c) {
  const slot = SLOT()[c.slot] || c.slot
  if (c.t === 'cancel') return c.why === 'late' ? t('{0}: cancelled, it is too close to bedtime.', slot) : t('{0}: cancelled, you have had enough for today.', slot)
  if (c.t === 'move') return t('{0}: moved to {1}, so you finish eating 3 hours before bed.', slot, c.to)
  if (c.t === 'add') return t('{0}: plus {1} ({2}) for the protein you are still missing.', slot, PROTEIN_NAME()[c.addon] + (c.servings > 1 ? ' ×' + c.servings : ''), PROTEIN_PORTION()[c.addon])
  if (c.t === 'scale') return (c.why === 'more' ? t('{0}: a bigger portion (×{1}) for the energy you still need.', slot, fmtServ(c.to)) : t('{0}: a smaller portion (×{1}) to stay near today’s plan.', slot, fmtServ(c.to)))
  if (c.t === 'snack') return c.why === 'light' ? t('Hungry before bed? Only something light: {0} ({1}).', SNACK_NAME()[c.snack], SNACK_PORTION()[c.snack])
    : t('Around {0}: {1} ({2}) to fill the gap.', c.at, SNACK_NAME()[c.snack] + (c.servings > 1 ? ' ×' + c.servings : ''), SNACK_PORTION()[c.snack])
  return ''
}

/** Why the day was replanned, in one line. */
function replanReason(menu, S) {
  const why = []
  if (menu.skipped.length) why.push(t('You skipped {0}.', menu.skipped.map(x => SLOT()[x]).join(', ')))
  const food = foodOn(S, menu.date).filter(e => !String(e.id || '').startsWith('add-'))
  if (food.length) why.push(t('You logged {0} kcal of other food.', fmtNum(food.reduce((a, e) => a + (Number(e.kcal) || 0), 0))))
  if (menu.changes.some(c => c.why === 'late')) why.push(t('Your last meal should be by {0}.', menu.lastMeal))
  return why.join(' ')
}

/** Today as a timeline, replanned from the time, what was eaten and what was skipped, with the coach's note. */
function TodayMenu({ S, update, menu }) {
  const nav = useNavigate()
  const toast = useUI(s => s.toast)
  const today = menu.date
  const glass = glassMlOf(S)
  const coachId = personaIdOf(S), coach = personaCard(coachId)
  const chatOn = useStore(st => agentOn(st))
  const snack = menu.changes.find(c => c.t === 'snack')
  const addonId = slot => 'add-' + today + '-' + slot
  const tick = (m, v) => update(s => {
    eatMeal(s, today, m, v)
    // The protein added to it is named in the app's language.
    if (v && m.addon && s.foodLog?.[addonId(m.slot)]) s.foodLog = { ...s.foodLog, [addonId(m.slot)]: { ...s.foodLog[addonId(m.slot)], name: PROTEIN_NAME()[m.addon.id] + (m.addon.servings > 1 ? ' ×' + m.addon.servings : '') } }
  })
  const ateSnack = () => {
    const sn = SNACKS_BY_ID[snack.snack]
    update(s => { s.foodLog = withFood(s, { d: today, name: SNACK_NAME()[snack.snack] + (snack.servings > 1 ? ' ×' + snack.servings : ''), kcal: snack.kcal, protein: sn.protein * snack.servings, carbs: sn.carbs * snack.servings, fat: sn.fat * snack.servings, src: 'me' }).foodLog })
    toast(t('Added to today'))
  }
  const ask = () => { setChatDraft(t('Why did you change the rest of my day?')); nav('/coach/chat') }
  return <Section title={t('Today’s menu')} footer={S.nutrition?.plan?.name}>
    {menu.replanned && <div className="menu-coach">
      <div className="menu-coach-h"><CoachAvatar id={coachId} size={30} /><span><b>{t('{0} replanned the rest of your day', coach.name)}</b><small>{replanReason(menu, S)}</small></span></div>
      <ul>{menu.changes.map((c, i) => <li key={i}>{changeText(c)}</li>)}</ul>
      <div className="menu-coach-f"><span>{t('So far: {0} of {1} kcal, {2} of {3} g protein', fmtNum(menu.eaten.kcal), fmtNum(menu.goal.kcal), fmtNum(menu.eaten.protein), fmtNum(menu.goal.protein))}</span>
        {chatOn && <button type="button" className="menu-ask" onClick={ask}>{t('Ask {0}', coach.name)}</button>}</div>
    </div>}
    {snack && <div className="lrow meal-row menu-extra">
      <span className="menu-at">{snack.at || <Icon name="moon" />}</span>
      <span className="meal-main"><span className="lbl2">{snack.why === 'light' ? t('Only if you are hungry') : t('Suggested snack')}</span>
        <span className="lrow-t">{SNACK_NAME()[snack.snack]}{snack.servings > 1 ? ' ×' + snack.servings : ''}</span>
        <span className="menu-portion">{SNACK_PORTION()[snack.snack]}</span>
        <span className="lrow-s">{t('{0} kcal', fmtNum(snack.kcal))} · {t('protein {0} g', snack.protein)}</span></span>
      <button type="button" className="meal-skip on" onClick={ateSnack}>{t('Ate it')}</button>
    </div>}
    {menu.meals.map(m => <MealRow key={m.slot} m={m} eaten={m.state === 'eaten'} skipped={m.state === 'skipped'} instead={foodOn(S, today).filter(e => e.slot === m.slot && !String(e.id || '').startsWith('add-'))}
      onTick={v => tick(m, v)}
      onSkip={v => {
        update(s => { s.habitLog = withSkip(s, today, m.slot, v) })
        // Skipped: what was eaten instead goes in the calorie log, so take the user there.
        if (v) setTimeout(() => { const f = document.getElementById('food-name'); f?.scrollIntoView?.({ block: 'center', behavior: 'smooth' }); f?.focus?.({ preventScroll: true }) }, 50)
      }} />)}
    <p className="menu-last">{t('Last meal by {0}, 3 hours before bed.', menu.lastMeal)}</p>
    <Row icon="calendar" iconTint="var(--green)" title={t('The whole week')} subtitle={t('Training days, meals, habits and the shopping list')} accessory="chevron" onClick={() => nav('/nutrition/week')} />
  </Section>
}

export function NutritionPage() {
  const nav = useNavigate()
  const S = useStore(s => s.S)
  const update = useStore(s => s.update)
  const today = todayISO()
  const target = useMemo(() => targetsFor(S, today), [S.nutrition?.profile, S.bodyweight, S.week, today])
  const plan = S.nutrition?.plan || null
  const day = plan ? planDay(plan, today) : null
  const [clock, setClock] = useState(() => Date.now())
  // The menu follows the clock: a meal goes past and the last meal comes closer while the page is open.
  useEffect(() => { const id = setInterval(() => setClock(Date.now()), 60000); return () => clearInterval(id) }, [])
  const nowHm = (d => String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'))(new Date(clock))
  const menu = plan ? dayMenu(S, today, { now: nowHm }) : null
  const eatOut = useStore(st => !!st.user && !!st.config?.agent && featureOn(st, 'menu_picks') && aiAllowed(st.S, CONSENT_VERSION))
  const log = dayLog(S, today)
  // What was eaten today: the food log and the week's meals ticked as eaten (dayIntake), the
  // same sum the calorie card shows.
  const eatenTotals = dayIntake(S, today, target && !target.missing ? target.kcal : null)
  const country = countryOf(S)
  return <div className="narrow nutrition">
    <Header title={t('Nutrition')} sub={country ? countryName(country, getLang()) : null}>
      <button className="iconbtn" onClick={() => nav('/profile')} aria-label={t('Your profile')}><Icon name="person" /></button>
    </Header>
    <WaterCard S={S} update={update} target={target && !target.missing ? target : null} />
    <Targets target={target} eaten={eatenTotals} />
    <Calories S={S} update={update} target={target} />
    {menu && <TodayMenu S={S} update={update} menu={menu} />}
    {eatOut && <Section><Row icon="qr" iconTint="var(--orange)" title={t('Eating out?')} subtitle={t('Pick from a restaurant menu')} accessory="chevron" onClick={menuSheet} /></Section>}
    {plan && !menu && <Section><Row icon="calendar" iconTint="var(--green)" title={plan.name} subtitle={t('The whole week')} accessory="chevron" onClick={() => nav('/nutrition/week')} /></Section>}
    <ResetEntry S={S} />
    <Dietitian S={S} update={update} />
    <Reminders S={S} update={update} />
    {plan && <AiWarning kind="food" />}
  </div>
}

/* ---------------- the week ---------------- */

const mondayOf = date => { const d = new Date(date + 'T12:00:00'); const w = d.getDay(); d.setDate(d.getDate() - (w === 0 ? 6 : w - 1)); return d }
const Macros = ({ r, servings = 1 }) => <span className="mn-pills">
  <span className="mn-pill kcal">{t('{0} kcal', Math.round(r.kcal * servings))}</span>
  <span className="mn-pill p">{t('protein {0} g', Math.round(r.protein * servings))}</span>
  <span className="mn-pill c">{t('carbs {0} g', Math.round(r.carbs * servings))}</span>
  <span className="mn-pill f">{t('fat {0} g', Math.round(r.fat * servings))}</span>
</span>

export function NutritionWeekPage() {
  const nav = useNavigate()
  const S = useStore(s => s.S)
  const update = useStore(s => s.update)
  const user = useStore(s => s.user)
  const toast = useUI(s => s.toast)
  const plan = S.nutrition?.plan || null
  const today = todayISO()
  const start = mondayOf(today)
  const dates = Array.from({ length: 7 }, (_, i) => { const d = new Date(start); d.setDate(start.getDate() + i); return isoOf(d) })
  const [pick, setPick] = useState(today)
  if (!plan) return <Navigate to="/nutrition" replace />
  const target = targetsFor(S, today)
  const goal = target && !target.missing ? target : null
  const routines = S.routines || []
  const trainedOn = date => effectiveRoutineIds({ ...S, week: S.week || {}, dayPlan: S.dayPlan || {} }, date).map(id => routines.find(r => r.id === id)?.name).filter(Boolean)
  const training = Object.fromEntries(dates.map(date => [planDayNumber(date), trainedOn(date)]))
  const print = () => printDocument(weekPrintHtml(plan, { owner: user?.name || '', targets: goal, training, water: goal ? volText(goal.waterMl, S) : null }), plan.name || 'week-of-meals')
  const undo = () => confirmSheet({
    title: t('Go back to the week before?'), message: t('The current week of meals is replaced by the one you had before it.'), confirmText: t('Go back'),
    onConfirm: () => { update(s => { const n = s.nutrition || {}; s.nutrition = { ...n, plan: n.prevPlan, prevPlan: null } }); toast(t('Back to the week before')) },
  })
  const day = planDay(plan, pick)
  const names = trainedOn(pick)
  const got = new Set(Array.isArray(S.nutrition?.shopDone) ? S.nutrition.shopDone : [])
  const tick = item => update(s => { const n = s.nutrition || {}; const set = new Set(Array.isArray(n.shopDone) ? n.shopDone : []); set.has(item) ? set.delete(item) : set.add(item); s.nutrition = { ...n, shopDone: [...set].slice(0, 120) } })
  const pct = day && goal ? Math.min(100, Math.round((day.kcal / goal.kcal) * 100)) : 0
  return <div className="narrow nutrition menu">
    <Header title={t('Week of meals')} back="/nutrition">
      <button className="iconbtn" onClick={print} aria-label={t('Save as PDF')}><Icon name="download" /></button>
    </Header>
    <div className="mn-hero">
      <span className="mn-eyebrow">{t('Your week of meals')}</span>
      <h2>{plan.name || t('Your week of meals')}</h2>
      {plan.summary && <p>{plan.summary}</p>}
      {goal && <span className="mn-hero-pills">
        <span>{t('{0} kcal a day', fmtNum(goal.kcal))}</span><span>{t('protein {0} g', goal.protein)}</span><span>{t('water {0}', volText(goal.waterMl, S))}</span>
      </span>}
    </div>
    <div className="mn-days" role="tablist" aria-label={t('The week')}>
      {dates.map(date => { const n = new Date(date + 'T12:00:00'); const trained = trainedOn(date).length > 0
        return <button key={date} type="button" role="tab" aria-selected={pick === date} className={'mn-day' + (pick === date ? ' on' : '') + (date === today ? ' today' : '')} onClick={() => setPick(date)}>
          <span>{n.toLocaleDateString(getLang(), { weekday: 'short' })}</span><b>{n.getDate()}</b>{trained && <i aria-label={t('Training day')} />}
        </button> })}
    </div>
    <div className="mn-panel">
      <div className="mn-panel-h">
        <span className={'mn-badge' + (names.length ? ' train' : '')}><Icon name={names.length ? 'dumbbell' : 'moon'} />{names.length ? names.join(' + ') : t('Rest day')}</span>
        {day && <span className="mn-total"><b>{fmtNum(day.kcal)}</b>{goal ? ' / ' + fmtNum(goal.kcal) : ''} kcal</span>}
      </div>
      {goal && day && <div className="water-bar mn-bar"><b style={{ width: pct + '%' }} /></div>}
      {(day?.meals || []).map(m => <button key={m.slot} type="button" className="mn-meal" onClick={() => nav('/nutrition/recipe/' + encodeURIComponent(m.recipe.id))}>
        <span className="mn-slot">{SLOT()[m.slot]}{m.recipe.minutes ? ' · ' + t('{0} min', m.recipe.minutes) : ''}</span>
        <span className="mn-name">{m.recipe.name}{m.servings && m.servings !== 1 ? ' ×' + fmtServ(m.servings) : ''}</span>
        <Macros r={m.recipe} servings={m.servings || 1} />
        <Icon name="chevronRight" className="mn-chev" />
      </button>)}
      {!day && <div className="mn-empty">{t('Nothing planned for this day.')}</div>}
    </div>
    {!!plan.habits?.length && <Section title={t('Daily habits')}>
      <ol className="mn-habits">{plan.habits.map((h, i) => <li key={i}><b>{h.title}</b>{h.why ? <span>{h.why}</span> : null}</li>)}</ol>
    </Section>}
    {!!plan.shopping?.length && <Section title={t('Shopping list')} footer={t('{0} of {1} in the basket', plan.shopping.filter(i => got.has(i.item)).length, plan.shopping.length)}>
      <div className="mn-shop">{plan.shopping.map((i, k) => <button key={k} type="button" className={'mn-shop-i' + (got.has(i.item) ? ' got' : '')} aria-pressed={got.has(i.item)} onClick={() => tick(i.item)}>
        <span className="mn-box">{got.has(i.item) && <Icon name="check" />}</span><span className="mn-shop-n">{i.item}</span>{i.qty && <span className="mn-q">{i.qty}</span>}
      </button>)}</div>
    </Section>}
    <AiWarning kind="food" />
    <div className="gym-actions">
      <Button variant="primary" icon="download" onClick={print}>{t('Save as PDF')}</Button>
      {!!S.nutrition?.prevPlan && <Button variant="ghost" onClick={undo}>{t('Go back to the week before')}</Button>}
    </div>
  </div>
}

/* ---------------- one recipe ---------------- */

export function RecipePage() {
  const { id } = useParams()
  const S = useStore(s => s.S)
  const user = useStore(s => s.user)
  const plan = S.nutrition?.plan || null
  const r = recipeOf(plan, id)
  const [have, setHave] = useState(() => new Set())
  if (!r) return <Navigate to="/nutrition" replace />
  const on = recipeDays(plan, r.id)
  const print = () => printDocument(recipePrintHtml(r, { owner: user?.name || '' }), r.name)
  return <div className="narrow nutrition menu">
    <Header title={t('Recipe')} back="/nutrition/week">
      <button className="iconbtn" onClick={print} aria-label={t('Save as PDF')}><Icon name="download" /></button>
    </Header>
    <div className="mn-hero recipe">
      <span className="mn-eyebrow">{[r.minutes ? t('{0} min', r.minutes) : null, on.length >= 7 ? t('On the menu every day') : on.length ? t('On the menu on {0}', on.map(d => DAYS()[d]).join(', ')) : null].filter(Boolean).join(' · ')}</span>
      <h2>{r.name}</h2>
      <Macros r={r} />
    </div>
    <Section title={t('Ingredients')}>
      {r.ingredients.map((i, k) => <button key={k} type="button" className={'mn-shop-i lrow' + (have.has(k) ? ' got' : '')} aria-pressed={have.has(k)}
        onClick={() => setHave(s => { const n = new Set(s); n.has(k) ? n.delete(k) : n.add(k); return n })}>
        <span className="mn-box">{have.has(k) && <Icon name="check" />}</span><span className="mn-shop-n">{i.item}</span>{i.qty && <span className="mn-q">{i.qty}</span>}
      </button>)}
    </Section>
    <Section title={t('Steps')}>
      <ol className="mn-steps">{r.steps.map((s2, k) => <li key={k}>{s2}</li>)}</ol>
    </Section>
    <AiWarning kind="food" />
    <div className="gym-actions"><Button variant="primary" icon="download" onClick={print}>{t('Save as PDF')}</Button></div>
  </div>
}

/* ---------------- the profile ---------------- */

const ACTIVITY_TEXT = () => ({
  sedentary: t('Mostly sitting'), light: t('Lightly active'), moderate: t('Active'), active: t('Very active'), athlete: t('Hard physical work or two sessions a day'),
})
const GOAL_TEXT = () => ({ lose: t('Lose fat'), maintain: t('Keep my weight'), gain: t('Gain weight') })
const DIET_TEXT = () => ({ omnivore: t('Everything'), vegetarian: t('Vegetarian'), vegan: t('Vegan'), pescatarian: t('Pescatarian'), halal: t('Halal'), lowcarb: t('Low carb') })

export function NutritionProfilePage() {
  const nav = useNavigate()
  const S = useStore(s => s.S)
  const update = useStore(s => s.update)
  const toast = useUI(s => s.toast)
  const [p, setP] = useState(() => { const v = profileOf(S); return { ...v, allergies: v.allergies.join(', ') } })
  const [country, setCountry] = useState(() => countryOf(S) || '')
  const set = patch => setP(v => ({ ...v, ...patch }))
  const lang = getLang()
  const countries = useMemo(() => COUNTRY_CODES.map(c => ({ value: c, label: countryName(c, lang) })).sort((a, b) => a.label.localeCompare(b.label, lang)), [lang])
  const save = () => {
    const clean = cleanNutrition(p)
    update(s => {
      const n = s.nutrition || {}
      s.nutrition = { ...n, profile: clean }
      if (country) s.country = country
    })
    toast(t('Saved'))
    nav('/nutrition')
  }
  const year = new Date().getFullYear()
  return <div className="narrow nutrition">
    <Header title={t('Your nutrition profile')} sub={t('What the targets and the dietitian work from')} back="/nutrition" />
    <Section title={t('You')}>
      <div className="lrow"><span className="lrow-m"><span className="lrow-t">{t('Sex')}</span></span>
        <Segmented value={p.sex || ''} onChange={v => set({ sex: v })} options={[{ value: 'female', label: t('Female') }, { value: 'male', label: t('Male') }, { value: 'other', label: t('Other') }]} /></div>
      <label className="lrow"><span className="lrow-m"><span className="lrow-t">{t('Birth year')}</span></span>
        <RangeField className="lrow-in" value={p.birthYear ?? null} min={1900} max={year - 10} placeholder={String(year - 30)} aria-label={t('Birth year')} onCommit={v => set({ birthYear: v })} /></label>
      <label className="lrow"><span className="lrow-m"><span className="lrow-t">{t('Height')}</span><span className="lrow-s">cm</span></span>
        <RangeField className="lrow-in" value={p.heightCm ?? null} min={100} max={250} placeholder="170" aria-label={t('Height')} onCommit={v => set({ heightCm: v })} /></label>
      <SelectRow icon="figureRun" iconTint="var(--green)" title={t('How active are you?')} value={p.activity} options={Object.keys(ACTIVITY).map(k => ({ value: k, label: ACTIVITY_TEXT()[k] }))} onChange={v => set({ activity: v })} stackedValue />
      <SelectRow icon="target" iconTint="var(--orange)" title={t('Goal')} value={p.goal} options={DIET_GOALS.map(k => ({ value: k, label: GOAL_TEXT()[k] }))} onChange={v => set({ goal: v })} />
    </Section>
    <Section title={t('Food')} footer={t('Allergies are checked in every recipe the dietitian writes. Separate them with commas.')}>
      <SelectRow icon="bowl" iconTint="var(--orange)" title={t('Diet')} value={p.diet} options={DIETS.map(k => ({ value: k, label: DIET_TEXT()[k] }))} onChange={v => set({ diet: v })} />
      <label className="lrow"><span className="lrow-m"><span className="lrow-t">{t('Allergies and intolerances')}</span></span></label>
      <div className="lrow"><TextField value={p.allergies} maxLength={300} placeholder={t('For example: peanuts, lactose, gluten')} aria-label={t('Allergies and intolerances')} onChange={e => set({ allergies: e.target.value })} /></div>
      <label className="lrow"><span className="lrow-m"><span className="lrow-t">{t('Foods you don’t like')}</span></span></label>
      <div className="lrow"><TextField value={p.dislikes} maxLength={200} placeholder={t('For example: mushrooms, liver')} aria-label={t('Foods you don’t like')} onChange={e => set({ dislikes: e.target.value })} /></div>
      <label className="lrow"><span className="lrow-m"><span className="lrow-t">{t('Health conditions')}</span><span className="lrow-s">{t('Optional. The dietitian keeps the plan general and tells you to check it with a doctor.')}</span></span></label>
      <div className="lrow"><TextField value={p.conditions} maxLength={200} placeholder={t('For example: type 2 diabetes, pregnancy')} aria-label={t('Health conditions')} onChange={e => set({ conditions: e.target.value })} /></div>
    </Section>
    <Section title={t('Your day')}>
      <div className="lrow"><span className="lrow-m"><span className="lrow-t">{t('Meals a day')}</span><span className="lrow-s">{MEALS_TEXT()[p.mealsPerDay]}</span></span>
        <Segmented value={String(p.mealsPerDay)} onChange={v => set({ mealsPerDay: Number(v) })} options={['3', '4', '5', '6'].map(v => ({ value: v, label: v }))} /></div>
      <SelectRow icon="timer" iconTint="var(--yellow)" title={t('Time to cook')} value={String(p.cookMin)} options={[15, 30, 45, 60, 90].map(m => ({ value: String(m), label: t('Up to {0} min', m) }))} onChange={v => set({ cookMin: Number(v) })} />
      <div className="lrow"><span className="lrow-m"><span className="lrow-t">{t('Budget')}</span></span>
        <Segmented value={p.budget} onChange={v => set({ budget: v })} options={[{ value: 'low', label: t('Low') }, { value: 'medium', label: t('Medium') }, { value: 'high', label: t('High') }]} /></div>
      <label className="lrow"><span className="lrow-m"><span className="lrow-t">{t('Wake up')}</span></span>
        <input type="time" className="lrow-in" value={p.wake} aria-label={t('Wake up')} onChange={e => e.target.value && set({ wake: e.target.value })} /></label>
      <label className="lrow"><span className="lrow-m"><span className="lrow-t">{t('Go to sleep')}</span></span>
        <input type="time" className="lrow-in" value={p.sleep} aria-label={t('Go to sleep')} onChange={e => e.target.value && set({ sleep: e.target.value })} /></label>
    </Section>
    <Section title={t('Where you live')} footer={t('The dietitian cooks with what is normal and easy to buy there.')}>
      <SelectRow icon="globe" iconTint="var(--blue)" title={t('Country')} value={country} options={countries} onChange={setCountry} search />
    </Section>
    <div className="gym-actions"><Button variant="primary" icon="check" onClick={save}>{t('Save')}</Button></div>
  </div>
}

/* ---------------- my foods ---------------- */

/**
 * The foods the calorie log suggests, made yours: your own foods (saved as you log them, or added
 * here), and your calories for any food of the table (all its units follow). lib/foods.js.
 */
export function MyFoodsPage() {
  const S = useStore(s => s.S)
  const update = useStore(s => s.update)
  const lang = getLang()
  const [q, setQ] = useState('')
  const [open, setOpen] = useState(null)
  const [name, setName] = useState('')
  const [unit, setUnit] = useState('portion')
  const [kcal, setKcal] = useState(null)
  const [protein, setProtein] = useState(null)
  const mine = myFoodList(S)
  const changed = changedFoods(S, lang)
  const found = q.trim() ? searchFoods(S, q, lang, 12).filter(c => !c.mine) : []
  const per = c => t('{0} kcal per {1}', fmtNum(c.per.kcal), unitName(c.unit)) + (c.per.protein ? ' · ' + t('protein {0} g', fmtNum(c.per.protein)) : '')
  const row = (c, extra) => <div key={c.key} className="food-entry">
    <Row icon={c.mine ? 'bowl' : 'list'} iconTint={c.mine ? 'var(--orange)' : 'var(--green)'} title={c.name} subtitle={per(c)} accessory="chevron" onClick={() => setOpen(o => (o === c.key ? null : c.key))} />
    {open === c.key && <>
      <FoodEditor choice={c} S={S} update={update} onDone={() => setOpen(null)} />
      {extra}
    </>}
  </div>
  const addOwn = () => {
    if (!name.trim() || kcal == null) return
    update(s => { s.myFoods = withOwnFood(s, { name, unit, per: { kcal, protein: protein || 0 } }).myFoods })
    setName(''); setKcal(null); setProtein(null); setUnit('portion')
  }
  return <div className="narrow nutrition">
    <Header title={t('My foods')} back="/nutrition" />
    <Section footer={t('Search the table to change a food’s calories. The value you set is used from then on when you log it.')}>
      <div className="lrow"><SearchField value={q} onChange={e => setQ(e.target.value)} onClear={() => setQ('')} placeholder={t('Search foods')} aria-label={t('Search foods')} /></div>
      {found.map(c => row(c))}
      {q.trim() && !found.length && <Row title={t('Nothing found. Add it as your own food below.')} />}
    </Section>
    <Section title={t('Your foods')} footer={t('Foods you type that are not in the table are saved here as you log them.')}>
      {mine.map(c => row(c, <div className="lrow food-edit-act"><Button size="sm" variant="plain" icon="trash" onClick={() => { update(s => { s.myFoods = withoutOwnFood(s, c.key) }); setOpen(null) }}>{t('Remove')}</Button></div>))}
      {!mine.length && <Row title={t('No foods of your own yet.')} />}
      <div className="lrow"><TextField value={name} maxLength={80} placeholder={t('Name of the food')} aria-label={t('Name of the food')} onChange={e => setName(e.target.value)} /></div>
      <div className="lrow food-portion"><span className="lrow-m"><span className="lrow-s">{t('Unit')}</span></span><UnitSelect value={unit} onChange={setUnit} /></div>
      <div className="lrow kcal-add">
        <label className="food-per"><span>{t('kcal per {0}', unitName(unit))}</span><NumberField className="input kcal-n" decimal nullable value={kcal} placeholder="kcal" aria-label={t('kcal per {0}', unitName(unit))} onChange={setKcal} /></label>
        <label className="food-per"><span>{t('protein g per {0}', unitName(unit))}</span><NumberField className="input kcal-n" decimal nullable value={protein} placeholder={t('protein g')} aria-label={t('protein g per {0}', unitName(unit))} onChange={setProtein} /></label>
      </div>
      <div className="lrow food-edit-act"><Button size="sm" variant="primary" icon="plus" onClick={addOwn} disabled={!name.trim() || kcal == null}>{t('Add')}</Button></div>
    </Section>
    {changed.length > 0 && <Section title={t('Changed from the table')}>
      {changed.map(c => row(c, <div className="lrow food-edit-act"><Button size="sm" variant="plain" onClick={() => { update(s => { s.myFoods = withoutOwnFood(s, c.key) }); setOpen(null) }}>{t('Back to the table’s value')}</Button></div>))}
    </Section>}
  </div>
}

/* ---------------- the water-retention reset ---------------- */

const fmtKg = (kg, S) => (S.unit === 'lb' ? t('{0} lb', fmtNum(Math.round(kg * 2.20462 * 10) / 10)) : t('{0} kg', fmtNum(kg)))

/** The way in, on the Nutrition tab: louder when the scale jumped overnight. */
function ResetEntry({ S }) {
  const nav = useNavigate()
  const today = todayISO()
  const jump = weightJump(S, today)
  const done = resetOn(S, today).length
  return <Section>
    <Row icon="drop" iconTint={jump ? 'var(--orange)' : 'var(--teal)'} accessory="chevron" onClick={() => nav('/nutrition/reset')}
      title={t('Feeling puffy? Water retention reset')}
      subtitle={jump ? t('Up {0} since your last weigh-in. That fast, it is water, not fat.', fmtKg(jump.kg, S))
        : done ? t('{0} of {1} steps done today', done, RESET_STEPS.length) : t('A one-day plan to let go of held water, safely')} />
  </Section>
}

const RESET_TEXT = () => ({
  salt: [t('Go easy on salt today'), t('Skip cured meats like sucuk, pickles, cheese-heavy dishes, ready meals, crisps and soy sauce. Cook with herbs, lemon and spices instead. Salt makes the body hold water: one salty dinner can show as a kilo the next morning.')],
  potassium: [t('Eat potassium-rich food'), t('Beans, lentils, potatoes, yoghurt, bananas, spinach, tomatoes, avocado, dried apricots. Potassium helps your kidneys let go of the extra salt.')],
  water: [t('Drink your usual water, spread over the day'), t('Do not cut back. Too little water makes the body hold on to what it has. A glass with every meal and between meals is plenty.')],
  move: [t('Walk 20 to 30 minutes'), t('Or train as planned. Moving your legs pumps held fluid back up. If your ankles swell, lie down with your legs raised for 10 minutes in the evening.')],
  drinks: [t('Skip alcohol and sugary drinks'), t('Alcohol leaves you dry, then puffy the day after. Water, tea, coffee and ayran are all fine: tea and coffee count as fluid too.')],
  carbs: [t('Eat normally, do not crash diet'), t('After a day of bread, rice or sweets, the stored carbohydrate holds about 3 g of water per gram. It settles by itself in one to three days of normal meals. Fasting does not speed it up.')],
  sleep: [t('Sleep 7 to 9 hours'), t('Short sleep and stress raise the hormones that make you hold water.')],
})

/** The reset: what holds water, a checklist for today, what not to do, when to see a doctor. */
export function WaterResetPage() {
  const S = useStore(s => s.S)
  const update = useStore(s => s.update)
  const today = todayISO()
  const done = resetOn(S, today)
  const jump = weightJump(S, today)
  const text = RESET_TEXT()
  return <div className="narrow nutrition menu">
    <Header title={t('Water retention reset')} back="/nutrition" />
    <div className="mn-hero">
      <span className="mn-eyebrow">{t('One day, {0} of {1} done', done.length, RESET_STEPS.length)}</span>
      <h2>{jump ? t('Up {0} overnight', fmtKg(jump.kg, S)) : t('Let go of held water')}</h2>
      <p>{t('Puffiness and a jump on the scale after a salty or big meal, a late night or a long flight are water, not fat. Most of it is gone in one to three days. These steps help it along.')}</p>
      <div className="water-bar reset-bar"><b style={{ width: Math.round((done.length / RESET_STEPS.length) * 100) + '%' }} /></div>
    </div>
    <Section title={t('Today')}>
      {RESET_STEPS.map(id => <div key={id} className={'lrow reset-step' + (done.includes(id) ? ' done' : '')}>
        <Check checked={done.includes(id)} label={text[id][0]} onChange={v => update(s => { s.habitLog = withResetStep(s, today, id, v) })} />
        <span className="lrow-m"><span className="lrow-t">{text[id][0]}</span><span className="lrow-s">{text[id][1]}</span></span>
      </div>)}
    </Section>
    <Section title={t('Please don’t')} footer={t('Quick fixes like these lose water you need, not fat, and it comes straight back.')}>
      {[t('Cut your water to "dry out"'), t('Take water pills (diuretics), laxatives or "detox" and slimming teas'), t('Sweat it off in a sauna or in layers of clothes'), t('Skip meals or go to zero carbohydrate')].map(x =>
        <Row key={x} icon="xmark" iconTint="var(--red)" title={x} />)}
    </Section>
    <Section title={t('See a doctor if')}>
      {[t('One leg is swollen, warm or painful'), t('You are short of breath, or your face, lips or hands swell suddenly'), t('The swelling lasts more than a few days, or a pressed finger leaves a dent'), t('You are pregnant, or have heart, kidney or liver disease'), t('You take blood pressure medicine: ask before eating much more potassium')].map(x =>
        <Row key={x} icon="warning" iconTint="var(--orange)" title={x} />)}
    </Section>
  </div>
}
