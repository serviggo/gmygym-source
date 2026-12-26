import { describe, it, expect } from 'vitest'
import { readFileSync, existsSync } from 'node:fs'
import { brandBoot, BRAND_COLORS } from './brand-boot.mjs'
import { BRAND_ACCENT, BRAND_ACTIVE } from '../src/lib/brand.js'
import { bootWait } from '../src/lib/boot.js'

const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8')
const boot = s => /<div id="boot"[\s\S]*?<\/div>/.exec(s)[0]
const rule = (s, sel) => new RegExp(sel.replace(/[.#]/g, '\\$&') + '\\{([^}]*)\\}').exec(s)?.[1]
const seconds = s => [...s.matchAll(/(\d*\.?\d+)s\b/g)].map(m => Number(m[1]))

describe('the start screen of a branded build', () => {
  const out = brandBoot(html)

  it('has none of openGym’s lime or its dark, and no dumbbell', () => {
    expect(html).toContain('#a3e635')            // what a plain build shows
    expect(out).not.toMatch(/#a3e635/i)
    expect(out).not.toMatch(/#0c0e12/i)
    expect(boot(out)).not.toMatch(/<rect|<ellipse/)
    expect(boot(out)).not.toMatch(/class="(bar|pl |pr )/)
  })

  it('is the brand’s own: the kettlebell of two G’s, coral and white, on cobalt', () => {
    expect(BRAND_COLORS.accent).toBe(BRAND_ACCENT)
    expect(BRAND_COLORS.active).toBe(BRAND_ACTIVE)
    expect(out).toContain(`background:${BRAND_ACCENT};transition`)
    expect(out).toContain(`<meta name="theme-color" content="${BRAND_ACCENT}">`)
    // The mark's own pieces (brand/logo/app-icon.svg): the handle, and the bell turned to the bolt.
    expect(boot(out)).toContain('d="M31 45C25 33 26 19 42 19H54C70 19 71 33 65 45"')
    expect(boot(out).match(/transform="translate\(48 61\) rotate\(-35\)"/g)).toHaveLength(2)
    expect(boot(out)).toContain(`stroke="${BRAND_ACTIVE}"`)
    expect(boot(out)).toContain('stroke="#fff"')
    // the gaps the bolt cuts: masks with ids of their own, each used
    for (const id of ['ggbootr', 'ggbootw']) {
      expect(boot(out)).toContain(`<mask id="${id}"`)
      expect(boot(out)).toContain(`mask="url(#${id})"`)
    }
    // the same drawing as the logo files, when the brand folder is in the checkout
    const icon = new URL('../../brand/logo/app-icon.svg', import.meta.url)
    if (existsSync(icon)) {
      const svg = readFileSync(icon, 'utf8')
      expect(svg).toContain('d="M31 45C25 33 26 19 42 19H54C70 19 71 33 65 45"')
      expect(svg).toContain('d="M26.00 0L-12.40 0L23.07 12Z" fill="#FF6A52"')
    }
  })

  it('moves the way the brand board’s start screen does', () => {
    // The two G's come together along the bolt, then the kettlebell goes up 12.
    expect(out).toContain('@keyframes boot-ga{from{transform:translate(-12px,-9px);opacity:0}}')
    expect(out).toContain('@keyframes boot-gb{from{transform:translate(12px,9px);opacity:0}}')
    expect(out).toMatch(/@keyframes boot-rep\{0%\{transform:translateY\(0\)[^}]*\}32%\{transform:translateY\(-12px\)/)
    // brand/src/motion.py is where these numbers come from, when the board is in the checkout.
    const motion = new URL('../../brand/src/motion.py', import.meta.url)
    if (existsSync(motion)) {
      const py = readFileSync(motion, 'utf8')
      expect(py).toContain('"ga": {"x": -12 * (1 - come), "y": -9 * (1 - come)')
      expect(py).toContain('"gb": {"x": 12 * (1 - come), "y": 9 * (1 - come)')
      expect(py).toContain('"y": -12 * lift')
    }
  })

  it('builds once and then lifts on the beat lib/boot.js waits for', () => {
    // One animation on the part that lifts: boot.js reads its clock.
    expect(out).toContain('#boot .db{animation:boot-rep 1.25s ease-in-out .75s infinite}')
    expect(boot(out)).toContain('class="db"')
    // Every part of the build has landed before the first rep: delay + duration.
    for (const sel of ['#boot .ga', '#boot .gb']) {
      const done = seconds(rule(out, sel)).reduce((a, b) => a + b, 0)
      expect(done).toBeLessThanOrEqual(0.75)
    }
    // The kettlebell is down at the start and from 88% of a rep on, which is where boot.js lets go.
    expect(out).toMatch(/88%,100%\{transform:translateY\(0\)\}/)
    expect(bootWait(750, false)).toBe(0)
    expect(bootWait(750 + 1250, false)).toBe(0)
  })

  it('holds still with reduced motion, and keeps a failure message that can be read', () => {
    expect(out).toContain('@media (prefers-reduced-motion:reduce){#boot .ga,#boot .gb,#boot svg .db{animation:none}}')
    expect(out).toContain('#boot.fail button{')
    expect(out).toContain(`color:${BRAND_ACCENT};background:#fff;border:0`)   // not a cobalt button on a cobalt screen
    expect(out).toContain('#boot.fail div{color:#fff}')
  })

  it('leaves the inline script alone, so the CSP hash still fits', () => {
    const script = s => /<script>[\s\S]*?<\/script>/.exec(s)[0]
    expect(script(out)).toBe(script(html))
  })

  it('refuses an index.html it no longer recognises instead of shipping the old logo', () => {
    expect(() => brandBoot(html.replace('<div id="boot" aria-hidden="true">', '<div id="boot">'))).toThrow(/boot screen/)
    expect(() => brandBoot(html.replace(/#a3e635/g, '#b4f746'))).toThrow(/no longer has/)
  })
})
