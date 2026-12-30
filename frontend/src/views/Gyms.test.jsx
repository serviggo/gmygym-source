// @vitest-environment happy-dom
import React, { act } from 'react'
import { createRoot } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

globalThis.IS_REACT_ACT_ENVIRONMENT = true

// Shared gyms, the pages (views/Gyms.jsx). The server and the store's side are mocked
// (lib/gyms-api.js and lib/shared-gyms.js have their own tests); this checks what the pages show
// and ask for: the list and the code field, one gym with Join / Train here / Leave, and the place
// and sharing of a gym of your own.
const mocks = vi.hoisted(() => ({
  S: null, user: { id: 'u' }, config: { gyms: true }, nav: vi.fn(), toast: vi.fn(),
  location: { state: null }, params: new URLSearchParams(), confirm: true, confirms: [], menus: [],
  api: { synced: 0, joined: [], left: [], shared: [], unshared: [], gym: null, shareError: null, rated: [], unrated: [], rateError: null },
  auto: [], autoOk: true, pins: null, addr: '', picked: [], edited: [],
}))
vi.mock('../lib/gyms-api.js', () => ({
  gymsOn: st => !!st?.user && !!st?.config?.gyms,
  findGyms: vi.fn(async () => []),
  getGym: vi.fn(async () => mocks.api.gym),
  syncSharedGyms: async () => { mocks.api.synced++ },
  joinGym: async how => { mocks.api.joined.push(how); return { gym: { ...mocks.api.gym, joined: true, members: mocks.api.gym.members + 1 }, profileId: 'eqg1' } },
  reportGym: async w => { mocks.api.reported.push(w) }, blockGymPerson: async w => { mocks.api.blocked.push(w) }, unblockGymPeople: async () => { mocks.api.unblocked++ },
  leaveGym: async id => { mocks.api.left.push(id) },
  shareGym: async (id, vis, o) => {
    mocks.api.shared.push([id, vis, o || null])
    if (mocks.api.shareError) throw mocks.api.shareError
    mocks.S = { ...mocks.S, equipProfiles: mocks.S.equipProfiles.map(p => (p.id === id ? { ...p, shared: { id: 'gym_1', role: 'owner', rev: 1, visibility: vis, code: 'ABCD2345' } } : p)) }
  },
  unshareGym: async id => { mocks.api.unshared.push(id) },
  rateGym: async (id, r) => {
    mocks.api.rated.push([id, r])
    if (mocks.api.rateError) throw mocks.api.rateError
    const mine = { id: 'rv_me', stars: r.stars, text: r.text, name: r.name, at: Date.now(), mine: true }
    const reviews = [mine, ...(mocks.api.gym.reviews || []).filter(x => !x.mine)]
    return { ...mocks.api.gym, reviews, rating: { avg: Math.round(reviews.reduce((n, x) => n + x.stars, 0) / reviews.length * 10) / 10, count: reviews.length } }
  },
  unrateGym: async (id, rid) => {
    mocks.api.unrated.push([id, rid ?? null])
    const reviews = (mocks.api.gym.reviews || []).filter(x => (rid ? x.id !== rid : !x.mine))
    return { ...mocks.api.gym, reviews, rating: { avg: reviews.length ? reviews[0].stars : null, count: reviews.length } }
  },
}))
vi.mock('../lib/gym-auto.js', () => ({ applyAutoGym: id => { mocks.auto.push(id); if (mocks.autoOk) mocks.S = { ...mocks.S, activeEquipId: id }; return mocks.autoOk } }))
vi.mock('../lib/gym-places.js', async () => {
  const real = await vi.importActual('../lib/gym-places.js')
  return { ...real, placeOfPick: async h => { mocks.picked.push(h); return h }, addressAt: async () => mocks.addr }
})
vi.mock('../lib/platform-now.js', () => ({ platformNow: () => 'android' }))
vi.mock('../lib/mobile.js', () => ({ MOBILE: false }))
vi.mock('../lib/api.js', () => ({ remoteAuth: () => null }))
vi.mock('../lib/clipboard.js', () => ({ copyText: async () => true }))
vi.mock('../components/GymMap.jsx', () => ({ default: ({ pos }) => <div data-map="pin" data-lat={pos?.lat} /> }))
vi.mock('../components/GymPinsMap.jsx', () => ({ default: ({ pins }) => { mocks.pins = pins; return <div data-map="pins" /> } }))
vi.mock('../sheets.jsx', () => ({ menuSheet: o => { mocks.menus.push(o) }, confirmSheet: o => { mocks.confirms.push(o); if (mocks.confirm) o.onConfirm?.() }, equipmentProfileSheet: p => { mocks.edited.push(p) } }))
vi.mock('../store/useUI.js', () => {
  const snap = () => ({ toast: mocks.toast, openSheet: render => { mocks.sheet = render } })
  const useUI = sel => (sel ? sel(snap()) : snap())
  useUI.getState = snap
  return { useUI }
})
vi.mock('../store/useStore.js', () => {
  const snap = () => ({ S: mocks.S, user: mocks.user, config: mocks.config, update: fn => { const n = structuredClone(mocks.S); fn(n); mocks.S = n } })
  const useStore = sel => (sel ? sel(snap()) : snap())
  useStore.getState = snap
  return { useStore }
})
vi.mock('react-router-dom', () => ({
  useNavigate: () => mocks.nav, useLocation: () => mocks.location, useSearchParams: () => [mocks.params],
  Navigate: ({ to }) => <div data-go={to} />,
}))

import { GymsFindPage, GymViewPage, GymSharePage, TYPE_PAUSE_MS, kindLabel } from './Gyms.jsx'
import { bindUI } from '../components/ui.jsx'
import { useUI } from '../store/useUI.js'

let host, root
const flush = async () => { for (let i = 0; i < 6; i++) await act(async () => { await new Promise(r => setTimeout(r, 0)) }) }
const wait = async ms => { await act(async () => { await new Promise(r => setTimeout(r, ms)) }); await flush() }
const render = async el => { await act(async () => { root.render(el) }); await flush() }
const rowByText = text => [...host.querySelectorAll('.lrow')].find(e => e.textContent.includes(text))
const click = async el => { await act(async () => { el.click() }); await flush() }
const btn = text => [...host.querySelectorAll('button')].find(b => b.textContent.trim() === text)
const type = async (el, v) => {
  const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set
  await act(async () => { setter.call(el, v); el.dispatchEvent(new Event('input', { bubbles: true })) })
}
const GYM = {
  id: 'gym_1', name: 'Iron Yard', kind: 'club', address: 'Main St 1', note: '', lat: 41, lng: 29, visibility: 'public',
  equipment: ['dumbbell', 'barbell', 'flat bench', 'bench', 'treadmill'], members: 3, mine: false, joined: false, rev: 2,
  inventory: { dumbbells: { kg: [5, 10, 15] }, plates: { kg: { 20: 4, 5: 2 } } },
}
const profile = (over = {}) => ({ id: 'eq1', name: 'Garage', equipment: ['dumbbell'], accV: 2, gearV: 1, ...over })

beforeEach(() => {
  mocks.S = { unit: 'kg', equipProfiles: [], activeEquipId: null }
  mocks.user = { id: 'u' }; mocks.config = { gyms: true }
  mocks.location = { state: null }; mocks.params = new URLSearchParams(); mocks.confirm = true; mocks.confirms = []; mocks.menus = []
  mocks.api = { synced: 0, joined: [], left: [], shared: [], unshared: [], gym: GYM, shareError: null, rated: [], unrated: [], rateError: null, reported: [], blocked: [], unblocked: 0 }
  mocks.auto = []; mocks.autoOk = true; mocks.pins = null; mocks.addr = ''; mocks.picked = []; mocks.edited = []
  mocks.nav.mockClear(); mocks.toast.mockClear()
  bindUI(useUI)
  window.history.replaceState({ idx: 0 }, '')
  host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host)
})
afterEach(() => { act(() => root.unmount()); host.remove() })

describe('Find a gym', () => {
  const where = async () => null
  it('lists the public gyms with distance and kind, and puts the pinned ones on the map', async () => {
    const find = vi.fn(async () => [{ ...GYM, km: 1.52 }, { ...GYM, id: 'gym_2', name: 'No Pin', lat: null, lng: null, kind: 'home', joined: true }])
    await render(<GymsFindPage find={find} where={where} />)
    expect(find).toHaveBeenCalledWith({ q: '', near: null })
    expect(rowByText('Iron Yard').textContent).toContain('1.5 km')
    expect(rowByText('Iron Yard').textContent).toContain(kindLabel('club'))
    expect(rowByText('No Pin').textContent).toContain('Joined')
    expect(mocks.pins.map(p => p.id)).toEqual(['gym_1'])
    expect(mocks.api.synced).toBe(1)
    await click(rowByText('Iron Yard'))
    expect(mocks.nav).toHaveBeenCalledWith('/settings/gym-view', { state: { id: 'gym_1' } })
  })
  it('puts the average rating first on a gym that has one', async () => {
    const find = async () => [{ ...GYM, km: 0.4, rating: { avg: 4.3, count: 7 } }, { ...GYM, id: 'gym_2', name: 'Unrated', rating: { avg: null, count: 0 } }]
    await render(<GymsFindPage find={find} where={where} />)
    expect(rowByText('Iron Yard').querySelector('.lrow-s').textContent.startsWith('★ 4.3 · 400 m')).toBe(true)
    expect(rowByText('Unrated').textContent).not.toContain('★')
  })
  it('says so when nobody shared one, and when the name finds none', async () => {
    const find = vi.fn(async () => [])
    await render(<GymsFindPage find={find} where={where} />)
    expect(host.textContent).toContain('Nobody has made a gym public here yet.')
    await type(host.querySelector('input[inputmode="search"]'), 'zzz')
    await wait(TYPE_PAUSE_MS + 60)
    expect(find).toHaveBeenLastCalledWith({ q: 'zzz', near: null })
    expect(host.textContent).toContain('No public gym here has that name.')
  })
  it('asks where you are only on a tap, then sorts from there', async () => {
    const find = vi.fn(async () => [])
    const asks = []
    const here = async o => { asks.push(o.ask); return o.ask ? { lat: 41.01, lng: 28.98 } : null }
    await render(<GymsFindPage find={find} where={here} />)
    expect(asks).toEqual([false])
    await click(rowByText('Current location'))
    expect(asks).toEqual([false, true])
    expect(find).toHaveBeenLastCalledWith({ q: '', near: { lat: 41.01, lng: 28.98 } })
    expect(rowByText('Nearest first')).toBeTruthy()
  })
  it('lists your own gyms nearest first, and a tap trains there', async () => {
    mocks.S = { unit: 'kg', activeEquipId: 'home', equipProfiles: [
      profile({ id: 'home', name: 'Home', kind: 'home' }),
      profile({ id: 'far', name: 'Far Club', kind: 'club', place: { lat: 41.2, lng: 29, address: '' } }),
      profile({ id: 'near', name: 'Near Club', kind: 'club', place: { lat: 41.011, lng: 28.98, address: '' } }),
    ] }
    await render(<GymsFindPage find={async () => []} where={async () => ({ lat: 41.01, lng: 28.98 })} />)
    expect([...host.querySelectorAll('.gym-own .lrow-t')].map(e => e.textContent)).toEqual(['Near Club', 'Far Club', 'Home'])
    expect(rowByText('Near Club').textContent).toContain('110 m')
    expect(rowByText('Home').textContent).toContain('Active gym')
    expect(rowByText('Home').textContent).toContain('Only you')
    await click(rowByText('Near Club'))
    expect(mocks.auto).toEqual(['near'])
    expect(mocks.S.equipFilterOn).toBe(true)
    expect(mocks.S.activeEquipId).toBe('near')
  })
  it('sets up a new gym, and edits or places one of yours', async () => {
    mocks.S = { unit: 'kg', activeEquipId: 'eq1', equipProfiles: [profile()] }
    await render(<GymsFindPage find={async () => []} where={where} />)
    await click(rowByText('Set up a new gym'))
    expect(mocks.nav).toHaveBeenLastCalledWith('/settings/gym-design')
    await click(rowByText('Garage').querySelector('[aria-label="Edit"]'))
    expect(mocks.nav).toHaveBeenLastCalledWith('/settings/gym-design', { state: { id: 'eq1' } })
    expect(mocks.edited).toEqual([])
    expect(mocks.auto).toEqual([])
    await click(rowByText('Garage').querySelector('[aria-label="Location and sharing"]'))
    expect(mocks.nav).toHaveBeenCalledWith('/settings/gym-share', { state: { id: 'eq1' } })
  })
  it('shows a gym you joined as it is: its list is its owner’s', async () => {
    mocks.S = { unit: 'kg', activeEquipId: 'eqg1', equipProfiles: [profile({ id: 'eqg1', shared: { id: 'gym_1', role: 'member', rev: 2 } })] }
    await render(<GymsFindPage find={async () => []} where={where} />)
    await click(rowByText('Garage').querySelector('[aria-label="Edit"]'))
    expect(mocks.edited.map(p => p.id)).toEqual(['eqg1'])
  })
  it('says who sees each gym of yours', async () => {
    mocks.S = { unit: 'kg', activeEquipId: null, equipProfiles: [
      profile({ id: 'a', name: 'Open Club', shared: { id: 'gym_a', role: 'owner', rev: 1, visibility: 'public', code: 'ABCD2345' } }),
      profile({ id: 'b', name: 'Friends', shared: { id: 'gym_b', role: 'owner', rev: 1, visibility: 'code', code: 'WXYZ2345' } }),
      profile({ id: 'c', name: 'Garage' }),
    ] }
    await render(<GymsFindPage find={async () => []} where={where} />)
    expect(rowByText('Open Club').querySelector('.lrow-s').textContent).toContain('Public')
    expect(rowByText('Friends').querySelector('.lrow-s').textContent).toContain('Shared by code')
    expect(rowByText('Garage').querySelector('.lrow-s').textContent).toContain('Only you')
  })
  it('still lists your gyms without a server, and leaves the shared ones out', async () => {
    mocks.user = null
    mocks.S = { unit: 'kg', activeEquipId: null, equipProfiles: [profile()] }
    const find = vi.fn(async () => [])
    await render(<GymsFindPage find={find} where={where} />)
    expect(rowByText('Garage')).toBeTruthy()
    expect(rowByText('Set up a new gym')).toBeTruthy()
    expect(find).not.toHaveBeenCalled()
    expect(host.querySelector('.gym-code-in')).toBeNull()
    expect(host.textContent).toContain('Sign in to a server')
  })
  it('takes blocks back from the list', async () => {
    const find = vi.fn(async () => Object.assign([], { blocked: 2 }))
    await render(<GymsFindPage find={find} where={async () => null} />); await wait(5)
    expect(rowByText('People you blocked').textContent).toContain('2')
    await click(rowByText('Unblock everyone')); await wait(5)
    expect(mocks.api.unblocked).toBe(1)
    expect(find).toHaveBeenCalledTimes(2)
  })
  it('opens a gym by its code, typed any way, and refuses one of the wrong length', async () => {
    await render(<GymsFindPage find={async () => []} where={where} />)
    const input = host.querySelector('.gym-code-in')
    await type(input, 'abc')
    await click(rowByText('Open this gym'))
    expect(mocks.toast).toHaveBeenCalledWith('A gym code has eight letters and digits.')
    expect(mocks.nav).not.toHaveBeenCalled()
    await type(input, 'abcd-2345')
    await click(rowByText('Open this gym'))
    expect(mocks.nav).toHaveBeenCalledWith('/settings/gym-view?code=ABCD2345')
  })
})

describe('One gym', () => {
  it('goes back to the list when it was opened with nothing to show', async () => {
    await render(<GymViewPage />)
    expect(host.querySelector('[data-go="/settings/gyms"]')).toBeTruthy()
  })
  it('shows what the gym has, group by group, and what it loads', async () => {
    mocks.location = { state: { id: 'gym_1' } }
    await render(<GymViewPage />)
    expect(rowByText('Iron Yard').textContent).toContain('Main St 1')
    expect(rowByText('People in this gym').textContent).toContain('3')
    const text = host.textContent
    for (const s of ['Free weights', 'Benches and racks', 'Cardio', 'dumbbell', 'flat bench', 'treadmill']) expect(text).toContain(s)
    expect([...host.querySelectorAll('.chip')].map(c => c.textContent)).not.toContain('bench')   // the stored stand-in is not a piece of gear
    expect(rowByText('Dumbbells').textContent).toContain('5 · 10 · 15 kg')
    expect(rowByText('Plates').textContent).toContain('20×4 · 5×2 kg')
  })
  it('joins by the id it was opened with, then trains there', async () => {
    mocks.location = { state: { id: 'gym_1' } }
    await render(<GymViewPage />)
    await click(btn('Join this gym'))
    expect(mocks.api.joined).toEqual([{ id: 'gym_1' }])
    expect(mocks.toast).toHaveBeenCalledWith('Joined Iron Yard')
    expect(mocks.auto).toEqual(['eqg1'])
    expect(mocks.S.equipFilterOn).toBe(true)
    expect(btn('Join this gym')).toBeFalsy()
  })
  it('joins by the code it was opened with', async () => {
    mocks.params = new URLSearchParams('code=ABCD2345')
    await render(<GymViewPage />)
    await click(btn('Join this gym'))
    expect(mocks.api.joined).toEqual([{ code: 'ABCD2345' }])
  })
  it('offers Train here and Leave for a gym you are in', async () => {
    mocks.location = { state: { id: 'gym_1' } }
    mocks.api.gym = { ...GYM, joined: true }
    mocks.S = { unit: 'kg', activeEquipId: 'other', equipProfiles: [profile({ id: 'eqg1', shared: { id: 'gym_1', role: 'member', rev: 2 } })] }
    await render(<GymViewPage />)
    expect(btn('Join this gym')).toBeFalsy()
    await click(btn('Train here now'))
    expect(mocks.auto).toEqual(['eqg1'])
    await click(btn('Leave gym'))
    expect(mocks.confirms[0].danger).toBe(true)
    expect(mocks.api.left).toEqual(['eqg1'])
  })
  it('says what went wrong for a code nobody has', async () => {
    mocks.params = new URLSearchParams('code=ZZZZ2222')
    const load = async () => { throw Object.assign(new Error('no gym has this code'), { status: 404 }) }
    await render(<GymViewPage load={load} />)
    expect(host.textContent).toContain('No gym has this code.')
  })
})

describe('Ratings and comments', () => {
  const REVIEWS = [
    { id: 'rv_1', stars: 5, text: 'Plenty of racks.\nNever a queue.', name: 'Bea', at: Date.now() - 3600e3 },
    { id: 'rv_2', stars: 2, text: '', name: '', at: Date.now() - 90 * 86400e3 },
  ]
  const gmygym = async (over = {}, S = null) => {
    mocks.location = { state: { id: 'gym_1' } }
    mocks.api.gym = { ...GYM, rating: { avg: 3.5, count: 2 }, reviews: REVIEWS, ...over }
    if (S) mocks.S = S
    await render(<GymViewPage />)
  }
  const stars = () => [...host.querySelectorAll('.stars.pick button')]
  const reviewRows = () => [...host.querySelectorAll('.gym-review')]
  it('shows the average and each rating with its comment, a name only where one was given', async () => {
    await gmygym()
    expect(host.querySelector('.gym-rating').textContent).toBe('3.5(2)')
    expect(host.querySelector('.gym-rating').getAttribute('aria-label')).toBe('3.5 out of 5')
    expect(reviewRows().length).toBe(2)
    expect(reviewRows()[0].textContent).toContain('Bea')
    expect(reviewRows()[0].textContent).toContain('Never a queue.')
    expect(reviewRows()[0].querySelectorAll('.stars .on').length).toBe(5)
    expect(reviewRows()[1].textContent).toContain('Member')
    expect(reviewRows()[1].querySelectorAll('.stars .on').length).toBe(2)
  })
  it('lets nobody rate before joining, and says who can', async () => {
    await gmygym()
    expect(stars().length).toBe(0)
    expect(host.textContent).toContain('People who joined can rate this gym and leave a comment.')
    expect(host.textContent).not.toContain('Your rating')
  })
  it('says so when nobody rated yet', async () => {
    await gmygym({ rating: { avg: null, count: 0 }, reviews: [] })
    expect(host.textContent).toContain('No ratings yet.')
  })
  it('wants stars before it saves', async () => {
    await gmygym({ joined: true })
    await click(rowByText('Save rating'))
    expect(mocks.toast).toHaveBeenCalledWith('Pick one to five stars first.')
    expect(mocks.api.rated).toEqual([])
  })
  it('saves stars and a comment without a name unless one is switched on', async () => {
    mocks.user = { id: 'u', name: 'ozkan' }
    await gmygym({ joined: true })
    await click(stars()[3])
    expect(stars().map(b => b.getAttribute('aria-checked'))).toEqual(['false', 'false', 'false', 'true', 'false'])
    const area = host.querySelector('.gym-comment textarea')
    const setter = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set
    await act(async () => { setter.call(area, 'Clean and quiet'); area.dispatchEvent(new Event('input', { bubbles: true })) })
    await click(rowByText('Save rating'))
    expect(mocks.api.rated).toEqual([['gym_1', { stars: 4, text: 'Clean and quiet', name: '' }]])
    expect(mocks.toast).toHaveBeenCalledWith('Rating saved')
    expect(host.querySelector('.gym-rating').textContent).toBe('3.7(3)')
    expect(reviewRows()[0].textContent).toContain('Clean and quiet')
    // With the name on, it is the one typed (the profile's name is only what the field starts with).
    await click(rowByText('Your name').querySelector('[role="switch"], input[type="checkbox"]'))
    const nameIn = host.querySelector('.gym-in-row .lrow-in')
    expect(nameIn.value).toBe('ozkan')
    await type(nameIn, 'Oz')
    await click(rowByText('Save rating'))
    expect(mocks.api.rated[1]).toEqual(['gym_1', { stars: 4, text: 'Clean and quiet', name: 'Oz' }])
  })
  it('starts from the rating you gave and takes it back', async () => {
    await gmygym({ joined: true, reviews: [{ id: 'rv_me', stars: 3, text: 'ok', name: 'Me', at: Date.now(), mine: true }, ...REVIEWS], rating: { avg: 3.3, count: 3 } })
    expect(stars().filter(b => b.className.includes('on')).length).toBe(3)
    expect(host.querySelector('.gym-comment textarea').value).toBe('ok')
    await click(rowByText('Remove my rating'))
    expect(mocks.api.unrated).toEqual([['gym_1', null]])
    expect(mocks.toast).toHaveBeenCalledWith('Rating removed')
    expect(rowByText('Remove my rating')).toBeFalsy()
    expect(stars().filter(b => b.className.includes('on')).length).toBe(0)
  })
  it('gives the owner no rating of their own gym', async () => {
    await gmygym({ mine: true, code: 'ABCD2345' }, { unit: 'kg', activeEquipId: 'eq1', equipProfiles: [profile({ shared: { id: 'gym_1', role: 'owner', rev: 2, visibility: 'public', code: 'ABCD2345' } })] })
    expect(stars().length).toBe(0)
    expect(reviewRows().length).toBe(2)
    expect(reviewRows()[0].querySelector('button[aria-label="Remove"]')).toBeFalsy()
  })
  it('lets an admin remove somebody’s comment, after asking', async () => {
    mocks.user = { id: 'u', admin: true }
    await gmygym()
    await click(reviewRows()[0].querySelector('button[aria-label="Remove"]'))
    expect(mocks.confirms[0].title).toBe('Remove this comment?')
    expect(mocks.api.unrated).toEqual([['gym_1', 'rv_1']])
    expect(reviewRows().length).toBe(1)
  })
  it('reports a rating with a reason, and blocks who wrote it', async () => {
    await gmygym({})
    await click(host.querySelector('.gym-review button[aria-label="Report or block"]'))
    const menu = mocks.menus.pop()
    expect(menu.items.map(i => i.label)).toEqual(['Report this rating', 'Block this person'])
    menu.items[0].onClick()
    await act(async () => { await mocks.menus.pop().items[0].onClick() })
    expect(mocks.api.reported).toEqual([{ id: 'gym_1', code: undefined, review: REVIEWS[0].id, reason: 'Harassment or hate' }])
    await act(async () => { menu.items[1].onClick() }); await flush()
    expect(mocks.api.blocked).toEqual([{ id: 'gym_1', code: undefined, review: REVIEWS[0].id }])
  })
  it('reports the gym itself, and leaves it once its owner is blocked', async () => {
    await gmygym({})
    await click(rowByText('Report this gym'))
    await act(async () => { await mocks.menus.pop().items[2].onClick() })
    expect(mocks.api.reported).toEqual([{ id: 'gym_1', code: undefined, reason: 'Spam or scam' }])
    await click(rowByText('Block this person'))
    expect(mocks.api.blocked).toEqual([{ id: 'gym_1', code: undefined }])
    expect(mocks.nav).toHaveBeenCalledWith(-1)
  })
  it('has nothing to report on a gym of your own', async () => {
    await gmygym({ mine: true })
    expect(rowByText('Report this gym')).toBeFalsy()
  })
  it('says what the server refused', async () => {
    await gmygym({ joined: true })
    mocks.api.rateError = Object.assign(new Error('too many requests, try again later'), { status: 429 })
    await click(stars()[0])
    await click(rowByText('Save rating'))
    expect(mocks.toast).toHaveBeenCalledWith('too many requests, try again later')
  })
})

describe('Location and sharing', () => {
  const open = async (p, extra = {}) => {
    mocks.S = { unit: 'kg', equipProfiles: [p], activeEquipId: p.id }
    mocks.location = { state: { id: p.id } }
    await render(<GymSharePage find={async () => []} where={async () => ({ lat: 41.01, lng: 28.98 })} {...extra} />)
  }
  it('goes back to Equipment without a profile, and to the gym’s own page for one you joined', async () => {
    await render(<GymSharePage />)
    expect(host.querySelector('[data-go="/settings/equipment"]')).toBeTruthy()
    await open(profile({ shared: { id: 'gym_9', role: 'member', rev: 1 } }))
    expect(host.querySelector('[data-go="/settings/gym-view"]')).toBeTruthy()
  })
  it('keeps the kind and the pin on the profile, shared or not', async () => {
    await open(profile())
    expect(host.querySelector('[data-map="pin"]')).toBeFalsy()
    await click(rowByText('Current location'))
    expect(host.querySelector('[data-map="pin"]').dataset.lat).toBe('41.01')
    await click(btn('Save'))
    expect(mocks.S.equipProfiles[0].place).toEqual({ lat: 41.01, lng: 28.98, address: '' })
    expect(mocks.S.equipProfiles[0].kind).toBe('other')
    expect(mocks.api.shared).toEqual([])
    expect(mocks.api.unshared).toEqual([])
  })
  it('takes the pin off again', async () => {
    await open(profile({ place: { lat: 41, lng: 29, address: 'Home St' } }))
    expect(host.textContent).toContain('Home St')
    await click(rowByText('Take it off the map'))
    await click(btn('Save'))
    expect('place' in mocks.S.equipProfiles[0]).toBe(false)
  })
  it('shares by code and shows the code to hand out', async () => {
    await open(profile())
    expect(rowByText('Shared with').textContent).toContain('Nobody')
    await click(rowByText('Shared with'))
    // The picker is a sheet: choose from it the way a tap would.
    const sheet = mocks.sheet(() => {})
    const pickHost = document.createElement('div'); document.body.appendChild(pickHost)
    const pickRoot = createRoot(pickHost)
    await act(async () => { pickRoot.render(sheet) })
    await click([...pickHost.querySelectorAll('button, .item, .lrow')].find(e => e.textContent.includes('People with the code')))
    act(() => pickRoot.unmount()); pickHost.remove()
    await click(btn('Save'))
    expect(mocks.api.shared).toEqual([['eq1', 'code', null]])
    expect(mocks.toast).toHaveBeenCalledWith('Shared by code')
    await render(<GymSharePage find={async () => []} where={async () => null} />)
    expect(rowByText('Gym code').textContent).toContain('ABCD-2345')
    expect(rowByText('Share link')).toBeTruthy()
  })
  it('stops sharing when set back to nobody', async () => {
    await open(profile({ shared: { id: 'gym_1', role: 'owner', rev: 1, visibility: 'code', code: 'ABCD2345' } }))
    expect(rowByText('Gym code').textContent).toContain('ABCD-2345')
    await click(rowByText('Shared with'))
    const sheet = mocks.sheet(() => {})
    const pickHost = document.createElement('div'); document.body.appendChild(pickHost)
    const pickRoot = createRoot(pickHost)
    await act(async () => { pickRoot.render(sheet) })
    await click([...pickHost.querySelectorAll('button, .item, .lrow')].find(e => e.textContent.includes('Nobody')))
    act(() => pickRoot.unmount()); pickHost.remove()
    await click(btn('Save'))
    expect(mocks.api.unshared).toEqual(['eq1'])
    expect(mocks.toast).toHaveBeenCalledWith('No longer shared')
  })
  it('asks before making a new code', async () => {
    await open(profile({ shared: { id: 'gym_1', role: 'owner', rev: 1, visibility: 'public', code: 'ABCD2345' } }))
    await click(rowByText('New code'))
    expect(mocks.confirms[0].title).toBe('Make a new code?')
    expect(mocks.api.shared).toEqual([['eq1', 'public', { rotate: true }]])
  })
  it('offers no sharing without a server that keeps the list, the pin still works', async () => {
    mocks.config = {}
    await open(profile())
    expect(rowByText('Shared with')).toBeFalsy()
    expect(host.textContent).toContain('Sign in to a server to share this gym with other people.')
    expect(rowByText('Current location')).toBeTruthy()
  })
  it('says what the server refused and stays on the page', async () => {
    await open(profile({ shared: { id: 'gym_1', role: 'owner', rev: 1, visibility: 'code', code: 'ABCD2345' } }))
    mocks.api.shareError = Object.assign(new Error('a profile can share 20 gyms'), { status: 409 })
    await click(btn('Save'))
    expect(mocks.toast).toHaveBeenCalledWith('a profile can share 20 gyms')
    expect(mocks.nav).not.toHaveBeenCalled()
  })
})
