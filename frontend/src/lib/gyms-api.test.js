import { describe, it, expect, vi, beforeEach } from 'vitest'

const net = vi.hoisted(() => ({ calls: [], answer: () => ({}) }))
vi.mock('./api.js', () => ({
  api: vi.fn(async (path, opts) => {
    const call = { path, method: opts?.method || 'GET', body: opts?.body ? JSON.parse(opts.body) : null }
    net.calls.push(call)
    return net.answer(call)
  }),
}))
vi.mock('../store/useStore.js', () => ({ useStore: { getState: () => ({}) } }))

import { gymsOn, findGyms, getGym, syncSharedGyms, shareGym, pushIfShared, unshareGym, joinGym, leaveGym, rateGym, unrateGym } from './gyms-api.js'
import { profileIdFor } from './shared-gyms.js'

// A store small enough to read: S, and update() the way the real one applies a change.
function fakeStore(S, { user = { id: 'u' }, config = { gyms: true } } = {}) {
  const st = { S, user, config, updates: 0 }
  st.update = fn => { const next = structuredClone(st.S); fn(next); st.S = next; st.updates++ }
  return { getState: () => st }
}
const refused = status => Object.assign(new Error('refused'), { status })
const GYM = { id: 'gym_0123456789abcdef', name: 'Iron Yard', kind: 'club', lat: 41, lng: 29, address: 'Main St', equipment: ['barbell'], visibility: 'public', rev: 1, mine: false, joined: true, inventory: {} }
const OWN = { ...GYM, mine: true, joined: false, code: 'ABCD2345' }
const profile = (over = {}) => ({ id: 'eq1', name: 'Garage', equipment: ['dumbbell'], accV: 2, gearV: 1, ...over })

beforeEach(() => { net.calls = []; net.answer = () => ({}) })

describe('gymsOn', () => {
  it('needs a session on a server that keeps the list', () => {
    expect(gymsOn({ user: { id: 'u' }, config: { gyms: true } })).toBe(true)
    expect(gymsOn({ user: null, config: { gyms: true } })).toBe(false)
    expect(gymsOn({ user: { id: 'u' }, config: {} })).toBe(false)
    expect(gymsOn({ user: { id: 'u' }, config: null })).toBe(false)
  })
})

describe('asking the server', () => {
  it('finds by name and place', async () => {
    net.answer = () => ({ gyms: [GYM], blocked: 2 })
    const found = await findGyms({ q: 'iron yard', near: { lat: 41.5, lng: 29 } })
    expect([...found]).toEqual([GYM])
    expect(found.blocked).toBe(2)
    expect(net.calls[0].path).toBe('/api/gyms/find?q=iron%20yard&lat=41.5&lng=29')
    await findGyms()
    expect(net.calls[1].path).toBe('/api/gyms/find?')
  })
  it('opens a gym by its code or by its id', async () => {
    net.answer = () => ({ gym: GYM })
    await getGym({ code: 'ABCD2345' }); await getGym({ id: GYM.id })
    expect(net.calls.map(c => c.path)).toEqual(['/api/gyms/gym?code=ABCD2345', '/api/gyms/gym?id=' + GYM.id])
  })
})

describe('syncSharedGyms', () => {
  it('asks nothing without a gym list', async () => {
    expect(await syncSharedGyms({ store: fakeStore({ equipProfiles: [] }, { config: {} }) })).toBe(null)
    expect(net.calls).toEqual([])
  })
  it('writes nothing when the profiles agree already', async () => {
    const store = fakeStore({ equipProfiles: [profile()], activeEquipId: 'eq1' })
    const r = await syncSharedGyms({ store, list: async () => [] })
    expect(r).toEqual({ added: 0, updated: 0, unlinked: 0 })
    expect(store.getState().updates).toBe(0)
  })
  it('makes a profile for a gym joined elsewhere', async () => {
    const store = fakeStore({ equipProfiles: [], activeEquipId: null })
    const r = await syncSharedGyms({ store, list: async () => [GYM] })
    expect(r.added).toBe(1)
    expect(store.getState().S.equipProfiles[0].shared).toEqual({ id: GYM.id, role: 'member', rev: 1 })
    expect(store.getState().S.activeEquipId).toBe(profileIdFor(GYM.id))
  })
  it('changes nothing when the server cannot be reached', async () => {
    const store = fakeStore({ equipProfiles: [profile({ shared: { id: GYM.id, role: 'member', rev: 1 } })] })
    expect(await syncSharedGyms({ store, list: async () => { throw new Error('offline') } })).toBe(null)
    expect(store.getState().S.equipProfiles[0].shared.id).toBe(GYM.id)
  })
})

describe('sharing your own', () => {
  it('sends the profile and links it to the answer', async () => {
    net.answer = () => ({ gym: OWN })
    const store = fakeStore({ unit: 'kg', equipProfiles: [profile({ kind: 'home', place: { lat: 41, lng: 29, address: 'Home St' } })] })
    await shareGym('eq1', 'code', { store })
    expect(net.calls[0]).toMatchObject({ path: '/api/gyms/save', method: 'POST', body: { name: 'Garage', kind: 'home', lat: 41, lng: 29, address: 'Home St', equipment: ['dumbbell'], visibility: 'code' } })
    expect('id' in net.calls[0].body).toBe(false)
    expect(store.getState().S.equipProfiles[0].shared).toEqual({ id: OWN.id, role: 'owner', rev: 1, visibility: 'public', code: 'ABCD2345' })
  })
  it('names the gym on the next save, and asks for a new code when told', async () => {
    net.answer = () => ({ gym: { ...OWN, rev: 2 } })
    const store = fakeStore({ equipProfiles: [profile({ shared: { id: OWN.id, role: 'owner', rev: 1, visibility: 'public', code: 'ABCD2345' } })] })
    await shareGym('eq1', 'public', { rotate: true, store })
    expect(net.calls[0].body).toMatchObject({ id: OWN.id, rotate: true, visibility: 'public' })
    expect(store.getState().S.equipProfiles[0].shared.rev).toBe(2)
  })
  it('pushes a saved profile only when it is one you share', async () => {
    net.answer = () => ({ gym: OWN })
    expect(await pushIfShared('eq1', { store: fakeStore({ equipProfiles: [profile()] }) })).toBe(null)
    expect(await pushIfShared('eq1', { store: fakeStore({ equipProfiles: [profile({ shared: { id: GYM.id, role: 'member', rev: 1 } })] }) })).toBe(null)
    expect(net.calls).toEqual([])
    const store = fakeStore({ equipProfiles: [profile({ shared: { id: OWN.id, role: 'owner', rev: 1, visibility: 'code', code: 'ABCD2345' } })] })
    expect((await pushIfShared('eq1', { store })).id).toBe(OWN.id)
    expect(net.calls[0].body.visibility).toBe('code')
  })
  it('keeps quiet when the push fails: the next save sends it again', async () => {
    net.answer = () => { throw refused(500) }
    const store = fakeStore({ equipProfiles: [profile({ shared: { id: OWN.id, role: 'owner', rev: 1, visibility: 'code', code: 'X' } })] })
    expect(await pushIfShared('eq1', { store })).toBe(null)
  })
  it('stops sharing, and takes a gym that is gone already as stopped', async () => {
    const linked = () => fakeStore({ equipProfiles: [profile({ shared: { id: OWN.id, role: 'owner', rev: 1, visibility: 'code', code: 'X' } })] })
    let store = linked()
    await unshareGym('eq1', { store })
    expect(net.calls[0]).toMatchObject({ path: '/api/gyms/delete', body: { id: OWN.id } })
    expect('shared' in store.getState().S.equipProfiles[0]).toBe(false)
    expect(store.getState().S.equipProfiles[0].equipment).toEqual(['dumbbell'])
    net.answer = () => { throw refused(404) }
    store = linked()
    await unshareGym('eq1', { store })
    expect('shared' in store.getState().S.equipProfiles[0]).toBe(false)
    net.answer = () => { throw refused(500) }
    store = linked()
    await expect(unshareGym('eq1', { store })).rejects.toThrow()
    expect(store.getState().S.equipProfiles[0].shared.id).toBe(OWN.id)
  })
})

describe('joining and leaving', () => {
  it('joins by id and gives the gym a profile, active when there was none', async () => {
    net.answer = () => ({ gym: GYM })
    const store = fakeStore({ equipProfiles: [], activeEquipId: null })
    const r = await joinGym({ id: GYM.id }, { store, now: 7 })
    expect(net.calls[0]).toMatchObject({ path: '/api/gyms/join', body: { id: GYM.id } })
    expect(r.profileId).toBe(profileIdFor(GYM.id))
    expect(store.getState().S.equipProfiles[0]).toMatchObject({ name: 'Iron Yard', equipment: ['barbell'], shared: { id: GYM.id, role: 'member', rev: 1 } })
    expect(store.getState().S.activeEquipId).toBe(r.profileId)
  })
  it('joins by code, and does not make a second profile for a gym it has', async () => {
    net.answer = () => ({ gym: GYM })
    const store = fakeStore({ equipProfiles: [profile({ id: 'mine', shared: { id: GYM.id, role: 'member', rev: 1 } })], activeEquipId: 'mine' })
    const r = await joinGym({ code: 'ABCD2345' }, { store })
    expect(net.calls[0].body).toEqual({ code: 'ABCD2345' })
    expect(r.profileId).toBe('mine')
    expect(store.getState().S.equipProfiles.length).toBe(1)
  })
  it('leaves and keeps the profile as a plain one', async () => {
    const store = fakeStore({ equipProfiles: [profile({ shared: { id: GYM.id, role: 'member', rev: 1 } })] })
    await leaveGym('eq1', { store })
    expect(net.calls[0]).toMatchObject({ path: '/api/gyms/leave', body: { id: GYM.id } })
    expect(store.getState().S.equipProfiles).toEqual([profile()])
  })
  it('leaves the profile for the caller to remove when asked', async () => {
    const store = fakeStore({ equipProfiles: [profile({ shared: { id: GYM.id, role: 'member', rev: 1 } })] })
    await leaveGym('eq1', { removeProfile: true, store })
    expect(store.getState().updates).toBe(0)
  })
  it('does not leave locally when the server refuses', async () => {
    net.answer = () => { throw refused(500) }
    const store = fakeStore({ equipProfiles: [profile({ shared: { id: GYM.id, role: 'member', rev: 1 } })] })
    await expect(leaveGym('eq1', { store })).rejects.toThrow()
    expect(store.getState().S.equipProfiles[0].shared.id).toBe(GYM.id)
  })
})

describe('rating a gym', () => {
  it('sends the stars, the comment and the name to show, and answers with the gym', async () => {
    net.answer = () => ({ gym: { ...GYM, rating: { avg: 4, count: 1 } } })
    const g = await rateGym(GYM.id, { stars: 4, text: 'Good racks', name: 'Sam' })
    expect(net.calls[0]).toMatchObject({ path: '/api/gyms/review', method: 'POST', body: { id: GYM.id, stars: 4, text: 'Good racks', name: 'Sam' } })
    expect(g.rating.count).toBe(1)
    await rateGym(GYM.id, { stars: 2 })
    expect(net.calls[1].body).toEqual({ id: GYM.id, stars: 2, text: '', name: '' })
  })
  it('takes your own back, or names the one an admin removes', async () => {
    net.answer = () => ({ gym: GYM })
    await unrateGym(GYM.id)
    await unrateGym(GYM.id, 'rv_1')
    expect(net.calls.map(c => c.body)).toEqual([{ id: GYM.id }, { id: GYM.id, review: 'rv_1' }])
    expect(net.calls[0].path).toBe('/api/gyms/review/delete')
  })
})
