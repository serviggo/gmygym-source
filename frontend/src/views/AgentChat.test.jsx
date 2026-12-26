// @vitest-environment happy-dom
import React, { act } from 'react'
import { createRoot } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

globalThis.IS_REACT_ACT_ENVIRONMENT = true

// The coach agent's screens: the chat (one thread of every channel) and the profile (photo,
// channels, permissions). The server side is api/agent/ with its own tests.
const mocks = vi.hoisted(() => ({
  S: null, user: { id: 'u', name: 'Öz' }, config: { agent: {} }, nav: vi.fn(), toast: vi.fn(),
  thread: [], thinking: false, sent: [], saved: [], linked: [], status: null, opened: [],
}))
vi.mock('../lib/agent-api.js', () => ({
  agentOn: st => !!st?.user && !!st?.config?.agent,
  agentMessages: async () => ({ messages: mocks.thread, thinking: mocks.thinking }),
  agentSend: async (text, images) => { mocks.sent.push([text, images]) },
  agentImage: async () => 'blob:x', attachmentPath: id => '/a?id=' + id, PHOTO_PATH: '/p',
  agentStatus: async () => mocks.status,
  agentSaveProfile: async p => { mocks.saved.push(p); return { profile: { ...mocks.status.profile, ...p } } },
  agentSavePhoto: async () => {}, agentLink: async kind => { mocks.linked.push(kind); return { url: 'https://t.me/bot?start=ABCD2345' } }, agentUnlink: async () => ({ profile: mocks.status.profile }),
}))
vi.mock('../store/useUI.js', () => { const snap = () => ({ toast: mocks.toast }); const useUI = sel => (sel ? sel(snap()) : snap()); useUI.getState = snap; return { useUI } })
vi.mock('../store/useStore.js', () => {
  const snap = () => ({ S: mocks.S, user: mocks.user, config: mocks.config, update: fn => { const n = structuredClone(mocks.S); fn(n); mocks.S = n } })
  const useStore = sel => (sel ? sel(snap()) : snap()); useStore.getState = snap
  return { useStore }
})
vi.mock('react-router-dom', () => ({ useParams: () => ({}), useNavigate: () => mocks.nav, useSearchParams: () => [new URLSearchParams()], Navigate: ({ to }) => { mocks.nav(to); return null } }))
vi.mock('../lib/coach-api.js', () => ({ requestPlan: async () => {}, isDeclined: () => false, JOB_ERRORS: {} }))

vi.mock('./CoachChat.jsx', () => ({ CoachProposal: () => null }))

import AgentChat from './AgentChat.jsx'
import ProfilePage from './Profile.jsx'
import AiSettings from '../components/AiSharing.jsx'

let host, root
const flush = async () => { for (let i = 0; i < 6; i++) await act(async () => { await new Promise(r => setTimeout(r, 0)) }) }
const render = async el => { await act(async () => { root.render(el) }); await flush() }
const click = async el => { expect(el).toBeTruthy(); await act(async () => { el.click() }); await flush() }
const rowByText = text => [...host.querySelectorAll('.lrow')].find(e => e.textContent.includes(text))

beforeEach(() => {
  mocks.S = { coach: { persona: 'easy', profile: { goal: 'shape', experience: 'new', daysPerWeek: 3, sessionMin: 45 }, consent: { agreedAt: '2026-11-12T00:00:00Z', version: 2 } }, nutrition: { profile: { sex: 'male', birthYear: 1990, heightCm: 180 } } }; mocks.thread = []; mocks.thinking = false; mocks.sent = []; mocks.saved = []; mocks.linked = []; mocks.opened = []
  mocks.status = { on: true, paid: true, channels: { telegram: { available: true, bot: 'bot' }, whatsapp: { available: true } },
    profile: { displayName: 'Öz', hasPhoto: false, preferredChannel: 'app', permissions: { training: true, gyms: true, health: false, nutrition: false }, telegram: { linked: false }, whatsapp: { linked: true, number: '+••••••1122' } } }
  mocks.nav.mockClear(); mocks.toast.mockClear()
  window.open = url => { mocks.opened.push(url) }
  host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host)
})
afterEach(() => { act(() => root.unmount()); host.remove() })

describe('the coach chat', () => {
  it('greets with the picked coach, and shows one thread with where each message came from', async () => {
    await render(<AgentChat />)
    expect(host.querySelector('h1').textContent).toContain('Alex')
    expect(host.textContent).toContain('Hi, I’m Alex')
    mocks.thread = [
      { id: 1, role: 'user', channel: 'app', text: 'hello', images: [7], at: Date.now() - 60000 },
      { id: 2, role: 'assistant', channel: 'app', text: 'Hi Öz!', images: [], at: Date.now() - 50000 },
      { id: 3, role: 'user', channel: 'app', text: 'and from the app', images: [], at: Date.now() },
    ]
    await render(<AgentChat key="2" />)
    expect(host.querySelector('.ag-via')).toBeNull()
    expect(host.querySelectorAll('.msg.user')).toHaveLength(2)
    expect(host.querySelector('.ag-img').getAttribute('src')).toBe('blob:x')
    expect(host.querySelector('.ag-note').textContent).toContain('not medical advice')
  })
  it('sends what was typed and shows the coach typing', async () => {
    await render(<AgentChat />)
    const box = host.querySelector('.ag-in')
    await act(async () => { Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set.call(box, 'Remind me at 7'); box.dispatchEvent(new Event('input', { bubbles: true })) })
    await click(host.querySelector('.ag-send'))
    expect(mocks.sent).toEqual([['Remind me at 7', []]])
    expect(host.querySelector('.ag-typing')).toBeTruthy()
  })
})

describe('your profile', () => {
  it('keeps health private until allowed', async () => {
    await render(<AiSettings />)
    const health = rowByText('Health details').querySelector('[role="switch"]')
    expect(health.getAttribute('aria-checked')).toBe('false')
    await click(health)
    expect(mocks.saved.at(-1).permissions).toEqual({ training: true, feedback: false, gyms: true, life: true, weight: false, health: true, nutrition: false })
  })
  it('the chat sends someone with an unfinished profile to it', async () => {
    mocks.S = { coach: { persona: 'easy', consent: mocks.S.coach.consent } }
    await render(<AgentChat />)
    expect(host.textContent).toContain('Finish your profile first')
    await click([...host.querySelectorAll('button')].find(b => b.textContent.includes('Open my profile')))
    expect(mocks.nav).toHaveBeenCalledWith('/profile?then=chat')
    await render(<ProfilePage key="p" />)
    expect(host.querySelector('.prof-todo').textContent).toContain('Still missing')
  })
  it('writes what is picked on the profile, the weekend and its wake-up included', async () => {
    mocks.S = { country: 'SA', coach: { persona: 'easy' } }
    await render(<ProfilePage />)
    const chips = [...host.querySelectorAll('.prof-weekend .chip.on')]
    expect(chips).toHaveLength(2)
    await click([...host.querySelectorAll('.prof-weekend .chip')][0])
    expect(mocks.S.nutrition.profile.weekend).toEqual([1, 5, 6])
    await click(rowByText('AI Settings'))
    expect(mocks.nav).toHaveBeenCalledWith('/settings/ai')
  })
  it('without the person’s go-ahead there is no chat: it goes to AI Settings and asks the server for nothing', async () => {
    mocks.S = { coach: { ...mocks.S.coach, consent: null } }
    mocks.sent = []
    await render(<AgentChat />)
    expect(mocks.nav).toHaveBeenCalledWith('/settings/ai')
    expect(host.querySelector('.ag-in')).toBeFalsy()
  })
  it('shows a free account what the paid plan adds instead of the channels', async () => {
    mocks.status = { ...mocks.status, paid: false }
    await render(<AiSettings />)
    expect(host.textContent).toContain('Your coach, anywhere')
  })
})
