/* The gyms people share on this server.
 *
 * A gym in the app is an equipment profile: a name and what is there (the gear list, the plates,
 * the dumbbells, the bars), kept in its owner's own document like everything else of theirs. That
 * stays so. This is the one thing a profile cannot do alone: be seen by somebody else. A profile
 * its owner shares gets a row here (DATA_DIR/gyms.json): what the place is called, what kind of
 * place it is (a fitness club, the gym of a housing estate or an office, somebody's own room), where
 * it is if they pinned it on the map, and what it has. Others on the server find it, by a code the
 * owner hands out or, if the owner made it public, by name and by distance, and join: the app then
 * keeps a profile of their own for it, with the gym's gear, and their exercises and plans are cut
 * to what is there.
 *
 * Who sees what:
 *   - `code`: only who has the code (and its members). Never listed. The default, and what a room
 *     at home should be: its pin is somebody's address.
 *   - `public`: listed for every signed-in profile of this server (GET /api/gyms/find).
 *   The owner's name is never part of a row: a profile name is what people sign in with.
 *
 * Only the owner changes a gym; every change moves `rev`, which is how a member's app knows its
 * copy is old. Nothing here is training data: no workout, no weight anyone lifted.
 *
 * Ratings: whoever joined a gym may rate it, one to five stars, with a comment if they like, and
 * change or remove that later; one rating a person. The owner does not rate their own gym and
 * cannot remove what others said of it; an admin can (it is the server's list). A rating carries
 * the name its author typed for it, or none: never the profile name on its own. It goes when its
 * author leaves the gym or the account is deleted. A rating is not a change to the gym: `rev`
 * stays, so nobody's app fetches the equipment again because somebody left a comment.
 *
 * Reports and blocks (App Store guideline 1.2): whoever sees a gym can report it (its name, note or
 * photo) or a rating of it to the admins, and block the account behind either. The gyms and ratings
 * of a blocked account are left out of what the blocker reads; nobody is told, and the blocker never
 * learns whose account it is. A gym they are both in stays, without the other's rating.
 *
 * The file is small and rewritten whole (durable.js), with a second copy like db.json has. A
 * refusal is thrown as { status, code, message } for gym-routes.js to answer with.
 */
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { atomicWrite } from './durable.js';

export const GYM_KINDS = ['club', 'site', 'home', 'other'];
export const GYM_VISIBILITY = ['code', 'public'];
export const LIMITS = Object.freeze({
  name: 60, address: 160, note: 280, equipment: 150, owned: 20, joined: 50, members: 5000,
  sizes: 40, weights: 120, stacks: 200, find: 50, comment: 500, author: 40, reviews: 100, reports: 1000, blocks: 500,
});
// No I, L, O, 0 or 1: a code is read off one screen and typed into another.
const CODE_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
export const CODE_LENGTH = 8;

const COVER_RE = /^[0-9a-f]{16}_[0-9a-f]{32}$/;
const refuse = (status, code, message) => Object.assign(new Error(message), { status, code });
const isMap = v => !!v && typeof v === 'object' && !Array.isArray(v);
const text = (v, max) => (typeof v === 'string' ? v.replace(/[\u0000-\u001f\u007f]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max) : '');
const num = v => (typeof v === 'number' && Number.isFinite(v) ? v : NaN);
const round = (v, d) => Math.round(v * 10 ** d) / 10 ** d;

/** A code as stored: letters and digits of the alphabet only, whatever case and dashes it was typed with. */
export const normCode = v => (typeof v === 'string' ? v.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 24) : '');
export function makeCode(rand = crypto.randomInt) {
  let out = '';
  for (let i = 0; i < CODE_LENGTH; i++) out += CODE_ALPHABET[rand(CODE_ALPHABET.length)];
  return out;
}

// One piece of gear: the lowercase names the app's checklist uses ("flat bench", "pull-up bar").
// Any such name is taken, not only the ones this version of the app knows: a newer app's list
// must survive a server that is a version behind.
const GEAR_RE = /^[a-z0-9][a-z0-9 '.+-]{0,39}$/;
export function cleanEquipment(v) {
  const out = [];
  for (const e of Array.isArray(v) ? v : []) {
    const s = typeof e === 'string' ? e.trim().toLowerCase() : '';
    if (GEAR_RE.test(s) && !out.includes(s)) out.push(s);
    if (out.length >= LIMITS.equipment) break;
  }
  return out;
}

const UNITS = ['kg', 'lb'];
// The two bands of the gear list, the strengths a band comes in (lightest first, each with the
// colour it starts in) and the colours bands are sold in: the ladder of
// frontend/src/lib/bands.js, kept the same by hand (its test compares the two).
export const BAND_KINDS = ['band', 'resistance band'];
export const BAND_LEVELS = { xlight: 'yellow', light: 'red', medium: 'green', heavy: 'blue', xheavy: 'black' };
export const BAND_COLORS = ['yellow', 'orange', 'red', 'pink', 'purple', 'blue', 'green', 'black'];
// Ankle weights, a piece of their own with a list of weights per unit (frontend/src/lib/ankle-weights.js).
export const ANKLE = 'ankle weight';
const ANKLE_MAX = { kg: 25, lb: 55 };
const weight = v => { const n = num(v); return n > 0 && n <= 1000 ? round(n, 3) : NaN; };
const weights = v => [...new Set((Array.isArray(v) ? v : []).map(weight).filter(n => !Number.isNaN(n)))].sort((a, b) => a - b).slice(0, LIMITS.weights);

/**
 * What a gym has to load, as the directory keeps it. Plain numbers per unit, none of the stamps
 * the app's own copies carry (the app stamps what it takes over):
 *   plates:    { kg: { "20": 4, "10": 2 } }      pairs per size
 *   dumbbells: { kg: [2, 4, 6] }                 the bells there
 *   bars:      { kg: { "olympic barbell": 15 } } a bar that is not the usual weight
 *   stacks:    { "0739": { unit: "kg", weights: [5, 11.3] } }   a machine's own stack, per exercise
 *   counts:    { "treadmill": 6 }                how many, for a piece there is more than one of
 *   bands:     { "band": { "medium": "blue" } }  the strengths its bands come in, and the colour of each
 *   ankle:     { kg: [1, 2] }                    the ankle weights there
 * Anything else in it is dropped. Always an object; empty parts are left out.
 */
export function cleanInventory(v) {
  const out = {};
  if (!isMap(v)) return out;
  const plates = {}, dumbbells = {}, bars = {};
  for (const u of UNITS) {
    const p = {};
    for (const [k, n] of Object.entries(isMap(v.plates?.[u]) ? v.plates[u] : {})) {
      const w = weight(Number(k)), pairs = Math.floor(num(n));
      if (!Number.isNaN(w) && pairs >= 0 && pairs <= 99 && Object.keys(p).length < LIMITS.sizes) p[String(w)] = pairs;
    }
    if (Object.keys(p).length) plates[u] = p;
    const d = weights(v.dumbbells?.[u]);
    if (d.length) dumbbells[u] = d;
    const b = {};
    for (const [k, n] of Object.entries(isMap(v.bars?.[u]) ? v.bars[u] : {})) {
      const w = weight(n);
      if (GEAR_RE.test(k) && !Number.isNaN(w) && Object.keys(b).length < 12) b[k] = w;
    }
    if (Object.keys(b).length) bars[u] = b;
  }
  const stacks = {};
  for (const [id, s] of Object.entries(isMap(v.stacks) ? v.stacks : {})) {
    if (!/^\d{4,5}$/.test(id) || !isMap(s) || Object.keys(stacks).length >= LIMITS.stacks) continue;
    const w = weights(s.weights);
    if (w.length) stacks[id] = { unit: s.unit === 'lb' ? 'lb' : 'kg', weights: w };
  }
  if (Object.keys(plates).length) out.plates = plates;
  if (Object.keys(dumbbells).length) out.dumbbells = dumbbells;
  if (Object.keys(bars).length) out.bars = bars;
  if (Object.keys(stacks).length) out.stacks = stacks;
  const counts = {};
  for (const [k, n] of Object.entries(isMap(v.counts) ? v.counts : {})) {
    const c = Math.round(num(n));
    if (GEAR_RE.test(k) && c > 1 && c <= 99 && Object.keys(counts).length < LIMITS.equipment) counts[k] = c;
  }
  if (Object.keys(counts).length) out.counts = counts;
  const bands = {};
  for (const kind of BAND_KINDS) {
    const raw = isMap(v.bands) && Object.hasOwn(v.bands, kind) ? v.bands[kind] : null;
    // A plain list of strengths (what the first app with bands sent) is those strengths in their usual colours.
    const given = Array.isArray(raw) ? Object.fromEntries(raw.filter(x => typeof x === 'string').map(x => [x, null])) : isMap(raw) ? raw : {};
    const levels = {};
    for (const [id, usual] of Object.entries(BAND_LEVELS)) {
      if (Object.hasOwn(given, id)) levels[id] = BAND_COLORS.includes(given[id]) ? given[id] : usual;
    }
    if (Object.keys(levels).length) bands[kind] = levels;
  }
  if (Object.keys(bands).length) out.bands = bands;
  const ankle = {};
  for (const u of UNITS) {
    const w = weights(isMap(v.ankle) ? v.ankle[u] : null).filter(n => n <= ANKLE_MAX[u]).slice(0, 20);
    if (w.length) ankle[u] = w;
  }
  if (Object.keys(ankle).length) out.ankle = ankle;
  return out;
}

/** The place of a gym: both numbers or neither. null for "not on the map". Throws on half a place. */
export function cleanPlace(lat, lng) {
  if (lat == null && lng == null) return null;
  const a = num(lat), o = num(lng);
  if (Number.isNaN(a) || Number.isNaN(o) || Math.abs(a) > 90 || Math.abs(o) > 180) throw refuse(400, 'place', 'lat and lng must be a place on the map, or both left out');
  return { lat: round(a, 6), lng: round(o, 6) };
}

/** What an owner may set, checked. Throws { status: 400, code } on a gym that cannot be saved. */
export function cleanGym(body) {
  if (!isMap(body)) throw refuse(400, 'body', 'a gym is expected');
  const name = text(body.name, LIMITS.name);
  if (!name) throw refuse(400, 'name', 'a gym needs a name');
  const place = cleanPlace(body.lat, body.lng);
  return {
    name,
    kind: GYM_KINDS.includes(body.kind) ? body.kind : 'other',
    address: text(body.address, LIMITS.address),
    note: text(body.note, LIMITS.note),
    lat: place ? place.lat : null, lng: place ? place.lng : null,
    equipment: cleanEquipment(body.equipment),
    inventory: cleanInventory(body.inventory),
    visibility: GYM_VISIBILITY.includes(body.visibility) ? body.visibility : 'code',
    // The cover photo (gym-photos.js). Left as it is by an app that does not send the field; null takes it off.
    ...(Object.hasOwn(body, 'cover') ? { cover: COVER_RE.test(body.cover || '') ? body.cover : null } : {}),
  };
}

/** A rating as its author may set it. Throws { status: 400, code: 'stars' } without one to five stars. */
export function cleanReview(body) {
  const stars = isMap(body) ? num(body.stars) : NaN;
  if (!Number.isInteger(stars) || stars < 1 || stars > 5) throw refuse(400, 'stars', 'a rating is one to five stars');
  // A comment keeps its line breaks (two in a row at most); everything else of it is plain text.
  const comment = typeof body.text === 'string'
    ? body.text.replace(/\r\n?/g, '\n').replace(/[\u0000-\u0009\u000b-\u001f\u007f]+/g, ' ').replace(/[ \t]+/g, ' ').replace(/ ?\n ?/g, '\n').replace(/\n{3,}/g, '\n\n').trim().slice(0, LIMITS.comment)
    : '';
  return { stars, text: comment, name: text(body.name, LIMITS.author) };
}

/** { avg, count } of a list of ratings: the mean to one decimal, null when nobody rated. */
export function ratingOf(reviews) {
  const list = (Array.isArray(reviews) ? reviews : []).filter(r => isMap(r) && r.stars >= 1 && r.stars <= 5);
  if (!list.length) return { avg: null, count: 0 };
  return { avg: round(list.reduce((n, r) => n + r.stars, 0) / list.length, 1), count: list.length };
}

/** Kilometres between two places (haversine). */
export function kmBetween(a, b) {
  const rad = x => x * Math.PI / 180;
  const h = Math.sin(rad(b.lat - a.lat) / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(rad(b.lng - a.lng) / 2) ** 2;
  return 12742 * Math.asin(Math.min(1, Math.sqrt(h)));
}

// "Çankaya Spor" is found by "cankaya": letters without their marks, lowercase.
const fold = s => String(s || '').normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\u0131/g, 'i');

export function createGyms({ dataDir, now = () => Date.now(), write, rand = crypto.randomInt, log = console, store = null } = {}) {
  const file = path.join(dataDir, 'gyms.json');
  // Where the list is kept (store.js): the file, or the database the API was started with.
  const read = f => (store ? store.read(f) : fs.readFileSync(f, 'utf8'));
  write = write || (store ? (f, text) => store.write(f, text) : atomicWrite);
  const parse = raw => {
    const v = JSON.parse(raw);
    if (!isMap(v) || !Array.isArray(v.gyms)) throw new Error('not a gym list');
    return {
      gyms: v.gyms.filter(g => isMap(g) && typeof g.id === 'string' && typeof g.owner === 'string'),
      reports: (Array.isArray(v.reports) ? v.reports : []).filter(r => isMap(r) && typeof r.id === 'string'),
      blocks: isMap(v.blocks) ? v.blocks : {},
    };
  };
  // A missing file is a server nobody shared a gym on yet. One that cannot be read is kept aside
  // and the copy of the last save is used; with neither, the list starts empty and says so: the
  // gyms themselves are still in their owners' profiles, and sharing one again brings it back.
  function load() {
    let raw;
    try { raw = read(file); }
    catch (e) { if (e.code === 'ENOENT') return { gyms: [], reports: [], blocks: {} }; throw e; }
    try { return parse(raw); } catch (err) {
      const aside = `${file}.unreadable-${now()}`;
      try { write(aside, raw); } catch { /* the original stays where it is anyway */ }
      log.error(`gyms.json cannot be read (${err.message}); kept a copy as ${path.basename(aside)}`);
      try { const bak = parse(read(file + '.bak')); log.error('gyms.json: using gyms.json.bak, the copy of the last save'); return bak; }
      catch { log.error('gyms.json: no readable gyms.json.bak either; the shared gyms start empty'); return { gyms: [], reports: [], blocks: {} }; }
    }
  }
  let { gyms, reports, blocks } = load();
  function save() {
    const out = JSON.stringify({ v: 1, gyms, reports, blocks });
    write(file, out);
    try { write(file + '.bak', out); } catch (e) { log.error('gyms.json.bak could not be written', e.message); }
  }

  const byId = id => (typeof id === 'string' ? gyms.find(g => g.id === id) : null) || null;
  const isMember = (g, uid) => g.owner === uid || (g.members || []).some(m => m.uid === uid);
  const blocked = (uid, other) => Object.hasOwn(blocks, uid) && blocks[uid].includes(other);
  const canSee = (g, uid) => isMember(g, uid) || (g.visibility === 'public' && !blocked(uid, g.owner));
  // The gym a report or a block is about: one the caller sees, or opened with its code.
  const seen = (uid, id, code) => {
    const g = byId(id);
    if (!g || !(canSee(g, uid) || (code != null && normCode(code) === g.code))) throw refuse(404, 'unknown', 'no such gym');
    return g;
  };
  // Whose it is: the author of the rating named, else the gym's owner. Never the caller's own.
  const about = (g, uid, reviewId) => {
    const review = reviewId != null ? (g.reviews || []).find(r => r.id === reviewId) : null;
    if (reviewId != null && !review) throw refuse(404, 'review', 'no such rating');
    const target = review ? review.uid : g.owner;
    if (target === uid) throw refuse(400, 'own', 'that is your own');
    return { review, target };
  };
  const newCode = () => { for (;;) { const c = makeCode(rand); if (!gyms.some(g => g.code === c)) return c; } };

  // The ratings of a gym as `uid` reads them: the newest first, the caller's own marked and always
  // among them, never whose account wrote one.
  function reviewsFor(g, uid) {
    const all = (g.reviews || []).filter(r => !blocked(uid, r.uid)).sort((a, b) => b.at - a.at);
    const own = all.find(r => r.uid === uid);
    const shown = all.slice(0, LIMITS.reviews);
    if (own && !shown.includes(own)) shown[shown.length - 1] = own;
    return shown.map(r => ({ id: r.id, stars: r.stars, text: r.text || '', name: r.name || '', at: r.at, ...(r.uid === uid ? { mine: true } : {}) }));
  }

  /**
   * A gym as `uid` gets it. `full` adds what it has to load, `reviews` what people said of it;
   * the code is the owner's alone.
   */
  function view(g, uid, { full = false, near = null, reviews = false } = {}) {
    const mine = g.owner === uid;
    return {
      id: g.id, name: g.name, kind: g.kind, address: g.address || '', note: g.note || '',
      lat: g.lat ?? null, lng: g.lng ?? null,
      equipment: g.equipment || [], visibility: g.visibility,
      members: (g.members || []).length + 1, mine, joined: !mine && isMember(g, uid),
      rev: g.rev || 1, updated: g.updated || g.created || 0,
      rating: ratingOf(g.reviews),
      ...(g.cover ? { cover: g.cover } : {}),
      ...(full ? { inventory: g.inventory || {} } : {}),
      ...(reviews ? { reviews: reviewsFor(g, uid) } : {}),
      ...(mine ? { code: g.code } : {}),
      ...(near && g.lat != null ? { km: round(kmBetween(near, g), 2) } : {}),
    };
  }

  return {
    /** The gyms `uid` shares and the ones they joined, each with what it has to load. */
    mine(uid) {
      return gyms.filter(g => isMember(g, uid)).map(g => view(g, uid, { full: true }));
    },

    /**
     * The public gyms, the ones the caller is in left out unless `all`: by name or address (`q`),
     * nearest first when the caller says where they are, newest first otherwise. `ownerOk(uid)`
     * hides the gyms of a profile that is disabled.
     */
    find(uid, { q = '', lat = null, lng = null, limit = LIMITS.find } = {}, ownerOk = () => true) {
      let near = null;
      try { near = cleanPlace(lat, lng); } catch { near = null; }
      const words = fold(text(q, 80)).split(' ').filter(Boolean);
      const rows = gyms.filter(g => g.visibility === 'public' && ownerOk(g.owner) && !blocked(uid, g.owner))
        .filter(g => { const hay = fold(g.name + ' ' + (g.address || '')); return words.every(w => hay.includes(w)); })
        .map(g => view(g, uid, { near }));
      const far = r => (r.km == null ? Infinity : r.km);
      rows.sort(near ? (a, b) => far(a) - far(b) || b.updated - a.updated : (a, b) => b.updated - a.updated);
      return rows.slice(0, Math.max(1, Math.min(100, Math.floor(Number(limit)) || LIMITS.find)));
    },

    /** One gym by id, for whoever may see it. */
    get(uid, id) {
      const g = byId(id);
      if (!g || !canSee(g, uid)) throw refuse(404, 'unknown', 'no such gym');
      return view(g, uid, { full: true, reviews: true });
    },

    /** One gym by its code: the code is the permission. */
    byCode(uid, code) {
      const c = normCode(code);
      const g = c.length === CODE_LENGTH ? gyms.find(x => x.code === c) : null;
      if (!g) throw refuse(404, 'code', 'no gym has this code');
      return view(g, uid, { full: true, reviews: true });
    },

    /**
     * Shares a gym (no `id`) or changes one the caller owns. `rotate: true` gives it a new code,
     * which stops the old one from letting anybody else in; who joined stays.
     */
    save(uid, body) {
      const fields = cleanGym(body);
      const at = now();
      if (body.id != null) {
        const g = byId(body.id);
        if (!g || g.owner !== uid) throw refuse(404, 'unknown', 'no such gym');
        Object.assign(g, fields, { updated: at, rev: (g.rev || 1) + 1 });
        if (body.rotate === true) g.code = newCode();
        save();
        return view(g, uid, { full: true });
      }
      if (gyms.filter(g => g.owner === uid).length >= LIMITS.owned) throw refuse(409, 'too-many', `a profile can share ${LIMITS.owned} gyms`);
      const g = { id: 'gym_' + crypto.randomBytes(8).toString('hex'), owner: uid, ...fields, code: newCode(), members: [], created: at, updated: at, rev: 1 };
      gyms.push(g);
      save();
      return view(g, uid, { full: true });
    },

    /** Stops sharing a gym. The owner's own, or any gym for an admin (`force`). → the row removed. */
    remove(uid, id, { force = false } = {}) {
      const g = byId(id);
      if (!g || (g.owner !== uid && !force)) throw refuse(404, 'unknown', 'no such gym');
      gyms = gyms.filter(x => x !== g);
      save();
      return g;
    },

    /** Joins a gym: a public one by id, any by its code. Joining twice is joining once. */
    join(uid, { id = null, code = null } = {}) {
      let g = null;
      if (code != null) {
        const c = normCode(code);
        g = c.length === CODE_LENGTH ? gyms.find(x => x.code === c) || null : null;
        if (!g) throw refuse(404, 'code', 'no gym has this code');
      } else {
        g = byId(id);
        if (!g || !canSee(g, uid)) throw refuse(404, 'unknown', 'no such gym');
      }
      if (!isMember(g, uid)) {
        if (gyms.filter(x => (x.members || []).some(m => m.uid === uid)).length >= LIMITS.joined) throw refuse(409, 'too-many', `a profile can join ${LIMITS.joined} gyms`);
        if ((g.members || []).length >= LIMITS.members) throw refuse(409, 'full', 'this gym has no room for another member');
        g.members = [...(g.members || []), { uid, at: now() }];
        save();
      }
      return view(g, uid, { full: true, reviews: true });
    },

    /** Leaves a gym. The owner cannot leave their own: they stop sharing it instead. */
    leave(uid, id) {
      const g = byId(id);
      if (!g || !isMember(g, uid)) throw refuse(404, 'unknown', 'no such gym');
      if (g.owner === uid) throw refuse(400, 'owner', 'the owner stops sharing a gym instead of leaving it');
      g.members = (g.members || []).filter(m => m.uid !== uid);
      // What they said of it goes with them: a rating is a member's.
      if (g.reviews) g.reviews = g.reviews.filter(r => r.uid !== uid);
      save();
    },

    /**
     * Rates a gym the caller joined, or changes the rating they gave: one a person. The owner
     * does not rate their own. → the gym, with its ratings.
     */
    review(uid, id, body) {
      const g = byId(id);
      if (!g || !isMember(g, uid)) throw refuse(404, 'unknown', 'no such gym');
      if (g.owner === uid) throw refuse(403, 'owner', 'the owner does not rate their own gym');
      const fields = cleanReview(body);
      const list = g.reviews || [];
      const have = list.find(r => r.uid === uid);
      if (have) Object.assign(have, fields, { at: now() });
      else g.reviews = [...list, { id: 'rv_' + crypto.randomBytes(6).toString('hex'), uid, ...fields, at: now() }];
      save();
      return view(g, uid, { full: true, reviews: true });
    },

    /**
     * Removes a rating: the caller's own (no `reviewId`), or, for an admin (`force`), the one
     * named. → { gym, removed } (the gym with its ratings, and the rating that went).
     */
    unreview(uid, id, { reviewId = null, force = false } = {}) {
      const g = byId(id);
      if (!g || !(force || canSee(g, uid))) throw refuse(404, 'unknown', 'no such gym');
      const list = g.reviews || [];
      const gone = reviewId != null && force ? list.find(r => r.id === reviewId) : list.find(r => r.uid === uid && (reviewId == null || r.id === reviewId));
      if (!gone) throw refuse(404, 'review', 'no such rating');
      g.reviews = list.filter(r => r !== gone);
      save();
      return { gym: view(g, uid, { full: true, reviews: true }), removed: gone };
    },

    /**
     * Reports a gym, or with `reviewId` a rating of it, to the admins. The same thing reported
     * again by the same person is still one report. → true when it is a new one.
     */
    report(uid, { id, code = null, reviewId = null, reason = '' } = {}) {
      const g = seen(uid, id, code);
      const { review, target } = about(g, uid, reviewId);
      if (reports.some(r => r.reporter === uid && r.gym === g.id && r.review === (review?.id || null))) return false;
      reports = [...reports, {
        id: 'rp_' + crypto.randomBytes(6).toString('hex'), reporter: uid, gym: g.id, review: review?.id || null, target,
        reason: text(reason, 80), at: now(),
      }].slice(-LIMITS.reports);
      save();
      return true;
    },

    /** Blocks whoever shared a gym, or with `reviewId` wrote a rating of it. */
    block(uid, { id, code = null, reviewId = null } = {}) {
      const { target } = about(seen(uid, id, code), uid, reviewId);
      if (blocked(uid, target)) return;
      const list = Object.hasOwn(blocks, uid) ? blocks[uid] : [];
      if (list.length >= LIMITS.blocks) throw refuse(409, 'too-many', `a profile can block ${LIMITS.blocks} people`);
      blocks = { ...blocks, [uid]: [...list, target] };
      save();
    },
    /** How many people `uid` blocked here; who they are is not told. */
    blockedCount: uid => (Object.hasOwn(blocks, uid) ? blocks[uid].length : 0),
    /** Takes every block of `uid` back. */
    unblockAll(uid) {
      if (!Object.hasOwn(blocks, uid)) return;
      const { [uid]: _, ...rest } = blocks;
      blocks = rest;
      save();
    },

    /** The open reports for the admins, newest first, each with what it is about as it is now. */
    reports() {
      return reports.slice().reverse().map(r => {
        const g = byId(r.gym), review = r.review ? (g?.reviews || []).find(x => x.id === r.review) : null;
        if (!g || (r.review && !review)) return null;
        return {
          id: r.id, reason: r.reason, at: r.at, target: r.target, gym: g.name,
          kind: review ? 'rating' : 'gym', text: review ? [review.name, review.text].filter(Boolean).join(': ') : [g.address, g.note].filter(Boolean).join(' · '),
          ...(!review && g.cover ? { cover: g.cover } : {}),
        };
      }).filter(Boolean);
    },
    /**
     * An admin's answer to a report: `remove` takes the gym or the rating off, anything else leaves
     * it. Every report of the same thing is settled with it. → { removed: the gym row, or null }.
     */
    settle(reportId, action) {
      const r = reports.find(x => x.id === reportId);
      if (!r) throw refuse(404, 'report', 'no such report');
      const g = byId(r.gym);
      reports = reports.filter(x => !(x.gym === r.gym && (x.review === r.review || (action === 'remove' && !r.review))));
      let removed = null;
      if (g && action === 'remove') {
        if (r.review) g.reviews = (g.reviews || []).filter(x => x.id !== r.review);
        else { gyms = gyms.filter(x => x !== g); removed = g; }
      }
      save();
      return { removed };
    },

    /** An account is gone: the gyms it shared go with it, and it leaves the ones it joined. */
    removeUser(uid) {
      const before = JSON.stringify([gyms, reports, blocks]);
      reports = reports.filter(r => r.reporter !== uid && r.target !== uid);
      blocks = Object.fromEntries(Object.entries(blocks).filter(([k]) => k !== uid).map(([k, v]) => [k, v.filter(x => x !== uid)]).filter(([, v]) => v.length));
      gyms = gyms.filter(g => g.owner !== uid);
      for (const g of gyms) {
        if ((g.members || []).some(m => m.uid === uid)) g.members = g.members.filter(m => m.uid !== uid);
        if ((g.reviews || []).some(r => r.uid === uid)) g.reviews = g.reviews.filter(r => r.uid !== uid);
      }
      if (JSON.stringify([gyms, reports, blocks]) !== before) save();
    },

    get size() { return gyms.length; },
  };
}
