// Which gym this is (afitapp): the equipment profile whose pin (profile.place, views/Gyms.jsx) is
// nearest to where the phone is, within `radiusM`. Pure; lib/where.js says where the phone is.
import { placeOf } from './shared-gyms.js'
import { kmBetween } from './shared-gyms.js'

export const GYM_RADIUS_M = 250

/** → { profile, meters } of the nearest pinned gym within `radiusM`, or null. */
export function nearestGym(profiles, pos, radiusM = GYM_RADIUS_M) {
  if (!pos || !Number.isFinite(pos.lat) || !Number.isFinite(pos.lng)) return null
  let best = null
  for (const p of Array.isArray(profiles) ? profiles : []) {
    const at = placeOf(p)
    if (!at) continue
    const m = kmBetween(pos, at) * 1000
    if (m <= radiusM && (!best || m < best.meters)) best = { profile: p, meters: Math.round(m) }
  }
  return best
}
