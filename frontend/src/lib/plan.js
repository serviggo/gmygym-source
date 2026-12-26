// The account's plan as the server says it (GET /api/config `plan`, api/plans.js): free or paid.
// A server without plans, a guest and a phone on its own say nothing, and then nothing is limited.
import { sharedOf } from './shared-gyms.js'

/** How many gyms of their own this account may set up, or null for no limit. */
export const gymLimit = config => (Number.isFinite(config?.plan?.gyms) ? config.plan.gyms : null)

/** The gyms that count against it: the ones set up here, not the ones joined from somebody else. */
export const ownGyms = S => (Array.isArray(S?.equipProfiles) ? S.equipProfiles : []).filter(p => p && sharedOf(p)?.role !== 'member').length

/** Whether one more gym of their own fits. */
export const canAddGym = (S, config) => { const cap = gymLimit(config); return cap == null || ownGyms(S) < cap }

/** Whether the server has an AI Coach that this account's plan does not include. */
export const coachIsPaidOnly = config => config?.coach?.paidOnly === true
