// @vitest-environment happy-dom
import { beforeEach, describe, expect, it, vi } from 'vitest'

const h = vi.hoisted(() => ({ platform: 'ios', file: { readWeight: false }, enabled: [] }))
vi.mock('./health-sync.js', () => ({
  healthPlugin: async () => ({ platform: h.platform, HC: {} }),
  loadHealth: async () => h.file,
  enableRead: async kind => { h.enabled.push(kind); return { ok: true } },
}))
vi.mock('./api.js', () => ({ api: vi.fn() }))

import { ensureWeightImport } from './health-coach.js'

const on = v => localStorage.setItem('gmygym.coachHealth', JSON.stringify({ on: v, at: 1 }))

describe('a scale’s weigh-ins, for someone who gave the coach Apple Health', () => {
  beforeEach(() => { h.platform = 'ios'; h.file = { readWeight: false }; h.enabled = []; localStorage.clear() })
  it('turns the import on by itself', async () => {
    on(true)
    expect(await ensureWeightImport(() => ({}), () => {})).toBe(true)
    expect(h.enabled).toEqual(['weight'])
  })
  it('asks nothing of someone who never gave the coach Apple Health', async () => {
    expect(await ensureWeightImport(() => ({}), () => {})).toBe(false)
    expect(h.enabled).toEqual([])
  })
  it('does nothing when it is on already, or on another platform', async () => {
    on(true); h.file = { readWeight: true }
    expect(await ensureWeightImport(() => ({}), () => {})).toBe(false)
    h.file = { readWeight: false }; h.platform = 'android'
    expect(await ensureWeightImport(() => ({}), () => {})).toBe(false)
    expect(h.enabled).toEqual([])
  })
  it('brings the Health module back on, since reading stops without it', async () => {
    on(true)
    const S = { modules: { health: false } }
    const update = fn => fn(S)
    await ensureWeightImport(() => S, update)
    expect(S.modules.health).not.toBe(false)
  })
})
