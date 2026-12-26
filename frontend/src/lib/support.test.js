import { describe, it, expect } from 'vitest'
import { CATEGORIES, categoryLabel, statusLabel, newRequestProblem, systemLine, deviceDetails, FAQ, FAQ_TOPICS, searchFaq, LIMITS } from './support.js'
import { CATEGORIES as API_CATEGORIES, STATUSES, LIMITS as API_LIMITS } from '../../../api/support/support.js'

describe('the names the server knows', () => {
  it('are the same on both sides', () => {
    expect(CATEGORIES.map(c => c.id)).toEqual(API_CATEGORIES)
    for (const s of STATUSES) expect(statusLabel(s)).not.toBe('')
    expect(LIMITS.subject).toBe(API_LIMITS.subject)
    expect(LIMITS.body).toBe(API_LIMITS.body)
    expect(LIMITS.images).toBe(API_LIMITS.images)
  })
  it('each have a label, and nothing else does', () => {
    for (const c of CATEGORIES) expect(categoryLabel(c.id)).not.toBe('')
    expect(categoryLabel('toString')).toBe('')
    expect(statusLabel('constructor')).toBe('')
  })
})

describe('a new request', () => {
  it('needs a type, a subject and a message', () => {
    expect(newRequestProblem({ category: '', subject: 'Timer', body: 'It stops' })).toBe('Choose what it’s about.')
    expect(newRequestProblem({ category: 'problem', subject: ' x ', body: 'It stops' })).toBe('Give it a short subject.')
    expect(newRequestProblem({ category: 'problem', subject: 'Timer', body: 'no' })).toBe('Tell us a little more.')
    expect(newRequestProblem({ category: 'problem', subject: 'Timer', body: 'It stops' })).toBe(null)
  })
  it('sends only the device details on the list, and none that are empty', () => {
    const nav = { userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) Safari/604.1', onLine: true }
    const d = deviceDetails({ version: '1.4.4', lang: 'tr', unit: 'kg', page: '/home', nav, win: { innerWidth: 390.4, innerHeight: 844 } })
    expect(d).toMatchObject({ version: '1.4.4', platform: 'web', os: 'iPhone', screen: '390x844', lang: 'tr', unit: 'kg', page: '/home', online: 'true' })
    expect(Object.keys(d).every(k => ['version', 'platform', 'os', 'browser', 'screen', 'lang', 'unit', 'page', 'tz', 'online'].includes(k))).toBe(true)
    expect(deviceDetails({ mobile: true, platform: 'android', nav: { userAgent: 'Linux; Android 15' } }).platform).toBe('android')
    expect('page' in deviceDetails({ nav: {} })).toBe(false)
  })
  it('reads what the conversation says of itself', () => {
    expect(systemLine('resolved-by-user')).toBe('You marked this as solved.')
    expect(systemLine('reopened-by-user')).toBe('You opened this again.')
    expect(systemLine('anything')).toBe('')
  })
})

describe('the questions', () => {
  it('each sit under a topic, with a question and an answer, and three are on Home', () => {
    const topics = FAQ_TOPICS.map(t => t.id)
    for (const f of FAQ) {
      expect(topics).toContain(f.topic)
      expect(f.q().endsWith('?')).toBe(true)
      expect(f.a().length).toBeGreaterThan(20)
      expect(f.a()).not.toMatch(/—/)
    }
    expect(new Set(FAQ.map(f => f.id)).size).toBe(FAQ.length)
    expect(FAQ.filter(f => f.home)).toHaveLength(3)
    for (const t of FAQ_TOPICS) expect(FAQ.some(f => f.topic === t.id)).toBe(true)
  })
  it('are searched by every word, in the question or the answer', () => {
    expect(searchFaq('').length).toBe(FAQ.length)
    expect(searchFaq('   a ').length).toBe(FAQ.length)
    expect(searchFaq('credits').map(f => f.id)).toEqual(['credits'])
    expect(searchFaq('CANCEL subscription').map(f => f.id)).toEqual(['cancel'])
    expect(searchFaq('ankle weights').map(f => f.id)).toEqual(['gym'])
    expect(searchFaq('zebra')).toEqual([])
  })
})
