import { describe, expect, it } from 'vitest'
import { MUSCLES } from './muscles.js'
import { REGION_MUSCLES, regionOfMuscle, muscleChip, bodyPartChip } from './body-regions.js'
import { nearestPlace, placeOfGym } from './quick-session.js'

describe('body regions', () => {
  it('gives every muscle of the map exactly one region', () => {
    const all = Object.values(REGION_MUSCLES).flat()
    expect([...all].sort()).toEqual([...MUSCLES].sort())
    for (const m of MUSCLES) expect(regionOfMuscle(m)).toBeTruthy()
  })
  it('colours a chip by region, and leaves what is no region alone', () => {
    expect(muscleChip('biceps')).toBe(' rg rg-arms')
    expect(bodyPartChip('upper legs')).toBe(' rg rg-legs')
    expect(bodyPartChip('cardio')).toBe('')
  })
})

describe('the gym chosen by location', () => {
  const S = { equipProfiles: [
    { id: 'far', name: 'Far', equipment: [], place: { lat: 39.92, lng: 32.85 } },
    { id: 'nopin', name: 'No pin', equipment: [] },
    { id: 'near', name: 'Near', equipment: [], place: { lat: 41.05, lng: 29.01 } },
  ] }
  it('is the nearest pinned gym', () => expect(nearestPlace(S, { lat: 41.04, lng: 29 })).toBe(placeOfGym('near')))
  it('is none when every gym is far away, or the place is unknown', () => {
    expect(nearestPlace(S, { lat: 52.5, lng: 13.4 })).toBeNull()
    expect(nearestPlace(S, null)).toBeNull()
  })
})
