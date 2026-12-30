// @vitest-environment happy-dom
import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest'
import { act } from 'react'
import { createRoot } from 'react-dom/client'

globalThis.IS_REACT_ACT_ENVIRONMENT = true

/* What the Message Center opens on. Without the consent for AI a coach's chat sends you to AI
 * Settings, so the page must not open one by itself: people and notices stay in reach. */
const m = vi.hoisted(() => ({ nav: vi.fn(), S: null, threads: [] }))
vi.mock('react-router-dom', () => ({ useNavigate: () => m.nav, useParams: () => ({}) }))
vi.mock('../store/useStore.js', () => ({ useStore: sel => sel({ S: m.S, user: { id: 'u' }, config: { agent: true, messages: true } }) }))
vi.mock('../store/useUI.js', () => ({ useUI: sel => sel({ openSheet: vi.fn(), toast: vi.fn() }) }))
vi.mock('../lib/agent-api.js', () => ({ agentOn: () => true }))
vi.mock('../lib/messages-api.js', () => ({ msgThreads: async () => ({ threads: m.threads }), proGet: async () => ({ pro: null }) }))
vi.mock('../components/MessageSheets.jsx', () => ({ AddSheet: () => null, AdminSheet: () => null, ProSheet: () => null, roleLabel: r => r }))
vi.mock('./AgentChat.jsx', () => ({ default: () => null }))
vi.mock('./MessageThread.jsx', () => ({ default: () => null }))

import MessageCenter from './MessageCenter.jsx'
import { CONSENT_VERSION } from '../lib/coach.js'

let host, root
const open = async () => {
  await act(async () => { root.render(<MessageCenter />) })
  await act(async () => { await new Promise(r => setTimeout(r, 5)) })
}
beforeEach(() => { m.nav.mockClear(); m.threads = []; m.S = {}; localStorage.clear(); host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host) })
afterEach(() => { act(() => root.unmount()); host.remove() })

describe('Message Center', () => {
  it('stays on its own page before AI is allowed', async () => {
    await open()
    expect(m.nav).not.toHaveBeenCalled()
    expect(host.textContent).toContain('Message Center')
  })
  it('opens the notices before AI is allowed, when there are some', async () => {
    m.threads = [{ id: 7, kind: 'notice', name: 'gmygym', updatedAt: 1 }]
    await open()
    expect(m.nav).toHaveBeenCalledWith('/messages/t/7', { replace: true })
  })
  it('opens the coach once AI is allowed', async () => {
    m.S = { coach: { consent: { agreedAt: 1, version: CONSENT_VERSION } } }
    await open()
    expect(m.nav.mock.calls[0][0]).toMatch(/^\/messages\/ai\//)
  })
})
