// Support requests (support/): the rules on their own, and the routes on a real Postgres when
// TEST_DATABASE_URL names one.
import test from 'node:test';
import assert from 'node:assert/strict';
import { CATEGORIES, cleanNew, cleanReply, cleanContext, statusAfter, cleanRating, refOf } from '../support/support.js';
import { decodeImage } from '../support/routes.js';

const PNG = 'data:image/png;base64,' + Buffer.concat([Buffer.from('89504e470d0a1a0a', 'hex'), Buffer.alloc(40)]).toString('base64');

test('a new request is checked and cleaned', () => {
  const n = cleanNew({ category: 'problem', subject: '  The   timer\nstops ', body: ' It stops after 3 sets.\r\nEvery time. ', context: { version: '1.4', browser: 'x'.repeat(400), secret: 'no' } });
  assert.equal(n.subject, 'The timer stops');
  assert.equal(n.body, 'It stops after 3 sets.\nEvery time.');
  assert.equal(n.context.browser.length, 200);
  assert.equal('secret' in n.context, false);
  assert.throws(() => cleanNew({ category: 'rant', subject: 'Hello', body: 'Hello there' }), /category/);
  assert.throws(() => cleanNew({ category: 'idea', subject: 'Hi', body: 'Hello there' }), /subject/);
  assert.throws(() => cleanNew({ category: 'idea', subject: 'Hello', body: 'Hi' }), /message/);
  assert.throws(() => cleanNew(null), /expected/);
  assert.deepEqual(CATEGORIES, ['problem', 'question', 'idea', 'feedback', 'billing', 'account']);
});

test('replies, context, states, ratings and references', () => {
  assert.equal(cleanReply('  thanks \u0007'), 'thanks');
  assert.equal(cleanReply('', 1), '');
  assert.throws(() => cleanReply('   '), /text or a picture/);
  assert.deepEqual(cleanContext({ online: true, unit: 'kg', page: 7 }), { page: '7', unit: 'kg', online: 'true' });
  assert.deepEqual(cleanContext('x'), {});
  // The person writing opens it; the team answering waits for them, unless they close it.
  assert.equal(statusAfter('user', 'resolved'), 'open');
  assert.equal(statusAfter('user', 'pending'), 'open');
  assert.equal(statusAfter('staff', 'open'), 'pending');
  assert.equal(statusAfter('staff', 'resolved'), 'resolved');
  assert.equal(cleanRating('4'), 4);
  assert.equal(cleanRating(6), null);
  assert.equal(cleanRating(0), null);
  assert.equal(refOf(1042), '#1042');
});

test('a screenshot must be the picture it says it is', () => {
  assert.equal(decodeImage(PNG).mime, 'image/png');
  assert.equal(decodeImage(PNG.replace('image/png', 'image/jpeg')), null);
  assert.equal(decodeImage('data:image/svg+xml;base64,PHN2Zz4='), null);
  assert.equal(decodeImage('https://example.com/a.png'), null);
  assert.equal(decodeImage(null), null);
});

const url = process.env.TEST_DATABASE_URL;
test('support on Postgres: a request, the answer, the states and who may see what', { skip: !url }, async () => {
  const pg = (await import('pg')).default;
  const reset = new pg.Client({ connectionString: url });
  await reset.connect();
  await reset.query('drop schema if exists support_test cascade');
  await reset.query('create schema support_test');
  await reset.end();
  const own = new URL(url);
  own.searchParams.set('options', '-c search_path=support_test');
  const { openSupportDb } = await import('../support/db.js');
  const { supportRoutes } = await import('../support/routes.js');
  const db = await openSupportDb(own.toString());
  // A second start finds the tables made.
  await (await openSupportDb(own.toString())).end();
  const users = [{ id: 'owner', name: 'Owner', admin: true }, { id: 'ana', name: 'Ana', google: { email: 'ana@x.ch' } }, { id: 'bo', name: 'Bo' }];
  const out = [], pushes = [], audits = [];
  const json = (res, status, body) => out.push({ status, body });
  const routes = supportRoutes({
    json, readBody: async req => req.body || {}, readSession: req => users.find(u => u.id === req.uid) || null,
    requireAdmin: (req, res) => { const u = users.find(x => x.id === req.uid); if (!u?.admin) { json(res, 403, { error: 'forbidden' }); return null; } return u; },
    audit: (req, ev) => audits.push(ev), db, sendPush: (uid, p) => pushes.push({ uid, ...p }), adminIds: () => ['owner'], appName: 'gmygym',
  });
  const call = async (key, req) => { out.length = 0; await routes[key]({ url: '/x', headers: {}, ...req }, { writeHead() {}, end() {} }); return out[0]; };

  assert.equal((await call('GET /api/support/tickets', {})).status, 401);
  const made = await call('POST /api/support/tickets', { uid: 'ana', body: { category: 'problem', subject: 'Timer stops', body: 'The rest timer stops after three sets.', images: [PNG], context: { version: '1.4.4' } } });
  assert.equal(made.status, 201);
  const id = made.body.ticket.id;
  assert.equal(made.body.ticket.status, 'open');
  assert.equal(pushes.at(-1).uid, 'owner');
  assert.match(pushes.at(-1).url, /tab=support&ticket=/);
  assert.equal((await call('POST /api/support/tickets', { uid: 'ana', body: { category: 'problem', subject: 'x', body: 'y' } })).status, 400);
  assert.equal((await call('POST /api/support/tickets', { uid: 'ana', body: { category: 'idea', subject: 'Picture', body: 'Here it is', images: ['data:image/png;base64,AAAA'] } })).status, 400);
  assert.equal((await db.query('select count(*)::int n from support_tickets')).rows[0].n, 1, 'a request whose picture fails is not half made');

  // Only its owner sees it, and the picture with it.
  assert.equal((await call('GET /api/support/ticket', { uid: 'bo', url: '/x?id=' + id })).status, 404);
  const mine = (await call('GET /api/support/ticket', { uid: 'ana', url: '/x?id=' + id })).body;
  assert.equal(mine.messages.length, 1);
  const pic = mine.messages[0].images[0];
  assert.equal((await call('GET /api/support/attachment', { uid: 'bo', url: '/x?id=' + pic }))?.status, 404);
  assert.equal(await call('GET /api/support/attachment', { uid: 'ana', url: '/x?id=' + pic }), undefined, 'the picture is sent as bytes, not JSON');

  // The team: the list, an internal note the person never sees, then an answer that reaches them.
  assert.equal((await call('GET /api/admin/support/tickets', { uid: 'ana' })).status, 403);
  let list = (await call('GET /api/admin/support/tickets', { uid: 'owner' })).body;
  assert.deepEqual([list.tickets.length, list.tickets[0].unread, list.counts.open, list.unread], [1, true, 1, 1]);
  assert.equal((await call('GET /api/admin/support/tickets', { uid: 'owner', url: '/x?q=three%20sets' })).body.tickets.length, 1);
  assert.equal((await call('GET /api/admin/support/tickets', { uid: 'owner', url: '/x?q=' + encodeURIComponent('#' + id) })).body.tickets.length, 1);
  assert.equal((await call('GET /api/admin/support/tickets', { uid: 'owner', url: '/x?q=nothing%25' })).body.tickets.length, 0);
  const seen = (await call('GET /api/admin/support/ticket', { uid: 'owner', url: '/x?id=' + id })).body;
  assert.equal(seen.ticket.email, 'ana@x.ch');
  assert.equal(seen.ticket.context.version, '1.4.4');
  await call('POST /api/admin/support/reply', { uid: 'owner', body: { id, body: 'Looks like the screen lock.', internal: true } });
  assert.equal(pushes.length, 1, 'a note reaches nobody');
  await call('POST /api/admin/support/reply', { uid: 'owner', body: { id, body: 'Thanks! Does it happen with the screen on?' } });
  assert.deepEqual([pushes.at(-1).uid, pushes.at(-1).url], ['ana', '#/help/ticket/' + id]);
  let t = (await call('GET /api/support/tickets', { uid: 'ana' })).body;
  assert.deepEqual([t.unread, t.tickets[0].status, t.tickets[0].last.author], [1, 'pending', 'staff']);
  const read = (await call('GET /api/support/ticket', { uid: 'ana', url: '/x?id=' + id })).body;
  assert.deepEqual(read.messages.map(m => m.author), ['user', 'staff'], 'no internal note');
  assert.equal(read.messages[1].name, 'Owner');
  assert.equal((await call('GET /api/support/tickets', { uid: 'ana' })).body.unread, 0);

  // She writes back: open again. She closes it, rates it, then reopens it.
  await call('POST /api/support/ticket/reply', { uid: 'ana', body: { id, body: 'Yes, even then.' } });
  assert.equal((await call('GET /api/support/tickets', { uid: 'ana' })).body.tickets[0].status, 'open');
  assert.equal((await call('POST /api/support/ticket/rate', { uid: 'ana', body: { id, rating: 5 } })).status, 409);
  await call('POST /api/support/ticket/status', { uid: 'ana', body: { id, status: 'resolved' } });
  const rated = await call('POST /api/support/ticket/rate', { uid: 'ana', body: { id, rating: 5, note: 'Quick!' } });
  assert.equal(rated.body.ticket.rating, 5);
  assert.equal((await call('POST /api/support/ticket/status', { uid: 'bo', body: { id, status: 'open' } })).status, 404);
  const back = (await call('POST /api/support/ticket/status', { uid: 'ana', body: { id, status: 'open' } })).body;
  assert.equal(back.ticket.status, 'open');
  assert.deepEqual(back.messages.filter(m => m.author === 'system').map(m => m.body), ['resolved-by-user', 'reopened-by-user']);

  // The team sets priority and closes it with the answer.
  await call('POST /api/admin/support/update', { uid: 'owner', body: { id, priority: 'high' } });
  await call('POST /api/admin/support/reply', { uid: 'owner', body: { id, body: 'Fixed in the next version.', status: 'resolved' } });
  list = (await call('GET /api/admin/support/tickets', { uid: 'owner' })).body;
  assert.equal(list.tickets.length, 0, 'resolved ones are out of the default list');
  list = (await call('GET /api/admin/support/tickets', { uid: 'owner', url: '/x?status=all' })).body;
  assert.deepEqual([list.tickets[0].priority, list.tickets[0].status, list.satisfaction.avg], ['high', 'resolved', 5]);
  assert.ok(audits.includes('support.reply') && audits.includes('support.note'));
  await db.end();
});
