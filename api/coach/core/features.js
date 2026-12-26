// What the coach can do, as switches (docs/dev/BILLING.md, "Coach features"). Shared by the server,
// which enforces them, and the apps, which show them. Three layers, and all must agree:
//   plan     the admin sets which features each plan includes (billing_plans.rights.features)
//   person   anyone can turn off what their plan includes (S.coachOff, one stamped entry per feature)
//   parent   a feature that works through the chat is off while the chat is off
// An admin's account has every feature, whatever its plan.

const isMap = v => !!v && typeof v === 'object' && !Array.isArray(v);

// `ai`: spends the AI provider, so a plan without AI never has it. `needs`: works through that feature.
export const FEATURES = Object.freeze([
  { id: 'chat', ai: true },
  { id: 'photos', ai: true, needs: 'chat' },
  { id: 'food_log', ai: true, needs: 'chat' },
  { id: 'reminders', ai: true, needs: 'chat' },
  { id: 'training_plans', ai: true },
  { id: 'meal_plans', ai: true },
  { id: 'gym_scan', ai: true },
  { id: 'apple_health', ai: true, needs: 'chat' },
  { id: 'documents', ai: true, needs: 'chat' },
  { id: 'life', ai: true, needs: 'chat' },
  { id: 'web_search', ai: true, needs: 'chat' },
  { id: 'surprises', ai: true, needs: 'chat' },
  { id: 'menu_picks', ai: true },
  { id: 'calendar', ai: false },
  { id: 'sleep', ai: false },
]);
export const FEATURE_IDS = Object.freeze(FEATURES.map(f => f.id));
const NO_AI = ['calendar', 'sleep'];
const PRO = [...NO_AI, 'chat', 'photos', 'food_log', 'reminders', 'training_plans'];
const ULTRA = [...PRO, 'meal_plans', 'gym_scan', 'apple_health', 'documents', 'life', 'web_search', 'surprises', 'menu_picks'];
/** What a plan includes until the admin changes it. A plan made later starts like Pro, or Free without AI. */
export const DEFAULT_FEATURES = Object.freeze({ free: NO_AI, pro: PRO, ultra: ULTRA, team: FEATURE_IDS });

export const allFeatures = () => Object.fromEntries(FEATURE_IDS.map(id => [id, true]));

/** Only known features, as booleans: what a plan's editor may store. */
export function cleanFeatures(v) {
  if (!isMap(v)) return undefined;
  const out = {};
  for (const id of FEATURE_IDS) if (typeof v[id] === 'boolean') out[id] = v[id];
  return out;
}

/** What plan `id` with `rights` includes: { chat: true, … }, every feature present. */
export function planFeatures(id, rights) {
  const base = DEFAULT_FEATURES[id] || (rights?.ai ? PRO : NO_AI);
  const set = isMap(rights?.features) ? rights.features : {};
  const out = {};
  for (const f of FEATURES) out[f.id] = f.ai && !rights?.ai ? false : typeof set[f.id] === 'boolean' ? set[f.id] : base.includes(f.id);
  return out;
}

/** Whether this person turned feature `id` off themselves. */
export const featureOff = (S, id) => isMap(S?.coachOff) && S.coachOff[id]?.v === true;
export function setFeatureOff(S, id, off, now = Date.now()) {
  if (!FEATURE_IDS.includes(id)) return false;
  S.coachOff = { ...(isMap(S.coachOff) ? S.coachOff : {}), [id]: { v: !!off, _ts: now } };
  S._ts = Math.max(Number(S._ts) || 0, now);
  return true;
}

/**
 * What really works for this person right now. `allowed` is their plan's features, or null on a
 * server without plans. → { chat: true, web_search: false, … }
 */
export function activeFeatures(allowed, S) {
  const out = {};
  for (const f of FEATURES) out[f.id] = (!allowed || allowed[f.id] === true) && !featureOff(S, f.id);
  for (const f of FEATURES) if (f.needs && !out[f.needs]) out[f.id] = false;
  return out;
}

// The coach's tools that belong to a feature. Anything not named here comes with the chat.
const TOOL_FEATURE = Object.freeze({
  log_food: 'food_log', log_drink: 'food_log', log_meal: 'food_log',
  set_reminder: 'reminders', list_reminders: 'reminders', cancel_reminder: 'reminders',
  change_plan: 'training_plans', restore_plan_version: 'training_plans', cancel_waiting_plan: 'training_plans',
  change_diet: 'meal_plans', get_health_records: 'apple_health', create_pdf: 'documents',
  get_about_me: 'life', get_calendar: 'life', change_life: 'life', web_search: 'web_search',
  get_sleep_plan: 'sleep', set_wake_time: 'sleep', read_menu: 'menu_picks',
});
/** The feature a tool call needs, or null. A coach job depends on what it would make. */
export function toolFeature(name, args) {
  if (name === 'start_coach_job' && args) return args.kind === 'meals' ? 'meal_plans' : 'training_plans';
  return TOOL_FEATURE[name] || null;
}
/** Whether the model should be offered this tool at all. */
export function toolOffered(name, active) {
  if (!active) return true;
  if (name === 'start_coach_job') return active.training_plans !== false || active.meal_plans !== false;
  const need = TOOL_FEATURE[name];
  return !need || active[need] !== false;
}
/** The credit kinds of the Coach's jobs, and the feature each one needs. */
export const JOB_FEATURE = Object.freeze({ plan: 'training_plans', create: 'training_plans', review: 'training_plans', debrief: 'training_plans', adapt: 'training_plans', diet: 'meal_plans', meals: 'meal_plans', ask: 'chat' });
