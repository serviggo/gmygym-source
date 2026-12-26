// afitapp's table of common foods and the portions they are logged in. Shared by the app (the
// calorie log's suggestions, lib/food-units.js) and the server (the coach's log_food), so a
// portion means the same everywhere.
//
// Each food: per 100 g (or 100 ml for drinks) its kcal, protein, carbs and fat, and the units it is
// usually eaten in, each with its grams. Values are rounded averages from standard food tables
// (USDA FoodData Central, the Turkish TürKomp table); a home recipe can differ, which is why every
// food's calories per unit can be changed in the app (S.myFoods). Names in English and Turkish;
// the other languages search and show the English name.

// The units a portion can be counted in. g and ml are counted as they are; the rest are a
// number of something.
export const UNITS = Object.freeze(['g', 'ml', 'piece', 'slice', 'tbsp', 'tsp', 'cup', 'glass', 'bowl', 'portion', 'handful', 'scoop', 'can']);

// [id, English, Turkish, kcal, protein, carbs, fat (per 100 g or ml), { unit: grams }, default unit]
const ROWS = [
  // breakfast
  ['egg', 'Egg, boiled', 'Haşlanmış yumurta', 143, 12.6, 0.7, 9.5, { piece: 50 }, 'piece'],
  ['egg-fried', 'Fried egg', 'Sahanda yumurta', 196, 13.6, 0.8, 15, { piece: 46 }, 'piece'],
  ['omelette', 'Omelette', 'Omlet', 154, 10.6, 0.6, 11.7, { portion: 120 }, 'portion'],
  ['menemen', 'Menemen', 'Menemen', 110, 6, 5, 8, { portion: 200, tbsp: 20 }, 'portion'],
  ['white-cheese', 'White cheese (feta)', 'Beyaz peynir', 264, 17, 3, 21, { slice: 30, tbsp: 15 }, 'slice'],
  ['kasar', 'Kashar cheese', 'Kaşar peyniri', 360, 25, 2, 28, { slice: 20 }, 'slice'],
  ['labneh', 'Labneh', 'Labne', 240, 6, 4, 22, { tbsp: 15 }, 'tbsp'],
  ['cottage', 'Cottage cheese', 'Lor peyniri', 98, 11, 3.4, 4.3, { tbsp: 20, portion: 150 }, 'tbsp'],
  ['olives-green', 'Green olives', 'Yeşil zeytin', 145, 1, 3.8, 15, { piece: 4 }, 'piece'],
  ['olives-black', 'Black olives', 'Siyah zeytin', 115, 0.8, 6, 11, { piece: 4 }, 'piece'],
  ['honey', 'Honey', 'Bal', 304, 0.3, 82, 0, { tsp: 7, tbsp: 21 }, 'tsp'],
  ['jam', 'Jam', 'Reçel', 250, 0.4, 63, 0.1, { tsp: 7, tbsp: 20 }, 'tsp'],
  ['tahini', 'Tahini', 'Tahin', 595, 17, 21, 54, { tbsp: 15, tsp: 5 }, 'tbsp'],
  ['pekmez', 'Grape molasses', 'Pekmez', 293, 0, 73, 0, { tbsp: 20, tsp: 7 }, 'tbsp'],
  ['peanut-butter', 'Peanut butter', 'Fıstık ezmesi', 588, 25, 20, 50, { tbsp: 16, tsp: 5 }, 'tbsp'],
  ['choc-spread', 'Hazelnut chocolate spread', 'Fındık kreması', 539, 6.3, 57.5, 31, { tbsp: 19, tsp: 6 }, 'tbsp'],
  ['butter', 'Butter', 'Tereyağı', 717, 0.9, 0.1, 81, { tsp: 5, tbsp: 14 }, 'tsp'],
  ['olive-oil', 'Olive oil', 'Zeytinyağı', 884, 0, 0, 100, { tsp: 4.5, tbsp: 13.5 }, 'tbsp'],
  ['sugar', 'Sugar', 'Şeker', 387, 0, 100, 0, { tsp: 4, piece: 3 }, 'tsp'],
  ['oats', 'Oats', 'Yulaf ezmesi', 389, 16.9, 66, 6.9, { tbsp: 8, cup: 80, portion: 40 }, 'portion'],
  ['granola', 'Granola', 'Granola', 471, 10, 64, 20, { tbsp: 10, portion: 45 }, 'portion'],
  ['cornflakes', 'Corn flakes', 'Mısır gevreği', 357, 7.5, 84, 0.4, { cup: 28, portion: 30 }, 'portion'],
  ['pancake', 'Pancake', 'Pankek', 227, 6.4, 28, 9.7, { piece: 50 }, 'piece'],
  ['croissant', 'Croissant', 'Kruvasan', 406, 8, 46, 21, { piece: 60 }, 'piece'],
  ['sucuk', 'Sucuk', 'Sucuk', 450, 20, 2, 40, { slice: 10 }, 'slice'],
  ['turkey-ham', 'Smoked turkey slices', 'Hindi füme', 110, 18, 3, 3, { slice: 15 }, 'slice'],
  ['cheese-toastie', 'Cheese toastie', 'Kaşarlı tost', 300, 13, 30, 14, { piece: 140 }, 'piece'],
  // bread and grains
  ['bread-white', 'White bread', 'Beyaz ekmek', 265, 9, 49, 3.2, { slice: 30 }, 'slice'],
  ['bread-whole', 'Whole-grain bread', 'Tam buğday ekmeği', 247, 13, 41, 3.4, { slice: 32 }, 'slice'],
  ['simit', 'Simit', 'Simit', 275, 9, 50, 5, { piece: 120 }, 'piece'],
  ['lavash', 'Lavash or tortilla', 'Lavaş', 300, 8, 50, 7, { piece: 60 }, 'piece'],
  ['rice', 'Rice, cooked', 'Pirinç, haşlanmış', 130, 2.7, 28, 0.3, { tbsp: 20, portion: 180, cup: 160 }, 'portion'],
  ['pilav', 'Rice pilaf', 'Pirinç pilavı', 165, 3, 28, 4.5, { tbsp: 20, portion: 180 }, 'portion'],
  ['bulgur-pilav', 'Bulgur pilaf', 'Bulgur pilavı', 135, 3.5, 24, 3, { tbsp: 20, portion: 180 }, 'portion'],
  ['pasta', 'Pasta, cooked', 'Makarna, haşlanmış', 158, 5.8, 31, 0.9, { portion: 200, cup: 140, tbsp: 20 }, 'portion'],
  ['quinoa', 'Quinoa, cooked', 'Kinoa, haşlanmış', 120, 4.4, 21, 1.9, { tbsp: 15, portion: 150 }, 'portion'],
  ['potato', 'Potato, boiled', 'Haşlanmış patates', 87, 1.9, 20, 0.1, { piece: 150 }, 'piece'],
  ['sweet-potato', 'Sweet potato, baked', 'Tatlı patates', 90, 2, 21, 0.2, { piece: 130 }, 'piece'],
  ['fries', 'French fries', 'Patates kızartması', 312, 3.4, 41, 15, { portion: 120, handful: 30 }, 'portion'],
  // home cooking
  ['lentil-soup', 'Lentil soup', 'Mercimek çorbası', 70, 3.5, 10, 1.8, { bowl: 250, cup: 240 }, 'bowl'],
  ['chicken-soup', 'Chicken soup', 'Tavuk çorbası', 45, 3.5, 4, 1.5, { bowl: 250 }, 'bowl'],
  ['tomato-soup', 'Tomato soup', 'Domates çorbası', 50, 1.2, 7, 2, { bowl: 250 }, 'bowl'],
  ['bean-stew', 'White bean stew', 'Kuru fasulye', 110, 6, 14, 3.5, { portion: 250, tbsp: 20 }, 'portion'],
  ['chickpea-stew', 'Chickpea stew', 'Nohut yemeği', 120, 6, 16, 3.5, { portion: 250, tbsp: 20 }, 'portion'],
  ['green-beans', 'Green beans in olive oil', 'Zeytinyağlı taze fasulye', 90, 1.8, 7, 6, { portion: 200, tbsp: 20 }, 'portion'],
  ['sarma', 'Stuffed vine leaves', 'Yaprak sarma', 150, 3, 20, 7, { piece: 15 }, 'piece'],
  ['manti', 'Manti with yoghurt', 'Yoğurtlu mantı', 180, 8, 22, 6, { portion: 300, tbsp: 20 }, 'portion'],
  ['karniyarik', 'Stuffed aubergine', 'Karnıyarık', 130, 5, 8, 9, { piece: 200, portion: 250 }, 'piece'],
  ['kofte', 'Meatballs (köfte)', 'Köfte', 250, 17, 6, 18, { piece: 30, portion: 150 }, 'piece'],
  ['adana', 'Adana kebab', 'Adana kebap', 280, 18, 2, 22, { piece: 100, portion: 180 }, 'portion'],
  ['doner', 'Döner meat', 'Döner', 230, 18, 5, 15, { portion: 150 }, 'portion'],
  ['durum', 'Döner wrap', 'Dürüm', 220, 12, 22, 9, { piece: 300 }, 'piece'],
  ['lahmacun', 'Lahmacun', 'Lahmacun', 230, 10, 30, 8, { piece: 130 }, 'piece'],
  ['pide', 'Pide with minced meat', 'Kıymalı pide', 250, 12, 30, 9, { piece: 300, slice: 75 }, 'slice'],
  ['borek', 'Cheese börek', 'Peynirli börek', 300, 9, 27, 17, { slice: 100, portion: 150 }, 'slice'],
  ['coban-salad', 'Shepherd’s salad', 'Çoban salatası', 70, 1, 4, 5.5, { portion: 150, bowl: 250 }, 'portion'],
  ['green-salad', 'Green salad, no dressing', 'Yeşil salata, sossuz', 17, 1.2, 3, 0.2, { portion: 100, bowl: 200 }, 'portion'],
  ['hummus', 'Hummus', 'Humus', 166, 8, 14, 9.6, { tbsp: 15 }, 'tbsp'],
  ['pizza', 'Pizza', 'Pizza', 266, 11, 33, 10, { slice: 110 }, 'slice'],
  ['burger', 'Hamburger', 'Hamburger', 254, 13, 24, 12, { piece: 200 }, 'piece'],
  // meat, fish, eggs and plant protein
  ['chicken-breast', 'Chicken breast, grilled', 'Izgara tavuk göğsü', 165, 31, 0, 3.6, { portion: 150, g: 1 }, 'portion'],
  ['chicken-thigh', 'Chicken thigh, grilled', 'Izgara tavuk but', 209, 26, 0, 10.9, { piece: 100 }, 'piece'],
  ['beef', 'Beef steak, lean', 'Dana biftek, yağsız', 250, 26, 0, 15, { portion: 150 }, 'portion'],
  ['salmon', 'Salmon', 'Somon', 208, 20, 0, 13, { portion: 150 }, 'portion'],
  ['sea-bass', 'Sea bass, grilled', 'Izgara levrek', 124, 23.6, 0, 2.6, { portion: 200 }, 'portion'],
  ['tuna', 'Tuna in water', 'Ton balığı, suda', 116, 26, 0, 1, { can: 120, tbsp: 15 }, 'can'],
  ['shrimp', 'Shrimp', 'Karides', 99, 24, 0.2, 0.3, { portion: 100 }, 'portion'],
  ['lentils', 'Lentils, cooked', 'Mercimek, haşlanmış', 116, 9, 20, 0.4, { tbsp: 15, portion: 150 }, 'portion'],
  ['chickpeas', 'Chickpeas, cooked', 'Nohut, haşlanmış', 164, 8.9, 27, 2.6, { tbsp: 15, portion: 150 }, 'portion'],
  ['tofu', 'Tofu', 'Tofu', 76, 8, 1.9, 4.8, { portion: 100 }, 'portion'],
  ['whey', 'Whey protein powder', 'Whey protein tozu', 400, 80, 8, 6, { scoop: 30 }, 'scoop'],
  ['protein-bar', 'Protein bar', 'Protein bar', 350, 30, 35, 10, { piece: 60 }, 'piece'],
  // dairy and drinks (per 100 ml)
  ['yoghurt', 'Yoghurt, plain', 'Yoğurt', 61, 3.5, 4.7, 3.3, { tbsp: 20, bowl: 200, portion: 150 }, 'bowl'],
  ['greek-yoghurt', 'Greek yoghurt, 2%', 'Süzme yoğurt, az yağlı', 73, 10, 3.9, 2, { portion: 170, tbsp: 20 }, 'portion'],
  ['ayran', 'Ayran', 'Ayran', 37, 1.7, 2.5, 2, { glass: 200, ml: 1 }, 'glass'],
  ['kefir', 'Kefir', 'Kefir', 52, 3.6, 4, 2.7, { glass: 200, ml: 1 }, 'glass'],
  ['milk', 'Milk, whole', 'Süt, tam yağlı', 61, 3.2, 4.8, 3.3, { glass: 200, cup: 240, ml: 1 }, 'glass'],
  ['milk-semi', 'Milk, semi-skimmed', 'Süt, yarım yağlı', 46, 3.4, 4.8, 1.6, { glass: 200, cup: 240, ml: 1 }, 'glass'],
  ['latte', 'Latte', 'Latte', 54, 3, 4.5, 2.8, { cup: 240, ml: 1 }, 'cup'],
  ['orange-juice', 'Orange juice', 'Portakal suyu', 45, 0.7, 10, 0.2, { glass: 200, ml: 1 }, 'glass'],
  ['cola', 'Cola', 'Kola', 42, 0, 10.6, 0, { can: 330, glass: 200, ml: 1 }, 'can'],
  ['beer', 'Beer', 'Bira', 43, 0.5, 3.6, 0, { can: 330, glass: 330, ml: 1 }, 'glass'],
  ['wine', 'Wine, red', 'Kırmızı şarap', 85, 0.1, 2.6, 0, { glass: 150, ml: 1 }, 'glass'],
  // fruit, vegetables and nuts
  ['apple', 'Apple', 'Elma', 52, 0.3, 14, 0.2, { piece: 180 }, 'piece'],
  ['banana', 'Banana', 'Muz', 89, 1.1, 23, 0.3, { piece: 120 }, 'piece'],
  ['orange', 'Orange', 'Portakal', 47, 0.9, 12, 0.1, { piece: 150 }, 'piece'],
  ['grapes', 'Grapes', 'Üzüm', 69, 0.7, 18, 0.2, { handful: 80, bowl: 150 }, 'handful'],
  ['strawberries', 'Strawberries', 'Çilek', 32, 0.7, 7.7, 0.3, { handful: 80, bowl: 150 }, 'bowl'],
  ['watermelon', 'Watermelon', 'Karpuz', 30, 0.6, 7.6, 0.2, { slice: 300 }, 'slice'],
  ['dates', 'Dates', 'Hurma', 282, 2.5, 75, 0.4, { piece: 8 }, 'piece'],
  ['dried-apricot', 'Dried apricots', 'Kuru kayısı', 241, 3.4, 63, 0.5, { piece: 8 }, 'piece'],
  ['avocado', 'Avocado', 'Avokado', 160, 2, 8.5, 14.7, { piece: 150 }, 'piece'],
  ['tomato', 'Tomato', 'Domates', 18, 0.9, 3.9, 0.2, { piece: 120 }, 'piece'],
  ['cucumber', 'Cucumber', 'Salatalık', 15, 0.7, 3.6, 0.1, { piece: 200 }, 'piece'],
  ['pepper', 'Green pepper', 'Yeşil biber', 20, 0.9, 4.6, 0.2, { piece: 40 }, 'piece'],
  ['carrot', 'Carrot', 'Havuç', 41, 0.9, 10, 0.2, { piece: 70 }, 'piece'],
  ['broccoli', 'Broccoli', 'Brokoli', 35, 2.4, 7, 0.4, { portion: 150 }, 'portion'],
  ['almonds', 'Almonds', 'Badem', 579, 21, 22, 50, { handful: 30, piece: 1.2 }, 'handful'],
  ['walnuts', 'Walnuts', 'Ceviz', 654, 15, 14, 65, { handful: 30, piece: 5 }, 'handful'],
  ['hazelnuts', 'Hazelnuts', 'Fındık', 628, 15, 17, 61, { handful: 30 }, 'handful'],
  ['peanuts', 'Peanuts', 'Yer fıstığı', 567, 26, 16, 49, { handful: 30 }, 'handful'],
  // sweets and snacks
  ['dark-choc', 'Dark chocolate, 70%', 'Bitter çikolata, %70', 598, 7.8, 46, 43, { piece: 10 }, 'piece'],
  ['milk-choc', 'Milk chocolate', 'Sütlü çikolata', 535, 7.6, 59, 30, { piece: 10 }, 'piece'],
  ['biscuit', 'Biscuit', 'Bisküvi', 480, 6.5, 68, 20, { piece: 10 }, 'piece'],
  ['crisps', 'Crisps', 'Cips', 536, 7, 53, 35, { handful: 25, portion: 40 }, 'handful'],
  ['ice-cream', 'Ice cream', 'Dondurma', 207, 3.5, 24, 11, { scoop: 65 }, 'scoop'],
  ['baklava', 'Baklava', 'Baklava', 430, 6, 50, 23, { piece: 40 }, 'piece'],
  ['sutlac', 'Rice pudding', 'Sütlaç', 130, 3.5, 22, 3.2, { bowl: 200 }, 'bowl'],
  ['lokum', 'Turkish delight', 'Lokum', 380, 0.2, 94, 0.5, { piece: 12 }, 'piece'],
  ['halva', 'Tahini halva', 'Tahin helvası', 516, 12, 55, 29, { slice: 40, tbsp: 15 }, 'slice'],
];

const isLiquid = units => Object.hasOwn(units, 'ml');
export const FOODS = Object.freeze(ROWS.map(([id, en, tr, kcal, protein, carbs, fat, units, def]) => Object.freeze({
  id, names: Object.freeze({ en, tr }), per100: Object.freeze({ kcal, protein, carbs, fat }),
  // Every food can also be counted in grams (or millilitres for a drink).
  units: Object.freeze({ ...units, ...(isLiquid(units) ? { ml: 1 } : { g: 1 }) }), def,
})));
const BY_ID = new Map(FOODS.map(f => [f.id, f]));
export const foodById = id => BY_ID.get(id) || null;

const round1 = n => Math.round(n * 10) / 10;
/** One `unit` of catalogue food `f`: { kcal, protein, carbs, fat }, or null for a unit it has not. */
export function perUnit(f, unit) {
  const g = f && f.units[unit];
  if (!g) return null;
  const k = g / 100;
  return { kcal: round1(f.per100.kcal * k), protein: round1(f.per100.protein * k), carbs: round1(f.per100.carbs * k), fat: round1(f.per100.fat * k) };
}

/** Folded for search: lower case, Turkish dotted and dotless i alike, accents gone. */
export const fold = s => String(s || '').toLocaleLowerCase('tr').replace(/ı/g, 'i').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\s+/g, ' ').trim();

/** A portion amount: a positive number up to 5000, to two decimals; else `fallback`. */
export function cleanQty(v, fallback = 1) {
  const n = typeof v === 'number' ? v : Number(v);
  return Number.isFinite(n) && n > 0 && n <= 5000 ? Math.round(n * 100) / 100 : fallback;
}
export const cleanUnit = u => (UNITS.includes(u) ? u : 'portion');

/** Bounded nutrients of one unit: { kcal, protein, carbs, fat }, or null when kcal is missing. */
export function cleanPer(p) {
  if (!p || typeof p !== 'object') return null;
  const num = (v, hi) => { const n = typeof v === 'number' ? v : Number(v); return Number.isFinite(n) && n >= 0 && n <= hi ? round1(n) : 0; };
  const kcal = typeof p.kcal === 'number' ? p.kcal : Number(p.kcal);
  if (!Number.isFinite(kcal) || kcal < 0 || kcal > 5000) return null;
  return { kcal: round1(kcal), protein: num(p.protein, 500), carbs: num(p.carbs, 800), fat: num(p.fat, 400) };
}

/** The totals of `qty` units at `per` each, rounded the way the food log keeps them. */
export function portionTotals(per, qty) {
  const q = cleanQty(qty);
  return { kcal: Math.round(per.kcal * q), protein: Math.round(per.protein * q), carbs: Math.round(per.carbs * q), fat: Math.round(per.fat * q) };
}

/* ---------------- an amount written into a name ---------------- */

// The words people (and the coach) write for a unit, in English and Turkish, longest first so
// "tatlı kaşığı" is a teaspoon before "kaşık" is read as a tablespoon.
const UNIT_WORDS = [
  ['tsp', ['tatlı kaşığı', 'tatlı kaşık', 'çay kaşığı', 'çay kaşık', 'teaspoons', 'teaspoon', 'tsp']],
  ['tbsp', ['yemek kaşığı', 'yemek kaşık', 'kaşık', 'kasik', 'tablespoons', 'tablespoon', 'spoons', 'spoon', 'tbsp']],
  ['piece', ['adet', 'tane', 'pieces', 'piece', 'pcs', 'pc']],
  ['slice', ['dilim', 'slices', 'slice']],
  ['bowl', ['kase', 'bowls', 'bowl']],
  ['glass', ['bardak', 'glasses', 'glass']],
  ['cup', ['fincan', 'kupa', 'cups', 'cup']],
  ['handful', ['avuç', 'handfuls', 'handful']],
  ['scoop', ['ölçek', 'scoops', 'scoop']],
  ['can', ['kutu', 'cans', 'can']],
  ['portion', ['porsiyon', 'tabak', 'portions', 'portion', 'servings', 'serving', 'plates', 'plate']],
  ['g', ['gram', 'gr', 'g']],
  ['ml', ['ml']],
];
const NUMBER_WORDS = { yarım: 0.5, half: 0.5, bir: 1, one: 1, a: 1, an: 1, iki: 2, two: 2, üç: 3, three: 3, dört: 4, four: 4, beş: 5, five: 5 };
const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const UNIT_RE = UNIT_WORDS.flatMap(([u, ws]) => ws.map(w => [u, w])).sort((a, b) => b[1].length - a[1].length);
const AMOUNT = new RegExp(`^(\\d+(?:[.,]\\d+)?|½|${Object.keys(NUMBER_WORDS).join('|')})\\s*(${UNIT_RE.map(([, w]) => esc(w)).join('|')})?$`, 'iu');

/** "2 kaşık", "yarım porsiyon", "150 g" → { qty, unit }, or null when it is not an amount. */
export function readAmount(text) {
  const m = AMOUNT.exec(String(text || '').trim().toLocaleLowerCase('tr'));
  if (!m) return null;
  const n = m[1] === '½' ? 0.5 : Object.hasOwn(NUMBER_WORDS, m[1]) ? NUMBER_WORDS[m[1]] : Number(m[1].replace(',', '.'));
  if (!m[2] && !/^\d/.test(m[1]) && m[1] !== '½') return null; // "a" or "bir" on its own is no amount
  const unit = m[2] ? UNIT_RE.find(([, w]) => w === m[2].toLocaleLowerCase('tr'))[0] : 'portion';
  const qty = cleanQty(n, 0);
  return qty ? { qty, unit } : null;
}

/**
 * A food's name with the amount taken out of it: "Köfte (1 adet)" → { name: 'Köfte', qty: 1,
 * unit: 'piece' }, "Zeytinyağlı fasulye (2 kaşık)" → 2 tbsp. Null when the name holds no amount
 * ("Domates ve salatalık (küçük porsiyon)" keeps its words).
 */
export function splitPortion(name) {
  const s = String(name || '').trim();
  const m = /^(.*\S)\s*\(([^()]+)\)\s*$/u.exec(s);
  if (!m) return null;
  const a = readAmount(m[2]);
  return a ? { name: m[1].trim(), ...a } : null;
}
