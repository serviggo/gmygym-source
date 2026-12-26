// A coach's action on a plan, as a card in its chat: waiting, accepted, rejected or reverted. Many
// can be open at once, from different coaches, for training and for diet. Accepting saves a
// version (plan-versions.js), and reverting undoes only that card's change where it can.
import { applyOps, applyPlan, commitPlan, planOf, readVersion, revertChange } from './plan-versions.js';
import { applyLifeOps, undoLifeOps } from '../coach/core/life.js';
import { applyDietOps, applyDayLog, undoDayLog, applyNutrition, nutritionOf, revertNutrition } from './diet-ops.js';

const out = c => ({
  id: Number(c.id), coach: c.coach, area: c.area, kind: c.kind, summary: c.summary, details: c.details || [], status: c.status,
  ...(c.kind === 'plan' || c.kind === 'diet' ? { options: (c.payload?.options || []).map(o => ({ name: o.name, summary: o.summary, days: o.days, lines: o.lines })) } : {}),
  at: new Date(c.created_at).getTime(),
});
const list = v => (Array.isArray(v) ? v : []);
const preview = b => ({ name: b?.name || '', summary: b?.summary || '', days: Object.keys(b?.week || {}).length, lines: list(b?.routines).slice(0, 8).map(r => `${r.name}: ${list(r.ex).length}`) });
const dietPreview = d => ({ name: d?.name || '', summary: d?.summary || d?.note || '', days: list(d?.days).length, lines: list(d?.days).slice(0, 7).map(x => `${x.day}: ${Math.round(Number(x.kcal) || 0)} kcal`) });

export function createCards({ db, readState, patchState, nameOf = (S, id) => id, serial = (uid, fn) => fn() }) {
  const authors = new Map();          // `uid:domain` -> who the next saved version belongs to
  const insert = async (f) => (await db.query(`insert into agent_cards (uid, coach, conversation_id, area, kind, summary, details, payload, status, version_before, version_after)
    values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) returning *`, [f.uid, f.coach, f.conversationId ?? null, f.area, f.kind, String(f.summary || '').slice(0, 300), JSON.stringify(f.details || []), JSON.stringify(f.payload || {}), f.status, f.before ?? null, f.after ?? null])).rows[0];
  const setCard = (id, status, before, after) => db.query('update agent_cards set status = $2, version_before = coalesce($3, version_before), version_after = coalesce($4, version_after), decided_at = now() where id = $1', [id, status, before ?? null, after ?? null]);
  const get = async (uid, id) => (await db.query('select * from agent_cards where id = $1 and uid = $2', [id, uid])).rows[0] || null;

  async function runOps(uid, coach, card) {
    const S = readState(uid);
    const before = await commitPlan(db, uid, S, { coach: 'you', action: 'edit' });
    let bad = null;
    let next;
    try {
      next = patchState(uid, s => {
        const r = applyOps(planOf(s), card.payload.ops, { nameOf: id => nameOf(s, id) });
        if (r.errors) { bad = r.errors; throw new Error('refused'); }
        applyPlan(s, r.plan);
      });
    } catch (e) { if (bad) return { errors: bad }; throw e; }
    const v = await commitPlan(db, uid, next, { coach, action: 'change', summary: card.summary });
    return { before: before?.version ?? null, after: v.version };
  }
  async function runDiet(uid, coach, card) {
    const S = readState(uid);
    const before = await commitPlan(db, uid, S, { coach: 'you', action: 'edit', domain: 'nutrition' });
    let bad = null, next;
    try {
      next = patchState(uid, s => {
        const r = applyDietOps(nutritionOf(s), card.payload.ops);
        if (r.errors) { bad = r.errors; throw new Error('refused'); }
        applyNutrition(s, r.state);
      });
    } catch (e) { if (bad) return { errors: bad }; throw e; }
    const v = await commitPlan(db, uid, next, { coach, action: 'change', summary: card.summary, domain: 'nutrition' });
    return { before: before?.version ?? null, after: v?.version ?? null };
  }
  /** A change to the menu, water or preferences: waits for the person, or applies at the Full level. */
  async function proposeDiet({ uid, coach, conversationId, summary, ops, did, apply }) {
    const card = await insert({ uid, coach, conversationId, area: 'nutrition', kind: 'diet-ops', summary, details: did, payload: { ops }, status: 'pending' });
    if (!apply) return { card: out(card) };
    const r = await runDiet(uid, coach, card);
    if (r.errors) { await setCard(card.id, 'rejected'); return { errors: r.errors }; }
    await setCard(card.id, 'accepted', r.before, r.after);
    return { card: out({ ...card, status: 'accepted' }) };
  }
  /** Runs a card's changes on the saved profile, keeping what takes them back. */
  function runLife(uid, card) {
    let made = null;
    try {
      patchState(uid, s => {
        made = applyLifeOps(s, card.payload.ops, { coach: card.coach, now: Date.now(), newId: k => `c${card.id}x${k}` });
        if (made.errors) throw new Error('refused');
      });
    } catch (e) { if (made?.errors) return { errors: made.errors }; throw e; }
    return made;
  }
  /** A change to About me or the calendar: waits for the person, or applies at the Full level. */
  async function proposeLife({ uid, coach, conversationId, summary, ops, did, apply }) {
    const card = await insert({ uid, coach, conversationId, area: 'life', kind: 'life-ops', summary, details: did, payload: { ops }, status: 'pending' });
    if (!apply) return { card: out(card) };
    const r = runLife(uid, card);
    if (r.errors) { await setCard(card.id, 'rejected'); return { errors: r.errors }; }
    await db.query('update agent_cards set payload = $2 where id = $1', [card.id, JSON.stringify({ ops, undo: r.undo })]);
    await setCard(card.id, 'accepted');
    return { card: out({ ...card, status: 'accepted' }) };
  }
  /** What they said happened to a meal: recorded at once, as a card that can be reverted. */
  async function recordDay({ uid, coach, conversationId, summary, date, slot, action, items }) {
    let made = null;
    const next = patchState(uid, s => { made = applyDayLog(s, { date, slot, action, items }); if (made.error) throw Object.assign(new Error(made.error), { dayLog: true }); });
    // A correction of the same meal takes over from the record before it: one Revert puts the meal
    // back as it was before either, and the older card no longer offers its own.
    const prev = (await db.query(`select id, payload from agent_cards where uid = $1 and kind = 'day-log' and status = 'accepted'
      and payload->'undo'->>'date' = $2 and payload->'undo'->>'slot' = $3 order by id desc limit 1`, [uid, date, slot])).rows[0];
    if (prev) {
      const u = prev.payload.undo;
      made.undo = { ...made.undo, eaten: u.eaten, skipped: u.skipped, hidden: u.hidden || {} };
      await setCard(prev.id, 'replaced');
    }
    const card = await insert({ uid, coach, conversationId, area: 'nutrition', kind: 'day-log', summary, details: [made.detail], payload: { undo: made.undo }, status: 'accepted' });
    return { card: out(card), state: next };
  }
  /** A training edit from a coach: waits for the person, or applies at once at the Full level. */
  async function proposeOps({ uid, coach, conversationId, summary, ops, did, apply }) {
    const card = await insert({ uid, coach, conversationId, area: 'training', kind: 'ops', summary, details: did, payload: { ops }, status: 'pending' });
    if (!apply) return { card: out(card) };
    const r = await runOps(uid, coach, card);
    if (r.errors) { await setCard(card.id, 'rejected'); return { errors: r.errors }; }
    await setCard(card.id, 'accepted', r.before, r.after);
    return { card: out({ ...card, status: 'accepted' }) };
  }
  /** A finished plan or week of meals from a coach's job. */
  async function fromJob({ uid, coach, conversationId, pending }) {
    const diet = pending.kind === 'diet';
    const options = diet ? [dietPreview(pending.diet)] : (list(pending.alternatives).length > 1 ? pending.alternatives : [pending.bundle]).map(preview);
    return out(await insert({ uid, coach, conversationId, area: diet ? 'nutrition' : 'training', kind: diet ? 'diet' : 'plan',
      summary: pending.summary || options[0]?.summary || '', details: [], status: 'pending',
      payload: { options, proposal: { id: pending.id, kind: pending.kind, summary: pending.summary, iteration: pending.iteration, bundle: pending.bundle, alternatives: pending.alternatives, diet: pending.diet } } }));
  }
  /** Taking a whole plan back to a saved version, as an accepted card that can itself be reverted. */
  async function restore({ uid, coach, conversationId, domain = 'training', version }) {
    const S = readState(uid);
    const head = await commitPlan(db, uid, S, { coach: 'you', action: 'edit', domain });
    const row = await readVersion(db, uid, version, domain);
    if (!row) return { error: `there is no version ${version}` };
    const next = patchState(uid, s => { applyPlan(s, row.plan, Date.now(), domain); });
    const summary = `Back to version ${version}`;
    const v = await commitPlan(db, uid, next, { coach, action: 'restore', summary, restoredFrom: version, domain });
    const card = await insert({ uid, coach, conversationId, area: domain, kind: 'restore', summary, status: 'accepted', before: head?.version, after: v.version });
    return { card: out(card), version: v.version };
  }
  /** → { card, apply?, partly? } or { error, code }. */
  const decide = (uid, id, decision, { by = 'you', pick = 0 } = {}) => serial(uid, async () => {
    const c = await get(uid, id);
    if (!c) return { error: 'no such card', code: 404 };
    if (decision === 'reject') {
      if (c.status !== 'pending') return { error: 'this card is already decided', code: 409 };
      await setCard(c.id, 'rejected');
      return { card: out({ ...c, status: 'rejected' }) };
    }
    if (decision === 'accept') {
      if (c.status !== 'pending') return { error: 'this card is already decided', code: 409 };
      if (c.kind === 'life-ops') {
        const r = runLife(uid, c);
        if (r.errors) return { error: r.errors.join('; '), code: 409 };
        await db.query('update agent_cards set payload = $2 where id = $1', [c.id, JSON.stringify({ ops: c.payload.ops, undo: r.undo })]);
        await setCard(c.id, 'accepted');
        return { card: out({ ...c, status: 'accepted' }) };
      }
      if (c.kind === 'ops' || c.kind === 'diet-ops') {
        const r = await (c.kind === 'ops' ? runOps : runDiet)(uid, c.coach, c);
        if (r.errors) return { error: r.errors.join('; '), code: 409 };
        await setCard(c.id, 'accepted', r.before, r.after);
        return { card: out({ ...c, status: 'accepted' }) };
      }
      // A whole plan or week goes in on the phone, by the same code as ever; its version follows.
      const domain = c.area;
      const before = await commitPlan(db, uid, readState(uid), { coach: 'you', action: 'edit', domain });
      await setCard(c.id, 'accepted', before?.version ?? null, null);
      authors.set(`${uid}:${domain}`, { coach: c.coach, summary: c.summary, action: 'change', cardId: c.id });
      const p = c.payload.proposal, alts = list(p.alternatives);
      return { card: out({ ...c, status: 'accepted' }), apply: { ...p, bundle: alts.length > 1 ? alts[Math.min(Number(pick) || 0, alts.length - 1)] : p.bundle, alternatives: undefined } };
    }
    if (decision === 'revert') {
      if (c.status !== 'accepted') return { error: 'only an accepted change can be reverted', code: 409 };
      if (c.kind === 'life-ops') {
        patchState(uid, s => { undoLifeOps(s, c.payload.undo); });
        await setCard(c.id, 'reverted', null, null);
        return { card: out({ ...c, status: 'reverted' }) };
      }
      if (c.kind === 'day-log') {
        patchState(uid, s => { undoDayLog(s, c.payload.undo); });
        await setCard(c.id, 'reverted', null, null);
        const u = c.payload.undo;
        return { card: out({ ...c, status: 'reverted' }), mealNow: { date: u.date, slot: u.slot, state: u.eaten ? 'eaten' : u.skipped ? 'skipped' : 'open', recordedFood: Object.values(u.hidden || {}).map(e => e.name) } };
      }
      const domain = c.area;
      const S = readState(uid);
      const head = await commitPlan(db, uid, S, { coach: 'you', action: 'edit', domain });
      const beforeRow = c.version_before != null ? await readVersion(db, uid, c.version_before, domain) : null;
      if (!beforeRow) return { error: 'the version before this change is gone', code: 409 };
      const afterRow = c.version_after != null ? await readVersion(db, uid, c.version_after, domain) : null;
      let conflicts = [];
      const next = patchState(uid, s => {
        if (domain === 'training' && afterRow) {
          const r = revertChange(planOf(s), beforeRow.plan, afterRow.plan);
          conflicts = r.conflicts;
          applyPlan(s, r.plan);
        } else if (domain === 'nutrition' && afterRow) {
          const r = revertNutrition(nutritionOf(s), beforeRow.plan, afterRow.plan);
          conflicts = r.conflicts;
          applyNutrition(s, r.state);
        } else applyPlan(s, beforeRow.plan, Date.now(), domain);
      });
      const v = await commitPlan(db, uid, next, { coach: by, action: 'revert', summary: `Reverted: ${c.summary}`.slice(0, 300), restoredFrom: c.version_before, domain });
      await setCard(c.id, 'reverted', null, null);
      authors.delete(`${uid}:${domain}`);
      return { card: out({ ...c, status: 'reverted' }), version: v?.version ?? head?.version, partly: conflicts.length > 0 };
    }
    return { error: 'decision must be accept, reject or revert', code: 400 };
  });
  /** The app saved the profile: names who the new version belongs to if a card was just accepted. */
  async function commitWritten(uid) {
    const S = readState(uid);
    if (!S) return;
    for (const domain of ['training', 'nutrition']) {
      const a = authors.get(`${uid}:${domain}`);
      const v = await commitPlan(db, uid, S, { coach: a?.coach || 'you', action: a?.action || 'edit', summary: a?.summary || '', domain });
      if (a && v?.changed) { await setCard(a.cardId, 'accepted', null, v.version); authors.delete(`${uid}:${domain}`); }
    }
  }
  /** Takes back what a coach recorded for this meal. */
  async function undoDay(uid, date, slot) {
    const c = (await db.query(`select id from agent_cards where uid = $1 and kind = 'day-log' and status = 'accepted'
      and payload->'undo'->>'date' = $2 and payload->'undo'->>'slot' = $3 order by id desc limit 1`, [uid, date, slot])).rows[0];
    return c ? decide(uid, Number(c.id), 'revert') : { error: 'no coach has recorded anything for this meal' };
  }
  const forMessages = async (uid, ids) => {
    if (!ids.length) return new Map();
    const r = await db.query('select * from agent_cards where uid = $1 and message_id = any($2) order by id', [uid, ids]);
    const by = new Map();
    for (const c of r.rows) { const k = Number(c.message_id); if (!by.has(k)) by.set(k, []); by.get(k).push(out(c)); }
    return by;
  };
  const attach = (ids, messageId) => (ids.length ? db.query('update agent_cards set message_id = $2 where id = any($1)', [ids, messageId]) : null);
  const openCards = async uid => (await db.query(`select * from agent_cards where uid = $1 and (status = 'pending' or created_at > now() - interval '14 days') order by id desc limit 30`, [uid])).rows.map(out);
  return { proposeOps, proposeDiet, proposeLife, recordDay, undoDay, fromJob, restore, decide, commitWritten, forMessages, attach, openCards };
}
