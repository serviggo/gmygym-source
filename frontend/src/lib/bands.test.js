import { describe, it, expect } from 'vitest'
import {
  BAND_KINDS, BAND_LEVELS, BAND_LEVEL_IDS, BAND_COLORS, BAND_COLOR_IDS, isBandKind, bandLabel, colorLabel, defaultColor, colorHex,
  cleanLevels, cleanBands, bandsOf, withBands, toggleLevel, withColor,
} from './bands.js'
import { GEAR } from './gear.js'
import { BAND_KINDS as API_KINDS, BAND_LEVELS as API_LEVELS, BAND_COLORS as API_COLORS, cleanInventory } from '../../../api/gyms.js'

describe('the ladder', () => {
  it('has five strengths, lightest first', () => {
    expect(BAND_LEVEL_IDS).toEqual(['xlight', 'light', 'medium', 'heavy', 'xheavy'])
  })
  it('names each strength, and nothing else', () => {
    expect(BAND_LEVEL_IDS.map(bandLabel)).toEqual(['Extra light band', 'Light band', 'Medium band', 'Heavy band', 'Extra heavy band'])
    expect(bandLabel('ultra')).toBe('')
    expect(bandLabel('constructor')).toBe('')
  })
  it('is for the two bands of the gear checklist', () => {
    expect(BAND_KINDS).toEqual(['band', 'resistance band'])
    for (const kind of BAND_KINDS) expect(GEAR).toContain(kind)
    expect(isBandKind('band')).toBe(true)
    expect(isBandKind('dumbbell')).toBe(false)
  })
})

describe('the colours', () => {
  it('are the ones bands are sold in, purple among them, each drawn differently', () => {
    expect(BAND_COLOR_IDS).toEqual(['yellow', 'orange', 'red', 'pink', 'purple', 'blue', 'green', 'black'])
    expect(new Set(BAND_COLORS.map(c => c.hex)).size).toBe(BAND_COLORS.length)
    for (const c of BAND_COLORS) expect(c.hex).toMatch(/^#[0-9a-f]{6}$/)
    expect(colorHex('purple')).toBe('#9c36b5')
    expect(colorHex('mauve')).toBe(null)
  })
  it('have a name each', () => {
    expect(BAND_COLOR_IDS.map(colorLabel)).toEqual(['Yellow', 'Orange', 'Red', 'Pink', 'Purple', 'Blue', 'Green', 'Black'])
    expect(colorLabel('toString')).toBe('')
  })
  it('give every strength a usual colour to start from, each a different one', () => {
    const usual = BAND_LEVEL_IDS.map(defaultColor)
    expect(usual).toEqual(['yellow', 'red', 'green', 'blue', 'black'])
    for (const c of usual) expect(BAND_COLOR_IDS).toContain(c)
    expect(defaultColor('ultra')).toBe(null)
  })
})

describe('cleanLevels', () => {
  it('keeps the strengths the ladder has, lightest first, each with its colour', () => {
    expect(cleanLevels({ heavy: 'purple', xlight: 'yellow', medium: 'blue' })).toEqual({ xlight: 'yellow', medium: 'blue', heavy: 'purple' })
    expect(Object.keys(cleanLevels({ heavy: 'purple', medium: 'blue' }))).toEqual(['medium', 'heavy'])
  })
  it('gives a strength its usual colour when none is given, or one bands do not come in', () => {
    expect(cleanLevels({ medium: 'mauve', heavy: null, light: 7, xheavy: 'toString' })).toEqual({ light: 'red', medium: 'green', heavy: 'blue', xheavy: 'black' })
  })
  it('reads a plain list of strengths, as first stored, in their usual colours', () => {
    expect(cleanLevels(['heavy', 'xlight', 'heavy', 'ultra', 7])).toEqual({ xlight: 'yellow', heavy: 'blue' })
  })
  it('drops what it does not know and takes anything for a map', () => {
    expect(cleanLevels({ ultra: 'blue', toString: 'blue', __proto__: { light: 'red' } })).toEqual({})
    for (const junk of [undefined, null, 'heavy', 3, []]) expect(cleanLevels(junk)).toEqual({})
  })
})

describe('cleanBands', () => {
  it('keeps the two kinds and their strengths', () => {
    expect(cleanBands({ band: { medium: 'blue', heavy: 'purple' }, 'resistance band': ['heavy'] }))
      .toEqual({ band: { medium: 'blue', heavy: 'purple' }, 'resistance band': { heavy: 'blue' } })
  })
  it('leaves out a kind that names nothing, and anything that is not a band', () => {
    expect(cleanBands({ band: {}, 'resistance band': { heavy: 'pink' }, dumbbell: { heavy: 'pink' }, __proto__: { band: { light: 'red' } } })).toEqual({ 'resistance band': { heavy: 'pink' } })
  })
  it('is null when nothing is said', () => {
    for (const v of [undefined, null, {}, [], 'band', { band: [] }, { band: {} }, { band: { ultra: 'blue' } }]) expect(cleanBands(v)).toBe(null)
  })
})

describe('a gym’s bands', () => {
  const gym = { bands: { band: { medium: 'blue', xlight: 'yellow' } } }
  it('are read per kind', () => {
    expect(bandsOf(gym, 'band')).toEqual({ xlight: 'yellow', medium: 'blue' })
    expect(bandsOf(gym, 'resistance band')).toEqual({})
    expect(bandsOf(gym, 'dumbbell')).toEqual({})
    expect(bandsOf(null, 'band')).toEqual({})
    expect(bandsOf({ bands: 'medium' }, 'band')).toEqual({})
  })
  it('are replaced one kind at a time, the other left as it was', () => {
    expect(withBands(gym.bands, 'resistance band', { heavy: 'purple' })).toEqual({ band: { xlight: 'yellow', medium: 'blue' }, 'resistance band': { heavy: 'purple' } })
    expect(withBands(gym.bands, 'band', { heavy: 'purple' })).toEqual({ band: { heavy: 'purple' } })
    expect(gym.bands).toEqual({ band: { medium: 'blue', xlight: 'yellow' } })   // not touched
  })
  it('go back to saying nothing when the last strength is taken out', () => {
    expect(withBands(gym.bands, 'band', {})).toEqual({})
    expect(withBands(undefined, 'band', {})).toEqual({})
    expect(withBands(gym.bands, 'dumbbell', { heavy: 'blue' })).toEqual({ band: { xlight: 'yellow', medium: 'blue' } })
  })
})

describe('toggleLevel', () => {
  it('adds a strength that was not there, in its usual colour and in its place on the ladder', () => {
    expect(toggleLevel({ heavy: 'purple' }, 'light')).toEqual({ light: 'red', heavy: 'purple' })
    expect(Object.keys(toggleLevel({ heavy: 'purple' }, 'light'))).toEqual(['light', 'heavy'])
    expect(toggleLevel({}, 'medium')).toEqual({ medium: 'green' })
  })
  it('takes out one that was, whatever its colour', () => {
    expect(toggleLevel({ light: 'pink', heavy: 'purple' }, 'light')).toEqual({ heavy: 'purple' })
    expect(toggleLevel({ light: 'pink' }, 'light')).toEqual({})
  })
  it('does nothing with a strength the ladder does not have, and changes no map it is given', () => {
    const have = { light: 'pink' }
    expect(toggleLevel(have, 'ultra')).toEqual({ light: 'pink' })
    toggleLevel(have, 'heavy'); toggleLevel(have, 'light')
    expect(have).toEqual({ light: 'pink' })
  })
})

describe('withColor', () => {
  it('sets the colour of a strength the gym has: a medium band in blue, a heavy one in purple', () => {
    let have = toggleLevel(toggleLevel({}, 'medium'), 'heavy')
    have = withColor(withColor(have, 'medium', 'blue'), 'heavy', 'purple')
    expect(have).toEqual({ medium: 'blue', heavy: 'purple' })
  })
  it('changes nothing for a strength the gym does not have, or a colour bands do not come in', () => {
    expect(withColor({ medium: 'green' }, 'heavy', 'purple')).toEqual({ medium: 'green' })
    expect(withColor({ medium: 'green' }, 'medium', 'mauve')).toEqual({ medium: 'green' })
    expect(withColor({ medium: 'green' }, 'medium', 'constructor')).toEqual({ medium: 'green' })
  })
})

// api/gyms.js cannot import this file (the API image has no frontend), so it keeps the ladder by hand.
describe('the server’s copy of the ladder', () => {
  it('is the same kinds, the same strengths with the same usual colours, and the same colours', () => {
    expect(API_KINDS).toEqual(BAND_KINDS)
    expect(API_LEVELS).toEqual(Object.fromEntries(BAND_LEVELS.map(l => [l.id, l.color])))
    expect(Object.keys(API_LEVELS)).toEqual(BAND_LEVEL_IDS)
    expect(API_COLORS).toEqual(BAND_COLOR_IDS)
  })
  it('keeps of a shared gym’s bands exactly what cleanBands keeps', () => {
    for (const bands of [
      { band: { heavy: 'purple', light: 'mauve', ultra: 'blue' }, 'resistance band': {} },
      { 'resistance band': { xheavy: 'black', xlight: 'pink' }, dumbbell: { light: 'red' } },
      { band: ['heavy', 'light', 'ultra'] }, { band: 'heavy' }, { band: { medium: 7 } }, null,
    ]) {
      expect(cleanInventory({ bands }).bands ?? null).toEqual(cleanBands(bands))
    }
  })
})
