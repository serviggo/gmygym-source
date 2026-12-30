import { describe, it, expect, vi } from 'vitest'
vi.mock('./api.js', () => ({ api: vi.fn() }))
import { appleOffers, buyApple, settleApple } from './store-purchases.js'

const kit = over => { const p = { finish: vi.fn(async () => {}), ...over }; return { p, loaded: async () => ({ p }) } }

describe('buying through Apple', () => {
  it('offers only what the App Store knows, with its own price text', async () => {
    const { loaded } = kit({ products: async () => ({ products: [{ id: 'a', price: '₺149,99', trialDays: 7 }] }) })
    expect(await appleOffers([{ id: 'a', plan: 'pro', interval: 'month' }, { id: 'b', plan: 'pro', interval: 'year' }], loaded))
      .toEqual([{ id: 'a', plan: 'pro', interval: 'month', price: '₺149,99', trialDays: 7 }])
    expect(await appleOffers([{ id: 'a' }], async () => null)).toEqual([])
  })
  it('finishes a purchase only once the server has it', async () => {
    const { p, loaded } = kit({ purchase: vi.fn(async () => ({ state: 'bought', transaction: 'jws', transactionId: '1' })) })
    await expect(buyApple('a', 'tok', { loaded, send: async () => { throw new Error('offline') } })).rejects.toThrow('offline')
    expect(p.finish).not.toHaveBeenCalled()
    const send = vi.fn(async () => ({ active: true }))
    expect(await buyApple('a', 'tok', { loaded, send })).toBe('bought')
    expect(p.purchase).toHaveBeenCalledWith({ id: 'a', token: 'tok' })
    expect(send).toHaveBeenCalledWith('jws'); expect(p.finish).toHaveBeenCalledWith({ id: '1' })
  })
  it('says a purchase is bought as soon as the server has it, however long StoreKit takes to close it', async () => {
    const stuck = () => new Promise(() => {})
    const x = { transaction: 'jws', transactionId: '1' }
    const { loaded } = kit({ purchase: async () => ({ state: 'bought', ...x }), unfinished: async () => ({ transactions: [x] }), finish: stuck })
    const send = async () => ({ active: true })
    expect(await buyApple('a', 'tok', { loaded, send })).toBe('bought')
    expect(await settleApple({ loaded, send })).toEqual({ active: true, other: false })
  })
  it('sends nothing for a cancelled purchase or one that waits for a parent', async () => {
    const send = vi.fn()
    for (const state of ['cancelled', 'pending']) expect(await buyApple('a', 't', { loaded: kit({ purchase: async () => ({ state }) }).loaded, send })).toBe(state)
    expect(send).not.toHaveBeenCalled()
  })
  it('hands over what is left, and keeps what the server did not take', async () => {
    const list = { transactions: [{ transaction: 'x', transactionId: '1' }, { transaction: 'y', transactionId: '2' }] }
    const { p, loaded } = kit({ unfinished: async () => list, restore: async () => list })
    const send = async j => { if (j === 'x') throw Object.assign(new Error('no'), { data: { code: 'other-account' } }); return { active: true } }
    expect(await settleApple({ loaded, send })).toEqual({ active: true, other: true })
    expect(p.finish.mock.calls).toEqual([[{ id: '2' }]])
    const down = async () => { throw new Error('offline') }
    expect(await settleApple({ loaded, send: down })).toEqual({ active: false, other: false })
    await expect(settleApple({ restore: true, loaded, send: down })).rejects.toThrow('offline')
  })
})
