// What the coach agent can look at and do (afitapp), as function tools. Each reads the person's
// synced state (the same document every device writes) and returns a small JSON answer. What is
// health data is behind the person's own switches (agent_profiles.permissions):
//   training (plan, workouts, the calories they burned), feedback (their thumbs and comments
//   on exercises) and gyms (equipment, sizes) on unless switched off;
//   weight (body weight, measurements), health (age, sex, height, health conditions) and
//   nutrition (targets, the food log, the week of meals, water) off until switched on.
//   appleHealth (daily totals from Apple Health, agent/health.js) off until switched on.
//   life (their About me profile and day calendar, coach/core/life.js) on unless switched off.
// The person sets them in Settings → AI Settings (frontend components/AiSharing.jsx).
import { UNITS, cleanQty, cleanUnit, splitPortion } from '../coach/core/foods.js';
import { libraryName, LIBRARY, LIB_BY_ID, offeredLibrary } from '../coach/core/library.js';
import { applyOps, commitPlan, listVersions, planOf, headVersion } from './plan-versions.js';
import { allows } from './access.js';
import { allergenIn } from '../coach/core/validate-diet.js';
import { makeCoachPdf } from './documents.js';
import { applyDietOps, nutritionOf, plannedMeal, WATER_RANGE } from './diet-ops.js';
import { HEALTH_METRICS, readHealthDays, summarizeHealth, weeklyHealth, bodyNumbers } from './health.js';
import { restingEnergy, dailyTargets, ageOn, toKg, cleanNutrition, cleanFood, withWaterTarget, DRINKS, GLASS_ML, cleanDrinks, caffeineOf, drinksMlOf, MEAL_SLOTS } from '../coach/core/nutrition.js';
import { ABOUT_LISTS, ITEM_KINDS, aboutOf, applyLifeOps, dayItemsBetween, searchRefusal } from '../coach/core/life.js';
import { toolFeature } from '../coach/core/features.js';
import { dayMenu, portionNow } from '../coach/core/day-menu.js';
import { nextNight, nightBefore, setWakeOn, sleepSettings, shiftDay } from '../coach/core/sleep.js';
import crypto from 'node:crypto';
import { personaOf } from '../coach/core/personas.js';
import { cleanProfile } from '../coach/core/payload.js';
import { describe, exerciseKcal, findExercises, startingLoad, workoutKcal } from '../coach/core/exercise-energy.js';

export const PERMISSION_KEYS = Object.freeze(['training', 'feedback', 'gyms', 'life', 'weight', 'health', 'nutrition', 'appleHealth']);
export const DEFAULT_PERMISSIONS = Object.freeze({ training: true, feedback: true, gyms: true, life: true, weight: false, health: false, nutrition: false, appleHealth: false });
/**
 * The six switches as booleans, from whatever was stored. `weight` used to be part of `health`
 * and `feedback` of `training`: a choice saved before they had switches of their own carries over.
 */
export function permissionsOf(p) {
  const given = p && typeof p === 'object' ? p : {};
  const out = {};
  for (const k of PERMISSION_KEYS) out[k] = typeof given[k] === 'boolean' ? given[k] : DEFAULT_PERMISSIONS[k];
  if (typeof given.weight !== 'boolean' && typeof given.health === 'boolean') out.weight = given.health;
  if (typeof given.feedback !== 'boolean' && typeof given.training === 'boolean') out.feedback = given.training;
  return out;
}

const list = v => (Array.isArray(v) ? v : []);
/** What they answered in the coach's questionnaire, so the chat knows their needs too. What they wrote about injuries is health. */
export function answersOf(S, perms) {
  const raw = S?.coach?.profile;
  if (!raw || typeof raw !== 'object') return { answers: 'not filled in yet' };
  const { limitations, goal: _shown, ...rest } = cleanProfile(raw);
  return { ...(perms.training ? { answers: rest } : { answers: 'not shared' }), limitations: perms.health ? limitations || null : 'not shared' };
}
const str80 = v => String(v ?? '').trim().slice(0, 200);
const exName = (S, id) => list(S?.customEx).find(c => c?.id === id)?.n || libraryName(id) || String(id);
const today = tz => { try { return new Intl.DateTimeFormat('en-CA', { timeZone: tz }).format(new Date()); } catch { return new Date().toISOString().slice(0, 10); } };
/** The person's time zone: the one the app last sent, else whichever reminder setting has one. */
export const tzOf = (S, own = null) => own || S?.tz || S?.nutrition?.reminders?.tz || S?.reminder?.tz || 'UTC';
/** Whether `tz` is a time zone this server knows. */
export const validTz = tz => { try { return typeof tz === 'string' && tz.length < 64 && !!new Intl.DateTimeFormat('en', { timeZone: tz }).format(0); } catch { return false; } };

const DAY_LOG_MAX = 11000;
const isDay = v => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v + 'T12:00:00Z'));
const addDays = (day, n) => new Date(Date.parse(day + 'T12:00:00Z') + n * 86400000).toISOString().slice(0, 10);
/** The body weight a workout of `day` is worked out for, in kg (frontend lib/workout-energy.js bodyKgOn). */
function bodyKgOn(S, day, bw, unit) {
  if (Number(bw) > 0) return toKg(Number(bw), unit);
  const all = list(S?.bodyweight).filter(b => Number(b?.w) > 0 && typeof b.d === 'string').sort((a, b) => (a.d < b.d ? -1 : a.d > b.d ? 1 : 0));
  if (!all.length) return null;
  const before = all.filter(b => b.d <= day);
  return toKg(Number((before.length ? before[before.length - 1] : all[0]).w), unit);
}
/**
 * What workout `w` burned: as the app recorded it when it was finished (`w.energy`), else worked
 * out here from its sets with the weigh-in nearest its day. → { kcal, ex } or null with no body weight.
 */
export function burnedOf(S, w) {
  if (w?.energy && Number(w.energy.kcal) >= 0) return { kcal: Math.round(w.energy.kcal), ex: list(w.energy.ex) };
  const unit = S?.unit === 'lb' ? 'lb' : 'kg';
  const custom = id => { const c = list(S?.customEx).find(x => x?.id === id); return c ? { id, n: c.n, bp: c.bp, eq: c.eq, cat: 'strength' } : null; };
  const e = workoutKcal(w, {
    rowOf: id => LIB_BY_ID.get(id) || custom(id), bodyKg: bodyKgOn(S, w?.d, w?.bw, unit), unit,
    speedUnit: S?.speedUnit === 'mph' || S?.speedUnit === 'kmh' ? S.speedUnit : unit === 'lb' ? 'mph' : 'kmh', sex: S?.nutrition?.profile?.sex,
  });
  return e ? { kcal: e.kcal, ex: e.ex } : null;
}
/** The sets of an entry as a short line: "3 × 8 at 60", "12, 12, 10 at 10", "30 min at 10". */
function setsLine(en) {
  const done = list(en?.sets).filter(s => s?.done || s?.sides?.L?.done || s?.sides?.R?.done).map(s => (s.sides ? { r: (s.sides.L?.done ? s.sides.L.r || 0 : 0) + (s.sides.R?.done ? s.sides.R.r || 0 : 0), w: s.sides.L?.w ?? s.sides.R?.w } : s));
  if (!done.length) return null;
  if (done.some(s => s.min > 0)) return done.filter(s => s.min > 0).map(s => `${s.min} min` + (s.speed > 0 ? ` at ${s.speed}` : '')).join(', ');
  const amount = s => (s.r > 0 ? String(s.r) : s.sec > 0 ? s.sec + ' s' : '0');
  const same = done.every(s => amount(s) === amount(done[0]));
  const loads = [...new Set(done.map(s => Number(s.w) || 0))];
  const reps = same ? `${done.length} × ${amount(done[0])}` : done.map(amount).join(', ');
  return reps + (loads.length === 1 ? (loads[0] > 0 ? ` at ${loads[0]}` : '') : ' at ' + done.map(s => Number(s.w) || 0).join(', '));
}

const fn = (name, description, properties = {}, required = []) => ({ type: 'function', function: { name, description, parameters: { type: 'object', properties, required, additionalProperties: false } } });

export const TOOLS = [
  fn('get_overview', 'Who this person is and what they need: name, unit, today, goal, training days per week, how much they have logged; with training shared also their questionnaire answers (experience, days, session length, equipment, likes, dislikes); with body weight shared also weight and goal weight; with health shared also age, sex, height, health conditions, and the injuries and limits they wrote down.'),
  fn('get_gyms', 'The gyms (equipment profiles) this person trains at: what equipment each has, how many of each piece, the dumbbells and plates, which one is active.'),
  fn('get_plan', 'The current training plan: routines with their exercises, sets and reps, and which weekday trains which routine.'),
  fn('get_recent_workouts', 'Logged workouts of the last days, newest first: date, routine, minutes, the calories it burned, each exercise with its best set and how many sets were done.', { days: { type: 'integer', description: 'How many days back, 1 to 90 (default 28).' } }),
  fn('get_day_log', 'What happened on each day of a range, day by day: the workouts done (each exercise with its sets, reps and weights and the calories it burned), the calories and macros eaten against that day\'s target, the water, and the body weight. Days with nothing logged are left out. Use it before you plan training or a diet, to work from what they really did and ate. Workouts need the training permission, food and water the nutrition permission, body weight its own.', {
    from: { type: 'string', description: 'First day, YYYY-MM-DD. Default: 13 days before `to`.' },
    to: { type: 'string', description: 'Last day, YYYY-MM-DD. Default: today. At most 62 days in one call; ranges over 14 days leave the single sets out.' }
  }),
  fn('get_body', 'Body weight over the last weeks and the latest body measurements. `latest` is their newest single weigh-in, with its time and whether it came from a smart scale through Apple Health. Needs body weight to be shared.'),
  fn('get_health_records', 'Daily totals from Apple Health: steps, active and resting calories, distance, exercise minutes, resting and walking heart rate, heart rate variability (hrv, ms), VO2 max, breathing rate, blood oxygen, weight, body fat, lean mass, sleep (sleepMin, deepMin, remMin, coreMin, awakeMin) and workouts. Answers with a summary of each metric (average, lowest, highest, first, last, change), plus every day for up to 31 days or week averages for longer. Needs the Apple Health permission.', {
    from: { type: 'string', description: 'First day, YYYY-MM-DD. Default: 13 days before `to`.' },
    to: { type: 'string', description: 'Last day, YYYY-MM-DD. Default: today.' },
    metrics: { type: 'array', items: { type: 'string', enum: [...HEALTH_METRICS] }, description: 'Only these metrics. Leave out for all.' }
  }),
  fn('calculate_body_numbers', 'Works out BMI and its category, the healthy weight range, resting calories, maintenance calories and the weight trend (kg per week over 14, 28 and 90 days) from their records with fixed formulas. Always use this rather than doing the arithmetic yourself. Needs body weight to be shared; age, sex and height need the health permission.', {
    weightKg: { type: 'number', description: 'Only if they just told you a weight that is not recorded yet.' },
    heightCm: { type: 'number', description: 'Only if they just told you their height.' }
  }),
  fn('get_nutrition', 'Daily nutrition targets, today\'s water and meals eaten, and the dietitian\'s week of meals if there is one. Needs the nutrition permission.'),
  fn('log_food', 'Record what the person ate in their food log (their calories for the day). Use your best estimate from their words or the photo. kcal, protein, carbs and fat are for the whole amount eaten. Always give qty and unit (for example 2 and "tbsp" for two spoons, 3 and "piece", 150 and "g", 0.5 and "portion" for half a portion) and keep the amount out of the name ("Köfte", not "Köfte (2 adet)"), so the person can change the amount later. Needs the nutrition permission.', {
    items: { type: 'array', items: { type: 'object', properties: { name: { type: 'string' }, kcal: { type: 'number' }, protein: { type: 'number' }, carbs: { type: 'number' }, fat: { type: 'number' }, qty: { type: 'number' }, unit: { type: 'string', enum: UNITS } }, required: ['name', 'kcal', 'qty', 'unit'], additionalProperties: false } },
    date: { type: 'string', description: 'YYYY-MM-DD in their time zone; today when left out.' }
  }, ['items']),
  fn('log_drink', 'Record what the person drank: plain water in ml (waterMl), and coffee, tea, cola or energy drinks in servings (drinks), whose fluid counts towards the day\'s water too. Needs the nutrition permission.', {
    waterMl: { type: 'integer', description: 'Plain water they drank now, in ml, added to the day. A glass is 250.' },
    drinks: { type: 'array', items: { type: 'object', properties: { kind: { type: 'string', enum: Object.keys(DRINKS) }, count: { type: 'integer' } }, required: ['kind', 'count'], additionalProperties: false } },
    date: { type: 'string', description: 'YYYY-MM-DD in their time zone; today when left out.' }
  }),
  fn('exercise_numbers', 'For one exercise: the weight to start it with and the calories it burns, worked out from the person\'s body weight (it has to be shared, or a bodyWeight they told you), the load and their gym\'s dumbbells and plates. Use it before you suggest a starting weight or a calorie number.', {
    exercise: { type: 'string', description: 'The exercise: its name as the person said it, or a library id.' },
    sets: { type: 'integer' }, reps: { type: 'integer' }, seconds: { type: 'integer', description: 'A hold or timed set, in seconds.' },
    minutes: { type: 'number', description: 'For cardio: how long.' },
    weight: { type: 'number', description: 'The load they use, in their unit (one dumbbell for a two-dumbbell lift). Leave out to get the suggested start.' },
    watts: { type: 'number', description: 'On a bike or rower, when they know it.' },
    speed: { type: 'number', description: 'Walking or running speed in km/h.' },
    bodyWeight: { type: 'number', description: 'Only when they told you their weight and it is not shared; in their unit.' }
  }, ['exercise']),
  fn('exercise_feedback', 'What this person thinks of exercises: thumbs up, thumbs down and their comments, newest first. Use it before you pick exercises for them, and avoid what they marked down.'),
  fn('search_exercises', 'Search the whole exercise library by name, muscle, body part or equipment. Use it to suggest or compare exercises, or to find one that fits their gym.', {
    query: { type: 'string', description: 'Words to look for, such as "incline press" or "hamstrings dumbbell".' },
    limit: { type: 'integer', description: 'How many, 1 to 25. Default 12.' }
  }, ['query']),
  fn('get_coach_history', 'The coaching record: the plan or review waiting for their approval, a job still running, and past plans, reviews and debriefs with what they decided. Their intake answers come too when health details are shared. Needs training to be shared.'),
  fn('log_meal', 'Records what actually happened to a meal, in their food diary: ate_planned (they ate the planned dish), skipped (they did not eat it), ate_instead (they ate something else as that meal: the planned dish is marked skipped and the items are recorded as the meal, estimate kcal and macros), or undo (take back everything recorded for that meal, when they say undo, cancel that record, or it was a mistake). For a snack with nothing planned, use ate_instead with snack1 or snack2. Use this rather than log_food whenever they talk about a meal. Telling it again for the same meal replaces what was recorded. It does not change the menu of future weeks. It appears as a card with Revert.', {
    date: { type: 'string', description: 'YYYY-MM-DD, their local day. Default today. At most 14 days back.' },
    slot: { type: 'string', enum: [...MEAL_SLOTS] },
    action: { type: 'string', enum: ['ate_planned', 'skipped', 'ate_instead', 'undo'] },
    summary: { type: 'string', description: 'One short line in their language.' },
    items: { type: 'array', items: { type: 'object', properties: { name: { type: 'string' }, kcal: { type: 'number' }, protein: { type: 'number' }, carbs: { type: 'number' }, fat: { type: 'number' }, qty: { type: 'number' }, unit: { type: 'string' } }, required: ['name', 'kcal'] } }
  }, ['slot', 'action']),
  fn('change_diet', `Changes their nutrition, whichever coach made the menu: swap, add or remove a meal on any day, change servings, edit a recipe, set the daily water target (${WATER_RANGE[0]} to ${WATER_RANGE[1]} ml), or update what they like, dislike or are allergic to. Read get_nutrition first for the day numbers (1 is Monday), meal slots and recipe ids. It appears as a card with Accept and Reject, or is applied at once with Revert if they gave coaches full access. A dish with a declared allergen is refused, a day cannot go under 1200 kcal, and taking an allergy off always waits for them.`, {
    summary: { type: 'string', description: 'One short line on what changes and why, in their language.' },
    changes: { type: 'array', items: { type: 'object', properties: {
      op: { type: 'string', enum: ['swap_meal', 'add_meal', 'remove_meal', 'set_servings', 'edit_recipe', 'set_water', 'set_preferences'] },
      day: { type: 'integer', description: '1 is Monday, 7 is Sunday.' }, days: { type: 'array', items: { type: 'integer' }, description: 'Several days at once.' },
      slot: { type: 'string', enum: [...MEAL_SLOTS] }, recipe: { type: 'string', description: 'An existing recipe id.' }, servings: { type: 'number' },
      newRecipe: { type: 'object', description: 'A new dish instead of an existing recipe.', properties: { name: { type: 'string' }, kcal: { type: 'number' }, protein: { type: 'number' }, carbs: { type: 'number' }, fat: { type: 'number' }, minutes: { type: 'number' }, ingredients: { type: 'array', items: { type: 'object', properties: { item: { type: 'string' }, qty: { type: 'string' } } } }, steps: { type: 'array', items: { type: 'string' } } } },
      name: { type: 'string' }, kcal: { type: 'number' }, protein: { type: 'number' }, carbs: { type: 'number' }, fat: { type: 'number' }, minutes: { type: 'number' },
      ingredients: { type: 'array', items: { type: 'object', properties: { item: { type: 'string' }, qty: { type: 'string' } } } }, steps: { type: 'array', items: { type: 'string' } },
      ml: { type: 'number', description: 'For set_water; leave out to go back to the automatic target.' },
      addAllergies: { type: 'array', items: { type: 'string' } }, removeAllergies: { type: 'array', items: { type: 'string' } },
      likes: { type: 'string', description: 'Foods they like, the whole list.' }, dislikes: { type: 'string', description: 'Foods they dislike, the whole list.' },
      exerciseLikes: { type: 'string' }, exerciseDislikes: { type: 'string' }, diet: { type: 'string' }, budget: { type: 'string' }, mealsPerDay: { type: 'integer' }, cookMin: { type: 'integer' }
    }, required: ['op'] } }
  }, ['summary', 'changes']),
  fn('create_pdf', 'Makes a branded PDF the person can keep, print or share, such as a menu of the day, a week of meals, a shopping list or a training plan. Only when they ask for a document. Fill it from data you read with the other tools, never invent their data. It appears as a file in this chat, marked as AI-generated.', {
    title: { type: 'string', description: 'Short title in their language.' }, subtitle: { type: 'string', description: 'One line, such as the date or the goal.' },
    blocks: { type: 'array', description: 'The content, in order.', items: { type: 'object', properties: {
      type: { type: 'string', enum: ['heading', 'text', 'list', 'table', 'note'] }, text: { type: 'string' },
      items: { type: 'array', items: { type: 'string' } }, columns: { type: 'array', items: { type: 'string' } },
      rows: { type: 'array', items: { type: 'array', items: { type: 'string' } } }
    }, required: ['type'] } }
  }, ['title', 'blocks']),
  fn('get_plan_history', 'The saved versions of the shared training plan, newest first: who changed it (you, or the person), what changed and when. Needs training to be shared.'),
  fn('change_plan', 'Proposes a change to the shared training plan, whichever coach wrote it: sets, reps, weight, time, or add, remove or swap exercises (ids from get_plan and search_exercises). It appears as a card in this chat with Accept and Reject, or is applied at once with a Revert button if they gave coaches full access. A weight can rise at most 25% in one change.', {
    summary: { type: 'string', description: 'One short line on what changed and why, in their language.' },
    changes: { type: 'array', items: { type: 'object', properties: {
      op: { type: 'string', enum: ['set', 'add', 'remove', 'swap'] }, routine: { type: 'string', description: 'Routine id or name.' }, exercise: { type: 'string', description: 'Exercise id.' },
      to: { type: 'string', description: 'For swap: the new exercise id.' }, sets: { type: 'integer' }, reps: { type: 'integer' }, sec: { type: 'integer' }, weight: { type: 'number', description: 'In their unit.' }
    }, required: ['op', 'routine', 'exercise'] } }
  }, ['summary', 'changes']),
  fn('restore_plan_version', 'Takes the whole training plan or diet back to a saved version. Use it when they ask for an older version. To undo one change, use decide_card with revert instead.', {
    version: { type: 'integer', description: 'The version number from get_plan_history. Leave out to go back one step.' },
    area: { type: 'string', enum: ['training', 'diet'] }
  }),
  fn('get_cards', 'The cards in all coach chats: plan and diet changes waiting for an answer, accepted, rejected or reverted, and which coach made each.'),
  fn('decide_card', 'Accepts, rejects or reverts a card, only when the person just told you to in words ("yes do it", "no", "this is too much, take it back"). Never decide for them. A whole new plan or week is accepted with its button.', {
    card: { type: 'integer', description: 'The card id from get_cards.' },
    decision: { type: 'string', enum: ['accept', 'reject', 'revert'] }
  }, ['card', 'decision']),
  fn('cancel_waiting_plan', 'Cancels a waiting plan, diet or review, whichever coach made it. Only when they ask. The current plan does not change.', { card: { type: 'integer', description: 'The card id from get_cards, if it has one.' } }),
  fn('start_coach_job', 'Starts a full job that takes a minute or two and costs AI credits: a new or revised training plan, a review of their training, or a week of meals. Only when they clearly ask for one. The result appears as a card in this same chat, and nothing changes until they approve it there.', {
    kind: { type: 'string', enum: ['plan', 'review', 'meals'] },
    request: { type: 'string', description: 'What they asked for, in their words.' }
  }, ['kind']),
  fn('search_memory', 'Search everything this person said to you before, by meaning, beyond the recent messages. Use it when they refer to something from earlier.', { query: { type: 'string' } }, ['query']),
  fn('set_reminder', 'Remind this person of something at a time (their local time). Use it whenever they ask to be reminded, or agree to a reminder you offered.', {
    text: { type: 'string', description: 'What to say when it goes off, in their language, short.' },
    at: { type: 'string', description: 'Local date and time, YYYY-MM-DDTHH:MM.' },
    repeat: { type: 'string', enum: ['none', 'daily', 'weekly'] }
  }, ['text', 'at']),
  fn('get_about_me', 'Their About me profile: interests, hobbies, books, movies, series, music, life goals, things to avoid and notes. Read it before you recommend anything.'),
  fn('get_calendar', 'The small things on their day calendar beside the workouts (stretches, walks, a book, a film, time outdoors), by day. Workouts are in get_plan and get_day_log.', {
    from: { type: 'string', description: 'First day, YYYY-MM-DD. Default today.' },
    to: { type: 'string', description: 'Last day, YYYY-MM-DD. Default 6 days after `from`. At most 31 days.' }
  }),
  fn('change_life', 'Changes their About me profile or day calendar: add a 5 minute morning stretch, a walk, a film for tonight; remember a book they loved. Keep the day light: one or two small things, never a packed schedule. Unless they gave you full access it appears as a card to accept. Every change can be reverted.', {
    summary: { type: 'string', description: 'One short line in their language on what this changes.' },
    changes: { type: 'array', items: { type: 'object', properties: {
      op: { type: 'string', enum: ['about_add', 'about_remove', 'about_notes', 'item_add', 'item_change', 'item_remove'] },
      field: { type: 'string', enum: [...ABOUT_LISTS], description: 'For about_add and about_remove.' },
      value: { type: 'string', description: 'The line to add or remove, or the new notes.' },
      id: { type: 'string', description: 'For item_change and item_remove, from get_calendar.' },
      date: { type: 'string', description: 'YYYY-MM-DD.' }, at: { type: 'string', description: 'Local time HH:MM, when it has one.' },
      kind: { type: 'string', enum: [...ITEM_KINDS] }, title: { type: 'string', description: 'Short, in their language.' },
      note: { type: 'string', description: 'One line: why, or how to do it.' }, mins: { type: 'integer' },
      url: { type: 'string', description: 'A full https link from web_search, if there is one.' }
    }, required: ['op'], additionalProperties: false } }
  }, ['summary', 'changes']),
  fn('web_search', 'Searches the web for current, real things to recommend: books, films, series, music, events, ideas. Use it instead of naming titles from memory. The query goes to an outside service: write it only about the topic ("uplifting comedy films 2026"), with no name, no health or body numbers, and no first-person details.', {
    query: { type: 'string', description: 'A general search, under 160 characters.' }
  }, ['query']),
  fn('get_sleep_plan', 'Their sleep plan for the next night: when to go to sleep to wake up on time, their sleep goal and whether sleep reminders are on.'),
  fn('set_wake_time', 'Saves when they must wake up on one day, for example "I have to get up at 6 tomorrow". Their bedtime reminder moves with it. Leave `time` out to go back to their usual wake-up.', {
    date: { type: 'string', description: 'The morning they wake up, YYYY-MM-DD in their time zone.' },
    time: { type: 'string', description: 'HH:MM, 24 hours. Leave out for their usual time.' }
  }, ['date']),
  fn('read_menu', 'Reads a restaurant menu from its link (the address in its QR code; a web page, a PDF or a picture) and picks the dishes that best fit this meal, their remaining day, diet, allergies and dislikes, leaning to the dish they planned for it. Returns estimates, not lab values.', {
    url: { type: 'string', description: 'The full https link.' },
    meal: { type: 'string', enum: ['breakfast', 'lunch', 'dinner', 'snack1', 'snack2', 'snack3'], description: 'Leave out for the main meal closest to the time now.' }
  }, ['url']),
  fn('list_reminders', 'The reminders that are still to come.'),
  fn('cancel_reminder', 'Cancel a reminder by its id (from list_reminders).', { id: { type: 'integer' } }, ['id']),
];

/** The newest single weigh-in, with its time and whether a scale's Apple Health reading brought it. */
function newestWeighIn(S) {
  let best = null;
  for (const b of list(S?.bodyweight)) {
    for (const r of list(b?.ins).length ? b.ins : [{ w: b?.w, at: null, src: b?.src }]) {
      if (!(Number(r?.w) > 0)) continue;
      const key = `${b.d} ${r.at || ''}`;
      if (!best || key >= best.key) best = { key, date: b.d, at: r.at || null, weight: r.w, fromAppleHealth: r.src === 'ah' };
    }
  }
  if (!best) return null;
  const { key, ...out } = best;
  return out;
}

/** The coach's totals as a portion: `qty` of `unit`, each worth the totals divided by qty. */
function portionFrom(i) {
  // An amount written into the name ("Köfte (2 adet)") is read out of it (core foods.js).
  // The coach's own qty and unit win, unless they only say "1 portion" while the name says more.
  const split = splitPortion(i?.name);
  const given = cleanQty(i?.qty, 0);
  const vague = !given || (given === 1 && (!i?.unit || i.unit === 'portion'));
  if (split) i = { ...i, name: split.name, ...(vague ? { qty: split.qty, unit: split.unit } : {}) };
  const qty = cleanQty(i?.qty, 0);
  if (!qty) return {};
  const each = k => (Number(i?.[k]) || 0) / qty;
  return { name: i.name, qty, unit: cleanUnit(i.unit), per: { kcal: each('kcal'), protein: each('protein'), carbs: each('carbs'), fat: each('fat') } };
}

/** What was eaten on `day`: the food log plus the dietitian's meals ticked as eaten. */
export function intakeOf(S, day) {
  const food = Object.values(S?.foodLog && typeof S.foodLog === 'object' ? S.foodLog : {}).filter(e => e && e.d === day && !e.gone);
  const plan = S?.nutrition?.plan;
  const n = (() => { const w = new Date(day + 'T12:00:00Z').getUTCDay(); return w === 0 ? 7 : w; })();
  const pd = Array.isArray(plan?.days) ? plan.days.find(d => d.day === n) : null;
  const ticked = new Set(list(S?.habitLog?.[day]?.meals));
  const portions = S?.habitLog?.[day]?.portions || {};
  const meals = list(pd?.meals).filter(m => ticked.has(m.slot)).map(m => ({ ...list(plan.recipes).find(r => r.id === m.recipe), servings: Number(portions[m.slot]) > 0 ? Number(portions[m.slot]) : m.servings || 1 })).filter(r => r.name);
  const kcal = Math.round(food.reduce((a, e) => a + (Number(e.kcal) || 0), 0) + meals.reduce((a, r) => a + (Number(r.kcal) || 0) * r.servings, 0));
  return { kcal, items: [...food.map(e => e.name), ...meals.map(r => r.name)].slice(0, 30) };
}

/** Offset of `tz` from UTC at instant `ms`, in minutes. */
function offsetMin(tz, ms) {
  const parts = new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' }).formatToParts(new Date(ms));
  const g = t => Number(parts.find(p => p.type === t).value);
  return (Date.UTC(g('year'), g('month') - 1, g('day'), g('hour'), g('minute')) - Math.floor(ms / 60000) * 60000) / 60000;
}
/** A local "YYYY-MM-DDTHH:MM" in `tz` as a Date, or null. */
export function localToDate(local, tz = 'UTC') {
  const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(String(local || ''));
  if (!m) return null;
  const guess = Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5]);
  try { return new Date(guess - offsetMin(tz, guess - offsetMin(tz, guess) * 60000) * 60000); } catch { return new Date(guess); }
}

/**
 * Runs tool `name` with `args` for user `uid`. `ctx`: { S (state), perms, db, recallFn, now }.
 * → a JSON-able answer (never throws for the person's data; a refusal is an answer too).
 */
export async function runTool(name, args, ctx) {
  const { S, perms } = ctx;
  const unit = S?.unit === 'lb' ? 'lb' : 'kg';
  const tz = tzOf(S, ctx.tz);
  const deny = what => ({ refused: `The person has not allowed you to see their ${what}. Tell them they can allow it in Settings, under AI Settings.` });
  // The plan and the person's own switches, checked again here: a tool from an older turn may name
  // something that is no longer on (coach/core/features.js).
  const needs = toolFeature(name, args);
  if (ctx.features && needs && ctx.features[needs] === false) return { refused: 'This is off for this person, or not in their plan. Tell them plainly, without guessing which.' };
  switch (name) {
    case 'get_overview': {
      const p = cleanNutrition(S?.nutrition?.profile);
      const week = S?.week && typeof S.week === 'object' ? S.week : {};
      const bw = list(S?.bodyweight).filter(b => Number.isFinite(Number(b?.w)));
      return {
        name: ctx.name || null, coach: personaOf(S?.coach?.persona).name, unit, today: today(tz), timeZone: tz,
        trainingDaysPerWeek: Object.values(week).filter(v => (Array.isArray(v) ? v.length : v)).length,
        workoutsLogged: list(S?.workouts).length, goal: S?.coach?.profile?.goal || null,
        ...answersOf(S, perms),
        ...(perms.weight ? {
          weight: bw.length ? { value: Number(bw[bw.length - 1].w), unit, on: bw[bw.length - 1].d } : null,
          goalWeight: Number.isFinite(Number(S?.targetW)) ? Number(S.targetW) : null,
        } : { weight: 'not shared' }),
        ...(perms.health ? {
          sex: p.sex, age: ageOn(p.birthYear, today(tz)), heightCm: p.heightCm, conditions: p.conditions || null,
        } : { health: 'not shared' })
      };
    }
    case 'get_gyms': {
      if (!perms.gyms) return deny('gyms and equipment');
      return {
        active: S?.activeEquipId || null,
        gyms: list(S?.equipProfiles).slice(0, 12).map(g => ({
          id: g.id, name: g.name, kind: g.kind || null, equipment: list(g.equipment).slice(0, 80),
          counts: g.gearQty || {}, bands: g.bands || {}, ankleWeights: g.ankleWeights || null, shared: g.shared?.visibility || (g.shared ? 'joined' : 'private'),
          dumbbells: (g.id === S?.activeEquipId ? S?.dumbbells : g.dumbbells)?.[unit]?.weights || null,
          plates: Object.keys((g.id === S?.activeEquipId ? S?.plates : g.plates)?.[unit] || {}).filter(k => k !== '_ts').map(Number),
        })), unit
      };
    }
    case 'get_plan': {
      if (!perms.training) return deny('training');
      return {
        week: S?.week || {},
        routines: list(S?.routines).slice(0, 14).map(r => ({ id: r.id, name: r.name, exercises: list(r.ex).slice(0, 14).map(e => ({ id: e.id, name: exName(S, e.id), sets: e.sets, reps: e.reps, sec: e.sec, weight: e.weight ?? null })) }))
      };
    }
    case 'get_recent_workouts': {
      if (!perms.training) return deny('training');
      const days = Math.max(1, Math.min(90, Number(args?.days) || 28));
      const from = new Date(Date.now() - days * 86400000).toISOString().slice(0, 10);
      return {
        unit, workouts: list(S?.workouts).filter(w => typeof w?.d === 'string' && w.d >= from).slice(-25).reverse().map(w => ({
          date: w.d, name: w.name || null, minutes: w.end > w.start ? Math.round((w.end - w.start) / 60000) : null, kcalBurned: burnedOf(S, w)?.kcal ?? null,
          exercises: list(w.entries).slice(0, 12).map(en => {
            const done = list(en.sets).filter(s => s?.done && !s.warmup);
            const best = done.reduce((b, s) => ((s.w || 0) * (1 + (s.r || 0) / 30) > (b ? (b.w || 0) * (1 + (b.r || 0) / 30) : -1) ? s : b), null);
            return { name: exName(S, en.id), sets: done.length, best: best ? { weight: best.w ?? null, reps: best.r ?? null, sec: best.sec ?? null } : null };
          })
        }))
      };
    }
    case 'get_day_log': {
      const to = isDay(args?.to) ? args.to : today(tz);
      let from = isDay(args?.from) && args.from <= to ? args.from : addDays(to, -13);
      if (from < addDays(to, -61)) from = addDays(to, -61);
      // The answer has to fit what a tool may say (agent.js cuts at 12,000 characters, and half a
      // JSON document is worse than a shorter one): the single sets go first, then the oldest days.
      const build = brief => {
      const days = new Map();
      const day = d => { if (!days.has(d)) days.set(d, { date: d }); return days.get(d); };
      const inRange = d => typeof d === 'string' && d >= from && d <= to;
      if (perms.training) for (const w of list(S?.workouts)) {
        if (!inRange(w?.d)) continue;
        const burned = burnedOf(S, w);
        const t = (day(w.d).training ||= { kcalBurned: 0, minutes: 0, workouts: [] });
        const minutes = w.end > w.start ? Math.round((w.end - w.start) / 60000) : null;
        t.kcalBurned += burned?.kcal || 0; t.minutes += minutes || 0;
        t.workouts.push({
          name: w.name || null, minutes, kcalBurned: burned?.kcal ?? null, ...(w.gym?.name ? { gym: w.gym.name } : {}),
          exercises: list(w.entries).slice(0, 14).map((en, i) => ({ name: exName(S, en.id), ...(brief ? { sets: list(en.sets).filter(s => s?.done || s?.sides).length } : { sets: setsLine(en) }), ...(burned?.ex?.[i] != null ? { kcal: burned.ex[i] } : {}) })).filter(e => e.sets)
        });
      }
      if (perms.nutrition) {
        const food = Object.values(S?.foodLog && typeof S.foodLog === 'object' ? S.foodLog : {}).filter(e => e && !e.gone && inRange(e.d));
        const logged = new Set(food.map(e => e.d));
        for (const [d, h] of Object.entries(S?.habitLog && typeof S.habitLog === 'object' ? S.habitLog : {})) if (inRange(d) && h && (list(h.meals).length || Number(h.water) > 0 || h.drinks)) logged.add(d);
        for (const d of logged) {
          const own = food.filter(e => e.d === d);
          const sum = k => Math.round(own.reduce((a, e) => a + (Number(e[k]) || 0), 0));
          const eaten = intakeOf(S, d);
          const h = S?.habitLog?.[d] || {};
          if (eaten.kcal > 0 || own.length) day(d).food = { kcal: eaten.kcal, protein: sum('protein'), carbs: sum('carbs'), fat: sum('fat'), target: Number(h.kcalTarget) > 0 ? Math.round(h.kcalTarget) : null, ...(brief ? { items: eaten.items.length } : { items: eaten.items.slice(0, 20) }) };
          const water = (Number(h.water) || 0) + drinksMlOf(h.drinks);
          if (water > 0) day(d).waterMl = Math.round(water);
        }
      }
      if (perms.weight) for (const b of list(S?.bodyweight)) if (inRange(b?.d) && Number(b.w) > 0) day(b.d).weight = Number(b.w);
      const out = [...days.values()].filter(d => d.training || d.food || d.waterMl || d.weight != null).sort((a, b) => (a.date < b.date ? -1 : 1));
      // Eaten minus burned by training, where both are known for the day.
      for (const d of out) if (d.food && d.training) d.eatenMinusTraining = d.food.kcal - d.training.kcalBurned;
      const trained = out.filter(d => d.training), ate = out.filter(d => d.food);
      return {
        from, to, unit, days: out,
        totals: {
          workouts: trained.reduce((a, d) => a + d.training.workouts.length, 0), trainingDays: trained.length,
          kcalBurnedTraining: trained.reduce((a, d) => a + d.training.kcalBurned, 0),
          daysWithFood: ate.length, kcalEatenPerLoggedDay: ate.length ? Math.round(ate.reduce((a, d) => a + d.food.kcal, 0) / ate.length) : null
        },
        note: 'kcalBurned is an estimate of the training itself (about ±25%), not the whole day. macros are of the food log; meals ticked off the dietitian\'s week count in kcal only.',
        ...(perms.training ? {} : { training: 'not shared' }), ...(perms.nutrition ? {} : { food: 'not shared' }), ...(perms.weight ? {} : { weight: 'not shared' })
      };
      };
      const fits = r => JSON.stringify(r).length <= DAY_LOG_MAX;
      let r = build(from < addDays(to, -13));
      if (!fits(r)) r = build(true);
      while (!fits(r) && r.days.length > 1) { r.days.shift(); r.from = r.days[0].date; r.cut = 'older days left out to keep this short: ask again for an earlier range'; }
      return r;
    }
    case 'get_body': {
      if (!perms.weight) return deny('body weight and measurements');
      return {
        unit, latest: newestWeighIn(S), weights: list(S?.bodyweight).slice(-40).map(b => ({ date: b.d, weight: b.w })),
        measurements: list(S?.measurements).slice(-3)
      };
    }
    case 'search_exercises': {
      const words = String(args.query || '').toLowerCase().split(/\s+/).filter(w => w.length > 1).slice(0, 6);
      if (!words.length) return { error: 'say what to look for' };
      const max = Math.max(1, Math.min(25, Number(args.limit) || 12));
      const scored = [];
      for (const e of offeredLibrary()) {      // only what the app offers (gmygym: exercises with a 3D movement)
        const name = String(e.n || '').toLowerCase(), rest = [e.bp, e.tg, e.eq, e.cat].join(' ').toLowerCase();
        if (!words.every(w => name.includes(w) || rest.includes(w))) continue;
        scored.push([words.filter(w => name.includes(w)).length, e]);
      }
      scored.sort((a, b) => b[0] - a[0] || String(a[1].n).length - String(b[1].n).length);
      return { found: scored.length, exercises: scored.slice(0, max).map(([, e]) => ({ id: e.id, name: e.n, bodyPart: e.bp, target: e.tg, equipment: e.eq, type: e.cat })) };
    }
    case 'get_coach_history': {
      if (!perms.training) return deny('training');
      const st = ctx.coachStatus ? ctx.coachStatus(ctx.uid) : null;
      const brief = p => (p ? { kind: p.kind, name: p.name || p.bundle?.name || null, summary: p.summary || p.reading || p.bundle?.summary || null } : null);
      return {
        running: st?.job ? { kind: st.job.kind, state: st.job.state } : null,
        waitingForApproval: brief(st?.pending),
        past: list(S?.coach?.log).slice(-12).map(e => ({ at: e.at || e.createdAt || null, kind: e.kind, outcome: e.outcome || e.decision || null, name: e.name || e.bundle?.name || null, summary: e.summary || e.reading || e.bundle?.summary || null })),
        ...(perms.health && S?.coach?.profile ? { intakeAnswers: S.coach.profile } : {})
      };
    }
    case 'log_meal': {
      if (!perms.nutrition) return deny('nutrition');
      if (!ctx.cards) return { error: 'meals cannot be recorded on this server' };
      if (!allows(ctx.access, 'nutrition', 'suggest')) return { refused: 'Nutrition is read only in AI Coach settings. Tell them they can allow it there.' };
      const now = ctx.now || Date.now(), day = today(tz);
      const date = isDay(args.date) ? args.date : day;
      if (date > day || date < addDays(day, -14)) return { error: 'a meal can be recorded for today or the last 14 days' };
      if (args.action === 'undo') {
        const r = await ctx.cards.undoDay(ctx.uid, date, args.slot);
        if (r.error) return { error: r.error };
        ctx.S = ctx.readState?.(ctx.uid) || ctx.S;
        return { ok: true, undone: true, mealNow: r.mealNow, eatenThatDay: intakeOf(ctx.S, date) };
      }
      const items = args.action === 'ate_instead' ? list(args.items).slice(0, 12).map(i => cleanFood({ ...i, ...portionFrom(i), d: date, slot: args.slot, src: ctx.hadPhoto ? 'photo' : 'coach' }, now)).filter(Boolean) : [];
      let r;
      try { r = await ctx.cards.recordDay({ uid: ctx.uid, coach: ctx.coach, conversationId: ctx.conversationId, summary: str80(args.summary), date, slot: args.slot, action: args.action, items }); }
      catch (e) { if (e.dayLog) return { error: e.message }; throw e; }
      ctx.cardIds?.push(r.card.id);
      ctx.S = r.state;
      const p = cleanNutrition(r.state?.nutrition?.profile);
      const allergen = items.map(i => allergenIn(i, p.allergies)).find(Boolean);
      return { ok: true, date, recorded: args.action, eatenThatDay: intakeOf(r.state, date), ...(allergen ? { warning: `They recorded food containing "${allergen}", a declared allergy. Ask if they are all right, and tell them to get medical help if they have symptoms.` } : {}) };
    }
    case 'change_diet': {
      if (!perms.nutrition) return deny('nutrition');
      if (!ctx.cards) return { error: 'nutrition cannot be changed on this server' };
      if (!allows(ctx.access, 'nutrition', 'suggest')) return { refused: 'They set the diet plan to read only in AI Coach settings. Tell them what you would change, and that they can allow it there.' };
      const exercisePrefs = list(args.changes).some(c => c?.op === 'set_preferences' && (c.exerciseLikes != null || c.exerciseDislikes != null));
      if (exercisePrefs && !allows(ctx.access, 'training', 'suggest')) return { refused: 'Training is read only in AI Coach settings, so exercise likes and dislikes cannot be changed.' };
      const check = applyDietOps(nutritionOf(S), args.changes);
      if (check.errors) return { error: 'nothing was changed', problems: check.errors };
      const apply = allows(ctx.access, 'nutrition', 'full') && !check.mustAsk;
      const r = await ctx.cards.proposeDiet({ uid: ctx.uid, coach: ctx.coach, conversationId: ctx.conversationId, summary: args.summary || 'Nutrition update', ops: args.changes, did: check.did, apply });
      if (r.errors) return { error: 'nothing was changed', problems: r.errors };
      ctx.cardIds?.push(r.card.id);
      if (apply) ctx.S = ctx.readState?.(ctx.uid) || ctx.S;
      return { ok: true, applied: apply, card: r.card.id, ...(check.warnings.length ? { warning: 'These dishes on the menu contain a declared allergen. Replace them with another change_diet: ' + check.warnings.join('; ') } : {}),
        note: apply ? 'Done, with a Revert button on the card in this chat.' : 'Nothing has changed yet: a card with Accept and Reject is in this chat. Ask them to choose.' };
    }
    case 'get_about_me': {
      if (!perms.life) return deny('About me profile');
      const { surprises, ...about } = aboutOf(S);
      return { ...about, surprisesWanted: surprises !== 'off' };
    }
    case 'get_calendar': {
      if (!perms.life) return deny('day calendar');
      const from = isDay(args?.from) ? args.from : today(tz);
      const last = addDays(from, 30);
      const to = isDay(args?.to) && args.to >= from ? (args.to > last ? last : args.to) : addDays(from, 6);
      return { from, to, days: dayItemsBetween(S, from, to).map(x => ({ date: x.date, items: x.items.map(({ _ts, ...e }) => e) })) };
    }
    case 'change_life': {
      if (!perms.life) return deny('About me profile and day calendar');
      if (!ctx.cards) return { error: 'this cannot be changed on this server' };
      if (!allows(ctx.access, 'life', 'suggest')) return { refused: 'They set About me and the calendar to read only in AI Settings. Tell them what you would add, and that they can allow it there.' };
      const check = applyLifeOps(JSON.parse(JSON.stringify({ aboutMe: S?.aboutMe || {}, dayItems: S?.dayItems || {} })), args?.changes, { coach: ctx.coach, now: ctx.now || Date.now() });
      if (check.errors) return { error: 'nothing was changed', problems: check.errors };
      const apply = allows(ctx.access, 'life', 'full');
      const r = await ctx.cards.proposeLife({ uid: ctx.uid, coach: ctx.coach, conversationId: ctx.conversationId, summary: args.summary || 'About me and calendar', ops: args.changes, did: check.did, apply });
      if (r.errors) return { error: 'nothing was changed', problems: r.errors };
      ctx.cardIds?.push(r.card.id);
      if (apply) ctx.S = ctx.readState?.(ctx.uid) || ctx.S;
      return { ok: true, applied: apply, card: r.card.id, note: apply ? 'Done, with a Revert button on the card in this chat.' : 'Nothing has changed yet: a card with Accept and Reject is in this chat.' };
    }
    case 'web_search': {
      if (!ctx.webSearch) return { error: 'web search is not available on this server' };
      const why = searchRefusal(args?.query);
      if (why) return { refused: why + '. Write a general search and try again.' };
      return ctx.webSearch(String(args.query).trim());
    }
    case 'get_sleep_plan': {
      const local = new Intl.DateTimeFormat('en-GB', { timeZone: tz, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(new Date(ctx.now || Date.now()));
      const n = nextNight(S, today(tz), local), set = sleepSettings(S);
      return { wakeDate: n.wakeDate, wakeAt: n.wake, wakeSetFor: n.from, goToSleepDate: n.bedDate, goToSleepAt: n.bed, sleepGoalHours: n.hours, windDownAt: n.wind, remindersOn: set.on };
    }
    case 'set_wake_time': {
      if (ctx.access && !allows(ctx.access, 'reminders', 'full')) return { refused: 'Reminders are read only in AI Settings.' };
      if (!ctx.patchState) return { error: 'this cannot be saved on this server' };
      const day = today(tz);
      if (!isDay(args?.date) || args.date < day || args.date > shiftDay(day, 30)) return { error: 'date must be a day from today up to 30 days ahead' };
      if (args.time != null && !/^([01]\d|2[0-3]):[0-5]\d$/.test(args.time)) return { error: 'time must be HH:MM' };
      ctx.S = ctx.patchState(ctx.uid, s => { setWakeOn(s, args.date, args.time ?? null, ctx.now || Date.now()); });
      const n = nightBefore(ctx.S, args.date);
      return { ok: true, wakeDate: n.wakeDate, wakeAt: n.wake, goToSleepDate: n.bedDate, goToSleepAt: n.bed, sleepGoalHours: n.hours, remindersOn: sleepSettings(ctx.S).on };
    }
    case 'read_menu': {
      if (!ctx.readMenu) return { error: 'menus cannot be read on this server' };
      if (!/^https?:\/\//i.test(String(args?.url || ''))) return { error: 'a full http(s) link is needed' };
      try {
        const r = await ctx.readMenu(String(args.url), args.meal || null);
        return { restaurant: r.restaurant, meal: r.slot, plannedDish: r.planned?.name || null, mealBudget: r.budget, dishesRead: r.dishes.length,
          picks: r.picks.map(p => ({ name: p.dish.name, price: p.dish.price, kcalEstimate: p.dish.kcal, proteinEstimate: p.dish.protein, why: p.why, askKitchen: p.ask })),
          leftOut: r.excluded.slice(0, 12), note: 'Calories are estimates from the menu. Allergens must be confirmed with the staff.' };
      } catch (e) { return { error: e.code === 'no-dishes' ? 'no dishes could be read from that link; ask for a photo of the menu instead' : 'the menu could not be opened: ' + String(e.message).slice(0, 120) }; }
    }
    case 'create_pdf': {
      if (!ctx.saveDocument) return { error: 'documents are not available on this server' };
      const made = await makeCoachPdf({ title: args.title, subtitle: args.subtitle, blocks: args.blocks, coachName: personaOf(ctx.coach).name, lang: S?.lang, tz, now: ctx.now });
      if (made.error) return { error: made.error };
      const file = await ctx.saveDocument(ctx.uid, { name: made.name, bytes: made.bytes, mime: 'application/pdf', source: 'ai' });
      ctx.files?.push(file);
      return { ok: true, file: file.name, note: 'The PDF is attached to your reply in this chat.' };
    }
    case 'get_plan_history': {
      if (!perms.training) return deny('training');
      await commitPlan(ctx.db, ctx.uid, S, { coach: 'you', action: 'edit' });
      await commitPlan(ctx.db, ctx.uid, S, { coach: 'you', action: 'edit', domain: 'nutrition' });
      return { versions: await listVersions(ctx.db, ctx.uid, 25, perms.nutrition ? null : 'training') };
    }
    case 'get_cards': {
      if (!perms.training) return deny('training');
      return { cards: (await ctx.cards.openCards(ctx.uid)).filter(c => perms.nutrition || c.area !== 'nutrition').map(({ options, ...c }) => c) };
    }
    case 'change_plan': {
      if (!perms.training) return deny('training');
      if (!ctx.cards) return { error: 'the plan cannot be changed on this server' };
      if (!allows(ctx.access, 'training', 'suggest')) return { refused: 'They set training to read only in AI Coach settings. Tell them what you would change, and that they can allow it there.' };
      const check = applyOps(planOf(S), args.changes, { nameOf: id => exName(S, id) });
      if (check.errors) return { error: 'nothing was changed', problems: check.errors };
      const apply = allows(ctx.access, 'training', 'full');
      const r = await ctx.cards.proposeOps({ uid: ctx.uid, coach: ctx.coach, conversationId: ctx.conversationId, summary: args.summary || check.did.join('; '), ops: args.changes, did: check.did, apply });
      if (r.errors) return { error: 'nothing was changed', problems: r.errors };
      ctx.cardIds?.push(r.card.id);
      if (apply) ctx.S = ctx.readState?.(ctx.uid) || ctx.S;
      return apply ? { ok: true, applied: true, card: r.card.id, note: 'Done, with a Revert button on the card in this chat.' }
        : { ok: true, applied: false, card: r.card.id, note: 'Nothing has changed yet: a card with Accept and Reject is in this chat. Ask them to choose.' };
    }
    case 'decide_card': {
      if (!ctx.cards) return { error: 'not available' };
      const c = (await ctx.cards.openCards(ctx.uid)).find(x => x.id === Number(args.card));
      if (!c) return { error: 'no such card' };
      if (!allows(ctx.access, c.area, 'suggest')) return { refused: 'That area is read only in AI Coach settings.' };
      if (c.kind !== 'ops' && c.kind !== 'diet-ops' && args.decision === 'accept') return { error: 'A whole plan or week is accepted with the button on its card. Ask them to tap Accept.' };
      const r = await ctx.cards.decide(ctx.uid, c.id, args.decision, { by: ctx.coach });
      if (r.error) return { error: r.error };
      ctx.S = ctx.readState?.(ctx.uid) || ctx.S;
      return { ok: true, card: c.id, status: r.card.status, ...(r.mealNow ? { mealNow: r.mealNow } : {}), ...(r.partly ? { note: 'Part of it had been changed since, so that part stayed.' } : {}) };
    }
    case 'restore_plan_version': {
      const domain = args.area === 'diet' ? 'nutrition' : 'training';
      if (!perms[domain]) return deny(domain);
      if (!ctx.cards) return { error: 'the plan cannot be changed on this server' };
      if (!allows(ctx.access, domain, 'suggest')) return { refused: 'That area is read only in AI Coach settings.' };
      await commitPlan(ctx.db, ctx.uid, S, { coach: 'you', action: 'edit', domain });
      const head = await headVersion(ctx.db, ctx.uid, domain);
      if (!head) return { error: 'there are no saved versions yet' };
      const r = await ctx.cards.restore({ uid: ctx.uid, coach: ctx.coach, conversationId: ctx.conversationId, domain, version: Number.isInteger(args.version) ? args.version : head.seq - 1 });
      if (r.error) return { error: r.error };
      ctx.cardIds?.push(r.card.id);
      ctx.S = ctx.readState?.(ctx.uid) || ctx.S;
      return { ok: true, version: r.version };
    }
    case 'cancel_waiting_plan': {
      if (!perms.training) return deny('training');
      if (Number.isInteger(args.card) && ctx.cards) {
        const r = await ctx.cards.decide(ctx.uid, args.card, 'reject');
        return r.error ? { error: r.error } : { ok: true, cancelled: args.card };
      }
      if (!ctx.cancelWaiting) return { error: 'cards cannot be cancelled from here' };
      return ctx.cancelWaiting(ctx.uid);
    }
    case 'start_coach_job': {
      const kind = args.kind === 'meals' ? 'diet' : args.kind === 'plan' ? 'create' : args.kind === 'review' ? 'review' : null;
      if (!kind) return { error: 'kind must be plan, review or meals' };
      if (kind === 'diet' ? !perms.nutrition : !perms.training) return deny(kind === 'diet' ? 'nutrition' : 'training');
      if (!allows(ctx.access, kind === 'diet' ? 'nutrition' : 'training', 'suggest')) return { refused: 'That area is read only in AI Coach settings. Tell them they can allow it there.' };
      if (!ctx.startCoachJob) return { error: 'plans cannot be started from here' };
      return ctx.startCoachJob(ctx.uid, kind, String(args.request || '').slice(0, 1000), S, ctx.coach, ctx.conversationId);
    }
    case 'get_health_records': {
      if (!perms.appleHealth) return deny('Apple Health records');
      const to = /^\d{4}-\d{2}-\d{2}$/.test(args.to || '') ? args.to : today(tz);
      const from = /^\d{4}-\d{2}-\d{2}$/.test(args.from || '') ? args.from : new Date(Date.parse(to) - 13 * 864e5).toISOString().slice(0, 10);
      const pick = list(args.metrics).filter(m => HEALTH_METRICS.includes(m));
      const keep = pick.length ? pick : HEALTH_METRICS;
      const rows = (await readHealthDays(ctx.db, ctx.uid, from, to)).map(r => ({ day: r.day, ...Object.fromEntries(keep.filter(k => k in r).map(k => [k, r[k]])) }));
      if (!rows.length) return { from, to, days: 0, note: 'Nothing from Apple Health for these days. It may not have synced yet, or Apple Health has no such data.' };
      return { from, to, daysWithData: rows.length, summary: summarizeHealth(rows, keep), ...(rows.length <= 31 ? { daily: rows } : { weekly: weeklyHealth(rows) }) };
    }
    case 'calculate_body_numbers': {
      if (!perms.weight && !perms.appleHealth && !Number.isFinite(args.weightKg)) return deny('body weight');
      const p = cleanNutrition(S?.nutrition?.profile);
      const fromLog = perms.weight ? list(S?.bodyweight).filter(b => b?.d && Number(b.w) > 0).map(b => ({ day: String(b.d).slice(0, 10), kg: toKg(Number(b.w), unit) })) : [];
      const fromHealth = perms.appleHealth ? (await readHealthDays(ctx.db, ctx.uid, new Date(ctx.now - 120 * 864e5).toISOString().slice(0, 10), today(tz))).filter(r => r.weightKg).map(r => ({ day: r.day, kg: r.weightKg })) : [];
      const byDay = new Map([...fromHealth, ...fromLog].map(x => [x.day, x]));       // what they logged here wins on a day with both
      const series = [...byDay.values()].sort((a, b) => a.day.localeCompare(b.day));
      const newest = perms.weight ? newestWeighIn(S) : null;
      const kg = Number.isFinite(args.weightKg) ? args.weightKg : newest ? toKg(Number(newest.weight), unit) : series.at(-1)?.kg;
      const cm = Number.isFinite(args.heightCm) ? args.heightCm : perms.health ? p.heightCm : null;
      const age = perms.health ? ageOn(p.birthYear, today(tz)) : null;
      const sex = perms.health ? p.sex : null;
      const target = perms.health && kg && cm && age != null ? dailyTargets({ sex, kg, cm, age, activity: p.activity, goal: p.goal }) : null;
      const factor = target ? target.tdee / target.rest : null;
      if (!kg) return { note: 'No body weight on record yet. Ask them for it.' };
      return { usedWeightKg: Math.round(kg * 10) / 10, weighedOn: newest?.date || series.at(-1)?.day || null, usedHeightCm: cm || null,
        ...bodyNumbers({ kg, cm, age, sex, activityFactor: factor, restingEnergy, series }),
        ...(!cm ? { missing: 'height: it needs the health permission, or ask them' } : {}) };
    }
    case 'get_nutrition': {
      if (!perms.nutrition) return deny('nutrition');
      const p = cleanNutrition(S?.nutrition?.profile);
      const bw = list(S?.bodyweight).filter(b => Number.isFinite(Number(b?.w)));
      const kg = bw.length ? toKg(Number(bw[bw.length - 1].w), unit) : null;
      const plan = S?.nutrition?.plan;
      return {
        targets: kg ? withWaterTarget(S, dailyTargets({ sex: p.sex, kg, cm: p.heightCm, age: ageOn(p.birthYear, today(tz)), activity: p.activity, goal: p.goal })) : null,
        diet: p.diet, allergies: p.allergies, today: S?.habitLog?.[today(tz)] || null, eatenToday: intakeOf(S, today(tz)),
        todayMenu: (m => (m ? { goal: m.goal, eaten: m.eaten, lastMealAt: m.lastMeal, wakeWaterDone: m.wake.done, replanned: m.replanned, changes: m.changes,
          meals: m.meals.map(x => ({ slot: x.slot, at: x.at, movedFrom: x.movedFrom, dish: x.recipe.name, portion: x.portion, state: x.cancelled ? 'cancelled' : x.past ? 'past, not marked' : x.state, cancelledBecause: x.cancelled, plannedServings: x.planned, servingsNow: x.servings, plus: x.addon ? { name: x.addon.name, portion: x.addon.portion, servings: x.addon.servings } : null, kcal: x.kcal, protein: x.protein })),
          note: 'The app replans the rest of the day by itself from the time, what was eaten and what was skipped: these changes are already made. Explain them in everyday measures; do not edit the menu for one day.' } : null))(dayMenu(S, today(tz), { now: new Intl.DateTimeFormat('en-GB', { timeZone: tz, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(new Date(ctx.now || Date.now())) })),
        caffeineToday: { mg: caffeineOf(S?.habitLog?.[today(tz)]?.drinks), fluidMl: drinksMlOf(S?.habitLog?.[today(tz)]?.drinks), limitMg: 400 },
        waterToday: { glassesMl: Number(S?.habitLog?.[today(tz)]?.water) || 0, drinksMl: drinksMlOf(S?.habitLog?.[today(tz)]?.drinks), note: 'coffee, tea and other drinks count towards the water target; training adds about 0.5 l per hour' },
        preferences: { dislikes: p.dislikes, likes: p.likes, mealsPerDay: p.mealsPerDay, cookMin: p.cookMin, budget: p.budget, ...(perms.health ? { conditions: p.conditions } : {}) },
        mealsToday: (() => {
          const d = today(tz), log = S?.habitLog?.[d] || {};
          const food = Object.values(S?.foodLog && typeof S.foodLog === 'object' ? S.foodLog : {}).filter(e => e && e.d === d && !e.gone);
          return MEAL_SLOTS.map(slot => ({ slot, planned: plannedMeal(S, d, slot)?.name || null, state: list(log.meals).includes(slot) ? 'eaten' : list(log.skipped).includes(slot) ? 'skipped' : 'open', instead: food.filter(e => e.slot === slot).map(e => ({ name: e.name, kcal: e.kcal })) })).filter(x => x.planned || x.instead.length);
        })(),
        waterTarget: S?.nutrition?.water?.mode === 'manual' ? { mode: 'set', ml: S.nutrition.water.ml } : { mode: 'automatic' },
        todayIs: (d => (d === 0 ? 7 : d))(new Date(today(tz) + 'T12:00:00Z').getUTCDay()),
        week: plan ? { name: plan.name, days: list(plan.days).map(d => ({ day: d.day, kcal: d.kcal, meals: list(d.meals).map(m => ({ slot: m.slot, recipe: m.recipe, servings: m.servings, dish: list(plan.recipes).find(r => r.id === m.recipe)?.name })) })),
          recipes: list(plan.recipes).map(r => ({ id: r.id, name: r.name, kcal: r.kcal, protein: r.protein, carbs: r.carbs, fat: r.fat, ingredients: list(r.ingredients).slice(0, 10).map(i => i.item) })) } : null
      };
    }
    case 'log_food': {
      if (!perms.nutrition) return deny('nutrition');
      if (ctx.access && !allows(ctx.access, 'nutrition', 'suggest')) return { refused: 'Nutrition is read only in AI Coach settings.' };
      if (!ctx.patchState) return { error: 'the food log cannot be written on this server' };
      const day = /^\d{4}-\d{2}-\d{2}$/.test(args?.date || '') ? args.date : today(tz);
      const items = list(args?.items).slice(0, 12).map(i => cleanFood({ ...i, ...portionFrom(i), d: day, src: ctx.hadPhoto ? 'photo' : 'coach' }, ctx.now || Date.now())).filter(Boolean);
      if (!items.length) return { error: 'nothing to record: every item needs a name and kcal' };
      const at = Date.now();
      const p = cleanNutrition(S?.nutrition?.profile);
      const bw = list(S?.bodyweight).filter(b => Number.isFinite(Number(b?.w)));
      const kg = bw.length ? toKg(Number(bw[bw.length - 1].w), unit) : null;
      const target = kg ? dailyTargets({ sex: p.sex, kg, cm: p.heightCm, age: ageOn(p.birthYear, day), activity: p.activity, goal: p.goal })?.kcal : null;
      const next = ctx.patchState(ctx.uid, s => {
        s.foodLog = s.foodLog && typeof s.foodLog === 'object' && !Array.isArray(s.foodLog) ? s.foodLog : {};
        items.forEach((it, k) => { s.foodLog['f' + crypto.randomBytes(5).toString('hex')] = { ...it, at: at + k, _ts: at + k }; });
        s.habitLog = s.habitLog && typeof s.habitLog === 'object' ? s.habitLog : {};
        if (target && !(Number(s.habitLog[day]?.kcalTarget) > 0)) s.habitLog[day] = { water: 0, meals: [], ...(s.habitLog[day] || {}), kcalTarget: Math.round(target), _ts: at };
      });
      ctx.S = next;
      return { ok: true, date: day, logged: items.map(i => ({ name: i.name, kcal: i.kcal })), eatenToday: intakeOf(next, day), target: next.habitLog?.[day]?.kcalTarget || target || null };
    }
    case 'log_drink': {
      if (!perms.nutrition) return deny('nutrition');
      if (ctx.access && !allows(ctx.access, 'nutrition', 'suggest')) return { refused: 'Nutrition is read only in AI Coach settings.' };
      if (!ctx.patchState) return { error: 'the log cannot be written on this server' };
      const day = /^\d{4}-\d{2}-\d{2}$/.test(args?.date || '') ? args.date : today(tz);
      const had = list(args?.drinks).filter(x => Number(x?.count) > 0);
      const add = had.filter(x => Object.hasOwn(DRINKS, x.kind));
      // Models also send water as a drink of its own: counted as glasses, unless waterMl says how much.
      const asked = Number(args?.waterMl) > 0 ? Number(args.waterMl) : had.filter(x => x.kind === 'water').reduce((a, x) => a + Number(x.count) * GLASS_ML, 0);
      const waterMl = Math.round(Math.min(10000, asked));
      if (!add.length && !(waterMl > 0)) return { error: 'give waterMl for water, or drinks with a kind from ' + Object.keys(DRINKS).join(', ') };
      const next = ctx.patchState(ctx.uid, s => {
        s.habitLog = s.habitLog && typeof s.habitLog === 'object' ? s.habitLog : {};
        const was = s.habitLog[day] && typeof s.habitLog[day] === 'object' ? s.habitLog[day] : { water: 0, meals: [] };
        const d = { ...cleanDrinks(was.drinks) };
        for (const x of add) d[x.kind] = (d[x.kind] || 0) + Math.round(Number(x.count));
        s.habitLog[day] = { ...was, water: Math.min(10000, Math.max(0, Number(was.water) || 0) + waterMl), ...(add.length ? { drinks: cleanDrinks(d) } : {}), _ts: Date.now() };
      });
      ctx.S = next;
      const mg = caffeineOf(next.habitLog[day].drinks);
      const h = next.habitLog[day], fromDrinks = drinksMlOf(h.drinks);
      return { ok: true, date: day, ...(waterMl ? { addedWaterMl: waterMl } : {}), waterMl: h.water, drinks: cleanDrinks(h.drinks), caffeineMg: mg, countedAsWaterMl: fromDrinks, waterTodayMl: h.water + fromDrinks, overLimit: mg > 400 };
    }
    case 'exercise_numbers': {
      const hits = findExercises(args?.exercise, LIBRARY, 4);
      const ex = hits[0] ? describe(hits[0]) : null;
      if (!ex) return { error: 'no exercise in the library matches "' + String(args?.exercise || '').slice(0, 80) + '"' };
      const p = cleanNutrition(S?.nutrition?.profile);
      const bw = list(S?.bodyweight).filter(b => Number(b?.w) > 0);
      const own = perms.weight && bw.length ? Number(bw[bw.length - 1].w) : Number(args?.bodyWeight) > 0 ? Number(args.bodyWeight) : null;
      const bodyKg = own ? toKg(own, unit) : null;
      // The active gym's sizes live at the top of the state (get_gyms above reads them the same way).
      const gym = {
        dumbbells: S?.dumbbells?.none?.on ? [] : S?.dumbbells?.[unit]?.weights,
        plates: Object.keys((S?.plates?.[unit]) || {}).filter(k => k !== '_ts' && Number(S.plates[unit][k]) > 0).map(Number),
      };
      // Their own best set of the last 90 days, as an estimated one-rep max (Epley), when they have one.
      const from = new Date(Date.now() - 90 * 86400000).toISOString().slice(0, 10);
      let e1rm = null;
      for (const w of list(S?.workouts)) if (typeof w?.d === 'string' && w.d >= from) for (const en of list(w.entries)) if (en?.id === ex.id) for (const s of list(en.sets)) {
        if (s?.done && !s.warmup && s.w > 0 && s.r > 0 && s.r <= 15) e1rm = Math.max(e1rm || 0, s.w * (1 + s.r / 30));
      }
      const opts = { bodyKg, unit, sex: perms.health ? p.sex : null, experience: S?.coach?.profile?.experience, gym, e1rm, reps: args?.reps };
      const start = startingLoad(hits[0], opts);
      const kcal = bodyKg ? exerciseKcal(hits[0], { ...opts, sets: args?.sets, reps: args?.reps, sec: args?.seconds, min: args?.minutes, weight: args?.weight ?? start?.weight, watts: args?.watts ?? start?.watts, speed: args?.speed }) : null;
      return {
        exercise: ex.name, id: ex.id, kind: ex.kind, load: ex.load, unit,
        start: start ? { ...start, from: e1rm ? 'their own logged sets' : bodyKg ? 'their body weight' : 'no body weight known' } : null,
        calories: kcal ? { ...kcal, note: 'an estimate, about ±25%' } : { missing: perms.weight ? 'no weigh-in logged yet' : 'body weight is not shared: ask their weight, or tell them they can share it in Settings, under Share with AI' },
        ...(hits.length > 1 ? { otherMatches: hits.slice(1).map(h => h.n) } : {})
      };
    }
    case 'exercise_feedback': {
      if (!perms.feedback) return deny('ratings and comments on exercises');
      const fb = S?.exFeedback && typeof S.exFeedback === 'object' ? S.exFeedback : {};
      return {
        feedback: Object.entries(fb).filter(([, v]) => v && !v.gone && (v.v === 1 || v.v === -1 || v.c))
          .sort((a, b) => (b[1]._ts || 0) - (a[1]._ts || 0)).slice(0, 60)
          .map(([id, v]) => ({ exercise: exName(S, id), id, rating: v.v === 1 ? 'up' : v.v === -1 ? 'down' : null, comment: v.c || null, ...(v.on === '3d' ? { about: 'the 3D animation' } : {}) }))
      };
    }
    case 'search_memory': {
      const hits = ctx.recallFn ? await ctx.recallFn(String(args?.query || '')) : [];
      return { results: hits.map(h => ({ when: h.created_at, who: h.role, text: h.text.slice(0, 400) })) };
    }
    case 'set_reminder': {
      if (ctx.access && !allows(ctx.access, 'reminders', 'full')) return { refused: 'Reminders are read only in AI Coach settings.' };
      const due = localToDate(args?.at, tz);
      if (!due || !Number.isFinite(due.getTime())) return { error: 'at must be YYYY-MM-DDTHH:MM in the person\'s local time' };
      if (due.getTime() < (ctx.now || Date.now()) - 60000) return { error: 'that time has passed' };
      const repeat = ['daily', 'weekly'].includes(args?.repeat) ? args.repeat : null;
      const r = await ctx.db.query('insert into agent_reminders (uid, text, due_at, repeat) values ($1, $2, $3, $4) returning id', [ctx.uid, String(args.text || '').slice(0, 300), due.toISOString(), repeat]);
      return { ok: true, id: Number(r.rows[0].id), at: args.at, timeZone: tz, repeat: repeat || 'none' };
    }
    case 'list_reminders': {
      const r = await ctx.db.query('select id, text, due_at, repeat from agent_reminders where uid = $1 and sent_at is null and not cancelled order by due_at limit 20', [ctx.uid]);
      return { timeZone: tz, reminders: r.rows.map(x => ({ id: Number(x.id), text: x.text, at: new Date(x.due_at).toISOString(), repeat: x.repeat || 'none' })) };
    }
    case 'cancel_reminder': {
      if (ctx.access && !allows(ctx.access, 'reminders', 'full')) return { refused: 'Reminders are read only in AI Coach settings.' };
      const r = await ctx.db.query('update agent_reminders set cancelled = true where uid = $1 and id = $2 and sent_at is null', [ctx.uid, Number(args?.id)]);
      return { ok: r.rowCount > 0 };
    }
    default: return { error: 'unknown tool ' + name };
  }
}
