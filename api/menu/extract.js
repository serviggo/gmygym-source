// A restaurant's menu, read by the model into dishes with estimates (gmygym). The menu comes as text,
// pictures or a PDF (menu/source.js); nothing about the person goes with it.
import { cleanDishes, DISH_TAGS } from '../coach/core/menu-pick.js';

export const EXTRACT_PROMPT = [
  'You read a restaurant menu and list its dishes as JSON. The menu may be page text, photos or a PDF, in any language; keep dish names as they are written on the menu.',
  'Answer only with compact JSON, one array per dish: {"restaurant":"…","currency":"…","dishes":[["name","section","price",kcal,protein,carbs,fat,"tag tag","ingredient, ingredient"]]}. Price as written ("320 ₺"), or "" when there is none.',
  'For each dish estimate the energy (kcal) and protein, carbs and fat in grams of one normal restaurant portion, as it is served there (with its sides). They are estimates: be realistic, not optimistic.',
  `tags: only from ${DISH_TAGS.join(', ')}. Mark how it is cooked (fried, grilled, baked), what it has (meat, poultry, fish, seafood, pork, dairy, egg, fries, bread, sauce, creamy, salad, vegetables), whether it is vegetarian or vegan, desserts and drinks.`,
  'The last field: the main ingredients and the allergens the dish really has (gluten, milk, egg, nuts, peanuts, sesame, soy, fish, shellfish, celery, mustard), in English, short. Do not list what it only might contain.',
  'List every dish and drink you can read, at most 150. Leave out anything that is not food or drink. If the content is not a menu, answer {"restaurant":"","dishes":[]}.',
].join('\n');

/** The messages for reading `menu` ({ title, text, images, pdfs, url }). */
export function extractMessages(menu) {
  const parts = [{ type: 'text', text: `Menu from ${menu.url || 'a photo'}${menu.title ? ` (${menu.title})` : ''}:\n\n${String(menu.text || '').slice(0, 100000) || '(no text: see the attachments)'}` }];
  for (const p of (menu.pdfs || []).slice(0, 2)) parts.push({ type: 'file', file: { filename: p.name || 'menu.pdf', file_data: `data:application/pdf;base64,${p.b64}` } });
  for (const im of (menu.images || []).slice(0, 6)) parts.push({ type: 'image_url', image_url: { url: `data:${im.mime};base64,${im.b64}`, detail: 'high' } });
  return [{ role: 'system', content: EXTRACT_PROMPT }, { role: 'user', content: parts }];
}

/**
 * A long text menu in parts the model reads at the same time (an answer's length is what takes the
 * time): split at line breaks, each part with the section heading it starts under. Pictures and
 * PDFs go whole with the first part. → [menu]
 */
export function menuParts(menu, size = 6000, most = 4) {
  const text = String(menu.text || '');
  if (text.length <= size * 1.3 || (menu.images || []).length || (menu.pdfs || []).length) return [menu];
  const lines = text.split('\n'), parts = [];
  let cur = [], len = 0;
  const per = Math.max(size, Math.ceil(text.length / most));
  for (const l of lines) {
    if (len + l.length > per && cur.length) { parts.push(cur.join('\n')); cur = []; len = 0; }
    cur.push(l); len += l.length + 1;
  }
  if (cur.length) parts.push(cur.join('\n'));
  while (parts.length > most) { const last = parts.pop(); parts[parts.length - 1] += '\n' + last; }
  return parts.map((t, i) => ({ ...menu, text: (i ? '(continued; the heading above this part may apply)\n' : '') + t }));
}
/** Dishes from several parts as one list, without the ones read twice at a seam. */
export function mergeMenus(list) {
  const seen = new Set(), dishes = [];
  for (const m of list) for (const d of m.dishes) { const k = d.name.toLocaleLowerCase(); if (!seen.has(k)) { seen.add(k); dishes.push(d); } }
  const first = list.find(m => m.restaurant) || list[0] || {};
  return { restaurant: first.restaurant || '', currency: first.currency || '', dishes };
}

/** The model's answer as { restaurant, currency, dishes }. */
export function parseMenu(answer) {
  const raw = String(answer || '');
  let j = null;
  try { j = JSON.parse(raw.slice(raw.indexOf('{'), raw.lastIndexOf('}') + 1)); } catch { j = null; }
  // Rows: [name, section, price, kcal, protein, carbs, fat, "tags", "ingredients"]; objects are read too.
  const dishes = (Array.isArray(j?.dishes) ? j.dishes : []).map(d => (Array.isArray(d)
    ? { name: d[0], section: d[1], price: d[2], kcal: d[3], protein: d[4], carbs: d[5], fat: d[6], tags: String(d[7] || '').split(/[\s,]+/), contains: String(d[8] || '').split(/\s*,\s*/) }
    : d));
  return { restaurant: String(j?.restaurant || '').trim().slice(0, 80), currency: String(j?.currency || '').trim().slice(0, 8), dishes: cleanDishes(dishes) };
}
