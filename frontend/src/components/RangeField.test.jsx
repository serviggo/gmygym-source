// @vitest-environment happy-dom
import { describe, it, expect, vi, afterEach } from 'vitest'
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import RangeField from './RangeField.jsx'

globalThis.IS_REACT_ACT_ENVIRONMENT = true
let host, root
afterEach(() => { act(() => root.unmount()); host.remove() })
const type = async (el, v) => act(async () => { Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(el, v); el.dispatchEvent(new Event('input', { bubbles: true })) })

describe('a number that only counts inside a range', () => {
  it('lets a year be typed digit by digit, saving it once it is a year', async () => {
    host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host)
    const onCommit = vi.fn()
    // The parent keeps throwing away what is out of range, as the profile does.
    await act(async () => { root.render(<RangeField value={null} min={1900} max={2016} onCommit={onCommit} aria-label="Birth year" />) })
    const el = host.querySelector('input')
    for (const v of ['1', '19', '199', '1990']) await type(el, v)
    expect(el.value).toBe('1990')
    expect(onCommit.mock.calls.map(c => c[0])).toEqual([1990])
    await type(el, '')
    expect(onCommit).toHaveBeenLastCalledWith(null)
  })
  it('out of range on leaving, it shows the saved value again', async () => {
    host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host)
    await act(async () => { root.render(<RangeField value={178} min={100} max={250} onCommit={() => {}} />) })
    const el = host.querySelector('input')
    await type(el, '17')
    expect(el.value).toBe('17')
    await act(async () => { el.dispatchEvent(new FocusEvent('blur')); el.dispatchEvent(new FocusEvent('focusout', { bubbles: true })) })
    expect(el.value).toBe('178')
  })
  it('takes a decimal when asked, a comma too', async () => {
    host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host)
    const onCommit = vi.fn()
    await act(async () => { root.render(<RangeField decimal value={null} min={0.5} max={8} onCommit={onCommit} />) })
    const el = host.querySelector('input')
    for (const v of ['2', '2,', '2,5']) await type(el, v)
    expect(el.value).toBe('2.5')
    expect(onCommit.mock.calls.map(c => c[0])).toEqual([2, 2, 2.5])
  })
})
