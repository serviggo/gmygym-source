// The little line in Home's dashboard strip (components/StatStrip.jsx): a run of values as an SVG
// path that fills a w × h box, oldest on the left. Pure, so the shape is tested without a browser.

/**
 * → the `d` of a polyline through `values` in a box of `w` by `h` (with `pad` kept clear at the
 * top and bottom so the stroke is not cut), or '' with fewer than two finite values. A flat run
 * is drawn through the middle.
 */
export function sparkPath(values, w = 64, h = 24, pad = 2) {
  const ys = (Array.isArray(values) ? values : []).map(Number).filter(Number.isFinite)
  if (ys.length < 2) return ''
  const min = Math.min(...ys), max = Math.max(...ys), span = max - min
  const r = n => Math.round(n * 10) / 10
  return ys.map((y, i) => {
    const x = (i / (ys.length - 1)) * w
    const v = span > 0 ? pad + (1 - (y - min) / span) * (h - 2 * pad) : h / 2
    return (i ? 'L' : 'M') + r(x) + ' ' + r(v)
  }).join(' ')
}

/** Which way a run went from its first value to its last: 'up' | 'down' | 'flat' (within `eps`). */
export function trendOf(values, eps = 0.05) {
  const ys = (Array.isArray(values) ? values : []).map(Number).filter(Number.isFinite)
  if (ys.length < 2) return 'flat'
  const d = ys[ys.length - 1] - ys[0]
  return Math.abs(d) < eps ? 'flat' : d > 0 ? 'up' : 'down'
}
