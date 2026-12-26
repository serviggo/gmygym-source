/* A session for today from two answers: which body regions, and how hard.
 *
 * For someone who has no plan (and maybe no gym set up) and wants to train now. They pick regions
 * (chest, back, legs, shoulders, arms, core) and one of four efforts; this picks the exercises and
 * says how many sets and reps of each, with what rest and what weight. Pure and deterministic: the
 * same answers give the same session, and the app and the Coach can both call it. The exercises
 * are library rows ({ id, n, bp, tg, eq, cat }), the weights come from core/exercise-energy.js.
 *
 * How hard (EFFORTS). Each level sets the work on a main (multi-joint) lift, on a smaller
 * (single-joint) one, on a body-weight move and on a hold, and how many exercises the day has:
 *
 *              main lift   small lift   body weight   hold    rest (main / other)   left in the tank   exercises
 *   light      2 × 12      2 × 15       2 × 8         20 s    60 s / 45 s           5 reps             4
 *   medium     3 × 10      3 × 12       3 × 12        30 s    75 s / 60 s           3 reps             5
 *   heavy      4 × 8       3 × 12       4 × 15        45 s    120 s / 75 s          2 reps             6
 *   extreme    5 × 6       4 × 10       5 × 20        60 s    150 s / 90 s          1 rep              7
 *
 * A hard body-weight move (a pull-up, a dip, a one-leg squat) gets half the body-weight reps.
 *
 * The weight is the person's one-rep max ÷ (1 + (reps + reps left) / 30): from their own logged
 * sets when they have them, else from their body weight, sex and experience (exercise-energy.js
 * startingLoad), where a guessed max is taken lighter and never closer than two reps to failure.
 * That is about 59 %, 65 %, 70 % and 73 % of a guessed max for the four levels (64 %, 70 %, 75 %
 * and 81 % of a known one), rounded DOWN to what their gym has. So "extreme" for someone new is
 * more sets and more exercises, not a weight nobody has seen them lift.
 *
 * How many exercises. The level's count, or one per region if that is more; never more than a
 * region has to offer. They are dealt round the regions in turn, so two regions on a heavy day get
 * three each, and trained region by region, big lifts first.
 *
 * Which exercises (PLAN). Each region has an ordered list of movements a session of it is built
 * from (a press, an incline press, a fly…), each with the well-known exercises that do it, in
 * order of preference. The first one the person can do (`can`: their gym's equipment, when they
 * have set one up) and has not rated down (`avoid`) is taken; when none of the named ones fits,
 * the plainest exercise of that region and movement they can do stands in.
 */
import { describe, patternOf, startingLoad, exerciseKcal } from './exercise-energy.js';

export const REGIONS = ['chest', 'back', 'legs', 'shoulders', 'arms', 'core'];
const REGION_OF_BP = { chest: 'chest', back: 'back', 'upper legs': 'legs', 'lower legs': 'legs', shoulders: 'shoulders', 'upper arms': 'arms', 'lower arms': 'arms', waist: 'core' };
/** The region a library row trains, or null (cardio, neck). */
export const regionOf = row => REGION_OF_BP[row?.bp] || null;

export const EFFORT_LEVELS = ['light', 'medium', 'heavy', 'extreme'];
export const EFFORTS = Object.freeze({
  light:   { main: [2, 12], small: [2, 15], body: [2, 8],  hold: 20, rest: 60,  restSmall: 45, rir: 5, exercises: 4 },
  medium:  { main: [3, 10], small: [3, 12], body: [3, 12], hold: 30, rest: 75,  restSmall: 60, rir: 3, exercises: 5 },
  heavy:   { main: [4, 8],  small: [3, 12], body: [4, 15], hold: 45, rest: 120, restSmall: 75, rir: 2, exercises: 6 },
  extreme: { main: [5, 6],  small: [4, 10], body: [5, 20], hold: 60, rest: 150, restSmall: 90, rir: 1, exercises: 7 },
});
export const effortOf = v => (EFFORT_LEVELS.includes(v) ? v : 'medium');

// Multi-joint movements get the main prescription; the rest (a curl, a raise, a fly, a calf
// raise, a crunch) the smaller one.
const HARD_BODY = /\bpull[ -]?up\b|\bchin[ -]?up\b|\bmuscle[ -]?up\b|\bdip\b|\bpistol\b|\bhandstand\b|\bone[ -](arm|leg)\b|\bsingle[ -](arm|leg)\b|\barcher\b|\bnordic\b|\bhanging\b|\bl[ -]sit\b|\bdragon flag\b/;
const MAIN = new Set(['squat', 'hinge', 'legpress', 'lunge', 'thrust', 'olympic', 'swing', 'carry', 'pull', 'press_h', 'press_v', 'row', 'pulldown']);

// The movements a session of each region is built from, most important first, each with the
// exercises that do it best known first (library ids). [patterns, ids].
const PLAN = {
  chest: [
    [['press_h'], ['0025', '0289', '0576', '0662']],          // barbell / dumbbell bench press, lever chest press, push-up
    [['press_h'], ['0314', '0047', '0493']],                  // dumbbell / barbell incline bench press, incline push-up
    [['fly'], ['0308', '0188', '0596']],                      // dumbbell fly, cable middle fly, lever seated fly
    [['press_h', 'pull'], ['0251', '0662', '0576']],          // chest dip, push-up, lever chest press
    [['fly', 'pulldown'], ['0155', '0188']],                  // cable cross-over, cable middle fly
  ],
  back: [
    [['pulldown', 'pull'], ['0198', '0652', '0017']],         // cable pulldown, pull-up, assisted pull-up
    [['row'], ['0027', '0293', '0861', '0499']],              // barbell / dumbbell bent over row, cable seated row, inverted row
    [['row'], ['0861', '0292', '0499']],                      // cable seated row, dumbbell one arm row, inverted row
    [['hinge'], ['0489']],                                    // hyperextension
    [['shrug'], ['0406']],                                    // dumbbell shrug
  ],
  legs: [
    [['squat'], ['0043', '1760', '1197']],                    // barbell squat, dumbbell goblet squat, squat
    [['hinge'], ['0085', '1459', '0032']],                    // barbell / dumbbell romanian deadlift, barbell deadlift
    [['legpress', 'lunge'], ['0739', '0336', '1460']],        // leg press, dumbbell lunge, walking lunge
    [['legcurl', 'thrust'], ['0586', '0599', '1060']],        // lying / seated leg curl, barbell hip thrust
    [['calf'], ['0605', '0417', '1373']],                     // standing calf raise: machine, dumbbell, body weight
    [['legext', 'lunge'], ['0585', '1460']],                  // leg extension, walking lunge
  ],
  shoulders: [
    [['press_v'], ['0405', '0091', '0603']],                  // dumbbell seated shoulder press, barbell overhead press, lever shoulder press
    [['raise'], ['0334', '0178']],                            // dumbbell / cable lateral raise
    [['fly', 'raise', 'row'], ['0378', '0383', '0380', '0993']],  // dumbbell rear fly, reverse fly, rear lateral raise, band reverse fly
    [['raise'], ['0310']],                                    // dumbbell front raise
  ],
  arms: [
    [['curl'], ['0294', '0031', '0868']],                     // dumbbell biceps curl, barbell curl, cable curl
    [['triceps', 'press_h'], ['0201', '0351', '0814', '0129']],   // cable pushdown, dumbbell lying triceps extension, triceps dip, bench dip
    [['curl'], ['0313', '0868', '0031']],                     // dumbbell hammer curl, cable curl, barbell curl
    [['triceps', 'press_h'], ['0430', '0351', '0129']],       // dumbbell standing / lying triceps extension, bench dip
  ],
  core: [
    [['core'], ['0274', '0001']],                             // crunch, 3/4 sit-up
    [['core'], ['0463']],                                     // front plank
    [['raise', 'core'], ['0620', '0472']],                    // lying leg raise, hanging leg raise
    [['core'], ['0687', '0003', '0276']],                     // russian twist, air bike, dead bug
  ],
};

const EQ_RANK = { barbell: 0, dumbbell: 0.2, 'body weight': 0.3, cable: 0.4, 'leverage machine': 0.5, 'sled machine': 0.5, kettlebell: 0.6, 'smith machine': 0.6 };
/** How plain an exercise is: few words, common equipment, no "v. 2" or bracket. Lower is plainer. */
const plainness = (row, at, n) => String(row.n || '').split(/\s+/).length + (/\(|\bv\. ?\d/.test(row.n || '') ? 2 : 0) + (EQ_RANK[row.eq] ?? 0.8) + 0.3 * at / n;

/**
 * The exercises of the day. `rows`: the library. → [{ region, row }], region by region.
 * opts: { can(row) → boolean (default: everything), avoid: Set of ids to leave out }.
 */
export function pickExercises(rows, regions, effort, { can = () => true, avoid = new Set() } = {}) {
  const want = REGIONS.filter(r => (regions || []).includes(r));
  if (!want.length) return [];
  const byId = new Map(rows.map(r => [r.id, r]));
  const ok = row => !!row && !row.custom && !avoid.has(row.id) && can(row);
  const taken = new Set();
  // What each region can offer, slot by slot: the first named exercise that fits, else the
  // plainest of the region doing that movement.
  const pool = new Map(want.map(r => [r, null]));
  const poolOf = region => {
    if (!pool.get(region)) pool.set(region, rows.map((row, i) => [row, i]).filter(([row]) => regionOf(row) === region && ok(row) && describe(row)?.kind !== 'gentle'));
    return pool.get(region);
  };
  const fill = (region, [patterns, ids]) => {
    for (const id of ids) { const row = byId.get(id); if (ok(row) && !taken.has(id)) return row; }
    const fits = poolOf(region).filter(([row]) => !taken.has(row.id) && patterns.includes(patternOf(row)));
    if (!fits.length) return null;
    return fits.sort((a, b) => plainness(a[0], a[1], rows.length) - plainness(b[0], b[1], rows.length))[0][0];
  };
  const budget = Math.max(EFFORTS[effortOf(effort)].exercises, want.length);
  const picked = new Map(want.map(r => [r, []]));
  const next = new Map(want.map(r => [r, 0]));
  let total = 0, progressed = true;
  while (total < budget && progressed) {
    progressed = false;
    for (const region of want) {
      if (total >= budget) break;
      let row = null;
      while (!row && next.get(region) < PLAN[region].length) { row = fill(region, PLAN[region][next.get(region)]); next.set(region, next.get(region) + 1); }
      if (!row) continue;
      taken.add(row.id); picked.get(region).push(row); total++; progressed = true;
    }
  }
  // A region none of whose movements fit (a gym with next to nothing): its plainest exercise.
  for (const region of want) {
    if (picked.get(region).length) continue;
    const any = poolOf(region).filter(([row]) => !taken.has(row.id)).sort((a, b) => plainness(a[0], a[1], rows.length) - plainness(b[0], b[1], rows.length))[0];
    if (any) { taken.add(any[0].id); picked.get(region).push(any[0]); }
  }
  return want.flatMap(region => picked.get(region).map(row => ({ region, row })));
}

/**
 * How one exercise is done at `effort`: sets, reps (or a hold, when the caller times it), rest,
 * and the weight for this person. opts are startingLoad's ({ bodyKg, sex, experience, unit, gym,
 * e1rm }); `hold` says whether the app times this exercise (true) or counts it (false); left
 * out, an isometric exercise is timed.
 * → { sets, reps, sec, rest, weight (in opts.unit, null without a load), each, assist, start, kcal, minutes }
 */
export function prescribe(row, effort, opts = {}) {
  const E = EFFORTS[effortOf(effort)];
  const d = describe(row);
  if (!d) return null;
  const timed = opts.hold != null ? !!opts.hold : d.cat === 'isometric';
  const loaded = d.kind === 'lift';
  const main = loaded && MAIN.has(d.pattern);
  const hard = !loaded && HARD_BODY.test(String(d.name).toLowerCase());
  const [sets, reps] = timed ? [E.body[0], 0] : !loaded ? [E.body[0], hard ? Math.ceil(E.body[1] / 2) : E.body[1]] : main ? E.main : E.small;
  const rest = main ? E.rest : E.restSmall;
  const start = loaded ? startingLoad(row, { ...opts, reps, rir: E.rir }) : startingLoad(row, opts);
  const weight = start?.weight > 0 ? start.weight : null;
  const energy = exerciseKcal(row, { ...opts, sets, reps: reps || undefined, sec: timed ? E.hold : undefined, rest, weight: weight && !start.assist ? weight : undefined });
  return {
    sets, reps, sec: timed ? E.hold : 0, rest, weight,
    ...(start?.each ? { each: true } : {}), ...(start?.assist ? { assist: true } : {}),
    start: start || null, kcal: energy?.kcal ?? null,
    // The time it takes whether or not a body weight is known: work plus rest.
    minutes: energy?.minutes ?? Math.round((sets * (timed ? E.hold : reps * 3) + (sets - 1) * rest) / 6) / 10,
  };
}

/** What a list of prescriptions adds up to: { minutes, kcal (null when none is known), sets }. */
export function totalsOf(items) {
  const list = (items || []).filter(Boolean);
  const kcal = list.every(i => i.kcal == null) ? null : list.reduce((a, i) => a + (i.kcal || 0), 0);
  // A minute between exercises to change station.
  const minutes = list.reduce((a, i) => a + (i.minutes || 0), 0) + Math.max(0, list.length - 1);
  return { minutes: Math.round(minutes), kcal: kcal == null ? null : Math.round(kcal), sets: list.reduce((a, i) => a + (i.sets || 0), 0) };
}
