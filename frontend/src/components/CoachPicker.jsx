import { useState } from 'react'
import Icon from './Icon.jsx'
import { personaCard } from '../lib/coach-personas.js'
import { MEDIA_CORS } from '../lib/media-url.js'

// A coach's portrait (lib/coach-personas.js), or its icon on a tinted disc while there is none.
export function CoachAvatar({ id, size = 40, small = true }) {
  const c = personaCard(id)
  const src = small ? c.small : c.avatar
  const [broken, setBroken] = useState(false)
  return <span className={'coach-av coach-av-' + c.id} style={{ width: size, height: size }} aria-hidden="true">
    {src && !broken ? <img crossOrigin={MEDIA_CORS} src={src} alt="" width={size} height={size} draggable={false} onError={() => setBroken(true)} /> : <Icon name={c.icon} />}
  </span>
}
