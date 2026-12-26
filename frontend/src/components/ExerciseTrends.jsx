import { useMemo, useState } from 'react'
import { t, tn } from '../lib/i18n.js'
import { fmtNum, fmtVol } from '../lib/format.js'
import { exerciseTrends } from '../lib/exercise-trends.js'
import { fmtClock } from '../lib/set-clock.js'
import { speedUnitOf } from '../lib/speed.js'
import { formulaOf } from '../lib/onerm.js'
import LineChart from './LineChart.jsx'
import './ExerciseTrends.css'

// Trends of one exercise (lib/exercise-trends.js), short term and long term: one small chart per
// metric with its reading in words, "Up 4% in 4 weeks", "Rest is getting shorter". `S` is the
// state as the exercise sees it (lib/ex-unit.js exView), so weights read in its own unit.

const NAMES = {
  e1rm: () => t('Est. 1RM'), volume: () => t('Volume'), best: () => t('Best set'), reps: () => t('Total reps'),
  setTime: () => t('Set time'), rest: () => t('Rest'), hold: () => t('Longest hold'), held: () => t('Total time held'),
  duration: () => t('Duration'), distance: () => t('Distance'), pace: () => t('Pace'),
}

// The words of a reading: a time says which way it goes, a pace whether it got faster, anything
// else its change in percent over the window.
function readingText(m, win) {
  const r = m.reading
  if (!r) return t('Too few sessions to tell')
  const dir = r.dir
  if (m.key === 'setTime') return dir === 'up' ? t('Sets are getting longer') : dir === 'down' ? t('Sets are getting shorter') : t('Set time is steady')
  if (m.key === 'rest') return dir === 'up' ? t('Rest is getting longer') : dir === 'down' ? t('Rest is getting shorter') : t('Rest is steady')
  if (m.key === 'pace') return dir === 'down' ? t('Pace is getting faster') : dir === 'up' ? t('Pace is getting slower') : t('Pace is steady')
  const pct = Math.abs(r.pct)
  if (win.key === 'short') return dir === 'up' ? t('Up {0}% in 4 weeks', pct) : dir === 'down' ? t('Down {0}% in 4 weeks', pct) : t('Flat over 4 weeks')
  const n = win.months
  return dir === 'up' ? tn('Up {1}% in {0} month', 'Up {1}% in {0} months', n, pct)
    : dir === 'down' ? tn('Down {1}% in {0} month', 'Down {1}% in {0} months', n, pct)
      : tn('Flat over {0} month', 'Flat over {0} months', n)
}

export default function ExerciseTrends({ S, exId }) {
  const speedUnit = speedUnitOf(S)
  const formula = formulaOf(S)
  // The day, not the millisecond: the trends (and the charts' points) keep their identity across
  // re-renders, so a chart's tooltip stays under the finger (LineChart drops it on new points).
  const day = new Date().toDateString()
  const tr = useMemo(() => exerciseTrends(S, exId, { formula, speedUnit }), [S.workouts, S.dbLoad, exId, formula, speedUnit, day])
  const [key, setKey] = useState('short')
  if (!tr.total || !tr.windows.some(w => w.sessions > 0)) return null
  const win = tr.windows.find(w => w.key === key) || tr.windows[0]
  const unit = S.unit
  const dist = speedUnit === 'mph' ? 'mi' : 'km'
  const val = (m, p) => {
    switch (m.key) {
      case 'e1rm': return fmtNum(Math.round(p.y * 10) / 10) + ' ' + unit
      case 'volume': return fmtVol(Math.round(p.y), unit)
      case 'best': return tr.kind === 'reps' ? tn('{0} rep', '{0} reps', p.y) : fmtNum(p.w) + ' ' + unit + (p.r ? ' × ' + p.r : '')
      case 'reps': return tn('{0} rep', '{0} reps', Math.round(p.y))
      case 'setTime': case 'rest': case 'hold': case 'held': return fmtClock(p.y * 1000)
      case 'duration': return t('{0} min', fmtNum(Math.round(p.y)))
      case 'distance': return fmtNum(Math.round(p.y * 100) / 100) + ' ' + dist
      case 'pace': return fmtClock(p.y * 60000) + ' /' + dist
      default: return fmtNum(p.y)
    }
  }
  const chartUnit = m => (m.key === 'e1rm' || m.key === 'volume' || (m.key === 'best' && tr.kind !== 'reps')) ? unit
    : m.key === 'best' || m.key === 'reps' ? t('reps') : m.key === 'duration' ? t('min') : m.key === 'distance' ? dist : m.key === 'pace' ? 'min/' + dist : 's'
  const tone = m => {
    const r = m.reading
    if (!r || r.dir === 'flat' || !m.good) return ''
    return (r.dir === 'up' ? 1 : -1) * m.good > 0 ? ' good' : ' bad'
  }
  const opts = tr.windows.map(w => ({ value: w.key, label: w.key === 'short' ? t('Last 4 weeks') : tn('Last {0} month', 'Last {0} months', w.months) }))
  return <div className="xtrends" data-trends={win.key}>
    <h4 className="sec">{t('Trends')}</h4>
    {/* Two chips, not a second segmented control: the cards this sits in keep one range control. */}
    {opts.length > 1 && <div className="xtrends-win" role="group" aria-label={t('Trends')}>
      {opts.map(o => <button key={o.value} type="button" className={'chip nocap' + (o.value === win.key ? ' on' : '')}
        aria-pressed={o.value === win.key} onClick={() => setKey(o.value)}>{o.label}</button>)}
    </div>}
    {win.metrics.length ? <div className="xtrends-grid">
      {win.metrics.map(m => <div key={m.key} className="xtrend" data-trend={m.key}>
        <div className="xtrend-n">{NAMES[m.key]()}</div>
        <div className="xtrend-v">{val(m, m.last)}</div>
        <div className="xtrend-c"><LineChart points={m.points} h={80} axes={false} unit={chartUnit(m)} color="var(--blue)" /></div>
        <div className={'xtrend-r' + tone(m)}>{readingText(m, win)}</div>
      </div>)}
    </div> : <div className="muted small">{t('No sessions in this period.')}</div>}
  </div>
}
