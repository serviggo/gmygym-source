// What a notification does when it is answered. A tap opens the screen it is about; a meal reminder
// also offers Completed, Skipped and a comment for the coach, a water reminder a glass drunk.
// Each button brings the app up: that is what makes sure the answer is saved and synced.
import { t } from './i18n.js'
import { GLASS_ML, targetsFor, withDayTarget, withMeal, withSkip, withWater, withWakeWater } from './nutrition.js'
import { agentSend } from './agent-api.js'
import { setChatDraft } from './agent-chat.js'
import { personaIdOf } from './coach-personas.js'
import { onNotificationAction } from './notification-bus.js'
import { useStore } from '../store/useStore.js'
import { useUI } from '../store/useUI.js'

export const MEAL_ACTIONS = 'gmy-meal'
export const WATER_ACTIONS = 'gmy-water'

export const notificationActionTypes = () => [
  { id: MEAL_ACTIONS, actions: [
    { id: 'done', title: t('Completed'), foreground: true },
    { id: 'skip', title: t('Skipped'), foreground: true },
    { id: 'comment', title: t('Comment to coach'), foreground: true, input: true, inputButtonTitle: t('Send'), inputPlaceholder: t('Write to your coach…') },
  ] },
  { id: WATER_ACTIONS, actions: [{ id: 'drank', title: t('Drank a glass'), foreground: true }] },
]

let registered = null
/** Tells the phone about the buttons, in the app's language. */
export async function registerNotificationActions(lang = useStore.getState().S?.lang || '') {
  if (registered === lang) return
  const { LocalNotifications } = await import('@capacitor/local-notifications')
  await LocalNotifications.registerActionTypes?.({ types: notificationActionTypes() })
  registered = lang
}

const SLOT = () => ({ breakfast: t('Breakfast'), snack1: t('Snack'), lunch: t('Lunch'), snack2: t('Snack'), dinner: t('Dinner'), snack3: t('Snack before bed') })
const setTarget = (s, date) => {
  try { const g = targetsFor(s, date); if (g && !g.missing) s.habitLog = withDayTarget(s, date, g.kcal) } catch { /* no target yet */ }
}

/** Carries out one answer. `ctx`: { S, update, toast, go, send }. Returns what it did. */
export async function handleNotificationAction(e, ctx) {
  const x = e?.notification?.extra
  const id = e?.actionId
  if (!x?.link || id === 'dismiss') return null
  const { S, update, toast, go, send = agentSend } = ctx
  if (x.kind === 'meal' && x.date && x.slot) {
    if (id === 'done') {
      update(s => { setTarget(s, x.date); s.habitLog = withMeal(s, x.date, x.slot, true) })
      go('/nutrition'); toast(t('{0} recorded', SLOT()[x.slot] || x.slot))
      return 'eaten'
    }
    if (id === 'skip') {
      update(s => { s.habitLog = withSkip(s, x.date, x.slot, true) })
      go('/nutrition'); toast(`${SLOT()[x.slot] || x.slot}: ${t('Skipped')}`)
      return 'skipped'
    }
    if (id === 'comment') {
      const text = String(e.inputValue || '').trim().slice(0, 4000)
      const coach = personaIdOf(S)
      if (!text) { go('/nutrition'); return 'open' }
      try { await send(text, [], coach, { type: 'meal', date: x.date, slot: x.slot }) }
      catch { setChatDraft(text); toast(t('Your comment was not sent. It is waiting in the chat.')) }
      go('/coach/chat/' + coach)
      return 'comment'
    }
  }
  if (x.kind === 'water' && id === 'drank') {
    update(s => { s.habitLog = x.wake ? withWakeWater(s, x.date, true) : withWater(s, x.date, GLASS_ML) })
    go('/nutrition'); toast(t('Water added'))
    return 'water'
  }
  go(x.link)
  return 'open'
}

// A tap can launch the app: the answer waits until the profile has loaded, so it lands on the real data.
const whenReady = () => new Promise(resolve => {
  if (useStore.getState().ready) return resolve()
  const stop = useStore.subscribe(s => { if (s.ready) { stop(); clearTimeout(timer); resolve() } })
  const timer = setTimeout(() => { stop(); resolve() }, 15000)
})

/** Listens for answers from launch on. Returns a function that stops listening. */
export function startNotificationActions() {
  const done = new Set()
  return onNotificationAction(async e => {
    const n = e?.notification, x = n?.extra
    if (!x?.link) return
    const key = [n.id, e.actionId, x.date, x.slot, e.inputValue].join('|')
    if (done.has(key)) return
    done.add(key)
    setTimeout(() => done.delete(key), 10000)
    await whenReady()
    const st = useStore.getState()
    await handleNotificationAction(e, { S: st.S, update: st.update, toast: useUI.getState().toast, go: path => { window.location.hash = '#' + path } })
  })
}
