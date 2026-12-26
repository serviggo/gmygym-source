// @vitest-environment happy-dom
// "Train today": pick body regions and an effort, get a session with sets, reps and weights, swap
// or remove an exercise, start it.
import React, { act } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createRoot } from 'react-dom/client'
import { DEF, useStore } from '../store/useStore.js'
import { useUI } from '../store/useUI.js'
import { bindUI } from './ui.jsx'
import { EXIDX } from '../lib/exercises.js'
import { todayISO } from '../lib/format.js'

vi.mock('../lib/nav.js', async orig => ({ ...(await orig()), navToWorkout: vi.fn(), closeThenNav: vi.fn(close => close && close()) }))
vi.mock('../lib/gym-auto.js', () => ({ autoGymHere: vi.fn(() => Promise.resolve(false)) }))
const { default: QuickSession } = await import('./QuickSession.jsx')
const { beginQuickWorkout } = await import('../sheets.jsx')

const mounted = []
const render = el => {
  const host = document.createElement('div')
  document.body.appendChild(host)
  const root = createRoot(host)
  mounted.push(root)
  act(() => root.render(el))
  return host
}
const button = (host, text) => [...host.querySelectorAll('button')].find(b => b.textContent.trim() === text)
const S = () => useStore.getState().S
const rows = host => [...host.querySelectorAll('.qs-item')].map(r => r.querySelector('.tt').textContent + ' | ' + r.querySelector('.ss').textContent)

beforeEach(() => {
  globalThis.IS_REACT_ACT_ENVIRONMENT = true
  bindUI(useUI)
  useUI.setState({ sheets: [], toasts: [] })
  useStore.setState({ S: { ...structuredClone(DEF), unit: 'kg', weighIn: false, bodyweight: [{ d: '2026-11-01', w: 80 }], nutrition: { profile: { sex: 'male' } } }, user: null })
  document.body.innerHTML = ''
})
afterEach(() => { act(() => { mounted.splice(0).forEach(r => r.unmount()) }) })

describe('train today', () => {
  it('nothing can be planned until a region is picked', () => {
    const host = render(<QuickSession close={() => {}} />)
    expect(button(host, 'Plan my session').disabled).toBe(true)
    act(() => button(host, 'chest').click())
    expect(button(host, 'chest').getAttribute('aria-pressed')).toBe('true')
    expect(button(host, 'Plan my session').disabled).toBe(false)
    act(() => button(host, 'chest').click())
    expect(button(host, 'Plan my session').disabled).toBe(true)
  })

  it('regions and an effort give a session with sets, reps and weights from the body weight', () => {
    const host = render(<QuickSession close={() => {}} />)
    act(() => button(host, 'chest').click())
    act(() => button(host, 'arms').click())
    act(() => button(host, 'heavy').click())
    expect(host.textContent).toContain('A hard day: 4 sets')
    act(() => button(host, 'Plan my session').click())
    expect(host.querySelector('h3').textContent).toBe('Chest + Arms')
    expect(rows(host)).toHaveLength(6)
    expect(rows(host)[0]).toBe('barbell bench press | 4 × 8 · 27.5 kg · rest 120 s')
    expect(rows(host)[3]).toBe('dumbbell biceps curl | 3 × 12 · 5 kg in each hand · rest 75 s')
    expect(host.textContent).toMatch(/All equipment · Heavy · 6 exercises · about \d+ min · about \d+ kcal/)
    // Back to the choices and to a lighter day.
    act(() => button(host, 'Back').click())
    act(() => button(host, 'light').click())
    act(() => button(host, 'Plan my session').click())
    expect(rows(host)).toHaveLength(4)
    expect(rows(host)[0]).toBe('barbell bench press | 2 × 12 · 22.5 kg · rest 60 s')
  })

  it('an exercise can be taken out, and swapped for another of the same muscle with its own weight', () => {
    const host = render(<QuickSession close={() => {}} />)
    act(() => button(host, 'chest').click())
    act(() => button(host, 'Plan my session').click())
    const before = rows(host).length
    act(() => host.querySelector('[aria-label="Remove: dumbbell fly"]').click())
    expect(rows(host)).toHaveLength(before - 1)
    act(() => host.querySelector('[aria-label="Swap exercise: barbell bench press"]').click())
    const picker = useUI.getState().sheets.at(-1)
    expect(picker).toBeTruthy()
    // The picker hands back the exercise picked: the row takes it, at the day's effort.
    const pickerHost = render(picker.render(() => useUI.getState().closeSheet(picker.id)))
    expect(pickerHost.textContent).toContain('Swap exercise')
    const pick = [...pickerHost.querySelectorAll('.item')].find(r => /^dumbbell bench press/i.test(r.querySelector('.tt')?.textContent || ''))
    expect(pick, 'the same-muscle list offers the dumbbell bench press').toBeTruthy()
    act(() => (pick.querySelector('button[aria-label^="Swap exercise"]') || pick).click())
    expect(rows(host)[0]).toBe('dumbbell bench press | 3 × 10 · 10 kg in each hand · rest 75 s')
  })

  it('without a body weight it plans without weights and asks for one', () => {
    useStore.setState({ S: { ...S(), bodyweight: [] } })
    const host = render(<QuickSession close={() => {}} />)
    expect(host.textContent).toContain('Add your body weight and the weights are chosen for you.')
    act(() => button(host, 'chest').click())
    act(() => button(host, 'Plan my session').click())
    expect(rows(host)[0]).toBe('barbell bench press | 3 × 10 · rest 75 s')
  })

  it('starting it opens a session at the planned sets, reps and weights, whatever was lifted before', () => {
    useStore.setState({ S: { ...S(), workouts: [{ id: 'w0', d: '2026-10-01', entries: [{ id: '0294', target: { mode: 'reps' }, sets: [{ w: 14, r: 5, done: true }] }] }] } })
    const close = vi.fn()
    const host = render(<QuickSession close={close} />)
    act(() => button(host, 'arms').click())
    act(() => button(host, 'Plan my session').click())
    const planned = rows(host)[0]
    act(() => button(host, 'Start workout').click())
    const a = S().active
    expect(a).toBeTruthy()
    expect(a.name).toBe('Arms')
    expect(a.d).toBe(todayISO())
    expect(a.entries.map(e => e.id)).toContain('0294')
    const curl = a.entries.find(e => e.id === '0294')
    const work = curl.sets.filter(s => !s.warmup && s.phase !== 'warmup')
    expect(work).toHaveLength(3)
    expect(work.every(s => s.r === 12 && s.done === false)).toBe(true)
    // 14 × 5 logged: an estimated max of about 16, so 12 reps with 3 left is about 10: the plan's, not last time's 14.
    expect(planned).toContain(`${work[0].w} kg`)
    expect(work[0].w).toBeLessThan(14)
    expect(curl.target.restSec).toBe(60)
    expect(close).toHaveBeenCalled()
  })

  describe('for one of their gyms', () => {
    const home = { id: 'home', name: 'Home', equipment: ['dumbbell', 'body weight'], gearV: 0, dumbbells: { kg: { weights: [3, 6, 9], _ts: 1 } } }
    const club = { id: 'club', name: 'Club', equipment: ['barbell', 'dumbbell', 'cable', 'leverage machine', 'body weight', 'bench'], gearV: 0 }
    beforeEach(() => useStore.setState({ S: { ...S(), equipProfiles: [club, home], activeEquipId: 'club', equipFilterOn: true, dumbbells: { kg: { weights: [5, 10, 15, 20], _ts: 1 } } } }))

    it('opens on the active gym and plans with only what the gym picked has', () => {
      const host = render(<QuickSession close={() => {}} />)
      expect(button(host, 'Club').getAttribute('aria-pressed')).toBe('true')
      expect(host.textContent).not.toContain('Set up your gym')
      act(() => button(host, 'Home').click())
      expect(host.textContent).toContain('Only exercises Home has the equipment for, with its dumbbells and plates.')
      act(() => button(host, 'chest').click())
      act(() => button(host, 'Plan my session').click())
      expect(host.textContent).toMatch(/^Chest\s*Home · Medium/)
      expect(rows(host)[0]).toBe('dumbbell bench press | 3 × 10 · 9 kg in each hand · rest 75 s')
      expect(rows(host).join()).not.toMatch(/barbell|cable|lever/)
    })

    it('the swap list opens on that gym’s equipment', () => {
      const host = render(<QuickSession close={() => {}} />)
      act(() => button(host, 'Home').click())
      act(() => button(host, 'chest').click())
      act(() => button(host, 'Plan my session').click())
      act(() => host.querySelector('[aria-label="Swap exercise: dumbbell bench press"]').click())
      const picker = useUI.getState().sheets.at(-1)
      const list = render(picker.render(() => useUI.getState().closeSheet(picker.id)))
      const offered = [...list.querySelectorAll('.item .tt')].map(e => e.textContent)
      expect(offered.length).toBeGreaterThan(3)
      expect(offered.join('|')).not.toMatch(/barbell|cable |lever /)
      expect(S().activeEquipId).toBe('club')                    // looking does not switch the gym
    })

    it('starting there makes it the active gym; saving keeps the plan as a routine', () => {
      const host = render(<QuickSession close={() => {}} />)
      act(() => button(host, 'Home').click())
      act(() => button(host, 'arms').click())
      act(() => button(host, 'Plan my session').click())
      act(() => button(host, 'Save as a routine in my plan').click())
      const r = S().routines.at(-1)
      expect(r.name).toBe('Arms')
      expect(r.ex.length).toBe(rows(host).length)
      expect(button(host, 'Saved').disabled).toBe(true)
      act(() => button(host, 'Start workout').click())
      expect(S().active.name).toBe('Arms')
      expect(S().activeEquipId).toBe('home')
      expect(S().dumbbells.kg.weights).toEqual([3, 6, 9])
    })

    it('body weight only, and a way to set a gym up when there is none', () => {
      useStore.setState({ S: { ...S(), equipProfiles: [], activeEquipId: null, equipFilterOn: false } })
      const host = render(<QuickSession close={() => {}} />)
      expect(button(host, 'All equipment').getAttribute('aria-pressed')).toBe('true')
      expect(button(host, 'Set up your gym')).toBeTruthy()
      act(() => button(host, 'Body weight only').click())
      act(() => button(host, 'chest').click())
      act(() => button(host, 'Plan my session').click())
      expect(rows(host)[0]).toBe('push-up | 3 × 12 · rest 60 s')
    })
  })

  it('does not start over a running workout', () => {
    useStore.setState({ S: { ...S(), active: { id: 'a1', entries: [], start: 1 } } })
    beginQuickWorkout([{ id: '0025', cfg: { sets: 3, reps: 10, mode: 'reps' } }], 'Chest')
    expect(S().active.id).toBe('a1')
    expect(EXIDX['0025']).toBeTruthy()
  })
})
