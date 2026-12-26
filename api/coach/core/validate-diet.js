/* The dietitian's answer (prompts/diet.md), judged before anyone sees it. Like validate.js for a
 * plan, this is the boundary: a menu that names a recipe it does not have, misses a day, or puts a
 * declared allergen in a dish is sent back once (the pipeline's repair round) and otherwise
 * refused. Numbers are bounded, strings cut, unknown fields dropped. */
import { MEAL_SLOTS } from './nutrition.js';

const str = (v, n) => (typeof v === 'string' ? v.replace(/[\u0000-\u001f\u007f]+/g, ' ').trim().slice(0, n) : '');
const num = (v, lo, hi) => { const n = Number(v); return Number.isFinite(n) && n >= lo && n <= hi ? Math.round(n) : null; };
const list = v => (Array.isArray(v) ? v : []);
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;
const fold = s => String(s || '').normalize('NFKD').replace(/[̀-ͯ]/g, '').toLowerCase();

export const MAX_RECIPES = 16;

/** The words of an allergy as they could appear in an ingredient ("peanuts" → "peanut"). */
const stems = a => fold(a).split(/[,;/]| and | ve /).map(s => s.trim().replace(/(es|s)$/, '')).filter(s => s.length >= 3);

// The common allergens by the words a menu uses for them, in the app's main languages: "fıstık" on
// the profile has to stop "peanut butter", and "milk" has to stop "peynir". `except` is what only
// looks like it (eggplant, coconut milk). A list of words is a safety net, not a guarantee.
const FAMILIES = [
  { words: ['peanut', 'groundnut', 'fıst', 'erdnuss', 'cacahuete', 'cacahuate', 'arachide', 'arachidi', 'amendoim', 'арахис'] },
  { words: ['milk', 'dairy', 'lactose', 'cheese', 'yogurt', 'yoghurt', 'butter', 'cream', 'whey', 'casein', 'kefir', 'süt', 'laktoz', 'peynir', 'yoğurt', 'tereyağ', 'krema', 'kaymak', 'lor', 'labne', 'ayran', 'milch', 'käse', 'joghurt', 'leche', 'queso', 'lait', 'fromage', 'formaggio', 'leite', 'queijo', 'молок', 'сыр', 'йогурт'],
    except: ['coconut milk', 'coconut cream', 'almond milk', 'oat milk', 'soy milk', 'rice milk', 'peanut butter', 'almond butter', 'butternut', 'badem sütü', 'yulaf sütü', 'soya sütü', 'hindistan cevizi sütü'] },
  { words: ['egg', 'yumurta', 'eier', 'huevo', 'oeuf', 'œuf', 'uovo', 'uova', 'яйц'], except: ['eggplant'] },
  { words: ['gluten', 'wheat', 'flour', 'bread', 'pasta', 'noodle', 'bulgur', 'barley', 'rye', 'semolina', 'couscous', 'buğday', 'ekmek', 'makarna', 'arpa', 'çavdar', 'irmik', 'kuskus', 'erişte', 'lavaş', 'weizen', 'trigo', 'blé', 'grano', 'пшениц'], except: ['rice flour', 'almond flour', 'pirinç unu', 'buckwheat'] },
  { words: ['soya', 'soy sauce', 'soy milk', 'soybean', 'tofu', 'edamame', 'tempeh', 'miso', 'soy sos'] },
  { words: ['fish', 'salmon', 'tuna', 'trout', 'sardine', 'anchovy', 'mackerel', 'balık', 'somon', 'ton balığ', 'levrek', 'çipura', 'hamsi', 'uskumru', 'sardalya', 'palamut', 'fisch', 'lachs', 'pescado', 'poisson', 'pesce', 'peixe', 'рыб'] },
  { words: ['shellfish', 'shrimp', 'prawn', 'crab', 'lobster', 'mussel', 'oyster', 'clam', 'squid', 'octopus', 'karides', 'midye', 'yengeç', 'istakoz', 'kalamar', 'ahtapot', 'garnele', 'gamba', 'crevette', 'креветк'] },
  { words: ['tree nut', 'almond', 'walnut', 'hazelnut', 'cashew', 'pistachio', 'pecan', 'macadamia', 'badem', 'ceviz', 'fındık', 'kaju', 'antep', 'nuss', 'mandel', 'almendra', 'noisette', 'noix', 'mandorl', 'орех', 'миндал'], except: ['hindistan cevizi', 'coconut'] },
  { words: ['sesame', 'susam', 'tahin', 'sesam', 'sésame', 'кунжут'] },
].map(f => ({ words: f.words.map(fold), except: (f.except || []).map(fold) }));
const atWordStart = (text, w) => { for (let i = text.indexOf(w); i >= 0; i = text.indexOf(w, i + 1)) if (i === 0 || !/[\p{L}\p{N}]/u.test(text[i - 1])) return true; return false; };

/** The allergen `recipe` names in its title or ingredients, in any of those languages, or null. */
export function allergenIn(recipe, allergies) {
  const said = list(allergies).flatMap(stems);
  if (!said.length) return null;
  const text = fold([recipe?.name, ...list(recipe?.ingredients).map(i => i?.item)].join(' | '));
  const without = (t, f) => f.except.reduce((x, e) => x.split(e).join(' '), t);
  for (const a of said) {
    const families = FAMILIES.filter(f => f.words.some(w => atWordStart(a, w) || atWordStart(w, a)));
    if (families.reduce(without, text).includes(a)) return a;
    for (const f of families) {
      const rest = without(text, f);
      const hit = f.words.find(w => atWordStart(rest, w));
      if (hit) return hit;
    }
  }
  return null;
}

/**
 * @param data the parsed answer
 * @param ctx { allergies: string[], kcal: number | null, mealsPerDay: number }
 * @returns {{ ok: true, proposal: { diet } } | { ok: false, errors: string[] }}
 */
export function validateDiet(data, ctx = {}) {
  const errors = [];
  if (!data || typeof data !== 'object' || Array.isArray(data)) return { ok: false, errors: ['the answer was not an object'] };

  const recipes = [];
  const ids = new Set();
  for (const r of list(data.recipes).slice(0, MAX_RECIPES)) {
    const id = str(r?.id, 12);
    if (!id || ids.has(id)) { errors.push(`recipe ids must be present and unique (got "${id}")`); continue; }
    ids.add(id);
    const ingredients = list(r.ingredients).slice(0, 14).map(i => ({ item: str(i?.item, 60), qty: str(i?.qty, 30) })).filter(i => i.item);
    const steps = list(r.steps).slice(0, 8).map(s => str(s, 240)).filter(Boolean);
    if (!str(r.name, 80)) errors.push(`recipe ${id} has no name`);
    if (!ingredients.length) errors.push(`recipe ${id} has no ingredients`);
    recipes.push({
      id, name: str(r.name, 80), minutes: num(r.minutes, 0, 240) ?? 0,
      kcal: num(r.kcal, 0, 3000) ?? 0, protein: num(r.protein, 0, 300) ?? 0, carbs: num(r.carbs, 0, 500) ?? 0, fat: num(r.fat, 0, 300) ?? 0,
      ingredients, ...(str(r.portion, 60) ? { portion: str(r.portion, 60) } : {}), steps, tags: list(r.tags).slice(0, 8).map(t => str(t, 24)).filter(Boolean)
    });
  }
  if (!recipes.length) errors.push('recipes must be a non-empty array');

  // A declared allergy is absolute: any recipe that names it, in a dish or an ingredient, goes back.
  if (list(ctx.allergies).length) {
    for (const r of recipes) {
      const hit = allergenIn(r, ctx.allergies);
      if (hit) errors.push(`recipe ${r.id} ("${r.name}") contains "${hit}", which this person is allergic to — replace it`);
    }
  }

  const byId = new Map(recipes.map(r => [r.id, r]));
  const days = [];
  const seen = new Set();
  for (const d of list(data.days)) {
    const day = num(d?.day, 1, 7);
    if (day == null || seen.has(day)) { errors.push('days must be numbered 1 to 7, once each'); continue; }
    seen.add(day);
    const meals = [];
    for (const m of list(d.meals).slice(0, 6)) {
      const slot = MEAL_SLOTS.includes(m?.slot) ? m.slot : null;
      const recipe = str(m?.recipe, 12);
      if (!slot) { errors.push(`day ${day} has a meal with an unknown slot "${str(m?.slot, 20)}"`); continue; }
      if (!byId.has(recipe)) { errors.push(`day ${day} ${slot} names recipe "${recipe}", which is not in recipes`); continue; }
      const servings = Math.max(0.5, Math.min(3, Number(m.servings) || 1));
      meals.push({ slot, recipe, servings: Math.round(servings * 2) / 2 });
    }
    if (!meals.length) errors.push(`day ${day} has no meals`);
    const kcal = meals.reduce((a, m) => a + byId.get(m.recipe).kcal * m.servings, 0);
    if (ctx.kcal > 0 && meals.length && Math.abs(kcal - ctx.kcal) > ctx.kcal * 0.2) {
      errors.push(`day ${day} adds up to ${Math.round(kcal)} kcal, but the target is ${ctx.kcal} (within 10%)`);
    }
    days.push({ day, meals, kcal: Math.round(kcal) });
  }
  if (seen.size !== 7) errors.push(`days must hold all 7 days, it holds ${seen.size}`);

  if (errors.length) return { ok: false, errors: errors.slice(0, 12) };
  const order = MEAL_SLOTS;
  days.sort((a, b) => a.day - b.day).forEach(d => d.meals.sort((a, b) => order.indexOf(a.slot) - order.indexOf(b.slot)));
  return {
    ok: true,
    proposal: {
      diet: {
        opengym_diet: 1,
        name: str(data.name, 60) || 'Your week of meals',
        summary: str(data.summary, 800),
        days, recipes,
        habits: list(data.habits).slice(0, 6).map(h => ({ title: str(h?.title, 80), why: str(h?.why, 240) })).filter(h => h.title),
        waterTimes: [...new Set(list(data.waterTimes).filter(t => TIME.test(t)))].sort().slice(0, 12),
        shopping: list(data.shopping).slice(0, 80).map(i => ({ item: str(i?.item, 60), qty: str(i?.qty, 30) })).filter(i => i.item),
        notes: list(data.notes).slice(0, 4).map(n => str(n, 300)).filter(Boolean)
      }
    }
  };
}
