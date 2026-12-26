import { describe, it, expect } from 'vitest'
import { quickPlan, quickItem, quickTotals, quickRoutine, regionOfMuscle, REGION_MUSCLES, REGIONS, PLACE_ALL, PLACE_BODY, placeOfGym, gymOfPlace, defaultPlace, placeState } from './quick-session.js'
import { MUSCLES } from './muscles.js'
import { EXIDX } from './exercises.js'
import { GEAR_V } from './equipment.js'

const WHO = { unit: 'kg', bodyweight: [{ d: '2026-11-01', w: 80 }], nutrition: { profile: { sex: 'male' } }, workouts: [] }
const names = plan => plan.items.map(i => i.ex.n)

describe('a session for today from regions and an effort', () => {
  it('every muscle of the body map belongs to one region', () => {
    for (const m of MUSCLES) expect(regionOfMuscle(m), m).toBeTruthy()
    expect(Object.keys(REGION_MUSCLES)).toEqual(REGIONS)
  })

  it('no gym set up: the well-known lifts, with weights from the body weight', () => {
    const plan = quickPlan(WHO, { regions: ['chest', 'arms'], effort: 'medium' })
    expect(names(plan)).toEqual(['barbell bench press', 'dumbbell incline bench press', 'dumbbell fly', 'dumbbell biceps curl', 'cable pushdown'])
    const bench = plan.items[0]
    expect(bench.cfg).toMatchObject({ sets: 3, reps: 10, weight: 25, restSec: 75, mode: 'reps' })
    expect(plan.items[3].cfg).toMatchObject({ sets: 3, reps: 12, weight: 5, restSec: 60 })
    expect(plan.totals.sets).toBe(15)
    expect(plan.totals.minutes).toBeGreaterThan(15)
    expect(plan.totals.kcal).toBeGreaterThan(0)
  })

  it('harder means more sets, more exercises and more weight; lighter means less', () => {
    const at = effort => quickPlan(WHO, { regions: ['chest', 'arms'], effort })
    const [l, m, h, x] = ['light', 'medium', 'heavy', 'extreme'].map(at)
    expect([l, m, h, x].map(p => p.items.length)).toEqual([4, 5, 6, 7])
    expect([l, m, h, x].map(p => p.items[0].cfg.sets)).toEqual([2, 3, 4, 5])
    expect([l, m, h, x].map(p => p.items[0].cfg.reps)).toEqual([12, 10, 8, 6])
    const w = [l, m, h, x].map(p => p.items[0].cfg.weight)
    expect(w[0]).toBeLessThan(w[1]); expect(w[1]).toBeLessThan(w[2]); expect(w[3]).toBeGreaterThanOrEqual(w[2])
    expect(x.totals.minutes).toBeGreaterThan(l.totals.minutes)
  })

  it('every region picked gets an exercise, even on a light day', () => {
    const plan = quickPlan(WHO, { regions: REGIONS, effort: 'light' })
    expect(plan.items.map(i => i.region)).toEqual(REGIONS)
    expect(quickPlan(WHO, { regions: [], effort: 'light' }).items).toEqual([])
  })

  it('without a weigh-in the plan still stands, with no weights on it', () => {
    const plan = quickPlan({ unit: 'kg', workouts: [] }, { regions: ['chest'], effort: 'heavy' })
    expect(plan.items.length).toBeGreaterThan(2)
    expect(plan.items.every(i => !i.cfg.weight)).toBe(true)
    expect(plan.totals.kcal).toBe(null)
    expect(plan.totals.minutes).toBeGreaterThan(0)
  })

  it('a gym that is set up decides the equipment, and a thumbs down keeps an exercise out', () => {
    const home = { ...WHO, equipFilterOn: true, activeEquipId: 'g1', equipProfiles: [{ id: 'g1', name: 'Home', equipment: ['dumbbell', 'body weight'], gearV: GEAR_V - 1 }] }
    const plan = quickPlan(home, { regions: ['chest', 'back'], effort: 'medium' })
    expect(plan.items.length).toBeGreaterThan(2)
    for (const i of plan.items) expect(['dumbbell', 'body weight'], i.ex.n).toContain(i.ex.eq)
    const bench = EXIDX['0025']
    const disliked = quickPlan({ ...WHO, exFeedback: { [bench.id]: { v: -1, _ts: 1 } } }, { regions: ['chest'], effort: 'medium' })
    expect(names(disliked)).not.toContain('barbell bench press')
    expect(names(disliked)[0]).toBe('dumbbell bench press')
  })

  describe('for a place', () => {
    // Two gyms: a full one that is active, and a home with dumbbells of its own.
    const home = { id: 'home', name: 'Home', equipment: ['dumbbell', 'body weight'], gearV: GEAR_V - 1, dumbbells: { kg: { weights: [3, 6, 9], _ts: 1 } } }
    const club = { id: 'club', name: 'Club', equipment: ['barbell', 'dumbbell', 'cable', 'leverage machine', 'body weight', 'bench'], gearV: GEAR_V - 1 }
    const S = { ...WHO, equipProfiles: [club, home], activeEquipId: 'club', equipFilterOn: true, dumbbells: { kg: { weights: [5, 10, 15, 20], _ts: 1 } } }

    it('a gym gives only what it has the equipment for, with its own dumbbells', () => {
      const plan = quickPlan(S, { regions: ['chest', 'back', 'legs'], effort: 'heavy', place: placeOfGym('home') })
      expect(plan.items.length).toBeGreaterThanOrEqual(6)
      for (const i of plan.items) expect(['dumbbell', 'body weight'], i.ex.n).toContain(i.ex.eq)
      const loaded = plan.items.filter(i => i.cfg.weight > 0)
      expect(loaded.length).toBeGreaterThan(0)
      for (const i of loaded) expect([3, 6, 9], i.ex.n).toContain(i.cfg.weight)   // home's dumbbells, not the active gym's
      // The same choices at the club: the barbell is back, and its own dumbbells.
      const there = quickPlan(S, { regions: ['chest'], effort: 'heavy', place: placeOfGym('club') })
      expect(names(there)[0]).toBe('barbell bench press')
      for (const i of there.items.filter(x => x.ex.eq === 'dumbbell')) expect([5, 10, 15, 20]).toContain(i.cfg.weight)
    })

    it('all equipment ignores the gym filter, body weight only needs nothing', () => {
      const homeActive = { ...S, activeEquipId: 'home' }
      expect(names(quickPlan(homeActive, { regions: ['chest'], effort: 'medium' }))).not.toContain('barbell bench press')
      expect(names(quickPlan(homeActive, { regions: ['chest'], effort: 'medium', place: PLACE_ALL }))[0]).toBe('barbell bench press')
      const body = quickPlan(S, { regions: ['chest', 'legs', 'core'], effort: 'heavy', place: PLACE_BODY })
      expect(body.items.length).toBeGreaterThanOrEqual(6)
      for (const i of body.items) expect(i.ex.eq, i.ex.n).toBe('body weight')
      expect(body.items.every(i => !i.cfg.weight)).toBe(true)
    })

    it('starts on the active gym while its filter is on, on everything otherwise', () => {
      expect(defaultPlace(S)).toBe(placeOfGym('club'))
      expect(defaultPlace({ ...S, equipFilterOn: false })).toBe(PLACE_ALL)
      expect(defaultPlace(WHO)).toBe(PLACE_ALL)
      expect(gymOfPlace(S, placeOfGym('home')).name).toBe('Home')
      expect(gymOfPlace(S, placeOfGym('gone'))).toBe(null)
      expect(gymOfPlace(S, PLACE_ALL)).toBe(null)
      // A gym that is gone reads as everything; nobody said reads as the app has it.
      expect(placeState(S, placeOfGym('gone')).equipFilterOn).toBe(false)
      expect(placeState(S, undefined)).toBe(S)
      expect(placeState(S, placeOfGym('home')).dumbbells).toBe(home.dumbbells)
      expect(S.activeEquipId).toBe('club')                       // reading a place changes nothing
    })

    it('a swap takes the place’s weights too, and the plan saves as a routine', () => {
      const V = placeState(S, placeOfGym('home'))
      expect([3, 6, 9]).toContain(quickItem(V, EXIDX['0294'], 'medium').cfg.weight)
      const plan = quickPlan(S, { regions: ['arms'], effort: 'medium', place: placeOfGym('home') })
      const r = quickRoutine(plan.items, { id: 'r9', name: 'Arms', emoji: 'arm' })
      expect(r).toMatchObject({ id: 'r9', name: 'Arms', emoji: 'arm' })
      expect(r.ex.map(e => e.id)).toEqual(plan.items.map(i => i.id))
      expect(r.ex[0]).toMatchObject({ sets: 3, reps: 12, mode: 'reps', restSec: 60 })
      expect(r.ex[0].ex).toBeUndefined()
    })
  })

  it('their own sets set the weight, and it follows the effort', () => {
    const S = { ...WHO, workouts: [{ d: '2026-11-01', entries: [{ id: '0025', sets: [{ done: true, w: 60, r: 10 }] }] }] }
    const heavy = quickItem(S, EXIDX['0025'], 'heavy'), light = quickItem(S, EXIDX['0025'], 'light')
    expect(heavy.cfg.weight).toBeGreaterThan(light.cfg.weight)
    expect(heavy.cfg.weight).toBeGreaterThan(50)   // 80 est. max, 8 reps with 2 left
    expect(light.cfg.weight).toBeLessThan(55)
  })

  it('a hold is timed, a body-weight move carries no weight, a swap gets the same rules', () => {
    const plank = quickItem(WHO, EXIDX['0463'], 'heavy')
    expect(plank.cfg).toMatchObject({ mode: 'time', sec: 45, sets: 4 })
    const pushup = quickItem(WHO, EXIDX['0662'], 'medium')
    expect(pushup.cfg).toMatchObject({ sets: 3, reps: 12 })
    expect(pushup.cfg.weight).toBeFalsy()
    const pullup = quickItem(WHO, EXIDX['0652'], 'medium')
    expect(pullup.cfg.reps).toBe(6)                 // a hard body-weight move: half the reps
    const totals = quickTotals([plank, pushup])
    expect(totals.sets).toBe(7)
  })
})
