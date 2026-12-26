// The training plan's history, kept like git: every change by a coach, by the app or by the person
// is a saved version with who made it and why. Taking one back never rewrites history, it adds a
// new version with the old content, so a restore can be taken back too.
import crypto from 'node:crypto';
import { stampEntry } from '../sync-stamps.js';
import { libraryHas, offers } from '../coach/core/library.js';
import { nutritionOf, applyNutrition } from './diet-ops.js';

const KEEP = 200;
export const MAX_RAISE = 0.25;      // a coach may add at most a quarter to a weight in one change
const list = v => (Array.isArray(v) ? v : []);
const clone = v => (v === undefined ? v : JSON.parse(JSON.stringify(v)));
const isMap = v => !!v && typeof v === 'object' && !Array.isArray(v);
const bare = v => (Array.isArray(v) ? v.map(bare) : isMap(v) ? Object.fromEntries(Object.keys(v).filter(k => !k.startsWith('_')).sort().map(k => [k, bare(v[k])])) : v);

export const planOf = (S, domain = 'training') => (domain === 'nutrition'
  ? nutritionOf(S)
  : { routines: clone(list(S?.routines)), week: clone(isMap(S?.week) ? S.week : {}), rotation: clone(S?.rotation ?? null) });
// A rotation's place in the loop moves with every workout; only what is in the loop is the plan.
export const planHash = p => crypto.createHash('sha256').update(JSON.stringify(bare('diet' in p ? { diet: p.diet, water: p.water ?? null, prefs: p.prefs ?? null } : { routines: p.routines, week: p.week, loop: p.rotation?.sequence || null }))).digest('hex');

const out = r => ({ version: r.seq, domain: r.domain || 'training', coach: r.coach, action: r.action, summary: r.summary, restoredFrom: r.restored_from, at: new Date(r.created_at).getTime() });

export async function headVersion(db, uid, domain = 'training') {
  return (await db.query('select * from agent_plan_versions where uid = $1 and domain = $2 order by seq desc limit 1', [uid, domain])).rows[0] || null;
}
/** Saves the plan as the next version, unless it is what the newest version already holds. */
export async function commitPlan(db, uid, S, { coach = 'you', action = 'edit', summary = '', restoredFrom = null, domain = 'training' } = {}) {
  const plan = planOf(S, domain), hash = planHash(plan);
  for (let tries = 0; tries < 3; tries++) {
    const head = await headVersion(db, uid, domain);
    if (head?.hash === hash) return { ...out(head), changed: false };
    if (!head && (domain === 'nutrition' ? !plan.diet && !plan.water && !plan.prefs?.allergies?.length && !plan.prefs?.dislikes && !plan.prefs?.likes : !plan.routines.length)) return null;
    try {
      const r = await db.query(`insert into agent_plan_versions (uid, domain, seq, coach, action, summary, hash, plan, restored_from)
        values ($1,$2,$3,$4,$5,$6,$7,$8,$9) returning *`, [uid, domain, (head?.seq || 0) + 1, coach, action, String(summary).slice(0, 300), hash, JSON.stringify(plan), restoredFrom]);
      await db.query('delete from agent_plan_versions where uid = $1 and domain = $2 and seq <= $3', [uid, domain, r.rows[0].seq - KEEP]);
      return { ...out(r.rows[0]), changed: true };
    } catch (e) { if (e.code !== '23505') throw e; }   // two writers took one number: try the next
  }
  throw new Error('the plan version could not be saved');
}
export const listVersions = async (db, uid, limit = 50, domain = null) =>
  (await db.query(`select seq, domain, coach, action, summary, restored_from, created_at from agent_plan_versions where uid = $1 and ($3::text is null or domain = $3) order by created_at desc, id desc limit $2`, [uid, Math.min(KEEP, limit), domain])).rows.map(out);
export const readVersion = async (db, uid, seq, domain = 'training') =>
  (await db.query('select * from agent_plan_versions where uid = $1 and domain = $2 and seq = $3', [uid, domain, seq])).rows[0] || null;
export const deleteVersions = (db, uid) => db.query('delete from agent_plan_versions where uid = $1', [uid]);

/** Puts `plan` into the document with the stamps a device would write, so a sync cannot undo it. */
export function applyPlan(s, plan, now = Date.now(), domain = 'training') {
  if (domain === 'nutrition') return applyNutrition(s, plan, now);
  const before = list(s.routines), byId = new Map(before.map(r => [r.id, r]));
  const wanted = new Set(plan.routines.map(r => r.id));
  s.deleted = isMap(s.deleted) ? s.deleted : {};
  const del = s.deleted.routines = isMap(s.deleted.routines) ? s.deleted.routines : {};
  for (const r of before) if (!wanted.has(r.id)) del[r.id] = Math.max(now, (Number(r._ts) || 0) + 1);
  s.routines = plan.routines.map(t => {
    const old = byId.get(t.id);
    if (old && JSON.stringify(bare(old)) === JSON.stringify(bare(t))) return old;
    const { _ts, _f, _u, ...x } = clone(t);
    if (!old && t.id in del) del[t.id] = -now;     // added back after a removal
    return stampEntry(old ? { ...old } : null, { ...x, ...(old?._f ? { _f: old._f } : {}) }, now);
  });
  s.edited = isMap(s.edited) ? s.edited : {};
  if (before.map(r => r.id).join() !== s.routines.map(r => r.id).join()) s.edited.routineOrder = now;
  const was = isMap(s.week) ? s.week : {};
  for (const d of new Set([...Object.keys(was), ...Object.keys(plan.week)])) {
    if (JSON.stringify(was[d]) !== JSON.stringify(plan.week[d])) s.edited[`week.${d}`] = now;
  }
  s.week = clone(plan.week);
  if (JSON.stringify(s.rotation?.sequence || null) !== JSON.stringify(plan.rotation?.sequence || null)) {
    s.rotation = clone(plan.rotation);
    s.edited.rotation = now;
  }
  s._ts = Math.max(Number(s._ts) || 0, now);
  return s;
}

/**
 * Undoes what went from `before` to `after` on the plan as it is now, like `git revert`: what was
 * changed since by someone else stays, and is listed in `conflicts`.
 */
export function revertChange(cur, before, after) {
  const plan = clone(cur), conflicts = [];
  const same = (x, y) => JSON.stringify(bare(x)) === JSON.stringify(bare(y));
  const ids = new Set([...before.routines, ...after.routines].map(r => r.id));
  for (const id of ids) {
    const rb = before.routines.find(r => r.id === id), ra = after.routines.find(r => r.id === id);
    const at = plan.routines.findIndex(r => r.id === id);
    if (!rb) { if (at >= 0) { if (same(plan.routines[at], ra)) plan.routines.splice(at, 1); else conflicts.push(id); } continue; }
    if (!ra) { if (at < 0) plan.routines.push(clone(rb)); continue; }
    if (at < 0) { conflicts.push(id); continue; }
    const r = plan.routines[at];
    r.ex = list(r.ex);
    for (const k of new Set([...Object.keys(rb), ...Object.keys(ra)])) {
      if (k === 'ex' || k.startsWith('_') || same(rb[k], ra[k])) continue;
      if (same(r[k], ra[k])) { if (k in rb) r[k] = clone(rb[k]); else delete r[k]; } else conflicts.push(`${id}.${k}`);
    }
    for (const exId of new Set([...list(rb.ex), ...list(ra.ex)].map(e => e.id))) {
      const eb = list(rb.ex).find(e => e.id === exId), ea = list(ra.ex).find(e => e.id === exId);
      const i = r.ex.findIndex(e => e.id === exId);
      if (!eb) { if (i >= 0) { if (same(r.ex[i], ea)) r.ex.splice(i, 1); else conflicts.push(`${id}.${exId}`); } continue; }
      if (!ea) { if (i < 0) r.ex.splice(Math.min(list(rb.ex).findIndex(e => e.id === exId), r.ex.length), 0, clone(eb)); continue; }
      if (i < 0) { conflicts.push(`${id}.${exId}`); continue; }
      for (const k of new Set([...Object.keys(eb), ...Object.keys(ea)])) {
        if (k.startsWith('_') || same(eb[k], ea[k])) continue;
        if (same(r.ex[i][k], ea[k])) { if (k in eb) r.ex[i][k] = clone(eb[k]); else delete r.ex[i][k]; } else conflicts.push(`${id}.${exId}.${k}`);
      }
    }
  }
  for (const d of new Set([...Object.keys(before.week), ...Object.keys(after.week)])) {
    if (same(before.week[d], after.week[d])) continue;
    if (same(plan.week[d], after.week[d])) { if (d in before.week) plan.week[d] = clone(before.week[d]); else delete plan.week[d]; } else conflicts.push(`week.${d}`);
  }
  return { plan, conflicts };
}

const whole = (v, lo, hi) => Number.isInteger(v) && v >= lo && v <= hi;
/**
 * Exercise edits on a plan, all or none. → { plan, did: [text] } or { errors: [text] }.
 * The limits are fixed rules, whatever the model asks for: sane ranges, and no
 * more than MAX_RAISE added to a weight at once.
 */
export function applyOps(plan, ops, { nameOf = id => id } = {}) {
  const next = clone(plan), errors = [], did = [];
  const find = v => next.routines.find(r => r.id === v) || next.routines.find(r => String(r.name).toLowerCase() === String(v ?? '').toLowerCase());
  for (const op of list(ops).slice(0, 20)) {
    const r = find(op?.routine);
    if (!r) { errors.push(`no routine "${op?.routine}"`); continue; }
    r.ex = list(r.ex);
    const at = r.ex.findIndex(e => e.id === op.exercise);
    const fields = t => {
      if (op.sets != null) { if (!whole(op.sets, 1, 10)) errors.push('sets must be 1 to 10'); else t.sets = op.sets; }
      if (op.reps != null) { if (!whole(op.reps, 1, 100)) errors.push('reps must be 1 to 100'); else t.reps = op.reps; }
      if (op.sec != null) { if (!whole(op.sec, 5, 3600)) errors.push('sec must be 5 to 3600'); else t.sec = op.sec; }
      if (op.weight != null) {
        const was = Number(t.weight) || 0;
        if (!(Number.isFinite(op.weight) && op.weight >= 0 && op.weight <= 1000)) errors.push('weight must be 0 to 1000');
        else if (was > 0 && op.weight > was * (1 + MAX_RAISE)) errors.push(`${nameOf(t.id)}: ${op.weight} is more than 25% above ${was}; raise it to at most ${Math.floor(was * (1 + MAX_RAISE) * 2) / 2}`);
        else t.weight = op.weight;
      }
    };
    if (op.op === 'set') {
      if (at < 0) { errors.push(`"${r.name}" has no exercise ${op.exercise}`); continue; }
      fields(r.ex[at]);
      did.push(`${r.name}: ${nameOf(op.exercise)} updated`);
    } else if (op.op === 'add') {
      if (!libraryHas(op.exercise)) { errors.push(`${op.exercise} is not in the library`); continue; }
      if (!offers(op.exercise)) { errors.push(`${nameOf(op.exercise)} is not offered in this app: pick one that search_exercises finds`); continue; }
      if (at >= 0) { errors.push(`"${r.name}" already has ${nameOf(op.exercise)}`); continue; }
      const t = { id: op.exercise, sets: 3, mode: op.sec != null ? 'time' : 'reps', ...(op.sec != null ? {} : { reps: 10 }) };
      fields(t);
      r.ex.push(t);
      did.push(`${r.name}: added ${nameOf(op.exercise)}`);
    } else if (op.op === 'remove') {
      if (at < 0) { errors.push(`"${r.name}" has no exercise ${op.exercise}`); continue; }
      if (r.ex.length === 1) { errors.push(`"${r.name}" would have no exercises left`); continue; }
      r.ex.splice(at, 1);
      did.push(`${r.name}: removed ${nameOf(op.exercise)}`);
    } else if (op.op === 'swap') {
      if (at < 0) { errors.push(`"${r.name}" has no exercise ${op.exercise}`); continue; }
      if (!libraryHas(op.to)) { errors.push(`${op.to} is not in the library`); continue; }
      if (!offers(op.to)) { errors.push(`${nameOf(op.to)} is not offered in this app: pick one that search_exercises finds`); continue; }
      if (r.ex.some(e => e.id === op.to)) { errors.push(`"${r.name}" already has ${nameOf(op.to)}`); continue; }
      const { weight, ...rest } = r.ex[at];   // another exercise does not inherit the old weight
      r.ex[at] = { ...rest, id: op.to };
      fields(r.ex[at]);
      did.push(`${r.name}: ${nameOf(op.exercise)} swapped for ${nameOf(op.to)}`);
    } else errors.push(`unknown change "${op?.op}"`);
  }
  if (!did.length && !errors.length) errors.push('no changes given');
  return errors.length ? { errors } : { plan: next, did };
}
