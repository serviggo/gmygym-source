// @vitest-environment happy-dom
import React, { act } from 'react'
import { createRoot } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import Login from './Login.jsx'

globalThis.IS_REACT_ACT_ENVIRONMENT = true

/* The sign-in screen with Microsoft sign-in (config.microsoft): beside Google on a Google-only
   server, beside the passkey elsewhere, and on the sign-up sheet. What the server's way back says
   (?microsoft=<why not>) stays on screen until read. */
const mocks = vi.hoisted(() => {
  const state = { webauthn: true, config: null, sheets: [] }
  state.snapshot = () => ({
    config: state.config, S: {},
    setUser: vi.fn(), adoptProfile: vi.fn(), setGuest: vi.fn(), loadConfig: vi.fn(async () => state.config),
    pushState: vi.fn(), pullState: vi.fn(),
  })
  return state
})
vi.mock('../store/useStore.js', () => {
  const useStore = selector => selector ? selector(mocks.snapshot()) : mocks.snapshot()
  useStore.getState = mocks.snapshot
  return { useStore, hasData: () => false }
})
vi.mock('../store/useUI.js', () => {
  const snap = () => ({ toast: vi.fn(), openSheet: render => { mocks.sheets.push(render); return {} } })
  const useUI = selector => selector ? selector(snap()) : snap()
  useUI.getState = snap
  return { useUI }
})
vi.mock('../lib/api.js', () => ({
  webauthnOK: () => mocks.webauthn, passkeyLogin: vi.fn(), passkeyRegister: vi.fn(), BIO: 'your fingerprint', bio: () => 'your fingerprint',
  api: vi.fn(), passkeyAssertion: vi.fn(), passwordLogin: vi.fn(), passwordRegister: vi.fn(), passwordResetRedeem: vi.fn(),
}))
vi.mock('../lib/demo.js', () => ({ DEMO: false, REPO: 'https://example.invalid' }))
vi.mock('../sheets.jsx', () => ({ askAddDeviceData: vi.fn(), confirmSheet: vi.fn() }))

const mounted = []
function mount(el) {
  const host = document.createElement('div')
  document.body.appendChild(host)
  const root = createRoot(host)
  mounted.push({ root, host })
  act(() => root.render(el))
  return host
}
const buttons = host => [...host.querySelectorAll('button')].map(b => b.textContent)
const button = (host, text) => [...host.querySelectorAll('button')].find(b => b.textContent === text)

beforeEach(() => { mocks.webauthn = true; mocks.config = null; mocks.sheets.length = 0 })
afterEach(() => { act(() => { mounted.splice(0).forEach(({ root, host }) => { root.unmount(); host.remove() }) }) })

describe('Login with Microsoft sign-in', () => {
  it('a server without it shows no Microsoft button', () => {
    mocks.config = { google_login: true, google_only: true }
    expect(buttons(mount(<Login />))).toEqual(['Continue with Google'])
  })

  it('Google only: Google and Microsoft, nothing else', () => {
    mocks.config = { google_login: true, google_only: true, microsoft: true, allow_guest: true }
    expect(buttons(mount(<Login />))).toEqual(['Continue with Google', 'Continue with Microsoft'])
  })

  it('elsewhere it comes before the passkey, which is then no longer the primary button', () => {
    mocks.config = { microsoft: true }
    const page = mount(<Login />)
    const b = buttons(page)
    expect(b[0]).toBe('Continue with Microsoft')
    expect(b).toContain('Sign in with passkey')
    expect(button(page, 'Sign in with passkey').className).not.toMatch(/primary/)
  })

  it('in Microsoft\'s own colours, with its four-square logo', () => {
    mocks.config = { microsoft: true }
    const b = button(mount(<Login />), 'Continue with Microsoft')
    expect(b.className).toMatch(/\bbrand-ms\b/)
    expect([...b.querySelectorAll('rect')].map(r => r.getAttribute('fill'))).toEqual(['#f25022', '#7fba00', '#00a4ef', '#ffb900'])
  })

  it('the button sends the browser to the server, which sends it on to Microsoft', () => {
    mocks.config = { google_login: true, google_only: true, microsoft: true }
    const assign = vi.fn()
    vi.stubGlobal('location', { ...window.location, assign, pathname: '/', search: '', hash: '' })
    const page = mount(<Login />)
    act(() => button(page, 'Continue with Microsoft').click())
    expect(assign).toHaveBeenCalledTimes(1)
    expect(assign.mock.calls[0][0]).toMatch(/\/api\/login\/microsoft$/)
    vi.unstubAllGlobals()
  })

  it('the sign-up sheet offers it too', () => {
    mocks.config = { microsoft: true }
    const page = mount(<Login />)
    act(() => button(page, 'Create new profile').click())
    const sheet = mount(mocks.sheets[0](() => {}))
    expect(buttons(sheet)).toContain('Continue with Microsoft')
  })

  it('what the way back says stays on screen, and leaves the address', () => {
    mocks.config = { google_login: true, google_only: true, microsoft: true }
    window.history.replaceState(null, '', '/?microsoft=exists')
    const page = mount(<Login />)
    expect(page.querySelector('[role="alert"]').textContent).toMatch(/A profile with this email address already exists/)
    expect(window.location.search).toBe('')
    window.history.replaceState(null, '', '/?microsoft=cancelled')
    expect(mount(<Login />).querySelector('[role="alert"]').textContent).toBe('Microsoft sign-in was cancelled.')
    window.history.replaceState(null, '', '/')
  })
})
