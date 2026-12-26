// What the coach can do for this account (api/coach/core/features.js): its plan, from the server,
// minus what the person turned off. The server enforces the same rules; this only shapes the screens.
import { FEATURES, activeFeatures, featureOff, setFeatureOff } from '../../../api/coach/core/features.js'
import { sleepSettings } from '../../../api/coach/core/sleep.js'

/** The features the plan includes, or null when this server has no plans. */
export const planAllows = config => config?.plan?.features || null
/** What works now: { chat: true, … }. Reads a store snapshot, or any { config, S }. */
export const liveFeatures = st => activeFeatures(planAllows(st?.config), st?.S)
export const featureOn = (st, id) => liveFeatures(st)[id] !== false

/**
 * One row per feature for the settings page: `included` (by the plan), `on` (the person's switch)
 * and `blockedBy` (the feature it works through, while that one is off). Sleep's switch is the reminder itself.
 */
export function featureRows(config, S) {
  const allowed = planAllows(config), live = activeFeatures(allowed, S)
  return FEATURES.map(f => {
    const included = !allowed || allowed[f.id] === true
    const on = f.id === 'sleep' ? sleepSettings(S).on : !featureOff(S, f.id)
    return { ...f, included, on, blockedBy: included && f.needs && !live[f.needs] ? f.needs : null }
  })
}
export { setFeatureOff }
