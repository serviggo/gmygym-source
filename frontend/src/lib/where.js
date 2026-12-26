// Where this device is, for "near me" on the gym pages. The phone app asks its own location
// plugin (lib/gym-reminder.js, the one permission it already explains); a browser asks the
// browser. `ask: false` answers only when that was allowed before, so opening a page never puts
// a permission question on the screen: a tap on "Current location" does.
import { MOBILE } from './mobile.js'
import { gymPermissions, askForegroundLocation, currentPosition } from './gym-reminder.js'

const valid = (lat, lng) => Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180

async function browserAllowed(nav) {
  try { return (await nav.permissions.query({ name: 'geolocation' })).state === 'granted' } catch { return false }
}

/** → { lat, lng } or null (not allowed, not found, no such thing on this device). */
export async function whereNow({ ask = true, mobile = MOBILE, nav = typeof navigator !== 'undefined' ? navigator : null, timeout = 10000 } = {}) {
  if (mobile) {
    let p = await gymPermissions()
    if (p?.location !== 'granted' && ask) p = await askForegroundLocation()
    if (p?.location !== 'granted') return null
    const h = await currentPosition()
    return h ? { lat: h.lat, lng: h.lng } : null
  }
  if (!nav?.geolocation) return null
  if (!ask && !(await browserAllowed(nav))) return null
  return new Promise(resolve => {
    nav.geolocation.getCurrentPosition(
      pos => { const lat = pos?.coords?.latitude, lng = pos?.coords?.longitude; resolve(valid(lat, lng) ? { lat, lng } : null) },
      () => resolve(null),
      { enableHighAccuracy: false, timeout, maximumAge: 5 * 60000 },
    )
  })
}
