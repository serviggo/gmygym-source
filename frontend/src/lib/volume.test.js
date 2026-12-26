import { describe, it, expect } from 'vitest'
import { volUnitOf, glassMlOf, volNumber, volText, mlFrom, smallVolText, volLabel } from './volume.js'

describe('volumes in the person’s unit', () => {
  it('litres by default, fluid ounces when chosen', () => {
    expect(volUnitOf({})).toBe('ml')
    expect(volText(2450, {})).toBe('2.5 l')
    expect(volLabel({ volUnit: 'oz' })).toBe('fl oz')
    expect(volText(2500, { volUnit: 'oz' })).toBe('85 fl oz')
    expect(smallVolText(250, {})).toBe('250 ml')
    expect(smallVolText(250, { volUnit: 'oz' })).toBe('8 fl oz')
  })
  it('a glass is 250 ml, or 8 fl oz', () => {
    expect(glassMlOf({})).toBe(250)
    expect(glassMlOf({ volUnit: 'oz' })).toBe(237)
  })
  it('reads a typed target back into millilitres', () => {
    expect(mlFrom(3.2, {})).toBe(3200)
    expect(mlFrom(100, { volUnit: 'oz' })).toBe(2957)
    expect(volNumber(2957, { volUnit: 'oz' })).toBe(100)
  })
})
