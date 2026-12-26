// @vitest-environment happy-dom
import React, { act } from 'react'
import { createRoot } from 'react-dom/client'
import { afterEach, describe, expect, it, vi } from 'vitest'

globalThis.IS_REACT_ACT_ENVIRONMENT = true

// In a list the still shows first and the looping picture takes its place only once the row has stayed on screen a
// moment and the loop has arrived (owner, 2026-12-05: search was slow on the iPhone Duo, every letter fetched and
// decoded some forty loops).
vi.mock('../store/useStore.js', () => ({ useStore: () => null }))
vi.mock('../lib/anim3d.js', async (orig) => ({ ...(await orig()), thumb3dFor: (ex, o = {}) => (ex.id === 'm' ? (o.loop ? 'm.loop.webp' : 'm.webp') : null) }))
vi.mock('../lib/exercises.js', async (orig) => ({ ...(await orig()), imgSrc: (ex) => (ex.id === 'm' ? 'm.webp' : null) }))

let seen = null
class IO { constructor(cb) { this.cb = cb; seen = this } observe(el) { this.el = el } unobserve() {} disconnect() {} }
const loads = []
class FakeImage { set src(v) { this._src = v; loads.push(this) } get src() { return this._src } }

const mounted = []
function mount(el) {
  const host = document.createElement('div'); document.body.appendChild(host)
  const root = createRoot(host); mounted.push({ root, host }); act(() => root.render(el)); return host
}
afterEach(() => { act(() => { mounted.splice(0).forEach(({ root, host }) => { root.unmount(); host.remove() }) }); vi.useRealTimers(); vi.unstubAllGlobals(); loads.length = 0 })

describe('Thumb in a list', () => {
  it('shows the still, then the loop once the row has stayed in view and the loop has loaded', async () => {
    vi.useFakeTimers(); vi.stubGlobal('IntersectionObserver', IO); vi.stubGlobal('Image', FakeImage)
    const { Thumb } = await import('./Media.jsx')
    const host = mount(<Thumb ex={{ id: 'm', img: 'm.webp' }} />)
    const src = () => host.querySelector('img.thumb').getAttribute('src')
    expect(src()).toMatch(/m\.webp$/)
    act(() => { seen.cb([{ target: seen.el, isIntersecting: true }]) })
    act(() => { vi.advanceTimersByTime(300) })
    expect(loads).toHaveLength(0)                       // not yet: it has to stay a moment
    act(() => { vi.advanceTimersByTime(400) })
    expect(loads).toHaveLength(1)
    expect(src()).toMatch(/m\.webp$/)                   // still the still until the loop has arrived
    act(() => { loads[0].onload() })
    expect(src()).toMatch(/m\.loop\.webp$/)
  })
  it('a row that scrolls away before the moment is up never fetches its loop', async () => {
    vi.useFakeTimers(); vi.stubGlobal('IntersectionObserver', IO); vi.stubGlobal('Image', FakeImage)
    const { Thumb } = await import('./Media.jsx')
    mount(<Thumb ex={{ id: 'm', img: 'm.webp' }} />)
    act(() => { seen.cb([{ target: seen.el, isIntersecting: true }]) })
    act(() => { vi.advanceTimersByTime(200); seen.cb([{ target: seen.el, isIntersecting: false }]) })
    act(() => { vi.advanceTimersByTime(2000) })
    expect(loads).toHaveLength(0)
  })
})
