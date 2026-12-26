// @vitest-environment happy-dom
import React, { act } from 'react'
import { createRoot } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

globalThis.IS_REACT_ACT_ENVIRONMENT = true

// Design your gym, the page (views/GymDesign.jsx). The rules are lib/gym-design.js and have their
// own tests; this checks what the page shows and writes: a tile per piece, a tap and + − for how
// many, the sizes of the dumbbells and the plates, the strengths of the bands and their colours,
// the ankle weights, and Save.
const mocks = vi.hoisted(() => ({ S: null, nav: vi.fn(), toast: vi.fn(), location: { state: null }, pushed: [] }))
vi.mock('../lib/gyms-api.js', () => ({ pushIfShared: async id => { mocks.pushed.push(id) } }))
vi.mock('../lib/gear-media-data.js', () => ({ GEAR_MEDIA: {
  treadmill: { file: 'treadmill-aa' }, dumbbell: { file: 'dumbbell@10-bb', sizes: { 4: 'dumbbell@4-cc', 10: 'dumbbell@10-bb' } },
  band: { file: 'band-dd', sizes: { red: 'band@red-ee', blue: 'band@blue-ff', purple: 'band@purple-hh' } }, 'resistance band': { file: 'resistance-band-gg' },
} }))
vi.mock('../store/useUI.js', () => {
  const snap = () => ({ toast: mocks.toast })
  const useUI = sel => (sel ? sel(snap()) : snap())
  useUI.getState = snap
  return { useUI }
})
vi.mock('../store/useStore.js', () => {
  const snap = () => ({ S: mocks.S, update: fn => { const n = structuredClone(mocks.S); fn(n); mocks.S = n } })
  const useStore = sel => (sel ? sel(snap()) : snap())
  useStore.getState = snap
  return { useStore }
})
vi.mock('react-router-dom', () => ({ useNavigate: () => mocks.nav, useLocation: () => mocks.location, Navigate: ({ to }) => <div data-go={to} /> }))

import { GymDesignPage, GearShelf } from './GymDesign.jsx'

let host, root
const flush = async () => { for (let i = 0; i < 4; i++) await act(async () => { await new Promise(r => setTimeout(r, 0)) }) }
const render = async el => { await act(async () => { root.render(el) }); await flush() }
const click = async el => { await act(async () => { el.click() }); await flush() }
const tile = name => [...host.querySelectorAll('.gd-tile')].find(e => e.querySelector('.gd-name').textContent === name)
const pic = name => tile(name).querySelector('.gd-pic')
const btn = text => [...host.querySelectorAll('button')].find(b => b.textContent.trim() === text)
const type = async (el, v) => {
  const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set
  await act(async () => { setter.call(el, v); el.dispatchEvent(new Event('input', { bubbles: true })) })
}

beforeEach(() => {
  mocks.S = { unit: 'kg', equipProfiles: [], activeEquipId: null }
  mocks.location = { state: null }; mocks.pushed = []
  mocks.nav.mockClear(); mocks.toast.mockClear()
  window.history.replaceState({ idx: 1 }, '')
  host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host)
})
afterEach(() => { act(() => root.unmount()); host.remove() })

describe('Design your gym', () => {
  it('builds a new gym from taps, counts them, and goes on to its place', async () => {
    await render(<GymDesignPage />)
    expect(tile('treadmill').querySelector('img').getAttribute('src')).toBe('exercise-media/own/gear/treadmill-aa.webp')
    expect(tile('tire').querySelector('.gd-noimg')).toBeTruthy()
    await click(pic('treadmill'))
    await click(pic('treadmill'))
    await click(tile('treadmill').querySelector('[aria-label="Increase"]'))
    expect(tile('treadmill').querySelector('.gd-badge').textContent).toBe('×3')
    await click(pic('flat bench'))
    await click(pic('tire'))
    await click(tile('tire').querySelector('[aria-label="Decrease"]'))
    expect(tile('tire').classList.contains('on')).toBe(false)
    expect(host.querySelector('.gd-sum').textContent).toBe('2 kinds of equipment, 4 pieces')
    await click(btn('Save gym'))
    expect(mocks.toast).toHaveBeenLastCalledWith('Give the gym a name first.')
    expect(mocks.S.equipProfiles).toHaveLength(0)
    await type(host.querySelector('input[aria-label="Gym name"]'), 'Iron Yard')
    await click(btn('Save gym'))
    const p = mocks.S.equipProfiles[0]
    expect(p.name).toBe('Iron Yard')
    expect(p.equipment).toEqual(['flat bench', 'treadmill', 'bench'])
    expect(p.gearQty).toEqual({ treadmill: 3 })
    expect(mocks.S.activeEquipId).toBe(p.id)
    expect(mocks.nav).toHaveBeenCalledWith('/settings/gym-share', { state: { id: p.id }, replace: true })
  })
  it('opens the dumbbells on their sizes, each with its own picture', async () => {
    mocks.S = { unit: 'kg', activeEquipId: 'g1', dumbbells: {}, equipProfiles: [{ id: 'g1', name: 'Garage', equipment: [], accV: 2, gearV: 1 }] }
    mocks.location = { state: { id: 'g1' } }
    await render(<GymDesignPage />)
    await click(pic('dumbbell'))
    expect(tile('dumbbell').textContent).toContain('Any weight')
    const size = w => [...host.querySelectorAll('.gd-size')].find(b => b.textContent.trim() === w + ' kg')
    expect(size(4).querySelector('img').getAttribute('src')).toContain('dumbbell%404-cc')
    expect(size(20).querySelector('img').getAttribute('src')).toContain('dumbbell%4010-bb')
    await click(size(4)); await click(size(20)); await click(size(4)); await click(size(10))
    expect(tile('dumbbell').textContent).toContain('2 sizes')
    await click(btn('Save gym'))
    expect(mocks.S.dumbbells.kg.weights).toEqual([10, 20])
    expect(mocks.S.equipProfiles[0].equipment).toEqual(['dumbbell'])
    expect(mocks.pushed).toEqual(['g1'])
    expect(mocks.nav).toHaveBeenCalledWith(-1)
  })
  it('counts the plates in pairs per size, and takes them out again', async () => {
    mocks.S = { unit: 'kg', activeEquipId: 'g1', plates: {}, equipProfiles: [{ id: 'g1', name: 'Garage', equipment: [], accV: 2, gearV: 1 }] }
    mocks.location = { state: { id: 'g1' } }
    await render(<GymDesignPage />)
    await click(pic('weight plate'))
    expect(tile('weight plate').textContent).toContain('Standard set')
    const row = [...host.querySelectorAll('.gd-plate')].find(r => r.textContent.includes('20 kg'))
    await click(row.querySelector('.stp button'))          // one pair fewer of the 20s
    expect(tile('weight plate').textContent).toMatch(/\d+ sizes/)
    await click(btn('Save gym'))
    expect(mocks.S.plates.kg[20]).toBe(5)
    expect(mocks.S.equipProfiles[0].equipment).toEqual(['weight plate'])
    await render(<GymDesignPage key="again" />)
    await click(pic('weight plate'))
    await click(btn('Remove'))
    expect(tile('weight plate').classList.contains('on')).toBe(false)
    expect(host.querySelector('.gd-sizes')).toBeNull()
  })
  it('leaves a gym you joined to its owner, and a gym that is gone to the list', async () => {
    mocks.S = { unit: 'kg', activeEquipId: 'g1', equipProfiles: [{ id: 'g1', name: 'Club', equipment: [], shared: { id: 'gym_1', role: 'member', rev: 1 } }] }
    mocks.location = { state: { id: 'g1' } }
    await render(<GymDesignPage />)
    expect(host.querySelector('[data-go="/settings/gym-view"]')).toBeTruthy()
    mocks.location = { state: { id: 'nope' } }
    await render(<GymDesignPage key="gone" />)
    expect(host.querySelector('[data-go="/settings/gyms"]')).toBeTruthy()
  })
  it('opens a band on its strengths, each with its picture and its colour, and saves the ones tapped', async () => {
    mocks.S = { unit: 'kg', activeEquipId: 'g1', equipProfiles: [{ id: 'g1', name: 'Garage', equipment: [], accV: 2, gearV: 1 }] }
    mocks.location = { state: { id: 'g1' } }
    await render(<GymDesignPage />)
    await click(pic('band'))
    expect(tile('band').textContent).toContain('Any strength')
    const strengths = () => [...host.querySelectorAll('.gd-bands .gd-size')]
    expect(strengths().map(b => b.textContent.trim())).toEqual(['Extra light band', 'Light band', 'Medium band', 'Heavy band', 'Extra heavy band'])
    const strength = name => strengths().find(b => b.textContent.trim() === name)
    expect(strength('Light band').querySelector('img').getAttribute('src')).toContain('band%40red-ee')
    // One that has not been drawn shows the band as it is, and the dot says which it is.
    expect(strength('Medium band').querySelector('img').getAttribute('src')).toBe('exercise-media/own/gear/band-dd.webp')
    for (const b of strengths()) expect(b.querySelector('.gd-dot').getAttribute('style')).toMatch(/background/)
    await click(strength('Heavy band')); await click(strength('Light band')); await click(strength('Medium band')); await click(strength('Medium band'))
    expect(strengths().filter(b => b.getAttribute('aria-pressed') === 'true').map(b => b.textContent.trim())).toEqual(['Light band', 'Heavy band'])
    expect(tile('band').textContent).toContain('2 strengths')
    // Each one it has is in its usual colour until another is picked; the picture follows.
    const swatches = name => [...host.querySelectorAll('.gd-color-row')].find(r => r.getAttribute('aria-label') === name)
    expect([...host.querySelectorAll('.gd-color-row')].map(r => r.getAttribute('aria-label'))).toEqual(['Light band', 'Heavy band'])
    const checked = name => swatches(name).querySelector('[aria-checked="true"]').getAttribute('aria-label')
    expect(checked('Light band')).toBe('Red')
    expect(checked('Heavy band')).toBe('Blue')
    await click(swatches('Heavy band').querySelector('[aria-label="Purple"]'))
    expect(checked('Heavy band')).toBe('Purple')
    expect(strength('Heavy band').querySelector('img').getAttribute('src')).toContain('band%40purple-hh')
    // The other band has a list of its own.
    await click(pic('resistance band'))
    expect(tile('resistance band').textContent).toContain('Any strength')
    await click(strength('Extra heavy band'))
    await click(btn('Save gym'))
    expect(mocks.S.equipProfiles[0].equipment).toEqual(['band', 'resistance band'])
    expect(mocks.S.equipProfiles[0].bands).toEqual({ band: { light: 'red', heavy: 'purple' }, 'resistance band': { xheavy: 'black' } })
    expect(mocks.pushed).toEqual(['g1'])
  })
  it('reads a gym’s strengths back, clears them, and takes the band out with its list', async () => {
    mocks.S = { unit: 'kg', activeEquipId: 'g1', equipProfiles: [{ id: 'g1', name: 'Garage', equipment: ['band', 'resistance band'], bands: { band: ['medium'], 'resistance band': ['light', 'heavy'] }, accV: 2, gearV: 1 }] }
    mocks.location = { state: { id: 'g1' } }
    await render(<GymDesignPage />)
    expect(tile('band').textContent).toContain('1 strengths')
    expect(tile('resistance band').textContent).toContain('2 strengths')
    await click(tile('band').querySelector('.gd-more'))
    await click(btn('Clear the list'))
    expect(tile('band').textContent).toContain('Any strength')
    await click(tile('resistance band').querySelector('.gd-more'))
    await click(btn('Remove'))
    expect(tile('resistance band').querySelector('.gd-badge')).toBeNull()
    await click(btn('Save gym'))
    expect(mocks.S.equipProfiles[0].equipment).toEqual(['band'])
    expect('bands' in mocks.S.equipProfiles[0]).toBe(false)
  })
  it('opens the ankle weights on their weights, saves the ones tapped, and takes them out with the piece', async () => {
    mocks.S = { unit: 'kg', activeEquipId: 'g1', equipProfiles: [{ id: 'g1', name: 'Garage', equipment: [], accV: 2, gearV: 1 }] }
    mocks.location = { state: { id: 'g1' } }
    await render(<GymDesignPage />)
    await click(pic('ankle weight'))
    expect(tile('ankle weight').textContent).toContain('Any weight')
    const sizes = () => [...host.querySelectorAll('.gd-size')]
    expect(sizes().map(b => b.textContent.trim())).toEqual(['0.5 kg', '1 kg', '1.5 kg', '2 kg', '2.5 kg', '3 kg', '4 kg', '5 kg'])
    const size = text => sizes().find(b => b.textContent.trim() === text)
    await click(size('2 kg')); await click(size('1 kg')); await click(size('5 kg')); await click(size('5 kg'))
    expect(tile('ankle weight').textContent).toContain('2 sizes')
    await click(btn('Save gym'))
    const p = mocks.S.equipProfiles[0]
    expect(p.equipment).toEqual(['ankle weight'])
    expect(p.ankleWeights).toEqual({ kg: [1, 2] })
    // Back on the page: the list is read back, and Remove takes it out with the piece.
    mocks.location = { state: { id: 'g1' } }
    await render(<GymDesignPage key="again" />)
    expect(tile('ankle weight').textContent).toContain('2 sizes')
    await click(tile('ankle weight').querySelector('.gd-more'))
    await click(btn('Remove'))
    await click(btn('Save gym'))
    expect(mocks.S.equipProfiles[0].equipment).toEqual([])
    expect('ankleWeights' in mocks.S.equipProfiles[0]).toBe(false)
  })
  it('shows the band itself for a strength whose picture the server does not have, and a glyph when it has neither', async () => {
    mocks.S = { unit: 'kg', activeEquipId: 'g1', equipProfiles: [{ id: 'g1', name: 'Garage', equipment: ['band'], accV: 2, gearV: 1 }] }
    mocks.location = { state: { id: 'g1' } }
    await render(<GymDesignPage />)
    await click(tile('band').querySelector('.gd-more'))
    const light = () => [...host.querySelectorAll('.gd-bands .gd-size')].find(b => b.textContent.trim() === 'Light band')
    await click(light())
    expect(light().querySelector('img').getAttribute('src')).toContain('band%40red-ee')
    await act(async () => { light().querySelector('img').dispatchEvent(new Event('error')) })
    expect(light().querySelector('img').getAttribute('src')).toBe('exercise-media/own/gear/band-dd.webp')
    await act(async () => { light().querySelector('img').dispatchEvent(new Event('error')) })
    expect(light().querySelector('img')).toBeNull()
    expect(light().querySelector('.gd-noimg')).toBeTruthy()
  })
  it('shows what a gym has as pictures with their counts', async () => {
    await render(<GearShelf ids={['treadmill', 'tire']} counts={{ treadmill: 6 }} />)
    expect(host.querySelectorAll('.gd-tile')).toHaveLength(2)
    expect(tile('treadmill').querySelector('.gd-badge').textContent).toBe('×6')
    expect(tile('tire').querySelector('.gd-badge')).toBeNull()
  })
  it('shows a gym’s bands with a dot for each strength it has', async () => {
    await render(<GearShelf ids={['band', 'resistance band', 'treadmill']} bands={{ band: { heavy: 'purple', light: 'red' }, treadmill: ['light'] }} />)
    const dots = tile('band').querySelector('.gd-dots')
    expect(dots.querySelectorAll('i')).toHaveLength(2)
    expect(dots.getAttribute('aria-label')).toBe('Light band (Red), Heavy band (Purple)')
    expect(tile('resistance band').querySelector('.gd-dots')).toBeNull()   // has bands, of any strength
    expect(tile('treadmill').querySelector('.gd-dots')).toBeNull()
  })
  it('shows a gym’s ankle weights under their picture, in the unit they were ticked in', async () => {
    await render(<GearShelf ids={['ankle weight', 'treadmill']} ankle={{ kg: [2, 1] }} unit="lb" />)
    expect(tile('ankle weight').querySelector('.gd-ankle').textContent).toBe('1, 2 kg')
    expect(tile('treadmill').querySelector('.gd-ankle')).toBeNull()
  })
})
