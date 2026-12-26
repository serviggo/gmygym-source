import { t } from '../lib/i18n.js'
import Icon from './Icon.jsx'
import { sparkPath } from '../lib/spark.js'

// Home's one-line dashboard: the numbers people look for first, side by side. Each tile is a
// button to where its number comes from. `weight` is { value, unit, series } or null when there
// is no weigh-in yet; `streak` the running streak in weeks; `week` { done, planned }.
export default function StatStrip({ weight, streak, week, onWeight, onStreak, onWeek }) {
  const path = weight ? sparkPath(weight.series, 64, 22) : ''
  return <div className="statstrip" role="group" aria-label={t('Your numbers')}>
    {weight !== undefined && <button type="button" className="stat" onClick={onWeight}>
      <span className="stat-l">{t('Weight')}</span>
      <span className="stat-v">{weight ? <>{weight.value}<i>{weight.unit}</i></> : <Icon name="plus" />}</span>
      {path ? <svg className="stat-spark" viewBox="0 0 64 22" preserveAspectRatio="none" aria-hidden="true"><path d={path} /></svg>
        : <span className="stat-s">{weight ? '' : t('Log weight')}</span>}
    </button>}
    {streak !== undefined && <button type="button" className="stat" onClick={onStreak}>
      <span className="stat-l">{t('Streak')}</span>
      <span className="stat-v">{streak}<i>{t('wk')}</i></span>
      <span className="stat-s"><Icon name="flame" className={streak > 0 ? 'lit' : ''} /></span>
    </button>}
    <button type="button" className="stat" onClick={onWeek}>
      <span className="stat-l">{t('This week')}</span>
      <span className="stat-v">{week.done}{week.planned ? <i>/ {week.planned}</i> : null}</span>
      <span className="stat-bar" aria-hidden="true"><b style={{ width: Math.min(100, week.planned ? (week.done / week.planned) * 100 : week.done ? 100 : 0) + '%' }} /></span>
    </button>
  </div>
}
