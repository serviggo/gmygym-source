import { describe, it, expect } from 'vitest'
import {
  GYM_KINDS, kindOf, placeOf, sharedOf, isOwner, isMember, inventoryOf, inventoryFields, gymPayload, profileIdFor,
  profileFromGym, linkOwner, unlink, refreshShared, kmBetween, fmtCode, gymLink, gymsByDistance, countsOf
} from './shared-gyms.js'
import { GEAR_V } from './gear.js'
import { inventoryFor } from './plates.js'
import { dumbbellsOf } from './dumbbells.js'
import { ownBarDefault } from './bar.js'
import { exAvailable } from './equipment.js'
import { EXIDX } from './exercises.js'

const NOW = 5000
const row = (over = {}) => ({
  id: 'gym_0123456789abcdef', name: 'Iron Yard', kind: 'club', address: 'Main St 1', lat: 41.01, lng: 28.97,
  equipment: ['barbell', 'flat bench', 'bench'], visibility: 'public', members: 3, mine: false, joined: true, rev: 4,
  inventory: { plates: { kg: { 20: 4, 5: 2 } }, dumbbells: { kg: [5, 10] }, bars: { kg: { 'olympic barbell': 15 } }, stacks: { '0739': { unit: 'kg', weights: [10, 20] } } },
  ...over,
})

describe('a profile’s place, kind and link', () => {
  it('reads a place only when it is one', () => {
    expect(placeOf({ place: { lat: 41, lng: 29, address: 'x' } })).toEqual({ lat: 41, lng: 29, address: 'x' })
    expect(placeOf({ place: { lat: 41 } })).toBe(null)
    expect(placeOf({ place: { lat: 91, lng: 0 } })).toBe(null)
    expect(placeOf({})).toBe(null)
  })
  it('falls back on "other" for a kind it does not know', () => {
    expect(GYM_KINDS).toContain('home')
    expect(kindOf({ kind: 'home' })).toBe('home')
    expect(kindOf({ kind: 'moon base' })).toBe('other')
  })
  it('tells an owner from a member from neither', () => {
    expect(sharedOf({ shared: { id: '' } })).toBe(null)
    expect(isOwner({ shared: { id: 'g', role: 'owner' } })).toBe(true)
    expect(isMember({ shared: { id: 'g', role: 'member' } })).toBe(true)
    expect(isOwner({})).toBe(false)
  })
})

describe('the inventory, there and back', () => {
  const p = {
    plates: { kg: { 20: 4, 5: 2, _ts: 9 } }, dumbbells: { kg: { weights: [5, 10], _ts: 9 }, none: { on: false, _ts: 1 } },
    barDefaults: { kg: { 'olympic barbell': 15 } },
    stackWeights: { '0739': { unit: 'kg', weights: [10, 20], _ts: 9 }, cx_mine: { unit: 'kg', weights: [1], _ts: 9 }, '0025': { _ts: 3 } },
  }
  it('sends plain numbers, without stamps and without the owner’s own exercises', () => {
    expect(inventoryOf(p)).toEqual(row().inventory)
  })
  it('uses the profile’s own lists, the top-level ones only for a profile that has none', () => {
    expect(inventoryOf({}, { dumbbells: { kg: { weights: [8], _ts: 1 } } })).toEqual({ dumbbells: { kg: [8] } })
    expect(inventoryOf({ dumbbells: {} }, { dumbbells: { kg: { weights: [8], _ts: 1 } } })).toEqual({})
  })
  it('comes back as the fields the app reads', () => {
    const f = inventoryFields(row().inventory, NOW)
    const S = { unit: 'kg', ...f }
    expect(inventoryFor(S)).toEqual([{ w: 20, n: 4 }, { w: 5, n: 2 }])
    expect(dumbbellsOf(S)).toEqual([5, 10])
    expect(ownBarDefault(S, 'olympic barbell')).toBe(15)
    expect(f.stackWeights['0739']).toEqual({ unit: 'kg', weights: [10, 20], _ts: NOW })
    expect(f.plates.kg._ts).toBe(NOW)
  })
  it('makes nothing of a gym that says nothing, or says junk', () => {
    expect(inventoryFields(undefined)).toEqual({ plates: {}, dumbbells: {}, barDefaults: {}, stackWeights: {} })
    expect(inventoryFields({ plates: { kg: { nope: 1, 20: 'x' } }, dumbbells: { kg: 'many' }, stacks: { evil: { weights: [1] } } }, NOW))
      .toEqual({ plates: {}, dumbbells: {}, barDefaults: {}, stackWeights: {} })
  })
})

describe('gymPayload', () => {
  const p = { id: 'eq1', name: ' Garage ', kind: 'home', equipment: ['dumbbell'], accV: 2, gearV: GEAR_V, place: { lat: 41, lng: 29, address: 'Home St' } }
  it('is a new gym for a profile that is not shared', () => {
    const b = gymPayload(p, {}, 'code')
    expect(b).toEqual({ name: 'Garage', kind: 'home', address: 'Home St', lat: 41, lng: 29, equipment: ['dumbbell'], inventory: {}, visibility: 'code' })
    expect('id' in b).toBe(false)
  })
  it('names the gym it changes for its owner, never for a member', () => {
    expect(gymPayload({ ...p, shared: { id: 'gym_x', role: 'owner' } }, {}, 'public').id).toBe('gym_x')
    expect('id' in gymPayload({ ...p, shared: { id: 'gym_x', role: 'member' } }, {}, 'public')).toBe(false)
  })
  it('sends no place for a gym that is not on the map', () => {
    const b = gymPayload({ ...p, place: undefined }, {}, 'nonsense')
    expect([b.lat, b.lng, b.address, b.visibility]).toEqual([null, null, '', 'code'])
  })
})

describe('a profile from a gym', () => {
  it('has the gym’s gear and inventory, and reads its exercises by their needs', () => {
    const p = profileFromGym(row(), NOW)
    expect(p.id).toBe(profileIdFor(row().id))
    expect(p).toMatchObject({ name: 'Iron Yard', kind: 'club', equipment: ['barbell', 'flat bench', 'bench'], gearV: GEAR_V, place: { lat: 41.01, lng: 28.97, address: 'Main St 1' } })
    expect(p.shared).toEqual({ id: row().id, role: 'member', rev: 4 })
    const S = { unit: 'kg', equipFilterOn: true, equipProfiles: [p], activeEquipId: p.id }
    expect(exAvailable(S, EXIDX['0025'])).toBe(true)     // barbell bench press
    expect(exAvailable(S, EXIDX['0043'])).toBe(false)    // barbell squat: no rack here
  })
  it('is the same profile on two devices', () => {
    expect(profileFromGym(row(), 1).id).toBe(profileFromGym(row(), 2).id)
    expect(profileIdFor('gym_aaaa')).not.toBe(profileIdFor('gym_bbbb'))
  })
  it('keeps the code only with the owner', () => {
    expect(profileFromGym(row({ mine: true, joined: false, code: 'ABCD2345' })).shared).toEqual({ id: row().id, role: 'owner', rev: 4, visibility: 'public', code: 'ABCD2345' })
  })
})

describe('refreshShared', () => {
  const member = () => profileFromGym(row(), NOW)
  it('changes nothing when everything agrees', () => {
    const list = [member(), { id: 'eq1', name: 'Home', equipment: [] }]
    const S = { equipProfiles: list, activeEquipId: 'eq1' }
    expect(refreshShared(S, [row()])).toEqual({ added: 0, updated: 0, unlinked: 0 })
    expect(S.equipProfiles).toBe(list)
  })
  it('gives a member the owner’s changes and leaves their own plates alone', () => {
    const mine = { ...member(), dumbbells: { kg: { weights: [99], _ts: 1 } } }
    const S = { equipProfiles: [mine], activeEquipId: mine.id }
    const r = refreshShared(S, [row({ rev: 5, name: 'Iron Yard 2', equipment: ['barbell', 'squat rack'], lat: null, lng: null, inventory: { dumbbells: { kg: [1, 2] } } })])
    expect(r).toEqual({ added: 0, updated: 1, unlinked: 0 })
    const p = S.equipProfiles[0]
    expect(p.name).toBe('Iron Yard 2')
    expect(p.equipment).toEqual(['barbell', 'squat rack'])
    expect('place' in p).toBe(false)
    expect(p.shared.rev).toBe(5)
    expect(p.dumbbells).toEqual({ kg: { weights: [99], _ts: 1 } })
  })
  it('unlinks a profile whose gym is gone, and keeps the profile', () => {
    const S = { equipProfiles: [member()], activeEquipId: member().id }
    expect(refreshShared(S, [])).toEqual({ added: 0, updated: 0, unlinked: 1 })
    expect(S.equipProfiles.length).toBe(1)
    expect('shared' in S.equipProfiles[0]).toBe(false)
    expect(S.equipProfiles[0].equipment).toEqual(['barbell', 'flat bench', 'bench'])
  })
  it('unlinks a gym this account was taken out of', () => {
    const S = { equipProfiles: [member()] }
    expect(refreshShared(S, [row({ joined: false })]).unlinked).toBe(1)
  })
  it('makes a profile for a gym joined on another device, active when there was none', () => {
    const S = { equipProfiles: [], activeEquipId: null }
    expect(refreshShared(S, [row()], NOW)).toEqual({ added: 1, updated: 0, unlinked: 0 })
    expect(S.equipProfiles[0].shared.role).toBe('member')
    expect(S.activeEquipId).toBe(S.equipProfiles[0].id)
  })
  it('links again the profile of a gym that was left and joined again, instead of a second one', () => {
    const S = { equipProfiles: [unlink(member())], activeEquipId: 'x' }
    expect(refreshShared(S, [row()]).added).toBe(1)
    expect(S.equipProfiles.length).toBe(1)
    expect(S.equipProfiles[0].shared.id).toBe(row().id)
  })
  it('keeps one link when two profiles point at the same gym', () => {
    const S = { equipProfiles: [member(), { ...member(), id: 'dup' }] }
    expect(refreshShared(S, [row()])).toEqual({ added: 0, updated: 0, unlinked: 1 })
    expect(S.equipProfiles.filter(p => p.shared).length).toBe(1)
  })
  it('drops the stand-in it made for an owner once the owner’s own profile arrives', () => {
    const mine = row({ mine: true, joined: false, code: 'ABCD2345' })
    const own = linkOwner({ id: 'eq1', name: 'Garage', equipment: ['dumbbell'] }, mine)
    const standIn = profileFromGym(mine, NOW)                // made on a device that had not read the profile yet
    const S = { equipProfiles: [standIn, own], activeEquipId: standIn.id }
    expect(refreshShared(S, [mine])).toEqual({ added: 0, updated: 0, unlinked: 1 })
    expect(S.equipProfiles.map(p => p.id)).toEqual(['eq1'])
    expect(S.equipProfiles[0].shared.role).toBe('owner')
    expect(S.activeEquipId).toBe('eq1')
  })
  it('gives an owner’s profile the code the server has now', () => {
    const own = linkOwner({ id: 'eq1', name: 'Garage', equipment: ['dumbbell'] }, row({ mine: true, joined: false, code: 'OLDC2345' }))
    const S = { equipProfiles: [own] }
    expect(refreshShared(S, [row({ mine: true, joined: false, code: 'NEWC2345', rev: 9, name: 'Renamed elsewhere' })]).updated).toBe(1)
    expect(S.equipProfiles[0].shared).toEqual({ id: row().id, role: 'owner', rev: 9, visibility: 'public', code: 'NEWC2345' })
    expect(S.equipProfiles[0].name).toBe('Garage')       // the owner's profile is the source, not the copy
  })
  it('takes a list that is not one as no gyms', () => {
    const S = { equipProfiles: [member()] }
    expect(refreshShared(S, null).unlinked).toBe(1)
  })
})

describe('small things', () => {
  it('measures a distance', () => {
    const km = kmBetween({ lat: 41.0082, lng: 28.9784 }, { lat: 39.9334, lng: 32.8597 })
    expect(km).toBeGreaterThan(340); expect(km).toBeLessThan(360)
  })
  it('writes a code the way it is read out', () => {
    expect(fmtCode('k7mr2pxd')).toBe('K7MR-2PXD')
    expect(fmtCode('')).toBe('')
  })
  it('makes a link that opens the gym', () => {
    expect(gymLink('https://afitapp.online/', 'K7MR2PXD')).toBe('https://afitapp.online/#/settings/gym-view?code=K7MR2PXD')
  })
})

describe('your gyms by distance', () => {
  const at = (id, lat, lng) => ({ id, name: id, equipment: [], ...(lat == null ? {} : { place: { lat, lng, address: '' } }) })
  const list = [at('home'), at('far', 41.2, 29), at('garage'), at('near', 41.011, 28.98)]
  it('puts the pinned ones nearest first and the rest after, in their own order', () => {
    const rows = gymsByDistance(list, { lat: 41.01, lng: 28.98 })
    expect(rows.map(r => r.profile.id)).toEqual(['near', 'far', 'home', 'garage'])
    expect(rows[0].km).toBeLessThan(0.2)
    expect(rows[1].km).toBeGreaterThan(20)
    expect(rows[2].km).toBeNull()
  })
  it('keeps the order and names no distance when it is not known where you are', () => {
    const rows = gymsByDistance(list, null)
    expect(rows.map(r => r.profile.id)).toEqual(['home', 'far', 'garage', 'near'])
    expect(rows.every(r => r.km === null)).toBe(true)
  })
  it('takes a missing list as none', () => {
    expect(gymsByDistance(undefined, { lat: 0, lng: 0 })).toEqual([])
  })
})

describe('how many of a piece, shared', () => {
  it('sends the counts above one and nothing else', () => {
    expect(countsOf({ treadmill: 6, band: 1, tire: 500, bike: 'x', 'flat bench': 2.4 })).toEqual({ treadmill: 6, 'flat bench': 2 })
    expect(countsOf({ band: 1 })).toBeNull()
    expect(inventoryOf({ gearQty: { treadmill: 6 } }).counts).toEqual({ treadmill: 6 })
    expect('counts' in inventoryOf({ equipment: ['treadmill'] })).toBe(false)
  })
  it('gives a member the owner’s counts, and follows them when they change', () => {
    const gym = { id: 'gym_9', name: 'Club', kind: 'club', equipment: ['treadmill'], rev: 1, joined: true, inventory: { counts: { treadmill: 6 } } }
    const S = { equipProfiles: [profileFromGym(gym, 5)], activeEquipId: null }
    expect(S.equipProfiles[0].gearQty).toEqual({ treadmill: 6 })
    refreshShared(S, [{ ...gym, rev: 2, inventory: {} }], 6)
    expect('gearQty' in S.equipProfiles[0]).toBe(false)
    refreshShared(S, [{ ...gym, rev: 3, inventory: { counts: { treadmill: 8 } } }], 7)
    expect(S.equipProfiles[0].gearQty).toEqual({ treadmill: 8 })
  })
})

describe('the strengths of its bands, shared', () => {
  it('sends the strengths a gym lists, clean, and nothing for a gym that lists none', () => {
    expect(inventoryOf({ bands: { band: { heavy: 'purple', light: 'red', ultra: 'blue' }, dumbbell: { light: 'red' } } }).bands).toEqual({ band: { light: 'red', heavy: 'purple' } })
    expect('bands' in inventoryOf({ equipment: ['band'] })).toBe(false)
    expect('bands' in inventoryOf({ bands: { band: [] } })).toBe(false)
  })
  it('gives a member the owner’s strengths, and follows them when they change', () => {
    const gym = { id: 'gym_9', name: 'Club', kind: 'club', equipment: ['band'], rev: 1, joined: true, inventory: { bands: { band: { light: 'red', heavy: 'purple' } } } }
    const S = { equipProfiles: [profileFromGym(gym, 5)], activeEquipId: null }
    expect(S.equipProfiles[0].bands).toEqual({ band: { light: 'red', heavy: 'purple' } })
    refreshShared(S, [{ ...gym, rev: 2, inventory: {} }], 6)
    expect('bands' in S.equipProfiles[0]).toBe(false)
    refreshShared(S, [{ ...gym, rev: 3, inventory: { bands: { band: ['xheavy'], 'resistance band': { medium: 'blue' } } } }], 7)
    // An owner on the first version sends a plain list: those strengths in their usual colours.
    expect(S.equipProfiles[0].bands).toEqual({ band: { xheavy: 'black' }, 'resistance band': { medium: 'blue' } })
  })
})

describe('its ankle weights, shared', () => {
  it('sends the weights a gym lists, and nothing for one that lists none', () => {
    expect(inventoryOf({ ankleWeights: { kg: [2, 1, 0], lb: [] } }).ankle).toEqual({ kg: [1, 2] })
    expect('ankle' in inventoryOf({ equipment: ['ankle weight'] })).toBe(false)
  })
  it('gives a member the owner\u2019s weights, and follows them when they change', () => {
    const gym = { id: 'gym_9', name: 'Club', kind: 'club', equipment: ['ankle weight'], rev: 1, joined: true, inventory: { ankle: { lb: [5, 2] } } }
    const S = { equipProfiles: [profileFromGym(gym, 5)], activeEquipId: null }
    expect(S.equipProfiles[0].ankleWeights).toEqual({ lb: [2, 5] })
    refreshShared(S, [{ ...gym, rev: 2, inventory: {} }], 6)
    expect('ankleWeights' in S.equipProfiles[0]).toBe(false)
  })
})
