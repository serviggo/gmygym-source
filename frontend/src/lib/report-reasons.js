import { t } from './i18n.js'

/** Why something is reported, as [what the admins read, always English; what the person sees]. */
export const reportReasons = () => [
  ['Harassment or hate', t('Harassment or hate')], ['Sexual content', t('Sexual content')], ['Spam or scam', t('Spam or scam')],
  ['Dangerous advice', t('Dangerous advice')], ['Something else', t('Something else')],
]
