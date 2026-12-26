import { describe, it, expect } from 'vitest'
import { ANKLE, ANKLE_PRESETS, cleanList, cleanAnkle, ankleOf, withAnkle, ankleChoices } from './ankle-weights.js'
import { GEAR, gearIdOf, gearAvailable } from './gear.js'
import { ANKLE as API_ANKLE, cleanInventory } from '../../../api/gyms.js'

describe('ankle weights', () => {
  it('are a piece of the checklist of their own, and what the details call them', () => {
    expect(GEAR).toContain(ANKLE)
    expect(API_ANKLE).toBe(ANKLE)
    expect(gearIdOf('ankle weights')).toBe(ANKLE)
    expect(gearIdOf('Ankle Weight')).toBe(ANKLE)
  })
  it('are covered by the older "weighted" tick, but do not stand in for a vest', () => {
    expect(gearAvailable(['weighted'], [ANKLE])).toBe(true)
    expect(gearAvailable([ANKLE], ['weighted'])).toBe(false)
  })
  it('offer the usual weights, lightest first', () => {
    for (const u of ['kg', 'lb']) expect(ANKLE_PRESETS[u]).toEqual([...ANKLE_PRESETS[u]].sort((a, b) => a - b))
    expect(ankleChoices('kg')).toEqual(ANKLE_PRESETS.kg)
    expect(ankleChoices('kg', [7, 1])).toEqual([...ANKLE_PRESETS.kg, 7])
    expect(ankleChoices('lb')).toEqual(ANKLE_PRESETS.lb)
  })
})

describe('cleanList and cleanAnkle', () => {
  it('keep positive weights a cuff can be, each once, lightest first', () => {
    expect(cleanList([2, '1', 1, 0.5, -1, 0, 30, 'x', null, 1.0004], 'kg')).toEqual([0.5, 1, 2])
    expect(cleanList([50, 60], 'lb')).toEqual([50])
    for (const junk of [undefined, null, 'x', 3, {}]) expect(cleanList(junk)).toEqual([])
  })
  it('keep a list per unit, and say nothing when there is none', () => {
    expect(cleanAnkle({ kg: [2, 1], lb: [5], g: [100] })).toEqual({ kg: [1, 2], lb: [5] })
    for (const v of [undefined, null, {}, [], { kg: [] }, { kg: [0] }, 'kg']) expect(cleanAnkle(v)).toBe(null)
  })
})

describe('ankleOf and withAnkle', () => {
  it('read the list in the unit asked, else the other one as it was ticked', () => {
    expect(ankleOf({ kg: [1, 2] }, 'kg')).toEqual(['kg', [1, 2]])
    expect(ankleOf({ kg: [1, 2] }, 'lb')).toEqual(['kg', [1, 2]])
    expect(ankleOf({ kg: [1, 2] }, 'lb', false)).toEqual(['lb', []])
    expect(ankleOf(null, 'lb')).toEqual(['lb', []])
  })
  it('replace one unit and leave the other', () => {
    const m = { kg: [1], lb: [5] }
    expect(withAnkle(m, 'kg', [3, 2])).toEqual({ kg: [2, 3], lb: [5] })
    expect(withAnkle(m, 'lb', [])).toEqual({ kg: [1] })
    expect(withAnkle(null, 'kg', [])).toEqual({})
    expect(m).toEqual({ kg: [1], lb: [5] })
  })
})

describe('the server keeps the same', () => {
  it('in a shared gym\'s inventory', () => {
    expect(cleanInventory({ ankle: { kg: [2, '1', 1, 30, -1], lb: [], st: [1] } })).toEqual({ ankle: { kg: [1, 2] } })
    expect(cleanInventory({ ankle: 'heavy' })).toEqual({})
  })
})
