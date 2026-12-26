// The start screen of a branded build (index.html #boot), put in by vite.config.js in place of
// openGym's dumbbell. It is gmygym's own, "The kettlebell lifts" of the brand board
// (brand/src/motion.py lift(), brand/motion/press.svg): on cobalt, the two G's of the mark slide
// together along the bolt, the upper one with the handle, and then the kettlebell lifts. As the
// board says of the app, the kettlebell is built once and then keeps lifting; the file there loops
// the whole idea instead.
//
// The pieces are build_brand.py mark_parts(CORAL, white) as they come out, mask ids included
// (one copy on the page, so the ids are fixed). The moves and their easing are motion.py's:
// out(t) = 1 - (1 - t)^3 for the build, 12 units apart along the bolt, the quadratic in-and-out
// io(t) for a rep, 12 units up, a short hold at the top. Two things are fitted to src/lib/boot.js,
// which decides when the screen may leave: the build is over by 0.55 s and a rep takes 1.25 s from
// 0.75 s on (the board's 1.3 s with a shorter rest). `.db` is the part that lifts and carries that
// one animation, so the screen still leaves with the kettlebell back down and never halfway
// through a rep. Markup and CSS only, like the screen it replaces, so the CSP's script hash is
// untouched.
export const BRAND_COLORS = { accent: '#2f4bff', active: '#ff6a52' }   // src/lib/brand.js

const OUT = 'cubic-bezier(.33,1,.68,1)'      // motion.py out()
const IN_OUT = 'cubic-bezier(.45,0,.55,1)'   // motion.py io()

// brand/src/build_brand.py mark_parts: the lower G, the handle, the upper G with its crossbar
const LOWER_G = `<g transform="translate(48 61) rotate(-35)"><mask id="ggbootr" maskUnits="userSpaceOnUse" x="-48" y="-48" width="96" height="96"><path d="M-48 -48h96v96h-96z" fill="#fff"/><path d="M26.00 0L-12.40 0L23.07 12Z" fill="#000" stroke="#000" stroke-width="6" stroke-linejoin="round"/><path d="M-26.00 0L12.40 0L-23.07 -12Z" fill="#000" stroke="#000" stroke-width="6" stroke-linejoin="round"/></mask><mask id="ggbootw" maskUnits="userSpaceOnUse" x="-48" y="-48" width="96" height="96"><path d="M-48 -48h96v96h-96z" fill="#fff"/><path d="M26.00 0L-12.40 0L23.07 12Z" fill="#000" stroke="#000" stroke-width="6" stroke-linejoin="round"/></mask><path d="M19.89 2.09A20 20 0 1 1 -16.00 -12.00" fill="none" stroke-width="12" stroke="#fff" mask="url(#ggbootr)"/><path d="M-26.00 0L12.40 0L-23.07 -12Z" fill="#fff" mask="url(#ggbootw)"/></g>`
const HANDLE = `<path d="M31 45C25 33 26 19 42 19H54C70 19 71 33 65 45" stroke="${BRAND_COLORS.active}" stroke-width="10.5" fill="none" stroke-linecap="round"/>`
const UPPER_G = `<g transform="translate(48 61) rotate(-35)"><path d="M-19.89 -2.09A20 20 0 1 1 16.00 12.00" fill="none" stroke-width="12" stroke="${BRAND_COLORS.active}" mask="url(#ggbootr)"/><path d="M26.00 0L-12.40 0L23.07 12Z" fill="${BRAND_COLORS.active}"/></g>`

const BOOT_SVG = `<svg viewBox="0 0 96 96">
    <g class="db"><g class="gb">${LOWER_G}</g><g class="ga">${HANDLE}${UPPER_G}</g></g>
  </svg>`
const BOOT_CSS = `  #boot svg{width:min(42vw,168px)}
  #boot .ga{animation:boot-ga .45s ${OUT} both}
  #boot .gb{animation:boot-gb .45s ${OUT} .1s both}
  @keyframes boot-ga{from{transform:translate(-12px,-9px);opacity:0}}
  @keyframes boot-gb{from{transform:translate(12px,9px);opacity:0}}
  @keyframes boot-rep{0%{transform:translateY(0);animation-timing-function:${IN_OUT}}32%{transform:translateY(-12px);animation-timing-function:linear}44%{transform:translateY(-12px);animation-timing-function:${IN_OUT}}88%,100%{transform:translateY(0)}}
  #boot.fail div{color:#fff}
  @media (prefers-reduced-motion:reduce){#boot .ga,#boot .gb,#boot svg .db{animation:none}}
`
const REDUCED = '  @media (prefers-reduced-motion:reduce){\n    #boot .bar'

/**
 * index.html with the branded start screen. Every piece has to be found: an index.html that
 * changed under this would otherwise ship openGym's logo in a branded build without a word.
 */
export function brandBoot(html) {
  const swap = (from, to) => {
    if (!html.includes(from)) throw new Error('brand-boot: index.html no longer has ' + JSON.stringify(from.slice(0, 60)))
    html = html.split(from).join(to)
  }
  const drawing = /<div id="boot" aria-hidden="true">\s*<svg[\s\S]*?<\/svg>/.exec(html)
  if (!drawing) throw new Error('brand-boot: index.html no longer has the boot screen’s drawing')
  html = html.replace(drawing[0], () => `<div id="boot" aria-hidden="true">\n  ${BOOT_SVG}`)
  // The whole screen is the brand's colour, as on the board, and so is the browser's bar until
  // the app sets its own (App.jsx applyPrefs).
  swap('background:#0c0e12;transition', `background:${BRAND_COLORS.accent};transition`)
  swap('<meta name="theme-color" content="#0c0e12">', `<meta name="theme-color" content="${BRAND_COLORS.accent}">`)
  // The Reload button of the failure message, which now stands on that colour.
  swap('color:#0c0e12;background:#a3e635', `color:${BRAND_COLORS.accent};background:#fff`)
  swap('#a3e635', BRAND_COLORS.accent)
  swap(REDUCED, BOOT_CSS + REDUCED)
  return html
}
