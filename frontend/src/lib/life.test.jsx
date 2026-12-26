import { describe, it, expect } from 'vitest'
import { mergeStates } from './sync-merge.js'
import { aboutOf, setAbout, putDayItem, removeDayItem, dayItemsOn } from '../../../api/coach/core/life.js'

const D = '2026-11-24'
describe('About me and the day calendar across devices', () => {
  it('keeps the phone edit of one field and the coach edit of another', () => {
    const phone = { _ts: 10 }, server = { _ts: 20 }
    setAbout(phone, 'books', ['Dune'], 10)
    setAbout(server, 'movies', ['Up'], 20)
    const m = mergeStates(phone, server)
    expect(aboutOf(m).books).toEqual(['Dune'])
    expect(aboutOf(m).movies).toEqual(['Up'])
  })
  it('does not bring a removed item back from an older copy', () => {
    const old = { _ts: 5 }
    putDayItem(old, 'a', { d: D, title: 'Stretch', kind: 'stretch' }, 5)
    const now = JSON.parse(JSON.stringify(old))
    removeDayItem(now, 'a', 9); now._ts = 9
    expect(dayItemsOn(mergeStates(old, now), D)).toEqual([])
    expect(dayItemsOn(mergeStates(now, old), D)).toEqual([])
  })
})
