// @vitest-environment happy-dom
import React, { act } from 'react'
import { createRoot } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
globalThis.IS_REACT_ACT_ENVIRONMENT = true
// The account's photo (components/ProfilePhoto.jsx): the circle, and the copy Home's header uses,
// against a stand-in for the coach agent's routes (lib/agent-api.js).
const mocks = vi.hoisted(() => ({ st: null, hasPhoto: true, calls: [] }))
vi.mock('../lib/agent-api.js', () => ({
  agentOn: st => !!st?.user && !!st?.config?.agent,
  agentStatus: async () => { mocks.calls.push('status'); return { profile: { hasPhoto: mocks.hasPhoto } } },
  agentImage: async () => { mocks.calls.push('image'); return 'blob:photo' },
  PHOTO_PATH: '/api/agent/profile/photo',
}))
vi.mock('../store/useStore.js', () => {
  const useStore = sel => (sel ? sel(mocks.st) : mocks.st)
  useStore.getState = () => mocks.st
  return { useStore }
})
import { ProfilePhoto, useProfilePhoto, rememberProfilePhoto } from './ProfilePhoto.jsx'

let host, root
const flush = async () => { for (let i = 0; i < 4; i++) await act(async () => { await new Promise(r => setTimeout(r, 0)) }) }
const render = async el => { await act(async () => { root.render(el) }); await flush() }
function HeaderPhoto() { return <ProfilePhoto src={useProfilePhoto()} name="ozkan" size={36} /> }

beforeEach(() => {
  host = document.createElement('div'); document.body.append(host); root = createRoot(host)
  mocks.calls = []; mocks.hasPhoto = true
  rememberProfilePhoto(null, null)
})
afterEach(async () => { await act(async () => root.unmount()); host.remove() })

describe('the profile photo', () => {
  it('shows the first letter of the name when there is no photo', async () => {
    await render(<ProfilePhoto name="ozkan" size={36} />)
    expect(host.textContent).toBe('O')
    expect(host.querySelector('img')).toBeNull()
  })

  it('shows the photo the coach keeps, fetched once for the account', async () => {
    mocks.st = { user: { id: 'u1', name: 'ozkan' }, config: { agent: true } }
    await render(<HeaderPhoto />)
    expect(host.querySelector('img').getAttribute('src')).toBe('blob:photo')
    await render(<><HeaderPhoto /><HeaderPhoto /></>)
    expect(mocks.calls).toEqual(['status', 'image'])
  })

  it('shows the initial without the coach, and asks nothing of the server', async () => {
    mocks.st = { user: { id: 'u2', name: 'ozkan' }, config: { agent: false } }
    await render(<HeaderPhoto />)
    expect(host.textContent).toBe('O')
    expect(mocks.calls).toEqual([])
  })

  it('takes a new photo from the Profile screen at once', async () => {
    mocks.st = { user: { id: 'u3', name: 'ozkan' }, config: { agent: true } }
    mocks.hasPhoto = false
    await render(<HeaderPhoto />)
    expect(host.querySelector('img')).toBeNull()
    await act(async () => { rememberProfilePhoto('u3', 'blob:new') })
    expect(host.querySelector('img').getAttribute('src')).toBe('blob:new')
  })
})
