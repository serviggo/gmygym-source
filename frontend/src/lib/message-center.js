// Which chat the Message Center opens on: the one with the newest activity. A person's thread
// knows its last message; an AI coach's chat is remembered on this phone when it is opened.
const keyOf = uid => 'gmygym.lastChat.' + (uid || 'guest')

export function readLastChat(uid, store = globalThis.localStorage) {
  try {
    const v = JSON.parse(store.getItem(keyOf(uid)))
    return v && (v.kind === 'ai' || v.kind === 't') && v.id != null && Number(v.at) > 0 ? v : null
  } catch { return null }
}
export function rememberChat(uid, kind, id, at = Date.now(), store = globalThis.localStorage) {
  try { store.setItem(keyOf(uid), JSON.stringify({ kind, id: String(id), at })) } catch { /* private mode */ }
}

/**
 * The path of the most recent chat. Notices are not a conversation, so they open only when there
 * is nothing else. `coaches`: the AI coach ids on offer (empty with AI off); `persona`: the one picked.
 */
export function recentChatPath({ threads = [], last = null, coaches = [], persona = null }) {
  const chats = threads.filter(x => x.kind !== 'notice')
  const newest = chats.reduce((best, x) => (!best || (x.updatedAt || 0) > (best.updatedAt || 0) ? x : best), null)
  const known = last && (last.kind === 'ai' ? coaches.includes(last.id) : threads.some(x => String(x.id) === String(last.id)))
  if (known && (!newest || Number(last.at) >= (newest.updatedAt || 0))) return `/messages/${last.kind}/${last.id}`
  if (newest) return '/messages/t/' + newest.id
  if (coaches.length) return '/messages/ai/' + (coaches.includes(persona) ? persona : coaches[0])
  const notice = threads.find(x => x.kind === 'notice')
  return notice ? '/messages/t/' + notice.id : null
}

/** To the end of a conversation: inside its own scrolling list, so the page itself never moves. */
export function scrollChatToEnd(el) {
  const box = el?.closest?.('.mc .msgs')
  if (box) box.scrollTop = box.scrollHeight
  else el?.scrollIntoView?.({ block: 'end' })
}

/**
 * Keeps the Message Center exactly on the part of the screen the keyboard leaves free. iOS does not
 * shrink the page for the keyboard, it slides it up, which pushed the title out of view and left a
 * blank gap above the text box. Returns a function that stops it.
 */
export function fitToVisibleScreen(win = window) {
  const root = win.document.documentElement, body = win.document.body, vv = win.visualViewport
  let last = 0
  const fit = () => {
    const h = Math.round(vv?.height || win.innerHeight)
    root.style.setProperty('--mc-h', h + 'px')
    root.style.setProperty('--mc-top', Math.round(vv?.offsetTop || 0) + 'px')
    const native = parseFloat(root.style.getPropertyValue('--native-kb')) || 0
    body.classList.toggle('mc-kb', native > 0 || win.innerHeight - h > 120)
    if (win.scrollY) win.scrollTo(0, 0)
    // The list got shorter: someone reading the end of the chat stays at the end.
    const box = win.document.querySelector('.mc .msgs')
    if (box && last && h < last && box.scrollHeight - box.scrollTop - box.clientHeight < last - h + 140) box.scrollTop = box.scrollHeight
    last = h
  }
  fit()
  vv?.addEventListener('resize', fit)
  vv?.addEventListener('scroll', fit)
  win.addEventListener('resize', fit)
  return () => {
    vv?.removeEventListener('resize', fit)
    vv?.removeEventListener('scroll', fit)
    win.removeEventListener('resize', fit)
    body.classList.remove('mc-kb')
    root.style.removeProperty('--mc-h')
    root.style.removeProperty('--mc-top')
  }
}

/**
 * One more scroll once the end of the chat is reached: `onPull`. The swipe that brought you to the
 * end does not count, so reading down never pops anything up. Going back up: `onAway`.
 */
export function watchEndPull(box, { onPull, onAway, pull = 36, settle = 250, now = () => Date.now() }) {
  const left = () => box.scrollHeight - box.scrollTop - box.clientHeight
  let startY = null, fromEnd = false, wheel = 0, endedAt = left() < 4 ? now() - settle : 0, quietUntil = 0
  const fire = () => { quietUntil = now() + 400; wheel = 0; onPull() }
  const start = e => { startY = e.touches[0].clientY; fromEnd = left() < 4 }
  const move = e => {
    if (startY == null || !fromEnd || left() >= 4) return
    if (startY - e.touches[0].clientY > pull) { startY = null; fire() }
  }
  const end = () => { startY = null }
  const onWheel = e => {
    if (e.deltaY <= 0 || left() >= 4 || !endedAt || now() - endedAt < settle) { wheel = 0; return }
    wheel += e.deltaY
    if (wheel > pull) fire()
  }
  const onScroll = () => {
    const l = left()
    if (l < 4) { if (!endedAt) endedAt = now() } else endedAt = 0
    if (l > 90 && now() > quietUntil) onAway?.()
  }
  box.addEventListener('touchstart', start, { passive: true })
  box.addEventListener('touchmove', move, { passive: true })
  box.addEventListener('touchend', end, { passive: true })
  box.addEventListener('wheel', onWheel, { passive: true })
  box.addEventListener('scroll', onScroll, { passive: true })
  return () => {
    box.removeEventListener('touchstart', start)
    box.removeEventListener('touchmove', move)
    box.removeEventListener('touchend', end)
    box.removeEventListener('wheel', onWheel)
    box.removeEventListener('scroll', onScroll)
  }
}
