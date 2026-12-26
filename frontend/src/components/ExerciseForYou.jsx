import { useStore } from '../store/useStore.js'
import { t } from '../lib/i18n.js'
import { fmtNum } from '../lib/format.js'
import { forYou } from '../lib/exercise-for-you.js'
import { useExerciseDetails } from './ExerciseAbout.jsx'
import Icon from './Icon.jsx'

// "For you" on the detail sheet: the weight to start with and what the usual dose burns, from their
// own weigh-in, gym and logged sets (lib/exercise-for-you.js, the Coach's calculator). Without a
// weigh-in it asks for one instead of guessing.
export default function ExerciseForYou({ ex }) {
  const details = useExerciseDetails(ex.id)
  const S = useStore(s => s.S)
  const r = forYou(S, ex, details)
  if (!r || r.kind === 'gentle' && !r.kcal) return null
  const w = n => `${fmtNum(n)} ${r.start?.unit || 'kg'}`
  const s = r.start
  const start = !s ? null
    : s.watts ? t('Start at about {0} W, a pace you can still talk at.', s.watts)
    : s.assist ? t('Start with about {0} of help from the machine, less as you get stronger.', w(s.weight))
    : r.load === 'barbell' && s.weight ? (s.perSide ? t('Start with {0}: the bar and {1} a side.', w(s.weight), w(s.perSide)) : t('Start with the empty bar ({0}).', w(s.weight)))
    : r.load === 'stack' && s.weight ? t('Start with about {0} on the stack. Machines differ: pick the plate where 10 reps feel easy.', w(s.weight))
    : s.each && s.weight ? t('Start with {0} in each hand.', w(s.weight))
    : s.weight ? t('Start with {0}.', w(s.weight))
    : r.load === 'band' ? t('Start with a light band.')
    : r.kind === 'cardio' ? t('Start at a pace you can still talk at.')
    : r.kind === 'body' ? t('Your body is the load.')
    : null
  const dose = r.dose.min ? t('{0} min', r.dose.min) : r.dose.sec ? `${r.dose.sets} × ${r.dose.sec} s` : `${r.dose.sets} × ${r.dose.reps}`
  return <div className="exforyou">
    <h4 className="sec">{t('For you')}</h4>
    {r.bodyKg ? <>
      {start && <p className="exforyou-start"><Icon name="dumbbell" />{start}</p>}
      {r.fromOwn && <p className="small dim">{t('From your own logged sets.')}</p>}
      {r.kcal && <p className="small exforyou-kcal"><Icon name="flame" />{t('{0} burns about {1} kcal at your weight ({2} to {3}).', dose, r.kcal.kcal, r.kcal.low, r.kcal.high)}</p>}
    </> : <>
      {start && r.kind !== 'body' && <p className="exforyou-start"><Icon name="dumbbell" />{r.kind === 'lift' ? t('Start light: a weight you could lift 15 times, for 10.') : start}</p>}
      <p className="small dim">{t('Log your body weight to see a starting weight and the calories worked out for you.')}</p>
    </>}
  </div>
}
