import { t } from '../lib/i18n.js'
import { fmtNum } from '../lib/format.js'
import CardHead from './CardHead.jsx'
import { GROUPS } from '../lib/week-targets.js'

// The week's targets on Home (lib/week-targets.js): about how many calories burned, cardio
// minutes, and hard sets per muscle group, each against what the week should hold. The sessions
// fill them wherever they are trained (lib/session-adapt.js).
const NAME = () => ({ chest: t('Chest'), back: t('Back'), legs: t('Legs'), shoulders: t('Shoulders'), arms: t('Arms'), core: t('Core') })

function Bar({ label, done, target, unit }) {
  const pct = target ? Math.min(100, Math.round((done / target) * 100)) : 0
  return <div className="wt-bar">
    <div className="wt-bar-h"><span>{label}</span><b>{fmtNum(done)}<i> / {fmtNum(target)} {unit}</i></b></div>
    <div className="water-bar"><b style={{ width: pct + '%', background: pct >= 100 ? 'var(--green)' : 'var(--acc)' }} /></div>
  </div>
}

export default function WeekTargets({ progress }) {
  const names = NAME()
  return <div className="card week-targets">
    <CardHead icon="target" tint="var(--orange)" eyebrow={t('This week')} title={t('Your week’s targets')} sub={t('Every session counts, wherever you train it.')} />
    <Bar label={t('Calories burned (about)')} done={progress.burn.done} target={progress.burn.target} unit="kcal" />
    <Bar label={t('Cardio')} done={progress.cardio.done} target={progress.cardio.target} unit={t('min')} />
    <div className="wt-sets">
      {GROUPS.map(g => { const s = progress.sets.find(x => x.group === g); const full = s.done >= s.target
        return <span key={g} className={'wt-set' + (full ? ' full' : s.done ? ' some' : '')}><span>{names[g]}</span><b>{s.done}/{s.target}</b></span> })}
    </div>
  </div>
}
