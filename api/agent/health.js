// What the coach may read from Apple Health: one row a day of plain totals and averages, sent by
// the phone (lib/health-coach.js) only while the person's "Apple Health records" switch is on, and
// deleted from here the moment it goes off. No single samples, no source apps, no clinical records.
const RANGES = {
  steps: [0, 200000], activeKcal: [0, 20000], restingKcal: [0, 10000], distanceKm: [0, 500], flights: [0, 2000], exerciseMin: [0, 1440],
  restingHr: [20, 220], walkingHr: [20, 240], hrv: [1, 400], vo2max: [5, 100], respRate: [3, 70], spo2: [50, 100],
  weightKg: [20, 400], bodyFatPct: [2, 80], leanKg: [10, 200],
  sleepMin: [0, 1440], deepMin: [0, 1440], remMin: [0, 1440], coreMin: [0, 1440], awakeMin: [0, 1440],
  workouts: [0, 30], workoutMin: [0, 1440], workoutKcal: [0, 20000],
};
export const HEALTH_METRICS = Object.freeze(Object.keys(RANGES));
export const MAX_HEALTH_DAYS = 400;
const DAY = /^\d{4}-\d{2}-\d{2}$/;
const round = v => Math.round(v * 100) / 100;

/** The rows a phone sent, whatever is not a known metric in a believable range left out. */
export function cleanHealthDays(days) {
  const out = new Map();
  for (const d of Array.isArray(days) ? days.slice(0, MAX_HEALTH_DAYS) : []) {
    if (!d || !DAY.test(String(d.day)) || Number.isNaN(Date.parse(d.day))) continue;
    const m = {};
    for (const [k, [lo, hi]] of Object.entries(RANGES)) {
      const v = d[k];
      if (typeof v === 'number' && Number.isFinite(v) && v >= lo && v <= hi) m[k] = round(v);
    }
    if (Object.keys(m).length) out.set(d.day, m);
  }
  return [...out].map(([day, metrics]) => ({ day, metrics }));
}

/** For each metric of `rows` ({ day, ...metrics }, oldest first): days, average, lowest, highest, first, last, change. */
export function summarizeHealth(rows, metrics = HEALTH_METRICS) {
  const out = {};
  for (const k of metrics) {
    const vals = rows.filter(r => Number.isFinite(r[k])).map(r => r[k]);
    if (!vals.length) continue;
    out[k] = { days: vals.length, avg: round(vals.reduce((a, b) => a + b, 0) / vals.length), min: Math.min(...vals), max: Math.max(...vals), first: vals[0], last: vals.at(-1), change: round(vals.at(-1) - vals[0]) };
  }
  return out;
}

/** Calendar weeks' averages of `rows`, for a range too long to read day by day. */
export function weeklyHealth(rows) {
  const weeks = new Map();
  for (const r of rows) {
    const d = new Date(r.day + 'T00:00:00Z');
    d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7));
    const key = d.toISOString().slice(0, 10);
    if (!weeks.has(key)) weeks.set(key, []);
    weeks.get(key).push(r);
  }
  return [...weeks].map(([week, list]) => ({ week, ...Object.fromEntries(Object.entries(summarizeHealth(list)).map(([k, s]) => [k, s.avg])) }));
}

export async function saveHealthDays(db, uid, days) {
  for (const { day, metrics } of days) {
    await db.query(`insert into agent_health_days (uid, day, metrics, updated_at) values ($1, $2, $3, now())
      on conflict (uid, day) do update set metrics = excluded.metrics, updated_at = now()`, [uid, day, JSON.stringify(metrics)]);
  }
  return days.length;
}
export async function readHealthDays(db, uid, from, to) {
  const r = await db.query(`select to_char(day, 'YYYY-MM-DD') as day, metrics from agent_health_days where uid = $1 and day >= $2 and day <= $3 order by day`, [uid, from, to]);
  return r.rows.map(x => ({ day: x.day, ...x.metrics }));
}
export const deleteHealthDays = (db, uid) => db.query('delete from agent_health_days where uid = $1', [uid]);

const BMI_BANDS = [[18.5, 'underweight'], [25, 'healthy range'], [30, 'overweight'], [Infinity, 'obesity']];

/** Body numbers worked out by fixed formulas, so the model never does this arithmetic itself. */
export function bodyNumbers({ kg, cm, age = null, sex = null, activityFactor = null, restingEnergy, series = [] }) {
  const out = {};
  if (kg > 0 && cm > 0) {
    const m = cm / 100, bmi = kg / (m * m);
    out.bmi = round(bmi);
    out.bmiCategory = BMI_BANDS.find(([top]) => bmi < top)[1];
    out.healthyWeightKg = { from: round(18.5 * m * m), to: round(24.9 * m * m) };
    out.bmiNote = 'BMI ignores muscle: a muscular person can read high. It is a rough screen, not a diagnosis.';
  }
  const rest = kg && cm && age != null ? restingEnergy({ sex, kg, cm, age }) : null;
  if (rest != null) {
    out.restingKcal = Math.round(rest);
    if (activityFactor) out.maintenanceKcal = Math.round(rest * activityFactor);
  }
  const perWeek = days => {
    const end = series.at(-1); if (!end) return null;
    const cut = Date.parse(end.day) - days * 864e5;
    const part = series.filter(s => Date.parse(s.day) >= cut);
    if (part.length < 3) return null;
    const x0 = Date.parse(part[0].day), xs = part.map(s => (Date.parse(s.day) - x0) / 864e5), ys = part.map(s => s.kg);
    const mx = xs.reduce((a, b) => a + b, 0) / xs.length, my = ys.reduce((a, b) => a + b, 0) / ys.length;
    const den = xs.reduce((a, x) => a + (x - mx) ** 2, 0);
    return den ? { kgPerWeek: round(7 * xs.reduce((a, x, i) => a + (x - mx) * (ys[i] - my), 0) / den), weighIns: part.length } : null;
  };
  const t14 = perWeek(14), t28 = perWeek(28), t90 = perWeek(90);
  if (t14 || t28 || t90) out.weightTrend = { last14Days: t14, last28Days: t28, last90Days: t90 };
  return out;
}
