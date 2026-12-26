// One native listener for what happens to a notification, shared by everyone who cares. The phone
// keeps a tap that launched the app for the FIRST listener only, so with several of them a tap on
// one kind could be handed to the code of another and be lost. Whoever subscribes in the first
// seconds after an event still gets it.
const REPLAY_MS = 5000
const subs = new Set()
let recent = []
let handle = null
let starting = null

function start() {
  if (handle || starting) return
  starting = import('@capacitor/local-notifications').then(({ LocalNotifications }) =>
    Promise.resolve(LocalNotifications.addListener('localNotificationActionPerformed', e => {
      const now = Date.now()
      recent = [...recent.filter(x => now - x.at < REPLAY_MS), { at: now, e }]
      for (const fn of [...subs]) { try { fn(e) } catch { /* one handler must not stop the others */ } }
    }))).then(h => { starting = null; if (subs.size) handle = h; else h?.remove?.() }).catch(() => { starting = null })
}

/** Calls `fn` with every notification action. Returns a function that stops listening. */
export function onNotificationAction(fn) {
  subs.add(fn)
  const now = Date.now()
  for (const x of recent) if (now - x.at < REPLAY_MS) { try { fn(x.e) } catch { /* as above */ } }
  start()
  return () => {
    subs.delete(fn)
    if (!subs.size) { try { handle?.remove?.() } catch { /* gone already */ } handle = null; recent = [] }
  }
}
