/* /api/gyms: the gyms people share on this server (gyms.js). Handed the session helpers by
 * server.js, like integrations/routes.js, so this module holds no closure over db or SECRET.
 * Every route needs a signed-in profile. Documented in api/openapi.yaml (tag gyms).
 *
 * Two budgets, both per profile: a code is eight characters, so the tries at one are counted
 * (a wrong code and a right one alike, so the count says nothing about either), and so are the
 * writes, since each rewrites the list. */
import { createWindow } from './rate-limit.js';
import { cleanEquipment } from './gyms.js';
import { decodeJpeg, MAX_SCAN } from './gym-photos.js';

export function gymRoutes({ canUse = () => true, json, readBody, readSession, gyms, isAdmin = () => false, ownerOk = () => true, gymLimit = () => null, audit = () => {}, now = Date.now, photos = null, scan = null, isPaid = () => true, aiAllowed = () => true, credits = null, onReport = () => {} }) {
  const CODE_TRIES = createWindow({ max: 30, windowMs: 10 * 60000, now });
  const WRITES = createWindow({ max: 120, windowMs: 60 * 60000, now });
  const REPORTS = createWindow({ max: 30, windowMs: 60 * 60000, now });
  const SCANS = createWindow({ max: 20, windowMs: 60 * 60000, now });
  const tooMany = (res, secs) => json(res, 429, { error: 'too many requests, try again later', code: 'slow-down', retryAfter: secs }, { 'Retry-After': String(secs) });

  // A refusal gyms.js throws ({ status, code, message }) is the caller's to read, never a 500.
  const guard = fn => async (req, res) => {
    const user = readSession(req);
    if (!user) return json(res, 401, { error: 'not signed in' });
    try { await fn(req, res, user); }
    catch (e) {
      if (!e?.status) throw e;
      json(res, e.status, { error: e.message, ...(e.code ? { code: e.code } : {}) });
    }
  };
  const idOf = body => (typeof body?.id === 'string' ? body.id.slice(0, 40) : null);
  const aim = body => ({ id: idOf(body), code: typeof body?.code === 'string' ? body.code : null, reviewId: typeof body?.review === 'string' ? body.review.slice(0, 40) : null });
  const numOf = v => (v == null || v === '' ? null : Number(v));

  return {
    'GET /api/gyms': guard(async (req, res, user) => {
      json(res, 200, { gyms: gyms.mine(user.id) });
    }),

    'GET /api/gyms/find': guard(async (req, res, user) => {
      const p = new URL(req.url, 'http://x').searchParams;
      json(res, 200, { gyms: gyms.find(user.id, { q: p.get('q') || '', lat: numOf(p.get('lat')), lng: numOf(p.get('lng')), limit: p.get('limit') || undefined }, ownerOk), blocked: gyms.blockedCount(user.id) });
    }),

    'GET /api/gyms/gym': guard(async (req, res, user) => {
      const p = new URL(req.url, 'http://x').searchParams;
      const code = p.get('code');
      if (code != null) {
        const wait = CODE_TRIES.take(user.id);
        if (wait) return tooMany(res, wait);
        return json(res, 200, { gym: gyms.byCode(user.id, code) });
      }
      json(res, 200, { gym: gyms.get(user.id, (p.get('id') || '').slice(0, 40)) });
    }),

    'POST /api/gyms/save': guard(async (req, res, user) => {
      const body = await readBody(req);
      const wait = WRITES.take(user.id);
      if (wait) return tooMany(res, wait);
      // A cover is one of the saver's own photos, or none.
      if (body.cover != null && !(await photos?.owns(user.id, body.cover))) return json(res, 400, { error: 'not a photo of yours', code: 'cover' });
      // A server with plans (plans.js): a free profile shares only so many gyms of its own.
      const cap = gymLimit(user);
      if (cap != null && body.id == null && gyms.mine(user.id).filter(g => g.mine).length >= cap) {
        return json(res, 402, { error: `the free plan shares up to ${cap} gyms of your own`, code: 'plan' });
      }
      const gym = gyms.save(user.id, body);
      if (body.id == null) audit(req, 'gym.share', { user, msg: `${gym.name} (${gym.visibility})` });
      json(res, 200, { gym });
    }),

    // A gym's cover photo. The app shrinks it and strips its metadata first. Read by its long random
    // id, without a session: an <img> in the phone app carries none, and the id is only in the gym.
    'POST /api/gyms/photo': guard(async (req, res, user) => {
      if (!photos) return json(res, 404, { error: 'no photos here' });
      const body = await readBody(req);
      const wait = WRITES.take(user.id);
      if (wait) return tooMany(res, wait);
      json(res, 200, { photo: await photos.save(user.id, body.image) });
    }),
    'POST /api/gyms/photo/delete': guard(async (req, res, user) => {
      if (!photos) return json(res, 404, { error: 'no photos here' });
      const body = await readBody(req);
      await photos.remove(user.id, body.photo);
      json(res, 200, { ok: true });
    }),
    'GET /api/gyms/photo': async (req, res) => {
      const got = await photos?.read(new URL(req.url, 'http://x').searchParams.get('id'));
      if (!got) return json(res, 404, { error: 'no such photo' });
      res.writeHead(200, { 'content-type': 'image/jpeg', 'content-length': got.length, 'cache-control': 'public, max-age=31536000, immutable', 'x-content-type-options': 'nosniff', 'cross-origin-resource-policy': 'cross-origin' });
      res.end(got);
    },

    // Paid: what is in photos of a gym, for its owner to check. The photos are not kept.
    'POST /api/gyms/scan': guard(async (req, res, user) => {
      if (!isPaid(user)) return json(res, 402, { error: 'reading a gym from photos is part of the paid plan', code: 'paid' });
      if (!aiAllowed(user.id)) return json(res, 403, { error: 'AI is switched off for this account', code: 'consent' });
      if (!canUse(user, 'gym_scan')) return json(res, 403, { error: 'this is off for your account or not in your plan', code: 'feature' });
      if (!scan?.on()) return json(res, 503, { error: 'the AI is not set up on this server', code: 'no-ai' });
      const body = await readBody(req);
      const images = (Array.isArray(body.images) ? body.images : []).slice(0, MAX_SCAN).map(decodeJpeg).filter(Boolean);
      const allowed = cleanEquipment(body.allowed);
      if (!images.length || !allowed.length) return json(res, 400, { error: 'photos and the list of equipment are required', code: 'empty' });
      const wait = SCANS.take(user.id);
      if (wait) return tooMany(res, wait);
      if (credits) {
        const can = credits.canSpend(user, 'gym_scan');
        if (!can.ok) return json(res, 402, { error: 'you are out of AI credits for now', code: can.code || 'credits', cost: can.cost, balance: can.balance });
        const paid = await credits.spend(user, 'gym_scan', 'gym');
        if (!paid.ok) return json(res, 402, { error: 'you are out of AI credits for now', code: paid.code || 'credits', cost: paid.cost, balance: paid.balance });
      }
      try { json(res, 200, { found: await scan.run({ uid: user.id, images, allowed }) }); }
      catch (e) {
        if (credits) await credits.refund(user, 'gym_scan', 'gym').catch(() => {});
        console.error('gym scan', e.message);
        json(res, 502, { error: 'the photos could not be read, try again', code: 'scan' });
      }
    }),

    // The owner stops sharing. An admin may take any gym off the list: it is the server's list.
    'POST /api/gyms/delete': guard(async (req, res, user) => {
      const body = await readBody(req);
      const gone = gyms.remove(user.id, idOf(body), { force: isAdmin(user) });
      audit(req, gone.owner === user.id ? 'gym.unshare' : 'admin.gym.delete', { user, msg: gone.name });
      json(res, 200, { ok: true });
    }),

    'POST /api/gyms/join': guard(async (req, res, user) => {
      const body = await readBody(req);
      const byCode = typeof body.code === 'string';
      const wait = (byCode ? CODE_TRIES.take(user.id) : 0) || WRITES.take(user.id);
      if (wait) return tooMany(res, wait);
      json(res, 200, { gym: gyms.join(user.id, byCode ? { code: body.code } : { id: idOf(body) }) });
    }),

    'POST /api/gyms/leave': guard(async (req, res, user) => {
      const body = await readBody(req);
      gyms.leave(user.id, idOf(body));
      json(res, 200, { ok: true });
    }),

    // A member's rating of a gym: set or changed here, one a person.
    'POST /api/gyms/review': guard(async (req, res, user) => {
      const body = await readBody(req);
      const wait = WRITES.take(user.id);
      if (wait) return tooMany(res, wait);
      json(res, 200, { gym: gyms.review(user.id, idOf(body), body) });
    }),

    // The caller takes their own rating back. An admin may remove anybody's (`review`: its id):
    // that one is in the activity log, with the gym's name and never the comment itself.
    'POST /api/gyms/review/delete': guard(async (req, res, user) => {
      const body = await readBody(req);
      const reviewId = typeof body.review === 'string' ? body.review.slice(0, 40) : null;
      const { gym, removed } = gyms.unreview(user.id, idOf(body), { reviewId, force: isAdmin(user) });
      if (removed.uid !== user.id) audit(req, 'admin.gym.review.delete', { user, msg: gym.name });
      json(res, 200, { gym });
    }),

    // Report a gym or one of its ratings, and block whoever is behind it (App Store guideline 1.2).
    // `code` is for a gym opened with its code, which its id alone does not show.
    'POST /api/gyms/report': guard(async (req, res, user) => {
      const body = await readBody(req);
      const wait = REPORTS.take(user.id);
      if (wait) return tooMany(res, wait);
      const fresh = gyms.report(user.id, { ...aim(body), reason: body.reason });
      if (fresh) { try { onReport(); } catch (e) { console.error('gym report', e.message); } }
      json(res, 200, { ok: true });
    }),
    'POST /api/gyms/block': guard(async (req, res, user) => {
      const body = await readBody(req);
      const wait = WRITES.take(user.id);
      if (wait) return tooMany(res, wait);
      gyms.block(user.id, aim(body));
      json(res, 200, { ok: true });
    }),
    'POST /api/gyms/unblock': guard(async (req, res, user) => {
      gyms.unblockAll(user.id);
      json(res, 200, { ok: true });
    }),

    'GET /api/admin/gyms/reports': guard(async (req, res, user) => {
      if (!isAdmin(user)) return json(res, 403, { error: 'forbidden' });
      json(res, 200, { reports: gyms.reports() });
    }),
    'POST /api/admin/gyms/report': guard(async (req, res, user) => {
      if (!isAdmin(user)) return json(res, 403, { error: 'forbidden' });
      const body = await readBody(req);
      const action = body.action === 'remove' ? 'remove' : 'dismiss';
      const { removed } = gyms.settle(typeof body.id === 'string' ? body.id : '', action);
      // The photo of a removed gym goes too: it is read by its address alone.
      if (removed?.cover) await photos?.remove(removed.owner, removed.cover);
      audit(req, 'admin.gym.report', { user, msg: action });
      json(res, 200, { ok: true });
    }),
  };
}
