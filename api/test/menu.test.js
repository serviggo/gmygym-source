import test from 'node:test';
import assert from 'node:assert/strict';
import { htmlToText, looksLikeMenu, menuFromUrl, fetchGuarded } from '../menu/source.js';
import { extractMessages, parseMenu } from '../menu/extract.js';
import { cleanDishes, dishRefusal, mealBudget, mealChoices, mealFor, pickDishes, planLike } from '../coach/core/menu-pick.js';
import { promptText } from '../agent/ailog.js';
import { toResponsesInput } from '../agent/llm.js';

const D = '2026-11-25';
const plan = { recipes: [{ id: 'b', name: 'Oats', kcal: 400, protein: 20 }, { id: 'l', name: 'Chicken rice', kcal: 600, protein: 45 }, { id: 'd', name: 'Fish salad', kcal: 650, protein: 40 }],
  days: [{ day: 3, meals: [{ slot: 'breakfast', recipe: 'b', servings: 1 }, { slot: 'lunch', recipe: 'l', servings: 1 }, { slot: 'dinner', recipe: 'd', servings: 1 }] }] };
const S = (profile = {}) => ({ nutrition: { plan, profile: { wake: '07:00', ...profile } }, habitLog: {}, foodLog: {} });
const DISHES = [
  { name: 'Izgara tavuk', section: 'Ana yemek', price: '420 ₺', kcal: 560, protein: 48, carbs: 30, fat: 22, tags: ['poultry', 'grilled', 'salad'], contains: ['chicken'] },
  { name: 'Kremalı makarna', kcal: 950, protein: 25, carbs: 110, fat: 45, tags: ['creamy', 'dairy'], contains: ['pasta', 'cream', 'gluten'] },
  { name: 'Fish and chips', kcal: 1000, protein: 38, carbs: 90, fat: 52, tags: ['fish', 'fried', 'fries'], contains: ['cod', 'wheat'] },
  { name: 'Mercimek çorbası', kcal: 220, protein: 12, carbs: 32, fat: 6, tags: ['vegan', 'vegetables'], contains: ['lentils'] },
  { name: 'Fıstıklı baklava', kcal: 520, protein: 8, tags: ['dessert', 'sweet'], contains: ['pistachio', 'nuts', 'wheat'] },
  { name: 'Ayran', kcal: 80, protein: 4, tags: ['drink', 'dairy'] },
];

test('a page becomes plain lines, with its structured menu and PDF links', () => {
  const r = htmlToText('<title>Lezzet &amp; Co</title><style>.x{}</style><div>Köfte <b>320 ₺</b></div><script>alert(1)</script><a href="/m.pdf">PDF</a><script type="application/ld+json">{"@type":"Menu"}</script>', 'https://r.example/q');
  assert.equal(r.title, 'Lezzet & Co');
  assert.ok(r.text.includes('Köfte 320 ₺') && !r.text.includes('alert'));
  assert.deepEqual(r.pdf, ['https://r.example/m.pdf']);
  assert.ok(r.structured.includes('Menu'));
  assert.equal(looksLikeMenu('Menü'), false);
  assert.equal(looksLikeMenu(Array.from({ length: 30 }, (_, i) => `Yemek ${i} 2${i}0 ₺`).join('\n')), true);
});

test('only public addresses are fetched, also after a redirect', async () => {
  await assert.rejects(fetchGuarded('http://127.0.0.1/menu'), e => e.code === 'blocked');
  await assert.rejects(fetchGuarded('http://192.168.1.10/menu'), e => e.code === 'blocked');
  await assert.rejects(fetchGuarded('file:///etc/passwd'), e => e.code === 'blocked');
  const hops = [];
  const fetchImpl = async url => { hops.push(url); return { status: 302, ok: false, headers: new Map([['location', 'http://169.254.169.254/latest']]), body: { cancel() {} } }; };
  await assert.rejects(fetchGuarded('https://example.com/menu', { fetchImpl }), e => e.code === 'blocked');
  assert.deepEqual(hops, ['https://example.com/menu']);
});

test('a page with no menu text goes to the reader, a PDF link on it is read too', async () => {
  const pages = {
    'https://m.example/q/1': { url: 'https://m.example/q/1', type: 'text/html', bytes: Buffer.from('<div id="root"></div><a href="/menu.pdf">Menu</a>') },
    'https://m.example/menu.pdf': { url: 'https://m.example/menu.pdf', type: 'application/pdf', bytes: Buffer.from('%PDF-1.7 menu') },
  };
  let asked = null;
  const out = await menuFromUrl('https://m.example/q/1', { fetchGuarded: async u => pages[u] || Promise.reject(new Error('no')), readWithBrowser: async u => { asked = u; return { title: 'Lezzet', text: 'Menü', shots: ['AAAA'], links: { pdf: [], image: [] } }; } });
  assert.equal(asked, 'https://m.example/q/1');
  assert.deepEqual(out.via, ['page', 'reader', 'pdf']);
  assert.equal(out.images.length, 1); assert.equal(out.pdfs.length, 1);
  const direct = await menuFromUrl('https://m.example/menu.pdf', { fetchGuarded: async u => pages[u] });
  assert.deepEqual(direct.via, ['pdf']);
});

test('the model gets the text, the PDF and the pictures, and the log keeps only their size', () => {
  const m = extractMessages({ url: 'https://m.example', text: 'Köfte 320 ₺', pdfs: [{ name: 'menu.pdf', b64: 'JVBERi0x' }], images: [{ mime: 'image/jpeg', b64: '/9j/AAAA' }] });
  const parts = m[1].content;
  assert.deepEqual(parts.map(p => p.type), ['text', 'file', 'image_url']);
  const logged = promptText(m);
  assert.ok(!logged.includes('JVBERi0x') && !logged.includes('/9j/AAAA'));
  const r = toResponsesInput(m)[1].content;
  assert.deepEqual(r.map(p => p.type), ['input_text', 'input_file', 'input_image']);
  assert.equal(parseMenu('Here: {"restaurant":"Lezzet","dishes":[{"name":"Köfte","kcal":"650","tags":["grilled","nonsense"]}]}').dishes[0].tags[0], 'grilled');
  assert.deepEqual(parseMenu('no json').dishes, []);
});

test('the picks fit the next meal, leave out allergies, dislikes and the diet, and say what to ask for', () => {
  const r = pickDishes(S({ allergies: ['nuts'] }), DISHES, { date: D, now: '18:30' });
  assert.equal(r.slot, 'dinner');
  assert.deepEqual(r.budget, { kcal: 650, protein: 40, from: 'menu' });
  assert.equal(r.picks[0].dish.name, 'Izgara tavuk');
  assert.ok(r.picks[0].why.includes('fits') && r.picks[0].why.includes('protein'));
  assert.ok(r.excluded.some(x => x.name === 'Fıstıklı baklava' && x.why === 'allergy'));
  assert.ok(!r.picks.some(p => p.dish.name === 'Ayran'));
  const fried = r.picks.find(p => p.dish.name === 'Fish and chips');
  if (fried) assert.ok(fried.ask.includes('grilled') && fried.ask.includes('salad-not-fries') && fried.ask.includes('half'));
  const vegan = pickDishes(S({ diet: 'vegan' }), DISHES, { date: D, now: '18:30' });
  assert.equal(vegan.picks[0].dish.name, 'Mercimek çorbası');
  assert.ok(vegan.excluded.some(x => x.name === 'Izgara tavuk' && x.why === 'diet'));
  assert.equal(dishRefusal(cleanDishes([DISHES[1]])[0], { dislikes: 'cream, mushrooms' }), 'dislike');
});

test('the meal and its budget come from the day as replanned', () => {
  assert.equal(mealFor(S(), D, '12:00'), 'lunch');
  assert.equal(mealFor(S(), D, '12:00', 'dinner'), 'dinner');
  const skipped = { ...S(), habitLog: { [D]: { skipped: ['lunch'] } } };
  assert.ok(mealBudget(skipped, D, '18:00', 'dinner').kcal > 650);
  assert.deepEqual(mealBudget({}, D, '12:00', 'lunch', { kcal: 2000, protein: 120 }), { kcal: 700, protein: 42, from: 'targets' });
});

test('the meal is the main one closest to now, one not eaten or skipped yet when there is one', () => {
  assert.equal(mealFor(S(), D, '09:10'), 'breakfast');
  assert.equal(mealFor(S(), D, '14:30'), 'lunch');            // late for lunch is still lunch
  assert.equal(mealFor(S(), D, '17:00'), 'dinner');
  assert.equal(mealFor(S(), D, '22:00'), 'dinner');
  assert.equal(mealFor({ ...S(), habitLog: { [D]: { meals: ['lunch'] } } }, D, '14:30'), 'dinner');
  assert.equal(mealFor({ ...S(), habitLog: { [D]: { skipped: ['breakfast'] } } }, D, '09:00'), 'lunch');
  assert.equal(mealFor({ nutrition: { profile: {} } }, D, '20:00'), 'dinner');   // no plan: the usual times
  // The day's meals to choose from, with their times and planned dishes.
  assert.deepEqual(mealChoices(S(), D, '12:00').map(m => [m.slot, m.at, m.recipe?.name]), [['breakfast', '08:00', 'Oats'], ['lunch', '13:00', 'Chicken rice'], ['dinner', '19:30', 'Fish salad']]);
  assert.deepEqual(mealChoices({ nutrition: { profile: { mealsPerDay: 5 } } }, D).map(m => m.slot), ['breakfast', 'snack1', 'lunch', 'snack2', 'dinner']);
});

test('a dish like the planned one, in any language, is always among the picks', () => {
  const grilled = { name: 'Izgara tavuk', tags: ['poultry', 'grilled'], contains: ['chicken'] };
  assert.ok(planLike(grilled, { name: 'Tavuk ızgara ve bulgur pilavı', ingredients: [{ item: 'tavuk göğsü' }] }) >= 0.9);
  assert.equal(planLike({ name: 'Mercimek çorbası', tags: ['vegan'], contains: ['lentils'] }, { name: 'Fırında somon', ingredients: [{ item: 'somon' }] }), 0);
  assert.ok(planLike({ name: 'Grilled salmon', tags: ['fish', 'grilled'], contains: ['salmon'] }, { name: 'Fırında somon', ingredients: [{ item: 'somon' }] }) >= 0.5);
  assert.ok(planLike({ name: 'Куриные котлеты', tags: [], contains: [] }, { name: 'Курица с рисом' }) >= 0.5);
  assert.ok(planLike({ name: 'Lachsfilet', tags: ['fish'], contains: ['salmon'] }, { name: 'Lachs mit Gemüse', tags: ['dinner', 'fish', 'baked'] }) >= 0.5);
  // Dinner planned as baked salmon: the fish dish is offered even where others fit the numbers better.
  const salmon = { recipes: [{ id: 'd', name: 'Fırında somon ve sebze', kcal: 600, protein: 40, ingredients: [{ item: 'somon' }, { item: 'kabak' }] }],
    days: [{ day: 3, meals: [{ slot: 'dinner', recipe: 'd', servings: 1 }] }] };
  const menu = [
    ...Array.from({ length: 4 }, (_, i) => ({ name: 'Izgara köfte ' + i, kcal: 600, protein: 42, tags: ['meat', 'grilled', 'salad'], contains: ['beef'] })),
    { name: 'Levrek tava', kcal: 900, protein: 35, tags: ['fish', 'fried'], contains: ['sea bass', 'wheat'] },
  ];
  const r = pickDishes({ nutrition: { plan: salmon, profile: {} }, habitLog: {}, foodLog: {} }, menu, { date: D, now: '19:45' });
  assert.equal(r.slot, 'dinner');
  assert.deepEqual(r.planned, { name: 'Fırında somon ve sebze', portion: null });
  const fish = r.picks.find(p => p.dish.name === 'Levrek tava');
  assert.ok(fish && fish.why[0] === 'plan' && fish.ask.includes('grilled'));
  assert.equal(r.picks.length, 3);
  assert.ok(!r.others.some(d => d.name === 'Levrek tava'));
  // Asked for another meal, the picks follow that one.
  assert.equal(pickDishes({ nutrition: { plan: salmon, profile: {} } }, menu, { date: D, now: '19:45', slot: 'lunch' }).planned, null);
});

test('a long text menu is read in parts at once, and merged without repeats', async () => {
  const { menuParts, mergeMenus } = await import('../menu/extract.js');
  const text = Array.from({ length: 600 }, (_, i) => `Dish number ${i} with a long description ${i} 1${i} ₺`).join('\n');
  const parts = menuParts({ url: 'x', text });
  assert.ok(parts.length > 1 && parts.length <= 4);
  assert.equal(parts.map(p => p.text.replace(/^\(continued[^\n]*\n/, '')).join('\n'), text);
  assert.equal(menuParts({ text, images: [{}] }).length, 1);
  const m = mergeMenus([{ restaurant: '', dishes: [{ name: 'Köfte' }] }, { restaurant: 'Lezzet', dishes: [{ name: 'köfte' }, { name: 'Ayran' }] }]);
  assert.deepEqual([m.restaurant, m.dishes.length], ['Lezzet', 2]);
});
