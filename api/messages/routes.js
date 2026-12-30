// The Message Center's routes (service.js holds the rules).
export function messageRoutes({ json, readBody, readSession, requireAdmin, messages: m, audit = () => {}, onReport = () => {} }) {
  const signedIn = (req, res) => { const u = readSession(req); if (!u) json(res, 401, { error: 'not signed in' }); return u; };
  const wrap = fn => async (req, res) => {
    try { await fn(req, res); } catch (e) {
      if (e.status && e.status < 500) return json(res, e.status, { error: e.message, code: e.code });
      throw e;
    }
  };
  const q = req => new URL(req.url, 'http://x').searchParams;
  const user = fn => wrap(async (req, res) => { const u = signedIn(req, res); if (u) await fn(u, req, res); });
  const admin = fn => wrap(async (req, res) => { const u = requireAdmin(req, res); if (u) await fn(u, req, res); });
  const id = v => { const n = Number(v); if (!Number.isSafeInteger(n) || n <= 0) throw Object.assign(new Error('bad id'), { status: 400, code: 'bad' }); return n; };
  return {
    'GET /api/messages/threads': user(async (u, req, res) => json(res, 200, { threads: await m.threads(u.id) })),
    'GET /api/messages/unread': user(async (u, req, res) => json(res, 200, { unread: await m.unread(u.id) })),
    'GET /api/messages/thread': user(async (u, req, res) => {
      const p = q(req);
      json(res, 200, await m.thread(u.id, id(p.get('id')), { before: Number(p.get('before')) || null }));
    }),
    'POST /api/messages/send': user(async (u, req, res) => { const b = await readBody(req); json(res, 200, { message: await m.send(u.id, id(b.thread), b) }); }),
    'POST /api/messages/read': user(async (u, req, res) => { const b = await readBody(req); await m.markRead(u.id, id(b.thread)); json(res, 200, { ok: true }); }),
    'POST /api/messages/upload': user(async (u, req, res) => {
      const b = await readBody(req);
      json(res, 200, { file: await m.upload(u.id, { name: b.name, data: b.data, thread: b.thread == null ? null : id(b.thread) }) });
    }),
    'GET /api/messages/file': user(async (u, req, res) => {
      const f = await m.file(u.id, q(req).get('id'));
      // Never rendered as a page of this site: sandboxed, and a PDF or photo only by its checked type.
      res.writeHead(200, {
        'content-type': f.mime, 'content-length': f.bytes.length, 'cache-control': 'private, max-age=3600', 'x-content-type-options': 'nosniff',
        'content-security-policy': "sandbox; default-src 'none'; style-src 'unsafe-inline'; img-src 'self' data:",
        'content-disposition': `${q(req).get('download') ? 'attachment' : 'inline'}; filename*=UTF-8''${encodeURIComponent(f.name)}`,
      });
      res.end(f.bytes);
    }),
    'POST /api/messages/invite': user(async (u, req, res) => { const b = await readBody(req); json(res, 200, await m.invite(u.id, b.kind)); }),
    'POST /api/messages/invite/preview': user(async (u, req, res) => { const b = await readBody(req); json(res, 200, await m.previewInvite(u.id, b.code)); }),
    'POST /api/messages/redeem': user(async (u, req, res) => { const b = await readBody(req); json(res, 200, await m.redeem(u.id, b.code, b.access)); }),
    'POST /api/messages/block': user(async (u, req, res) => { const b = await readBody(req); await m.block(u.id, String(b.uid || ''), b.on !== false); json(res, 200, { ok: true }); }),
    'POST /api/messages/report': user(async (u, req, res) => { const b = await readBody(req); await m.report(u.id, id(b.message), b.reason); onReport(); json(res, 200, { ok: true }); }),
    'GET /api/messages/pro': user(async (u, req, res) => json(res, 200, { pro: await m.proProfile(u.id) })),
    'PUT /api/messages/pro': user(async (u, req, res) => json(res, 200, { pro: await m.applyPro(u.id, await readBody(req)) })),
    'GET /api/messages/clients': user(async (u, req, res) => json(res, 200, { clients: await m.clients(u.id) })),
    'GET /api/messages/client': user(async (u, req, res) => {
      const client = String(q(req).get('uid') || '');
      const view = await m.clientView(u.id, client);
      audit(req, 'messages.pro-read-client', { user: u, client });
      json(res, 200, { client: view });
    }),
    'POST /api/messages/client/propose': user(async (u, req, res) => {
      const b = await readBody(req);
      json(res, 200, { message: await m.proposeForClient(u.id, String(b.uid || ''), b) });
    }),
    'PUT /api/messages/care': user(async (u, req, res) => { const b = await readBody(req); json(res, 200, { access: await m.setCareAccess(u.id, String(b.pro || ''), b.access) }); }),
    'POST /api/messages/care/end': user(async (u, req, res) => { const b = await readBody(req); await m.endCare(u.id, String(b.uid || '')); json(res, 200, { ok: true }); }),

    'GET /api/admin/messages': admin(async (u, req, res) => json(res, 200, await m.adminOverview())),
    'POST /api/admin/messages/pro': admin(async (u, req, res) => { const b = await readBody(req); await m.reviewPro(String(b.uid || ''), b.status); audit(req, 'messages.pro-review', { user: u, target: b.uid, status: b.status }); json(res, 200, { ok: true }); }),
    'POST /api/admin/messages/report': admin(async (u, req, res) => { const b = await readBody(req); await m.resolveReport(id(b.id), b.action); audit(req, 'messages.report', { user: u, report: b.id, action: b.action }); json(res, 200, { ok: true }); }),
    'POST /api/admin/messages/broadcast': admin(async (u, req, res) => { const b = await readBody(req); const r = await m.broadcast(b); audit(req, 'messages.broadcast', { user: u, audience: b.audience || 'all', sent: r.sent }); json(res, 200, r); }),
  };
}
