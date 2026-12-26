// The life-coach side of gmygym, shared by the server and the phone apps.
//   S.aboutMe    what the person likes and wants, one stamped entry per field: { books: { v: [...], _ts } }
//   S.dayItems   small things on the calendar next to the workouts: { id: { d, at, kind, title, ... , _ts } }
// Both are stamped maps (sync-merge.js STAMPED_MAPS), so the phone and a coach can edit different
// entries at once. A removed item stays as { d, gone: true, _ts } so a sync cannot bring it back.

export const ABOUT_LISTS = Object.freeze(['interests', 'hobbies', 'books', 'movies', 'series', 'music', 'goals', 'avoid']);
export const ITEM_KINDS = Object.freeze(['stretch', 'walk', 'mind', 'read', 'watch', 'listen', 'social', 'outdoors', 'sleep', 'other']);
export const SURPRISE_LEVELS = Object.freeze(['off', 'sometimes', 'often']);
const LIST_MAX = 30, VALUE_MAX = 80, NOTES_MAX = 600, TITLE_MAX = 80, NOTE_MAX = 240, URL_MAX = 500;

const isMap = v => !!v && typeof v === 'object' && !Array.isArray(v);
const text = (v, max) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, max);
const isDay = v => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v + 'T12:00:00Z'));
const isTime = v => typeof v === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(v);
const same = (a, b) => a.toLocaleLowerCase() === b.toLocaleLowerCase();

/** A list of short lines: trimmed, without repeats, at most LIST_MAX. */
export function cleanList(v) {
  const out = [];
  for (const x of Array.isArray(v) ? v : []) {
    const line = text(x, VALUE_MAX);
    if (line && !out.some(o => same(o, line))) out.push(line);
    if (out.length === LIST_MAX) break;
  }
  return out;
}
/** Only a plain web link can open from the calendar. */
export function cleanUrl(v) {
  const raw = String(v ?? '').trim();
  if (!raw || raw.length > URL_MAX) return null;
  try { const u = new URL(raw); return u.protocol === 'https:' && !u.username && !u.password ? u.href : null; } catch { return null; }
}

/** What the person told about themselves, every field present. */
export function aboutOf(S) {
  const m = isMap(S?.aboutMe) ? S.aboutMe : {};
  const out = {};
  for (const k of ABOUT_LISTS) out[k] = cleanList(m[k]?.v);
  out.notes = String(m.notes?.v ?? '').trim().slice(0, NOTES_MAX);
  out.surprises = SURPRISE_LEVELS.includes(m.surprises?.v) ? m.surprises.v : 'off';
  return out;
}
/** Sets one field of the profile on `S`, with its own stamp. */
export function setAbout(S, field, value, now = Date.now()) {
  const v = ABOUT_LISTS.includes(field) ? cleanList(value)
    : field === 'notes' ? String(value ?? '').trim().slice(0, NOTES_MAX)
      : field === 'surprises' && SURPRISE_LEVELS.includes(value) ? value : undefined;
  if (v === undefined) return false;
  S.aboutMe = { ...(isMap(S.aboutMe) ? S.aboutMe : {}), [field]: { v, _ts: now } };
  S._ts = Math.max(Number(S._ts) || 0, now);
  return true;
}

/** A calendar item from whoever wrote it, or null without a day and a title. */
export function cleanDayItem(x, by = 'you') {
  const title = text(x?.title, TITLE_MAX);
  if (!isDay(x?.d) || !title) return null;
  const mins = Math.round(Number(x?.mins));
  const note = text(x?.note, NOTE_MAX), url = cleanUrl(x?.url);
  return {
    d: x.d, title, kind: ITEM_KINDS.includes(x?.kind) ? x.kind : 'other', by: text(x?.by || by, 20) || 'you',
    ...(isTime(x?.at) ? { at: x.at } : {}), ...(mins >= 1 && mins <= 240 ? { mins } : {}),
    ...(note ? { note } : {}), ...(url ? { url } : {}), ...(x?.done ? { done: true } : {}),
  };
}
const liveItem = e => isMap(e) && !e.gone && isDay(e.d) && !!e.title;
/** The items of one day, timed ones first in order of time. */
export function dayItemsOn(S, date) {
  const m = isMap(S?.dayItems) ? S.dayItems : {};
  return Object.entries(m).filter(([, e]) => liveItem(e) && e.d === date).map(([id, e]) => ({ id, ...e }))
    .sort((a, b) => (a.at || '99:99').localeCompare(b.at || '99:99') || (a._ts || 0) - (b._ts || 0));
}
/** The items from `from` to `to`, by day. */
export function dayItemsBetween(S, from, to) {
  const m = isMap(S?.dayItems) ? S.dayItems : {};
  const days = [...new Set(Object.values(m).filter(e => liveItem(e) && e.d >= from && e.d <= to).map(e => e.d))].sort();
  return days.map(d => ({ date: d, items: dayItemsOn(S, d) }));
}
const putItem = (S, id, entry, now) => {
  S.dayItems = { ...(isMap(S.dayItems) ? S.dayItems : {}), [id]: { ...entry, _ts: now } };
  S._ts = Math.max(Number(S._ts) || 0, now);
};
/** Adds or replaces an item on `S`. → its id, or null when it is not a valid item. */
export function putDayItem(S, id, x, now = Date.now(), by = 'you') {
  const e = cleanDayItem(x, by);
  if (!e || !id) return null;
  putItem(S, id, e, now);
  return id;
}
export function removeDayItem(S, id, now = Date.now()) {
  const e = isMap(S?.dayItems) ? S.dayItems[id] : null;
  if (!liveItem(e)) return false;
  putItem(S, id, { d: e.d, gone: true }, now);
  return true;
}
export function toggleDayItem(S, id, now = Date.now()) {
  const e = isMap(S?.dayItems) ? S.dayItems[id] : null;
  if (!liveItem(e)) return false;
  const { _ts, done, ...rest } = e;
  putItem(S, id, { ...rest, ...(done ? {} : { done: true }) }, now);
  return true;
}

/**
 * A coach's changes, applied to `S` (mutated) in order. All or nothing: a bad change returns
 * { errors } and the caller must not keep `S`. `newId` names a new calendar item.
 * → { did: [facts for the card], undo: what takes exactly these changes back }
 */
export function applyLifeOps(S, ops, { coach = 'coach', now = Date.now(), newId } = {}) {
  const errors = [], did = [];
  const undo = { added: {}, removed: {}, notes: undefined, items: {} };
  const id = newId || (k => 'i' + now.toString(36) + k);
  (Array.isArray(ops) ? ops : []).slice(0, 20).forEach((o, k) => {
    if (o?.op === 'about_add' || o?.op === 'about_remove') {
      if (!ABOUT_LISTS.includes(o.field)) return void errors.push(`${o.field} is not a profile list`);
      const value = text(o.value, VALUE_MAX);
      if (!value) return void errors.push('a value is required');
      const now_ = aboutOf(S)[o.field];
      if (o.op === 'about_add') {
        if (now_.some(x => same(x, value))) return;
        if (now_.length >= LIST_MAX) return void errors.push(`${o.field} is full`);
        setAbout(S, o.field, [...now_, value], now);
        (undo.added[o.field] ||= []).push(value);
        did.push({ t: 'about+', field: o.field, value });
      } else {
        const was = now_.find(x => same(x, value));
        if (!was) return void errors.push(`"${value}" is not in ${o.field}`);
        setAbout(S, o.field, now_.filter(x => x !== was), now);
        (undo.removed[o.field] ||= []).push(was);
        did.push({ t: 'about-', field: o.field, value: was });
      }
    } else if (o?.op === 'about_notes') {
      if (undo.notes === undefined) undo.notes = aboutOf(S).notes;
      setAbout(S, 'notes', o.value, now);
      did.push({ t: 'notes' });
    } else if (o?.op === 'item_add') {
      const e = cleanDayItem({ ...o, d: o.date }, coach);
      if (!e) return void errors.push('a calendar item needs a date (YYYY-MM-DD) and a title');
      if (o.url && !e.url) return void errors.push('a link must be a full https address');
      const key = id(k);
      putItem(S, key, e, now);
      undo.items[key] = null;
      did.push({ t: 'item+', title: e.title, date: e.d, at: e.at || null });
    } else if (o?.op === 'item_change' || o?.op === 'item_remove') {
      const was = isMap(S.dayItems) ? S.dayItems[o.id] : null;
      if (!liveItem(was)) return void errors.push(`there is no calendar item ${o.id}`);
      if (!Object.hasOwn(undo.items, o.id)) undo.items[o.id] = was;
      if (o.op === 'item_remove') {
        putItem(S, o.id, { d: was.d, gone: true }, now);
        did.push({ t: 'item-', title: was.title, date: was.d });
      } else {
        const { _ts, ...old } = was;
        const merged = { ...old };
        for (const f of ['title', 'kind', 'at', 'mins', 'note', 'url']) if (o[f] !== undefined) merged[f] = o[f];
        if (o.date !== undefined) merged.d = o.date;
        const e = cleanDayItem(merged, old.by);
        if (!e) return void errors.push(`calendar item ${o.id} would have no date or title`);
        putItem(S, o.id, e, now);
        did.push({ t: 'item~', title: e.title, date: e.d, at: e.at || null });
      }
    } else errors.push(`unknown change ${o?.op}`);
  });
  if (!errors.length && !did.length) errors.push('nothing to change');
  return errors.length ? { errors } : { did, undo };
}

/** Takes back one set of changes, leaving whatever the person edited since in other entries. */
export function undoLifeOps(S, undo, now = Date.now()) {
  for (const f of new Set([...Object.keys(undo?.added || {}), ...Object.keys(undo?.removed || {})])) {
    if (!ABOUT_LISTS.includes(f)) continue;
    const drop = undo.added?.[f] || [];
    setAbout(S, f, [...aboutOf(S)[f].filter(x => !drop.some(d => same(d, x))), ...(undo.removed?.[f] || [])], now);
  }
  if (typeof undo?.notes === 'string') setAbout(S, 'notes', undo.notes, now);
  for (const [id, was] of Object.entries(undo?.items || {})) {
    if (was) { const { _ts, ...old } = was; putItem(S, id, old, now); }
    else if (liveItem(S.dayItems?.[id])) putItem(S, id, { d: S.dayItems[id].d, gone: true }, now);
  }
}

/** A stable number from text (FNV-1a), so a day's draw is the same on every tick and every restart. */
function draw(s) {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193); }
  return h >>> 0;
}
const CHANCE = { sometimes: 0.3, often: 0.7 };
const FROM_MIN = 10 * 60, TO_MIN = 20 * 60;
/**
 * Whether this person gets a surprise on `date`, and when: minutes after their local midnight
 * between 10:00 and 20:00, or null. At most one a day, on days that differ per person.
 */
export function surpriseMinute(uid, date, level) {
  const chance = CHANCE[level];
  if (!chance) return null;
  if ((draw(`${uid}|${date}|day`) % 1000) / 1000 >= chance) return null;
  return FROM_MIN + (draw(`${uid}|${date}|minute`) % (TO_MIN - FROM_MIN));
}

const NUMBER_HEALTH = /\d+(?:[.,]\d+)?\s*(?:bpm|kg|kgs|lb|lbs|kcal|cal|mmhg|mg|ml|cm|%|yo|years?\s*old|yaş|kilo)(?![\p{L}])/iu;
const PERSONAL = /(?:^|[^\p{L}])(?:my|mine|i am|i'm|im|benim|bana|kilom|nabzım)(?=$|[^\p{L}])/iu;
const CONTACT = /[^\s@]+@[^\s@]+\.[^\s@]+|\+?\d[\d\s().-]{7,}\d|\{\{/;
/**
 * Why a web search may not go out, or null when it may. A search leaves for an outside service, so
 * it must be about the world ("feel-good comedies 2026"), never about this person.
 */
export function searchRefusal(query) {
  const q = String(query ?? '').trim();
  if (q.length < 3) return 'the search is empty';
  if (q.length > 160) return 'keep the search under 160 characters';
  if (CONTACT.test(q)) return 'a search may not contain a name marker, an email address or a phone number';
  if (NUMBER_HEALTH.test(q)) return 'a search may not contain body or health numbers';
  if (PERSONAL.test(q)) return 'write the search about the topic, not about this person';
  return null;
}
