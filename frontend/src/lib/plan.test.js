import { describe, it, expect } from 'vitest'
import { gymLimit, ownGyms, canAddGym, coachIsPaidOnly } from './plan.js'

const mine = id => ({ id, name: id, equipment: [] })
const joined = id => ({ id, name: id, equipment: [], shared: { id: 'gym_' + id, role: 'member', rev: 1 } })
const shared = id => ({ id, name: id, equipment: [], shared: { id: 'gym_' + id, role: 'owner', rev: 1, visibility: 'public' } })

describe('the plan', () => {
  it('limits nothing where the server names no plan', () => {
    expect(gymLimit(null)).toBeNull()
    expect(gymLimit({ plan: { tier: 'paid', gyms: null } })).toBeNull()
    expect(canAddGym({ equipProfiles: [mine('a'), mine('b'), mine('c')] }, {})).toBe(true)
  })
  it('counts the gyms set up here, shared or not, and never the joined ones', () => {
    const S = { equipProfiles: [mine('a'), shared('b'), joined('c'), joined('d')] }
    expect(ownGyms(S)).toBe(2)
    expect(canAddGym(S, { plan: { tier: 'free', gyms: 2 } })).toBe(false)
    expect(canAddGym({ equipProfiles: [mine('a'), joined('c'), joined('d'), joined('e')] }, { plan: { tier: 'free', gyms: 2 } })).toBe(true)
    expect(ownGyms({})).toBe(0)
  })
  it('knows a Coach the plan does not include', () => {
    expect(coachIsPaidOnly({ coach: { enabled: false, paidOnly: true } })).toBe(true)
    expect(coachIsPaidOnly({ coach: { enabled: true } })).toBe(false)
    expect(coachIsPaidOnly({})).toBe(false)
  })
})
