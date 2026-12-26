// @vitest-environment happy-dom
import { afterEach, describe, expect, it } from 'vitest'
import { duoFlow, splitBalanced, splitColumns } from './duo-flow.js'

describe('splitBalanced: where the cards go over to the right page', () => {
  it('splits so that the taller page is as short as it can be, in order', () => {
    expect(splitBalanced([100, 100, 100, 100])).toBe(2)
    expect(splitBalanced([500, 100, 100, 100, 100])).toBe(1)
    expect(splitBalanced([60, 300, 80, 40, 200, 50, 90])).toBe(3)
  })
  it('keeps a single card on the left page', () => {
    expect(splitBalanced([300])).toBe(1)
    expect(splitBalanced([])).toBe(0)
  })
})

describe('splitColumns: three columns for Stats', () => {
  it('keeps the order and makes the longest column as short as it can be', () => {
    expect(splitColumns([100, 100, 100, 100, 100, 100], 3)).toEqual([2, 2, 2])
    expect(splitColumns([300, 100, 100, 100, 100, 100], 3)).toEqual([1, 3, 2])
    expect(splitColumns([50, 50], 3).reduce((a, b) => a + b, 0)).toBe(2)
  })
})

describe('a screen in one wrapper (data-duo-group, the gym designer)', () => {
  const frame = () => new Promise(r => requestAnimationFrame(() => setTimeout(r, 0)))
  afterEach(() => { duoFlow(false); document.body.innerHTML = '' })
  it('shares its cards between the pages, and keeps each on its page while one grows', async () => {
    document.body.innerHTML = '<div id="app"><div class="page" data-route="settings"><div class="page-in"><div class="hdr"></div>'
      + '<div class="gd" data-duo-group=""><div class="a"></div><div class="b"></div><div class="c"></div><div class="d"></div></div></div></div></div>'
    const h = { hdr: 50, a: 200, b: 200, c: 200, d: 200 }
    const cards = Object.keys(h).map(k => document.querySelector('.' + k))
    // nothing is laid out here: the cards stand under each other, as tall as said here
    for (const k of cards) {
      Object.defineProperty(k, 'offsetHeight', { get: () => h[k.className] })
      k.getBoundingClientRect = () => ({ top: cards.slice(0, cards.indexOf(k)).reduce((a, x) => a + h[x.className], 0) })
    }
    document.querySelector('.page-in').getBoundingClientRect = () => ({ top: 0, height: Object.values(h).reduce((a, x) => a + x, 0) })
    const pages = () => cards.map(k => k.style.gridColumn)
    duoFlow(true); await frame()
    expect(pages()).toEqual(['2', '2', '2', '4', '4'])
    h.a = 900
    document.querySelector('.a').append(document.createElement('i')); await frame(); await frame()
    expect(cards[1].style.gridRow).toMatch(/span 900/)
    expect(pages()).toEqual(['2', '2', '2', '4', '4'])
  })
})
