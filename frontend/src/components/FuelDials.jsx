import Icon from './Icon.jsx'
import { fmtNum } from '../lib/format.js'
import { t } from '../lib/i18n.js'
import { litTicks } from '../lib/day-fuel.js'
import { volNumber, volLabel } from '../lib/volume.js'

// The day's targets on Home: one large energy dial and four small ones, each a gauge of separate
// ticks with its open side at the bottom (lib/day-fuel.js has the numbers).
const SWEEP = 270
const Ticks = ({ lit, n, inner }) => <svg viewBox="0 0 100 100" className="fuel-ticks" aria-hidden="true">
  {Array.from({ length: n }, (_, i) => <line key={i} x1="50" y1={50 - inner} x2="50" y2="3"
    className={i < lit ? 'on' : undefined} style={{ '--i': i }}
    transform={`rotate(${-SWEEP / 2 + SWEEP * i / (n - 1)} 50 50)`} />)}
</svg>

const LABELS = () => ({ kcal: t('Energy'), protein: t('Protein'), carbs: t('Carbs'), fat: t('Fat'), water: t('Water') })

export default function FuelDials({ fuel, S }) {
  const labels = LABELS()
  const number = x => fmtNum(x.id === 'water' ? volNumber(x.done, S) : x.done)
  const goal = x => fmtNum(x.id === 'water' ? volNumber(x.goal, S) : x.goal)
  const unit = x => (x.id === 'kcal' ? 'kcal' : x.id === 'water' ? volLabel(S) : 'g')
  const spoken = x => `${labels[x.id]}: ${number(x)} / ${goal(x)} ${unit(x)}`
  const [energy, ...rest] = fuel.items
  return <div className="fuel">
    <div className={`fuel-dial big f-kcal ${energy.state}`} role="img" aria-label={spoken(energy)}>
      <Ticks lit={litTicks(energy.done, energy.goal, 34)} n={34} inner={39} />
      <span className="fuel-mid"><b>{number(energy)}</b><i>/ {goal(energy)}</i></span>
      <span className="fuel-unit">kcal</span>
    </div>
    <div className="fuel-minis">
      {rest.map(x => <div key={x.id} className={`fuel-mini f-${x.id} ${x.state}`} role="img" aria-label={spoken(x)}>
        <div className="fuel-dial">
          <Ticks lit={litTicks(x.done, x.goal, 18)} n={18} inner={35} />
          <span className="fuel-mid"><b>{number(x)}</b></span>
          {x.state === 'met' && x.minimum && <span className="fuel-unit"><Icon name="check" /></span>}
        </div>
        <span className="fuel-txt"><span>{labels[x.id]}</span><i>/ {goal(x)} {unit(x)}</i></span>
      </div>)}
    </div>
  </div>
}
