import { useEffect, useMemo, useRef, useState } from 'react'
import { useStore } from '../store/useStore.js'
import { useUI } from '../store/useUI.js'
import { t, tn, exerciseNameFor, exerciseNameClass } from '../lib/i18n.js'
import { fmtNum, uid } from '../lib/format.js'
import { closeThenNav } from '../lib/nav.js'
import { DEFAULT_GLYPH } from '../lib/glyphs.js'
import { gymsOf, gymLabel } from '../lib/gym-inventory.js'
import { figureOf, EXIDX } from '../lib/exercises.js'
import { setsRepsOf } from '../lib/history.js'
import { bodyKgOf } from '../lib/exercise-for-you.js'
import { REGIONS, EFFORT_LEVELS, REGION_MUSCLES, regionOfMuscle, quickPlan, quickItem, quickTotals, quickRoutine, PLACE_ALL, PLACE_BODY, placeOfGym, gymOfPlace, defaultPlace, nearestPlace, placeState } from '../lib/quick-session.js'
import { beginQuickWorkout, exercisePicker, exerciseDetailSheet, bwSheet } from '../sheets.jsx'
import { regionChip } from '../lib/body-regions.js'
import { gymsByDistance, placeOf } from '../lib/shared-gyms.js'
import { whereNow } from '../lib/where.js'
import { gymPhotoSrc } from '../lib/gym-photos.js'
import { fmtDistance } from '../lib/gym-places.js'
import BodyMap from './BodyMap.jsx'
import { Thumb } from './Media.jsx'
import { Button, Segmented } from './ui.jsx'
import Icon from './Icon.jsx'

// "Train today": a session planned on the spot, for when there is no plan or no gym set up yet.
// Three answers (which body regions, tapped on the body or on the chips; where: one of their gyms,
// all equipment or body weight only; how hard) and the app lays out the exercises with their sets,
// reps and weights (lib/quick-session.js: fixed rules, no model; the weights come from the body
// weight, the Coach's calculator). For a gym it uses only what that gym has the equipment for, and
// its dumbbells and plates. Every exercise can be swapped for another one that trains the same
// muscle (the list opens on that gym's equipment too), or taken out, before the session starts,
// and the result can be kept as a routine of the plan.
const EFFORT_HINT = {
  light: 'An easy day: 2 sets, plenty left in the tank.',
  medium: 'A solid session: 3 sets, a few reps left at the end of each.',
  heavy: 'A hard day: 4 sets, heavier weights, longer rests.',
  extreme: 'Everything today: 5 sets on the big lifts, close to your limit.',
}
const EFFORT_ICON = { light: 'leaf', medium: 'bolt', heavy: 'dumbbell', extreme: 'burst' }
const cap = s => (s ? s.charAt(0).toLocaleUpperCase() + s.slice(1) : s)
const regionName = r => cap(t(r))

export default function QuickSession({ close }) {
  const S = useStore(s => s.S)
  const [regions, setRegions] = useState([])
  const [effort, setEffort] = useState('medium')
  const [items, setItems] = useState(null)        // null: still choosing; a list: the plan
  const [place, setPlace] = useState(() => defaultPlace(S))
  const [saved, setSaved] = useState(false)
  const update = useStore(s => s.update)
  // Where this phone is, if it may already say so (nothing asks on opening): the gyms list nearest
  // first and the nearest is chosen, unless a place was tapped meanwhile.
  const [near, setNear] = useState(null)
  const [locating, setLocating] = useState(false)
  const chosen = useRef(false)
  const located = p => { if (!p) return; setNear(p); if (!chosen.current) { const n = nearestPlace(useStore.getState().S, p); if (n) setPlace(n) } }
  useEffect(() => { let on = true; whereNow({ ask: false }).then(p => { if (on) located(p) }).catch(() => {}); return () => { on = false } }, [])
  const locate = async () => {
    setLocating(true)
    const p = await whereNow({ ask: true }).catch(() => null)
    setLocating(false)
    if (p) located(p); else useUI.getState().toast(t('Couldn’t find where you are. Try the search instead.'))
  }
  const gyms = gymsOf(S)
  const gym = gymOfPlace(S, place)
  // The state as the place has it (a gym's own dumbbells and plates), read fresh after a weigh-in.
  const here = () => placeState(useStore.getState().S, place)
  const placeName = gym ? gymLabel(gym) : place === PLACE_BODY ? t('Body weight only') : t('All equipment')
  const bodyKg = bodyKgOf(S)
  const ordered = REGIONS.filter(r => regions.includes(r))
  const toggle = r => { if (r) setRegions(v => (v.includes(r) ? v.filter(x => x !== r) : [...v, r])) }
  const levels = useMemo(() => Object.fromEntries(ordered.flatMap(r => REGION_MUSCLES[r].map(m => [m, 4]))), [ordered.join()])
  const weight = () => bwSheet({ onDone: () => { if (items) setItems(list => list.map(i => quickItem(here(), i.ex, effort, i.region))) } })
  const name = ordered.map(regionName).join(' + ')

  if (!items) return <div className="qs">
    <h3>{t('Train today')}</h3>
    <div className="muted small" style={{ marginBottom: 10 }}>{t('Pick what you want to train and how hard. You get a session with sets, reps and weights, and can change any exercise.')}</div>
    <BodyMap className="qs-map" levels={levels} body={figureOf(S)} onMuscle={m => toggle(regionOfMuscle(m))} />
    <div className="row qs-regions" role="group" aria-label={t('Body regions')}>
      {REGIONS.map(r => <button key={r} type="button" className={'chip' + regionChip(r) + (regions.includes(r) ? ' on' : '')} aria-pressed={regions.includes(r)} onClick={() => toggle(r)}>{t(r)}</button>)}
    </div>
    <h4 className="sec">{t('Where are you training today?')}</h4>
    <div className="qs-places" role="group" aria-label={t('Where are you training today?')}>
      {[...gymsByDistance(gyms, near).map(({ profile: g, km }) => [placeOfGym(g.id), gymLabel(g), 'house', km != null ? fmtDistance(km * 1000) : null, gymPhotoSrc(g.cover)]),
        [PLACE_ALL, t('All equipment'), 'dumbbell', null], [PLACE_BODY, t('Body weight only'), 'figureStrength', null]].map(([v, label, icon, far, photo]) =>
        <button key={v} type="button" className={'qs-place' + (place === v ? ' on' : '')} aria-pressed={place === v} onClick={() => { chosen.current = true; setPlace(v) }}>
          {photo ? <img className="qs-place-pic" src={photo} alt="" loading="lazy" /> : <Icon name={icon} />}<span className="qs-place-n">{label}</span>{far && <span className="qs-place-km">{far}</span>}{place === v && <Icon name="check" className="qs-place-c" />}
        </button>)}
      {!near && gyms.some(g => placeOf(g)) && <button type="button" className="qs-link qs-near" disabled={locating} onClick={locate}>
        <Icon name="location" />{locating ? t('Finding you…') : t('Nearest first')}
      </button>}
    </div>
    <div className="small muted qs-hint">
      {gym ? t('Only exercises {0} has the equipment for, with its dumbbells and plates.', gymLabel(gym))
        : place === PLACE_BODY ? t('Only exercises that need no equipment.') : t('Every exercise, whatever equipment it needs.')}
      {!gyms.length && <> <button type="button" className="qs-link" onClick={() => closeThenNav(close, '/settings/gyms')}>{t('Set up your gym')}</button></>}
    </div>
    <h4 className="sec" id="qs-effort">{t('How hard?')}</h4>
    <Segmented className={'qs-effort e-' + effort} ariaLabelledby="qs-effort" value={effort} onChange={setEffort} options={EFFORT_LEVELS.map(e => ({ value: e, icon: EFFORT_ICON[e], label: t(e) }))} />
    <div className="small muted qs-hint">{t(EFFORT_HINT[effort])}</div>
    {!bodyKg && <button type="button" className="qs-bw small" onClick={weight}>
      <Icon name="scale" /><span>{t('Add your body weight and the weights are chosen for you.')}</span><Icon name="chevronRight" />
    </button>}
    <div style={{ height: 14 }} />
    <Button variant="primary" disabled={!ordered.length} onClick={() => { setSaved(false); setItems(quickPlan(S, { regions: ordered, effort, place }).items) }}>{t('Plan my session')}</Button>
    {!ordered.length && <div className="small dim" style={{ textAlign: 'center', marginTop: 8 }}>{t('Tap the body or a name to choose.')}</div>}
  </div>

  const totals = quickTotals(items)
  const swap = at => {
    const picker = exercisePicker(ex => {
      picker.close()
      setSaved(false)
      setItems(list => list.map((i, k) => (k === at ? quickItem(here(), ex, effort, i.region) : i)))
      // The alternatives open on what the place has: the gym's equipment, or body weight.
    }, { title: t('Swap exercise'), like: items[at].id, gym: gym ? gym.id : '', eq: place === PLACE_BODY ? 'body weight' : '' })
  }
  const save = () => {
    update(s => { s.routines.push(quickRoutine(items, { id: uid(), name, emoji: DEFAULT_GLYPH })) })
    setSaved(true)
    useUI.getState().toast(t('Saved to your plan as “{0}”', name))
  }
  const loadOf = i => {
    if (!(i.cfg.weight > 0)) return null
    const w = `${fmtNum(i.cfg.weight)} ${S.unit}`
    return i.rx?.assist ? t('{0} of help', w) : i.rx?.each ? t('{0} in each hand', w) : w
  }
  return <div className="qs">
    <h3>{name}</h3>
    <div className="muted small" style={{ marginBottom: 10 }}>
      {[placeName, cap(t(effort)), tn('{0} exercise', '{0} exercises', items.length), t('about {0} min', totals.minutes), totals.kcal ? t('about {0} kcal', totals.kcal) : null].filter(Boolean).join(' · ')}
    </div>
    {!bodyKg && <button type="button" className="qs-bw small" onClick={weight}>
      <Icon name="scale" /><span>{t('Add your body weight and the weights are chosen for you.')}</span><Icon name="chevronRight" />
    </button>}
    <div className="list qs-list">
      {items.map((i, at) => <div key={i.id} className="item qs-item">
        <button type="button" className="qs-thumb" aria-label={t('Details')} onClick={() => exerciseDetailSheet(EXIDX[i.id] || i.ex)}><Thumb ex={i.ex} /></button>
        <div className="grow">
          <div className={'tt ' + exerciseNameClass(i.ex)}>{exerciseNameFor(i.ex)}</div>
          <div className="ss">{[setsRepsOf(i.cfg), loadOf(i), t('rest {0} s', i.cfg.restSec)].filter(Boolean).join(' · ')}</div>
        </div>
        <button type="button" className="iconbtn" aria-label={`${t('Swap exercise')}: ${exerciseNameFor(i.ex)}`} onClick={() => swap(at)}><Icon name="swap" /></button>
        <button type="button" className="iconbtn" aria-label={`${t('Remove')}: ${exerciseNameFor(i.ex)}`} onClick={() => { setSaved(false); setItems(list => list.filter((_, k) => k !== at)) }}><Icon name="xmark" /></button>
      </div>)}
    </div>
    {!items.length && <div className="empty">{t('Nothing left. Go back and choose again.')}</div>}
    <div style={{ height: 14 }} />
    <Button variant="primary" icon="play" disabled={!items.length} onClick={() => beginQuickWorkout(items, name, close, { gymId: gym ? gym.id : null })}>{t('Start workout')}</Button>
    <div style={{ height: 6 }} />
    <Button icon="calendar" disabled={!items.length || saved} onClick={save}>{saved ? t('Saved') : t('Save as a routine in my plan')}</Button>
    <div style={{ height: 2 }} />
    <Button variant="ghost" icon="chevronLeft" onClick={() => setItems(null)}>{t('Back')}</Button>
  </div>
}

export const quickSessionSheet = () => useUI.getState().openSheet(close => <QuickSession close={close} />)
