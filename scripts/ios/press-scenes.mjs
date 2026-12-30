#!/usr/bin/env node
// The scripts the simulator app runs for the press screenshots (scripts/ios/mac-press-shots.sh):
// one JavaScript file per screen, plus `seed.js`, which puts an example profile into the app.
//
//   node scripts/ios/press-scenes.mjs <out dir>
//
// The app runs a file when it is started with -GmygymPressScript <name> (simulator builds only,
// ios/App/App/MainViewController.swift PressScript). Each scene opens one screen the way a person
// would, by tapping the app's own buttons, and then leaves it still for the screenshot.
//
// Example data: the demo profile (frontend/src/lib/demoSeed.js: twelve weeks on a push / pull /
// legs plan, weigh-ins toward a goal), with today's food and water, and each exercise that has no
// approved 3D movement swapped for one that has. That matters: the stills and clips of the other
// exercises are licensed media (CLAUDE.md, "Exercise media") and must not end up in a published
// picture, so a screenshot shows only gmygym's own 3D figure. `guard` below backs that up: any
// licensed picture that still reaches a screen is blanked and outlined in red, so the screenshot
// is visibly unusable instead of quietly wrong.
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..')
const lib = f => import(pathToFileURL(path.join(ROOT, 'frontend', 'src', 'lib', f)).href)
const core = f => import(pathToFileURL(path.join(ROOT, 'api', 'coach', 'core', f)).href)
const out = path.resolve(process.argv[2] || 'press-scenes')

const { buildDemoState } = await lib('demoSeed.js')
const { ANIM3D_APPROVED } = await lib('anim3d-data.js')
const { EXIDX } = await lib('exercises.js')
const { withEnergy } = await lib('workout-energy.js')
const { APPLE_PRODUCTS } = await import(pathToFileURL(path.join(ROOT, 'api', 'billing', 'apple.js')).href)
const { cleanNutrition, cleanFood } = await core('nutrition.js')

// Exercises of the demo plan that have no approved movement, and what stands in for each.
const SWAP = { '2330': '0198', '1323': '0292', '0585': '0336', '0586': '0032', '0605': '0417' }
const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
const now = new Date()
const today = iso(now)

const S = buildDemoState()
const swap = id => SWAP[id] || id
const dedupe = list => list.filter((e, i) => list.findIndex(x => x.id === e.id) === i)
for (const r of S.routines) r.ex = dedupe(r.ex.map(e => ({ ...e, id: swap(e.id) })))
for (const w of S.workouts) w.entries = dedupe(w.entries.map(e => ({ ...e, id: swap(e.id) })))
S.exWeights = Object.fromEntries(Object.entries(S.exWeights || {}).map(([id, v]) => [swap(id), v]))
const missing = [...new Set(S.routines.flatMap(r => r.ex.map(e => e.id)))].filter(id => !ANIM3D_APPROVED[id])
if (missing.length) throw new Error('no approved 3D movement for: ' + missing.map(id => `${id} ${EXIDX[id]?.n}`).join(', '))

// Today trains Push Day, whatever weekday the pictures are taken on; no session of today yet.
const push = S.routines.find(r => /push/i.test(r.name)) || S.routines[0]
S.week = { ...S.week, [now.getDay()]: push.id }
S.dayPlan = {}
S.workouts = S.workouts.filter(w => w.d !== today)
Object.assign(S, {
  unit: 'kg', lang: 'en', weighIn: false, _ts: Date.now(), seasonal: { christmas: 'off', christmasWorkout: false, halloween: 'off', halloweenWorkout: false, },
  nutrition: { profile: cleanNutrition({ sex: 'male', birthYear: now.getFullYear() - 34, heightCm: 180, activity: 'moderate', goal: 'lose' }) },
  coach: { profile: { goal: 'muscle', experience: 'regular', daysPerWeek: 3, sessionMin: 60, equipment: [] }, consent: null, log: [] },
})
const food = [
  ['Oats with banana and milk', 420, 16, 68, 9, '07:40'], ['Chicken, rice and salad', 640, 48, 72, 16, '12:30'],
  ['Greek yogurt with honey', 190, 15, 22, 4, '16:10'],
]
S.foodLog = Object.fromEntries(food.map(([name, kcal, protein, carbs, fat, at], i) => {
  const t = new Date(`${today}T${at}:00`).getTime()
  return ['fpress' + i, { ...cleanFood({ d: today, name, kcal, protein, carbs, fat, qty: 1, unit: 'portion', src: 'me' }, t), at: t, _ts: t }]
}))
S.habitLog = { [today]: { water: 1250, meals: [], _ts: Date.now() } }
for (const w of S.workouts) withEnergy(S, w)

/* ---------------- what every scene starts with ---------------- */
const PRELUDE = `
const sleep = ms => new Promise(r => setTimeout(r, ms));
const until = async (fn, ms = 20000) => { const t = Date.now(); while (Date.now() - t < ms) { let v = null; try { v = fn() } catch (e) {} if (v) return v; await sleep(250) } return null };
const all = sel => [...document.querySelectorAll(sel)];
const byText = (sel, re) => all(sel).find(e => re.test((e.textContent || '').trim()));
const tap = async (find, ms) => { const el = await until(find, ms); if (el) { el.scrollIntoView({ block: 'center' }); await sleep(150); el.click() } await sleep(500); return el };
const go = async hash => { location.hash = hash; await sleep(1200); window.scrollTo(0, 0); for (const s of all('main, .page, #app, .narrow')) s.scrollTop = 0 };
// Licensed stills and clips must not be in a published picture: blank any that shows, in red.
const guard = () => { for (const m of all('img, video')) { const src = m.currentSrc || m.src || ''; if (/exercise-media\\/(still|clip)\\/|opengym-pack:/.test(src)) { m.style.visibility = 'hidden'; (m.parentElement || m).style.outline = '6px solid red' } } };
setInterval(guard, 300);
await until(() => document.querySelector('#tabbar'), 30000);
await sleep(800);
`
const SIGNED_IN = `
// As someone signed in sees it: the Messages button in the tab bar is only there with an account on a server that has
// the Message Center (lib/messages-api.js messagesOn). The page's own store is asked for it, for this run only: nothing
// is saved, and no server is asked anything.
const main = document.querySelector('script[type=module][src]').src;
const parts = [...(await (await fetch(main)).text()).matchAll(/from\\s*["'\`](\\.\\/[^"'\`]+\\.js)["'\`]/g)].map(m => new URL(m[1], main).href);
const app = (await Promise.all([main, ...new Set(parts)].map(u => import(u)))).flatMap(m => Object.values(m));
const store = app.find(v => typeof v === 'function' && v.getState && v.getState().S);
if (!store) throw new Error('no store');
store.setState({ user: { id: 'press', name: 'Alex' }, config: { ...store.getState().config, messages: true } });
if (!await until(() => document.querySelector('#tabbar .msgc'), 5000)) throw new Error('no Messages button');
await sleep(400);
`
// Not in a session: it is saved as it goes, a made-up account has no server to save to, and the screen would say so. It
// has no tab bar either.
const scene = (name, body) => `(async () => {${PRELUDE}${name === 'workout' ? '' : SIGNED_IN}\n${body}\n})().catch(e => { document.title = 'press: ' + e.message })`

// The Train today sheet up to its plan, with nothing licensed left in the list.
const TRAIN = `
await go('#/workout');
await tap(() => byText('button', /^Train today/));
await tap(() => byText('.qs-regions .chip', /^chest$/i));
await tap(() => byText('.qs-regions .chip', /^arms$/i));
await tap(() => byText('.qs .seg button', /^heavy$/i));
`
const PLAN = TRAIN + `
await tap(() => byText('button', /^Plan my session/));
await until(() => document.querySelector('.qs-item'));
await sleep(1500);
for (const row of all('.qs-item')) if (!row.querySelector('img.thumb.t3d')) row.querySelector('button[aria-label^="Remove"]')?.click();
await sleep(600);
`
const SCENES = {
  home: `await go('#/home');`,
  stats: `await go('#/stats');`,
  nutrition: `await go('#/nutrition');`,
  plan: `await go('#/plan');`,
  'train-pick': TRAIN + `
await sleep(400);
for (let e = document.querySelector('.qs-regions'); e; e = e.parentElement) if (e.scrollTop) e.scrollTop = 0;`,
  'train-plan': PLAN,
  exercise: PLAN + `
await tap(() => document.querySelector('.qs-thumb'));
await until(() => document.querySelector('.ex3d canvas, .ex3d-view canvas'), 20000);
await sleep(3500);`,
  // For App Review: where Pro is sold. The account is made up; the prices are the App Store's own, asked by the app
  // through StoreKit, so with none from Apple the screen has no prices and the picture is of no use.
  membership: `
const auth = app.find(v => typeof v === 'function' && /^function [\\w$]+\\(([\\w$]+),([\\w$]+)\\)\\{[\\w$]+=\\1\\|\\|(""|''|\`\`),[\\w$]+=\\2\\|\\|null\\}$/.test(String(v)));
if (!auth) throw new Error('no setRemoteAuth');
const real = window.fetch.bind(window);
window.fetch = (u, o) => String(u?.url || u).startsWith('https://press.invalid') ? Promise.resolve(new Response(JSON.stringify(String(u).includes('/api/billing')
  ? { plan: { plan: 'free', name: 'Free', ai: false, credits: 0, monthly: 0, until: null }, subscription: null, prices: [], costs: {}, invoices: [], stripe: false,
    apple: { products: ${JSON.stringify(Object.entries(APPLE_PRODUCTS).map(([id, p]) => ({ id, ...p })))}, token: '00000000-0000-4000-8000-000000000000' } } : { unread: 0 }), { status: 200, headers: { 'content-type': 'application/json' } })) : real(u, o);
auth('https://press.invalid', 'press');
await go('#/membership');`,
  // Last: it starts a session, and a running session changes what the other screens show.
  workout: `
await go('#/workout');
await tap(() => byText('button', /^Start Push Day/) || byText('.item', /Push Day/));
await until(() => document.querySelector('.ex3d canvas, .ex3d-view canvas'), 25000);
await sleep(3500);`,
}

fs.mkdirSync(out, { recursive: true })
// Stamped when it runs, not when it was written: the app keeps a copy of its state in a file and
// takes whichever is newer at the next start, so a seed older than the last run would lose.
fs.writeFileSync(path.join(out, 'seed.js'), `(() => {
  const state = JSON.parse(${JSON.stringify(JSON.stringify(S))});
  state._ts = Date.now();
  localStorage.clear();
  localStorage.setItem('gym_guest', '1');
  localStorage.setItem('gym_state_v1', JSON.stringify(state));
  location.reload();
})()`)
for (const [name, body] of Object.entries(SCENES)) fs.writeFileSync(path.join(out, name + '.js'), scene(name, body))
fs.writeFileSync(path.join(out, 'scenes.txt'), Object.keys(SCENES).filter(n => n !== 'membership').join('\n') + '\n')   // membership is for App Review, not the press page
console.log(`press scenes in ${out}: seed + ${Object.keys(SCENES).join(', ')} (${S.workouts.length} workouts, ${Math.round(JSON.stringify(S).length / 1024)} KB of state)`)
