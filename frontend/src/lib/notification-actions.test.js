import { describe, expect, it, vi } from 'vitest'

vi.mock('../store/useStore.js', () => ({ useStore: { getState: () => ({ S: {}, ready: true }), subscribe: () => () => {} } }))
vi.mock('../store/useUI.js', () => ({ useUI: { getState: () => ({ toast: () => {} }) } }))
vi.mock('./agent-api.js', () => ({ agentSend: vi.fn() }))

import { handleNotificationAction, notificationActionTypes, MEAL_ACTIONS, WATER_ACTIONS } from './notification-actions.js'
import { buildHabitNotifications } from './nutrition.js'
import { takeChatDraft } from './agent-chat.js'

const date = '2026-11-23'
const meal = (actionId, inputValue) => ({ actionId, inputValue, notification: { id: 3001, extra: { link: '/nutrition', kind: 'meal', date, slot: 'lunch' } } })
const run = async (e, S = { habitLog: {} }, send) => {
  const to = [], said = []
  const update = fn => fn(S)
  const out = await handleNotificationAction(e, { S, update, toast: x => said.push(x), go: p => to.push(p), send })
  return { out, to, said, S }
}

describe('answering a notification', () => {
  it('a tap opens the screen it is about and changes nothing', async () => {
    const r = await run(meal('tap'))
    expect(r.out).toBe('open')
    expect(r.to).toEqual(['/nutrition'])
    expect(r.S.habitLog).toEqual({})
  })
  it('swiping it away does nothing', async () => {
    const r = await run(meal('dismiss'))
    expect(r.out).toBe(null)
    expect(r.to).toEqual([])
  })
  it('Completed marks that day’s meal eaten, Skipped takes it back out', async () => {
    const S = { habitLog: {} }
    await run(meal('done'), S)
    expect(S.habitLog[date].meals).toEqual(['lunch'])
    const r = await run(meal('skip'), S)
    expect(r.S.habitLog[date].meals).toEqual([])
    expect(r.S.habitLog[date].skipped).toEqual(['lunch'])
    expect(r.to).toEqual(['/nutrition'])
  })
  it('a comment goes to the coach with the meal it is about, and opens the chat', async () => {
    const send = vi.fn(async () => {})
    const r = await run(meal('comment', ' ate soup instead '), { habitLog: {}, coach: { persona: 'intense' } }, send)
    expect(send).toHaveBeenCalledWith('ate soup instead', [], 'balanced', { type: 'meal', date, slot: 'lunch' })
    expect(r.to).toEqual(['/coach/chat/balanced'])
  })
  it('a comment that cannot be sent waits in the chat rather than being lost', async () => {
    const send = vi.fn(async () => { throw new Error('offline') })
    const r = await run(meal('comment', 'ate soup'), { habitLog: {} }, send)
    expect(takeChatDraft()).toBe('ate soup')
    expect(r.said).toHaveLength(1)
    expect(r.to[0]).toMatch(/^\/coach\/chat\//)
  })
  it('a water reminder adds a glass to its own day', async () => {
    const e = { actionId: 'drank', notification: { id: 3002, extra: { link: '/nutrition', kind: 'water', date } } }
    const r = await run(e)
    expect(r.S.habitLog[date].water).toBe(250)
  })
  it('offers the right buttons, and the comment takes text', () => {
    const types = notificationActionTypes()
    expect(types.find(x => x.id === MEAL_ACTIONS).actions.map(a => a.id)).toEqual(['done', 'skip', 'comment'])
    expect(types.find(x => x.id === MEAL_ACTIONS).actions[2].input).toBe(true)
    expect(types.find(x => x.id === WATER_ACTIONS).actions.map(a => a.id)).toEqual(['drank'])
    expect(types.flatMap(x => x.actions).every(a => a.foreground)).toBe(true)
  })
  it('a scheduled meal reminder carries its screen, day, slot and buttons', () => {
    const S = { nutrition: { profile: { mealsPerDay: 3 }, reminders: { tz: 'UTC', meals: { on: true, times: { lunch: '13:00' } } } } }
    const n = buildHabitNotifications(S, { water: ['w', 'w'], meal: () => ['m', 'm'] }, new Date(2026, 10, 23, 12, 30), 1)
    const lunch = n.find(x => x.extra.slot === 'lunch')
    expect(lunch.actionTypeId).toBe('gmy-meal')
    expect(lunch.extra).toEqual({ link: '/nutrition', kind: 'meal', date, slot: 'lunch' })
  })
})
