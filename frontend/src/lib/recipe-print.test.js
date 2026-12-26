import { describe, it, expect } from 'vitest'
import { recipePrintHtml, weekPrintHtml } from './recipe-print.js'

const plan = {
  name: 'Akdeniz haftası', summary: 'Simple <b>food</b>.',
  days: [{ day: 1, kcal: 1900, meals: [{ slot: 'breakfast', recipe: 'm1', servings: 1 }, { slot: 'dinner', recipe: 'm2', servings: 2 }] }],
  recipes: [
    { id: 'm1', name: 'Menemen', minutes: 15, kcal: 400, protein: 20, carbs: 10, fat: 25, ingredients: [{ item: 'eggs', qty: '2' }, { item: 'tomato', qty: '150 g' }], steps: ['Cook the tomatoes.', 'Add the eggs.'] },
    { id: 'm2', name: 'Mercimek çorbası', minutes: 30, kcal: 300, protein: 15, carbs: 40, fat: 8, ingredients: [{ item: 'red lentils', qty: '80 g' }], steps: ['Simmer.'] }
  ],
  habits: [{ title: 'Water', why: 'Two glasses before lunch.' }], shopping: [{ item: 'eggs', qty: '12' }]
}

describe('recipes on paper', () => {
  it('prints one recipe with its ingredients, steps and the warning', () => {
    const html = recipePrintHtml(plan.recipes[0])
    expect(html).toContain('<h1>Menemen</h1>')
    expect(html).toContain('<li>tomato <span class="q">150 g</span></li>')
    expect(html).toContain('<li>Add the eggs.</li>')
    expect(html).toContain('not medical advice')
  })
  it('prints the week: days, servings, every recipe with its days, the shopping list, escaped', () => {
    const html = weekPrintHtml(plan, { targets: { kcal: 2000, protein: 140, waterMl: 2800 }, training: { 1: ['Push'] } })
    expect(html).toMatch(/<span class="s">Dinner<\/span><span class="e">600 kcal<\/span><span class="n">Mercimek çorbası ×2<\/span>/)
    expect(html).toContain('Training day')
    expect(html).toContain('Simple &lt;b&gt;food&lt;/b&gt;.')
    expect(html).toContain('<li>eggs <span class="q">12</span></li>')
    expect(html).toContain('2000 kcal a day')
    expect(html.match(/class="rc keep"/g)).toHaveLength(2)
    expect(html).toMatch(/Menemen<\/h3>\s*<p class="m">[^<]*Monday/)
  })
})
