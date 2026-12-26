/* What an exercise costs and what to start it with, worked out from the person's own body weight.
 *
 * Two answers, both deterministic, so the Coach (the plan builder, the chat agent) and the app
 * give the same number and a model never has to invent one:
 *
 *   exerciseKcal(ex, opts)    the calories of a prescription: sets × reps (or a hold, or minutes),
 *                             at the person's weight, with the load on the bar or the watts on the
 *                             bike taken into account.
 *   startingLoad(ex, opts)    what to put in the hands the first time: "8 kg per hand", "the empty
 *                             bar plus 5 kg a side", "about 60 W", or "your body is the load",
 *                             rounded to what their gym actually has.
 *
 * Energy. kcal per minute = MET × 3.5 × kg ÷ 200 (ACSM's metabolic equations). The MET is the
 * exercise library's measured one when it has it (library-data `met`), else the Compendium of
 * Physical Activities' value for its kind: resistance work 3.5 (small muscles), 4.5 (presses,
 * rows) and 5.0 (squats, deadlifts), calisthenics 3.8, vigorous body-weight conditioning 8.0,
 * stretching 2.3. Those values describe the exercise as it is done, sets with their short rests,
 * so they count for the working time (reps × a tempo) and for up to a minute of rest after each
 * set; rest beyond that is standing about (1.5 MET). The load moves a lift's MET a little: the
 * value stands for a trained person's working weight, about twice a beginner's start, so the
 * start counts 0.85 × and a much heavier bar 1.15 × at most. The honest uncertainty here is
 * ±25 %, which `low` and `high` say. workoutKcal adds a whole session up
 * from the sets that were done, against the time it really took.
 * Cardio uses ACSM's equations when the machine says how hard: cycling VO2 = 7 + 10.8 × W/kg,
 * walking 3.5 + 0.1 × v, running 3.5 + 0.2 × v (v in m/min, ml/kg/min, ÷ 3.5 for METs).
 * A carried load (a vest, a pack, dumbbells on a walk) counts as body weight it moves.
 *
 * Starting loads. A first working set of about 10 reps that leaves three in the tank (`rir`,
 * reps in reserve; core/quick-session.js asks for more or fewer by how hard the day should be):
 * about 65 % of an untrained lifter's one-rep max, from common strength standards as a share of body
 * weight (squat 0.75, deadlift 1.0, bench 0.5, overhead press 0.35, row 0.5, curl 0.2 … for men;
 * women about 55 % of that on upper-body lifts and 70 % on lower-body). Unknown sex takes the
 * middle. Someone coming back starts at 1.25 ×, someone training regularly at 1.5 × (they have
 * history the app reads first; this is for a lift they have not logged). With a one-rep max
 * estimated from their own sets the answer comes from that instead. Either way the weight is the
 * one-rep max ÷ (1 + (reps + rir) / 30) (Epley, solved for the load); a max that is only a
 * standard is a guess, so it is taken 7 % lighter and never closer than two reps to failure. It is always rounded DOWN to
 * a weight their gym can make: the dumbbells they own, the bar plus pairs of their plates, or a
 * machine's usual 5 kg / 10 lb steps. Starting light is the point; the progression engine adds
 * weight from the first session on.
 */
// Pure: every function takes the exercise as a library row ({ id, n, eq, tg, cat, met }: core
// library-data.js on the server, the app's own catalogue row plus its details' `met` on a phone),
// so the app can use it without loading the 640 KB library.

const LB = 0.45359237;
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const num = v => (Number.isFinite(Number(v)) ? Number(v) : null);
const pos = v => (num(v) > 0 ? num(v) : null);
const round1 = v => Math.round(v * 10) / 10;
const round2 = v => Math.round(v * 100) / 100;

/** kcal per minute at `met` for a body of `kg` (ACSM). */
export const kcalPerMin = (met, kg) => (met * 3.5 * kg) / 200;

/* ---------------- what kind of exercise this is ---------------- */

// The movement, from the name first (it says the most), then the target muscle. Order matters:
// "leg curl" before "curl", "split squat" before "squat", "rdl" before "row".
const PATTERNS = [
  ['legpress', /\bleg press\b|\bhack squat\b|\bsled\b.*\bpress\b/],
  ['legcurl', /\bleg curl\b|\bhamstring curl\b|\bnordic\b/],
  ['legext', /\bleg extension\b/],
  ['calf', /\bcalf\b|\bcalves\b/],
  ['thrust', /\bhip thrust\b|\bglute bridge\b|\bbridge\b/],
  ['lunge', /\blunge|\bsplit squat\b|\bstep[ -]?up\b|\bbulgarian\b/],
  ['olympic', /\bclean\b|\bsnatch\b|\bjerk\b|\bhigh pull\b/],
  ['swing', /\bswing\b/],
  ['carry', /\bcarry\b|\bfarmers?\b|\bwalk\b.*\b(dumbbell|kettlebell|weight)|\bsuitcase\b/],
  ['hinge', /\bdeadlift\b|\brdl\b|\bromanian\b|\bgood ?morning\b|\brack pull\b|\bstiff[ -]leg/],
  ['squat', /\bsquat\b/],
  ['shrug', /\bshrug\b/],
  ['raise', /\bupright row\b/],
  ['pulldown', /\bpull[ -]?down\b|\bpullover\b/],
  ['pull', /\bpull[ -]?up\b|\bchin[ -]?up\b|\bmuscle[ -]?up\b/],
  ['row', /\brow\b|\browing\b/],
  ['triceps', /\btriceps?\b|\bskull ?crusher\b|\bpush[ -]?down\b|\bkick ?back\b|\bfrench press\b|\bjm press\b/],
  ['curl', /\bcurl\b/],
  ['fly', /\bfly\b|\bflye\b|\bpec deck\b|\bcross ?over\b/],
  ['raise', /\blateral raise\b|\bfront raise\b|\brear delt\b|\breverse fly\b|\bside raise\b|\by[ -]raise\b|\bupright row\b|\braise\b/],
  ['press_v', /\b(overhead|shoulder|military|arnold|push|landmine) press\b|\bpress overhead\b|\bseated press\b|\bz press\b/],
  ['press_h', /\bbench\b|\bchest press\b|\bfloor press\b|\bpress\b|\bpush[ -]?up\b|\bdip\b/],
  ['core', /\bcrunch\b|\bsit[ -]?up\b|\bab\b|\btwist\b|\bwood ?chop\b|\bside bend\b|\bleg raise\b|\bplank\b|\brollout\b/],
];
const BY_TARGET = {
  quads: 'squat', glutes: 'thrust', hamstrings: 'hinge', adductors: 'squat', abductors: 'raise',
  pectorals: 'press_h', delts: 'press_v', lats: 'pulldown', 'upper back': 'row', traps: 'shrug',
  biceps: 'curl', triceps: 'triceps', forearms: 'curl', calves: 'calf', abs: 'core', 'serratus anterior': 'press_h',
  spine: 'hinge', 'levator scapulae': 'shrug', 'cardiovascular system': 'cardio',
};

/** The movement pattern of a library row: squat, hinge, press_h, curl … or null. */
export function patternOf(ex) {
  const n = String(ex?.n || '').toLowerCase();
  for (const [p, re] of PATTERNS) if (re.test(n)) return p;
  return BY_TARGET[String(ex?.tg || '').toLowerCase()] || null;
}

const LARGE = new Set(['squat', 'hinge', 'legpress', 'lunge', 'thrust', 'olympic', 'swing', 'carry', 'pull']);
const MEDIUM = new Set(['press_h', 'press_v', 'row', 'pulldown', 'legcurl', 'legext']);

const MACHINES = { 'stationary bike': 'bike', 'elliptical machine': 'elliptical', 'stepmill machine': 'stepmill', 'skierg machine': 'skierg', 'upper body ergometer': 'arm_ergometer' };
// The Compendium of Physical Activities (2024), at a moderate effort, for machines without a
// reading of how hard: stationary cycling 6.8, elliptical 5.0, stair machine 9.0, rowing / ski
// ergometer 7.0, arm ergometer 4.3, treadmill walk 3.5, run 9.0, rope 11.0.
const CARDIO_MET = { bike: 6.8, elliptical: 5.0, stepmill: 9.0, skierg: 7.0, rower: 7.0, arm_ergometer: 4.3, walk: 3.5, run: 9.0, rope: 11.0 };
const CAT_MET = {
  calisthenics: 3.8, plyometrics: 8.0, cardio: 7.0, isometric: 2.8, mobility: 2.3, stretching: 2.3,
  yoga: 2.5, pilates: 3.0, rehab: 2.5, combat: 5.5, olympic: 6.0,
};
const VIGOROUS = /\bburpee|\bjump|\bjack\b|\bmountain climber|\bsprint|\bhigh knees|\bskater|\bbear crawl|\bbattle rope|\bair bike\b|\bshadow ?box/;

/** Which machine or activity a cardio row is: bike, run, walk, elliptical … */
function cardioKind(ex) {
  const n = String(ex?.n || '').toLowerCase();
  if (MACHINES[ex?.eq]) return MACHINES[ex.eq];
  if (/\b(stationary |exercise |spin |recumbent )?bike\b|\bcycl/.test(n) && !/\bair bike\b|\bbicycle crunch/.test(n)) return 'bike';
  if (/\browing machine\b|\brower\b|\berg\b/.test(n)) return 'rower';
  if (/\brun\b|\brunning\b|\bjog/.test(n)) return 'run';
  if (/\bwalk\b|\bwalking\b|\btreadmill\b|\bhike\b/.test(n)) return 'walk';
  if (/\bjump rope\b|\bskipping\b/.test(n) || ex?.eq === 'rope') return 'rope';
  return null;
}

/**
 * What a library row (or an id) is, for these numbers:
 * { id, name, kind: 'lift'|'body'|'cardio'|'gentle', load: 'barbell'|'dumbbell'|'kettlebell'|
 *   'stack'|'plate'|'band'|'body'|'bike'|null, pattern, machine }
 */
export function describe(ex) {
  if (!ex || typeof ex !== 'object') return null;
  const eq = String(ex.eq || '').toLowerCase();
  const cat = String(ex.cat || '').toLowerCase();
  const pattern = patternOf(ex);
  const machine = cardioKind(ex);
  const base = { id: ex.id, name: ex.n, eq, cat, pattern, met: pos(ex.met) };
  if (machine && (cat === 'cardio' || MACHINES[eq] || machine === 'bike' || machine === 'run' || machine === 'walk')) {
    return { ...base, kind: 'cardio', load: machine === 'bike' ? 'bike' : null, machine };
  }
  if (['stretching', 'mobility', 'yoga', 'pilates', 'rehab'].includes(cat) || eq === 'massage ball' || eq === 'roller' && !pattern) {
    return { ...base, kind: 'gentle', load: null };
  }
  const load = ['barbell', 'olympic barbell', 'ez barbell', 'smith machine', 'trap bar', 'landmine'].includes(eq) ? 'barbell'
    : eq === 'dumbbell' ? 'dumbbell'
    : eq === 'kettlebell' ? 'kettlebell'
    : eq === 'assisted' || /\bassisted\b/.test(String(ex.n).toLowerCase()) && ['leverage machine', 'cable'].includes(eq) ? 'assist'
    : ['cable', 'leverage machine', 'sled machine'].includes(eq) ? 'stack'
    : ['weight plate', 'medicine ball', 'sandbag'].includes(eq) ? 'plate'
    // "weighted" is a plate held in the hands on a raise or a crunch, a vest or a belt otherwise.
    : eq === 'weighted' && ['raise', 'curl', 'triceps', 'shrug', 'core', 'fly'].includes(pattern) ? 'plate'
    : ['band', 'resistance band'].includes(eq) ? 'band'
    : null;
  if (load) return { ...base, kind: 'lift', load };
  return { ...base, kind: cat === 'cardio' || cat === 'plyometrics' ? 'cardio' : 'body', load: 'body', machine: null };
}

/* ---------------- starting loads ---------------- */

// An untrained man's one-rep max as a share of body weight, for the barbell version.
const BARBELL_1RM = {
  squat: 0.75, hinge: 1.0, legpress: 1.25, lunge: 0.4, thrust: 0.8, olympic: 0.45, swing: 0.25, carry: 0.5,
  press_h: 0.5, press_v: 0.35, row: 0.5, pulldown: 0.5, pull: 0.5, shrug: 0.75,
  curl: 0.2, triceps: 0.22, fly: 0.25, raise: 0.15, calf: 0.75, core: 0.15, legcurl: 0.35, legext: 0.45,
};
// One dumbbell as a share of the barbell lift (each hand, when two are used); a goblet squat is
// one bell in both hands.
const DUMBBELL_SHARE = { squat: 0.35, hinge: 0.3, lunge: 0.4, press_h: 0.4, press_v: 0.4, row: 0.55, curl: 0.55, triceps: 0.5, fly: 0.45, raise: 0.5, shrug: 0.35, carry: 0.5, calf: 0.3, thrust: 0.4, swing: 1, olympic: 0.4, core: 0.6 };
// A variation that is lighter than the lift its movement is named after.
const VARIANT = [[/\bromanian\b|\brdl\b|\bstiff[ -]leg/, 0.75], [/\bgood ?morning\b/, 0.4], [/\bfront squat\b/, 0.85], [/\boverhead squat\b/, 0.5], [/\bincline\b/, 0.85], [/\bclose[ -]grip\b/, 0.9], [/\bsumo\b/, 1], [/\bsingle[ -]leg\b|\bone[ -]leg\b/, 0.5]];
const LOWER = new Set(['squat', 'hinge', 'legpress', 'lunge', 'thrust', 'calf', 'legcurl', 'legext', 'swing', 'carry']);
const SEX = { male: { upper: 1, lower: 1 }, female: { upper: 0.55, lower: 0.7 }, unknown: { upper: 0.775, lower: 0.85 } };
const EXPERIENCE = { new: 1, returning: 1.25, regular: 1.5 };
const GUESS = 0.93;        // a one-rep max from a standard, not from their own sets: 7 % lighter
const GUESS_RIR = 2;       // and never closer than two reps to failure

const KG_BELLS = [2, 3, 4, 5, 6, 7, 8, 9, 10, 12, 14, 16, 18, 20, 22, 24, 26, 28, 30, 32, 34, 36, 38, 40, 45, 50];
const LB_BELLS = [3, 5, 8, 10, 12, 15, 20, 25, 30, 35, 40, 45, 50, 55, 60, 65, 70, 75, 80, 90, 100];
const KG_KETTLE = [4, 6, 8, 10, 12, 14, 16, 20, 24, 28, 32, 36, 40, 48];
const LB_KETTLE = [10, 15, 20, 25, 30, 35, 40, 45, 50, 55, 60, 70, 80, 90, 100];
const PLATES = { kg: [25, 20, 15, 10, 5, 2.5, 1.25], lb: [45, 35, 25, 10, 5, 2.5] };
const BARS = { kg: { barbell: 20, 'olympic barbell': 20, 'ez barbell': 10, 'smith machine': 9, 'trap bar': 25, landmine: 0 }, lb: { barbell: 45, 'olympic barbell': 45, 'ez barbell': 25, 'smith machine': 20, 'trap bar': 55, landmine: 0 } };
const STACK_STEP = { kg: 5, lb: 10 };
const LOOSE = { kg: [1, 2, 2.5, 4, 5, 8, 10, 15, 20], lb: [2.5, 5, 10, 15, 25, 35, 45] };

const sexOf = s => (s === 'male' || s === 'm' ? 'male' : s === 'female' || s === 'f' ? 'female' : 'unknown');
const sizes = (list, fallback) => {
  const out = [...new Set((Array.isArray(list) ? list : []).map(Number).filter(w => w > 0 && w < 1000))].sort((a, b) => a - b);
  return out.length ? out : fallback;
};
/** The heaviest of `list` at or below `w`, else the lightest. */
const floorTo = (list, w) => list.filter(x => x <= w + 1e-9).pop() ?? list[0];

const variantOf = d => (VARIANT.find(([re]) => re.test(String(d.name).toLowerCase())) || [null, 1])[1];
// One bell or two: a goblet squat and a one-arm row hold one, and so does a kettlebell lift unless
// its name says "double".
const oneBell = d => { const name = String(d.name).toLowerCase(); return d.load === 'kettlebell' ? !/\bdouble\b|\btwo\b|\balternat/.test(name) : /\bgoblet\b|\bone[ -]arm|\bsingle[ -]arm|\bswing\b/.test(name); };
/** What the weight in the hands is of the barbell lift of the same movement: one bell, a plate; 1 on a bar or a stack. */
function heldShare(d, pattern) {
  if (d.load === 'dumbbell' || d.load === 'kettlebell') return (DUMBBELL_SHARE[pattern] ?? 0.4) * (oneBell(d) && pattern !== 'row' ? 1.6 : 1);
  return d.load === 'plate' ? 0.5 : 1;
}

/**
 * An untrained person's one-rep max on `row`, as the app logs the lift (one dumbbell, the total on
 * the bar), in opts.unit. null for anything without a load of its own or without a body weight.
 */
export function standardMax(row, opts = {}) {
  const d = describe(row);
  const bodyKg = pos(opts.bodyKg);
  if (!d || d.kind !== 'lift' || !bodyKg || d.load === 'assist' || d.load === 'band' || BARBELL_1RM[d.pattern] == null) return null;
  const kg = bodyKg * BARBELL_1RM[d.pattern] * variantOf(d) * SEX[sexOf(opts.sex)][LOWER.has(d.pattern) ? 'lower' : 'upper'] * heldShare(d, d.pattern);
  return opts.unit === 'lb' ? kg / LB : kg;
}

/**
 * How strong someone is against that standard, from the lifts they have logged:
 * `lifts`: [{ row, e1rm }] (their best estimated max per exercise, in opts.unit).
 * → { upper, lower }: the middle (median) ratio of their max to the standard, for upper- and
 * lower-body lifts, each between 0.5 and 4; a side with nothing logged takes 80 % of the other.
 * null with nothing to go on. startingLoad uses it (opts.level) for the lifts they have NOT
 * logged, so someone who benches 70 kg is not handed a beginner's dumbbells for the incline press.
 */
export function strengthLevel(lifts, opts = {}) {
  const ratios = { upper: [], lower: [] };
  for (const l of lifts || []) {
    const std = standardMax(l?.row, opts);
    const d = std && pos(l.e1rm) ? describe(l.row) : null;
    if (d) ratios[LOWER.has(d.pattern) ? 'lower' : 'upper'].push(l.e1rm / std);
  }
  const mid = list => { if (!list.length) return null; const a = [...list].sort((x, y) => x - y); const m = a.length >> 1; return clamp(a.length % 2 ? a[m] : (a[m - 1] + a[m]) / 2, 0.5, 4); };
  const upper = mid(ratios.upper), lower = mid(ratios.lower);
  if (upper == null && lower == null) return null;
  return { upper: upper ?? Math.max(0.5, lower * 0.8), lower: lower ?? Math.max(0.5, upper * 0.8) };
}

/** The heaviest total a bar of `bar` plus pairs of `plates` makes at or below `target`. */
export function barTotal(target, bar, plates) {
  let side = Math.max(0, (target - bar) / 2), loaded = 0;
  for (const p of [...plates].sort((a, b) => b - a)) while (side - loaded >= p - 1e-9) loaded += p;
  return { total: round2(bar + 2 * loaded), perSide: round2(loaded) };
}

/**
 * What to start `ex` (a library row) with. opts: { bodyKg, sex, experience ('new'|'returning'|'regular'),
 * unit ('kg'|'lb'), gym: { dumbbells, plates, bar }, e1rm (their own estimate, in `unit`),
 * reps (the prescription, default 10), rir (reps left in the tank, default 3), level (how strong
 * they are against the standard, from strengthLevel; takes the place of `experience`) }.
 * → { weight, unit, each?, bar?, perSide?, watts?, note } | { weight: null, note } | null
 * `weight` is in `unit`, the way the app logs it: the total on the bar, one dumbbell for a
 * two-dumbbell lift (`each: true`), the stack's number on a machine.
 */
export function startingLoad(ex, opts = {}) {
  const d = describe(ex);
  if (!d) return null;
  const unit = opts.unit === 'lb' ? 'lb' : 'kg';
  const toUnit = kg => (unit === 'lb' ? kg / LB : kg);
  const bodyKg = pos(opts.bodyKg);
  const reps = clamp(Math.round(pos(opts.reps) || 10), 1, 30);
  if (d.kind === 'gentle') return { weight: null, unit, note: 'No load: move slowly and stay in a comfortable range.' };
  if (d.kind === 'cardio') {
    if (d.load === 'bike' && bodyKg) {
      // About 1 W per kg for someone new is a steady, talkable pace (~5 to 6 METs).
      const watts = Math.round(clamp(bodyKg * (sexOf(opts.sex) === 'female' ? 0.8 : 1) * (EXPERIENCE[opts.experience] || 1), 40, 250) / 5) * 5;
      return { weight: null, unit, watts, note: `About ${watts} W, a pace you can still talk at.` };
    }
    return { weight: null, unit, note: 'Start at a pace you can still talk at.' };
  }
  if (d.kind === 'body' || d.load === 'body') {
    if (/\bweighted\b/.test(String(d.name).toLowerCase())) return { weight: null, unit, note: 'Start with your body weight alone; add weight once 12 clean reps feel easy.' };
    return { weight: null, unit, note: 'Your body is the load.' };
  }
  if (d.load === 'band') return { weight: null, unit, note: 'Start with a light band.' };
  if (d.load === 'assist') {
    // The stack takes weight off: about half the body to begin with, less as they get stronger.
    if (!bodyKg) return { weight: null, unit, note: 'Start with plenty of help from the machine.' };
    const step = STACK_STEP[unit];
    const w = Math.max(step, Math.round(toUnit(bodyKg * 0.5) / step) * step);
    return { weight: w, unit, assist: true, note: `About ${w} ${unit} of help from the machine; less as you get stronger.` };
  }

  const pattern = d.pattern || 'press_h';
  const sx = SEX[sexOf(opts.sex)][LOWER.has(pattern) ? 'lower' : 'upper'];
  // How far above a beginner they are: measured on the lifts they logged, else by what they said.
  const xp = pos(opts.level?.[LOWER.has(pattern) ? 'lower' : 'upper']) || EXPERIENCE[opts.experience] || 1;
  // Their own estimated max wins when there is one; otherwise the standard for their body.
  const own = pos(opts.e1rm);
  let oneRm = own != null ? own : bodyKg ? toUnit(bodyKg * (BARBELL_1RM[pattern] ?? 0.3) * variantOf(d) * sx * xp) : null;
  if (oneRm == null) return { weight: null, unit, note: 'Start light: a weight you could lift 15 times, for 10.' };
  // Epley, solved for the weight: the load that leaves `rir` reps in the tank at `reps`.
  const rir = clamp(num(opts.rir) ?? 3, 0, 8);
  const work = own != null ? own / (1 + (reps + rir) / 30) : oneRm * GUESS / (1 + (reps + Math.max(rir, GUESS_RIR)) / 30);
  const gym = opts.gym || {};

  if (d.load === 'dumbbell' || d.load === 'kettlebell') {
    const single = oneBell(d);
    const share = own != null ? 1 : heldShare(d, pattern);
    const owned = sizes(d.load === 'dumbbell' ? gym.dumbbells : gym.kettlebells, d.load === 'dumbbell' ? (unit === 'lb' ? LB_BELLS : KG_BELLS) : (unit === 'lb' ? LB_KETTLE : KG_KETTLE));
    const w = floorTo(owned, work * share);
    const each = !single && pattern !== 'swing' && pattern !== 'squat' ? true : undefined;
    return { weight: w, unit, ...(each ? { each } : {}), note: each ? `${w} ${unit} in each hand.` : `One ${w} ${unit} ${d.load}.` };
  }
  if (d.load === 'barbell') {
    const bar = pos(gym.bar) ?? BARS[unit][d.eq] ?? BARS[unit].barbell;
    const plates = sizes(gym.plates, PLATES[unit]);
    if (work <= bar) return { weight: bar || null, unit, bar, perSide: 0, note: bar ? `The empty bar (${bar} ${unit}).` : 'Start light.' };
    const { total, perSide } = barTotal(work, bar, plates);
    return { weight: total, unit, bar, perSide, note: perSide ? `${total} ${unit}: the ${bar} ${unit} bar and ${perSide} ${unit} a side.` : `The empty bar (${bar} ${unit}).` };
  }
  if (d.load === 'stack') {
    const step = STACK_STEP[unit];
    const w = Math.max(step, Math.floor(work / step) * step);
    return { weight: w, unit, note: `About ${w} ${unit} on the stack. Machines differ: pick the plate where 10 reps feel easy.` };
  }
  // A plate, a medicine ball, a sandbag in the hands.
  const w = floorTo(LOOSE[unit], work * (own != null ? 1 : heldShare(d, pattern)));
  return { weight: w, unit, note: `A ${w} ${unit} ${d.eq === 'weighted' || !d.eq ? 'plate' : d.eq}.` };
}

/* ---------------- calories ---------------- */

const REST_IN_MET = 60;    // seconds of rest after a set that the exercise's MET already describes
const IDLE_MET = 1.5;      // standing about between efforts
const TEMPO = { olympic: 2, swing: 1.5, carry: 3, core: 2.5 };

/** The MET of an exercise when nothing says how hard: measured, else by its kind. */
export function baseMet(d) {
  if (!d) return null;
  if (d.met) return d.met;
  if (d.kind === 'cardio') return CARDIO_MET[d.machine] || (VIGOROUS.test(String(d.name).toLowerCase()) ? 8.0 : CAT_MET[d.cat] || CAT_MET.cardio);
  if (d.kind === 'lift') return LARGE.has(d.pattern) ? 5.0 : MEDIUM.has(d.pattern) ? 4.5 : 3.5;
  if (VIGOROUS.test(String(d.name).toLowerCase())) return 8.0;
  return CAT_MET[d.cat] || (LARGE.has(d.pattern) ? 5.0 : 3.8);
}

/** A cardio MET from the machine's reading: watts on a bike, km/h on foot. */
function cardioMet(d, { watts, speed, bodyKg }) {
  if (d.machine === 'bike' && pos(watts) && bodyKg) return (7 + 10.8 * watts / bodyKg) / 3.5;
  const v = pos(speed) ? speed * 1000 / 60 : null;  // m/min
  if (v && (d.machine === 'walk' || d.machine === 'run')) {
    const running = d.machine === 'run' ? v > 80 : v > 107;  // above ~6.4 km/h a walk becomes a run
    return (3.5 + (running ? 0.2 : 0.1) * v) / 3.5;
  }
  return null;
}

/**
 * The calories of one exercise as prescribed. opts: { bodyKg (required), sets, reps, sec (a hold
 * or a timed set), min (cardio minutes), rest (s between sets, default 90; 60 for body-weight
 * work), weight (the load, in `unit`), unit, watts, speed (km/h), sex, experience }.
 * → { kcal, low, high, minutes, met, basis } or null without a body weight.
 */
export function exerciseKcal(ex, opts = {}) {
  const d = describe(ex);
  const bodyKg = pos(opts.bodyKg);
  if (!d || !bodyKg) return null;
  const unit = opts.unit === 'lb' ? 'lb' : 'kg';
  const loadKg = pos(opts.weight) ? (unit === 'lb' ? opts.weight * LB : opts.weight) : 0;
  let met, active, rest = 0, idle = 0, basis;
  // Minutes without reps are continuous work, whatever the exercise (kettlebell swings for 10 min).
  if (!pos(opts.reps) && (pos(opts.min) || (d.kind === 'cardio' && !pos(opts.sets)))) {
    const minutes = pos(opts.min) || (pos(opts.sec) ? opts.sec / 60 : 10);
    met = cardioMet(d, { watts: pos(opts.watts), speed: pos(opts.speed), bodyKg }) || baseMet(d);
    active = minutes;
    basis = pos(opts.watts) && d.machine === 'bike' ? `ACSM cycling at ${opts.watts} W` : pos(opts.speed) ? `ACSM ${d.machine} at ${opts.speed} km/h` : `${round1(met)} MET for ${d.machine || 'cardio'}`;
  } else {
    const sets = clamp(Math.round(pos(opts.sets) || 3), 1, 30);
    const perSet = pos(opts.sec) ? opts.sec : clamp(Math.round(pos(opts.reps) || 10), 1, 200) * (TEMPO[d.pattern] || (d.kind === 'cardio' ? 1.5 : 3));
    active = sets * perSet / 60;
    const restSec = num(opts.rest) != null ? clamp(num(opts.rest), 0, 600) : d.kind === 'lift' ? 90 : 60;
    // Up to a minute of rest after a set is part of the exercise as the MET describes it; the
    // rest of a long rest is standing about.
    rest = (sets - 1) * Math.min(restSec, REST_IN_MET) / 60;
    idle = (sets - 1) * Math.max(0, restSec - REST_IN_MET) / 60;
    met = baseMet(d);
    // The MET is a lift at a trained person's working weight, about twice a beginner's start:
    // lighter than that costs less (0.85 × at the start), heavier a little more (1.15 × at most).
    if (d.kind === 'lift' && d.load !== 'assist' && loadKg > 0) {
      const ref = startingLoad(ex, { bodyKg, sex: opts.sex, unit: 'kg' })?.weight;
      if (pos(ref)) met *= clamp(0.7 + 0.15 * loadKg / ref, 0.8, 1.15);
    }
    basis = d.met ? `measured ${d.met} MET` : `${round1(met)} MET for ${d.kind === 'lift' ? 'resistance work' : d.cat || 'this kind of work'}`;
  }
  // A body-weight or cardio movement carries what it holds: a vest, a pack, a pair of dumbbells.
  const moved = d.kind === 'lift' && d.pattern !== 'carry' ? bodyKg : bodyKg + loadKg;
  const kcal = kcalPerMin(met, moved) * (active + rest) + kcalPerMin(IDLE_MET, bodyKg) * idle;
  return {
    kcal: Math.round(kcal), low: Math.round(kcal * 0.75), high: Math.round(kcal * 1.25),
    minutes: round1(active + rest + idle), met: round1(met), basis
  };
}

/**
 * The calories of a workout as it was done, from its logged sets.
 * `workout`: { start, end (ms), entries: [{ id, target: { restSec }, sets: [{ done, r, w, sec, min,
 * speed, sides: { L, R } }] }] } as the app saves it; only done sets count, warm-ups included.
 * opts: { rowOf(id) → library row (an exercise it does not know counts as general strength work),
 * bodyKg (required), unit ('kg'|'lb', of the set weights), speedUnit ('kmh'|'mph'), sex }.
 * Each exercise is exerciseKcal of what was done (its sets, their mean reps and weight, the rest
 * the plan gave it). Then the time it really took: minutes beyond what the sets and rests account
 * for are standing about (1.5 MET, an hour of them at most), and a session shorter than its sets
 * and rests add up to is taken down in proportion, by a quarter at most.
 * → { kcal, minutes, kg, ex: [kcal per entry, in order] } or null without a body weight.
 */
export function workoutKcal(workout, opts = {}) {
  const bodyKg = pos(opts.bodyKg);
  if (!bodyKg || !workout || !Array.isArray(workout.entries)) return null;
  const mean = list => (list.length ? list.reduce((a, b) => a + b, 0) / list.length : 0);
  const kmh = v => (pos(v) ? (opts.speedUnit === 'mph' ? v * 1.609344 : v) : null);
  let modelled = 0;
  const ex = workout.entries.map(en => {
    const row = (typeof opts.rowOf === 'function' && opts.rowOf(en?.id)) || { id: en?.id, n: '', cat: 'strength' };
    // A per-side set is one set of both sides' reps.
    const done = (Array.isArray(en?.sets) ? en.sets : []).map(s => {
      const L = s?.sides?.L, R = s?.sides?.R;
      if (L || R) { const both = [L, R].filter(x => x?.done); return both.length ? { r: both.reduce((a, x) => a + (pos(x.r) || 0), 0), w: mean(both.map(x => pos(x.w) || 0)) } : null; }
      return s?.done ? s : null;
    }).filter(Boolean);
    if (!done.length) return 0;
    const common = { bodyKg, unit: opts.unit, sex: opts.sex };
    let kcal = 0;
    const timed = done.filter(s => pos(s.min));
    for (const s of timed) { const e = exerciseKcal(row, { ...common, min: s.min, speed: kmh(s.speed) }); kcal += e.kcal; modelled += e.minutes; }
    const sets = done.filter(s => !pos(s.min));
    if (sets.length) {
      const reps = mean(sets.map(s => pos(s.r) || 0)), sec = mean(sets.map(s => pos(s.sec) || 0));
      const loads = sets.map(s => pos(s.w) || 0).filter(w => w > 0);
      const e = exerciseKcal(row, { ...common, sets: sets.length, reps: reps || undefined, sec: reps ? undefined : sec || undefined, rest: pos(en?.target?.restSec) ?? undefined, weight: loads.length ? mean(loads) : undefined });
      kcal += e.kcal; modelled += e.minutes;
    }
    return Math.round(kcal);
  });
  let kcal = ex.reduce((a, b) => a + b, 0);
  const real = (Number(workout.end) - Number(workout.start)) / 60000;
  const known = real >= 3 && real <= 600;
  if (known && modelled > 0) {
    if (real > modelled) kcal += kcalPerMin(IDLE_MET, bodyKg) * Math.min(real - modelled, 60);
    else kcal *= Math.max(0.75, real / modelled);
  }
  return { kcal: Math.round(kcal), minutes: Math.round(known ? real : modelled), kg: round1(bodyKg), ex };
}

/* ---------------- finding an exercise by name ---------------- */

const norm = s => String(s || '').toLowerCase().replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim();

/** Rows of `rows` matching `query` (an id or words of the name), best first, at most `max`.
 *  Among names holding every word, the plainest wins: fewest extra words (an equipment or muscle
 *  word counts less than a variation's), no "v. 2" or bracket, the commoner equipment, the
 *  classic exercises before the newer ones. "bench press" is the barbell one, not the band's. */
const EQ_RANK = { barbell: 0, dumbbell: 0.2, 'body weight': 0.3, cable: 0.4, 'leverage machine': 0.5, kettlebell: 0.5, 'smith machine': 0.6 };
const PLAIN_WORDS = new Set(['barbell', 'dumbbell', 'biceps', 'triceps', 'chest', 'standing', 'seated', 'lever', 'cable']);
export function findExercises(query, rows, max = 4) {
  const q = String(query || '').trim();
  const byId = rows.find(e => e.id === q);
  if (byId) return [byId];
  const want = norm(q);
  if (!want) return [];
  const words = want.split(' ');
  const scored = [];
  rows.forEach((e, i) => {
    const n = norm(e.n);
    if (n === want) { scored.push([-1, e]); return; }
    const have = n.split(' ');
    const same = (h, w) => h === w || h === w + 's' || h === w + 'es' || w === h + 's';
    if (!words.every(w => have.some(h => same(h, w)))) return;
    const extra = have.filter(h => !words.some(w => same(h, w))).reduce((a, h) => a + (PLAIN_WORDS.has(h) ? 0.5 : 1), 0);
    // The words together, in order ("leg press"), beat the same words apart ("leg twist press").
    const together = (' ' + n + ' ').includes(' ' + want + ' ') ? -0.75 : 0;
    const variant = /\(|\bv\. ?\d/.test(e.n) ? 1 : 0;
    const eq = words.some(w => String(e.eq || '').includes(w)) ? 0 : EQ_RANK[e.eq] ?? 0.8;
    scored.push([extra + variant + eq + together + 0.3 * i / rows.length, e]);
  });
  return scored.sort((a, b) => a[0] - b[0]).slice(0, max).map(([, e]) => e);
}
