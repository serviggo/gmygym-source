import { describe, it, expect } from 'vitest'
import { drawBrand, drawTileMark, cardPalette, SITE } from './card-draw.js'
import { BRAND_ACCENT, BRAND_ACTIVE } from './brand.js'

// A canvas that writes down what it was asked to draw.
function fakeCtx() {
  const calls = []
  const log = name => (...args) => { calls.push([name, ...args]) }
  const ctx = {
    calls,
    texts: () => calls.filter(c => c[0] === 'fillText').map(c => c[1]),
    fills: [], strokes: [],
    measureText: t => ({ width: String(t).length * 10 }),
  }
  for (const m of ['save', 'restore', 'translate', 'scale', 'rotate', 'beginPath', 'moveTo', 'lineTo', 'arcTo', 'arc', 'bezierCurveTo', 'closePath', 'fillText']) ctx[m] = log(m)
  ctx.fill = () => { ctx.fills.push(ctx.fillStyle); calls.push(['fill']) }
  ctx.stroke = () => { ctx.strokes.push([ctx.strokeStyle, ctx.lineWidth]); calls.push(['stroke']) }
  return ctx
}
const colors = cardPalette('dark', '#30d158')
const footer = { x: 60, y: 1000, width: 960, colors, family: 'sans-serif', size: 40 }

describe('drawBrand', () => {
  it('a plain build signs a card with its dumbbell and gmygym in two colours', () => {
    const ctx = fakeCtx()
    drawBrand(ctx, footer, null)
    expect(ctx.texts()).toEqual(['open', 'Gym', SITE])
    expect(ctx.fills).toHaveLength(5)                 // the bar and its four plates
    expect(new Set(ctx.fills)).toEqual(new Set([colors.acc]))
    expect(ctx.strokes).toHaveLength(0)
  })

  it('a branded build signs it with its own mark and name, and nothing of gmygym’s', () => {
    const ctx = fakeCtx()
    drawBrand(ctx, footer, 'gmygym')
    expect(ctx.texts()).toEqual(['gmygym', SITE])
    expect(ctx.texts()).not.toContain('open')
    expect(ctx.texts()).not.toContain('Gym')
    // The kettlebell of two G's on its tile: the tile, then the white G and the coral G, each
    // crossbar over a halo in the tile's colour (the bolt's gaps), and the coral handle.
    expect(ctx.fills).toEqual([BRAND_ACCENT, '#ffffff', BRAND_ACTIVE])
    expect(ctx.strokes).toEqual([['#ffffff', 12], [BRAND_ACTIVE, 12], [BRAND_ACCENT, 6], [BRAND_ACCENT, 6], [BRAND_ACTIVE, 10.5]])
  })

  it('writes the name to the right of the mark and the site at the far end', () => {
    const ctx = fakeCtx()
    drawBrand(ctx, footer, 'gmygym')
    const [name, site] = ctx.calls.filter(c => c[0] === 'fillText')
    expect(name[2]).toBeGreaterThan(footer.x + footer.size)   // clear of the tile, which is `size` wide
    expect(name[3]).toBe(footer.y)
    expect(site[2]).toBe(footer.x + footer.width)
    expect(ctx.textAlign).toBe('left')                        // left as it found it, for what is drawn next
  })
})

describe('drawTileMark', () => {
  it('is a square of the height asked for, centred on y', () => {
    const ctx = fakeCtx()
    drawTileMark(ctx, 100, 500, 48)
    expect(ctx.calls.find(c => c[0] === 'translate')).toEqual(['translate', 100, 476])
    expect(ctx.calls.find(c => c[0] === 'scale')).toEqual(['scale', 0.5, 0.5])
    expect(ctx.calls[0][0]).toBe('save')
    expect(ctx.calls.at(-1)[0]).toBe('restore')
  })
})

describe('cardPalette', () => {
  it('keeps the accent it is given and falls back on the build’s own for one it cannot read', () => {
    expect(cardPalette('dark', '#ff0000').acc).toBe('#ff0000')
    expect(cardPalette('dark', 'not a colour').acc).toBe('#30d158')   // a plain build: gmygym's green
    expect(cardPalette('light').light).toBe(true)
  })
})
