import { describe, it, expect } from 'vitest'
import { PULL, pullDistance, isPull, willRefresh, pullAllowed } from './pull-refresh.js'

describe('pull down to refresh', () => {
  it('follows the finger, slower and slower, and stops at the most it goes', () => {
    expect(pullDistance(0)).toBe(0)
    expect(pullDistance(-40)).toBe(0)
    const ds = [40, 100, 160, 240, 400, 2000].map(pullDistance)
    for (let i = 1; i < ds.length; i++) expect(ds[i]).toBeGreaterThanOrEqual(ds[i - 1])
    expect(ds.at(-1)).toBe(PULL.max)
    expect(ds[0]).toBeLessThan(40)
  })
  it('refreshes once pulled about a thumb’s length, not on a short tug', () => {
    expect(willRefresh(pullDistance(80))).toBe(false)
    expect(willRefresh(pullDistance(170))).toBe(true)
  })
  it('is a pull only when it goes down more than sideways', () => {
    expect(isPull(30, 5)).toBe(true)
    expect(isPull(30, 40)).toBe(false)
    expect(isPull(4, 0)).toBe(false)
  })
  it('starts only at the top of a page that can load again', () => {
    const base = { scrollY: 0, path: '/home', sheets: 0, typing: false, innerScrolled: false }
    expect(pullAllowed(base)).toBe(true)
    expect(pullAllowed({ ...base, scrollY: 12 })).toBe(false)
    expect(pullAllowed({ ...base, sheets: 1 })).toBe(false)
    expect(pullAllowed({ ...base, typing: true })).toBe(false)
    expect(pullAllowed({ ...base, innerScrolled: true })).toBe(false)
    expect(pullAllowed({ ...base, path: '/workout' })).toBe(false)
    expect(pullAllowed({ ...base, path: '/admin/cockpit' })).toBe(false)
    expect(pullAllowed({ ...base, path: '/help/ticket/3' })).toBe(true)
  })
})
