// @vitest-environment happy-dom
import React, { act } from 'react'
import { createRoot } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import Login from './Login.jsx'

globalThis.IS_REACT_ACT_ENVIRONMENT = true

/* The sign-in screen with Apple on the website (config.apple_web). `apple` alone is the iPhone app's
   sign-in and shows no button here. */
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

describe('Login with Apple sign-in on the website', () => {
  afterEach(() => window.history.replaceState(null, '', '/'))

  it('the app-only setting shows no button on the website', () => {
    mocks.config = { google_login: true, google_only: true, apple: true }
    expect(buttons(mount(<Login />))).toEqual(['Continue with Google'])
  })

  it('Google only: Google, Apple and Microsoft, in that order', () => {
    mocks.config = { google_login: true, google_only: true, apple_web: true }
    expect(buttons(mount(<Login />))).toEqual(['Continue with Google', 'Continue with Apple'])
    mocks.config = { ...mocks.config, microsoft: true }
    expect(buttons(mount(<Login />))).toEqual(['Continue with Google', 'Continue with Apple', 'Continue with Microsoft'])
  })

  it('what Apple\'s way back says stays on screen, and leaves the address bar', () => {
    window.history.replaceState(null, '', '/?apple=cancelled')
    mocks.config = { google_login: true, google_only: true, apple_web: true }
    const page = mount(<Login />)
    expect(page.querySelector('[role=alert]').textContent).toBe('Apple sign-in was cancelled.')
    expect(window.location.search).toBe('')
  })
})
