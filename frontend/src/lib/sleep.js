// Bedtime reminders as the phone's local notifications (the times are api/coach/core/sleep.js).
import { sleepRemindersOn } from '../../../api/coach/core/sleep.js'
import { sleepWords } from '../../../api/coach/core/sleep-copy.js'
import { isoOf } from './format.js'

export const SLEEP_ID_BASE = 3100
export const SLEEP_MAX = 16
const DAYS = 7

/** The reminders still ahead in the next week, soonest first. */
export function buildSleepNotifications(S, now = new Date(), days = DAYS) {
  const out = []
  for (let off = 0; off <= days && out.length < SLEEP_MAX; off++) {
    const day = new Date(now.getFullYear(), now.getMonth(), now.getDate() + off, 12)
    for (const item of sleepRemindersOn(S, isoOf(day))) {
      const at = new Date(day)
      at.setHours(Number(item.at.slice(0, 2)), Number(item.at.slice(3)), 0, 0)
      if (at <= now || out.length >= SLEEP_MAX) continue
      const [title, body] = sleepWords(S?.lang, item)
      out.push({ id: SLEEP_ID_BASE + out.length, title, body, extra: { link: '/sleep', kind: 'sleep', date: isoOf(day) }, schedule: { at, allowWhileIdle: true } })
    }
  }
  return out
}
