// gmygym's mark on its cobalt tile, for the places the app draws it itself: the sign-in screen
// (components/BrandMark.jsx), the printouts (print-doc.js) and the share cards (card-draw.js).
// It is brand/logo/app-icon.svg, which brand/src/build_brand.py makes: a kettlebell whose bell
// is two G's, the second turned half round. Each G ends in a wedge, its crossbar, and the two
// wedges meet across the middle as a bolt; the upper G carries the handle and is coral, the
// lower one white. The logo files cut the bolt's gaps with masks so the mark can stand on any
// ground; here it always stands on its tile, so the gaps are drawn in the tile's colour instead.
import { BRAND_ACCENT, BRAND_ACTIVE } from './brand.js'

const rad = d => d * Math.PI / 180
// On the 96 grid. The bell: its centre, the turn of the bolt, the ring's radius and weight; each
// G's arc in degrees, clockwise; the two wedges as points around the bell's centre, before the turn.
export const MARK = {
  handle: 'M31 45C25 33 26 19 42 19H54C70 19 71 33 65 45',
  handleWidth: 10.5,
  center: [48, 61], turn: -35, r: 20, ring: 12, gap: 3,
  lowerArc: [6, 216.87], upperArc: [186, 396.87],
  lowerWedge: [[-26, 0], [12.4, 0], [-23.07, -12]],
  upperWedge: [[26, 0], [-12.4, 0], [23.07, 12]],
}

const at = a => [MARK.r * Math.cos(rad(a)), MARK.r * Math.sin(rad(a))].map(v => v.toFixed(2))
const arcD = ([a0, a1]) => `M${at(a0).join(' ')}A${MARK.r} ${MARK.r} 0 ${a1 - a0 > 180 ? 1 : 0} 1 ${at(a1).join(' ')}`
const wedgeD = pts => 'M' + pts.map(p => p.join(' ')).join('L') + 'Z'

/** The mark on its tile as SVG markup (the inside of a 96 × 96 viewBox). */
export function markTileInner(tile = BRAND_ACCENT, top = BRAND_ACTIVE, bottom = '#fff') {
  const halo = `stroke="${tile}" stroke-width="${2 * MARK.gap}" stroke-linejoin="round" paint-order="stroke"`
  return `<rect width="96" height="96" rx="22" fill="${tile}"/>`
    + `<g transform="translate(${MARK.center.join(' ')}) rotate(${MARK.turn})" fill="none" stroke-width="${MARK.ring}">`
    + `<path d="${arcD(MARK.lowerArc)}" stroke="${bottom}"/><path d="${arcD(MARK.upperArc)}" stroke="${top}"/>`
    + `<path d="${wedgeD(MARK.lowerWedge)}" fill="${bottom}" ${halo}/><path d="${wedgeD(MARK.upperWedge)}" fill="${top}" ${halo}/></g>`
    + `<path d="${MARK.handle}" stroke="${top}" stroke-width="${MARK.handleWidth}" fill="none" stroke-linecap="round"/>`
}

/** The same on a canvas, the tile `h` high, its left edge at x, centred on y. */
export function drawMarkTile(ctx, x, y, h) {
  const s = h / 96
  ctx.save()
  ctx.translate(x, y - h / 2)
  ctx.scale(s, s)
  ctx.fillStyle = BRAND_ACCENT
  ctx.beginPath()
  ctx.moveTo(22, 0); ctx.arcTo(96, 0, 96, 96, 22); ctx.arcTo(96, 96, 0, 96, 22); ctx.arcTo(0, 96, 0, 0, 22); ctx.arcTo(0, 0, 96, 0, 22)
  ctx.closePath()
  ctx.fill()
  // the bell, turned to the bolt: both G's, then each crossbar over a halo in the tile's colour
  ctx.save()
  ctx.translate(...MARK.center)
  ctx.rotate(rad(MARK.turn))
  ctx.lineCap = 'butt'
  ctx.lineWidth = MARK.ring
  for (const [[a0, a1], col] of [[MARK.lowerArc, '#ffffff'], [MARK.upperArc, BRAND_ACTIVE]]) {
    ctx.strokeStyle = col
    ctx.beginPath(); ctx.arc(0, 0, MARK.r, rad(a0), rad(a1)); ctx.stroke()
  }
  ctx.lineJoin = 'round'
  for (const [pts, col] of [[MARK.lowerWedge, '#ffffff'], [MARK.upperWedge, BRAND_ACTIVE]]) {
    ctx.beginPath(); ctx.moveTo(...pts[0]); ctx.lineTo(...pts[1]); ctx.lineTo(...pts[2]); ctx.closePath()
    ctx.strokeStyle = BRAND_ACCENT; ctx.lineWidth = 2 * MARK.gap; ctx.stroke()
    ctx.fillStyle = col; ctx.fill()
  }
  ctx.restore()
  // the handle
  ctx.strokeStyle = BRAND_ACTIVE
  ctx.lineWidth = MARK.handleWidth
  ctx.lineCap = 'round'
  ctx.beginPath()
  ctx.moveTo(31, 45); ctx.bezierCurveTo(25, 33, 26, 19, 42, 19); ctx.lineTo(54, 19); ctx.bezierCurveTo(70, 19, 71, 33, 65, 45)
  ctx.stroke()
  ctx.restore()
}
