import { describe, it, expect, vi } from 'vitest'
vi.mock('./api.js', () => ({ api: vi.fn() }))
import { duration, compact, cost, niceTicks, mergeUsers, filterUsers, sortUsers, promptParts, isSnapshot, pickable, priceText, toMinor, fromMinor, planPrices } from './cockpit-api.js'

describe('numbers as the cockpit prints them', () => {
  it('durations, counts and costs keep the digits their size needs', () => {
    expect([duration(420), duration(1800), duration(14200), duration(61000), duration(null)]).toEqual(['420 ms', '1.8 s', '14 s', '1 min 1 s', '–'])
    expect([compact(1284), compact(12940), compact(250000), compact(4200000)]).toEqual(['1,284', '12.9K', '250K', '4.2M'])
    expect([cost(0), cost(0.00071), cost(0.071), cost(12.5), cost(430), cost(-0.5)]).toEqual(['$0', '$0.0007', '$0.071', '$12.50', '$430', '-$0.500'])
  })
  it('axis steps are clean and reach the top', () => {
    expect(niceTicks(0.83)).toEqual([0, 0.25, 0.5, 0.75, 1])
    expect(niceTicks(37)).toEqual([0, 10, 20, 30, 40])
    expect(niceTicks(0)).toEqual([0, 0.25, 0.5, 0.75, 1])
    expect(niceTicks(100)).toEqual([0, 25, 50, 75, 100])
  })
})

describe('accounts', () => {
  const accounts = [
    { id: 'a1', name: 'Özkan', admin: true, owner: true, workouts: 12, lastSync: 50, created: '2026-11-11' },
    { id: 'b2', name: 'Atakan', disabled: false, workouts: 3, lastSync: 90, created: '2026-11-12' },
    { id: 'c3', name: 'Spammer', disabled: true, workouts: 0, created: '2026-11-12' },
  ]
  const billing = [
    { id: 'a1', email: 'o@x.ch', plan: 'team', planName: 'Team', ai: true, credits: null, cost: { d30: 1.2, total: 3, today: 0.1 }, calls: 40, paid: {} },
    { id: 'b2', email: 'a@x.ch', plan: 'pro', planName: 'Pro', ai: true, credits: 580, until: '2026-12-12T00:00:00Z', cost: { d30: 0.4, total: 0.4, today: 0 }, calls: 9, paid: { USD: 999 }, subscription: { status: 'active' } },
  ]
  const rows = mergeUsers(accounts, billing)
  it('joins each account with its plan, credits, cost and payments', () => {
    expect(rows.map(u => [u.id, u.planName, u.credits, u.cost30, u.paidUsd, u.banned])).toEqual([['a1', 'Team', null, 1.2, 0, false], ['b2', 'Pro', 580, 0.4, 9.99, false], ['c3', 'Free', 0, 0, 0, true]])
    expect(mergeUsers(accounts, null).every(u => u.plan === 'free')).toBe(true)
  })
  it('filters by words, plan and status', () => {
    expect(filterUsers(rows, { q: 'ATA' }).map(u => u.id)).toEqual(['b2'])
    expect(filterUsers(rows, { q: 'x.ch' }).length).toBe(2)
    expect(filterUsers(rows, { plan: 'free' }).map(u => u.id)).toEqual(['c3'])
    expect(filterUsers(rows, { status: 'banned' }).map(u => u.id)).toEqual(['c3'])
    expect(filterUsers(rows, { status: 'active' }).length).toBe(2)
    expect(filterUsers(rows, { status: 'paying' }).map(u => u.id)).toEqual(['b2'])
    expect(filterUsers(rows, { status: 'admin' }).map(u => u.id)).toEqual(['a1'])
  })
  it('sorts by a column either way, a plan without a meter above every number of credits', () => {
    expect(sortUsers(rows, 'cost30', -1).map(u => u.id)).toEqual(['a1', 'b2', 'c3'])
    expect(sortUsers(rows, 'name', 1).map(u => u.name)).toEqual(['Atakan', 'Spammer', 'Özkan'])
    expect(sortUsers(rows, 'credits', -1).map(u => u.id)).toEqual(['a1', 'b2', 'c3'])
    expect(sortUsers(rows, 'paid', -1)[0].id).toBe('b2')
  })
})

describe('a logged request', () => {
  it('shows a chat prompt message by message, with photos as words and tool calls named', () => {
    const p = promptParts(JSON.stringify([
      { role: 'system', content: 'You are Alex.' },
      { role: 'user', content: [{ type: 'text', text: 'my lunch' }, { type: 'image_url', image: '[photo, about 80 KB]' }] },
      { role: 'assistant', content: null, tool_calls: [{ function: { name: 'log_food', arguments: '{"items":[]}' } }] },
      { role: 'tool', content: '{"ok":true}' },
    ]))
    expect(p.map(x => x.role)).toEqual(['system', 'user', 'assistant', 'tool'])
    expect(p[1].text).toBe('my lunch\n[photo, about 80 KB]')
    expect(p[2]).toEqual({ role: 'assistant', text: '', tools: ['log_food({"items":[]})'] })
  })
  it('shows anything else as it is', () => {
    expect(promptParts('plain words')).toEqual([{ role: 'prompt', text: 'plain words', tools: [] }])
    expect(promptParts('"a week of meals"')).toEqual([{ role: 'prompt', text: 'a week of meals', tools: [] }])
    expect(promptParts(null)).toEqual([])
  })
})

describe('models and money', () => {
  const models = [{ id: 'gpt-6.1-sol', chat: true }, { id: 'gpt-5.5-2026-04-23', chat: true }, { id: 'gpt-image-2', chat: false }]
  it('offers the chat models, dated snapshots only when asked', () => {
    expect(isSnapshot('gpt-5.5-2026-04-23')).toBe(true)
    expect(pickable(models).map(m => m.id)).toEqual(['gpt-6.1-sol'])
    expect(pickable(models, { snapshots: true }).length).toBe(2)
  })
  it('prints a price row and reads an amount typed with a dot or a comma', () => {
    expect(priceText([1.25, 0.125, 10])).toBe('$1.25 / $0.125 / $10')
    expect(priceText(null)).toBe('no price set')
    expect([toMinor('9.99'), toMinor('149,90'), toMinor(''), toMinor('free'), toMinor('0')]).toEqual([999, 14990, null, null, null])
    expect(fromMinor(7999)).toBe('79.99')
  })
  it('finds a plan’s monthly and yearly price', () => {
    const prices = [{ id: 'pro-month', plan: 'pro', provider: 'stripe', interval: 'month', amount: 999 }, { id: 'pro-year', plan: 'pro', provider: 'stripe', interval: 'year', amount: 7999 }, { id: 'pack-300', plan: null, provider: 'stripe', interval: null, credits: 300 }]
    expect(planPrices(prices, 'pro').month.amount).toBe(999)
    expect(planPrices(prices, 'pro').year.id).toBe('pro-year')
    expect(planPrices(prices, 'vip')).toEqual({ month: null, year: null })
  })
})
