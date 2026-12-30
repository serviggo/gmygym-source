// The shared-gym routes of the server (api/gym-routes.js), and the one job that needs both the
// server and the store: keeping the equipment profiles in step with the gyms this account is in.
// The rules are in lib/shared-gyms.js; this file only fetches and applies.
import { api } from './api.js'
import { useStore } from '../store/useStore.js'
import { refreshShared, gymPayload, linkOwner, unlink, sharedOf, profileFromGym, profileIdFor } from './shared-gyms.js'

const post = (path, body) => api(path, { method: 'POST', body: JSON.stringify(body || {}) })
const query = o => Object.entries(o).filter(([, v]) => v != null && v !== '').map(([k, v]) => k + '=' + encodeURIComponent(v)).join('&')

/** Whether gyms can be shared and joined here: signed in, to a server that has the list. */
export const gymsOn = st => !!st?.user && !!st?.config?.gyms

export const listMyGyms = async () => (await api('/api/gyms')).gyms || []
/** The public gyms: by name (`q`), nearest first from `near` ({ lat, lng }). */
export const findGyms = async ({ q = '', near = null } = {}) => {
  const r = await api('/api/gyms/find?' + query({ q, lat: near?.lat, lng: near?.lng }))
  // `blocked`: how many people this account blocked here, so the page can offer to take it back.
  return Object.assign(r.gyms || [], { blocked: r.blocked || 0 })
}
export const getGym = async ({ id, code }) => (await api('/api/gyms/gym?' + query(code != null ? { code } : { id }))).gym

/** Rates a gym the account joined (or changes that rating). → the gym, with its ratings. */
export const rateGym = async (id, { stars, text = '', name = '' }) => (await post('/api/gyms/review', { id, stars, text, name })).gym
/** Takes the account's own rating back; with `reviewId`, an admin removes somebody else's. → the gym. */
export const unrateGym = async (id, reviewId = null) => (await post('/api/gyms/review/delete', { id, ...(reviewId ? { review: reviewId } : {}) })).gym

/** Reports a gym to the admins, or with `review` one of its ratings. `code`: how the gym was opened, if with one. */
export const reportGym = ({ id, review, code, reason }) => post('/api/gyms/report', { id, review, code, reason })
/** Blocks whoever shared the gym, or with `review` wrote that rating: their gyms and ratings are left out from then on. */
export const blockGymPerson = ({ id, review, code }) => post('/api/gyms/block', { id, review, code })
export const unblockGymPeople = () => post('/api/gyms/unblock')
export const adminGymReports = async () => (await api('/api/admin/gyms/reports')).reports || []
export const adminSettleGymReport = (id, action) => post('/api/admin/gyms/report', { id, action })

/**
 * Brings the profiles in step with the server's list (refreshShared). Quiet: a server that
 * cannot be reached changes nothing and is tried again the next time somebody looks.
 * → the report, or null when there was nothing to ask.
 */
export async function syncSharedGyms({ store = useStore, list = listMyGyms } = {}) {
  const st = store.getState()
  if (!gymsOn(st)) return null
  // Nothing shared, nothing joined here, and nothing to learn from another device that the
  // profile's own sync would not bring: still asked, because a gym joined on a device that has
  // not synced yet, or an owner's change, is only on the server's list.
  let gyms
  try { gyms = await list() } catch { return null }
  let report = null
  // Compared first without writing: an update that changes nothing would still stamp and push.
  const probe = { equipProfiles: store.getState().S.equipProfiles, activeEquipId: store.getState().S.activeEquipId }
  const dry = refreshShared(probe, gyms)
  if (!dry.added && !dry.updated && !dry.unlinked) return dry
  store.getState().update(s => { report = refreshShared(s, gyms) })
  return report
}

/**
 * Shares profile `profileId`, or sends its changes when it is shared already. The profile is
 * linked to the row the server answers with. Throws what the server refused.
 */
export async function shareGym(profileId, visibility, { rotate = false, store = useStore } = {}) {
  const S = store.getState().S
  const p = (S.equipProfiles || []).find(x => x.id === profileId)
  if (!p) throw new Error('no such profile')
  const { gym } = await post('/api/gyms/save', { ...gymPayload(p, S, visibility), ...(rotate ? { rotate: true } : {}) })
  store.getState().update(s => { s.equipProfiles = (s.equipProfiles || []).map(x => (x.id === profileId ? linkOwner(x, gym) : x)) })
  return gym
}

/** An owner's saved profile goes to its members: sent again, quietly, when it is shared. */
export async function pushIfShared(profileId, { store = useStore } = {}) {
  const st = store.getState()
  const p = (st.S.equipProfiles || []).find(x => x.id === profileId)
  const link = sharedOf(p)
  if (!gymsOn(st) || !link || link.role !== 'owner') return null
  try { return await shareGym(profileId, link.visibility, { store }) } catch { return null }
}

/** Stops sharing: the gym leaves the server's list, the profile stays as a plain one. */
export async function unshareGym(profileId, { store = useStore } = {}) {
  const p = (store.getState().S.equipProfiles || []).find(x => x.id === profileId)
  const link = sharedOf(p)
  if (!link) return
  try { await post('/api/gyms/delete', { id: link.id }) }
  catch (e) { if (e?.status !== 404) throw e }     // gone already: the same end
  store.getState().update(s => { s.equipProfiles = (s.equipProfiles || []).map(x => (x.id === profileId ? unlink(x) : x)) })
}

/**
 * Joins a gym (a public one by `id`, any by `code`) and gives it a profile here, or links the one
 * it already has. → { gym, profileId }
 */
export async function joinGym({ id = null, code = null }, { store = useStore, now = Date.now() } = {}) {
  const { gym } = await post('/api/gyms/join', code != null ? { code } : { id })
  const pid = profileIdFor(gym.id)
  let profileId = pid
  store.getState().update(s => {
    const list = s.equipProfiles || []
    const have = list.find(x => sharedOf(x)?.id === gym.id) || list.find(x => x.id === pid)
    if (have) { profileId = have.id; return }
    s.equipProfiles = [...list, profileFromGym(gym, now)]
    if (!s.activeEquipId) s.activeEquipId = pid
  })
  return { gym, profileId }
}

/** Leaves a joined gym. The profile stays, as the member's own, unless `removeProfile`. */
export async function leaveGym(profileId, { removeProfile = false, store = useStore } = {}) {
  const p = (store.getState().S.equipProfiles || []).find(x => x.id === profileId)
  const link = sharedOf(p)
  if (link) {
    try { await post('/api/gyms/leave', { id: link.id }) }
    catch (e) { if (e?.status !== 404) throw e }
  }
  if (!removeProfile) store.getState().update(s => { s.equipProfiles = (s.equipProfiles || []).map(x => (x.id === profileId ? unlink(x) : x)) })
}
