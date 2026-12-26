// Sleep reminders: "go to sleep now to wake up at 07:00". Pure, shared by the server's web push and
// the phone's local notifications, so both say the same thing at the same time.
//
//   S.nutrition.reminders.sleep = { on, hours, windDown }
//   wake-up time: the profile's (its weekend one on a weekend day), or S.habitLog[day].wake for one day
//
// A night belongs to the morning it ends in. Friday night is planned from Saturday's wake-up, and a
// 09:00 wake-up with 8 hours means a bedtime after midnight, on the wake-up's own date.
import { weekendOf } from './nutrition.js';

export const SLEEP_HOURS = Object.freeze([7, 7.5, 8, 8.5, 9]);   // adults need at least 7 (AASM, CDC)
export const WIND_DOWN_MIN = Object.freeze([0, 15, 30, 45, 60]);
export const FALL_ASLEEP_MIN = 15;                               // time in bed before sleep starts
const DEFAULT_HOURS = 8, DEFAULT_WIND_DOWN = 30, DEFAULT_WAKE = '07:00', DAY = 1440;

const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;
const mins = t => Number(t.slice(0, 2)) * 60 + Number(t.slice(3));
const hhmm = m => String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
const isDay = v => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v + 'T12:00:00Z'));
export const shiftDay = (d, n) => new Date(Date.parse(d + 'T12:00:00Z') + n * 86400000).toISOString().slice(0, 10);
const weekdayOf = d => new Date(d + 'T12:00:00Z').getUTCDay();

/** The sleep settings, with the defaults filled in. */
export function sleepSettings(S) {
  const r = S?.nutrition?.reminders?.sleep;
  const x = r && typeof r === 'object' ? r : {};
  return {
    on: x.on === true,
    hours: SLEEP_HOURS.includes(Number(x.hours)) ? Number(x.hours) : DEFAULT_HOURS,
    windDown: WIND_DOWN_MIN.includes(Number(x.windDown)) ? Number(x.windDown) : DEFAULT_WIND_DOWN,
  };
}

/** The wake-up time of `date`, and where it comes from: 'day' (set for that day), 'weekend' or 'usual'. */
export function wakeOn(S, date) {
  const once = S?.habitLog?.[date]?.wake;
  if (typeof once === 'string' && TIME.test(once)) return { wake: once, from: 'day' };
  const p = S?.nutrition?.profile || {};
  if (TIME.test(p.wakeWeekend || '') && weekendOf(p, S?.country).includes(weekdayOf(date))) return { wake: p.wakeWeekend, from: 'weekend' };
  return { wake: TIME.test(p.wake || '') ? p.wake : DEFAULT_WAKE, from: 'usual' };
}

/**
 * The night that ends on the morning of `wakeDate`.
 * → { wakeDate, wake, from, hours, bedDate, bed, windDate, wind } (`wind` null with no wind-down)
 */
export function nightBefore(S, wakeDate) {
  const { hours, windDown } = sleepSettings(S);
  const { wake, from } = wakeOn(S, wakeDate);
  const at = (back) => { const m = mins(wake) - back; const days = Math.floor(m / DAY); return { date: shiftDay(wakeDate, days), time: hhmm(m - days * DAY) }; };
  const need = Math.round(hours * 60) + FALL_ASLEEP_MIN;
  const bed = at(need), wind = windDown ? at(need + windDown) : null;
  return { wakeDate, wake, from, hours, bedDate: bed.date, bed: bed.time, windDate: wind?.date ?? null, wind: wind?.time ?? null };
}

/** The next bedtime still ahead at local `date` and `time`: the night to show on the screen. */
export function nextNight(S, date, time) {
  for (const d of [date, shiftDay(date, 1), shiftDay(date, 2)]) {
    const n = nightBefore(S, d);
    if (`${n.bedDate} ${n.bed}` >= `${date} ${time}`) return n;
  }
  return nightBefore(S, shiftDay(date, 1));
}

/** The reminders that go off on local day `date`, in order: [{ at, kind: 'sleep' | 'winddown', night }]. */
export function sleepRemindersOn(S, date) {
  if (!isDay(date) || !sleepSettings(S).on) return [];
  const out = [];
  for (const d of [date, shiftDay(date, 1), shiftDay(date, 2)]) {
    const n = nightBefore(S, d);
    if (n.wind && n.windDate === date) out.push({ at: n.wind, kind: 'winddown', night: n });
    if (n.bedDate === date) out.push({ at: n.bed, kind: 'sleep', night: n });
  }
  return out.sort((a, b) => (a.at < b.at ? -1 : a.at > b.at ? 1 : 0));
}

/**
 * Only what the reminders need from a state, to keep per account in memory: the profile's times,
 * the sleep settings and the wake-ups set for single days.
 */
export function sleepInput(S) {
  if (!sleepSettings(S).on) return null;
  const p = S?.nutrition?.profile || {};
  const habitLog = {};
  for (const [d, e] of Object.entries(S?.habitLog && typeof S.habitLog === 'object' ? S.habitLog : {})) if (typeof e?.wake === 'string') habitLog[d] = { wake: e.wake };
  return {
    lang: typeof S?.lang === 'string' ? S.lang : 'en', tz: S?.nutrition?.reminders?.tz || S?.tz || 'UTC', country: S?.country,
    nutrition: { profile: { wake: p.wake, wakeWeekend: p.wakeWeekend, weekend: p.weekend }, reminders: { sleep: S.nutrition.reminders.sleep } }, habitLog,
  };
}

/** A wake-up for one day on `S`, or back to the usual with `time` null. */
export function setWakeOn(S, date, time, now = Date.now()) {
  if (!isDay(date) || (time != null && !TIME.test(time))) return false;
  const log = S.habitLog && typeof S.habitLog === 'object' ? S.habitLog : {};
  const { wake, ...was } = log[date] && typeof log[date] === 'object' ? log[date] : { water: 0, meals: [] };
  S.habitLog = { ...log, [date]: { ...was, ...(time ? { wake: time } : {}), _ts: now } };
  S._ts = Math.max(Number(S._ts) || 0, now);
  return true;
}
