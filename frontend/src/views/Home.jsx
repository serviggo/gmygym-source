import { aiAllowed } from '../lib/profile-complete.js'
import { CONSENT_VERSION } from '../lib/coach.js'
import { Children, cloneElement, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { isBook, useDuo } from '../lib/duo.js'
import { useStore } from '../store/useStore.js'
import { effectiveRoutines, effectiveRoutineIds, nextTrainingDay, lastBW, setsDoneActive } from '../lib/history.js'
import { streakInfo } from '../lib/streak.js'
import { StreakFlame, StreakMeta, StreakParty } from '../components/Streak.jsx'
import { fmtNum, fmtDate, todayISO, isoOf, weekStartOf, weekDayOffset, DAYS, DAYN } from '../lib/format.js'
import { t, tn, dateLocale } from '../lib/i18n.js'
import { bwSheet, goalSheet, dayOverrideSheet, calendarSheet, startFlow, starterPlanSheet, bwDeltaColor, weighInsSheet } from '../sheets.jsx'
import LineChart from '../components/LineChart.jsx'
import Icon from '../components/Icon.jsx'
import CardHead from '../components/CardHead.jsx'
import StatStrip from '../components/StatStrip.jsx'
import { APP_NAME, COMPANY, DEFAULT_USER } from '../lib/brand.js'
import WeekTargets from '../components/WeekTargets.jsx'
import { weekProgress, burnedOf } from '../lib/week-targets.js'
import { coachIsPaidOnly } from '../lib/plan.js'
import { agentOn } from '../lib/agent-api.js'
import { messagesOn } from '../lib/messages-api.js'
import { CoachAvatar } from '../components/CoachPicker.jsx'
import { ProfilePhoto, useProfilePhoto } from '../components/ProfilePhoto.jsx'
import { personaCard, personaIdOf } from '../lib/coach-personas.js'
import { targetsFor, dayLog, withWater, planDay } from '../lib/nutrition.js'
import { waterDay } from '../lib/water-day.js'
import { dayFuel } from '../lib/day-fuel.js'
import FuelDials from '../components/FuelDials.jsx'
import { YourDayCard } from '../components/DayItems.jsx'
import { featureOn } from '../lib/coach-features.js'
import { glassMlOf, volNumber, volLabel } from '../lib/volume.js'
import { activeGym, gymLabel } from '../lib/gym-inventory.js'
import QueueRow from '../components/QueueRow.jsx'
import MiniBodyMap from '../components/MiniBodyMap.jsx'
import { queueOf, queueView, weekTally, pinState } from '../lib/queue.js'
import { workoutsLeft } from '../lib/week-left.js'
import { WeeklySetsHomeLine } from '../components/WeeklySets.jsx'
import { RecapHomeCard } from '../components/Recap.jsx'
import { scheduleModeOf } from '../lib/rotation.js'
import { useConnectionTrouble } from '../components/SyncBanner.jsx'
import { Button } from '../components/ui.jsx'
import { tappable } from '../lib/use-sheet-keyboard.js'
import { glyphOf } from '../lib/glyphs.js'
import { dayNoteOf } from '../lib/day-notes.js'
import { weighInAt } from '../lib/bodyweight.js'
import WeightRate from '../components/WeightRate.jsx'
import { programmeChip } from '../lib/programmes.js'
import { SeasonDeco } from '../components/Seasonal.jsx'
import { WrappedHomeCard } from '../components/WrappedEntry.jsx'
import RecoveryHint from '../components/RecoveryHint.jsx'
import { ChallengesCard } from '../components/Challenges.jsx'
import { isOn } from '../lib/modules.js'
import HelpButton from '../components/HelpButton.jsx'

// Home = what to do now + a quick glance. Deep charts & history live in Stats.
export default function Home() {
  const nav = useNavigate()
  const S = useStore(s => s.S)
  const book = isBook(useDuo())
  const config = useStore(s => s.config)
  const update = useStore(s => s.update)
  const user = useStore(s => s.user)
  const photo = useProfilePhoto()
  // The banner switched off and the sync stuck: a dot on the gear (Settings → Show connection status).
  const trouble = useConnectionTrouble()
  const [weekOffset, setWeekOffset] = useState(0)

  const today = new Date()
  // A weekday can hold several routines. `todayRoutines` is the whole day; `routine` is the
  // first, kept for the one-routine glyph. The derived session name joins them (§9).
  const todayRoutines = effectiveRoutines(S, todayISO())
  const routine = todayRoutines[0] || null
  const todayName = todayRoutines.map(r => r.name).join(' + ')
  // A fulfilled pin (a coach session pinned to today and since done) reads as no override.
  const todayOvr = S.dayPlan[todayISO()] !== undefined && pinState(S, S.dayPlan[todayISO()]) !== 'done'
  // An open editor on a saved workout (lib/session-edit.js) holds S.active too, but it is not a
  // session in progress: the row takes you back to it as an edit, the way the tab bar does.
  const editingSaved = !!S.active?.editingWorkoutId
  const bw = lastBW(S)
  const prevBW = S.bodyweight.length > 1 ? S.bodyweight[S.bodyweight.length - 2] : null
  const delta = bw && prevBW ? bw.w - prevBW.w : null

  const ws = weekStartOf(S)
  // The first day of the shown week. Named for the role, not for Monday — which day that is
  // is the setting.
  const wkStart = new Date(today)
  wkStart.setDate(today.getDate() - weekDayOffset(today.getDay(), ws) + weekOffset * 7)
  const doneDays = new Set(S.workouts.map(w => w.d))
  // The last session logged for today, if any — what the row below reports instead of asking
  // you to start the one you already did. Last wins, so a second session names itself. Only once
  // today's plan is covered, though: a freestyle session on a planned day, or the rotation's
  // first session done when its next one is today's too, leaves the row offering what is still
  // to do, as Start and the progress row already do. A queue session is never "covered" by an
  // earlier workout: the queue only names one it does not count as done yet.
  const loggedToday = S.workouts.filter(w => w.d === todayISO())
  const queueIds = queueOf(S)?.ids || []
  const coveredToday = id => !queueIds.includes(id) && loggedToday.some(w => (Array.isArray(w.routineIds) ? w.routineIds : [w.routineId]).includes(id))
  const doneToday = (todayRoutines.every(r => coveredToday(r.id)) && loggedToday.at(-1)) || null
  const strip = []
  for (let i = 0; i < 7; i++) {
    const d = new Date(wkStart); d.setDate(wkStart.getDate() + i)
    const iso = isoOf(d)
    const eff = effectiveRoutineIds(S, iso).length > 0, ovr = S.dayPlan[iso] !== undefined, done = doneDays.has(iso)
    // A day off with a note (#261) reads as excused, not as a plan that went by.
    const dot = done ? ' done' : dayNoteOf(S, iso) ? ' noted' : ovr && eff ? ' ovr' : eff ? ' plan' : ''
    strip.push(<div key={i} className={'wday' + (iso === todayISO() ? ' today' : '')} {...tappable(() => dayOverrideSheet(iso))}>
      <div className="lbl">{t(DAYS[d.getDay()])}</div><div className="num">{d.getDate()}</div><div className={'dot' + dot} /></div>)
  }
  const wkEnd = new Date(wkStart); wkEnd.setDate(wkStart.getDate() + 6)
  const wkLabel = weekOffset === 0 ? t('This week') : `${wkStart.getDate()} ${wkStart.toLocaleDateString(dateLocale(), { month: 'short' })} – ${wkEnd.getDate()} ${wkEnd.toLocaleDateString(dateLocale(), { month: 'short' })}`

  // A coach week (S.queue) read through the same tolerant reader QueueRow uses, so a malformed
  // queue from another client shows the weekday dots, never an empty card.
  const queue = queueView(S, todayISO())
  // This card shows one thing or the other — QueueRow for a live queue, or Rotation chosen with
  // nothing built yet (S.scheduleMode), in which case there is no queue for QueueRow to render and
  // an empty-state card takes its place. Plan does the same in rotation mode: no weekday grid, only
  // the days that add a routine the loop does not have (Plan.jsx, "Also on fixed days").
  const rotating = scheduleModeOf(S) === 'rotation'
  // A planner-written queue (no rotationId) still names its weekday when it hasn't started yet —
  // that copy predates rotation and stays as it is. Our own rotation has no weekday of its own
  // (lib/rotation.js): naming one here — including on the pass's own one-day empty gap (THE
  // ONE-DAY BOUNDARY, rotation.js) or before a first routine is even added — would be the
  // fixed-week model leaking into a schedule that was never weekday-based.
  const liveQ = queueOf(S)
  const plannerQueue = !!queue && !liveQ?.rotationId
  // Ownership, not mere presence of a rotationId: a stale id left over from a rebuilt rotation
  // would otherwise still read as "this app manages it" (lib/rotation.js).
  const managedQueue = !!liveQ && !!S.rotation && liveQ.rotationId === S.rotation.id
  // On a rest day, saying when you train next beats leaving the row as a full stop.
  const next = !S.active && !todayRoutines.length && !(rotating && !plannerQueue) ? nextTrainingDay(S, todayISO()) : null
  // The streak card's fraction: this calendar week's workouts over the weekdays with a plan, or,
  // in a coach week, the queue's sessions and your own days together (lib/queue.js weekTally).
  const tally = weekTally(S, todayISO())
  const { done: doneThisWeek, planned: plannedPerWeek } = tally
  const left = workoutsLeft(S, todayISO())
  // The streak with its best run and freezes (lib/streak.js), read back from the workouts.
  const todayKey = todayISO()
  const streak = useMemo(() => streakInfo(S, todayKey), [S.workouts, S.weekStart, todayKey]) // eslint-disable-line react-hooks/exhaustive-deps
  // Settings → Modules (lib/modules.js): what a module switched off hides here.
  const on = id => isOn(S, id)
  const gym = activeGym(S)
  const lastBw = S.bodyweight.length ? S.bodyweight[S.bodyweight.length - 1] : null
  // The Nutrition card (lib/nutrition.js): today's water target, and today's meals when there is a week of them.
  const nutriTarget = (() => { const x = targetsFor(S, todayISO()); return x && !x.missing ? x : null })()
  const todaysMeals = (() => { const d = S.nutrition?.plan ? planDay(S.nutrition.plan, todayISO()) : null; return d ? { all: d.meals.length, eaten: d.meals.filter(m => dayLog(S, todayISO()).meals.includes(m.slot)).length } : null })()
  const fuel = dayFuel(S, todayISO(), nutriTarget)
  const bwPoints = S.bodyweight.slice(-30).map(b => ({ t: weighInAt(b), y: b.w, d: b.d }))

  // today's session shown right under the week strip
  const onToday = () => { if (S.active) nav('/workout'); else if (todayRoutines.length) startFlow(effectiveRoutineIds(S, todayISO())); else dayOverrideSheet(todayISO()) }
  // A chip on the coach week's progress row starts that one routine, in any order. A session
  // already in progress wins, as on the today row — starting another would overwrite it.
  const progChip = programmeChip(S)
  const onQueueStart = id => { if (S.active) nav('/workout'); else startFlow([id]) }

  const pageA = <>
    <div className="hdr">
      <SeasonDeco spot="header-bats" />
      <div><h1>{user ? t('Hi {0}', user.name) : DEFAULT_USER || APP_NAME}</h1><div className="sub">{today.toLocaleDateString(dateLocale(), { weekday: 'long', day: 'numeric', month: 'long' })}</div></div>
      {/* Help, Profile and Settings together at the end of the row (.hdr spreads its children apart) */}
      <div className="hdr-actions">
        {COMPANY && <HelpButton />}
        {user && <button className="iconbtn home-prof" onClick={() => nav('/profile')} aria-label={t('Your profile')}><ProfilePhoto src={photo} name={user.name} size={36} /></button>}
        <button className="iconbtn" data-tour="settings-gear" onClick={() => nav('/settings')} aria-label={trouble ? t('Settings') + ', ' + t('Connection problem') : t('Settings')}><Icon name="gear" />{trouble && <span className="tab-dot" aria-hidden="true" />}</button>
      </div>
    </div>

    <div className="card">
      {/* A running programme (lib/programmes.js) wrote this week's plan: where it stands, one tap from its screen. */}
      {progChip && <button type="button" className="chip ichip prog-chip" onClick={() => nav('/plan/programmes')}><Icon name="calendar" /><span>{progChip}</span></button>}
      {/* A coach week runs by order, not by weekday, so its progress row stands in for the
          seven dots (components/QueueRow.jsx). The today row below stays as it is: the queue's
          next session reaches it through effectiveRoutineIds like any planned routine. */}
      {rotating ? (queue ? <QueueRow S={S} today={todayISO()} onStart={onQueueStart} managed={managedQueue} /> : <div className="empty">
        {t('No rotation yet. Add routines to it in Plan.')}
        <div style={{ marginTop: 10 }}><Button size="sm" variant="tinted" onClick={() => nav('/plan')}>{t('Set up in Plan')}</Button></div>
      </div>) : <>
        <div className="row between" style={{ marginBottom: 8 }}>
          <button className="iconbtn" style={{ width: 30, height: 30, fontSize: 'var(--fs-subhead)' }} onClick={() => setWeekOffset(w => w - 1)} aria-label={t('Previous week')}><Icon name="chevronLeft" /></button>
          <div className="small muted" style={{ fontWeight: 500 }}>{wkLabel}</div>
          <button className="iconbtn" style={{ width: 30, height: 30, fontSize: 'var(--fs-subhead)' }} onClick={() => setWeekOffset(w => w + 1)} aria-label={t('Next week')}><Icon name="chevronRight" /></button>
        </div>
        <div className="week">{strip}</div>
      </>}
      {/* The week's plan as a countdown (#753, lib/week-left.js): "2 of 4 left this week". */}
      {left && <div className={'small dim wkleft' + (left.left > 0 ? '' : ' done')}>
        {left.left > 0 ? tn('{0} of {1} left this week', '{0} of {1} left this week', left.left, left.of) : t('All done this week. Nice.')}
      </div>}
      {/* Once today's session is logged the row stops asking for it. The week strip already
          knew (its dot goes 'done'); this row did not, so a finished day kept showing the
          routine name behind a green Start tag and read as still outstanding (issue #4).
          An in-progress session still wins — that one is happening right now. Tapping the
          row keeps working, so a second session in one day is a tap away, just not urged. */}
      <div className="today-row" data-tour="today" {...tappable(onToday)}>
        <div className="row" style={{ gap: 9, minWidth: 0 }}>
          <span className="lrow-i" style={{ background: S.active ? 'var(--orange)' : doneToday ? 'var(--surface-3)' : routine ? 'var(--acc)' : 'var(--surface-3)',
            // the rest day's moon on the grey square: white on #e3e3e8 vanished in the light theme
            ...(!S.active && !doneToday && !routine ? { color: 'var(--label-2)' } : {}) }}>
            <Icon name={S.active ? (editingSaved ? 'pencil' : 'play') : doneToday ? 'checkCircle' : routine ? glyphOf(routine.emoji) : 'moon'}
              style={doneToday && !S.active ? { color: 'var(--green)' } : undefined} />
          </span>
          <div style={{ minWidth: 0 }}>
            <div className="lbl2">{t('Today')}</div>
            <div className="ttl">{S.active ? (editingSaved ? S.active.name : t('{0} (in progress)', S.active.name))
              : doneToday ? (doneToday.name ? t('{0} (done)', doneToday.name) : t('Workout done'))
              : routine ? todayName : t('Rest day')}{todayOvr && routine && !doneToday ? ' · ' + t('rescheduled') : ''}</div>
            {next && !doneToday && <div className="ss">{t('Next session: {0}, {1}', t(DAYN[next.weekday]), next.routine.name)}</div>}
          </div>
        </div>
        {S.active ? <span className="tag" style={{ color: 'var(--orange)', background: 'color-mix(in srgb,var(--orange) 16%,transparent)' }}>{editingSaved ? t('Edit') : t('Resume')}</span>
          : doneToday ? <span className="tag" style={{ color: 'var(--green)', background: 'color-mix(in srgb,var(--green) 16%,transparent)' }}>{t('Done')}</span>
          : routine ? <span className="row" style={{ gap: 8 }}><MiniBodyMap routines={todayRoutines} body={S.body} /><span className="tag acc">{t('Start')}</span></span>
          : <Icon name="plus" className="chev" />}
      </div>
      {/* The row above starts today's plan in one tap, and so does the Start button in the tab
          bar — which is the whole problem when you want something else. Both jump straight into
          the planned session whenever there is one, so the Start screen (a freestyle session,
          and your other routines) is only reachable on a day with nothing planned. The one other
          way in, "Choose a different workout" on the weigh-in sheet, does not exist when the
          weigh-in is switched off. This is that door, and it starts nothing on its own. */}
      {!S.active && <div style={{ display: 'flex', justifyContent: 'center', marginTop: 4 }}>
        <Button size="sm" variant="ghost" className="dim" icon="swap" onClick={() => nav('/workout')}>
          {t('Choose a different workout')}
        </Button>
      </div>}
      <SeasonDeco spot="home-hero" />
    </div>

    {/* The numbers people look for first, in one line: weight with its last weigh-ins as a line,
        the streak, and this week's sessions. The cards further down hold the detail. */}
    <StatStrip
      weight={on('body') ? (lastBw ? { value: fmtNum(lastBw.w), unit: S.unit, series: bwPoints.map(x => x.y) } : null) : undefined}
      streak={on('motivation') ? streak.current : undefined}
      week={{ done: doneThisWeek, planned: plannedPerWeek }}
      onWeight={() => bwSheet()} onStreak={() => calendarSheet()} onWeek={() => nav('/stats')} />
  </>
  const pageB = <>

    {/* The small things around the workouts: a stretch, a walk, a film (components/DayItems.jsx). */}
    {featureOn({ config, S }, 'calendar') && <YourDayCard S={S} />}

    {/* The week's targets (lib/week-targets.js), once the profile says what the week is for. */}
    {S.coach?.profile?.goal && <WeekTargets progress={weekProgress(S, todayISO(), weekStartOf(S))} />}

    {/* The coach agent (views/AgentChat.jsx), only where the tab bar has no Messages button to reach it. */}
    {!messagesOn({ user, config }) && agentOn({ user, config, S }) && aiAllowed(S, CONSENT_VERSION) && <div className="card tap-host">
      <CardHead glyph={<CoachAvatar id={personaIdOf(S)} size={29} />} eyebrow={t('Your coach')} title={t('Chat with {0}', personaCard(personaIdOf(S)).name)}
        sub={t('Ask, send a photo, get reminders.')} open={{ onClick: () => nav('/coach/chat') }}
        action={<Icon name="chevronRight" className="chev" />} />
    </div>}

    {/* Water and food today (views/Nutrition.jsx): a glass in one tap, the rest one tap away. */}
    {fuel ? <div className="card tap-host nutri-home">
      <CardHead icon="flame" tint="#ff6a52" eyebrow={t('Your daily targets')}
        title={fuel.left >= 0 ? t('{0} kcal left', fmtNum(fuel.left)) : t('{0} kcal over', fmtNum(-fuel.left))}
        sub={todaysMeals ? t('{0} of {1} meals eaten', todaysMeals.eaten, todaysMeals.all) : undefined}
        open={{ onClick: () => nav('/nutrition') }}
        action={<button type="button" className="iconbtn nutri-glass has-plus" onClick={() => update(s => { s.habitLog = withWater(s, todayISO(), glassMlOf(s)) })} aria-label={t('Add a glass of water')}><Icon name="drop" /></button>} />
      <FuelDials fuel={fuel} S={S} />
    </div> : <div className="card tap-host nutri-home">
      <CardHead icon="drop" tint="var(--blue)" eyebrow={t('Nutrition')}
        title={t('{0} of {1} {2} water', fmtNum(volNumber(waterDay(S, todayISO(), nutriTarget).drunk, S)), fmtNum(volNumber(waterDay(S, todayISO(), nutriTarget).goal, S)), volLabel(S))}
        sub={todaysMeals ? t('{0} of {1} meals eaten', todaysMeals.eaten, todaysMeals.all) : t('Targets, meals and water reminders')}
        open={{ onClick: () => nav('/nutrition') }}
        action={<button type="button" className="iconbtn nutri-glass" onClick={() => update(s => { s.habitLog = withWater(s, todayISO(), glassMlOf(s)) })} aria-label={t('Add a glass of water')}><Icon name="plus" /></button>} />
      <div className="water-bar"><b style={{ width: Math.min(100, Math.round(waterDay(S, todayISO(), nutriTarget).drunk / waterDay(S, todayISO(), nutriTarget).goal * 100)) + '%' }} /></div>
    </div>}

    {/* A server whose AI Coach is for paid accounts (lib/plan.js): what the paid plan adds. */}
    {coachIsPaidOnly(config) && <div className="card">
      <CardHead icon="sparkles" tint="var(--purple)" eyebrow={t('Paid plan')} title={t('AI coach and dietitian')}
        sub={t('Training plans to choose from and a week of meals, built for your gym, your weight and your goal. Payments are coming soon.')} />
    </div>}

    {/* Where you train (views/Gyms.jsx "Choose your gym"): the gym in use, or the way to pick one
        near you or set up your own. The exercises and the plates follow it. */}
    <div className="card tap-host gym-card">
      <CardHead icon={gym ? 'house' : 'mapPin'} tint="var(--green)" eyebrow={gym ? t('Your gym') : null} title={gym ? gymLabel(gym) : t('Choose your gym')}
        sub={gym ? null : t('Train at home, at a gym near you, or set up your own.')} open={{ onClick: () => nav('/settings/gyms') }}
        action={<Icon name="chevronRight" className="chev" />} />
    </div>

    {/* Monday: Your week; the 1st: Your month (lib/recap.js). Off in Settings → Look & Home. */}
    <RecapHomeCard S={S} />

    {/* Christmas (lib/seasonal.js): the advent calendar's card, 1 to 24 December, from the theme's chunk. */}
    <SeasonDeco spot="home-advent" />

    {/* December and January: the year in gmygym is ready (lib/wrapped.js homeCardYear). */}
    {on('motivation') && <WrappedHomeCard S={S} />}

    {/* What has rested and what is still recovering, kindly (lib/recovery-hint.js). */}
    {on('health') && <RecoveryHint S={S} />}

    {/* This month's three challenges and how far you are (lib/challenges.js). */}
    <ChallengesCard S={S} />

    {/* Jump to the gym check-in cards (QR membership codes). Shown here as a quick tap on
        arrival at the gym; folds away per user via the "Gym check-in" switch in Settings. */}
    {on('checkin') && (
      <div className="card tap-host checkin-card">
        <CardHead icon="qr" tint="var(--blue)" eyebrow={t('At the gym')} title={t('Check in')} open={{ onClick: () => nav('/checkin') }}
          action={<Icon name="chevronRight" className="chev" />} />
      </div>
    )}

    {!S.routines.length && !S.active && (
      <div className="card">
        <CardHead icon="calendar" title={t('Welcome!')} sub={t('Set up your weekly routine to get going, or grab a ready-made starter plan.')} />
        <Button variant="primary" icon="clipboard" onClick={starterPlanSheet}>{t('Load starter plan')}</Button>
        <div style={{ height: 8 }} /><Button onClick={() => nav('/plan')}>{t('Build my own plan')}</Button>
      </div>
    )}

    {on('body') && S.showWeightCard !== false && <div className="card bw-card">
      {/* one trailing action, Log; the goal lives with the goal line and the weigh-ins below (P2) */}
      <CardHead icon="scale" tint="var(--teal)" title={t('Body weight')} className="bw-head"
        action={<Button size="sm" icon="plus" onClick={() => bwSheet()}>{t('Log')}</Button>} />
      {bw ? <>
        <div className="row" style={{ gap: 8, alignItems: 'baseline' }}>
          <div className="big">{fmtNum(bw.w)} <span className="muted" style={{ fontSize: 'var(--fs-callout)' }}>{S.unit}</span></div>
          {/* only when it actually moved — an unchanged weight used to read as "− 0" */}
          {!!delta && (
            <span className="small row" style={{ gap: 2, fontWeight: 500, color: bwDeltaColor(delta, bw.w) }}>
              <Icon name={delta > 0 ? 'arrowUp' : 'arrowDown'} style={{ fontSize: 'var(--fs-caption)' }} />
              {fmtNum(Math.abs(delta))}
            </span>
          )}
          <span className="dim small" style={{ marginInlineStart: 'auto' }}>{fmtDate(bw.d, true)}</span>
        </div>
        {S.targetW && (
          <div className="small row" style={{ color: 'var(--gold-ink)', marginTop: 4, gap: 5 }}>
            <Icon name="target" style={{ fontSize: 'var(--fs-footnote)' }} />
            <span>{t('Goal')} {fmtNum(S.targetW)} {S.unit} · {Math.abs(S.targetW - bw.w) < 0.05 ? t('reached!') : t(S.targetW > bw.w ? '{0} to gain' : '{0} to lose', fmtNum(Math.abs(S.targetW - bw.w)) + ' ' + S.unit)}</span>
          </div>
        )}
        <div className="chart" style={{ marginTop: 8 }}><LineChart points={bwPoints} h={130} unit={S.unit} goal={S.targetW} /></div>
        {/* the weekly rate and, with one set, how it sits in its corridor (#759) */}
        <WeightRate S={S} />
        {/* every weigh-in, week by week with its average (Discord 'Weight') */}
        <div className="row between" style={{ marginTop: 4 }}>
          <Button size="sm" variant="ghost" icon="target" className="bw-goal" style={S.targetW ? { color: 'var(--gold-ink)' } : undefined} onClick={goalSheet}>{S.targetW ? fmtNum(S.targetW) : t('Goal')}</Button>
          <Button size="sm" variant="ghost" trailingIcon="chevronRight" data-tour="home-weighins" onClick={weighInsSheet}>{t('All weigh-ins')}</Button>
        </div>
      </> : <>
        <div className="muted small">{S.weighIn === false
          ? t('No weigh-ins yet. Log your weight to start the curve.')
          : t("No weigh-ins yet. Log your weight to start the curve (we also ask before every workout).")}</div>
        <Button size="sm" variant="ghost" icon="target" className="bw-goal" style={{ marginTop: 6, ...(S.targetW ? { color: 'var(--gold-ink)' } : {}) }} onClick={goalSheet}>{S.targetW ? fmtNum(S.targetW) : t('Goal')}</Button>
      </>}
    </div>}

    {/* The streak opens its calendar from its text (CardHead open); the weekly-sets line and the
        party banner are buttons of their own beside it, not inside a card that is a button. */}
    {on('motivation') ? <div className="card tap-host streak-card">
      <SeasonDeco spot="home-streak" />
      {/* in season, a Santa hat on the flame (components/Seasonal.jsx) */}
      <CardHead className="streak-head" glyph={<span className="streak-flame-wrap"><StreakFlame lit={streak.current > 0} /><SeasonDeco spot="streak-flame" /></span>}
        title={t('{0} week streak', streak.current)} open={{ onClick: () => calendarSheet(), haspopup: 'dialog' }}
        sub={<>{doneThisWeek}{plannedPerWeek ? ' / ' + plannedPerWeek : ''} {t('this week')} · {tn('{0} workout total', '{0} workouts total', S.workouts.length)}</>}
        action={<Icon name="calendar" className="chev" style={{ fontSize: 'var(--fs-title3)' }} />} />
      {(streak.best > 0 || streak.freezes > 0) && <div className="muted small card-head-indent streak-meta-line"><StreakMeta info={streak} /></div>}
      <StreakParty S={S} info={streak} tally={tally} />
      {/* Settings → Look & Home → Weekly sets on Home (lib/muscle-targets.js): the muscle with
          the most room this week, one tap from the Stats card. */}
      {/* Straight to Stats → Lifts, where the card is, not to the top of Overview (P5 deep link). */}
      {S.homeMuscleSets === true && <WeeklySetsHomeLine S={S} onOpen={() => nav('/stats?section=lifts')} />}
    </div>
      // Motivation off: no streak card, but the weekly sets line it carried keeps a card of its own.
      : S.homeMuscleSets === true && <div className="card wsets-solo"><WeeklySetsHomeLine S={S} onOpen={() => nav('/stats?section=lifts')} /></div>}

    {/* Help and support (views/Support.jsx): the questions asked most, and news on a request. */}
  </>
  // iPhone Duo open like a book (lib/duo.js): the cards sorted by what they are about (owner, 2026-12-04: "place the
  // widgets in a better meaningful way like targets, current status"): the left page is the plan and the targets
  // (the week, today's workout, the day, the week's targets, challenges), the right page where you stand now (the
  // numbers, today's food and water, body weight, streak, recovery, your gym, the recaps). Everywhere else the cards
  // follow each other as always.
  if (!book) return <div className="narrow">{pageA}{pageB}</div>
  const all = [...Children.toArray(pageA.props.children), ...Children.toArray(pageB.props.children)]
    .map((el, i) => cloneElement(el, { key: 'c' + i }))
  const plan = [], status = []
  for (const el of all) { const r = statusRank(el); (r < 0 ? plan : status).push([r, el]) }
  status.sort((a, b) => a[0] - b[0])
  return <div className="narrow duo-pages duo-home">
    <div className="duo-page duo-l">{plan.map(x => x[1])}</div>
    <div className="duo-page duo-r">{status.map(x => x[1])}</div>
  </div>
}

// Where a Home card stands on the open iPhone Duo: -1 = the left page (plan and targets), else its place on the right
// page (current status), top first.
const STATUS_CLASSES = [['nutri-home', 1], ['bw-card', 2], ['streak-card', 3], ['wsets-solo', 3], ['gym-card', 5], ['checkin-card', 6]]
function statusRank(el) {
  if (el?.type === StatStrip) return 0
  if (el?.type === RecoveryHint) return 4
  if (el?.type === RecapHomeCard) return 7
  if (el?.type === WrappedHomeCard) return 8
  const cls = ' ' + (el?.props?.className || '') + ' '
  for (const [c, r] of STATUS_CLASSES) if (cls.includes(' ' + c + ' ')) return r
  return -1
}
