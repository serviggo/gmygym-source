// @vitest-environment happy-dom
// A session fitted to where it is trained (afitapp): the pinned gym the phone is at becomes the
// active one, what it cannot do is swapped for what works the same muscle, and a muscle group far
// behind this week gets one exercise. When the phone cannot tell, the place is asked.
import { act } from 'react'
import { beforeEach, describe, expect, it } from 'vitest'
import { beginWorkout, fitSessionToPlace } from './sheets.jsx'
import { EXDB } from './lib/exercises.js'
import { DEF, useStore } from './store/useStore.js'
import { useUI } from './store/useUI.js'
import { groupOf } from './lib/week-targets.js'

const clone = v => JSON.parse(JSON.stringify(v))
const bench = EXDB.find(e => e.eq === 'barbell' && e.bp === 'chest' && e.tg === 'pectorals')
const home = { id: 'home', name: 'Home', equipment: ['body weight'], accV: 2, gearV: 1, kind: 'home', place: { lat: 41, lng: 29, address: '' } }
const club = { id: 'club', name: 'Club', equipment: ['barbell', 'flat bench', 'bench', 'dumbbell'], accV: 2, gearV: 1, place: { lat: 41.2, lng: 29, address: '' } }

function install(gyms, active = 'club') {
  const S = clone(DEF)
  S.routines = [{ id: 'push', name: 'Push', prog: 'off', ex: [{ id: bench.id, sets: 3, reps: 8, weight: 60 }] }]
  S.equipProfiles = gyms
  S.activeEquipId = active
  S.coach = { profile: { goal: 'general', experience: 'new' } }
  S.workouts = []
  useStore.setState({ S, user: null })
}
const run = async where => { act(() => beginWorkout(['push'], null)); await act(async () => { await fitSessionToPlace({ where: async () => where }) }) }

beforeEach(() => { localStorage.clear(); useUI.setState({ sheets: [] }) })

describe('fitting a session to the place', () => {
  it('at the pinned home gym: switches to it and swaps the barbell press for a bodyweight chest exercise', async () => {
    install([home, club])
    await run({ lat: 41.0005, lng: 29 })
    const st = useStore.getState().S
    expect(st.activeEquipId).toBe('home')
    const first = EXDB.find(e => e.id === st.active.entries[0].id)
    expect(first.id).not.toBe(bench.id)
    expect(first.eq).toBe('body weight')
    expect(groupOf(first)).toBe('chest')
  })
  it('at the club that has a barbell: keeps the plan as it is, and adds one exercise for a group far behind', async () => {
    install([home, club], 'home')
    await run({ lat: 41.2001, lng: 29 })
    const st = useStore.getState().S
    expect(st.activeEquipId).toBe('club')
    expect(st.active.entries[0].id).toBe(bench.id)
    expect(st.active.entries).toHaveLength(2)
    expect(groupOf(EXDB.find(e => e.id === st.active.entries[1].id))).not.toBe('chest')
  })
  it('nowhere it knows: asks, and "Somewhere else" fits the session to body weight', async () => {
    install([home, club])
    act(() => beginWorkout(['push'], null))
    let done
    const p = act(async () => { done = fitSessionToPlace({ where: async () => ({ lat: 10, lng: 10 }) }); await new Promise(r => setTimeout(r, 0)) })
    await p
    // beginWorkout asked on its own too (the test has no location): the question is the last sheet.
    expect(useUI.getState().sheets.length).toBeGreaterThan(0)
    const { createRoot } = await import('react-dom/client')
    // Answer every question open (beginWorkout's own and this one) with "Somewhere else".
    for (const sheet of [...useUI.getState().sheets]) {
      const host = document.createElement('div'); document.body.appendChild(host)
      const root = createRoot(host)
      await act(async () => { root.render(sheet.render(() => useUI.getState().closeSheet(sheet.id))) })
      const row = [...host.querySelectorAll('.lrow')].find(r => r.textContent.includes('Somewhere else'))
      await act(async () => { row.click() })
      act(() => root.unmount()); host.remove()
    }
    await act(async () => { await done })
    const first = EXDB.find(e => e.id === useStore.getState().S.active.entries[0].id)
    expect(first.eq).toBe('body weight')
  })
})
