// A gym shared with others, or joined from them (the server side is api/gyms.js).
//
// A gym here has always been an equipment profile (lib/gym-inventory.js): a name, what is there,
// its plates, dumbbells and bars. That is still all of it. A profile can now also say what kind
// of place it is and where (`kind`, `place`), and be linked to a gym on the server's list:
//
//   equipProfiles: [{ …, kind, place: { lat, lng, address }, shared: { id, role, rev, visibility, code } }]
//
//   - role 'owner': this profile is the gym. Saving it sends it again (gymPayload), the server
//     counts the revision up, the members' apps fetch it.
//   - role 'member': this profile was made from somebody's gym (profileFromGym). Its name, place
//     and gear follow the owner's (refreshShared); its plates, dumbbells and bars were copied once
//     and are the member's own from there, like any profile's: a member may know a machine's
//     stack the owner never typed in.
//
// The link rides in the profile, so it syncs with it: join on the phone and the laptop has the
// gym too. The server's list is what says who is in a gym, so refreshShared makes the profiles
// agree with it: a gym that is gone unlinks its profile (which stays, as a plain one), a gym this
// account is in without a profile gets one.
//
// Everything here is pure; lib/gyms-api.js talks to the server and the store.
import { ACC_V, profileEquipment } from './equipment.js'
import { GEAR_V } from './gear.js'
import { cleanBands } from './bands.js'
import { cleanAnkle } from './ankle-weights.js'

export const GYM_KINDS = ['club', 'site', 'home', 'other']
export const kindOf = p => (GYM_KINDS.includes(p?.kind) ? p.kind : 'other')

const isMap = v => !!v && typeof v === 'object' && !Array.isArray(v)
const UNITS = ['kg', 'lb']
const num = v => (typeof v === 'number' && Number.isFinite(v) ? v : NaN)
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b)

/** The place of a profile, or null: { lat, lng, address }. */
export function placeOf(p) {
  const lat = num(p?.place?.lat), lng = num(p?.place?.lng)
  if (Number.isNaN(lat) || Number.isNaN(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) return null
  return { lat, lng, address: typeof p.place.address === 'string' ? p.place.address : '' }
}

/** The link of a profile to a gym on the server, or null. */
export const sharedOf = p => (isMap(p?.shared) && typeof p.shared.id === 'string' && p.shared.id ? p.shared : null)
export const isOwner = p => sharedOf(p)?.role === 'owner'
export const isMember = p => sharedOf(p)?.role === 'member'

/**
 * What a profile has to load, in the shape the server keeps (plain numbers per unit, no stamps).
 * `S` gives the lists of a profile that has none of its own yet (one from before each gym kept
 * its inventory, lib/gym-inventory.js).
 */
export function inventoryOf(p, S = null) {
  const field = k => (isMap(p?.[k]) ? p[k] : isMap(S?.[k]) ? S[k] : {})
  const out = {}
  const plates = {}, dumbbells = {}, bars = {}
  const P = field('plates'), D = field('dumbbells'), B = field('barDefaults')
  for (const u of UNITS) {
    const sizes = Object.entries(isMap(P[u]) ? P[u] : {}).filter(([k, n]) => Number(k) > 0 && num(n) >= 0)
    if (sizes.length) plates[u] = Object.fromEntries(sizes.map(([k, n]) => [k, Math.floor(n)]))
    const w = (Array.isArray(D[u]?.weights) ? D[u].weights : []).filter(x => num(x) > 0)
    if (w.length) dumbbells[u] = w
    const b = Object.entries(isMap(B[u]) ? B[u] : {}).filter(([, n]) => num(n) > 0)
    if (b.length) bars[u] = Object.fromEntries(b)
  }
  const stacks = {}
  for (const [id, s] of Object.entries(field('stackWeights'))) {
    // The catalogue's exercises only: an id of the owner's own exercise means nothing to anyone else.
    if (!/^\d{4,5}$/.test(id) || !isMap(s) || !Array.isArray(s.weights) || !s.weights.length) continue
    stacks[id] = { unit: s.unit === 'lb' ? 'lb' : 'kg', weights: s.weights.filter(x => num(x) > 0) }
  }
  if (Object.keys(plates).length) out.plates = plates
  if (Object.keys(dumbbells).length) out.dumbbells = dumbbells
  if (Object.keys(bars).length) out.bars = bars
  if (Object.keys(stacks).length) out.stacks = stacks
  // How many of a piece there is more than one of (lib/gym-design.js gearQty).
  const counts = countsOf(p?.gearQty)
  if (counts) out.counts = counts
  // Which strengths its bands come in (lib/bands.js).
  const bands = cleanBands(p?.bands)
  if (bands) out.bands = bands
  // Which ankle weights it has (lib/ankle-weights.js).
  const ankle = cleanAnkle(p?.ankleWeights)
  if (ankle) out.ankle = ankle
  return out
}

/** A gear count map as it is kept and sent: { id: 2…99 }, or null when it says nothing. */
export function countsOf(v) {
  const out = {}
  for (const [k, n] of Object.entries(isMap(v) ? v : {})) {
    const c = Math.round(num(n))
    if (typeof k === 'string' && k && c > 1 && c <= 99) out[k] = c
  }
  return Object.keys(out).length ? out : null
}
const qtyFrom = gym => { const c = countsOf(gym?.inventory?.counts); return c ? { gearQty: c } : {} }
// The strengths of a gym's bands follow its owner's list like the gear and the counts do.
const bandsFrom = gym => { const b = cleanBands(gym?.inventory?.bands); return b ? { bands: b } : {} }
const ankleFrom = gym => { const a = cleanAnkle(gym?.inventory?.ankle); return a ? { ankleWeights: a } : {} }

/**
 * The other way round: a gym's inventory as the fields a profile keeps, stamped `now` so they win
 * over nothing and lose to the first edit. Only what the gym has is set; a part it does not say
 * (no plate list) leaves the profile to the standard set.
 */
export function inventoryFields(inv, now = Date.now()) {
  const out = { plates: {}, dumbbells: {}, barDefaults: {}, stackWeights: {} }
  if (!isMap(inv)) return out
  for (const u of UNITS) {
    const p = Object.entries(isMap(inv.plates?.[u]) ? inv.plates[u] : {}).filter(([k, n]) => Number(k) > 0 && num(n) >= 0)
    if (p.length) out.plates[u] = { ...Object.fromEntries(p.map(([k, n]) => [k, Math.floor(n)])), _ts: now }
    const d = (Array.isArray(inv.dumbbells?.[u]) ? inv.dumbbells[u] : []).filter(x => num(x) > 0)
    if (d.length) out.dumbbells[u] = { weights: d, _ts: now }
    const b = Object.entries(isMap(inv.bars?.[u]) ? inv.bars[u] : {}).filter(([, n]) => num(n) > 0)
    if (b.length) out.barDefaults[u] = Object.fromEntries(b)
  }
  for (const [id, s] of Object.entries(isMap(inv.stacks) ? inv.stacks : {})) {
    if (!/^\d{4,5}$/.test(id) || !isMap(s) || !Array.isArray(s.weights)) continue
    const w = s.weights.filter(x => num(x) > 0)
    if (w.length) out.stackWeights[id] = { unit: s.unit === 'lb' ? 'lb' : 'kg', weights: w, _ts: now }
  }
  return out
}

/** What POST /api/gyms/save takes for profile `p`, shared as `visibility` ('code' | 'public'). */
export function gymPayload(p, S, visibility) {
  const place = placeOf(p), link = sharedOf(p)
  return {
    ...(link && link.role === 'owner' ? { id: link.id } : {}),
    name: String(p?.name || '').trim(),
    kind: kindOf(p),
    address: place?.address || '',
    lat: place ? place.lat : null, lng: place ? place.lng : null,
    equipment: profileEquipment(p),
    inventory: inventoryOf(p, S),
    visibility: visibility === 'public' ? 'public' : 'code',
    ...(p && Object.hasOwn(p, 'cover') ? { cover: p.cover || null } : {}),
  }
}

// The id of the profile a joined gym gets. Derived from the gym's, so two devices that join the
// same gym before they sync make the same profile, not two.
export const profileIdFor = gymId => 'eqg' + String(gymId).replace(/[^a-zA-Z0-9]/g, '').slice(-16)

const linkOf = (gym, role) => ({
  id: gym.id, role, rev: Number(gym.rev) || 1,
  ...(role === 'owner' ? { visibility: gym.visibility === 'public' ? 'public' : 'code', code: typeof gym.code === 'string' ? gym.code : '' } : {}),
})
const placeFrom = gym => (num(gym?.lat) === gym?.lat && num(gym?.lng) === gym?.lng ? { lat: gym.lat, lng: gym.lng, address: String(gym.address || '') } : null)
const gearOf = gym => (Array.isArray(gym?.equipment) ? gym.equipment.filter(e => typeof e === 'string') : [])

/** A profile of this account's own for gym `gym` (a row of the server's list, with its inventory). */
export function profileFromGym(gym, now = Date.now()) {
  const role = gym.mine ? 'owner' : 'member'
  const place = placeFrom(gym)
  return {
    id: profileIdFor(gym.id), name: String(gym.name || '').slice(0, 60), equipment: gearOf(gym), accV: ACC_V, gearV: GEAR_V,
    kind: kindOf(gym), ...(place ? { place } : {}), ...(gym.cover ? { cover: gym.cover } : {}),
    ...inventoryFields(gym.inventory, now), ...qtyFrom(gym), ...bandsFrom(gym), ...ankleFrom(gym),
    shared: linkOf(gym, role),
  }
}

/**
 * The profile `p` after its owner shared or saved it: linked to the row the server answered with.
 * A new object; the profile's own fields stay as they are.
 */
export const linkOwner = (p, gym) => ({ ...p, shared: linkOf(gym, 'owner') })

/** The profile without its link: a plain equipment profile again, everything else kept. */
export function unlink(p) {
  const { shared: _gone, ...rest } = p
  return rest
}

/**
 * Makes the equipment profiles agree with the gyms this account is in (`gyms`: GET /api/gyms).
 * Mutates `S` (inside an update), replacing the list only when something changed:
 *   - a linked profile whose gym is gone, or that this account is no longer in, is unlinked;
 *   - of two profiles linked to one gym, one keeps the link;
 *   - a member's profile takes the owner's name, kind, place, gear and its counts when the revision moved;
 *   - an owner's profile takes the code and visibility as the server has them (shared or changed
 *     on another device);
 *   - a gym without a profile gets one, and becomes the active gym when there was none.
 * → { added, updated, unlinked }
 */
export function refreshShared(S, gyms, now = Date.now()) {
  const rows = new Map((Array.isArray(gyms) ? gyms : []).filter(g => isMap(g) && typeof g.id === 'string').map(g => [g.id, g]))
  const before = Array.isArray(S.equipProfiles) ? S.equipProfiles : []
  const report = { added: 0, updated: 0, unlinked: 0 }
  const seen = new Set()
  // Two profiles linked to one gym (two devices merged): the link stays with one. Of an owner's
  // two, the one this function made on a device that had not read the profile yet (its id is the
  // one a gym gets, profileIdFor) goes altogether: the owner's own profile is the gym.
  const keeper = new Map()
  for (const p of before) {
    const link = sharedOf(p)
    if (!link) continue
    const made = p.id === profileIdFor(link.id)
    if (!keeper.has(link.id) || (!made && keeper.get(link.id).made)) keeper.set(link.id, { id: p.id, made })
  }
  const dropped = new Map()
  const next = before.map(p => {
    const link = sharedOf(p)
    if (!link) return p
    const gym = rows.get(link.id)
    // Not in it any more: a plain profile.
    if (!gym || !(gym.mine || gym.joined)) { report.unlinked++; return unlink(p) }
    if (keeper.get(link.id).id !== p.id || seen.has(link.id)) {
      report.unlinked++
      if (gym.mine && p.id === profileIdFor(link.id)) { dropped.set(p.id, keeper.get(link.id).id); return null }
      return unlink(p)
    }
    seen.add(link.id)
    if (gym.mine) {
      const fresh = linkOf(gym, 'owner')
      if (same(fresh, link)) return p
      report.updated++
      return { ...p, shared: fresh }
    }
    if (link.role === 'member' && link.rev === (Number(gym.rev) || 1)) return p
    report.updated++
    const place = placeFrom(gym)
    const { place: _old, cover: _cover, gearQty: _qty, bands: _bands, ankleWeights: _ankle, ...rest } = p
    return { ...rest, ...(gym.cover ? { cover: gym.cover } : {}), ...qtyFrom(gym), ...bandsFrom(gym), ...ankleFrom(gym), name: String(gym.name || p.name || '').slice(0, 60), kind: kindOf(gym), ...(place ? { place } : {}), equipment: gearOf(gym), accV: ACC_V, gearV: GEAR_V, shared: linkOf(gym, 'member') }
  }).filter(Boolean)
  for (const gym of rows.values()) {
    if (seen.has(gym.id) || !(gym.mine || gym.joined)) continue
    // A profile with the id this gym would get, unlinked meanwhile (left on another device, then
    // joined again): linked again rather than doubled.
    const id = profileIdFor(gym.id)
    const at = next.findIndex(p => p && p.id === id)
    if (at >= 0) next[at] = { ...next[at], shared: linkOf(gym, gym.mine ? 'owner' : 'member') }
    else next.push(profileFromGym(gym, now))
    report.added++
  }
  if (report.added || report.updated || report.unlinked) {
    S.equipProfiles = next
    if (dropped.has(S.activeEquipId)) S.activeEquipId = dropped.get(S.activeEquipId)
    if (!S.activeEquipId && next[0]) S.activeEquipId = next[0].id
  }
  return report
}

/** Kilometres between two places. */
export function kmBetween(a, b) {
  const rad = x => x * Math.PI / 180
  const h = Math.sin(rad(b.lat - a.lat) / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(rad(b.lng - a.lng) / 2) ** 2
  return 12742 * Math.asin(Math.min(1, Math.sqrt(h)))
}

/**
 * Your own gyms as the "Choose your gym" page lists them: the pinned ones nearest first from
 * `near` ({ lat, lng }), each with its distance in `km`, then the ones without a pin in the order
 * they were made. Without `near` the order stays as it is and no row has a distance.
 * → [{ profile, km }]
 */
export function gymsByDistance(profiles, near) {
  const rows = (Array.isArray(profiles) ? profiles : []).filter(isMap).map((profile, i) => {
    const place = near ? placeOf(profile) : null
    return { profile, km: place ? kmBetween(near, place) : null, i }
  })
  rows.sort((a, b) => (a.km == null) - (b.km == null) || (a.km ?? 0) - (b.km ?? 0) || a.i - b.i)
  return rows.map(({ profile, km }) => ({ profile, km }))
}

/** A code as people read it out: "K7MR-2PXD". */
export const fmtCode = c => { const s = String(c || '').toUpperCase().replace(/[^A-Z0-9]/g, ''); return s.length > 4 ? s.slice(0, 4) + '-' + s.slice(4) : s }

/** The link that opens a gym by its code, for sending to someone. `base` is where the app is served. */
export const gymLink = (base, code) => String(base || '').replace(/\/+$/, '') + '/#/settings/gym-view?code=' + encodeURIComponent(String(code || ''))
