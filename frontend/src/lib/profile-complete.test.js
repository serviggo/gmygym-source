import { describe, it, expect } from 'vitest'
import { profileGaps, profileComplete, NEEDED } from './profile-complete.js'

const full = {
  nutrition: { profile: { sex: 'male', birthYear: 1990, heightCm: 180 } },
  coach: { profile: { goal: 'shape', experience: 'new', daysPerWeek: 3, sessionMin: 45 }, consent: { agreedAt: '2026-11-12T10:00:00Z', version: 2 } },
}
describe('a complete profile', () => {
  it('is everything NEEDED, and nothing more', () => {
    expect(profileGaps(full, 2)).toEqual([])
    expect(profileComplete(full, 2)).toBe(true)
    expect(profileGaps({}, 2)).toEqual(NEEDED)
  })
  it('names what is missing, an old consent included', () => {
    const S = { ...full, nutrition: { profile: { sex: 'male', heightCm: 90 } }, coach: { ...full.coach, consent: { agreedAt: 'x', version: 1 } } }
    expect(profileGaps(S, 2)).toEqual(['birthYear', 'heightCm', 'consent'])
    expect(profileGaps(S)).toEqual(['birthYear', 'heightCm'])
    expect(profileGaps(S, 2, 'coach')).toEqual(['consent'])
    expect(profileGaps({ ...S, coach: full.coach }, 2, 'coach')).toEqual([])
    expect(profileGaps(S, 2, 'nutrition')).toEqual(['birthYear', 'heightCm', 'consent'])
  })
})
