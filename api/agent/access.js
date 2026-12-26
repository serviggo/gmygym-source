// What coaches may do, per area, chosen on the AI Coach page and enforced here on the server.
// Whether a coach may look at an area at all is its sharing switch (tools.js permissions); these
// levels are for the areas it can also write to.
//   read     look only
//   suggest  create or change as a card the person accepts or rejects in the chat
//   full     apply it itself; it is still logged and can be reverted
export const ACCESS_LEVELS = Object.freeze(['read', 'suggest', 'full']);
export const DEFAULT_ACCESS = Object.freeze({ training: 'suggest', nutrition: 'suggest', reminders: 'full', life: 'full' });
export function accessOf(v) {
  const out = { ...DEFAULT_ACCESS };
  for (const k of Object.keys(out)) if (ACCESS_LEVELS.includes(v?.[k])) out[k] = v[k];
  return out;
}
export const allows = (access, area, need) => ACCESS_LEVELS.indexOf(access?.[area] ?? 'read') >= ACCESS_LEVELS.indexOf(need);

// What each tool touches, for the activity list and for the check before it runs.
export const TOOL_INFO = Object.freeze({
  get_overview: ['profile', 'read'], get_gyms: ['gyms', 'read'], get_plan: ['training', 'read'], get_recent_workouts: ['training', 'read'],
  get_day_log: ['training', 'read'], get_body: ['weight', 'read'], get_health_records: ['appleHealth', 'read'], calculate_body_numbers: ['weight', 'read'],
  get_nutrition: ['nutrition', 'read'], exercise_numbers: ['training', 'read'], exercise_feedback: ['feedback', 'read'], search_exercises: ['library', 'read'],
  search_memory: ['chat', 'read'], get_coach_history: ['training', 'read'], get_plan_history: ['training', 'read'], get_cards: ['training', 'read'],
  list_reminders: ['reminders', 'read'], set_reminder: ['reminders', 'change'], cancel_reminder: ['reminders', 'change'],
  log_food: ['nutrition', 'change'], log_drink: ['nutrition', 'change'], change_plan: ['training', 'change'], restore_plan_version: ['training', 'change'],
  get_about_me: ['life', 'read'], get_calendar: ['life', 'read'], change_life: ['life', 'change'], web_search: ['web', 'read'],
  get_sleep_plan: ['reminders', 'read'], set_wake_time: ['reminders', 'change'],
  change_diet: ['nutrition', 'change'], log_meal: ['nutrition', 'change'], create_pdf: ['documents', 'create'], decide_card: ['training', 'change'], cancel_waiting_plan: ['training', 'change'], start_coach_job: ['training', 'create'],
});
