import { describe, it, expect } from 'vitest'
import { gearCounts, totals, draftOf, withCount, withInv, withBandLevels, applyDraft, pictureOf, gearSrc, MAX_COUNT, SIZED } from './gym-design.js'
import { GEAR, GEAR_ALIASES, GEAR_V, gearIdOf } from './gear.js'
import { ACC_V } from './equipment.js'
import { withDumbbells, dumbbellsOf } from './dumbbells.js'
import { withPlatePairs, pairsOf } from './plates.js'
import { syncGymInventory } from './gym-inventory.js'

const gym = (over = {}) => ({ id: 'g1', name: 'Garage', equipment: ['dumbbell', 'flat bench', 'bench', 'treadmill'], accV: ACC_V, gearV: GEAR_V, ...over })

describe('how many of each piece', () => {
  it('counts one of every piece a gym has, more where it says so', () => {
    expect(gearCounts(gym({ gearQty: { treadmill: 6, 'flat bench': 0, barbell: 4 } }))).toEqual({ dumbbell: 1, 'flat bench': 1, treadmill: 6 })
    expect(gearCounts(null)).toEqual({})
  })
  it('adds up the kinds and the pieces', () => {
    expect(totals({ dumbbell: 1, treadmill: 6, band: 0 })).toEqual({ kinds: 2, pieces: 7 })
  })
  it('keeps a count between none and the most', () => {
    const d = draftOf({}, gym())
    expect(withCount(d, 'treadmill', 500).counts.treadmill).toBe(MAX_COUNT)
    expect('treadmill' in withCount(d, 'treadmill', 0).counts).toBe(false)
    expect(d.counts.treadmill).toBe(1)
  })
})

describe('saving a designed gym', () => {
  it('makes a new gym with its gear, its counts and what a bench stands for, active when it is the first', () => {
    const S = { unit: 'kg', equipProfiles: [], activeEquipId: null }
    let d = { ...draftOf(S, null), name: '  Iron Yard ' }
    d = withCount(withCount(withCount(d, 'treadmill', 6), 'incline bench', 2), 'barbell', 1)
    const id = applyDraft(S, null, d)
    const p = S.equipProfiles[0]
    expect(p.id).toBe(id)
    expect(S.activeEquipId).toBe(id)
    expect(p.name).toBe('Iron Yard')
    expect(p.equipment).toEqual(['barbell', 'incline bench', 'treadmill', 'bench'])
    expect(p.gearQty).toEqual({ treadmill: 6, 'incline bench': 2 })
    expect(p.gearV).toBe(GEAR_V)
  })
  it('writes nothing without a name, or for a gym that is gone', () => {
    const S = { unit: 'kg', equipProfiles: [gym()], activeEquipId: 'g1' }
    expect(applyDraft(S, null, { ...draftOf(S, null), name: '  ' })).toBeNull()
    expect(applyDraft(S, 'nope', { ...draftOf(S, null), name: 'X' })).toBeNull()
    expect(S.equipProfiles).toHaveLength(1)
  })
  it('drops the counts of a gym that has one of everything again', () => {
    const S = { unit: 'kg', equipProfiles: [gym({ gearQty: { treadmill: 6 } })], activeEquipId: 'g1' }
    applyDraft(S, 'g1', withCount(draftOf(S, S.equipProfiles[0]), 'treadmill', 1))
    expect('gearQty' in S.equipProfiles[0]).toBe(false)
    expect(S.equipProfiles[0].equipment).toContain('treadmill')
  })
  it('puts the sizes of the active gym into the lists in use, and leaves them alone when untouched', () => {
    const S = { unit: 'kg', equipProfiles: [gym()], activeEquipId: 'g1', dumbbells: { kg: { weights: [5], _ts: 1 } }, plates: {} }
    let d = draftOf(S, S.equipProfiles[0])
    applyDraft(S, 'g1', d)
    expect(S.dumbbells).toEqual({ kg: { weights: [5], _ts: 1 } })
    d = withInv(d, 'dumbbells', withDumbbells({ unit: 'kg', dumbbells: d.inv.dumbbells }, [10, 20], 9))
    d = withInv(d, 'plates', withPlatePairs({ unit: 'kg', plates: d.inv.plates }, 20, 2, 9))
    applyDraft(S, 'g1', d)
    expect(dumbbellsOf(S)).toEqual([10, 20])
    expect(pairsOf(S, 20)).toBe(2)
    expect('dumbbells' in S.equipProfiles[0]).toBe(false)
  })
  it('keeps the sizes of another gym with that gym, and they survive the inventory sync', () => {
    const S = { unit: 'kg', activeEquipId: 'g1', invGym: 'g1', dumbbells: { kg: { weights: [5], _ts: 1 } }, plates: {}, stackWeights: {},
      equipProfiles: [gym({ dumbbells: { kg: { weights: [5], _ts: 1 } }, plates: {}, stackWeights: {} }), gym({ id: 'g2', name: 'Club', dumbbells: { kg: { weights: [30], _ts: 2 } }, plates: {}, stackWeights: {} })] }
    const before = JSON.parse(JSON.stringify(S))
    let d = draftOf(S, S.equipProfiles[1])
    expect(dumbbellsOf({ unit: 'kg', ...d.inv })).toEqual([30])
    d = withInv(d, 'dumbbells', withDumbbells({ unit: 'kg', dumbbells: d.inv.dumbbells }, [30, 40], 9))
    applyDraft(S, 'g2', d)
    syncGymInventory(S, before)
    expect(S.equipProfiles[1].dumbbells.kg.weights).toEqual([30, 40])
    expect(dumbbellsOf(S)).toEqual([5])
  })
})

describe('the strengths of a gym’s bands', () => {
  const withBand = (over = {}) => gym({ equipment: ['band', 'resistance band', 'dumbbell'], ...over })
  it('are read into the draft, clean, and empty for a gym that never said', () => {
    expect(draftOf({}, withBand({ bands: { band: { heavy: 'purple', light: 'red', ultra: 'blue' }, dumbbell: { heavy: 'blue' } } })).bands).toEqual({ band: { light: 'red', heavy: 'purple' } })
    // A list, as the first version kept it: those strengths in their usual colours.
    expect(draftOf({}, withBand({ bands: { band: ['heavy', 'light'] } })).bands).toEqual({ band: { light: 'red', heavy: 'blue' } })
    expect(draftOf({}, withBand()).bands).toEqual({})
    expect(draftOf({}, null).bands).toEqual({})
  })
  it('are set one kind at a time, on a new draft', () => {
    const d = draftOf({}, withBand({ bands: { band: { light: 'pink' } } }))
    const next = withBandLevels(d, 'resistance band', { xheavy: 'black', medium: 'blue' })
    expect(next.bands).toEqual({ band: { light: 'pink' }, 'resistance band': { medium: 'blue', xheavy: 'black' } })
    expect(d.bands).toEqual({ band: { light: 'pink' } })
  })
  it('are saved with the gym, as a field of its profile', () => {
    const S = { unit: 'kg', activeEquipId: 'g1', equipProfiles: [withBand()] }
    applyDraft(S, 'g1', withBandLevels(draftOf(S, S.equipProfiles[0]), 'band', { medium: 'blue', xlight: 'yellow' }))
    expect(S.equipProfiles[0].bands).toEqual({ band: { xlight: 'yellow', medium: 'blue' } })
    expect('bands' in S).toBe(false)   // nothing at the top level: the list has no older home
  })
  it('go with the band: taking the band out of the gym takes its strengths along', () => {
    const S = { unit: 'kg', activeEquipId: 'g1', equipProfiles: [withBand({ bands: { band: { light: 'red' }, 'resistance band': { heavy: 'purple' } } })] }
    applyDraft(S, 'g1', withCount(draftOf(S, S.equipProfiles[0]), 'band', 0))
    expect(S.equipProfiles[0].equipment).not.toContain('band')
    expect(S.equipProfiles[0].bands).toEqual({ 'resistance band': { heavy: 'purple' } })
    applyDraft(S, 'g1', withCount(draftOf(S, S.equipProfiles[0]), 'resistance band', 0))
    expect('bands' in S.equipProfiles[0]).toBe(false)
  })
  it('leave a gym that lists none saying nothing', () => {
    const S = { unit: 'kg', activeEquipId: 'g1', equipProfiles: [withBand({ bands: { band: ['light'] } })] }
    applyDraft(S, 'g1', withBandLevels(draftOf(S, S.equipProfiles[0]), 'band', {}))
    expect('bands' in S.equipProfiles[0]).toBe(false)
    expect(S.equipProfiles[0].equipment).toContain('band')   // still has bands, of any strength
  })
  it('come with a new gym too', () => {
    const S = { unit: 'kg', equipProfiles: [], activeEquipId: null }
    let d = { ...draftOf(S, null), name: 'Loft' }
    d = withBandLevels(withCount(d, 'resistance band', 1), 'resistance band', { light: 'red', heavy: 'blue' })
    const id = applyDraft(S, null, d)
    expect(S.equipProfiles.find(p => p.id === id).bands).toEqual({ 'resistance band': { light: 'red', heavy: 'blue' } })
  })
})

describe('the ankle weights of a gym', () => {
  const withAnkles = (over = {}) => gym({ equipment: ['ankle weight'], ...over })
  it('open a list of weights like the dumbbells do', () => {
    expect(SIZED['ankle weight']).toBe('ankleWeights')
  })
  it('are read into the draft, clean, and empty for a gym that never said', () => {
    expect(draftOf({}, withAnkles({ ankleWeights: { kg: [2, 1, -3], lb: ['x'] } })).ankle).toEqual({ kg: [1, 2] })
    expect(draftOf({}, withAnkles()).ankle).toEqual({})
  })
  it('are saved with the gym, and go when the piece goes', () => {
    const S = { unit: 'kg', activeEquipId: 'g1', equipProfiles: [withAnkles()] }
    applyDraft(S, 'g1', { ...draftOf(S, S.equipProfiles[0]), ankle: { kg: [1, 2], lb: [5] } })
    expect(S.equipProfiles[0].ankleWeights).toEqual({ kg: [1, 2], lb: [5] })
    expect('ankleWeights' in S).toBe(false)
    applyDraft(S, 'g1', withCount(draftOf(S, S.equipProfiles[0]), 'ankle weight', 0))
    expect('ankleWeights' in S.equipProfiles[0]).toBe(false)
  })
})

describe('the pictures', () => {
  const table = { dumbbell: { file: 'dumbbell@10-aa', sizes: { 5: 'dumbbell@5-bb', 10: 'dumbbell@10-aa', 20: 'dumbbell@20-cc' } }, 'flat bench': { file: 'flat-bench-dd' } }
  it('shows a piece by its picture, and nothing for one that has none', () => {
    expect(pictureOf('flat bench', null, 'kg', table)).toBe('flat-bench-dd')
    expect(pictureOf('tire', null, 'kg', table)).toBeNull()
    expect(pictureOf('toString', null, 'kg', table)).toBeNull()
  })
  it('shows a weight by the nearest size that was drawn, in either unit', () => {
    expect(pictureOf('dumbbell', 22.5, 'kg', table)).toBe('dumbbell@20-cc')
    expect(pictureOf('dumbbell', 12, 'lb', table)).toBe('dumbbell@5-bb')
    expect(pictureOf('dumbbell', null, 'kg', table)).toBe('dumbbell@10-aa')
    expect(pictureOf('flat bench', 10, 'kg', table)).toBe('flat-bench-dd')
  })
  it('shows a band by the picture of its strength, and by its own until that one is drawn', () => {
    const bands = { band: { file: 'band-aa', sizes: { light: 'band@light-bb' } }, 'resistance band': { file: 'resistance-band-cc' } }
    expect(pictureOf('band', 'light', 'kg', bands)).toBe('band@light-bb')
    expect(pictureOf('band', 'heavy', 'kg', bands)).toBe('band-aa')
    expect(pictureOf('band', 'toString', 'kg', bands)).toBe('band-aa')
    expect(pictureOf('resistance band', 'light', 'kg', bands)).toBe('resistance-band-cc')
    expect(pictureOf('tire', 'light', 'kg', bands)).toBeNull()
  })
  it('serves them from the own-media folder', () => {
    expect(gearSrc('dumbbell@10-aa')).toBe('exercise-media/own/gear/dumbbell%4010-aa.webp')
    expect(gearSrc(null)).toBeNull()
  })
})

describe('the checklist the designer shows', () => {
  it('has the sized pieces on it', () => {
    for (const id of Object.keys(SIZED)) expect(GEAR).toContain(id)
  })
  it('counts a mat without any exercise ever asking for one', () => {
    expect(GEAR).toContain('exercise mat')
    expect(gearIdOf('exercise mat')).toBeNull()
    expect(gearIdOf('mat')).toBeNull()
    // No other piece of the checklist is also a name the table sends elsewhere.
    expect(GEAR.filter(id => Object.hasOwn(GEAR_ALIASES, id))).toEqual(['exercise mat'])
  })
})
