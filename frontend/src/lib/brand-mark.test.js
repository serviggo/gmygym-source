import { describe, it, expect } from 'vitest'
import { readFileSync, existsSync } from 'node:fs'
import { MARK, markTileInner } from './brand-mark.js'
import { BRAND_ACCENT, BRAND_ACTIVE } from './brand.js'

describe('the mark the app draws itself', () => {
  const svg = markTileInner()

  it('is the kettlebell of two G’s on the cobalt tile: coral handle and upper G, white lower G', () => {
    expect(svg).toContain(`<rect width="96" height="96" rx="22" fill="${BRAND_ACCENT}"/>`)
    expect(svg).toContain(`<path d="${MARK.handle}" stroke="${BRAND_ACTIVE}"`)
    expect(svg).toContain('<path d="M-19.89 -2.09A20 20 0 1 1 16.00 12.00" stroke="' + BRAND_ACTIVE + '"/>')
    expect(svg).toContain('<path d="M19.89 2.09A20 20 0 1 1 -16.00 -12.00" stroke="#fff"/>')
    expect(svg).toContain(`transform="translate(48 61) rotate(-35)"`)
    // the bolt's gaps are drawn in the tile's colour, under each crossbar
    expect(svg.match(new RegExp(`stroke="${BRAND_ACCENT}" stroke-width="6"`, 'g'))).toHaveLength(2)
  })

  it('has the same geometry as the logo files, when the brand folder is in the checkout', () => {
    const icon = new URL('../../../brand/logo/app-icon.svg', import.meta.url)
    if (!existsSync(icon)) return
    const file = readFileSync(icon, 'utf8')
    expect(file).toContain(`d="${MARK.handle}"`)
    expect(file).toContain('A20 20 0 1 1 16.00 12.00')
    expect(file).toContain('A20 20 0 1 1 -16.00 -12.00')
    expect(file).toContain('M26.00 0L-12.40 0L23.07 12Z')
    expect(file).toContain('M-26.00 0L12.40 0L-23.07 -12Z')
    expect(file).toContain(`translate(48 61) rotate(-35)`)
  })
})
