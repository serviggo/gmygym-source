// @vitest-environment happy-dom
import React, { act } from 'react'
import { createRoot } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

globalThis.IS_REACT_ACT_ENVIRONMENT = true

// Help and support (views/Support.jsx, components/HelpHomeCard.jsx): the questions, the form
// and the conversation, against a stand-in for the server (lib/support-api.js).
const mocks = vi.hoisted(() => ({ st: null, nav: vi.fn(), toast: vi.fn(), params: '', state: null, id: '7', calls: [], tickets: [], ticket: null }))
vi.mock('../lib/support-api.js', () => ({
  supportOn: st => !!st?.user && !!st?.config?.support,
  myTickets: async () => ({ tickets: mocks.tickets, unread: mocks.tickets.filter(x => x.unread).length }),
  myTicket: async id => { mocks.calls.push(['get', id]); return structuredClone(mocks.ticket) },
  newTicket: async body => { mocks.calls.push(['new', body]); return { ticket: { id: 42 } } },
  replyTicket: async (id, body, images) => { mocks.calls.push(['reply', id, body, images]); const t = structuredClone(mocks.ticket); t.messages.push({ id: 99, author: 'user', body, images: [], at: new Date().toISOString() }); t.ticket.status = 'open'; return t },
  setTicketStatus: async (id, status) => { mocks.calls.push(['status', id, status]); const t = structuredClone(mocks.ticket); t.ticket.status = status; return t },
  rateTicket: async (id, n) => { mocks.calls.push(['rate', id, n]); return { ticket: { ...mocks.ticket.ticket, rating: n } } },
  supportImage: async () => 'blob:x',
}))
vi.mock('../store/useUI.js', () => {
  const snap = () => ({ toast: mocks.toast })
  const useUI = sel => (sel ? sel(snap()) : snap())
  useUI.getState = snap
  return { useUI }
})
vi.mock('../store/useStore.js', () => {
  const useStore = sel => (sel ? sel(mocks.st) : mocks.st)
  useStore.getState = () => mocks.st
  return { useStore }
})
vi.mock('react-router-dom', () => ({
  useNavigate: () => mocks.nav, useParams: () => ({ id: mocks.id }),
  useSearchParams: () => [new URLSearchParams(mocks.params)], useLocation: () => ({ state: mocks.state }),
}))

import { HelpPage, NewRequestPage, TicketPage } from './Support.jsx'
import HelpHomeCard from '../components/HelpHomeCard.jsx'
import HelpButton from '../components/HelpButton.jsx'
import { COMPANY } from '../lib/brand.js'

let host, root
const flush = async () => { for (let i = 0; i < 4; i++) await act(async () => { await new Promise(r => setTimeout(r, 0)) }) }
const render = async el => { await act(async () => { root.render(el) }); await flush() }
const click = async el => { await act(async () => { el.click() }); await flush() }
const btn = text => [...host.querySelectorAll('button')].find(b => b.textContent.trim() === text)
const type = async (el, v) => {
  const proto = el.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype
  await act(async () => { Object.getOwnPropertyDescriptor(proto, 'value').set.call(el, v); el.dispatchEvent(new Event('input', { bubbles: true })) })
}
const signedIn = { user: { id: 'ana', name: 'Ana' }, config: { support: true }, S: { unit: 'kg' } }

beforeEach(() => {
  mocks.st = signedIn; mocks.params = ''; mocks.state = null; mocks.calls = []; mocks.tickets = []
  mocks.nav.mockClear(); mocks.toast.mockClear(); localStorage.clear()
  mocks.ticket = { ticket: { id: 7, ref: '#7', subject: 'Timer stops', category: 'problem', status: 'pending', unread: false, rating: null }, messages: [
    { id: 1, author: 'user', body: 'The timer stops.', images: [5], at: new Date().toISOString() },
    { id: 2, author: 'staff', name: 'Özkan', body: 'Does it happen with the screen on?', images: [], at: new Date().toISOString() },
  ] }
  host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host)
})
afterEach(() => { act(() => root.unmount()); host.remove() })

describe('the help centre', () => {
  it('shows the questions by topic, opens one, and finds them by search', async () => {
    await render(<HelpPage />)
    expect([...host.querySelectorAll('.sup-topic .sect-t')].map(e => e.textContent)).toEqual(['Getting started', 'Training and gyms', 'Plans and payments', 'Account and data'])
    const q = [...host.querySelectorAll('.sup-faq-q')].find(b => b.textContent === 'What are AI credits?')
    expect(host.querySelector('.sup-faq-a')).toBeNull()
    await click(q)
    expect(host.querySelector('.sup-faq-a').textContent).toMatch(/monthly allowance/)
    await type(host.querySelector('.sup-hero input'), 'cancel')
    expect([...host.querySelectorAll('.sup-faq-q')].map(b => b.textContent)).toEqual(['How do I cancel or change my subscription?'])
    await type(host.querySelector('.sup-hero input'), 'zebra')
    expect(host.textContent).toContain('Nothing found.')
  })
  it('opens on the question Home linked to', async () => {
    mocks.params = 'faq=exercises'
    await render(<HelpPage />)
    expect(host.querySelector('#faq-exercises .sup-faq-a').textContent).toMatch(/equipment of the gym/)
  })
  it('lists the person’s requests, news first marked, and leads to a new one', async () => {
    mocks.tickets = [{ id: 7, ref: '#7', subject: 'Timer stops', category: 'problem', status: 'pending', unread: true, updated: new Date().toISOString() }, { id: 3, ref: '#3', subject: 'Dark mode', category: 'idea', status: 'resolved', unread: false, updated: '2026-01-02T10:00:00Z' }]
    await render(<HelpPage />)
    const rows = [...host.querySelectorAll('.sup-trow')]
    expect(rows.map(r => r.querySelector('.sup-pill').textContent)).toEqual(['New reply', 'Solved'])
    await click(rows[0]); expect(mocks.nav).toHaveBeenLastCalledWith('/help/ticket/7')
    await click(btn('Contact usReport a problem, ask a question or share an idea'))
    expect(mocks.nav.mock.calls.at(-1)[0]).toBe('/help/new')
  })
  it('offers the email where the server takes no requests', async () => {
    mocks.st = { user: null, config: {}, S: {} }
    await render(<HelpPage />)
    // The email is afitapp's (lib/brand.js COMPANY); a build without one has none to offer.
    expect(host.textContent.includes('Email us')).toBe(!!COMPANY)
    expect(host.textContent).toContain('Sign in to send a request')
    expect(host.textContent).not.toContain('Contact us')
  })
})

describe('a new request', () => {
  it('asks for what is missing, then sends it with the device details', async () => {
    mocks.state = { from: '/settings' }
    await render(<NewRequestPage />)
    await click(btn('Send'))
    expect(mocks.toast).toHaveBeenLastCalledWith('Choose what it’s about.')
    await click(host.querySelector('[role="radio"]'))
    expect(host.querySelector('textarea').getAttribute('placeholder')).toMatch(/what happened/)
    await type(host.querySelector('input[aria-label="Subject"]'), 'Timer stops')
    await type(host.querySelector('textarea'), 'It stops after three sets.')
    await click(btn('See what is sent'))
    expect(host.querySelector('.sup-dev').textContent).toContain('/settings')
    await click(btn('Send'))
    const [, body] = mocks.calls.find(c => c[0] === 'new')
    expect(body).toMatchObject({ category: 'problem', subject: 'Timer stops', body: 'It stops after three sets.', images: [] })
    expect(body.context).toMatchObject({ unit: 'kg', page: '/settings', platform: 'web' })
    expect(mocks.nav).toHaveBeenLastCalledWith('/help/ticket/42', { replace: true })
    expect(localStorage.getItem('support_draft_v1')).toBeNull()
  })
  it('keeps a half-written request, and sends no device details when switched off', async () => {
    localStorage.setItem('support_draft_v1', JSON.stringify({ category: 'idea', subject: 'Dark mode', body: 'Please add a darker theme.' }))
    await render(<NewRequestPage />)
    expect(host.querySelector('input[aria-label="Subject"]').value).toBe('Dark mode')
    await click(host.querySelector('[role="switch"]'))
    await click(btn('Send'))
    expect(mocks.calls.find(c => c[0] === 'new')[1].context).toEqual({})
  })
})

describe('one request', () => {
  it('shows the conversation, sends a reply and marks it solved', async () => {
    await render(<TicketPage />)
    expect([...host.querySelectorAll('.sup-msg')].map(m => m.className)).toEqual(['sup-msg me', 'sup-msg team'])
    expect(host.querySelector('.sup-msg.team .sup-who').textContent).toMatch(/afitapp team · Özkan|team · Özkan/)
    expect(host.querySelector('.sup-shot img').getAttribute('src')).toBe('blob:x')
    await type(host.querySelector('.sup-compose textarea'), 'Yes, even then.')
    await click(host.querySelector('.sup-sendbtn'))
    expect(mocks.calls.find(c => c[0] === 'reply')).toEqual(['reply', 7, 'Yes, even then.', []])
    expect(host.querySelectorAll('.sup-msg')).toHaveLength(3)
    await click(btn('Mark as solved'))
    expect(mocks.calls.at(-1)).toEqual(['status', 7, 'resolved'])
    expect(host.textContent).toContain('How did we do?')
  })
  it('takes a rating once solved', async () => {
    mocks.ticket.ticket.status = 'resolved'
    await render(<TicketPage />)
    expect(btn('Mark as solved')).toBeUndefined()
    await click(host.querySelectorAll('.sup-stars button')[4])
    expect(mocks.calls.at(-1)).toEqual(['rate', 7, 5])
    expect(host.textContent).toContain('Thanks for your rating.')
  })
})

describe('in Home’s header', () => {
  it('is a question mark that opens Help and support', async () => {
    mocks.tickets = []
    await render(<HelpButton />)
    const b = host.querySelector('button')
    expect(b.getAttribute('aria-label')).toBe('Help and support')
    expect(host.querySelector('.tab-dot')).toBeNull()
    await click(b)
    expect(mocks.nav).toHaveBeenLastCalledWith('/help', { state: { from: '/home' } })
  })
  it('shows a dot, and says so, when the team has answered', async () => {
    mocks.tickets = [{ id: 7, unread: true }]
    await render(<HelpButton />)
    expect(host.querySelector('.tab-dot')).not.toBeNull()
    expect(host.querySelector('button').getAttribute('aria-label')).toBe('Help and support, 1 new reply from us')
  })
})

describe('on Home', () => {
  it('shows three questions and the news', async () => {
    mocks.tickets = [{ id: 7, unread: true }]
    await render(<HelpHomeCard />)
    expect(host.querySelectorAll('.sup-home-q button')).toHaveLength(3)
    expect(host.querySelector('.card-head-title').textContent).toBe('1 new reply from us')
    await click(host.querySelector('.sup-home-q button'))
    expect(mocks.nav).toHaveBeenLastCalledWith('/help?faq=devices')
  })
  it('keeps its open-Help cover inside the card, so a tap anywhere else on the page does not open Help', async () => {
    await render(<HelpHomeCard />)
    // CardHead `open` stretches .tap-main::after over the nearest positioned box: the card must be it
    const card = host.querySelector('.sup-home')
    expect(card.querySelector('.tap-main')).not.toBeNull()
    expect(card.classList.contains('tap-host')).toBe(true)
  })
})
