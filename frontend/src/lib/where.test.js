import { describe, it, expect, vi } from 'vitest'

vi.mock('./mobile.js', () => ({ MOBILE: false }))
const gym = vi.hoisted(() => ({ perm: null, asked: 0, pos: null }))
vi.mock('./gym-reminder.js', () => ({
  gymPermissions: async () => gym.perm,
  askForegroundLocation: async () => { gym.asked++; return { location: 'granted' } },
  currentPosition: async () => gym.pos,
}))
import { whereNow } from './where.js'

const browser = (state, answer) => ({
  permissions: { query: async () => ({ state }) },
  geolocation: { getCurrentPosition: (ok, fail) => (answer ? ok({ coords: answer }) : fail(new Error('denied'))) },
})

describe('whereNow in a browser', () => {
  it('answers with the place', async () => {
    expect(await whereNow({ nav: browser('prompt', { latitude: 41, longitude: 29 }) })).toEqual({ lat: 41, lng: 29 })
  })
  it('does not ask on its own: only where it was allowed before', async () => {
    const nav = browser('prompt', { latitude: 41, longitude: 29 })
    const spy = vi.spyOn(nav.geolocation, 'getCurrentPosition')
    expect(await whereNow({ ask: false, nav })).toBe(null)
    expect(spy).not.toHaveBeenCalled()
    expect(await whereNow({ ask: false, nav: browser('granted', { latitude: 41, longitude: 29 }) })).toEqual({ lat: 41, lng: 29 })
  })
  it('is null when refused, when there is no such thing, or when the answer is no place', async () => {
    expect(await whereNow({ nav: browser('denied', null) })).toBe(null)
    expect(await whereNow({ nav: {} })).toBe(null)
    expect(await whereNow({ nav: browser('granted', { latitude: 999, longitude: 0 }) })).toBe(null)
  })
})

describe('whereNow in the phone app', () => {
  it('uses the permission the app has, asking only when told to', async () => {
    gym.perm = { location: 'prompt' }; gym.pos = { lat: 40, lng: 30 }; gym.asked = 0
    expect(await whereNow({ mobile: true, ask: false })).toBe(null)
    expect(gym.asked).toBe(0)
    expect(await whereNow({ mobile: true })).toEqual({ lat: 40, lng: 30 })
    expect(gym.asked).toBe(1)
  })
  it('is null when the phone finds nothing', async () => {
    gym.perm = { location: 'granted' }; gym.pos = null
    expect(await whereNow({ mobile: true })).toBe(null)
  })
})
