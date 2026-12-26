import { describe, it, expect } from 'vitest'
import { applyDeviceTz, tzSettled } from './device-tz.js'

describe('the device’s time zone in the state', () => {
  it('is written once, and moves the reminders’ own copies with it on a trip', () => {
    const S = { reminder: { on: true, tz: 'Europe/Istanbul' }, nutrition: { reminders: { tz: 'Europe/Istanbul', water: { on: true } } } }
    expect(tzSettled(S, 'Europe/Berlin')).toBe(false)
    expect(applyDeviceTz(S, 'Europe/Berlin')).toBe(true)
    expect([S.tz, S.reminder.tz, S.nutrition.reminders.tz]).toEqual(['Europe/Berlin', 'Europe/Berlin', 'Europe/Berlin'])
    expect(S.nutrition.reminders.water.on).toBe(true)
    expect(tzSettled(S, 'Europe/Berlin')).toBe(true)
    expect(applyDeviceTz(S, 'Europe/Berlin')).toBe(false)
  })
  it('leaves reminders that never had one alone, and ignores nonsense', () => {
    const S = { reminder: { on: false } }
    applyDeviceTz(S, 'Asia/Riyadh')
    expect(S).toEqual({ tz: 'Asia/Riyadh', reminder: { on: false } })
    expect(applyDeviceTz(S, '')).toBe(false)
  })
})
