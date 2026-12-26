// The coach as the app shows him (gmygym has one, Alex): name, a line about him, and the
// portrait rendered from afitapp's own 3D model. Who he is for the model, and the limits
// he keeps on a plan, are the Coach core's (api/coach/core/personas.js).
import { MEDIA_ROOT } from './media-url.js'
import { t } from './i18n.js'
import { PERSONA_IDS, DEFAULT_PERSONA, personaOf, isCoachId } from '../../../api/coach/core/personas.js'
import { COACH_AVATARS } from './coach-avatars-data.js'

export { PERSONA_IDS, DEFAULT_PERSONA, isCoachId }

// Literal t() calls, so check-source-strings sees every key.
const TEXT = {
  balanced: () => [t('Your coach'), t('The all-rounder. Sensible volume, steady progression, clear advice.')],
}
const ICON = { balanced: 'figureStrength' }
const BASE = ((typeof import.meta !== 'undefined' && import.meta.env && import.meta.env.VITE_OWN_BASE) || MEDIA_ROOT + 'own/') + 'coach/'

/** The coach of this profile: always the one there is. */
export const personaIdOf = S => personaOf(S?.coach?.persona).id

/** The portrait of coach `id` (the small one for chat bubbles), or null when there is none yet. */
export function avatarSrc(id, small = false, table = COACH_AVATARS) {
  const a = Object.hasOwn(table, id) ? table[id] : null
  const name = a && (small ? a.small || a.file : a.file)
  return name ? BASE + encodeURIComponent(name) + '.webp' : null
}

/** Everything a card shows about coach `id`. */
export function personaCard(id) {
  const p = personaOf(id)
  const [kind, about] = TEXT[p.id]()
  return { id: p.id, name: p.name, kind, about, icon: ICON[p.id], avatar: avatarSrc(p.id), small: avatarSrc(p.id, true) }
}
