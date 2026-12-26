import { describe, it, expect } from 'vitest'
import { buildSleepNotifications, SLEEP_ID_BASE, SLEEP_MAX } from './sleep.js'
import { featureRows, liveFeatures } from './coach-features.js'
import { agentOn } from './agent-api.js'

const S = { lang: 'en', nutrition: { profile: { wake: '07:00', wakeWeekend: '09:00', weekend: [0, 6] }, reminders: { sleep: { on: true, hours: 8, windDown: 30 } } } }

describe('bedtime notifications', () => {
  it('are nothing with the reminder off', () => {
    expect(buildSleepNotifications({ ...S, nutrition: { ...S.nutrition, reminders: { sleep: { on: false } } } })).toEqual([])
  })
  it('come in order, only in the future, and name the wake-up', () => {
    const now = new Date(2026, 10, 24, 22, 20)   // a Tuesday, after the wind-down
    const n = buildSleepNotifications(S, now)
    expect(n[0].schedule.at).toEqual(new Date(2026, 10, 24, 22, 45))
    expect(n[0].title).toBe('Time to sleep')
    expect(n[0].body).toContain('07:00')
    expect(n[0].extra).toEqual({ link: '/sleep', kind: 'sleep', date: '2026-11-24' })
    expect(n[1].schedule.at).toEqual(new Date(2026, 10, 25, 22, 15))
    expect(n.every(x => x.schedule.at > now)).toBe(true)
    expect(n.map(x => x.id)).toEqual(n.map((_, i) => SLEEP_ID_BASE + i))
    expect(n.length).toBeLessThanOrEqual(SLEEP_MAX)
  })
  it('keeps a bedtime after midnight on the morning it belongs to', () => {
    const n = buildSleepNotifications(S, new Date(2026, 10, 27, 23, 0))   // Friday night, 09:00 on Saturday
    expect(n[0].schedule.at).toEqual(new Date(2026, 10, 28, 0, 15))
    expect(n[1].schedule.at).toEqual(new Date(2026, 10, 28, 0, 45))
  })
})

describe('what the screens show', () => {
  const config = features => ({ agent: {}, plan: { name: 'Pro', features } })
  it('marks what the plan leaves out, and what waits on the chat', () => {
    const rows = featureRows(config({ chat: false, photos: true, sleep: true }), {})
    expect(rows.find(r => r.id === 'web_search').included).toBe(false)
    expect(rows.find(r => r.id === 'photos').blockedBy).toBe('chat')
    expect(rows.find(r => r.id === 'sleep').included).toBe(true)
  })
  it('keeps everything on a server without plans', () => {
    expect(Object.values(liveFeatures({ config: {}, S: {} })).every(Boolean)).toBe(true)
  })
  it('hides the coach from a plan without chat and from someone who turned it off', () => {
    expect(agentOn({ user: { id: 'u' }, config: { agent: {} } })).toBe(true)
    expect(agentOn({ user: { id: 'u' }, config: config({ chat: false }) })).toBe(false)
    expect(agentOn({ user: { id: 'u' }, config: config({ chat: true }), S: { coachOff: { chat: { v: true, _ts: 1 } } } })).toBe(false)
  })
})
