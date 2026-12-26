// @vitest-environment happy-dom
// Settings → AI Settings: the go-ahead for AI, and six switches for what the coach may look at.
import React, { act } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createRoot } from 'react-dom/client'

const mocks = vi.hoisted(() => ({ saved: [], fail: false, profile: null }))
vi.mock('../lib/agent-api.js', () => ({
  agentOn: st => !!st?.user && !!st?.config?.agent,
  agentStatus: vi.fn(() => Promise.resolve({ profile: mocks.profile })),
  agentLink: vi.fn(), agentUnlink: vi.fn(),
  agentSaveProfile: vi.fn(p => { mocks.saved.push(p); return mocks.fail ? Promise.reject(new Error('offline')) : Promise.resolve({ profile: { ...mocks.profile, ...p } }) }),
}))
vi.mock('react-router-dom', () => ({ useNavigate: () => vi.fn() }))
const { DEF, useStore } = await import('../store/useStore.js')
const { useUI } = await import('../store/useUI.js')
const { default: AiSharingPage, AiSharingSwitches, SHARE_KEYS, allShared } = await import('./AiSharing.jsx')
const { CONSENT_VERSION } = await import('../lib/coach.js')

let host, root
const render = async el => {
  host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host)
  await act(async () => { root.render(el) })
}
const row = text => [...host.querySelectorAll('.lrow')].find(r => r.querySelector('.lrow-t')?.textContent === text)
const sw = text => row(text).querySelector('[role="switch"]')
const button = text => [...host.querySelectorAll('button')].find(b => b.textContent.trim() === text)
const click = el => act(async () => { el.click() })
const PERMS = { training: true, feedback: true, gyms: true, life: true, weight: false, health: false, nutrition: false }

beforeEach(() => {
  globalThis.IS_REACT_ACT_ENVIRONMENT = true
  mocks.saved = []; mocks.fail = false
  mocks.profile = { displayName: 'Öz', preferredChannel: 'app', permissions: { ...PERMS } }
  useUI.setState({ sheets: [], toast: vi.fn() })
  const S = structuredClone(DEF)
  S.coach = { ...(S.coach || {}), consent: { agreedAt: '2026-11-01T00:00:00.000Z', version: CONSENT_VERSION } }
  useStore.setState({ S, user: { id: 'u1' }, config: { agent: true } })
})
afterEach(() => { act(() => root.unmount()); host.remove() })

describe('share with AI', () => {
  it('shows the kinds as they are, and a switch saves the whole set with the rest of the profile', async () => {
    await render(<AiSharingPage />)
    expect(['Training', 'Exercise ratings', 'Gyms and equipment', 'About me and your day', 'Body weight', 'Health details', 'Nutrition'].map(t => sw(t).getAttribute('aria-checked')))
      .toEqual(['true', 'true', 'true', 'true', 'false', 'false', 'false'])
    await click(sw('Body weight'))
    expect(mocks.saved.at(-1)).toEqual({ displayName: 'Öz', preferredChannel: 'app', permissions: { ...PERMS, weight: true } })
    expect(sw('Body weight').getAttribute('aria-checked')).toBe('true')
    expect(sw('Health details').getAttribute('aria-checked')).toBe('false')   // its own switch
    await click(sw('Exercise ratings'))
    expect(mocks.saved.at(-1).permissions).toEqual({ ...PERMS, weight: true, feedback: false })
  })

  it('shares everything or nothing in one tap', async () => {
    await render(<AiSharingPage />)
    await click(button('Share nothing'))
    expect(mocks.saved.at(-1).permissions).toEqual(allShared(false))
    expect(SHARE_KEYS.every(k => mocks.saved.at(-1).permissions[k] === false)).toBe(true)
    expect(button('Share nothing').disabled).toBe(true)
    await click(button('Share everything'))
    expect(mocks.saved.at(-1).permissions).toEqual(allShared(true))
    expect(button('Share everything').disabled).toBe(true)
  })

  it('a save that fails puts the switch back and says so', async () => {
    mocks.fail = true
    await render(<AiSharingPage />)
    await click(sw('Nutrition'))
    expect(sw('Nutrition').getAttribute('aria-checked')).toBe('false')
    expect(useUI.getState().toast).toHaveBeenCalledWith('Could not save. Check your connection and try again.')
  })

  it('nothing about AI shows until the person switches it on, and says the rules need no AI', async () => {
    useStore.setState(s => ({ S: { ...s.S, coach: { ...s.S.coach, consent: null } } }))
    await render(<AiSharingPage />)
    expect(sw('Use the AI coach').getAttribute('aria-checked')).toBe('false')
    expect(row('Body weight')).toBeUndefined()
    await click(sw('Use the AI coach'))
    expect(useStore.getState().S.coach.consent.agreedAt).toBeTruthy()
    expect(row('Body weight')).toBeTruthy()
    await click(sw('Use the AI coach'))
    expect(useStore.getState().S.coach.consent).toBe(null)
    expect(row('Body weight')).toBeUndefined()
    expect(host.textContent).toContain('No AI is involved')
  })

  it('without the chat coach on this server only the go-ahead is there', async () => {
    useStore.setState({ config: { agent: false } })
    await render(<AiSharingPage />)
    expect(row('Use the AI coach')).toBeTruthy()
    expect(row('Body weight')).toBeUndefined()
  })

  it('the switches alone fill in what a stored choice does not say', async () => {
    const onChange = vi.fn()
    await render(<AiSharingSwitches permissions={{ training: true, gyms: true, health: false, nutrition: false }} onChange={onChange} />)
    await click(sw('Health details'))
    expect(onChange).toHaveBeenCalledWith({ training: true, feedback: false, gyms: true, life: true, weight: false, health: true, nutrition: false })
  })
})
