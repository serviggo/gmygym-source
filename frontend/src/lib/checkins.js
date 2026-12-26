// The questions the app asks when it is opened (gmygym): before breakfast, whether the morning glass
// of water happened; after that, whether the closest meal or snack whose time has come was eaten.
// The answers go where the menu's own buttons put them, so the day replans the same way
// (core day-menu.js). Pure: what to ask; components/Checkins.jsx asks it.
import { dayMenu, mealTimesOn } from '../../../api/coach/core/day-menu.js'
import { wakeOn } from '../../../api/coach/core/sleep.js'
import { create } from 'zustand'

const mins = t => Number(t.slice(0, 2)) * 60 + Number(t.slice(3))
const isMap = v => !!v && typeof v === 'object' && !Array.isArray(v)

/** Whether check-ins are on: unless switched off in the profile, and not for the rest of a day turned off. */
export const checkinsOn = (S, date) => S?.nutrition?.checkins?.on !== false && !(isMap(S?.habitLog?.[date]) && S.habitLog[date].checkinsOff === true)

/**
 * What to ask now, or null: { kind: 'water', at } from waking until breakfast time, while the glass
 * is not marked; else { kind: 'meal', meal } for the latest meal or snack whose time has come and
 * that is neither eaten, skipped nor cancelled. `later`: what was put off since the app was opened.
 */
export function checkinDue(S, date, now, later = new Set()) {
  if (!S?.nutrition?.plan || !checkinsOn(S, date) || !/^\d\d:\d\d$/.test(now || '')) return null
  const menu = dayMenu(S, date, { now })
  const breakfast = menu?.meals.find(m => m.slot === 'breakfast')?.at || mealTimesOn(S, date).breakfast
  const wake = wakeOn(S, date).wake
  if (mins(now) >= mins(wake) && mins(now) < mins(breakfast)) {
    return S?.habitLog?.[date]?.wakeWater === true || later.has('water') ? null : { kind: 'water', at: wake }
  }
  const due = (menu?.meals || []).filter(m => mins(m.at) <= mins(now) && m.state === 'open' && !m.cancelled)
  const m = due[due.length - 1]
  return m && !later.has(m.slot) ? { kind: 'meal', meal: m } : null
}

/** S with check-ins off for the rest of `date`. */
export const withCheckinsOffToday = (S, date, now = Date.now()) => ({ ...(isMap(S?.habitLog) ? S.habitLog : {}), [date]: { water: 0, meals: [], ...(isMap(S?.habitLog?.[date]) ? S.habitLog[date] : {}), checkinsOff: true, _ts: now } })

/** Which meal the next food typed in is for (set by "I ate something else"), for that day only. */
export const useFoodFor = create(set => ({ date: null, slot: null, set: (date, slot) => set({ date, slot }), clear: () => set({ date: null, slot: null }) }))
