import { describe, expect, it } from 'vitest'
import { fitToVisibleScreen, readLastChat, recentChatPath, rememberChat, watchEndPull } from './message-center.js'

const coaches = ['easy', 'balanced', 'intense', 'wellness']
const memory = () => { const m = new Map(); return { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, v) } }

describe('the chat the Message Center opens on', () => {
  it('is the coach last talked to, when nothing newer came in', () => {
    const threads = [{ id: 5, kind: 'direct', updatedAt: 100 }]
    expect(recentChatPath({ threads, coaches, persona: 'easy', last: { kind: 'ai', id: 'intense', at: 200 } })).toBe('/messages/ai/intense')
  })
  it('is the person who wrote since then', () => {
    const threads = [{ id: 5, kind: 'direct', updatedAt: 100 }, { id: 6, kind: 'care', updatedAt: 300 }]
    expect(recentChatPath({ threads, coaches, persona: 'easy', last: { kind: 'ai', id: 'intense', at: 200 } })).toBe('/messages/t/6')
  })
  it('is never a notice while there is a chat, however new the notice', () => {
    const threads = [{ id: 1, kind: 'notice', updatedAt: 999 }, { id: 5, kind: 'direct', updatedAt: 100 }]
    expect(recentChatPath({ threads, coaches: [] })).toBe('/messages/t/5')
    expect(recentChatPath({ threads: [threads[0]], coaches, persona: 'wellness' })).toBe('/messages/ai/wellness')
  })
  it('skips a remembered chat that is gone, or a coach while AI is off', () => {
    const threads = [{ id: 5, kind: 'direct', updatedAt: 100 }]
    expect(recentChatPath({ threads, coaches, persona: 'easy', last: { kind: 't', id: '99', at: 500 } })).toBe('/messages/t/5')
    expect(recentChatPath({ threads, coaches: [], last: { kind: 'ai', id: 'easy', at: 500 } })).toBe('/messages/t/5')
  })
  it('falls back to the notices, then to nothing', () => {
    expect(recentChatPath({ threads: [{ id: 1, kind: 'notice', updatedAt: 1 }], coaches: [] })).toBe('/messages/t/1')
    expect(recentChatPath({ threads: [], coaches: [] })).toBe(null)
  })
  it('is remembered per account', () => {
    const store = memory()
    rememberChat('u1', 'ai', 'easy', 10, store)
    expect(readLastChat('u1', store)).toEqual({ kind: 'ai', id: 'easy', at: 10 })
    expect(readLastChat('u2', store)).toBe(null)
  })
})

describe('the chat and the keyboard', () => {
  const fakeWindow = () => {
    const props = {}, on = {}, classes = new Set()
    const box = { scrollHeight: 2000, scrollTop: 1500, clientHeight: 500 }
    const vv = { height: 852, offsetTop: 0, addEventListener: (k, f) => { on[k] = f }, removeEventListener: () => {} }
    const win = { innerHeight: 852, scrollY: 0, scrollTo: (x, y) => { win.scrollY = y }, visualViewport: vv, addEventListener: () => {}, removeEventListener: () => {},
      document: { querySelector: () => box, body: { classList: { toggle: (c, v) => (v ? classes.add(c) : classes.delete(c)), remove: c => classes.delete(c) } },
        documentElement: { style: { setProperty: (k, v) => { props[k] = v }, getPropertyValue: k => props[k] || '', removeProperty: k => { delete props[k] } } } } }
    return { win, vv, on, props, classes, box }
  }
  it('sits on what the keyboard leaves free, follows the slide, and keeps the last message in view', () => {
    const w = fakeWindow()
    const stop = fitToVisibleScreen(w.win)
    expect(w.props['--mc-h']).toBe('852px')
    w.vv.height = 500; w.vv.offsetTop = 40; w.win.scrollY = 40; w.box.clientHeight = 148
    w.on.resize()
    expect(w.props['--mc-h']).toBe('500px')
    expect(w.props['--mc-top']).toBe('40px')
    expect(w.classes.has('mc-kb')).toBe(true)
    expect(w.win.scrollY).toBe(0)
    expect(w.box.scrollTop).toBe(2000)
    stop()
    expect(w.props['--mc-h']).toBeUndefined()
    expect(w.classes.has('mc-kb')).toBe(false)
  })
  it('leaves someone reading further up where they are', () => {
    const w = fakeWindow()
    w.box.scrollTop = 200
    fitToVisibleScreen(w.win)
    w.vv.height = 500; w.box.clientHeight = 148
    w.on.resize()
    expect(w.box.scrollTop).toBe(200)
  })
})

describe('one more scroll at the end of the chat', () => {
  const setup = (top = 1500) => {
    const on = {}
    const box = { scrollHeight: 2000, clientHeight: 500, scrollTop: top, addEventListener: (k, f) => { on[k] = f }, removeEventListener: k => { delete on[k] } }
    let t = 1000, pulled = 0, away = 0
    const stop = watchEndPull(box, { onPull: () => pulled++, onAway: () => away++, now: () => t })
    const swipe = dy => { on.touchstart({ touches: [{ clientY: 400 }] }); on.touchmove({ touches: [{ clientY: 400 - dy }] }); on.touchend() }
    return { on, box, swipe, stop, tick: ms => { t += ms }, pulled: () => pulled, away: () => away }
  }
  it('a swipe from the end brings the questions up', () => {
    const c = setup()
    c.swipe(50)
    expect(c.pulled()).toBe(1)
  })
  it('the swipe that reaches the end does not', () => {
    const c = setup(900)
    c.on.touchstart({ touches: [{ clientY: 400 }] })
    c.box.scrollTop = 1500; c.on.scroll()
    c.on.touchmove({ touches: [{ clientY: 300 }] })
    expect(c.pulled()).toBe(0)
    c.on.touchend()
    c.swipe(50)
    expect(c.pulled()).toBe(1)
  })
  it('a small touch does nothing', () => {
    const c = setup()
    c.swipe(12)
    expect(c.pulled()).toBe(0)
  })
  it('a mouse wheel still rolling from the way down does not count', () => {
    const c = setup(900)
    c.box.scrollTop = 1500; c.on.scroll()
    c.on.wheel({ deltaY: 100 })
    expect(c.pulled()).toBe(0)
    c.tick(300)
    c.on.wheel({ deltaY: 100 })
    expect(c.pulled()).toBe(1)
  })
  it('scrolling back up puts them away', () => {
    const c = setup()
    c.swipe(50); c.tick(500)
    c.box.scrollTop = 1200; c.on.scroll()
    expect(c.away()).toBe(1)
  })
})
