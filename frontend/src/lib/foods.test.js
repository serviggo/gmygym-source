import { describe, it, expect } from 'vitest'
import { splitPortion, readAmount, FOODS, UNITS, foodById, perUnit, searchFoods, withTableValues, withOwnFood, withoutOwnFood, choiceByKey, myFoodList, changedFoods, portionOf, withPortion, stepped, unitText, unitName } from './foods.js'
import { cleanFood } from '../../../api/coach/core/nutrition.js'

describe('the food table', () => {
  it('every food has a name in both languages, sane values and its default unit', () => {
    const ids = new Set()
    for (const f of FOODS) {
      expect(ids.has(f.id)).toBe(false); ids.add(f.id)
      expect(f.names.en && f.names.tr).toBeTruthy()
      expect(f.per100.kcal).toBeGreaterThanOrEqual(0)
      expect(f.per100.kcal).toBeLessThanOrEqual(900)
      // Energy roughly matches its macros (4/4/9 kcal per gram), within what alcohol and fibre explain.
      const fromMacros = f.per100.protein * 4 + f.per100.carbs * 4 + f.per100.fat * 9
      if (!['beer', 'wine'].includes(f.id)) expect(Math.abs(fromMacros - f.per100.kcal)).toBeLessThan(Math.max(25, f.per100.kcal * 0.2))
      expect(f.units[f.def]).toBeGreaterThan(0)
      for (const u of Object.keys(f.units)) expect(UNITS).toContain(u)
      expect(f.units.g || f.units.ml).toBe(1)
    }
    expect(FOODS.length).toBeGreaterThan(90)
  })
  it('works out one unit from the 100 g values', () => {
    expect(perUnit(foodById('egg'), 'piece')).toEqual({ kcal: 71.5, protein: 6.3, carbs: 0.4, fat: 4.8 })
    expect(perUnit(foodById('egg'), 'g').kcal).toBe(1.4)
    expect(perUnit(foodById('egg'), 'cup')).toBeNull()
  })
})

describe('suggestions while typing', () => {
  it('finds table foods in English and Turkish, accents and dotless i aside', () => {
    expect(searchFoods({}, 'egg')[0].food).toBe('egg')
    expect(searchFoods({}, 'mercimek', 'tr')[0]).toMatchObject({ food: 'lentil-soup', name: 'Mercimek çorbası', unit: 'bowl' })
    expect(searchFoods({}, 'sut', 'tr').map(c => c.food)).toContain('milk')
    expect(searchFoods({}, 'boiled egg')[0].food).toBe('egg')
    expect(searchFoods({}, 'tavuk gogsu', 'tr')[0].food).toBe('chicken-breast')
    expect(searchFoods({}, 'kisir').length).toBe(0)
    expect(searchFoods({}, '')).toEqual([])
  })
  it('puts the user’s own foods first, and their values over the table’s', () => {
    let S = { myFoods: withOwnFood({}, { name: 'Egg muffin', unit: 'piece', per: { kcal: 180, protein: 12 } }, 1).myFoods }
    S = { myFoods: withTableValues(S, 'egg', 'piece', { kcal: 80, protein: 7 }, 2) }
    const list = searchFoods(S, 'egg')
    expect(list[0]).toMatchObject({ name: 'Egg muffin', mine: true, per: { kcal: 180, protein: 12, carbs: 0, fat: 0 } })
    const egg = list.find(c => c.food === 'egg')
    expect(egg.changed).toBe(true)
    expect(egg.per.kcal).toBe(80)
    // Every unit follows the new value: 80 kcal per 50 g egg is 1.6 kcal a gram.
    expect(egg.perOf('g').kcal).toBe(1.6)
    expect(changedFoods(S).map(c => c.food)).toEqual(['egg'])
    S = { myFoods: withoutOwnFood(S, 't:egg', 3) }
    expect(choiceByKey(S, 't:egg').per.kcal).toBe(71.5)
    expect(changedFoods(S)).toEqual([])
  })
  it('an own food logged again under the same name is updated, not doubled', () => {
    let S = { myFoods: withOwnFood({}, { name: 'Mom’s dolma', unit: 'piece', per: { kcal: 40 } }, 1).myFoods }
    S = { myFoods: withOwnFood(S, { name: 'mom’s DOLMA', unit: 'piece', per: { kcal: 45 } }, 2).myFoods }
    expect(myFoodList(S)).toHaveLength(1)
    expect(myFoodList(S)[0].per.kcal).toBe(45)
  })
})

describe('a logged portion', () => {
  const day = '2026-11-12'
  const logged = cleanFood({ d: day, name: 'Rice', food: 'rice', qty: 2, unit: 'tbsp', per: perUnit(foodById('rice'), 'tbsp') }, 5)
  const S = { foodLog: { f1: { ...logged, _ts: 5 } } }
  it('keeps its amount, unit and value per unit, and the totals follow', () => {
    expect(logged).toMatchObject({ qty: 2, unit: 'tbsp', kcal: 52, food: 'rice' })
  })
  it('2 spoons become 3 or 1, and the calories with them', () => {
    expect(withPortion(S, 'f1', { qty: 3 }, 9).f1).toMatchObject({ qty: 3, kcal: 78, _ts: 9 })
    expect(withPortion(S, 'f1', { qty: 1 }, 9).f1.kcal).toBe(26)
  })
  it('another unit of a table food takes that unit’s value', () => {
    expect(withPortion(S, 'f1', { qty: 1, unit: 'portion' }, 9).f1).toMatchObject({ unit: 'portion', kcal: 234 })
  })
  it('a value per unit can be changed for this entry', () => {
    expect(withPortion(S, 'f1', { per: { kcal: 30, protein: 1 } }, 9).f1).toMatchObject({ qty: 2, kcal: 60, protein: 2 })
  })
  it('an entry the coach logged without a portion counts as one, and can be doubled', () => {
    const S2 = { foodLog: { c: { d: day, name: 'Lunch', kcal: 600, protein: 30, carbs: 50, fat: 20, src: 'coach', at: 1, _ts: 1 } } }
    expect(portionOf(S2.foodLog.c)).toMatchObject({ qty: 1, unit: 'portion' })
    expect(withPortion(S2, 'c', { qty: 2 }, 3).c).toMatchObject({ kcal: 1200, protein: 60, qty: 2, unit: 'portion', src: 'coach' })
  })
  it('an old entry with the amount in its name ("2 kaşık") counts as that amount, and steps from it', () => {
    const S3 = { foodLog: { o: { d: day, name: 'Zeytinyağlı fasulye (2 kaşık)', kcal: 80, protein: 2, carbs: 6, fat: 6, src: 'coach', at: 1, _ts: 1 } } }
    expect(portionOf(S3.foodLog.o)).toMatchObject({ qty: 2, unit: 'tbsp', name: 'Zeytinyağlı fasulye', per: { kcal: 40, protein: 1 } })
    expect(withPortion(S3, 'o', { qty: 3 }, 2).o).toMatchObject({ name: 'Zeytinyağlı fasulye', qty: 3, unit: 'tbsp', kcal: 120, src: 'coach' })
  })
  it('reads amounts in English and Turkish, and leaves words that are not one', () => {
    expect(splitPortion('Köfte (1 adet)')).toEqual({ name: 'Köfte', qty: 1, unit: 'piece' })
    expect(splitPortion('Tereyağsız pilav (yarım porsiyon)')).toEqual({ name: 'Tereyağsız pilav', qty: 0.5, unit: 'portion' })
    expect(splitPortion('Bal (1 tatlı kaşığı)')).toMatchObject({ unit: 'tsp' })
    expect(splitPortion('Yoğurt (1,5 kase)')).toMatchObject({ qty: 1.5, unit: 'bowl' })
    expect(splitPortion('Rice (150 g)')).toMatchObject({ qty: 150, unit: 'g' })
    expect(splitPortion('Oats (2 spoons)')).toMatchObject({ qty: 2, unit: 'tbsp' })
    expect(splitPortion('Domates ve salatalık (küçük porsiyon)')).toBeNull()
    expect(splitPortion('Salad (a bit)')).toBeNull()
    expect(readAmount('bir')).toBeNull()
  })
  it('a removed or unknown entry stays as it is', () => {
    expect(withPortion({ foodLog: { g: { d: day, gone: true, _ts: 1 } } }, 'g', { qty: 2 }).g).toEqual({ d: day, gone: true, _ts: 1 })
    expect(withPortion(S, 'nope', { qty: 2 })).toBe(S.foodLog)
  })
  it('steps by half a unit near one, a whole unit above, 10 g for grams', () => {
    expect(stepped('tbsp', 2, true)).toBe(3)
    expect(stepped('tbsp', 1, false)).toBe(0.5)
    expect(stepped('tbsp', 0.5, false)).toBe(0.5)
    expect(stepped('tbsp', 0.5, true)).toBe(1)
    expect(stepped('g', 150, false)).toBe(140)
  })
  it('says the amount in its unit', () => {
    expect(unitText('piece', 1)).toBe('1 piece')
    expect(unitText('piece', 3)).toBe('3 pieces')
    expect(unitText('tbsp', 1.5)).toBe('1.5 tbsp')
    expect(unitName('glass')).toBe('glass')
  })
})
