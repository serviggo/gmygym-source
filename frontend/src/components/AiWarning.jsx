import { t } from '../lib/i18n.js'
import Icon from './Icon.jsx'

// The warning every AI plan carries (afitapp): a training plan from the Coach, the dietitian's
// week, a recipe. Plain and in the same words everywhere, so nobody has to read the small print.
export default function AiWarning({ kind = 'training' }) {
  return <div className="ai-warn" role="note">
    <Icon name="warning" />
    <span>
      <b>{kind === 'food' ? t('Stop and get help if something feels wrong.') : t('If you feel unwell, stop right away.')}</b>{' '}
      {kind === 'food'
        ? t('This menu was written by AI and checked only for the allergies you named. It can be wrong and is not medical advice. With a health condition, during pregnancy, or if you feel unwell, ask a doctor or a registered dietitian first.')
        : t('Dizziness, chest pain, shortness of breath or sharp pain mean stop now. This plan was written by AI and can be wrong. It is not medical advice: check with a doctor before you start if you have a health condition.')}
    </span>
  </div>
}
