import { describe, it, expect } from 'vitest'
import { sparkPath, trendOf } from './spark.js'

describe('the dashboard strip’s little line', () => {
  it('runs left to right, the highest value at the top', () => {
    expect(sparkPath([80, 82, 81], 60, 20, 2)).toBe('M0 18 L30 2 L60 10')
  })
  it('draws a flat run through the middle', () => {
    expect(sparkPath([70, 70, 70], 60, 20)).toBe('M0 10 L30 10 L60 10')
  })
  it('has nothing to draw from one value, none, or junk', () => {
    expect(sparkPath([80])).toBe('')
    expect(sparkPath(null)).toBe('')
    expect(sparkPath([NaN, 'x', 80])).toBe('')
  })
  it('says which way the run went', () => {
    expect(trendOf([80, 82, 81.5])).toBe('up')
    expect(trendOf([80, 79])).toBe('down')
    expect(trendOf([80, 80.01])).toBe('flat')
    expect(trendOf([80])).toBe('flat')
  })
})
