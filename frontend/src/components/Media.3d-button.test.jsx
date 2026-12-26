// @vitest-environment happy-dom
// The original animation first, the 3D movement on a tap of 3D (the owner's call, 2026-11-20).
import React, { act } from 'react'
import { createRoot } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

globalThis.IS_REACT_ACT_ENVIRONMENT = true

vi.mock('../store/useStore.js', () => {
  const snap = () => ({ S: { gifSize: 'full' }, update: () => {} })
  const useStore = selector => selector(snap())
  useStore.getState = snap
  return { useStore }
})
vi.mock('../lib/anim3d.js', async orig => ({
  ...(await orig()),
  anim3dFor: ex => (ex?.id === '0032' ? { module: 'm', assets: 'a/', anim: 'x', views: ['clothed'] } : null),
  canPlay3dHere: () => true,
}))
vi.mock('./Exercise3D.jsx', () => ({ default: () => <div className="fake3d" /> }))

const { default: Media } = await import('./Media.jsx')
const { useUI } = await import('../store/useUI.js')
const WITH_3D = { id: '0032', n: 'barbell deadlift', gif: '0032.mp4', img: '0032.webp' }
const WITHOUT = { id: '0576', n: 'lever chest press', gif: '0576.mp4', img: '0576.webp' }

let host, root
beforeEach(() => { useUI.setState({ view3d: {} }); host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host) })
afterEach(() => { act(() => root.unmount()); host.remove() })
const mount = ex => act(() => root.render(<Media ex={ex} />))

describe('the 3D button on an exercise', () => {
  it('opens on the original animation, plays the 3D movement on a tap, and goes back on another', () => {
    mount(WITH_3D)
    expect(host.querySelector('.fake3d')).toBe(null)
    expect(host.querySelector('video, img')).not.toBe(null)
    const btn = () => host.querySelector('.btn3d')
    expect(btn().getAttribute('aria-pressed')).toBe('false')
    act(() => btn().click())
    expect(host.querySelector('.fake3d')).not.toBe(null)
    expect(btn().getAttribute('aria-pressed')).toBe('true')
    act(() => btn().click())
    expect(host.querySelector('.fake3d')).toBe(null)
  })
  it('is not there for an exercise without a 3D movement', () => {
    mount(WITHOUT)
    expect(host.querySelector('.btn3d')).toBe(null)
  })
})
