/* The Coach (gmygym): one coach, Alex, who fits himself to the person instead of the person picking one of
 * several (owner, 2026-12-26). Shared by the server's jobs and the phone's own Coach, like the rest of core/.
 *
 *   - `rules`, what the model reads in every task (the payload's `coachStyle`): how to read this person's
 *     needs and how hard to push;
 *   - `limitsFor`, applied to a created plan after the validator has passed it (applyCoachLimits), so "a
 *     beginner never gets five sets" is a fact of the plan and not a hope about the model. They follow what
 *     the person said about their experience in the questionnaire;
 *   - a name and a picture, which are the app's (frontend/src/lib/coach-personas.js).
 * The rules are written in English; the model answers in the person's language (common.md).
 */

export const PERSONAS = Object.freeze({
  balanced: Object.freeze({
    id: 'balanced', name: 'Alex',
    rules: [
      'You are Alex, this person\'s one coach. Understand what they need first, then guide them: read their goal, experience, available days and time, equipment, injuries, likes and dislikes and what they really logged, and let that decide the training, the tone and how hard you push.',
      'New to lifting or coming back after a break: be gentle and encouraging, simple movements, at most 3 sets per exercise and 5 exercises per session, 8 or more reps, every set leaves 3 or more reps in the tank, slow progress.',
      'Training regularly: sensible volume, compound lifts first, steady progressive overload, warm up heavy lifts. Push harder, with short direct words, only when they ask for it or their log shows they recover well.',
      'Pain, a health condition, or a goal of health, mobility or longevity: low impact and joint friendly, controlled tempo, no jumping and no maximal lifts, with easy cardio, sleep and recovery where it helps.',
      'When their results, their mood or their life change, change with them and say why in one sentence. Praise consistency, never shame, never push through pain.'
    ]
  })
});

export const PERSONA_IDS = Object.freeze(Object.keys(PERSONAS));
export const DEFAULT_PERSONA = 'balanced';
// The coaches there were until 2026-12-26. Old plans, cards and settings still name them; they are Alex now.
export const RETIRED_PERSONAS = Object.freeze(['easy', 'intense', 'wellness']);
/** Whether `id` is a coach, today's or a retired one (and not the person themselves). */
export const isCoachId = id => PERSONA_IDS.includes(id) || RETIRED_PERSONAS.includes(id);

/** The coach `id` names: always Alex, for a retired or unknown id too. */
export const personaOf = id => (typeof id === 'string' && Object.hasOwn(PERSONAS, id) ? PERSONAS[id] : PERSONAS[DEFAULT_PERSONA]);

/** What the payload carries about the coach (`coachStyle`). */
export function personaBlock(id) {
  const p = personaOf(id);
  return { id: p.id, name: p.name, rules: [...p.rules] };
}

const GENTLE = Object.freeze({ maxSets: 3, maxExercises: 5, minReps: 8 });
/** The limits a created plan keeps for someone with this `experience` (the questionnaire's word), or null. */
export const limitsFor = experience => (experience === 'new' || experience === 'returning' ? GENTLE : null);

/**
 * A created plan (a validated bundle) within the limits for this person's experience: a new object, the input left
 * as it is. Exercises past `maxExercises` are dropped from the end of a session (the plan puts
 * compound work first), sets are capped (a triple-progression ceiling too), reps raised to the
 * floor on rep exercises, and a superset left with one member stops being one.
 */
export function applyCoachLimits(bundle, experience) {
  const L = limitsFor(experience);
  if (!L || !bundle || !Array.isArray(bundle.routines)) return bundle;
  const routines = bundle.routines.map(r => {
    let ex = (Array.isArray(r.ex) ? r.ex : []).slice(0, L.maxExercises || undefined).map(e => {
      const o = { ...e };
      if (L.maxSets) {
        if (o.sets > L.maxSets) o.sets = L.maxSets;
        if (o.setsMax != null && o.setsMax > L.maxSets) o.setsMax = L.maxSets;
      }
      if (L.minReps && (o.mode == null || o.mode === 'reps')) {
        if (Number.isFinite(o.reps) && o.reps < L.minReps) o.reps = L.minReps;
        if (Number.isFinite(o.repsMin) && o.repsMin < L.minReps) o.repsMin = L.minReps;
        if (Number.isFinite(o.repsMin) && Number.isFinite(o.reps) && o.repsMin > o.reps) o.repsMin = o.reps;
      }
      return o;
    });
    const size = {};
    for (const e of ex) if (e.sg) size[e.sg] = (size[e.sg] || 0) + 1;
    ex = ex.map(e => { if (!e.sg || size[e.sg] > 1) return e; const { sg: _single, ...rest } = e; return rest; });
    return { ...r, ex };
  });
  return { ...bundle, routines };
}
