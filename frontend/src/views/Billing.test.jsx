// @vitest-environment happy-dom
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { act } from 'react'
import { createRoot } from 'react-dom/client'

const mocks = vi.hoisted(() => ({ nav: vi.fn(), toast: vi.fn(), mine: null, over: null, users: null, user: null, calls: [] }))
vi.mock('react-router-dom', () => ({ useNavigate: () => mocks.nav, useSearchParams: () => [new URLSearchParams()] }))
vi.mock('../store/useUI.js', () => ({ useUI: sel => sel({ toast: mocks.toast }) }))
vi.mock('../store/useStore.js', () => ({ useStore: sel => sel({ loadConfig: vi.fn() }) }))
vi.mock('../lib/billing-api.js', async () => {
  const real = await vi.importActual('../lib/billing-api.js')
  const rec = name => (...a) => { mocks.calls.push([name, ...a]); return Promise.resolve({ ok: true, url: 'https://stripe.test/x' }) }
  return {
    ...real,
    billingMine: () => Promise.resolve(mocks.mine), billingCheckout: rec('checkout'), billingPortal: rec('portal'),
    adminBillingOverview: b => { mocks.calls.push(['overview', b]); return Promise.resolve(mocks.over) },
    adminBillingUsers: () => Promise.resolve(mocks.users), adminBillingUser: () => Promise.resolve(mocks.user),
    adminGrant: rec('grant'), adminRevoke: rec('revoke'), adminCredits: rec('credits'),
  }
})
vi.mock('../components/ui.jsx', async () => {
  const real = await vi.importActual('../components/ui.jsx')
  return { ...real, MenuButton: ({ title, value }) => <span data-menu={title}>{value}</span> }
})
import MembershipPage from './Membership.jsx'
import AdminBilling from './AdminBilling.jsx'

globalThis.IS_REACT_ACT_ENVIRONMENT = true
let host, root
const flush = () => act(async () => { await Promise.resolve(); await Promise.resolve() })
const render = async el => { await act(async () => { root.render(el) }); await flush(); await flush() }
const click = async el => { expect(el).toBeTruthy(); await act(async () => { el.click() }); await flush() }
const btn = text => [...host.querySelectorAll('button')].find(b => b.textContent.trim() === text)
beforeEach(() => { host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); mocks.calls.length = 0; mocks.toast.mockClear(); window.location.assign = vi.fn() })
afterEach(() => { act(() => root.unmount()); host.remove() })

const COSTS = { chat: 1, chat_photo: 3, plan: 10, diet: 20 }

describe('Membership', () => {
  it('shows a Pro account its credits, what they pay for, the portal and its payments', async () => {
    mocks.mine = { plan: { tier: 'paid', plan: 'pro', name: 'Pro', ai: true, credits: 420, monthly: 600, until: '2026-12-01T00:00:00Z' }, costs: COSTS, stripe: true,
      subscription: { plan: 'pro', status: 'active', renews: '2026-12-01T00:00:00Z', cancels: false }, prices: [{ id: 'pack-300', currency: 'USD', amount: 499, interval: null, credits: 300 }],
      invoices: [{ amount: 999, currency: 'USD', status: 'paid', at: '2026-11-01T00:00:00Z', url: 'https://stripe.test/in' }] }
    await render(<MembershipPage />)
    expect(host.querySelector('.bill-hero h2').textContent).toBe('Pro')
    expect(host.querySelector('.bill-credits b').textContent).toBe('420 AI credits left')
    expect(host.querySelector('.bill-bar i').style.width).toBe('70%')
    expect(host.textContent).toContain('A week of meals')
    expect([...host.querySelectorAll('.lrow')].find(r => r.textContent.includes('A week of meals')).textContent).toContain('20')
    await click([...host.querySelectorAll('.lrow')].find(r => r.textContent.includes('Manage subscription')))
    expect(mocks.calls[0][0]).toBe('portal')
    await click(btn('Buy'))
    expect(mocks.calls[1]).toEqual(['checkout', 'pack-300'])
  })
  it('offers a free account the Pro prices, with the trial', async () => {
    mocks.mine = { plan: { tier: 'free', plan: 'free', name: 'Free', ai: false, credits: 0, monthly: 0, until: null }, costs: COSTS, stripe: true, subscription: null, invoices: [],
      prices: [{ id: 'pro-month', plan: 'pro', currency: 'USD', amount: 999, interval: 'month', trialDays: 7, credits: 0 }, { id: 'pro-year', plan: 'pro', currency: 'USD', amount: 7999, interval: 'year', trialDays: 7, credits: 0 }] }
    await render(<MembershipPage />)
    expect(host.querySelector('.bill-hero h2').textContent).toBe('Free')
    expect(host.querySelectorAll('.bill-price')).toHaveLength(2)
    expect(host.textContent).toContain('7 days free, then billed')
    await click(btn('Choose'))
    expect(mocks.calls[0]).toEqual(['checkout', 'pro-month'])
    expect(window.location.assign).toHaveBeenCalledWith('https://stripe.test/x')
  })
  it('says payments are coming where Stripe is not set up', async () => {
    mocks.mine = { plan: { tier: 'free', plan: 'free', name: 'Free', ai: false, credits: 0, monthly: 0 }, costs: COSTS, stripe: false, subscription: null, invoices: [], prices: [] }
    await render(<MembershipPage />)
    expect(host.textContent).toContain('Payments are coming soon.')
  })
})

describe('the admin’s billing panel', () => {
  const user = (id, name, extra = {}) => ({ id, name, email: id + '@x.ch', admin: false, plan: 'free', planName: 'Free', ai: false, until: null, source: null, credits: 0, monthly: 0, creditsSpent30: 0,
    cost: { today: 0, d7: 0, d30: 0, total: 0 }, calls: 0, lastAi: null, paid: {}, lastPaid: null, subscription: null, ...extra })
  beforeEach(() => {
    mocks.over = { bucket: 'day', series: [{ t: '2026-11-11T00:00:00Z', costUsd: 0.5, calls: 12, users: 2, credits: 30, income: { USD: 999 } }, { t: '2026-11-12T00:00:00Z', costUsd: 1.5, calls: 20, users: 2, credits: 50, income: {} }],
      totals: { costUsd: 2, calls: 32, credits: 80, income: { USD: 999 } }, byKind: [{ kind: 'coach:diet', model: 'gpt-5.5', usd: 1.2, calls: 6 }], accounts: { all: 2, withAi: 1, subscriptions: [{ plan_id: 'pro', status: 'active', n: 1 }] } }
    mocks.users = { plans: [{ id: 'free', name: 'Free' }, { id: 'pro', name: 'Pro' }], costs: COSTS,
      users: [user('a', 'Ada'), user('b', 'Bora', { plan: 'pro', planName: 'Pro', ai: true, credits: 420, cost: { today: 0.1, d7: 0.7, d30: 1.9, total: 4.2 }, calls: 30, paid: { USD: 999 } })] }
    mocks.user = { id: 'b', name: 'Bora', rights: { plan: 'pro' }, credits: 420, grants: [{ id: 7, plan: 'pro', source: 'manual', from: '2026-11-01T00:00:00Z', until: null, note: 'friend', revoked: null }],
      ledger: [{ delta: -20, left: 0, reason: 'ai', kind: 'diet', at: '2026-11-12T00:00:00Z' }], days: [{ t: '2026-11-12T00:00:00Z', usd: 0.4, calls: 3 }], kinds: [{ kind: 'chat', model: 'gpt-5-mini', usd: 0.2, calls: 9, tokensIn: 12000, tokensOut: 800 }], invoices: [] }
  })
  it('sets the AI cost against the income, and lists accounts by cost', async () => {
    await render(<AdminBilling />)
    const tiles = [...host.querySelectorAll('.bill-tile')].map(x => x.textContent)
    expect(tiles[0]).toContain('$2.00')
    expect(tiles[1]).toContain('$9.99')
    expect(tiles[2]).toContain('$7.99')
    expect(host.querySelectorAll('.bill-col')).toHaveLength(2)
    expect([...host.querySelectorAll('.bill-user .bill-who b')].map(x => x.textContent)).toEqual(['Bora', 'Ada'])
    expect(host.querySelector('.bill-user .bill-nums').textContent).toContain('$1.90')
    await click(btn('Monthly'))
    expect(mocks.calls.filter(c => c[0] === 'overview').map(c => c[1])).toEqual(['day', 'month'])
  })
  it('opens an account to give a plan, add credits and take a plan back', async () => {
    await render(<AdminBilling />)
    await click(host.querySelector('.bill-user-h'))
    expect(host.querySelector('.bill-detail').textContent).toContain('friend')
    await click(btn('Give'))
    expect(mocks.calls.find(c => c[0] === 'grant')).toEqual(['grant', 'b', 'pro', 30, 'by admin'])
    await click(btn('Add'))
    expect(mocks.calls.find(c => c[0] === 'credits')).toEqual(['credits', 'b', 100, 'by admin'])
    await click(btn('Take back'))
    expect(mocks.calls.find(c => c[0] === 'revoke')).toEqual(['revoke', { id: 7, uid: 'b' }])
  })
})
