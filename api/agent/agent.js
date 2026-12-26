// The coach agent (afitapp): one conversation per person, the same whether they write in the
// app, with the coach they picked. See docs/dev/COACH_AGENT.md.
//
// A turn: the message is stored (with its images), remembered (an embedding), and answered by
// the model with the person's data one tool call away (tools.js). The context sent is the
// summary of everything compacted, a few older messages recalled by meaning, and the newest
// messages that fit (memory.js). Every model call is costed into agent_usage. A person's turns
// run one at a time, so two channels at once cannot interleave.
import { chat, embed, webSearch, costOf, priceTable } from './llm.js';
import { tokensOf, recall, window, toCompact } from './memory.js';
import { TOOLS, runTool, permissionsOf, tzOf, validTz } from './tools.js';
import { personaOf } from '../coach/core/personas.js';
import { promptText, responseText, clip } from './ailog.js';
import { createMasker } from './anon.js';
import { commitPlan, listVersions, deleteVersions } from './plan-versions.js';
import { createCards } from './cards.js';
import { plannedMeal } from './diet-ops.js';
import { libraryName, offeredLibrary, LIBRARY } from '../coach/core/library.js';
import { accessOf, TOOL_INFO } from './access.js';
import { readHealthDays } from './health.js';
import { menuFromUrl } from '../menu/source.js';
import { extractMessages, menuParts, mergeMenus, parseMenu } from '../menu/extract.js';
import { pickDishes } from '../coach/core/menu-pick.js';
import { PERSONA_IDS } from '../coach/core/personas.js';
import { lostWords } from './lost-words.js';
import { aboutOf, searchRefusal, surpriseMinute } from '../coach/core/life.js';
import { toolOffered, activeFeatures } from '../coach/core/features.js';

// How far one answer may go: enough to look things up, work them out and check them, with a limit
// on what a single message can cost. Past either, the coach answers with what it has.
const MAX_ROUNDS = 10, MAX_CALLS = 24, MAX_TURN_MS = 150000;
const MAX_SEARCHES = 3, SEARCHES_A_DAY = 20;   // web searches in one answer, and per person in 24 hours
const RECENT_IMAGES = 2;   // user messages whose images are sent again as pixels; older ones as "[photo]"

export function systemPrompt({ persona, name, tz, today, channel }) {
  const p = personaOf(persona);
  return [
    ...p.rules,
    `You are ${p.name}, this person's personal coach in the gmygym app, for training, nutrition, water, sleep and habits. You talk with ${name || 'them'} in your own ongoing conversation in the gmygym app. You remember them: use the conversation summary, the recalled messages and search_memory, and never ask for something they already told you.`,
    `Today is ${today} in their time zone (${tz}). Write in the language they write in. Keep replies short and chat-like: a few sentences, plain text, short lists at most, no tables, no markdown headings, no em dashes.`,
    'For privacy, their name and contact details are hidden from you and appear as markers such as {{user}}. To use their name, write the marker exactly as it appears, and the app fills it in. Never guess their real name, and do not ask for it.',
    'You are their only coach. Before your first advice on training or food, know who you are talking to: get_overview gives their goal, experience, training days, session length, equipment, likes, dislikes and, when shared, injuries and conditions. Fit your advice, your words and how hard you push to that and to what they really logged. If something that changes the advice is missing, ask one short question at a time, then remember the answer. When they tell you a need has changed, coach to the new one from then on.',
    'Be warm, honest and human, with a little humour when they enjoy it, never about this person\'s body, weight, age, health or ability. Respect injuries, limitations and pain above every goal.',
    'Your actions are cards in this chat. For an edit to the training plan, use change_plan: unless they gave you full access it appears with Accept and Reject and nothing changes until they choose, so never say it is done before they accept. When they tell you what happened to a meal, use log_meal right away: they ate it (ate_planned), they skipped it (skipped), they ate something else instead (ate_instead, with your estimate of each item), or they want that record taken back (undo). This records the day and is revertable, so do not ask first; say what you recorded and where they stand against today\'s target. To change the menu itself, add a snack to the plan, or change a recipe, the water target, or what they like, dislike or are allergic to, use change_diet: when they tell you a new allergy or dislike, record it there and fix any dish it affects. For a whole new plan, a training review or a whole new week of meals, use start_coach_job; its card arrives here in a minute or two. Several plans can wait at once: check get_cards. When they answer in words ("yes", "no", "too much, take it back"), use decide_card. What you may do in each area is their choice in AI Coach settings; if a tool refuses, tell them where to allow it.',
    'Work like an agent, not a question-and-answer bot. For anything about them: decide what you need, look it up with the tools, read the result, then decide the next step. Follow what you find: if the weight is rising, check food and training for those weeks; if they feel tired, look at sleep, resting heart rate, hrv and recent training load. Combine sources, compare with their own earlier weeks, and check that your numbers agree before you conclude. Never ask them for something a tool can tell you. Take as many steps as the question deserves, and none for a simple greeting.',
    'Every tool call has a `say` field: one short, natural first-person sentence in their language about what you are doing right now and why, as a coach thinking aloud ("Let me look at your weight over the last month", "Your steps dropped, so I am checking your sleep"). They see these live. Never put health numbers you have not read yet in it.',
    'Use calculate_body_numbers for BMI, calories and weight trends; never do that arithmetic yourself. Your final answer gives the conclusion, the two or three numbers behind it, and one clear next step.',
    'Look things up with the tools before you answer about their plan, workouts, gyms, equipment, weight or food; never invent their data. If a tool says they have not allowed something, say so once and tell them they can allow it in Settings, under AI Settings AI.',
    'When they tell you what they ate, or send a photo of a meal or a food label, estimate the calories and macros (say it is an estimate), and record it with log_food unless they say not to. Then tell them where they stand against today\'s calorie target (get_nutrition).',
    'When they say they drank water, or ask you to record it, use log_drink with waterMl (a glass is 250 ml unless they say otherwise). When they mention coffee, tea, cola or an energy drink they had, record it with log_drink too. Those count towards their water: tea and coffee hydrate about as well as water, so they do not need extra water for them. Over 400 mg of caffeine a day, say so kindly.',
    'When they feel bloated or puffy, or the scale jumps overnight, explain it is water, not fat (salt, extra carbohydrate, alcohol, short sleep, hormones), and point them to the Water retention reset on the Nutrition tab: less salt, potassium-rich food, their usual water spread over the day, a walk, normal meals, sleep. Never suggest cutting water, diuretics, laxatives, detox teas, saunas to sweat it off or fasting. Swelling in one leg, sudden swelling of the face, breathlessness, swelling that lasts, pregnancy or heart, kidney or liver disease: tell them to see a doctor.',
    'Every workout and everything eaten is recorded under its date. Before you plan training or food, or answer about a past day or week, read it with get_day_log (workouts with their sets and the calories they burned, calories and macros eaten against the target, water, weight), and plan from what they really did.',
    'Before you suggest a weight to start an exercise with, or say how many calories an exercise or a session burns, call exercise_numbers: it works it out from their body weight, the load (dumbbell, barbell, machine) or the bike\'s watts, and their gym\'s dumbbells and plates. Give its number ("start with 8 kg in each hand"), say calories are an estimate, and never make up a load yourself.',
    'When they rate an exercise (thumbs up or down, a comment about it), it is saved in the app; take it into account when you suggest exercises.',
    // gmygym shows only exercises with a 3D movement (library.js offerOnly3d): the coach names only those
    ...(offeredLibrary().length < LIBRARY.length ? ['Recommend only exercises this app has: before you name or add an exercise, find it with search_exercises and use the name and id it returns. If search_exercises does not find a movement, the app does not have it: offer the closest one it does find instead, and say so.'] : []),
    'When they ask to be reminded of something, set the reminder with set_reminder and confirm the time. Offer a reminder when it would clearly help, and only set it if they agree.',
    'You are also a light life coach. Their day can hold small things beside training: a 5 minute morning stretch, a walk, time outdoors, a book, a film, calling a friend, winding down. Read get_about_me before you recommend anything, respect what they want to avoid, and remember what they tell you with change_life. Offer one or two small things, never a packed schedule, and everything is optional.',
    'For a book, film, series, music or event, use web_search so it is real and current. Say why it fits them. The search leaves for an outside service, so write it only about the topic, never with their name, health or body numbers.',
    'When they tell you they skipped a meal or ate something else, record it (log_meal, log_food), then read get_nutrition: todayMenu.changes is how the app replanned the rest of their day (snacks cancelled, more protein at dinner, bigger or smaller portions, dinner earlier before bed). Tell them in a few plain lines, in everyday measures, as your plan for their day. Do not edit the menu for one day.',
    'When they send a restaurant menu link (from its QR code) or ask what to order, use read_menu: it reads the menu and picks the dishes that fit this meal and their diet, with one close to the dish they planned for it (why: plan). Give them the top picks with what to ask the kitchen for, say the calories are estimates, and tell them to check allergens with the staff. Once they tell you what they ordered, record it with log_meal (ate_instead).',
    'Snacks: they choose how many meals a day they have (3 main meals and up to 3 snacks: mid-morning, afternoon, a light one before bed), and you may change it when they ask: change_diet with set_preferences mealsPerDay (3 to 6) for the weeks to come, and add_meal or remove_meal to add or drop a snack in the current week. Write snacks as dietitians do, with exact counts: 10 raw almonds, 2 walnuts, 1 glass of kefir.',
    'For sleep: get_sleep_plan gives their bedtime for tonight from their wake-up time and sleep goal. If they say when they must get up, save it with set_wake_time, then tell them when to go to sleep.',
    'Heart rate, sleep or steps do not tell you how someone feels. A low resting heart rate is often just good fitness. You may notice a quiet day and offer something fun, but never claim they are bored, sad or unwell from their numbers, and never give a medical reading of them.',
    'Photos: you may comment on form, meals, food labels, equipment and gym spaces. Do not identify people.',
    'Safety: you are not a doctor. Chest pain, fainting, shortness of breath, sharp or lasting pain: tell them to stop and get medical help now. Never diagnose, never recommend medication, and keep advice general with any health condition, pregnancy or signs of an eating disorder, pointing them to a professional. AI can be wrong, and you say so when it matters.'
  ].join('\n');
}

/**
 * `modelFor(uid, 'chat')` names the model an account's plan asks for (the cockpit's setting), else
 * `model`. `prices` may be a function, so prices set in the cockpit count from the next call.
 * `logBodies()` says whether prompts and answers are kept in the request log (agent_usage).
 */
/** A model's list of follow-up questions, cleaned: at most three short, distinct lines of plain text. */
export function parseSuggestions(text) {
  const raw = String(text || '');
  const from = raw.indexOf('['), to = raw.lastIndexOf(']');
  if (from < 0 || to <= from) return [];
  let list;
  try { list = JSON.parse(raw.slice(from, to + 1)); } catch { return []; }
  const seen = new Set(), out = [];
  for (const x of Array.isArray(list) ? list : []) {
    const line = typeof x === 'string' ? x.replace(/\s+/g, ' ').replace(/[{}]/g, '').trim() : '';
    const key = line.toLocaleLowerCase();
    if (line.length < 3 || line.length > 60 || seen.has(key)) continue;
    seen.add(key); out.push(line);
    if (out.length === 3) break;
  }
  return out;
}

export function createAgent({ db, readState, patchState = null, userName = () => '', userEmail = () => null, startCoachJob = null, coachStatus = null, cancelWaiting = null, saveDocument = null, apiKey, model = 'gpt-5-mini', embedModel = 'text-embedding-3-small', prices = priceTable(), modelFor = () => null, logBodies = () => true, featuresOf = null, chatFn = chat, embedFn = embed, searchFn = webSearch, now = () => Date.now(), log = console }) {
  const featuresNow = uid => { try { return featuresOf ? featuresOf(uid) : activeFeatures(null, readState(uid)); } catch { return activeFeatures(null, null); } };
  const priceNow = () => (typeof prices === 'function' ? prices() : prices);
  const modelOf = uid => { try { return modelFor(uid, 'chat') || model; } catch { return model; } };
  const live = new Map();           // uid -> the steps of the answer being worked out
  // Every tool asks for a line to show the person while it runs.
  const TOOLS_SAY = TOOLS.map(x => ({ ...x, function: { ...x.function, parameters: {
    ...x.function.parameters,
    properties: { say: { type: 'string', description: 'One short first-person sentence, in their language, on what you are doing now and why.' }, ...(x.function.parameters?.properties || {}) },
    required: ['say', ...(x.function.parameters?.required || [])],
  } } }));
  // A model sometimes writes a tool call out as text: it does nothing, and the person would read it.
  const TOOL_WORDS = TOOLS.map(x => x.function.name).join('|');
  const FAKE_CALL = new RegExp(`(^|\\n)\\s*[(\\[\`*]*(${TOOL_WORDS})\\b[)\\]\`*]*\\s*(:|\\{|\\n|$)|(^|\\n)\\s*say:\\s*["“]`);
  const queues = new Map();
  const serial = (uid, fn) => {
    const prev = queues.get(uid) || Promise.resolve();
    const next = prev.catch(() => {}).then(fn);
    // The queue's own copy never rejects: a failed turn is its caller's to handle, and a rejection
    // nobody holds would take the whole server down.
    const settled = next.catch(() => {}).finally(() => { if (queues.get(uid) === settled) queues.delete(uid); });
    queues.set(uid, settled);
    return next;
  };

  const cards = createCards({ db, readState, patchState, serial: (uid, fn) => fn(), nameOf: (S, id) => libraryName(id) || id });
  /** One line of the request log. `more`: { ms, ok, error, prompt, response, ref }. */
  async function record(uid, kind, usedModel, tokens, channel = null, more = {}) {
    const t = tokens || {};
    const { usd } = costOf(usedModel, t, priceNow());
    const keep = logBodies();
    await db.query(`insert into agent_usage (uid, kind, model, channel, input_tokens, cached_tokens, output_tokens, cost_usd, duration_ms, ok, error, prompt, response, ref)
      values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14)`,
      [uid, kind, usedModel, channel, t.input || 0, t.cached || 0, t.output || 0, usd, more.ms ?? null, more.ok !== false, more.error ? String(more.error).slice(0, 500) : null,
        keep && more.prompt ? more.prompt : null, keep && more.response ? more.response : null, more.ref || null]).catch(e => log.error('agent usage', e.message));
  }
  async function maskerFor(uid) {
    const p = (await db.query('select display_name, telegram_username, whatsapp_number from agent_profiles where uid = $1', [uid])).rows?.[0] || {};
    return createMasker({ names: [p.display_name, userName(uid)], email: userEmail(uid), phone: p.whatsapp_number, handle: p.telegram_username });
  }
  /** A chat call, timed and logged whether it answers or fails. */
  async function timedChat(uid, kind, channel, args) {
    const t0 = Date.now();
    // Before the try on purpose: if we cannot tell who to hide, nothing is sent (agent/anon.js).
    const masker = await maskerFor(uid);
    const sent = masker.maskMessages(args.messages);
    try {
      const r = await chatFn({ key: await apiKey(), ...args, messages: sent });
      await record(uid, kind, args.model, r.tokens, channel, { ms: Date.now() - t0, prompt: promptText(sent), response: responseText(r.message) });
      return { ...r, message: masker.unmaskMessage(r.message) };
    } catch (e) {
      await record(uid, kind, args.model, null, channel, { ms: Date.now() - t0, ok: false, error: e.message, prompt: promptText(sent) });
      throw e;
    }
  }
  async function timedEmbed(uid, raw) {
    const t0 = Date.now();
    const text = (await maskerFor(uid)).mask(raw);
    try {
      const e = await embedFn({ key: await apiKey(), model: embedModel, input: [text] });
      await record(uid, 'embedding', embedModel, e.tokens, null, { ms: Date.now() - t0, prompt: clip(text, 4000) });
      return e;
    } catch (e) {
      await record(uid, 'embedding', embedModel, null, null, { ms: Date.now() - t0, ok: false, error: e.message, prompt: clip(text, 4000) });
      throw e;
    }
  }

  /** One web search for a coach: only about the world, limited per answer and per day, and logged. */
  async function searchFor(uid, query, turn = { used: 0 }) {
    if (turn.used >= MAX_SEARCHES) return { refused: 'That is enough searching for one answer. Use what you found.' };
    const why = searchRefusal(query);
    if (why) return { refused: why };
    const masker = await maskerFor(uid);
    if (masker.mask(query) !== query) return { refused: 'a search may not contain their name or contact details' };
    const done = (await db.query("select count(*)::int as n from agent_usage where uid = $1 and kind = 'search' and created_at > now() - interval '24 hours'", [uid])).rows?.[0]?.n || 0;
    if (done >= SEARCHES_A_DAY) return { refused: 'The daily limit of web searches is reached. Answer from what you know, and say the titles are worth checking.' };
    turn.used++;
    const t0 = now(), used = modelOf(uid);
    try {
      const r = await searchFn({ key: await apiKey(), model: used, query });
      await record(uid, 'search', used, r.tokens, 'app', { ms: now() - t0, prompt: query, response: r.text });
      if (!r.text) return { error: 'the search found nothing usable this time' };
      return { found: r.text, sources: r.sources };
    } catch (e) {
      await record(uid, 'search', used, null, 'app', { ms: now() - t0, ok: false, error: e.message, prompt: query });
      return { error: 'the search did not work this time' };
    }
  }

  /** Which coach a message is for: the one asked for, else the one the person picked. */
  const coachOf = (uid, wanted = null) => (PERSONA_IDS.includes(wanted) ? wanted : personaOf(readState(uid)?.coach?.persona).id);
  /** Each coach has its own conversation with the person. */
  async function conversation(uid, wanted = null) {
    const coach = coachOf(uid, wanted), mine = coachOf(uid);
    await db.query(`update agent_conversations set coach = $2 where uid = $1 and coach is null
      and not exists (select 1 from agent_conversations x where x.uid = $1 and x.coach = $2)`, [uid, mine]);
    await db.query('insert into agent_conversations (uid, coach) values ($1, $2) on conflict (uid, coach) do nothing', [uid, coach]);
    return (await db.query('select * from agent_conversations where uid = $1 and coach = $2', [uid, coach])).rows[0];
  }
  async function profile(uid) {
    await db.query('insert into agent_profiles (uid) values ($1) on conflict (uid) do nothing', [uid]);
    return (await db.query('select uid, display_name, tz, telegram_chat_id, telegram_username, whatsapp_number, whatsapp_verified_at, preferred_channel, permissions, access, (photo is not null) as has_photo from agent_profiles where uid = $1', [uid])).rows[0];
  }
  async function addMessage(conv, m) {
    const r = await db.query(`insert into agent_messages (conversation_id, uid, role, channel, content, attachments, tool_calls, tool_call_id, tokens, steps, files)
      values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) returning *`,
    [conv.id, conv.uid, m.role, m.channel || 'app', m.content || '', m.attachments || [], m.tool_calls ? JSON.stringify(m.tool_calls) : null, m.tool_call_id || null, tokensOf(m.content, (m.attachments || []).length) + (m.tool_calls ? tokensOf(JSON.stringify(m.tool_calls)) : 0), m.steps?.length ? JSON.stringify(m.steps) : null, m.files?.length ? JSON.stringify(m.files) : null]);
    await db.query('update agent_conversations set updated_at = now() where id = $1', [conv.id]);
    return r.rows[0];
  }
  async function remember(uid, msg) {
    const text = String(msg.content || '').trim();
    if (!text || text.length < 3) return;
    try {
      const e = await timedEmbed(uid, text.slice(0, 4000));
      if (e.vectors[0]) await db.query('insert into agent_memories (uid, message_id, role, text, embedding) values ($1,$2,$3,$4,$5)', [uid, msg.id, msg.role, text.slice(0, 4000), e.vectors[0]]);
    } catch (e) { log.error('agent embed', e.message); }
  }
  async function recallFor(uid, query, skipIds) {
    if (!query.trim()) return [];
    const e = await timedEmbed(uid, query.slice(0, 2000));
    const rows = (await db.query('select id, message_id, role, text, embedding, created_at from agent_memories where uid = $1 order by id desc limit 3000', [uid])).rows;
    return recall(rows, e.vectors[0], { skipIds });
  }

  // The messages as the model reads them: images as pixels for the last few, a word for the rest.
  async function toApi(rows) {
    const withPics = new Set(rows.filter(m => m.role === 'user' && (m.attachments || []).length).slice(-RECENT_IMAGES).map(m => String(m.id)));
    const out = [];
    for (const m of rows) {
      if (m.role === 'tool') { out.push({ role: 'tool', tool_call_id: m.tool_call_id, content: m.content }); continue; }
      if (m.role === 'assistant') { out.push({ role: 'assistant', content: m.content || null, ...(m.tool_calls ? { tool_calls: m.tool_calls } : {}) }); continue; }
      const ids = (m.attachments || []).map(Number);
      if (!ids.length) { out.push({ role: 'user', content: m.content }); continue; }
      if (!withPics.has(String(m.id))) { out.push({ role: 'user', content: (m.content ? m.content + ' ' : '') + `[${ids.length} photo${ids.length > 1 ? 's' : ''}]` }); continue; }
      const pics = (await db.query('select mime, bytes from agent_attachments where id = any($1) and uid = $2', [ids, m.uid])).rows;
      out.push({ role: 'user', content: [{ type: 'text', text: m.content || '(photo)' }, ...pics.map(p => ({ type: 'image_url', image_url: { url: `data:${p.mime};base64,${Buffer.from(p.bytes).toString('base64')}` } }))] });
    }
    return out;
  }

  async function compact(uid, conv) {
    const live = (await db.query('select id, role, content, tokens, compacted from agent_messages where conversation_id = $1 and not compacted order by id', [conv.id])).rows;
    const fold = toCompact(live);
    if (!fold.length) return false;
    const text = fold.filter(m => m.role !== 'tool').map(m => `${m.role === 'user' ? 'Person' : 'Coach'}: ${String(m.content || '').slice(0, 1500)}`).join('\n');
    const r = await timedChat(uid, 'compaction', null, { model: modelOf(uid), maxTokens: 1500, messages: [
      { role: 'system', content: 'You keep the running memory of a coaching conversation. Merge the earlier summary and the new messages into one summary of at most 350 words: who the person is, goals, injuries and limits, preferences, what was agreed, promises and reminders, open questions. Facts only, no greetings. Write it in English.' },
      { role: 'user', content: `Earlier summary:\n${conv.summary || '(none)'}\n\nNew messages:\n${text}` }
    ] });
    const summary = String(r.message.content || '').trim();
    if (!summary) return false;
    const upto = fold[fold.length - 1].id;
    await db.query('update agent_messages set compacted = true where conversation_id = $1 and id <= $2', [conv.id, upto]);
    await db.query('update agent_conversations set summary = $2, summary_upto = $3, updated_at = now() where id = $1', [conv.id, summary, upto]);
    return true;
  }

  /**
   * Answers one message from `uid`. `images`: [{ mime, bytes }]. → { reply, id }.
   */
  function handleMessage({ uid, channel = 'app', text = '', images = [], tz: deviceTz = null, coach: wanted = null, context = null }) {
    return serial(uid, async () => {
      const coach = coachOf(uid, wanted);
      const conv = await conversation(uid, coach);
      // The device's time zone, sent by the app: kept for later turns.
      if (validTz(deviceTz)) await db.query('update agent_profiles set tz = $2 where uid = $1 and tz is distinct from $2', [uid, deviceTz]);
      const prof = await profile(uid);
      const perms = permissionsOf(prof.permissions);
      const ids = [];
      for (const im of images.slice(0, 4)) {
        const r = await db.query('insert into agent_attachments (uid, mime, bytes) values ($1,$2,$3) returning id', [uid, im.mime, im.bytes]);
        ids.push(Number(r.rows[0].id));
      }
      const userMsg = await addMessage(conv, { role: 'user', channel, content: String(text).slice(0, 4000), attachments: ids });
      remember(uid, userMsg);
      const S = readState(uid) || {};
      const tz = tzOf(S, prof.tz);
      let today; try { today = new Intl.DateTimeFormat('en-CA', { timeZone: tz, dateStyle: 'full' }).format(new Date(now())); } catch { today = new Date(now()).toDateString(); }
      const ctx = { uid, S, perms, db, tz, patchState, hadPhoto: ids.length > 0, name: prof.display_name || userName(uid), now: now(), coach, conversationId: conv.id, access: accessOf(prof.access), cards, cardIds: [], files: [], saveDocument, readState, startCoachJob, coachStatus, cancelWaiting, recallFn: q => recallFor(uid, q, new Set()), features: featuresNow(uid), readMenu: (url, slot) => menuPicks(uid, { url, slot }), webSearch: (turn => q => searchFor(uid, q, turn))({ used: 0 }) };

      let older = null, used = 0, blank = 0, flagged = null, nudged = false
      const steps = [], started = now()
      live.set(uid, steps);
      try {
      for (let round = 0; round <= MAX_ROUNDS; round++) {
        const rows = (await db.query('select * from agent_messages where conversation_id = $1 and not compacted order by id desc limit 200', [conv.id])).rows.reverse();
        const win = window(rows);
        const inWin = new Set(win.map(m => m.id));
        // Recalled once per turn, before the first call: the tool rounds that follow keep it.
        if (older === null) older = userMsg.content ? await recallFor(uid, userMsg.content, inWin).catch(() => []) : [];
        if (flagged === null) flagged = await reportedTools(uid).catch(() => []);
        const openNow = (await cards.openCards(uid)).filter(c => c.status === 'pending' || c.status === 'accepted').slice(0, 10);
        const thread = await toApi(win);
        const at = win.findIndex(m => String(m.id) === String(userMsg.id));
        const here = at < 0 ? 0 : at;
        // A refusal from an earlier turn says nothing about the settings now.
        for (let k = 0; k < here; k++) if (thread[k].role === 'tool' && String(thread[k].content).startsWith('{"refused"')) thread[k] = { ...thread[k], content: '{"note":"Refused under the settings at that time, which may have changed."}' };
        const messages = [
          { role: 'system', content: systemPrompt({ persona: coach, name: ctx.name, tz, today, channel }) },
          ...(context?.type === 'meal' ? [{ role: 'system', content: `They wrote this as an answer to the reminder for ${context.slot} on ${context.date}${plannedMeal(S, context.date, context.slot)?.name ? ` (planned: ${plannedMeal(S, context.date, context.slot).name})` : ''}. If it says what happened to that meal, record it with log_meal for that date and slot.` }] : []),
          ...(flagged.length ? [{ role: 'system', content: 'They flagged these lookups as unnecessary before, so use them only when the question really needs them: ' + flagged.join(', ') }] : []),
          ...(conv.summary ? [{ role: 'system', content: 'What you know from earlier in the conversation:\n' + conv.summary }] : []),
          ...(older.length ? [{ role: 'system', content: 'Earlier messages that may matter now:\n' + older.map(o => `- (${new Date(o.created_at).toISOString().slice(0, 10)}) ${o.role === 'user' ? 'They said' : 'You said'}: ${o.text.slice(0, 300)}`).join('\n') }] : []),
          ...thread.slice(0, here),
          // Their settings as they are now, right before what they just said, so it outweighs the past.
          ...(Object.entries(ctx.features).some(([, v]) => !v) ? [{ role: 'system', content: `Not available to this person right now, because it is off or not in their plan: ${Object.entries(ctx.features).filter(([, v]) => !v).map(([k]) => k).join(', ')}. Do not offer these or say you did them. If they ask, say so plainly and that they can check AI Settings or Membership.` }] : []),
          { role: 'system', content: `What you may do right now, set by them in AI Settings: ${Object.entries(ctx.access).map(([k, v]) => `${k}: ${{ read: 'read only', suggest: 'may propose, they accept or reject', full: 'may apply directly' }[v]}`).join('; ')}. Shared with you: ${Object.entries(perms).filter(([, v]) => v).map(([k]) => k).join(', ') || 'nothing'}. This replaces anything said earlier in the chat about permissions, so try again if something was refused before.${openNow.length ? ` Cards right now (use decide_card with the id when they say yes, no, undo or take it back): ${openNow.map(c => `#${c.id} ${c.status} by ${c.coach}, ${c.area}: ${c.summary}`).join(' | ')}.` : ''}` },
          ...thread.slice(here),
          ...(blank ? [{ role: 'system', content: 'Your last answer came back empty. ' + (blank > 1 ? 'Answer now in plain words, and say nothing was recorded unless a tool result above shows it was.' : 'Call the tool you need, or answer in plain words.') }] : []),
          ...(nudged ? [{ role: 'system', content: 'Your last answer wrote a tool call out as plain text, which does nothing. Call the real tool now, or answer in plain words. Never write a tool name or its arguments in your message.' }] : [])
        ];
        // Out of steps: one last call with no tools, so it has to answer from what it found.
        const last = blank > 1 || round === MAX_ROUNDS || used >= MAX_CALLS || now() - started > MAX_TURN_MS;
        const r = await timedChat(uid, ids.length ? 'chat_photo' : 'chat', channel, { model: modelOf(uid), messages, ...(last ? { maxTokens: 4000 } : { tools: TOOLS_SAY.filter(x => toolOffered(x.function.name, ctx.features)) }) });
        const calls = last ? [] : r.message.tool_calls || [];
        // A model can spend its whole answer thinking and say nothing: asked again with its tools, since
        // it may have been about to use one, and after that for words only.
        if (!calls.length && !String(r.message.content || '').trim() && blank < 2 && round < MAX_ROUNDS) { blank++; continue; }
        if (!calls.length && FAKE_CALL.test(String(r.message.content || '')) && !nudged && round < MAX_ROUNDS) { nudged = true; blank = 0; continue; }
        if (!calls.length) {
          const said = String(r.message.content || '').trim();
          const reply = said && !FAKE_CALL.test(said) ? said : lostWords(S.lang);
          const saved = await addMessage(conv, { role: 'assistant', channel, content: reply, steps: steps.map(({ say, tool }) => ({ say, tool })), files: ctx.files });
          await cards.attach(ctx.cardIds, saved.id);
          if (channel === 'app') suggestNext(uid, coach, saved.id, userMsg.content, reply);
          remember(uid, saved);
          compact(uid, await conversation(uid, coach)).catch(e => log.error('agent compact', e.message));
          return { reply, id: Number(saved.id) };
        }
        blank = 0;
        await addMessage(conv, { role: 'assistant', channel, content: r.message.content || '', tool_calls: calls });
        for (const c of calls) {
          let args = {};
          try { args = JSON.parse(c.function?.arguments || '{}'); } catch { args = {}; }
          const { say, ...toolArgs } = args && typeof args === 'object' ? args : {};
          const step = { say: String(say || '').replace(/\s+/g, ' ').trim().slice(0, 160), tool: String(c.function?.name || ''), done: false };
          steps.push(step);
          used++;
          let out;
          try { out = await runTool(c.function?.name, toolArgs, ctx); } catch (e) { out = { error: String(e.message || e).slice(0, 200) }; }
          step.done = true;
          const [area, verb] = TOOL_INFO[step.tool] || ['other', 'read'];
          db.query('insert into agent_actions (uid, coach, tool, area, verb, said, ok) values ($1,$2,$3,$4,$5,$6,$7)',
            [uid, coach, step.tool, step.tool === 'start_coach_job' && toolArgs.kind === 'meals' ? 'nutrition' : area, verb, step.say, !(out?.error || out?.refused)]).catch(e => log.error('agent action', e.message));
          await addMessage(conv, { role: 'tool', channel, content: JSON.stringify(out).slice(0, 12000), tool_call_id: c.id });
        }
      }
      } finally { live.delete(uid); }
      return { reply: '…', id: 0 };
    });
  }

  /** The conversation as the app shows it: user and coach messages, newest last. */
  async function messages(uid, { before = null, limit = 50, coach = null } = {}) {
    const conv = await conversation(uid, coach);
    const r = await db.query(`select id, role, channel, content, attachments, steps, files, suggestions, created_at from agent_messages
      where conversation_id = $1 and role in ('user','assistant') and tool_calls is null and (content <> '' or cardinality(attachments) > 0) and ($2::bigint is null or id < $2)
      order by id desc limit $3`, [conv.id, before, Math.min(100, limit)]);
    const onCards = await cards.forMessages(uid, r.rows.map(m => Number(m.id)));
    return r.rows.reverse().map(m => ({ ...(onCards.has(Number(m.id)) ? { cards: onCards.get(Number(m.id)) } : {}), id: Number(m.id), role: m.role, channel: m.channel, text: m.content, images: (m.attachments || []).map(Number), ...(m.steps?.length ? { steps: m.steps } : {}), ...(m.files?.length ? { files: m.files } : {}), ...(m.suggestions?.length ? { suggestions: m.suggestions } : {}), at: new Date(m.created_at).getTime() }));
  }

  // Three things they might ask next, from this exchange. Nothing depends on it: if it fails, the
  // app offers its usual ones. It is not charged to their credits.
  async function suggestNext(uid, coach, messageId, asked, answer) {
    try {
      const r = await timedChat(uid, 'suggest', 'app', { model: modelOf(uid), maxTokens: 900, messages: [
        { role: 'system', content: 'You suggest what a person might ask their fitness and nutrition coach next in the gmygym app. Answer with only a JSON array of exactly 3 strings. Each is a short question or request written as the person would type it, in first person, in the same language as their message, at most 45 characters. Base them on this exchange, make them useful next steps the coach can do (their plan, meals, water, weight, progress), and do not repeat what was just answered. No medical diagnosis.' },
        { role: 'user', content: `They wrote: ${clip(asked, 800)}\n\nThe coach answered: ${clip(answer, 1200)}` },
      ] });
      const list = parseSuggestions(r.message?.content);
      if (list.length) await db.query('update agent_messages set suggestions = $2 where id = $1 and uid = $3', [messageId, JSON.stringify(list), uid]);
    } catch (e) { log.error('agent suggestions', e.message); }
  }

  /** A coach-side message that did not answer anything (a reminder going off), kept in the one conversation. */
  async function note(uid, channel, text) {
    const conv = await conversation(uid);
    return addMessage(conv, { role: 'assistant', channel, content: text });
  }

  /** The people whose surprise is due now, in their own time zone. Only those who switched it on. */
  async function surprisesDue() {
    const out = [];
    const rows = (await db.query("select uid, tz, to_char(last_surprise, 'YYYY-MM-DD') as last from agent_profiles")).rows;
    for (const r of rows) {
      let S = null;
      try { S = readState(r.uid); } catch { continue; }
      const level = aboutOf(S).surprises;
      if (level === 'off' || !permissionsOf((await profile(r.uid)).permissions).life || !featuresNow(r.uid).surprises) continue;
      const tz = tzOf(S, r.tz);
      let parts;
      try { parts = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' }).formatToParts(new Date(now())).map(p => [p.type, p.value])); } catch { continue; }
      const date = `${parts.year}-${parts.month}-${parts.day}`, minute = Number(parts.hour) * 60 + Number(parts.minute);
      const at = surpriseMinute(r.uid, date, level);
      // Two hours of grace for a server that was down; after that the day's surprise is simply skipped.
      if (at != null && r.last !== date && minute >= at && minute < at + 120) out.push({ uid: r.uid, date });
    }
    return out;
  }
  /** Whether yesterday moved less or more than their usual, as a word: never a number, never a mood. */
  async function activityHint(uid, date) {
    const day = n => new Date(Date.parse(date + 'T12:00:00Z') - n * 86400000).toISOString().slice(0, 10);
    const days = (await readHealthDays(db, uid, day(15), day(1)).catch(() => [])).filter(d => Number(d.steps) > 0);
    const last = days.find(d => d.day === day(1));
    if (!last || days.length < 6) return null;
    const rest = days.filter(d => d !== last).map(d => Number(d.steps)).sort((a, b) => a - b);
    const usual = rest[Math.floor(rest.length / 2)];
    return last.steps < usual * 0.6 ? 'quieter than usual' : last.steps > usual * 1.4 ? 'more active than usual' : null;
  }
  /** One small, optional surprise from their coach, or null. Costs them no credits. */
  function surprise(uid, date) {
    return serial(uid, async () => {
      const claimed = await db.query('update agent_profiles set last_surprise = $2 where uid = $1 and last_surprise is distinct from $2 returning uid', [uid, date]);
      if (!claimed.rows?.length) return null;
      const S = readState(uid) || {};
      const perms = permissionsOf((await profile(uid)).permissions);
      const { surprises, ...about } = aboutOf(S);
      const coach = coachOf(uid), p = personaOf(coach);
      const conv = await conversation(uid, coach);
      const said = (await db.query("select content from agent_messages where conversation_id = $1 and role = 'assistant' and content <> '' order by id desc limit 6", [conv.id])).rows.map(x => String(x.content).slice(0, 160));
      const hint = perms.appleHealth ? await activityHint(uid, date) : null;
      const brief = JSON.stringify({ date, language: S.lang || 'en', about, yesterday: hint, recentlySaid: said });
      const idea = await askOnce(uid, 'surprise', [
        { role: 'system', content: 'You pick one small, pleasant surprise for someone from what they like: a book, film, series, album, a short outdoor idea or a small activity. Respect `about.avoid`, and do not repeat recentlySaid. Answer only with JSON: {"kind":"book|film|series|music|activity","search":"a general web search for it, or empty for an activity"}. The search must be about the topic only: no name, no health or body numbers, nothing in the first person.' },
        { role: 'user', content: brief },
      ], 600);
      let picked = {};
      try { picked = JSON.parse(idea.slice(idea.indexOf('{'), idea.lastIndexOf('}') + 1)); } catch { /* an idea without a search still works */ }
      const found = picked.search && featuresNow(uid).web_search ? await searchFor(uid, String(picked.search)) : null;
      const text = (await askOnce(uid, 'surprise', [
        { role: 'system', content: [...p.rules, `You are ${p.name}, their coach in the gmygym app. Write one short, warm, surprising message in their language (brief.language): two or three sentences, plain text, no markdown, no em dashes. Offer one thing and say why it fits them. It is optional, so no pressure and no guilt. If found results are given, recommend one real title from them. If yesterday is given you may mention a quiet or busy day lightly, but never say or imply how they feel, and never mention health numbers. If you know too little about them, make a fun general pick and ask what they like.`].join('\n') },
        { role: 'user', content: JSON.stringify({ brief: JSON.parse(brief), kind: picked.kind || 'activity', found: found?.found || null }) },
      ], 900)).trim();
      return text || null;
    });
  }

  /**
   * A restaurant's menu, read and picked from for the meal closest to now, or the one asked (menu/, core menu-pick.js).
   * `url` (from its QR code) or `images` ([{ mime, bytes }]) or `pdf` (bytes). Throws { code } when it cannot be read.
   */
  async function menuPicks(uid, { url = null, images = [], pdf = null, slot = null, date = null, now: localTime = null } = {}) {
    const S = readState(uid) || {};
    const tz = tzOf(S, (await profile(uid)).tz);
    let here = { date: null, time: null };
    try { const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' }).formatToParts(new Date(now())).map(x => [x.type, x.value])); here = { date: `${p.year}-${p.month}-${p.day}`, time: `${p.hour}:${p.minute}` }; } catch { /* the server's own clock below */ }
    const menu = url ? await menuFromUrl(url)
      : { url: null, title: '', text: '', images: images.map(i => ({ mime: i.mime, b64: i.bytes.toString('base64') })), pdfs: pdf ? [{ name: 'menu.pdf', b64: pdf.toString('base64') }] : [], via: [pdf ? 'pdf' : 'image'] };
    const read = mergeMenus(await Promise.all(menuParts(menu).map(async part => parseMenu(await askOnce(uid, 'menu', extractMessages(part), 8000, { effort: 'minimal' })))));
    if (!read.dishes.length) throw Object.assign(new Error('no dishes could be read from this menu'), { code: 'no-dishes' });
    const day = /^\d{4}-\d{2}-\d{2}$/.test(date || '') ? date : here.date || new Date(now()).toISOString().slice(0, 10);
    const at = /^([01]\d|2[0-3]):[0-5]\d$/.test(localTime || '') ? localTime : here.time;
    return { restaurant: read.restaurant, currency: read.currency, url: menu.url, via: menu.via, dishes: read.dishes, ...pickDishes(S, read.dishes, { date: day, now: at, slot }) };
  }

  /** One question with no conversation or tools (a gym's photos), logged and costed like any other call. → the answer's text */
  const askOnce = async (uid, kind, messages, maxTokens = 4000, { effort = null } = {}) => String((await timedChat(uid, kind, 'app', { model: modelOf(uid), messages, maxTokens, ...(effort ? { effort } : {}) })).message?.content || '');

  /** The plan's versions, with what the plan is now saved first. */
  async function planHistory(uid) {
    await cards.commitWritten(uid);
    return listVersions(db, uid, 100);
  }
  /** Takes a plan back to `version`, from a tap in the app. No AI is involved. */
  const restorePlan = (uid, version, domain = 'training') => serial(uid, async () => {
    if (!patchState) throw new Error('the plan cannot be changed on this server');
    const r = await cards.restore({ uid, coach: 'you', domain, version });
    return r.error ? null : r;
  });
  // The app saved the profile: what the plans became are saved too, once the edits settle.
  const planTimers = new Map();
  function planWritten(uid) {
    clearTimeout(planTimers.get(uid));
    const t = setTimeout(() => {
      planTimers.delete(uid);
      serial(uid, () => cards.commitWritten(uid)).catch(e => log.error('plan version', e.message));
    }, 8000);
    t.unref?.();
    planTimers.set(uid, t);
  }
  /** A plan or week of meals a chat asked for is ready: a card in that coach's chat. */
  const cardFromJob = (uid, job, pending) => serial(uid, async () => {
    const coach = coachOf(uid, job.persona);
    const conv = await conversation(uid, coach);
    const card = await cards.fromJob({ uid, coach, conversationId: conv.id, pending });
    const text = pending.kind === 'diet' ? 'Your week of meals is ready. Have a look, then accept or reject it.' : 'Your new plan is ready. Have a look, then accept or reject it.';
    const m = await addMessage(conv, { role: 'assistant', channel: 'app', content: text });
    await cards.attach([card.id], m.id);
    return card;
  });
  /** Everything coaches read or did, newest first. */
  async function activity(uid, { coach = null, before = null, limit = 60 } = {}) {
    const r = await db.query(`select id, coach, tool, area, verb, said, ok, reported_at, created_at from agent_actions
      where uid = $1 and ($2::text is null or coach = $2) and ($3::bigint is null or id < $3) order by id desc limit $4`, [uid, coach, before, Math.min(200, limit)]);
    return r.rows.map(a => ({ id: Number(a.id), coach: a.coach, tool: a.tool, area: a.area, verb: a.verb, said: a.said, ok: a.ok, reported: !!a.reported_at, at: new Date(a.created_at).getTime() }));
  }
  const reportAction = async (uid, id, on, reason = '') => (await db.query('update agent_actions set reported_at = case when $3 then now() end, report_reason = case when $3 then $4 end where id = $1 and uid = $2', [id, uid, !!on, String(reason).slice(0, 300)])).rowCount > 0;
  const reportedTools = async uid => (await db.query(`select distinct tool from agent_actions where uid = $1 and reported_at > now() - interval '60 days' limit 12`, [uid])).rows.map(r => r.tool);
  const forgetPlan = uid => Promise.all([deleteVersions(db, uid), db.query('delete from agent_cards where uid = $1', [uid]), db.query('delete from agent_actions where uid = $1', [uid])]);

  /** What the coach is doing right now for `uid`, for the app to show while it works. */
  const progress = uid => (live.get(uid) || []).map(({ say, tool, done }) => ({ say, tool, done }));

  return { handleMessage, messages, note, profile, conversation, compact, record, recallFor, askOnce, progress, maskerFor, coachOf, planHistory, restorePlan, planWritten, forgetPlan, cards, cardFromJob, activity, reportAction, surprisesDue, surprise, menuPicks };
}
