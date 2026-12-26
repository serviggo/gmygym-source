// iPhone Duo open like a book (lib/duo.js, duo.css): every screen's cards share the two pages evenly. The owner saw CSS
// columns leave the right page nearly empty on the real Duo (WebKit balances columns badly), so the app measures the
// cards itself: the screen's own order is kept, the first cards go on the left page and the rest on the right, split
// where the two pages end closest to each other. The cards stand in a grid of 1 px rows (duo.css [data-duo-flow]);
// a long list (12 entries or more) spans both pages, two entries a row, and the cards after it start a new pair.
// Home, the workout and the chats have layouts of their own. Only attributes and grid placement are set on React's
// elements, never classes or content.

const SKIP = new Set(['home', 'workout', 'messages', 'coach', 'admin', 'stats'])
// A list can ask to be one block over both pages whatever its length (data-duo-list="wide"): the exercise library's
// results, which a search makes long and short again at every letter. Flipping between taken apart and one block as the
// count passed twelve is where the owner's Duo lost the results (2026-12-05); kept as one block they never flip.
const WIDE = el => el.classList.contains('list') && (el.children.length >= 12 || el.dataset.duoList === 'wide')

/** How many cards each column takes: the screen's order kept, split so that the longest column is as short as it can
 *  be. Pure: tested in duo-flow.test.js. */
export function splitColumns(heights, columns) {
  const n = heights.length, sum = [0]
  for (const h of heights) sum.push(sum[sum.length - 1] + h)
  // best[c][i]: the shortest longest column for the first i cards in c columns; cut[c][i]: where the last column starts
  const best = [Array.from({ length: n + 1 }, (_, i) => (i === 0 ? 0 : Infinity))], cut = [[]]
  for (let c = 1; c <= columns; c++) {
    best[c] = []; cut[c] = []
    for (let i = 0; i <= n; i++) {
      best[c][i] = Infinity; cut[c][i] = i
      for (let j = 0; j <= i; j++) {
        const v = Math.max(best[c - 1][j], sum[i] - sum[j])
        if (v <= best[c][i]) { best[c][i] = v; cut[c][i] = j }   // a tie: the earlier columns take more
      }
    }
  }
  const sizes = []
  for (let c = columns, i = n; c >= 1; c--) { const j = cut[c][i]; sizes.unshift(i - j); i = j }
  // an empty column at the end rather than in the middle: the earliest columns take the cards
  return sizes
}

/** Where the cards of one stretch split between two pages: the number on the left page. */
export const splitBalanced = heights => splitColumns(heights, 2)[0]

// Screens that want more columns than the two pages: none now (Stats has a book layout of its own, views/Stats.jsx).
const COLUMNS = {}

let mo = null, ro = null, frame = 0, current = null

function container() {
  const page = document.querySelector('#app > .page:not(.under)')
  if (!page || SKIP.has(page.dataset.route)) return null
  const inner = page.querySelector(':scope > .page-in')
  if (!inner) return null
  const only = inner.children.length === 1 && inner.firstElementChild.classList.contains('narrow')
  return only ? inner.firstElementChild : inner
}

// A wrapper that only groups (a section without a background, a short list) is taken apart, so its cards can sit on
// either page; a heading stays with what follows it, a section's footnote with what it notes.
// A screen whose cards all sit in one wrapper says so (data-duo-group, the gym designer): as one card, all of it stood
// on the right page beside an empty left one (owner, 2026-12-26). Its cards are pressed and grow while in use (the
// sizes open under a tile), so there the split stays as first made: nothing crosses the fold under a finger.
const GROUP = el => el.dataset.duoGroup !== undefined
const FLAT = el => {
  if (WIDE(el) || el.children.length < 2) return false
  if (GROUP(el)) return true
  if (el.classList.contains('list')) return true
  if (el.tagName !== 'SECTION') return false
  const cs = getComputedStyle(el)
  return cs.backgroundImage === 'none' && /rgba\(0, 0, 0, 0\)|transparent/.test(cs.backgroundColor) && parseFloat(cs.borderTopWidth) === 0 && parseFloat(cs.paddingTop) === 0
}
const HEADING = el => /^H[1-6]$/.test(el.tagName) || el.matches('.sec, .sect-t, .stats-sect-h')
const NOTE = el => el.matches('.sect-f')
const shown = el => { const cs = getComputedStyle(el); return cs.display !== 'none' && cs.position !== 'fixed' && cs.position !== 'absolute' }

function clear(el) {
  if (!el) return
  delete el.dataset.duoFlow; delete el.dataset.duoMeasure; delete el.dataset.duoCols
  for (const c of el.querySelectorAll('[data-duo-flat], [data-duo-wide], [data-duo-leaf]')) {
    delete c.dataset.duoFlat; delete c.dataset.duoWide; delete c.dataset.duoLeaf
    c.style.removeProperty('grid-column'); c.style.removeProperty('grid-row')
  }
}

// The last layout: which elements it placed and the room around each one (its margins and its wrapper's, as measured).
// While the same cards stay, a card that grows or shrinks is placed again from these, without measuring the whole
// screen anew: a full measure lays the page out once as a single column, and doing that while a strip of chips is
// being swiped stopped the swipe on the real Duo (owner, 2026-12-04: "body parts can't be scrolled").
let last = null
const mark = (el, key, on) => { if (on) { if (el.dataset[key] === undefined) el.dataset[key] = '' } else if (el.dataset[key] !== undefined) delete el.dataset[key] }
const put = (el, prop, value) => { if (el.style[prop] !== value) el.style[prop] = value }

function layout() {
  frame = 0
  const el = container()
  if (el !== current) { clear(current); current = el; last = null }
  if (!el) return
  // 1. what stands on its own: the screen's blocks, wrappers taken apart one level
  const leaves = []
  for (const c of el.children) {
    if (!shown(c)) continue
    const wide = WIDE(c), flat = !wide && FLAT(c)
    mark(c, 'duoWide', wide); mark(c, 'duoFlat', flat)
    if (flat) { for (const k of c.children) if (shown(k)) leaves.push(k) } else leaves.push(c)
  }
  // An element that was a card of the last layout and is not one now keeps nothing of it: a search that turns a short
  // list (taken apart, each entry a card on a page) into a long one (one block over both pages) left the entries their
  // places in the page grid, inside the long list's own grid; they stood hundreds of rows down or squeezed into a
  // column a few pixels wide (owner, 2026-12-05, searching on the Duo: "there is obvious bug")
  const now = new Set(leaves)
  for (const k of el.querySelectorAll('[data-duo-leaf]')) if (!now.has(k)) {
    delete k.dataset.duoLeaf; k.style.removeProperty('grid-column'); k.style.removeProperty('grid-row')
  }
  const isWide = k => k.dataset.duoWide !== undefined
  const cols = COLUMNS[el.closest('.page')?.dataset.route] || 2
  if (el.dataset.duoCols !== String(cols)) el.dataset.duoCols = String(cols)
  const same = last && el.dataset.duoFlow !== undefined && last.leaves.length === leaves.length && last.leaves.every((k, i) => k === leaves[i])
  let share, gaps
  if (same) {
    gaps = last.gaps
    share = leaves.map((k, i) => isWide(k) ? Math.ceil(k.offsetHeight) + 22 : Math.max(1, Math.ceil(k.offsetHeight) + gaps[i]))
  } else {
    // 2. measured as one page's column, wrappers and margins as always: each one's share runs from its top to the next one's
    el.dataset.duoMeasure = ''
    delete el.dataset.duoFlow
    const top = el.getBoundingClientRect().top
    const tops = leaves.map(k => k.getBoundingClientRect().top - top)
    const end = el.getBoundingClientRect().height
    share = leaves.map((k, i) => isWide(k) ? 0 : Math.max(1, Math.round((i + 1 < leaves.length ? tops[i + 1] : end) - tops[i])))
    gaps = leaves.map((k, i) => isWide(k) ? 0 : share[i] - Math.ceil(k.offsetHeight))
    // 3. the grid: wrappers gone, margins inside the shares; long lists across both pages, measured there
    delete el.dataset.duoMeasure
    el.dataset.duoFlow = ''
    for (const k of leaves) { mark(k, 'duoLeaf', true); put(k, 'gridColumn', isWide(k) ? '2 / -1' : '2') }
    leaves.forEach((k, i) => { if (isWide(k)) share[i] = Math.ceil(k.offsetHeight) + 22 })
    if (ro) { ro.disconnect(); for (const k of leaves) ro.observe(k) }
  }
  // 4. blocks that stay together, then the split of each stretch between two long lists
  const kept = same && [...el.children].some(GROUP) ? last.splits : null, splits = []
  let row = 1, run = []
  const place = () => {
    if (!run.length) return
    const blocks = []
    run.forEach(i => {
      const k = leaves[i], prev = blocks[blocks.length - 1]
      const glue = prev && (HEADING(leaves[prev[prev.length - 1]]) || NOTE(k))
      if (glue) prev.push(i); else blocks.push([i])
    })
    const sizes = kept?.[splits.length] || splitColumns(blocks.map(b => b.reduce((a, i) => a + share[i], 0)), cols)
    splits.push(sizes)
    const at = sizes.map(() => row)
    let b = 0
    sizes.forEach((count, col) => {
      for (const block of blocks.slice(b, b + count)) for (const i of block) {
        const k = leaves[i], h = share[i]
        put(k, 'gridColumn', String(2 + 2 * col)); put(k, 'gridRow', `${at[col]} / span ${h}`); at[col] += h
      }
      b += count
    })
    row = Math.max(...at); run = []
  }
  leaves.forEach((k, i) => {
    if (isWide(k)) { place(); put(k, 'gridColumn', '2 / -1'); put(k, 'gridRow', `${row} / span ${share[i]}`); row += share[i] }
    else run.push(i)
  })
  place()
  last = { leaves, gaps, splits }
}

const soon = () => { if (!frame) frame = requestAnimationFrame(layout) }

/** On while the Duo is open like a book (lib/duo.js apply), off otherwise. */
export function duoFlow(on) {
  if (typeof document === 'undefined' || typeof MutationObserver === 'undefined') return
  if (!on) {
    if (mo) { mo.disconnect(); mo = null }
    if (ro) { ro.disconnect(); ro = null }
    if (frame) { cancelAnimationFrame(frame); frame = 0 }
    clear(current); current = null; last = null
    return
  }
  if (!mo) {
    mo = new MutationObserver(soon)
    const app = document.getElementById('app') || document.body
    mo.observe(app, { childList: true, subtree: true })
    if (typeof ResizeObserver !== 'undefined') ro = new ResizeObserver(soon)
  }
  soon()
}
