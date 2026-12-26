// Apple Health for the AI coach: the phone adds up each day (AppleHealthPlugin.readDaily) and sends
// those totals to the server, only while the person's own switch in AI Settings is on. The server
// keeps them for the coach's get_health_records tool and deletes them when the switch goes off.
import { enableRead, healthPlugin, loadHealth } from './health-sync.js'
import { isOn, setModule } from './modules.js'
import { api } from './api.js'

const KEY = 'gmygym.coachHealth'          // { on, at }: this phone sends; when it last did
const EVERY_MS = 30 * 60e3, FIRST_DAYS = 120, LATER_DAYS = 14, CHUNK = 30

const read = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {} } catch { return {} } }
const write = v => { try { localStorage.setItem(KEY, JSON.stringify(v)) } catch { /* private mode */ } }

export async function coachHealthAvailable() {
  const p = await healthPlugin().catch(() => null)
  return p?.platform === 'ios'
}

/** Shows Apple's own permission sheet for what the coach may read. */
export async function askCoachHealth() {
  const p = await healthPlugin()
  if (p?.platform !== 'ios') throw new Error('unavailable')
  await p.HC.requestPermissions({ read: ['coach'] })
}

export const stopCoachHealth = () => write({ on: false, at: 0 })

/**
 * Someone who gave the coach Apple Health wants their scale's weigh-ins in the log too. The two
 * were separate switches, so a phone that turned the first on earlier never imported a weight.
 * Apple shows no sheet for what it was already asked. Returns whether it turned the import on.
 */
export async function ensureWeightImport(getState, update) {
  if (!read().on) return false
  const p = await healthPlugin().catch(() => null)
  if (p?.platform !== 'ios') return false
  const h = await loadHealth()
  if (h.readWeight && isOn(getState(), 'health')) return false
  if (!isOn(getState(), 'health')) update(s => { setModule(s, 'health', true) })
  if (h.readWeight) return true
  const r = await enableRead('weight', getState)
  return !!r?.ok
}

/** Sends the recent days if this phone has the switch on and has not sent for a while. */
export async function syncCoachHealth({ force = false } = {}) {
  const was = read()
  if (!force && !was.on) return 0
  if (!force && Date.now() - (was.at || 0) < EVERY_MS) return 0
  const p = await healthPlugin().catch(() => null)
  if (p?.platform !== 'ios') return 0
  const { days = [] } = await p.HC.readDaily({ days: was.at ? LATER_DAYS : FIRST_DAYS })
  let saved = 0
  try {
    for (let i = 0; i < days.length; i += CHUNK) {
      const r = await api('/api/agent/health', { method: 'PUT', body: JSON.stringify({ days: days.slice(i, i + CHUNK) }) })
      saved += r.saved || 0
    }
  } catch (e) {
    // Switched off from another device: this phone stops sending.
    if (e?.status === 403) stopCoachHealth()
    throw e
  }
  write({ on: true, at: Date.now() })
  return saved
}
