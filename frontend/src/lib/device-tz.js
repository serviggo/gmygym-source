// The person's time zone (afitapp), kept in the synced state so the server's clocks are theirs:
// the reminder tick, the water and meal reminders, the coach agent, the
// day the Coach and the dietitian call "today". Read from this device on every start and every
// return to the app, so a trip abroad moves it. The reminder settings that keep their own copy
// (S.reminder.tz, S.nutrition.reminders.tz) follow it. Pure.

/** The state with `tz` written where it lives, or null when nothing changes. Mutates `S` (inside an update). */
export function applyDeviceTz(S, tz) {
  if (typeof tz !== 'string' || !tz || tz.length > 64) return false
  let changed = false
  if (S.tz !== tz) { S.tz = tz; changed = true }
  if (S.reminder && typeof S.reminder === 'object' && S.reminder.tz && S.reminder.tz !== tz) { S.reminder = { ...S.reminder, tz }; changed = true }
  const r = S.nutrition?.reminders
  if (r && typeof r === 'object' && r.tz && r.tz !== tz) { S.nutrition = { ...S.nutrition, reminders: { ...r, tz } }; changed = true }
  return changed
}
/** Whether the state already says `tz` everywhere it keeps one. */
export const tzSettled = (S, tz) => S?.tz === tz && (!S?.reminder?.tz || S.reminder.tz === tz) && (!S?.nutrition?.reminders?.tz || S.nutrition.reminders.tz === tz)
