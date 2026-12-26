// @vitest-environment happy-dom
// Thumbs, a comment and the original clip instead of the 3D movement, on the exercise sheet,
// and "For you": the starting weight and calories from the person's own weigh-in.
import React, { act } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createRoot } from 'react-dom/client'
import { DEF, useStore } from '../store/useStore.js'
import { useUI } from '../store/useUI.js'
import { EXDB } from '../lib/exercises.js'

vi.mock('../lib/anim3d.js', async orig => ({ ...(await orig()), anim3dFor: ex => (ex?.id === '0294' ? { module: 'm', assets: 'a', anim: 'x', views: [] } : null), canPlay3dHere: () => true }))
const { default: ExerciseFeedback } = await import('./ExerciseFeedback.jsx')
const { default: ExerciseForYou } = await import('./ExerciseForYou.jsx')

const CURL = EXDB.find(e => e.id === '0294')
const BENCH = EXDB.find(e => e.n === 'barbell bench press')
const mounted = []
const render = el => {
  const host = document.createElement('div')
  document.body.appendChild(host)
  const root = createRoot(host)
  mounted.push(root)
  act(() => root.render(el))
  return host
}
const fb = id => useStore.getState().S.exFeedback?.[id]
beforeEach(() => {
  globalThis.IS_REACT_ACT_ENVIRONMENT = true
  useUI.setState({ sheets: [], toast: vi.fn(), view3d: {} })
  useStore.setState({ S: structuredClone(DEF), user: null })
})
afterEach(() => { act(() => { mounted.splice(0).forEach(r => r.unmount()) }) })

describe('exercise feedback', () => {
  const type = (box, value) => act(() => {
    Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set.call(box, value)
    box.dispatchEvent(new Event('input', { bubbles: true }))
  })
  const button = (host, text) => [...host.querySelectorAll('button')].find(b => b.textContent.includes(text))

  it('has no comment button of its own: the box opens with a thumb', () => {
    const host = render(<ExerciseFeedback ex={CURL} />)
    expect(host.querySelector('textarea')).toBe(null)
    expect(host.textContent).not.toContain('comment')
  })

  it('a thumbs down while 3D is on goes back to the original clip and asks what looks wrong', () => {
    act(() => useUI.getState().set3d(CURL.id, true))   // they tapped 3D on the animation (Media.jsx)
    const host = render(<ExerciseFeedback ex={CURL} />)
    act(() => host.querySelector('[aria-label="Thumbs down"]').click())
    expect(fb(CURL.id)).toMatchObject({ v: -1, on: '3d' })
    expect(useUI.getState().view3d[CURL.id]).toBe(false)
    const box = host.querySelector('textarea')
    expect(box.placeholder).toBe('What looks wrong or does not work? (optional)')
    expect(button(host, 'Send').disabled).toBe(true)
    type(box, 'The elbow moves forward')
    act(() => button(host, 'Send').click())
    expect(fb(CURL.id).c).toBe('The elbow moves forward')
    expect(host.querySelector('textarea')).toBe(null)
    // Their words stay under the thumbs; a tap opens them again.
    act(() => host.querySelector('.exfb-said').click())
    expect(host.querySelector('textarea').value).toBe('The elbow moves forward')
  })

  it('a rating with the original animation on screen is about the clip', () => {
    act(() => useUI.getState().set3d(CURL.id, false))
    const host = render(<ExerciseFeedback ex={CURL} />)
    act(() => host.querySelector('[aria-label="Thumbs up"]').click())
    expect(fb(CURL.id)).toMatchObject({ v: 1, on: 'clip' })
  })

  it('a thumbs up asks what they like, Skip keeps the rating, and the same thumb again takes it back', () => {
    const host = render(<ExerciseFeedback ex={BENCH} />)
    expect(host.textContent).not.toContain('Show the original clip')
    const up = host.querySelector('[aria-label="Thumbs up"]')
    act(() => up.click())
    expect(fb(BENCH.id)).toMatchObject({ v: 1, on: 'clip' })
    expect(host.querySelector('textarea').placeholder).toBe('What do you like about it? (optional)')
    act(() => button(host, 'Skip').click())
    expect(host.querySelector('textarea')).toBe(null)
    expect(fb(BENCH.id)).toMatchObject({ v: 1, c: '' })
    expect(up.getAttribute('aria-pressed')).toBe('true')
    act(() => up.click())
    expect(fb(BENCH.id).v).toBe(0)
    expect(host.querySelector('textarea')).toBe(null)
  })
})

describe('for you', () => {
  it('asks for a weigh-in, then gives the start and the calories', () => {
    const host = render(<ExerciseForYou ex={BENCH} />)
    expect(host.textContent).toContain('Log your body weight')
    act(() => useStore.setState({ S: { ...useStore.getState().S, bodyweight: [{ d: '2026-11-01', w: 80 }], nutrition: { profile: { sex: 'male' } } } }))
    expect(host.textContent).toContain('Start with 25 kg: the bar and 2.5 kg a side.')
    expect(host.textContent).toMatch(/3 × 10 burns about \d+ kcal at your weight/)
  })
})
