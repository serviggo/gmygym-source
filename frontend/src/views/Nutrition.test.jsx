// @vitest-environment happy-dom
import React, { act } from 'react'
import { createRoot } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

globalThis.IS_REACT_ACT_ENVIRONMENT = true

// The health coach's screens (views/Nutrition.jsx). The rules are lib/nutrition.js and the Coach
// core, with their own tests; this checks what the screens show and write.
const mocks = vi.hoisted(() => ({
  S: null, user: { id: 'u', name: 'Ö' }, config: { coach: { enabled: true } }, nav: vi.fn(), toast: vi.fn(), params: {},
  status: { job: null, pending: null, last: null }, asked: [], resolved: [], printed: [], refresh: vi.fn(),
}))
vi.mock('../lib/coach-api.js', () => ({
  useCoachStatus: () => ({ ...mocks.status, refresh: mocks.refresh }),
  requestDiet: async note => { mocks.asked.push(note); return { job: { id: 'j1' } } },
  resolvePending: async body => { mocks.resolved.push(body) },
  jobErrorText: c => 'failed: ' + c, isDeclined: () => false, JOB_ERRORS: {},
}))
vi.mock('../lib/coach.js', () => ({ coachAvailable: (c, u) => !!(c?.coach?.enabled && u), hasConsent: S => !!S?.coach?.consent?.agreedAt, CONSENT_VERSION: 2 }))
vi.mock('../lib/print-doc.js', async () => ({ ...(await vi.importActual('../lib/print-doc.js')), printDocument: (html, name) => { mocks.printed.push([html, name]); return Promise.resolve() } }))
vi.mock('../lib/mobile.js', () => ({ MOBILE: false, syncReminder: async () => true }))
vi.mock('../lib/push.js', () => ({ pushSupported: () => true, enablePush: async () => {} }))
vi.mock('../lib/demo.js', () => ({ DEMO: false }))
vi.mock('../sheets.jsx', () => ({ confirmSheet: o => o.onConfirm?.() }))
vi.mock('../store/useUI.js', () => {
  const snap = () => ({ toast: mocks.toast })
  const useUI = sel => (sel ? sel(snap()) : snap())
  useUI.getState = snap
  return { useUI }
})
vi.mock('../store/useStore.js', () => {
  const snap = () => ({ S: mocks.S, user: mocks.user, config: mocks.config, coachLocal: null, update: fn => { const n = structuredClone(mocks.S); fn(n); mocks.S = n } })
  const useStore = sel => (sel ? sel(snap()) : snap())
  useStore.getState = snap
  return { useStore }
})
vi.mock('react-router-dom', () => ({ useNavigate: () => mocks.nav, useParams: () => mocks.params, Navigate: ({ to }) => <div data-go={to} /> }))

import { NutritionPage, NutritionWeekPage, RecipePage, NutritionProfilePage, MyFoodsPage, WaterResetPage } from './Nutrition.jsx'
import { todayISO, isoOf } from '../lib/format.js'
import { planDayNumber } from '../lib/nutrition.js'

let host, root
const flush = async () => { for (let i = 0; i < 5; i++) await act(async () => { await new Promise(r => setTimeout(r, 0)) }) }
const render = async el => { await act(async () => { root.render(el) }); await flush() }
const click = async el => { expect(el).toBeTruthy(); await act(async () => { el.click() }); await flush() }
const rowByText = text => [...host.querySelectorAll('.lrow')].find(e => e.textContent.includes(text))
const btn = text => [...host.querySelectorAll('button')].find(b => b.textContent.trim() === text)

const profile = { sex: 'female', birthYear: 1992, heightCm: 168, activity: 'moderate', goal: 'lose', diet: 'vegetarian', allergies: ['peanuts'], mealsPerDay: 3 }
const recipe = (id, name) => ({ id, name, minutes: 15, kcal: 500, protein: 30, carbs: 50, fat: 15, ingredients: [{ item: 'oats', qty: '60 g' }], steps: ['Stir.'], tags: [] })
const DIET = {
  name: 'Green week', summary: 'Simple and quick.',
  days: Array.from({ length: 7 }, (_, i) => ({ day: i + 1, kcal: 1500, meals: [{ slot: 'breakfast', recipe: 'm1', servings: 1 }, { slot: 'lunch', recipe: 'm2', servings: 1 }, { slot: 'dinner', recipe: 'm3', servings: 1 }] })),
  recipes: [recipe('m1', 'Overnight oats'), recipe('m2', 'Lentil soup'), recipe('m3', 'Veggie curry')],
  habits: [{ title: 'Water first', why: 'A glass before each meal.' }], waterTimes: ['09:00'], shopping: [{ item: 'oats', qty: '500 g' }], notes: []
}

beforeEach(() => {
  mocks.S = { unit: 'kg', lang: 'en', week: { 1: 'r1' }, routines: [{ id: 'r1', name: 'Full body' }], workouts: [], bodyweight: [{ d: '2026-11-01', w: 64 }], coach: { consent: { agreedAt: '2026-11-01T00:00:00Z', version: 2 } } }
  mocks.config = { coach: { enabled: true } }; mocks.user = { id: 'u', name: 'Ö' }
  mocks.status = { job: null, pending: null, last: null }; mocks.asked = []; mocks.resolved = []; mocks.printed = []; mocks.params = {}
  mocks.nav.mockClear(); mocks.toast.mockClear(); mocks.refresh.mockClear()
  host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host)
})
afterEach(() => { act(() => root.unmount()); host.remove() })

describe('Nutrition, today', () => {
  it('asks for the profile before it shows targets, and counts glasses of water', async () => {
    await render(<NutritionPage />)
    expect(rowByText('Fill in your profile')).toBeTruthy()
    await click(btn('Glass'))
    await click(btn('Glass'))
    expect(mocks.S.habitLog[todayISO()].water).toBe(500)
    await render(<NutritionPage key="again" />)
    expect(host.querySelector('.water-v').textContent).toContain('0.5')
  })
  it('shows the targets from the profile, and asks the dietitian with what was typed', async () => {
    mocks.S.nutrition = { profile }
    await render(<NutritionPage />)
    expect(host.querySelector('.nt-grid').textContent).toContain('kcal')
    const box = host.querySelector('.diet-note textarea')
    await act(async () => { Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set.call(box, 'more soups'); box.dispatchEvent(new Event('input', { bubbles: true })) })
    await click(rowByText('Plan my week of meals'))
    expect(mocks.asked).toEqual(['more soups'])
  })
  it('sends someone who never agreed to the Coach to the go-ahead first', async () => {
    mocks.S.nutrition = { profile }
    mocks.S.coach = {}
    await render(<NutritionPage />)
    await click(rowByText('Plan my week of meals'))
    expect(mocks.nav).toHaveBeenCalledWith('/profile?then=nutrition')
    expect(mocks.asked).toEqual([])
  })
  it('takes the dietitian’s week into the state the moment it arrives, keeping the one before', async () => {
    mocks.S.nutrition = { profile, plan: { name: 'Old week', days: [], recipes: [] } }
    mocks.status = { job: null, pending: { id: 'p9', kind: 'diet', diet: DIET }, last: null }
    await render(<NutritionPage />)
    expect(mocks.S.nutrition.plan.name).toBe('Green week')
    expect(mocks.S.nutrition.plan.id).toBe('p9')
    expect(mocks.S.nutrition.prevPlan.name).toBe('Old week')
    expect(mocks.resolved).toEqual([{ accepted: ['diet'] }])
    mocks.status = { job: null, pending: null, last: null }
    await render(<NutritionPage key="after" />)
    expect(rowByText('Overnight oats')).toBeTruthy()
    expect(host.querySelector('.ai-warn')).toBeTruthy()
  })
  it('ticks a meal as eaten and counts it against the day', async () => {
    mocks.S.nutrition = { profile, plan: DIET }
    await render(<NutritionPage />)
    await click(rowByText('Lentil soup').querySelector('[role="checkbox"], input[type="checkbox"], .check, button'))
    expect(mocks.S.habitLog[todayISO()].meals).toEqual(['lunch'])
  })
  it('skips a planned meal, so it does not count, and undoes the skip', async () => {
    mocks.S.nutrition = { profile, plan: DIET }
    await render(<NutritionPage />)
    await click(rowByText('Lentil soup').querySelector('.meal-skip'))
    expect(mocks.S.habitLog[todayISO()].skipped).toEqual(['lunch'])
    expect(mocks.S.habitLog[todayISO()].meals).toEqual([])
    await render(<NutritionPage />)
    expect(host.querySelector('.meal-row.skipped')?.textContent).toContain('Lentil soup')
    await click(rowByText('Lentil soup').querySelector('.meal-skip'))
    expect(mocks.S.habitLog[todayISO()].skipped).toEqual([])
  })
  it('counts coffee and tea in one tap each, as water drunk, not as a higher target', async () => {
    await render(<NutritionPage />)
    const add = name => [...host.querySelectorAll('.drink-add')].find(b => b.textContent.startsWith(name))
    await click(add('Espresso')); await click(add('Espresso')); await click(add('Tea'))
    expect(mocks.S.habitLog[todayISO()].drinks).toEqual({ espresso: 2, tea: 1 })
    await render(<NutritionPage key="d" />)
    expect(host.querySelector('.drinks-sum').textContent).toBe('166 mg caffeine · 260 ml counted as water')
    // 2 espressos and a tea are 0.26 l drunk, of the unchanged 2 l target (no profile yet).
    expect(host.querySelector('.water-v').textContent).toBe('0.3 / 2 l')
    await click(host.querySelector('.drink-less'))
    expect(mocks.S.habitLog[todayISO()].drinks).toEqual({ espresso: 1, tea: 1 })
  })
  it('suggests a known food, logs 2 of it, then changes it to 3 and removes it', async () => {
    mocks.S.nutrition = { profile }
    await render(<NutritionPage />)
    const type = async (el, v) => act(async () => { Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(el, v); el.dispatchEvent(new Event('input', { bubbles: true })) })
    await type(host.querySelector('input[aria-label="What did you eat?"]'), 'simit')
    const opt = [...host.querySelectorAll('.food-opt')].find(b => b.textContent.includes('Simit'))
    expect(opt.textContent).toContain('330 kcal per piece')
    await click(opt)
    await click(host.querySelector('.food-portion [aria-label="More"]'))
    await click([...host.querySelectorAll('.kcal-add .btn')].pop())
    const [e] = Object.values(mocks.S.foodLog)
    expect([e.name, e.qty, e.unit, e.kcal, e.food, e.src]).toEqual(['Simit', 2, 'piece', 660, 'simit', 'me'])
    expect(mocks.S.habitLog[todayISO()].kcalTarget).toBeGreaterThan(1000)
    expect(mocks.S.myFoods).toBeUndefined()
    await render(<NutritionPage key="again" />)
    expect(host.querySelector('.kcal-v').textContent).toContain('660')
    // The daily targets count the food log too, not only the week's ticked meals.
    expect(host.querySelector('.nt-tile .nt-v').textContent).toMatch(/^660/)
    await click(host.querySelector('.food-entry [aria-label="More"]'))
    expect(Object.values(mocks.S.foodLog)[0]).toMatchObject({ qty: 3, kcal: 990 })
    await render(<NutritionPage key="third" />)
    await click(host.querySelector('.food-entry-m'))
    await click([...host.querySelectorAll('.food-entry button')].find(b => b.textContent === 'Remove'))
    expect(Object.values(mocks.S.foodLog)[0].gone).toBe(true)
  })
  it('a food typed by hand is logged per portion and remembered for next time', async () => {
    mocks.S.nutrition = { profile }
    await render(<NutritionPage />)
    const type = async (el, v) => act(async () => { Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(el, v); el.dispatchEvent(new Event('input', { bubbles: true })) })
    await type(host.querySelector('input[aria-label="What did you eat?"]'), 'Grandma’s stew')
    await type(host.querySelector('input[aria-label="kcal per portion"]'), '420')
    await click([...host.querySelectorAll('.kcal-add .btn')].pop())
    expect(Object.values(mocks.S.foodLog)[0]).toMatchObject({ name: 'Grandma’s stew', qty: 1, unit: 'portion', kcal: 420 })
    expect(Object.values(mocks.S.myFoods)[0]).toMatchObject({ name: 'Grandma’s stew', unit: 'portion', per: { kcal: 420 } })
  })
  it('My foods: a table food gets your own calories, and goes back to the table’s', async () => {
    await render(<MyFoodsPage />)
    const type = async (el, v) => act(async () => { Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(el, v); el.dispatchEvent(new Event('input', { bubbles: true })) })
    await type(host.querySelector('input[aria-label="Search foods"]'), 'boiled egg')
    await click(rowByText('Egg, boiled'))
    await type(host.querySelector('input[aria-label="kcal per piece"]'), '80')
    await click([...host.querySelectorAll('button')].find(b => b.textContent === 'Save'))
    expect(mocks.S.myFoods['t:egg'].per100.kcal).toBe(160)
    await render(<MyFoodsPage key="b" />)
    await click(rowByText('Egg, boiled'))
    await click([...host.querySelectorAll('button')].find(b => b.textContent === 'Back to the table’s value'))
    expect(mocks.S.myFoods['t:egg'].gone).toBe(true)
  })
  it('the water-retention reset: an overnight jump is named, and today’s steps tick off', async () => {
    mocks.S.nutrition = { profile }
    mocks.S.bodyweight = [{ d: isoOf(new Date(Date.now() - 86400000)), w: 80 }, { d: todayISO(), w: 81.5 }]
    await render(<NutritionPage />)
    expect(rowByText('Water retention reset').textContent).toContain('Up 1.5 kg since your last weigh-in')
    await render(<WaterResetPage key="r" />)
    expect(host.querySelector('.mn-hero h2').textContent).toBe('Up 1.5 kg overnight')
    await click(host.querySelector('.reset-step [role="checkbox"]'))
    expect(mocks.S.habitLog[todayISO()].reset).toEqual(['salt'])
    expect(host.textContent).toContain('water pills')
  })
  it('shows a free account what the paid plan adds instead of the dietitian', async () => {
    mocks.config = { coach: { enabled: false, paidOnly: true } }
    await render(<NutritionPage />)
    expect(host.textContent).toContain('AI dietitian')
    expect(host.textContent).toContain('Payments are coming soon')
    expect(rowByText('Plan my week of meals')).toBeFalsy()
  })
  it('turns the water reminders on in the profile’s time zone', async () => {
    mocks.S.nutrition = { profile }
    await render(<NutritionPage />)
    await click(rowByText('Drink water').querySelector('[role="switch"]'))
    expect(mocks.S.nutrition.reminders.water).toEqual({ on: true, every: 120 })
    expect(typeof mocks.S.nutrition.reminders.tz).toBe('string')
  })
})

describe('Nutrition, the week and a recipe', () => {
  it('lays out the seven days with the training day, the habits and the list, and prints it', async () => {
    mocks.S.nutrition = { profile, plan: DIET }
    await render(<NutritionWeekPage />)
    expect(host.querySelectorAll('.mn-day')).toHaveLength(7)
    expect(host.querySelector('.mn-day.on.today')).toBeTruthy()
    expect(host.querySelectorAll('.mn-meal')).toHaveLength(3)
    expect(host.querySelector('.mn-hero h2').textContent).toBe('Green week')
    expect(host.textContent).toContain('Water first')
    await click(host.querySelector('.mn-shop-i'))
    expect(mocks.S.nutrition.shopDone).toEqual(['oats'])
    await click(btn('Save as PDF'))
    expect(mocks.printed[0][0]).toContain('Green week')
  })
  it('opens a recipe with its ingredients and steps, and leaves for the list without one', async () => {
    mocks.S.nutrition = { profile, plan: DIET }
    mocks.params = { id: 'm2' }
    await render(<RecipePage />)
    expect(host.querySelector('.mn-hero h2').textContent).toBe('Lentil soup')
    expect(host.textContent).toContain('60 g')
    expect(host.textContent).toContain('Stir.')
    mocks.params = { id: 'nope' }
    await render(<RecipePage key="x" />)
    expect(host.querySelector('[data-go="/nutrition"]')).toBeTruthy()
  })
  it('the week page without a week goes back to Nutrition', async () => {
    await render(<NutritionWeekPage />)
    expect(host.querySelector('[data-go="/nutrition"]')).toBeTruthy()
    expect(planDayNumber(todayISO())).toBeGreaterThan(0)
  })
})

describe('Nutrition, the profile', () => {
  it('saves a bounded profile and the country', async () => {
    mocks.S.nutrition = { profile }
    mocks.S.country = 'NL'
    await render(<NutritionProfilePage />)
    const allergy = host.querySelector('input[aria-label="Allergies and intolerances"]')
    await act(async () => { Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(allergy, 'peanuts, gluten'); allergy.dispatchEvent(new Event('input', { bubbles: true })) })
    await click(btn('Save'))
    expect(mocks.S.nutrition.profile.allergies).toEqual(['peanuts', 'gluten'])
    expect(mocks.S.nutrition.profile.heightCm).toBe(168)
    expect(mocks.S.country).toBe('NL')
    expect(mocks.nav).toHaveBeenCalledWith('/nutrition')
  })
})
