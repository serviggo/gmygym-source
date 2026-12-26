import { describe, it, expect, vi } from 'vitest'
vi.mock('./api.js', () => ({ api: vi.fn() }))
import { money, moneyOf, usd, chartOf, daysLeft } from './billing-api.js'

describe('billing numbers on screen', () => {
  it('formats money from minor units, by currency', () => {
    expect(money(999, 'USD', 'en-US')).toBe('$9.99')
    expect(money(14999, 'try', 'en-US')).toContain('149.99')
    expect(moneyOf({ USD: 999, EUR: 0, TRY: 5000 }, 'en-US')).toMatch(/^\$9\.99 \+ .*50\.00$/)
    expect(moneyOf({}, 'en-US')).toBe('')
  })
  it('shows small AI costs with a third decimal', () => {
    expect(usd(0.0123)).toBe('$0.012')
    expect(usd(4.5)).toBe('$4.50')
    expect(usd(120.4)).toBe('$120')
  })
  it('scales cost and US dollar income to one axis, and marks other currencies', () => {
    const c = chartOf([{ t: 'a', costUsd: 0.5, calls: 3, income: { USD: 999 } }, { t: 'b', costUsd: 2, income: { TRY: 5000 } }])
    expect(c.max).toBe(9.99)
    expect(c.rows[0]).toMatchObject({ cost: 0.5, income: 9.99, other: false })
    expect(c.rows[1]).toMatchObject({ cost: 2, income: 0, other: true })
    expect(chartOf([]).max).toBeGreaterThan(0)
  })
  it('counts the days a plan still runs', () => {
    const now = Date.parse('2026-11-12T12:00:00Z')
    expect(daysLeft('2026-11-19T12:00:00Z', now)).toBe(7)
    expect(daysLeft('2026-11-01T12:00:00Z', now)).toBe(0)
    expect(daysLeft(null, now)).toBeNull()
  })
})
