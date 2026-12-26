import { describe, it, expect } from 'vitest'
import { groupByDay, mergeMessages, fitSize, dayKey } from './agent-chat.js'

const at = (d, h) => new Date(2026, 10, d, h).getTime()
describe('the coach chat', () => {
  it('groups the thread by day and marks where a message came from when that changes', () => {
    const g = groupByDay([
      { id: 1, role: 'user', channel: 'telegram', at: at(11, 9) },
      { id: 2, role: 'assistant', channel: 'telegram', at: at(11, 9) },
      { id: 3, role: 'user', channel: 'app', at: at(12, 8) },
      { id: 4, role: 'user', channel: 'whatsapp', at: at(12, 9) },
    ])
    expect(g.map(x => x.day)).toEqual([dayKey(at(11, 9)), dayKey(at(12, 8))])
    expect(g[0].messages.map(m => m.via)).toEqual(['telegram', null])
    expect(g[1].messages.map(m => m.via)).toEqual([null, 'whatsapp'])
    expect(groupByDay(null)).toEqual([])
  })
  it('merges pages without doubles, in order', () => {
    expect(mergeMessages([{ id: 3 }, { id: 1 }], [{ id: 2 }, { id: 3, x: 1 }]).map(m => m.id)).toEqual([1, 2, 3])
  })
  it('shrinks a photo to its longest side and never enlarges one', () => {
    expect(fitSize(4000, 3000, 1280)).toEqual({ w: 1280, h: 960 })
    expect(fitSize(600, 800, 1280)).toEqual({ w: 600, h: 800 })
  })
})
