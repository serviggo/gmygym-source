import { useEffect, useState } from 'react'
import { t, getLang } from '../lib/i18n.js'
import { detailsNow, loadDetails, doseOf } from '../lib/exercise-details.js'
import Icon from './Icon.jsx'

// The exercise library's details on the detail sheet (lib/exercise-details.js): the level, effort
// and "at home" tags beside the others, and further down the muscles in plain words, the gear, the
// usual sets and reps, form cues, common mistakes, ways to make it harder or easier, and when to
// take care. Nothing shows for an exercise the library has not described, or while its pack loads.
export function useExerciseDetails(id) {
  const [, setTick] = useState(0)
  const now = detailsNow(id)
  useEffect(() => {
    if (now !== undefined) return
    let alive = true
    loadDetails(id).then(() => { if (alive) setTick(n => n + 1) })
    return () => { alive = false }
  }, [id, now])
  return now || null
}

const LEVEL = { beginner: 'Beginner level', intermediate: 'Intermediate level', advanced: 'Advanced level' }
const EFFORT = { low: 'Low effort', moderate: 'Moderate effort', high: 'High effort', very_high: 'Very high effort' }

/** Level, effort and "fine at home", as tags in the sheet's tag row. */
export function ExerciseLevelTags({ ex }) {
  const d = useExerciseDetails(ex.id)
  if (!d) return null
  return <>
    {LEVEL[d.level] && <span className="tag plain"><Icon name="trophy" />{t(LEVEL[d.level])}</span>}
    {EFFORT[d.effort] && <span className="tag plain">{t(EFFORT[d.effort])}</span>}
    {d.home && <span className="tag plain">{t('Fine to do at home')}</span>}
  </>
}

const Chips = ({ title, list }) => list?.length ? <div className="exabout-row">
  <div className="exabout-k">{t(title)}</div>
  <div className="exabout-v">{list.map(s => <span key={s} className="tag plain">{s}</span>)}</div>
</div> : null

const Points = ({ title, list }) => list?.length ? <>
  <h4 className="sec">{t(title)}</h4>
  <ul className="exabout-list">{list.map((s, i) => <li key={i}>{s}</li>)}</ul>
</> : null

export default function ExerciseAbout({ ex }) {
  const d = useExerciseDetails(ex.id)
  if (!d) return null
  const dose = doseOf(d.rx)
  const doseText = dose && [
    dose.hold ? t('Usually {0} sets of {1} s.', dose.sets, dose.hold) : t('Usually {0} sets of {1} reps.', dose.sets, dose.reps),
    dose.rest ? t('Rest {0} s between sets.', dose.rest) : '',
  ].filter(Boolean).join(' ')
  return <div className="exabout">
    <h4 className="sec">{t('About this exercise')}{getLang() !== 'en' && <span className="dim" style={{ textTransform: 'none', letterSpacing: 0 }}> · {t('in English')}</span>}</h4>
    <Chips title="Main muscles" list={d.primary} />
    <Chips title="Also works" list={d.secondary} />
    <Chips title="Stabilizers" list={d.stabilizers} />
    <Chips title="You need" list={d.need} />
    <Chips title="Optional" list={d.optional} />
    {doseText && <p className="small exabout-dose">{doseText}</p>}
    <Points title="Form cues" list={d.cues} />
    <Points title="Common mistakes" list={d.mistakes} />
    <Points title="Make it harder" list={d.harder} />
    <Points title="Make it easier" list={d.easier} />
    <Points title="Take care" list={d.care} />
  </div>
}
