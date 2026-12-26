import { describe, it, expect } from 'vitest'
import { targetsFor, trainingDaysOf, latestKg, dayLog, withWater, withMeal, waterDays, planDay, planDayNumber, recipeDays, countryFromLocale, countryOf, buildHabitNotifications, HABIT_ID_BASE } from './nutrition.js'
import { mergeStampedMap } from './sync-merge.js'

const S = {
  unit: 'kg', lang: 'tr', week: { 1: 'r1', 3: ['r2'], 4: [], 5: 'r1' },
  bodyweight: [{ d: '2026-11-01', w: 83 }, { d: '2026-11-10', w: 82 }],
  nutrition: { profile: { sex: 'male', birthYear: 1990, heightCm: 180, activity: 'moderate', goal: 'lose', mealsPerDay: 3, wake: '07:00', sleep: '22:00' } }
}

describe('targets', () => {
  it('reads the training week, the latest weigh-in and the profile', () => {
    expect(trainingDaysOf(S)).toEqual([1, 3, 5])
    expect(latestKg(S)).toBe(82)
    expect(Math.round(latestKg({ unit: 'lb', bodyweight: [{ w: 176.4 }] }))).toBe(80)
    const t = targetsFor(S, '2026-11-11')
    expect(t.kcal).toBeGreaterThan(1500)
    // About 0.8 ml per kcal the body uses, from drinks, on a rest day.
    expect(t.waterMl).toBe(Math.round(t.tdee * 0.8 / 50) * 50)
  })
  it('says what is missing instead of guessing', () => {
    expect(targetsFor({ bodyweight: [] }, '2026-11-11').missing).toEqual(['weight', 'height', 'age', 'sex'])
    expect(targetsFor({ ...S, nutrition: { profile: { ...S.nutrition.profile, heightCm: null } } }, '2026-11-11').missing).toEqual(['height'])
  })
})

describe('the day’s water and meals', () => {
  it('adds glasses, never below none, and ticks meals in slot order', () => {
    let s = { ...S, habitLog: withWater(S, '2026-11-11', 250, 5) }
    s = { ...s, habitLog: withWater(s, '2026-11-11', 250, 6) }
    expect(dayLog(s, '2026-11-11').water).toBe(500)
    s = { ...s, habitLog: withWater(s, '2026-11-11', -2000, 7) }
    expect(dayLog(s, '2026-11-11').water).toBe(0)
    s = { ...s, habitLog: withMeal(s, '2026-11-11', 'dinner', true, 8) }
    s = { ...s, habitLog: withMeal(s, '2026-11-11', 'breakfast', true, 9) }
    expect(dayLog(s, '2026-11-11').meals).toEqual(['breakfast', 'dinner'])
    s = { ...s, habitLog: withMeal(s, '2026-11-11', 'dinner', false, 10) }
    expect(dayLog(s, '2026-11-11')).toEqual({ water: 0, meals: ['breakfast'], skipped: [] })
    expect(s.habitLog['2026-11-11']._ts).toBe(10)
    expect(dayLog(S, '2026-11-11')).toEqual({ water: 0, meals: [], skipped: [] })
  })
  it('lists the last days for the chart, and merges per day between devices', () => {
    const s = { habitLog: { '2026-11-10': { water: 1500, meals: [], _ts: 1 } } }
    expect(waterDays(s, '2026-11-11', 3)).toEqual([{ date: '2026-11-09', ml: 0 }, { date: '2026-11-10', ml: 1500 }, { date: '2026-11-11', ml: 0 }])
    const phone = { '2026-11-10': { water: 2000, meals: [], _ts: 9 } }, laptop = { '2026-11-11': { water: 250, meals: [], _ts: 3 }, '2026-11-10': { water: 1500, meals: [], _ts: 1 } }
    expect(mergeStampedMap(phone, laptop)).toMatchObject({ '2026-11-10': { water: 2000 }, '2026-11-11': { water: 250 } })
  })
})

describe('the dietitian’s week', () => {
  const plan = {
    days: [{ day: 3, meals: [{ slot: 'breakfast', recipe: 'm1', servings: 1 }, { slot: 'lunch', recipe: 'm2', servings: 2 }] }, { day: 7, meals: [{ slot: 'dinner', recipe: 'm1' }] }],
    recipes: [{ id: 'm1', name: 'Menemen', kcal: 400, protein: 20, carbs: 10, fat: 25 }, { id: 'm2', name: 'Mercimek', kcal: 300, protein: 15, carbs: 40, fat: 8 }]
  }
  it('finds a date’s day, Monday first, with its totals', () => {
    expect(planDayNumber('2026-11-11')).toBe(3)
    expect(planDayNumber('2026-11-15')).toBe(7)
    const d = planDay(plan, '2026-11-11')
    expect(d.meals.map(m => m.recipe.name)).toEqual(['Menemen', 'Mercimek'])
    expect(d.kcal).toBe(1000)
    expect(d.protein).toBe(50)
    expect(planDay(plan, '2026-11-12')).toBeNull()
    expect(recipeDays(plan, 'm1')).toEqual([3, 7])
  })
})

describe('where they live', () => {
  it('reads the country from a locale, the stored one first', () => {
    expect(countryFromLocale('tr-TR')).toBe('TR')
    expect(countryFromLocale('de_ch')).toBe('CH')
    expect(countryFromLocale('en')).toBeNull()
    expect(countryOf({ country: 'NL' }, ['tr-TR'])).toBe('NL')
    expect(countryOf({}, ['en', 'de-AT'])).toBe('AT')
    expect(countryOf({ lang: 'tr' }, ['tr'])).toBe('TR')
    expect(countryOf({ country: 'ZZ' }, [])).toBeNull()
  })
})

describe('the phone’s water and meal reminders', () => {
  const copy = { water: ['Water', 'Drink'], meal: (slot, dish) => ['Eat', slot + (dish ? ': ' + dish : '')] }
  it('schedules the coming times of the next days, none in the past', () => {
    const s = { ...S, nutrition: { ...S.nutrition, reminders: { water: { on: true, every: 240 }, meals: { on: true } } } }
    const now = new Date(2026, 10, 11, 12, 30)
    const list = buildHabitNotifications(s, copy, now, 2)
    expect(list.every(n => n.schedule.at > now)).toBe(true)
    expect(list[0].id).toBe(HABIT_ID_BASE)
    expect(list.map(n => n.body).slice(0, 4)).toEqual(['lunch', 'Drink', 'dinner', 'Drink'])
    expect(buildHabitNotifications(S, copy, now)).toEqual([])
  })
  it('a meal already eaten or skipped today gets no reminder; tomorrow’s still does', () => {
    const s = { ...S, nutrition: { ...S.nutrition, reminders: { meals: { on: true } } }, habitLog: { '2026-11-11': { water: 0, meals: ['lunch'], skipped: ['dinner'] } } }
    const now = new Date(2026, 10, 11, 9, 0)
    const bodies = buildHabitNotifications(s, copy, now, 2).map(n => n.body)
    expect(bodies.slice(0, 4)).toEqual(['Drink', 'breakfast', 'lunch', 'dinner'])   // the glass on waking comes with the meal reminders
    expect(buildHabitNotifications(s, copy, now, 1)).toEqual([])
  })
})

describe('skipping a meal', () => {
  it('a skipped meal is not eaten and does not count; ticking it eaten takes the skip back', async () => {
    const { withSkip, dayIntake } = await import('./nutrition.js')
    const plan = { days: [{ day: 3, meals: [{ slot: 'lunch', recipe: 'r1' }] }], recipes: [{ id: 'r1', name: 'Soup', kcal: 500, protein: 20, carbs: 60, fat: 10 }] }
    let s = { nutrition: { plan }, habitLog: { '2026-11-11': { water: 500, meals: ['lunch'], drinks: { tea: 1 } } } }
    s = { ...s, habitLog: withSkip(s, '2026-11-11', 'lunch', true, 5) }
    expect(dayLog(s, '2026-11-11')).toEqual({ water: 500, meals: [], skipped: ['lunch'] })
    expect(s.habitLog['2026-11-11'].drinks).toEqual({ tea: 1 })
    expect(dayIntake(s, '2026-11-11').kcal).toBe(0)
    s = { ...s, habitLog: withMeal(s, '2026-11-11', 'lunch', true, 6) }
    expect(dayLog(s, '2026-11-11')).toEqual({ water: 500, meals: ['lunch'], skipped: [] })
    expect(dayIntake(s, '2026-11-11').kcal).toBe(500)
    s = { ...s, habitLog: withSkip(s, '2026-11-11', 'lunch', true, 7) }
    s = { ...s, habitLog: withSkip(s, '2026-11-11', 'lunch', false, 8) }
    expect(dayLog(s, '2026-11-11')).toEqual({ water: 500, meals: [], skipped: [] })
  })
})

describe('calories: the target and what was eaten', () => {
  it('logs, sums with the ticked meals, keeps the day’s target, and removes for good', async () => {
    const { withFood, withoutFood, foodOn, dayIntake, withDayTarget, intakeDays } = await import('./nutrition.js')
    const plan = { days: [{ day: 3, meals: [{ slot: 'lunch', recipe: 'm1', servings: 2 }] }], recipes: [{ id: 'm1', name: 'Soup', kcal: 300, protein: 15, carbs: 30, fat: 8 }] }
    let S = { nutrition: { plan }, habitLog: { '2026-11-11': { water: 0, meals: ['lunch'], _ts: 1 } } }
    const a = withFood(S, { d: '2026-11-11', name: 'Simit', kcal: 280.4, protein: 9, src: 'photo' }, 5)
    S = { ...S, foodLog: a.foodLog }
    S = { ...S, foodLog: withFood(S, { d: '2026-11-11', name: '', kcal: 10 }, 6).foodLog }
    expect(foodOn(S, '2026-11-11').map(e => [e.name, e.kcal, e.src])).toEqual([['Simit', 280, 'photo']])
    S = { ...S, habitLog: withDayTarget(S, '2026-11-11', 2100, 7) }
    S = { ...S, habitLog: withDayTarget(S, '2026-11-11', 1800, 8) }
    const day = dayIntake(S, '2026-11-11', 1900)
    expect([day.target, day.kcal, day.protein]).toEqual([2100, 880, 39])
    S = { ...S, foodLog: withoutFood(S, a.id, 9) }
    expect(foodOn(S, '2026-11-11')).toEqual([])
    expect(S.foodLog[a.id]).toEqual({ d: '2026-11-11', gone: true, _ts: 9 })
    expect(intakeDays(S, '2026-11-11', 2, 2000)).toEqual([{ date: '2026-11-10', target: null, kcal: 0 }, { date: '2026-11-11', target: 2100, kcal: 600 }])
  })
})

describe('coffee, tea and the water target', () => {
  it('counts drinks per day, never below none, and their fluid towards the water, not against it', async () => {
    const { withDrink, drinksOn, waterGoal, caffeineOf, CAFFEINE_LIMIT_MG, withWater } = await import('./nutrition.js')
    let S = {}
    S = { habitLog: withDrink(S, '2026-11-12', 'espresso', 1, 1) }
    S = { habitLog: withDrink(S, '2026-11-12', 'espresso', 1, 2) }
    S = { habitLog: withDrink(S, '2026-11-12', 'tea', 1, 3) }
    S = { habitLog: withDrink(S, '2026-11-12', 'nope', 1, 4) }
    expect(drinksOn(S, '2026-11-12')).toEqual({ espresso: 2, tea: 1 })
    expect(caffeineOf({ espresso: 2, tea: 1 })).toBe(166)
    S = { habitLog: withWater(S, '2026-11-12', 500, 4) }
    expect(waterGoal(S, '2026-11-12', 2500)).toEqual({ goal: 2500, base: 2500, training: 0, drunk: 760, water: 500, drinksMl: 260, caffeine: 166 })
    // An hour of training adds half a litre to the target.
    expect(waterGoal(S, '2026-11-12', 2500, 60).goal).toBe(3000)
    S = { habitLog: withDrink(S, '2026-11-12', 'tea', -5, 5) }
    expect(drinksOn(S, '2026-11-12')).toEqual({ espresso: 2 })
    expect(CAFFEINE_LIMIT_MG).toBe(400)
    expect(waterGoal({}, '2026-11-12', 2000).goal).toBe(2000)
  })
})

describe('one day, several things logged', () => {
  it('a glass of water or a ticked meal keeps the day’s drinks and its target', async () => {
    const { withDrink, withWater, withMeal, withDayTarget, drinksOn, dayLog } = await import('./nutrition.js')
    let S = {}
    S = { habitLog: withDrink(S, '2026-11-12', 'espresso', 2, 1) }
    S = { habitLog: withDayTarget(S, '2026-11-12', 2100, 2) }
    S = { habitLog: withWater(S, '2026-11-12', 250, 3) }
    S = { habitLog: withMeal(S, '2026-11-12', 'lunch', true, 4) }
    expect(drinksOn(S, '2026-11-12')).toEqual({ espresso: 2 })
    expect(S.habitLog['2026-11-12'].kcalTarget).toBe(2100)
    expect(dayLog(S, '2026-11-12')).toEqual({ water: 250, meals: ['lunch'], skipped: [] })
  })
})


describe('the water target, automatic or set by hand', () => {
  it('a manual target replaces the worked-out one, and caffeine still adds to it', async () => {
    const { targetsFor, waterBaseOf, withWaterMode, waterGoal, withDrink } = await import('./nutrition.js')
    const base = { nutrition: { profile: { sex: 'male', birthYear: 1990, heightCm: 180, activity: 'moderate', goal: 'keep' } }, bodyweight: [{ d: '2026-11-01', w: 80 }] }
    const auto = targetsFor(base, '2026-11-12').waterMl
    expect(waterBaseOf(base, targetsFor(base, '2026-11-12'))).toBe(auto)
    const S = { ...base, nutrition: { ...base.nutrition, water: withWaterMode(base, 'manual', 2000, 1) } }
    const tg = targetsFor(S, '2026-11-12')
    expect(tg).toMatchObject({ waterMl: 2000, waterAuto: auto })
    expect(waterBaseOf(S, tg)).toBe(2000)
    expect(waterBaseOf({ nutrition: { water: { mode: 'manual', ml: 3000 } } }, { missing: ['weight'] })).toBe(3000)
    const withCoffee = { ...S, habitLog: withDrink(S, '2026-11-12', 'coffee', 1, 2) }
    // A target set by hand is used as it is: coffee counts as fluid, training adds nothing.
    expect(waterGoal(withCoffee, '2026-11-12', 2000, 60)).toMatchObject({ goal: 2000, drunk: 240 })
    // Back to automatic keeps the volume for next time, but no longer uses it.
    const back = { ...S, nutrition: { ...S.nutrition, water: withWaterMode(S, 'auto', undefined, 3) } }
    expect(back.nutrition.water).toMatchObject({ mode: 'auto', ml: 2000 })
    expect(targetsFor(back, '2026-11-12').waterMl).toBe(auto)
  })
  it('keeps a hand-set target between 0.5 and 8 l', async () => {
    const { withWaterMode } = await import('./nutrition.js')
    expect(withWaterMode({}, 'manual', 100).ml).toBe(500)
    expect(withWaterMode({}, 'manual', 99999).ml).toBe(8000)
  })
})
