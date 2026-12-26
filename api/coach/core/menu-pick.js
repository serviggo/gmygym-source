// Picking from a restaurant's menu for one meal (gmygym). The model read the menu and estimated each
// dish (api/menu/extract.js); this part is plain arithmetic and rules, shared by the server and the
// coach: what this meal may hold (from the replanned day, core day-menu.js), what this person must not
// or does not want to eat, and which dishes fit best, with what to ask the kitchen for.
import { dayMenu, mealTimesOn } from './day-menu.js';
import { slotsFor } from './habits.js';
import { MEAL_SLOTS, cleanNutrition } from './nutrition.js';
import { allergenIn } from './validate-diet.js';

const list = v => (Array.isArray(v) ? v : []);
const text = (v, max) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, max);
const num = (v, hi) => { const n = Number(v); return Number.isFinite(n) && n >= 0 ? Math.min(hi, Math.round(n)) : null; };
const MAINS = ['breakfast', 'lunch', 'dinner'];
export const DISH_TAGS = Object.freeze(['meat', 'pork', 'poultry', 'fish', 'seafood', 'dairy', 'egg', 'vegetarian', 'vegan', 'alcohol', 'fried', 'grilled', 'baked', 'creamy', 'sauce', 'fries', 'bread', 'salad', 'vegetables', 'dessert', 'drink', 'spicy', 'sweet', 'whole-grain']);

/** The model's dishes, bounded and cleaned. Prices stay text ("320 ₺"). */
export function cleanDishes(raw) {
  const out = [];
  for (const d of list(raw).slice(0, 200)) {
    const name = text(d?.name, 90);
    if (!name) continue;
    out.push({
      name, section: text(d?.section, 50), description: text(d?.description, 240), price: text(d?.price, 24),
      kcal: num(d?.kcal, 4000), protein: num(d?.protein, 300), carbs: num(d?.carbs, 500), fat: num(d?.fat, 300),
      tags: [...new Set(list(d?.tags).map(t => String(t).toLowerCase().trim()).filter(t => DISH_TAGS.includes(t)))],
      contains: list(d?.contains).map(x => text(x, 40)).filter(Boolean).slice(0, 12),
    });
  }
  return out;
}

const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;
const mins = t => Number(t.slice(0, 2)) * 60 + Number(t.slice(3));

/**
 * The meals of `date` a restaurant dish can be for, in the order of the day: the plan's day as it
 * was replanned (with its time and planned dish), else the usual meals for their meals a day.
 * → [{ slot, at, state, recipe: { name, kcal, protein } | null }]
 */
export function mealChoices(S, date, now = null) {
  const menu = dayMenu(S, date, { now });
  if (menu?.meals.length) {
    return menu.meals.map(m => ({ slot: m.slot, at: m.at, state: m.state,
      recipe: m.recipe?.name ? { name: m.recipe.name, kcal: Math.round((Number(m.recipe.kcal) || 0) * (m.planned || 1)), protein: Math.round((Number(m.recipe.protein) || 0) * (m.planned || 1)) } : null }));
  }
  const times = mealTimesOn(S, date);
  return slotsFor(cleanNutrition(S?.nutrition?.profile).mealsPerDay).map(slot => ({ slot, at: times[slot], state: 'open', recipe: null }));
}

/**
 * The meal this is for: the one asked, else the main meal (breakfast, lunch or dinner) closest to
 * the time now, among those not eaten or skipped yet when there is one. Someone sitting down at
 * 14:30 with lunch planned at 13:00 is having lunch; at 20:00 with dinner at 19:30, dinner.
 */
export function mealFor(S, date, now, wanted = null) {
  if (MEAL_SLOTS.includes(wanted)) return wanted;
  const mains = mealChoices(S, date, now).filter(m => MAINS.includes(m.slot) && TIME.test(m.at || ''));
  if (!TIME.test(now || '') || !mains.length) return 'lunch';
  const open = mains.filter(m => m.state === 'open');
  const at = mins(now), gap = m => Math.abs(mins(m.at) - at);
  // On a tie, the meal still to come.
  return (open.length ? open : mains).reduce((best, m) => (gap(m) <= gap(best) ? m : best)).slot;
}

// Words for what a dish is, for a planned recipe written in their language (the menu's dishes come
// with tags and English ingredients). Each is the start of a word, without accents. A plan made
// from now on also carries these as English tags (prompts/diet.md).
const KINDS = Object.freeze({
  poultry: ['chicken', 'turkey', 'tavu', 'hindi', 'pilic', 'huhn', 'hahnchen', 'pute', 'pollo', 'pavo', 'poulet', 'dinde', 'volaille', 'frango', 'kurczak', 'kurczaka', 'indyk', 'kyckling', 'kalkon', 'csirke', 'pulyka', 'кур', 'цыпл', 'индей', 'індич', 'курк', 'курят'],
  fish: ['fish', 'salmon', 'tuna', 'trout', 'seabass', 'hake', 'sardin', 'mackerel', 'anchov', 'balik', 'balig', 'somon', 'levrek', 'cipura', 'alabalik', 'hamsi', 'uskumru', 'palamut', 'lufer', 'mezgit', 'fisch', 'lachs', 'thunfisch', 'forelle', 'kabeljau', 'dorsch', 'pescado', 'atun', 'merluza', 'bacalao', 'trucha', 'poisson', 'saumon', 'thon', 'cabillaud', 'truite', 'pesce', 'tonno', 'merluzzo', 'trota', 'branzino', 'orata', 'peixe', 'salmao', 'atum', 'bacalhau', 'truta', 'ryba', 'ryby', 'losos', 'tunczyk', 'dorsz', 'pstrag', 'fisk', 'torsk', 'lazac', 'tonhal', 'pisztr', 'рыб', 'лосос', 'семг', 'тунец', 'треск', 'форел', 'риб', 'тунець', 'тріск'],
  seafood: ['shrimp', 'prawn', 'squid', 'calamar', 'mussel', 'octopus', 'karides', 'kalamar', 'midye', 'ahtapot', 'garnele', 'krabbe', 'gamba', 'langostino', 'pulpo', 'mejill', 'crevette', 'moule', 'gamber', 'cozze', 'polpo', 'camarao', 'lula', 'polvo', 'krewet', 'rakor', 'garnela', 'креветк', 'кальмар', 'мидии', 'мідії'],
  meat: ['beef', 'lamb', 'veal', 'steak', 'meatball', 'mince', 'burger', 'etli', 'dana', 'kuzu', 'kofte', 'kiyma', 'biftek', 'bonfile', 'antrikot', 'kebap', 'kebab', 'rind', 'lamm', 'kalb', 'hackfleisch', 'frikadell', 'ternera', 'cordero', 'carne', 'boeuf', 'agneau', 'veau', 'viande', 'manzo', 'agnello', 'vitello', 'polpett', 'bife', 'cordeiro', 'vitela', 'wolow', 'jagni', 'ciele', 'notkott', 'kottbull', 'marha', 'borju', 'barany', 'говяд', 'баран', 'телят', 'фарш', 'котлет', 'стейк', 'мяс', 'ялович'],
  pork: ['pork', 'bacon', 'domuz', 'schwein', 'schinken', 'cerdo', 'jamon', 'porc', 'jambon', 'maiale', 'prosciutto', 'porco', 'presunto', 'wieprz', 'szynk', 'flask', 'sertes', 'свинин', 'бекон', 'ветчин'],
  egg: ['egg', 'omelet', 'omelette', 'yumurta', 'omlet', 'menemen', 'eier', 'huevo', 'oeuf', 'uova', 'uovo', 'frittata', 'ovos', 'jaja', 'jajk', 'jajecz', 'agg', 'tojas', 'rantotta', 'яйц', 'яєч', 'омлет'],
  vegetarian: ['lentil', 'chickpea', 'bean', 'tofu', 'falafel', 'hummus', 'mercimek', 'nohut', 'fasulye', 'linse', 'kichererbse', 'bohne', 'lenteja', 'garbanzo', 'frijol', 'alubia', 'lentille', 'haricot', 'lenticch', 'fagiol', 'lentilha', 'feijao', 'soczew', 'ciecierz', 'fasol', 'linser', 'kikart', 'lencse', 'csicseri', 'чечевиц', 'фасол', 'сочевиц', 'нут'],
  grilled: ['grill', 'izgara', 'gegrill', 'plancha', 'parrilla', 'griglia', 'grelha', 'grillad', 'гриль'],
  baked: ['bake', 'roast', 'oven', 'firin', 'ofen', 'gebacken', 'horno', 'asado', 'forno', 'pieczon', 'ugns', 'sutott', 'запеч', 'духов'],
  salad: ['salad', 'salata', 'salat', 'ensalada', 'salade', 'insalata', 'salada', 'salatk', 'sallad', 'салат'],
  vegetables: ['vegetable', 'veggie', 'sebze', 'gemuse', 'verdura', 'legume', 'verdure', 'warzyw', 'gronsak', 'zoldseg', 'овощ', 'овоч'],
});
const PROTEIN_KINDS = ['poultry', 'fish', 'seafood', 'meat', 'pork', 'egg', 'vegetarian'];
const FILLERS = new Set(['with', 'and', 'the', 'ile', 'veya', 'mit', 'und', 'con', 'avec', 'sauce', 'sos', 'soslu', 'style', 'fresh', 'served', 'plate', 'portion', 'tabak', 'porsiyon', 'small', 'large']);
const plain = s => String(s || '').toLocaleLowerCase('en').replace(/ı/g, 'i').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const words = s => plain(s).split(/[^\p{L}\p{N}]+/u).filter(w => w.length >= 3 && !FILLERS.has(w));
const STEMS = Object.entries(KINDS).map(([kind, stems]) => [kind, stems.map(plain)]);
const kindsIn = (ws, tags = []) => {
  const out = new Set(list(tags).map(t => String(t).toLowerCase()).filter(t => t in KINDS || DISH_TAGS.includes(t)));
  for (const [kind, stems] of STEMS) if (ws.some(w => stems.some(s => w.startsWith(s)))) out.add(kind);
  return out;
};
// Two words are the same when one starts the other and the shorter has 4 letters or more ("tavuk", "tavuklu").
const sameWord = (a, b) => { const [s, l] = a.length <= b.length ? [a, b] : [b, a]; return s.length >= 4 && l.startsWith(s); };

/**
 * How close a dish is to the planned recipe, 0 to 1: the same main protein (chicken for chicken,
 * fish for fish), cooked the same way, with salad or vegetables like the plan, and the words they
 * share ("Izgara tavuk" for a planned "Tavuk ızgara").
 */
export function planLike(dish, recipe) {
  if (!dish || !recipe?.name) return 0;
  const planWords = words([recipe.name, ...list(recipe.ingredients).map(i => i?.item)].join(' '));
  const dishWords = words([dish.name, dish.description, ...list(dish.contains)].join(' '));
  const plan = kindsIn(planWords, recipe.tags), have = kindsIn(dishWords, dish.tags);
  const proteins = PROTEIN_KINDS.filter(k => plan.has(k));
  let like = 0;
  if (proteins.some(k => have.has(k))) like += 0.55;
  if ((plan.has('grilled') && have.has('grilled')) || (plan.has('baked') && have.has('baked'))) like += 0.15;
  if ((plan.has('salad') || plan.has('vegetables')) && (have.has('salad') || have.has('vegetables'))) like += 0.1;
  const name = words(recipe.name);
  const shared = name.filter(w => w.length >= 4 && dishWords.some(d => sameWord(w, d))).length;
  like += Math.min(0.4, shared * 0.2);
  return Math.min(1, Math.round(like * 100) / 100);
}

const LIKE = 0.5;   // this close to the planned recipe counts as "close to your plan"

/** The recipe planned for `slot` on `date`, as the day's plan has it, or null. */
function plannedRecipe(S, date, now, slot) {
  return dayMenu(S, date, { now })?.meals.find(m => m.slot === slot)?.recipe || null;
}

/**
 * What this meal may hold: the planned meal as the day was replanned (its energy and protein,
 * protein added included), else an even share of what is left of the day, else `fallback`
 * ({ kcal, protein } from the profile's targets).
 */
export function mealBudget(S, date, now, slot, fallback = null) {
  const menu = dayMenu(S, date, { now });
  const m = menu?.meals.find(x => x.slot === slot && !x.cancelled);
  if (m && m.state === 'open') {
    const add = m.addon ? { kcal: m.addon.kcal * m.addon.servings, protein: m.addon.protein * m.addon.servings } : { kcal: 0, protein: 0 };
    return { kcal: m.kcal + add.kcal, protein: m.protein + add.protein, from: 'menu' };
  }
  if (menu) {
    const open = menu.meals.filter(x => x.state === 'open' && !x.past && !x.cancelled && MAINS.includes(x.slot));
    const left = { kcal: menu.goal.kcal - menu.eaten.kcal, protein: menu.goal.protein - menu.eaten.protein };
    const share = Math.max(1, open.length);
    if (left.kcal > 150) return { kcal: Math.round(left.kcal / share), protein: Math.max(0, Math.round(left.protein / share)), from: 'day' };
  }
  if (fallback?.kcal) {
    const part = slot === 'breakfast' ? 0.25 : slot.startsWith('snack') ? 0.1 : 0.35;
    return { kcal: Math.round(fallback.kcal * part), protein: Math.round((fallback.protein || 0) * part), from: 'targets' };
  }
  return { kcal: slot.startsWith('snack') ? 200 : 650, protein: slot.startsWith('snack') ? 10 : 35, from: 'default' };
}

/** Why a dish is not for this person, or null: an allergy, a dislike or the diet. */
export function dishRefusal(dish, profile) {
  const p = cleanNutrition(profile);
  const recipe = { name: dish.name, ingredients: [...dish.contains, dish.description].map(item => ({ item })) };
  if (allergenIn(recipe, p.allergies)) return 'allergy';
  const dislikes = String(p.dislikes || '').split(/[,;]/).map(x => x.trim()).filter(Boolean);
  if (allergenIn(recipe, dislikes)) return 'dislike';
  const has = t => dish.tags.includes(t);
  const animal = has('meat') || has('pork') || has('poultry') || has('fish') || has('seafood');
  if (p.diet === 'vegan' && (animal || has('dairy') || has('egg')) && !has('vegan')) return 'diet';
  if (p.diet === 'vegetarian' && animal) return 'diet';
  if (p.diet === 'pescatarian' && (has('meat') || has('pork') || has('poultry'))) return 'diet';
  if (p.diet === 'halal' && (has('pork') || has('alcohol'))) return 'diet';
  return null;
}

/**
 * The best dishes for this meal. → { slot, budget, planned: { name, portion } | null, picks: [{ dish, fit, why, ask }], others, excluded: [{ name, why }] }
 * The dishes most like the planned one count for more, and one of them is always among the picks.
 * `why` and `ask` are codes the app words: why ∈ plan, fits, protein, light, grilled, veg; ask ∈ grilled,
 * salad-not-fries, sauce-aside, half, no-bread, water-not-soda.
 */
export function pickDishes(S, dishes, { date, now = null, slot = null, fallback = null } = {}) {
  const meal = mealFor(S, date, now, slot);
  const budget = mealBudget(S, date, now, meal, fallback);
  const profile = S?.nutrition?.profile;
  const lowcarb = cleanNutrition(profile).diet === 'lowcarb';
  const snack = meal.startsWith('snack');
  const planned = plannedRecipe(S, date, now, meal);
  const excluded = [], scored = [];
  for (const d of cleanDishes(dishes)) {
    const no = dishRefusal(d, profile);
    if (no) { excluded.push({ name: d.name, why: no }); continue; }
    if (d.tags.includes('drink') || d.tags.includes('alcohol') || d.kcal == null) continue;
    if (!snack && d.tags.includes('dessert')) continue;
    // Closeness to what the meal may hold, protein, and how it is cooked.
    const kfit = Math.abs(d.kcal - budget.kcal) / Math.max(250, budget.kcal);
    const pd = d.protein != null && d.kcal ? (d.protein * 4) / d.kcal : 0;
    let score = 1 - Math.min(1.5, kfit) + Math.min(0.6, pd * 1.5);
    if (budget.protein >= 25 && (d.protein ?? 0) >= budget.protein * 0.7) score += 0.25;
    if (d.tags.includes('grilled') || d.tags.includes('baked')) score += 0.15;
    if (d.tags.includes('vegetables') || d.tags.includes('salad')) score += 0.1;
    if (d.tags.includes('fried')) score -= 0.25;
    if (d.tags.includes('creamy')) score -= 0.1;
    if (lowcarb && d.carbs != null && d.kcal) score -= Math.min(0.5, (d.carbs * 4) / d.kcal);
    if (!snack && d.kcal < budget.kcal * 0.4) score -= 0.3;
    // Like what they planned for this meal: the same protein, cooked the same way.
    const like = planLike(d, planned);
    score += 0.9 * like;
    scored.push({ d, score, like });
  }
  scored.sort((a, b) => b.score - a.score);
  // There is always one close to the plan among the picks when the menu has one.
  let top = scored.slice(0, 3);
  if (planned && !top.some(x => x.like >= LIKE)) {
    const close = scored.slice(3).find(x => x.like >= LIKE);
    if (close) top = [...top.slice(0, 2), close];
  }
  const picks = top.map(({ d, score, like }) => {
    const why = like >= LIKE ? ['plan'] : [], ask = [];
    if (Math.abs(d.kcal - budget.kcal) <= Math.max(120, budget.kcal * 0.15)) why.push('fits');
    else if (d.kcal < budget.kcal) why.push('light');
    if ((d.protein ?? 0) >= Math.max(25, budget.protein * 0.7)) why.push('protein');
    if (d.tags.includes('grilled') || d.tags.includes('baked')) why.push('grilled');
    if (d.tags.includes('vegetables') || d.tags.includes('salad')) why.push('veg');
    if (d.tags.includes('fried')) ask.push('grilled');
    if (d.tags.includes('fries')) ask.push('salad-not-fries');
    if (d.tags.includes('creamy') || d.tags.includes('sauce')) ask.push('sauce-aside');
    if (d.kcal > budget.kcal * 1.3) ask.push('half');
    if (d.tags.includes('bread') && d.kcal > budget.kcal) ask.push('no-bread');
    return { dish: d, fit: Math.round(score * 100) / 100, why, ask };
  });
  const chosen = new Set(top.map(x => x.d));
  return { slot: meal, budget, planned: planned?.name ? { name: planned.name, portion: planned.portion || null } : null,
    picks, others: scored.filter(x => !chosen.has(x.d)).slice(0, 37).map(x => x.d), excluded };
}
