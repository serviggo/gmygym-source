import { describe, it, expect } from 'vitest'
import { GEAR, GEAR_GROUPS, GEAR_ALIASES, ANY_OF, BENCHES, GEAR_V, gearIdOf, needsFrom, gearNeeds, gearAvailable, storedGear, tickedGear, gearByGroup } from './gear.js'
import { GEAR_NEEDS } from './gear-data.js'
import { ALL_EQUIPMENT, eqAvailable, exAvailable, newProfile, readsGear } from './equipment.js'
import { EXIDX } from './exercises.js'
import { buildStarterPlan } from './starter.js'

describe('the gear list', () => {
  it('names every piece once', () => {
    expect(new Set(GEAR).size).toBe(GEAR.length)
  })
  it('holds every equipment value the catalogue uses, so an old profile is a gear list already', () => {
    // "bench" is what the three benches stand for, body weight is never a thing to tick.
    const outside = ALL_EQUIPMENT.filter(e => !GEAR.includes(e))
    expect(outside.sort()).toEqual(['bench', 'body weight'])
  })
  it('points every alias and every alternative at a piece on the list', () => {
    for (const id of Object.values(GEAR_ALIASES)) if (id !== null) expect(GEAR).toContain(id)
    for (const [need, others] of Object.entries(ANY_OF)) { expect(GEAR).toContain(need); for (const o of others) expect(GEAR).toContain(o) }
    for (const b of BENCHES) expect(GEAR).toContain(b)
  })
  it('groups without leaving a group empty', () => {
    for (const [title, ids] of GEAR_GROUPS) { expect(title).toBeTruthy(); expect(ids.length).toBeGreaterThan(0) }
  })
})

describe('gearIdOf', () => {
  it('reads the names the details use', () => {
    expect(gearIdOf('Cable Machine')).toBe('cable')
    expect(gearIdOf('ez bar')).toBe('ez barbell')
    expect(gearIdOf('flat bench')).toBe('flat bench')
    expect(gearIdOf('step platform')).toBe('plyo box')
  })
  it('tells what asks for nothing from what it does not know', () => {
    expect(gearIdOf('towel')).toBe(null)
    expect(gearIdOf('rope attachment')).toBe(null)
    expect(gearIdOf('flux capacitor')).toBe(undefined)
  })
})

describe('needsFrom', () => {
  it('brings tools and equipment onto gear ids, once each', () => {
    expect(needsFrom(['dumbbell', 'incline bench', 'dumbbell'], 'dumbbell')).toEqual({ needs: ['dumbbell', 'incline bench'], unknown: [] })
  })
  it('takes the squat rack out when a bench holds the bar', () => {
    expect(needsFrom(['barbell', 'flat bench', 'squat rack'], 'barbell').needs).toEqual(['barbell', 'flat bench'])
    expect(needsFrom(['barbell', 'squat rack'], 'barbell').needs).toEqual(['barbell', 'squat rack'])
  })
  it('reads a rope beside a cable machine as the handle', () => {
    expect(needsFrom(['rope', 'cable machine'], 'cable').needs).toEqual(['cable'])
    expect(needsFrom(['battle rope'], 'rope').needs).toEqual(['rope'])
  })
  it('falls back on the catalogue when the details name nothing known', () => {
    expect(needsFrom(['water bottle'], 'weighted')).toEqual({ needs: ['weighted'], unknown: ['water bottle'] })
    expect(needsFrom([], 'body weight').needs).toEqual([])
  })
})

describe('gearAvailable', () => {
  it('wants every need', () => {
    expect(gearAvailable(['dumbbell'], ['dumbbell', 'flat bench'])).toBe(false)
    expect(gearAvailable(['dumbbell', 'flat bench'], ['dumbbell', 'flat bench'])).toBe(true)
    expect(gearAvailable([], [])).toBe(true)
  })
  it('does not take one bench for another', () => {
    expect(gearAvailable(['dumbbell', 'flat bench', 'bench'], ['dumbbell', 'incline bench'])).toBe(false)
  })
  it('lets a general machine tick, a cable station or a sled stand in', () => {
    expect(gearAvailable(['leverage machine'], ['leg extension machine'])).toBe(true)
    expect(gearAvailable(['cable'], ['lat pulldown machine'])).toBe(true)
    expect(gearAvailable(['sled machine'], ['leg press machine'])).toBe(true)
    expect(gearAvailable(['cable'], ['leg press machine'])).toBe(false)
    expect(gearAvailable(['band'], ['resistance band'])).toBe(true)
  })
})

describe('what a profile stores', () => {
  it('stores a bench for any of the three, for the readers that know one bench', () => {
    expect(storedGear(new Set(['dumbbell', 'incline bench']))).toEqual(['dumbbell', 'incline bench', 'bench'])
    expect(storedGear(new Set(['dumbbell']))).toEqual(['dumbbell'])
  })
  it('drops a bench nobody ticks any more, keeps what the checklist does not show', () => {
    expect(storedGear(new Set(['dumbbell']), ['dumbbell', 'bench', 'body weight'])).toEqual(['dumbbell', 'body weight'])
  })
  it('shows an older profile’s bench as all three', () => {
    expect([...tickedGear(['barbell', 'bench'], false)].sort()).toEqual(['barbell', 'decline bench', 'flat bench', 'incline bench'])
    expect([...tickedGear(['barbell', 'flat bench', 'bench'], true)].sort()).toEqual(['barbell', 'flat bench'])
  })
  it('lists a gym group by group', () => {
    expect(gearByGroup(['kettlebell', 'treadmill', 'dumbbell', 'bench'])).toEqual([['Free weights', ['dumbbell', 'kettlebell']], ['Cardio', ['treadmill']]])
  })
})

describe('the generated needs', () => {
  it('use gear ids only, for exercises the app has', () => {
    for (const [id, needs] of Object.entries(GEAR_NEEDS)) {
      expect(EXIDX[id], id).toBeTruthy()
      for (const n of needs) expect(GEAR, id + ': ' + n).toContain(n)
    }
  })
  it('are not read for the user’s own exercises', () => {
    const id = Object.keys(GEAR_NEEDS)[0]
    expect(gearNeeds({ id })).toEqual(GEAR_NEEDS[id])
    expect(gearNeeds({ id, custom: true })).toBe(null)
    expect(gearNeeds({ id: 'nope' })).toBe(null)
  })
})

describe('an exercise at a gym', () => {
  const bench = EXIDX['0025']   // barbell bench press: a barbell and a flat bench
  it('is judged by its needs under a gear profile', () => {
    expect(GEAR_NEEDS['0025']).toEqual(['barbell', 'flat bench'])
    expect(eqAvailable(['barbell', 'incline bench', 'bench'], bench, true)).toBe(false)
    expect(eqAvailable(['barbell', 'flat bench', 'bench'], bench, true)).toBe(true)
  })
  it('is judged as before under an older profile', () => {
    expect(eqAvailable(['barbell', 'bench'], bench)).toBe(true)
    expect(eqAvailable(['barbell', 'bench'], bench, false)).toBe(true)
  })
  it('follows the active profile’s version', () => {
    const p = { ...newProfile('Home'), equipment: ['barbell', 'incline bench', 'bench'] }
    expect(p.gearV).toBe(GEAR_V)
    expect(readsGear(p)).toBe(true)
    const S = { equipFilterOn: true, equipProfiles: [p], activeEquipId: p.id }
    expect(exAvailable(S, bench)).toBe(false)
    const old = { ...p, gearV: undefined, equipment: ['barbell', 'bench'], accV: 2 }
    expect(exAvailable({ ...S, equipProfiles: [old] }, bench)).toBe(true)
  })
})

describe('a plan for what the gym has', () => {
  const lifts = plan => plan.routines.flatMap(r => r.ex.map(e => e.id))
  it('fits a room with nothing in it: every exercise left is one you can do there', () => {
    const plan = buildStarterPlan('full-body', [], true)
    expect(plan.routines.length).toBe(3)
    for (const r of plan.routines) expect(r.ex.length).toBeGreaterThanOrEqual(3)
    for (const id of lifts(plan)) expect(eqAvailable([], EXIDX[id], true), EXIDX[id].n).toBe(true)
  })
  it('fits two dumbbells and a flat bench without an incline press', () => {
    const have = storedGear(new Set(['dumbbell', 'flat bench']))
    const plan = buildStarterPlan('ppl', have, true)
    expect(plan.routines.length).toBe(3)
    for (const id of lifts(plan)) {
      expect(eqAvailable(have, EXIDX[id], true), EXIDX[id].n).toBe(true)
      expect(GEAR_NEEDS[id] || []).not.toContain('incline bench')
    }
  })
})
