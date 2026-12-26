// Everyone's thumbs and comments on exercises, for the owner (GET /api/admin/exercise-feedback).
// Each person keeps theirs in their own state document (S.exFeedback, frontend
// lib/exercise-feedback.js); this reads them all and puts them together per exercise, the most
// disliked first, so a movement that looks wrong or an exercise people do not get on with shows up.
// `on` says what was showing when they rated it: '3d' is a rating of the animation itself.
import { libraryName } from './coach/core/library.js';

const isMap = v => !!v && typeof v === 'object' && !Array.isArray(v);

/**
 * `people`: [{ id, name, S }].
 * → [{ id, name, up, down, down3d, original, comments: [{ uid, who, v, c, on, at }] }]
 * sorted by thumbs down, then by comments, then by thumbs up.
 */
export function feedbackSummary(people, { customName } = {}) {
  const by = new Map();
  for (const p of people || []) {
    const fb = isMap(p?.S?.exFeedback) ? p.S.exFeedback : {};
    for (const [id, f] of Object.entries(fb)) {
      if (!isMap(f)) continue;
      const v = f.v === 1 || f.v === -1 ? f.v : 0;
      const c = typeof f.c === 'string' ? f.c.trim().slice(0, 500) : '';
      if (!v && !c && f.orig !== true) continue;
      const own = Array.isArray(p.S.customEx) ? p.S.customEx.find(x => x?.id === id) : null;
      const on = f.on === '3d' || f.on === 'clip' ? f.on : null;
      const row = by.get(id) || { id, name: libraryName(id) || own?.n || (customName && customName(id)) || id, up: 0, down: 0, down3d: 0, original: 0, comments: [] };
      if (v === 1) row.up++;
      if (v === -1) row.down++;
      if (v === -1 && on === '3d') row.down3d++;
      if (f.orig === true) row.original++;
      if (c) row.comments.push({ uid: p.id, who: p.name || p.id, v, c, on, at: Number(f._ts) || null });
      by.set(id, row);
    }
  }
  const rows = [...by.values()];
  rows.forEach(r => r.comments.sort((a, b) => (b.at || 0) - (a.at || 0)));
  return rows.sort((a, b) => b.down3d - a.down3d || b.down - a.down || b.comments.length - a.comments.length || b.up - a.up || a.name.localeCompare(b.name));
}
