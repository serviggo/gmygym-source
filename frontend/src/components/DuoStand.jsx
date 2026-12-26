import { useEffect } from 'react'
import { useStore } from '../store/useStore.js'
import { exOr } from '../lib/exercises.js'
import { exerciseNameFor, t } from '../lib/i18n.js'
import Media from './Media.jsx'
import SetClock from './SetClock.jsx'
import Icon from './Icon.jsx'
import FocusView from '../views/FocusView.jsx'

// Stand mode on the iPhone Duo (lib/duo.js, pose "stand" or "tall"): the phone stands half open on the bench, or is
// held upright with the fold across. Above the fold, what to do: the movement in 3D, big, with the exercise, the sets
// done and the set clock; below it, what to log: the set on its own (FocusView), with large steppers and Complete. The
// fold itself carries nothing. The rest timer docks at the bottom of the top half (duo.css), where it can be read from
// the bench. ⌄ goes back to the whole workout screen for this session; Finish is the screen's own.
export default function DuoStand({ entryIdx, unit, done, total, focusProps, onExit, onFinish }) {
  const entry = useStore(s => s.S.active?.entries?.[entryIdx])
  useEffect(() => {
    document.body.classList.add('duo-standing')
    return () => document.body.classList.remove('duo-standing')
  }, [])
  if (!entry) return null
  const ex = exOr(entry.id)
  return <div className="duo-stand" data-testid="duo-stand">
    <section className="duo-stand-top">
      <div className="duo-stand-bar">
        <button type="button" className="iconbtn" aria-label={t('Minimize')} title={t('Minimize')} onClick={onExit}><Icon name="chevronDown" /></button>
        <div className="duo-stand-title">
          <div className="duo-stand-name">{exerciseNameFor(ex)}</div>
          <div className="sub">{t('{0} sets', done + '/' + total)}</div>
        </div>
        <SetClock />
        <button type="button" className="btn primary duo-stand-finish" onClick={onFinish}>{t('Finish')}</button>
      </div>
      <div className="duo-stand-media"><Media key={entry.id} ex={ex} notes={entry.target?.notes} /></div>
    </section>
    <div className="duo-stand-fold" aria-hidden="true" />
    <section className="duo-stand-bottom">
      <FocusView entryIdx={entryIdx} unit={unit} {...focusProps} />
    </section>
  </div>
}
