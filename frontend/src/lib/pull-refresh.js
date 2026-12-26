// Pull down to refresh (components/PullToRefresh.jsx): the rules of the gesture, apart from the
// DOM so they can be tested. The app switches the browser's own overscroll off (index.css,
// overscroll-behavior: none), and an app added to the iPhone's Home Screen has no pull to
// refresh of its own anyway, so it does it itself: drag down from the top of a page, let go
// past the line, and the page loads again with the latest from the server.

/** How far the finger has to travel, and how far the indicator goes at most (px). */
export const PULL = { trigger: 64, max: 110, start: 6 }

/** The indicator's travel for a finger that has moved `dy` down: it follows, then slows, then stops. */
export function pullDistance(dy) {
  if (!(dy > 0)) return 0
  // Half the finger's travel, easing off towards the end the way a rubber band does.
  const eased = PULL.max * 1.25 * (1 - Math.exp(-(dy * 0.5) / PULL.max))
  return Math.round(Math.min(PULL.max, eased))
}

/** Whether a pull that has travelled `dy` down and `dx` across is a pull at all (and not a swipe sideways). */
export const isPull = (dy, dx) => dy > PULL.start && dy > Math.abs(dx) * 1.5

/** Whether letting go now refreshes. */
export const willRefresh = dist => dist >= PULL.trigger

/**
 * Whether a pull may start: at the very top of the page, on a page that can be reloaded without
 * losing anything, with nothing open over it and no text being typed.
 */
export function pullAllowed({ scrollY, path, sheets, typing, innerScrolled }) {
  if (scrollY > 0 || innerScrolled || typing || sheets > 0) return false
  // A running workout and the admin's desk keep their place: a reload there is never wanted by accident.
  if (path === '/workout' || path.startsWith('/admin')) return false
  return true
}
