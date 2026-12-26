// @vitest-environment happy-dom
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { act } from 'react'
import { createRoot } from 'react-dom/client'

const mocks = vi.hoisted(() => ({ nav: vi.fn(), toast: vi.fn(), params: new URLSearchParams(), calls: [], data: {} }))
vi.mock('react-router-dom', () => ({
  useNavigate: () => mocks.nav,
  useSearchParams: () => [mocks.params, next => { mocks.params = new URLSearchParams(next) }],
}))
vi.mock('../store/useUI.js', () => ({ useUI: sel => sel({ toast: mocks.toast }) }))
vi.mock('../lib/billing-api.js', async () => {
  const real = await vi.importActual('../lib/billing-api.js')
  const rec = name => (...a) => { mocks.calls.push([name, ...a]); return Promise.resolve({ ok: true }) }
  return {
    ...real,
    adminBillingOverview: b => { mocks.calls.push(['overview', b]); return Promise.resolve(mocks.data.over) },
    adminBillingUsers: () => Promise.resolve(mocks.data.billing), adminBillingUser: () => Promise.resolve(mocks.data.detail),
    adminGrant: rec('grant'), adminRevoke: rec('revoke'), adminCredits: rec('credits'),
  }
})
vi.mock('../lib/cockpit-api.js', async () => {
  const real = await vi.importActual('../lib/cockpit-api.js')
  const rec = (name, answer = { ok: true }) => (...a) => { mocks.calls.push([name, ...a]); return Promise.resolve(typeof answer === 'function' ? answer(...a) : answer) }
  return {
    ...real,
    aiStats: () => Promise.resolve(mocks.data.stats), adminAccounts: () => Promise.resolve({ users: mocks.data.accounts }),
    adminBan: rec('ban'), aiRequests: p => { mocks.calls.push(['requests', p]); return Promise.resolve(mocks.data.requests) },
    aiRequest: id => { mocks.calls.push(['request', id]); return Promise.resolve(mocks.data.request) },
    aiModels: r => { mocks.calls.push(['models', !!r]); return Promise.resolve(mocks.data.models) },
    aiModelTest: rec('test', m => (m === 'gpt-6.1-sol' ? { ok: true, ms: 1400 } : { ok: false, ms: 300, error: 'openai 404 model not found' })),
    aiSaveSettings: rec('settings'), adminPlans: () => Promise.resolve(mocks.data.plans),
    adminSavePlan: rec('plan'), adminSavePrice: rec('price'), adminSaveCosts: rec('costs'),
  }
})
import AdminCockpit from './AdminCockpit.jsx'

globalThis.IS_REACT_ACT_ENVIRONMENT = true
let host, root
const flush = () => act(async () => { await Promise.resolve(); await Promise.resolve(); await Promise.resolve() })
const render = async el => { await act(async () => { root.render(el) }); await flush(); await flush() }
const click = async el => { expect(el).toBeTruthy(); await act(async () => { el.click() }); await flush(); await flush() }
const type = async (el, v) => { expect(el).toBeTruthy(); await act(async () => { Object.getOwnPropertyDescriptor(el.constructor.prototype, 'value').set.call(el, v); el.dispatchEvent(new Event(el.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true })) }); await flush() }
const btn = (text, within = host) => [...within.querySelectorAll('button')].find(b => b.textContent.trim() === text)
const field = label => host.querySelector(`[aria-label="${label}"]`)
const open = async tab => { mocks.params = new URLSearchParams(tab ? { tab } : {}); await render(<AdminCockpit key={tab || 'o'} />) }

const PLANS = [
  { id: 'free', name: 'Free', rank: 0, active: true, accounts: 1, rights: { ai: false, gyms: 2, channels: false, credits: 0, models: { chat: '', coach: '' } } },
  { id: 'pro', name: 'Pro', rank: 10, active: true, accounts: 1, rights: { ai: true, gyms: null, channels: true, credits: 600, models: { chat: '', coach: '' } } },
  { id: 'team', name: 'Team', rank: 100, active: true, accounts: 1, rights: { ai: true, gyms: null, channels: true, credits: null, models: { chat: 'gpt-6.1-sol', coach: '' } } },
]
beforeEach(() => {
  host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host)
  mocks.calls.length = 0; mocks.toast.mockClear(); mocks.nav.mockClear()
  mocks.data = {
    over: {
      bucket: 'day', series: [{ t: '2026-11-11T00:00:00Z', costUsd: 0.2, calls: 12, users: 2, credits: 14, income: {} }, { t: '2026-11-12T00:00:00Z', costUsd: 0.5, calls: 30, users: 2, credits: 40, income: { USD: 999 } }],
      totals: { costUsd: 0.7, calls: 42, credits: 54, income: { USD: 999 } }, byKind: [], accounts: { all: 3, withAi: 2, subscriptions: [{ plan_id: 'pro', status: 'active', n: 1 }] },
    },
    stats: { days: 30, byKind: [{ key: 'chat', requests: 40, usd: 0.3, avgMs: 2000, p95Ms: 6000, failed: 1, tokensIn: 90000, tokensOut: 8000 }, { key: 'coach:diet', requests: 2, usd: 0.4, avgMs: 60000, p95Ms: 61000, failed: 0, tokensIn: 18000, tokensOut: 12000 }], byModel: [{ key: 'gpt-5-mini', requests: 40, usd: 0.3, avgMs: 2000, p95Ms: 6000, failed: 1, tokensIn: 90000, tokensOut: 8000 }] },
    accounts: [
      { id: 'own', name: 'Özkan', admin: true, owner: true, workouts: 12, created: '2026-11-11T12:00:00Z' },
      { id: 'ata', name: 'Atakan', workouts: 3, created: '2026-11-12T19:00:00Z' },
      { id: 'spam', name: 'Spammer', disabled: true, workouts: 0, created: '2026-11-12T20:00:00Z' },
    ],
    billing: {
      plans: PLANS, costs: { chat: 1 },
      users: [
        { id: 'own', name: 'Özkan', email: 'o@x.ch', plan: 'team', planName: 'Team', ai: true, credits: null, cost: { d30: 0.6, total: 0.6, today: 0.1 }, calls: 30, paid: {} },
        { id: 'ata', name: 'Atakan', email: 'a@x.ch', plan: 'pro', planName: 'Pro', ai: true, credits: 580, cost: { d30: 0.1, total: 0.1, today: 0 }, calls: 12, paid: { USD: 999 } },
      ],
    },
    detail: { grants: [{ id: 7, plan: 'pro', source: 'migration', from: '2026-11-12T00:00:00Z', until: null, note: 'paid before billing' }], ledger: [], days: [], kinds: [{ kind: 'chat', model: 'gpt-5-mini', calls: 12, tokensIn: 30000, tokensOut: 2000, usd: 0.1 }], invoices: [] },
    requests: {
      rows: [
        { id: 31, at: '2026-11-12T19:55:00Z', uid: 'ata', name: 'Atakan', kind: 'chat_photo', model: 'gpt-5-mini', channel: 'app', ms: 4200, tokens: { in: 2500, cached: 0, out: 300 }, usd: 0.0012, ok: true, error: null, bodies: true, priced: true },
        { id: 30, at: '2026-11-12T19:50:00Z', uid: 'own', name: 'Özkan', kind: 'coach:diet', model: 'gpt-6.1-sol', channel: 'app', ms: 900, tokens: { in: 0, cached: 0, out: 0 }, usd: 0, ok: false, error: 'HTTP 404 model not found', bodies: true, priced: false },
      ],
      next: null, totals: { requests: 2, usd: 0.0012, avgMs: 2550, failed: 1, tokensIn: 2500, tokensOut: 300 }, kinds: ['chat_photo', 'coach:diet'], models: ['gpt-5-mini', 'gpt-6.1-sol'],
    },
    request: { id: 31, at: '2026-11-12T19:55:00Z', uid: 'ata', name: 'Atakan', kind: 'chat_photo', model: 'gpt-5-mini', channel: 'app', ms: 4200, tokens: { in: 2500, cached: 0, out: 300 }, usd: 0.0012, ok: true, error: null,
      prompt: JSON.stringify([{ role: 'system', content: 'You are Alex.' }, { role: 'user', content: [{ type: 'text', text: 'my lunch' }, { type: 'image_url', image: '[photo, about 80 KB]' }] }]), response: 'About 520 kcal.' },
    models: {
      checkedAt: Date.parse('2026-11-12T20:00:00Z'), error: null, defaults: { chat: 'gpt-5-mini', coach: 'gpt-5.5', provider: 'openai' }, log: { bodies: true, days: 90 },
      models: [
        { id: 'gpt-6.1-sol', created: Date.parse('2026-09-27'), chat: true, price: null, exact: false, own: false },
        { id: 'gpt-5.5', created: Date.parse('2026-04-22'), chat: true, price: [1.25, 0.125, 10], exact: false, own: false },
        { id: 'gpt-5.5-2026-04-23', created: Date.parse('2026-04-22'), chat: true, price: [1.25, 0.125, 10], exact: false, own: false },
        { id: 'gpt-9-nova', created: Date.parse('2026-11-01'), chat: true, price: null, exact: false, own: false },
        { id: 'gpt-image-2', created: Date.parse('2026-04-17'), chat: false, price: null, exact: false, own: false },
      ],
    },
    plans: { plans: PLANS, prices: [{ id: 'pro-month', plan: 'pro', provider: 'stripe', currency: 'USD', amount: 999, interval: 'month', trialDays: 7, credits: 0, active: true, live: true }, { id: 'pack-300', plan: null, provider: 'stripe', currency: 'USD', amount: 499, interval: null, trialDays: 0, credits: 300, active: true, live: true }], costs: { chat: 1, chat_photo: 3, plan: 10, diet: 20 }, stripe: true, defaults: { chat: 'gpt-5-mini', coach: 'gpt-5.5', provider: 'openai' } },
  }
})
afterEach(() => { act(() => root.unmount()); host.remove() })

describe('the admin cockpit', () => {
  it('takes the window, and leads with income against AI cost, speed and failures', async () => {
    await open()
    expect(document.body.classList.contains('cockpit')).toBe(true)
    const tiles = Object.fromEntries([...host.querySelectorAll('.cpt-tile')].map(t => [t.querySelector('span').textContent, t.querySelector('b').textContent]))
    expect(tiles.Income).toBe('$9.99')
    expect(tiles['AI cost']).toBe('$0.700')
    expect(tiles['Margin (USD)']).toBe('$9.29')
    expect(tiles['AI requests']).toBe('42')
    expect(tiles['Failed requests']).toBe('1')
    // One group of two bars per period, a legend naming both, and each period readable without colour.
    expect(host.querySelectorAll('.cpt-col')).toHaveLength(2)
    expect(host.querySelector('.cpt-col:last-child').getAttribute('aria-label')).toMatch(/income \$9\.99, AI cost \$0\.500, 30 requests/)
    expect(host.querySelector('.cpt-legend').textContent).toContain('Income (USD)')
    expect([...host.querySelectorAll('.cpt-table th')].map(t => t.textContent)).toContain('Slowest 5%')
    await type(field('View'), 'table')
    expect(host.textContent).toContain('Period')
    await type(field('Period'), 'month')
    expect(mocks.calls.filter(c => c[0] === 'overview').map(c => c[1])).toEqual(['day', 'month'])
  })

  it('lists every account, filters them, and bans, upgrades for free and tops up from the side panel', async () => {
    await open('users')
    const names = () => [...host.querySelectorAll('.cpt-table tbody tr')].map(r => r.querySelector('b').textContent)
    expect(names()).toEqual(['Özkan', 'Atakan', 'Spammer'])
    expect(host.querySelector('.cpt-table tbody tr:last-child').textContent).toContain('Banned')
    await type(field('Status'), 'banned')
    expect(names()).toEqual(['Spammer'])
    await type(field('Status'), '')
    await type(field('Search accounts'), 'ata')
    expect(names()).toEqual(['Atakan'])
    await click(host.querySelector('.cpt-table tbody tr'))
    const drawer = host.querySelector('.cpt-drawer')
    expect(drawer.textContent).toContain('a@x.ch')
    await type(field('Plan to give'), 'team')
    await type(field('For how long'), '90')
    await click(btn('Give plan', drawer))
    expect(mocks.calls.find(c => c[0] === 'grant')).toEqual(['grant', 'ata', 'team', 90, 'by admin'])
    await type(field('Credits'), '250')
    await click(btn('Add', drawer))
    expect(mocks.calls.find(c => c[0] === 'credits')).toEqual(['credits', 'ata', 250, 'by admin'])
    // Banning asks twice.
    await click(btn('Ban this account', drawer))
    expect(mocks.calls.some(c => c[0] === 'ban')).toBe(false)
    await click(btn('Yes, ban this account', drawer))
    expect(mocks.calls.find(c => c[0] === 'ban')).toEqual(['ban', 'ata', true])
    await click(btn('Take back', drawer))
    expect(mocks.calls.find(c => c[0] === 'revoke')).toEqual(['revoke', { id: 7, uid: 'ata' }])
    await click(btn('See every request of this account', drawer))
    expect(mocks.nav).toHaveBeenCalledWith('/admin/cockpit?tab=requests&uid=ata')
  })

  it('shows every AI request, filters them, and opens one with its prompt and answer', async () => {
    await open('requests')
    const rows = [...host.querySelectorAll('.cpt-table tbody tr')]
    expect(rows).toHaveLength(2)
    expect(rows[0].textContent).toContain('chat_photo')
    expect(rows[0].textContent).toContain('4.2 s')
    expect(rows[1].textContent).toContain('Failed')
    expect(rows[1].textContent).toContain('no price')
    await type(field('Result'), '0')
    expect(mocks.calls.filter(c => c[0] === 'requests').pop()[1]).toMatchObject({ ok: '0', limit: 50 })
    await click(host.querySelector('.cpt-table tbody tr'))
    expect(mocks.calls.find(c => c[0] === 'request')).toEqual(['request', 31])
    const drawer = host.querySelector('.cpt-drawer')
    expect([...drawer.querySelectorAll('.cpt-msg h4')].map(h => h.textContent)).toEqual(['system', 'user'])
    expect(drawer.textContent).toContain('my lunch')
    expect(drawer.textContent).toContain('[photo, about 80 KB]')
    expect(drawer.textContent).toContain('About 520 kcal.')
  })

  it('gives a plan its models, tries a model and saves prices and the log settings', async () => {
    await open('models')
    // Dated versions and non-chat models are hidden until asked for.
    const card = n => host.querySelectorAll('.cpt-card')[n]
    const listed = () => [...card(1).querySelectorAll('tbody tr td:first-child')].map(td => td.childNodes[0].textContent)
    expect(listed()).toEqual(['gpt-6.1-sol', 'gpt-5.5', 'gpt-9-nova'])
    await type(field('Chat model for Pro'), 'gpt-6.1-sol')
    const proRow = [...card(0).querySelectorAll('tbody tr')].find(r => r.textContent.startsWith('Pro'))
    await click(btn('Save', proRow))
    expect(mocks.calls.find(c => c[0] === 'plan')).toEqual(['plan', { id: 'pro', rights: { models: { chat: 'gpt-6.1-sol', coach: '' } } }])
    const tests = [...card(1).querySelectorAll('tbody tr')]
    await click(btn('Test', tests[0]))
    expect(tests[0].textContent).toContain('Answers, 1.4 s')
    await click(btn('Test', tests[2]))
    expect(tests[2].textContent).toContain('Does not work')
    expect(tests[2].textContent).toContain('404')
    await type(field('Input price of gpt-6.1-sol'), '3')
    await type(field('Cached input price of gpt-6.1-sol'), '0,3')
    await type(field('Output price of gpt-6.1-sol'), '12')
    await click(btn('Save prices'))
    expect(mocks.calls.find(c => c[0] === 'settings')).toEqual(['settings', { prices: { 'gpt-6.1-sol': [3, 0.3, 12] } }])
    await type(field('Days to keep prompts'), '30')
    await click(host.querySelector('[aria-label="Keep prompts and answers"]'))
    await click(btn('Save', card(2)))
    expect(mocks.calls.filter(c => c[0] === 'settings').pop()).toEqual(['settings', { log: { bodies: false, days: 30 } }])
  })

  it('edits what a plan allows and sells for, the credit costs and the packs', async () => {
    await open('plans')
    const cards = [...host.querySelectorAll('.cpt-plan')]
    expect(cards.map(c => c.querySelector('[aria-label="Plan name"]').value)).toEqual(['Free', 'Pro', 'Team'])
    const pro = cards[1]
    await type(pro.querySelector('[aria-label="Credits a month"]'), '1000')
    await type(pro.querySelector('[aria-label="Own gyms"]'), '5')
    await click(btn('Save what Pro allows', pro))
    expect(mocks.calls.find(c => c[0] === 'plan')[1]).toEqual({ id: 'pro', name: 'Pro', active: true, rights: { ai: true, channels: true, gyms: 5, credits: 1000, models: { chat: '', coach: '' } } })
    expect(pro.querySelector('[aria-label="Price a month"]').value).toBe('9.99')
    await type(pro.querySelector('[aria-label="Price a month"]'), '12.99')
    await type(pro.querySelector('[aria-label="Price a year"]'), '99')
    await click(btn('Save prices', pro))
    expect(mocks.calls.filter(c => c[0] === 'price').map(c => c[1])).toEqual([
      { id: 'pro-month', plan: 'pro', amount: 1299, currency: 'USD', interval: 'month', trialDays: 7 },
      { id: 'pro-year', plan: 'pro', amount: 9900, currency: 'USD', interval: 'year', trialDays: 7 },
    ])
    // The free plan has rights to set, and nothing to sell.
    expect(btn('Save prices', cards[0])).toBeUndefined()
    await type(field('Credits for Week of meals'), '30')
    const costsCard = [...host.querySelectorAll('.cpt-card')].find(c => c.textContent.startsWith('Credits per AI action'))
    await click(btn('Save', costsCard))
    expect(mocks.calls.find(c => c[0] === 'costs')[1]).toMatchObject({ diet: 30, chat: 1 })
    await type(field('Pack credits'), '1000')
    await type(field('Pack price'), '12')
    await click(btn('Add or change a pack'))
    expect(mocks.calls.filter(c => c[0] === 'price').pop()[1]).toEqual({ id: 'pack-1000', amount: 1200, currency: 'USD', credits: 1000, active: true })
    await type(field('New plan id'), 'plus')
    await type(field('New plan name'), 'Plus')
    await click(btn('Make the plan'))
    expect(mocks.calls.filter(c => c[0] === 'plan').pop()[1]).toMatchObject({ id: 'plus', name: 'Plus', rights: { ai: true, credits: 600 } })
  })
})
