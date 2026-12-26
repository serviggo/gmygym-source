// The account's photo, or its initial, in a circle: the Profile screen's large one
// (views/Profile.jsx) and the small one in Home's header (views/Home.jsx). The photo is the one the
// coach agent keeps (api/agent/, PUT /api/agent/profile/photo); without the agent, or without a
// photo, the circle shows the first letter of the name.
import { useEffect, useState } from 'react'
import { useStore } from '../store/useStore.js'
import { agentOn, agentStatus, agentImage, PHOTO_PATH } from '../lib/agent-api.js'
import '../agent.css'

/** The profile photo (or the initial) in a circle; `src` an object URL. */
export function ProfilePhoto({ src, name, size = 88 }) {
  return <span className="prof-photo" style={{ width: size, height: size, fontSize: Math.round(size * 0.4) }}>
    {src ? <img src={src} alt="" /> : <span aria-hidden="true">{(String(name || '?').trim()[0] || '?').toUpperCase()}</span>}
  </span>
}

// Home opens often and the photo seldom changes, so it is fetched once per account and page load.
// The Profile screen tells this copy when it loads or saves a photo (rememberProfilePhoto), so Home
// shows the new one at once.
let cache = { uid: null, url: null }
const listeners = new Set()

export function rememberProfilePhoto(uid, url) {
  cache = { uid, url }
  listeners.forEach(f => f())
}

/** The signed-in account's photo as an object URL, or null (none, no agent, or not loaded yet). */
export function useProfilePhoto() {
  const uid = useStore(s => s.user?.id)
  const on = useStore(s => agentOn(s))
  const [, bump] = useState(0)
  useEffect(() => {
    const f = () => bump(n => n + 1)
    listeners.add(f)
    return () => { listeners.delete(f) }
  }, [])
  useEffect(() => {
    if (!on || !uid || cache.uid === uid) return
    cache = { uid, url: null }   // claimed before the request, so two screens do not both ask
    agentStatus()
      .then(s => (s?.profile?.hasPhoto ? agentImage(PHOTO_PATH + '?v=' + Date.now()) : null))
      .then(url => { if (cache.uid === uid) rememberProfilePhoto(uid, url) })
      .catch(() => { if (cache.uid === uid && !cache.url) cache = { uid: null, url: null } })   // try again next time
  }, [on, uid])
  return on && uid && cache.uid === uid ? cache.url : null
}
