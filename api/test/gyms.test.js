/* The shared-gym list on its own (gyms.js): what a gym may hold, who sees it, who changes it, and
 * that the file survives a restart and a damaged write. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createGyms, cleanGym, cleanEquipment, cleanInventory, cleanPlace, cleanReview, ratingOf, kmBetween, normCode, makeCode, CODE_LENGTH, LIMITS } from '../gyms.js';

const quiet = { error() {} };
function fresh(t, opts = {}) {
  const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'gyms-'));
  t.after(() => fs.rmSync(dataDir, { recursive: true, force: true }));
  let clock = 1000;
  return { dataDir, gyms: createGyms({ dataDir, now: () => ++clock, log: quiet, ...opts }) };
}
const refused = (fn, status, code) => assert.throws(fn, e => e.status === status && e.code === code, `${status} ${code}`);
const HOME = { name: 'Garage', kind: 'home', equipment: ['dumbbell', 'flat bench', 'bench'], lat: 41.0082, lng: 28.9784 };
const CLUB = { name: 'Çankaya Spor Salonu', kind: 'club', address: 'Tunalı Hilmi Cd. 12, Ankara', equipment: ['barbell', 'squat rack', 'cable'], lat: 39.9, lng: 32.86, visibility: 'public' };

test('a gym needs a name, and keeps only what a gym is', () => {
  refused(() => cleanGym({ name: '   ' }), 400, 'name');
  refused(() => cleanGym(null), 400, 'body');
  const g = cleanGym({ name: '  My\n room ', kind: 'spaceship', visibility: 'everyone', owner: 'u_x', members: [1], code: 'AAAA', note: 'x'.repeat(999) });
  assert.deepEqual(Object.keys(g).sort(), ['address', 'equipment', 'inventory', 'kind', 'lat', 'lng', 'name', 'note', 'visibility']);
  assert.equal(g.name, 'My room');
  assert.equal(g.kind, 'other');
  assert.equal(g.visibility, 'code', 'a gym is by code unless its owner says public');
  assert.equal(g.note.length, LIMITS.note);
  assert.equal(g.lat, null);
});

test('a place is both numbers or none', () => {
  assert.equal(cleanPlace(null, undefined), null);
  assert.deepEqual(cleanPlace(41.00823456789, 28.9784), { lat: 41.008235, lng: 28.9784 });
  for (const [a, o] of [[41, null], ['41', 28], [91, 0], [0, 181], [NaN, 0]]) refused(() => cleanPlace(a, o), 400, 'place');
});

test('equipment is a list of short lowercase names, once each', () => {
  assert.deepEqual(cleanEquipment(['Dumbbell', 'dumbbell', ' pull-up bar ', 'ez barbell', '<script>', '', 7, null, 'x'.repeat(41)]), ['dumbbell', 'pull-up bar', 'ez barbell']);
  assert.equal(cleanEquipment(Array.from({ length: 400 }, (_, i) => 'thing ' + i)).length, LIMITS.equipment);
  assert.deepEqual(cleanEquipment('dumbbell'), []);
});

test('an inventory is plain numbers per unit, nothing else', () => {
  const inv = cleanInventory({
    plates: { kg: { 20: 4, '1.25': 2, 0: 9, nope: 3, 10: -1, 5: 2.9 }, st: { 20: 1 }, _ts: 5 },
    dumbbells: { kg: [10, 5, 5, '7', -2, 5000, 2.5], lb: 'many', none: { on: true } },
    bars: { kg: { 'olympic barbell': 15, 'Bad Key!': 20, barbell: 0 } },
    stacks: { '0739': { unit: 'lb', weights: [20, 10, 10] }, custom_1: { weights: [5] }, '0025': { weights: [] } },
    counts: { treadmill: 6, 'flat bench': 1, 'Bad Key!': 4, tire: 500, 'stationary bike': '3', band: 2.4 },
    bands: { band: { heavy: 'purple', medium: 'blue', light: 'mauve', ultra: 'blue', xheavy: 7 }, 'resistance band': {}, dumbbell: { light: 'red' }, 'Bad Key!': { heavy: 'blue' } },
    secret: 'x',
  });
  assert.deepEqual(inv, {
    plates: { kg: { 20: 4, 1.25: 2, 5: 2 } },
    dumbbells: { kg: [2.5, 5, 10] },
    bars: { kg: { 'olympic barbell': 15 } },
    stacks: { '0739': { unit: 'lb', weights: [10, 20] } },
    counts: { treadmill: 6, band: 2 },
    bands: { band: { light: 'red', medium: 'blue', heavy: 'purple', xheavy: 'black' } },
  });
  // The strengths of a band: the ladder's own, lightest first, each in a colour bands come in
  // (its usual one when none we know is given), for the two bands only.
  const tube = cleanInventory({ bands: { 'resistance band': { xheavy: 'pink', xlight: 'orange' } } }).bands['resistance band'];
  assert.deepEqual(tube, { xlight: 'orange', xheavy: 'pink' });
  assert.deepEqual(Object.keys(tube), ['xlight', 'xheavy']);
  // A plain list, as the first version sent it: those strengths in their usual colours.
  assert.deepEqual(cleanInventory({ bands: { band: ['heavy', 'light', 'light', 'ultra', 7] } }), { bands: { band: { light: 'red', heavy: 'blue' } } });
  assert.deepEqual(cleanInventory({ bands: 'heavy' }), {});
  assert.deepEqual(cleanInventory({ bands: { band: 'heavy' } }), {});
  assert.deepEqual(cleanInventory({ bands: { band: { constructor: 'blue', toString: 'blue' } } }), {});
  assert.deepEqual(cleanInventory('x'), {});
  assert.deepEqual(cleanInventory({ plates: { kg: {} } }), {});
});

test('a code is eight characters that are hard to misread', () => {
  const c = makeCode();
  assert.match(c, new RegExp(`^[A-HJKMNP-Z2-9]{${CODE_LENGTH}}$`));
  assert.equal(normCode(' abcd-efgh '), 'ABCDEFGH');
  assert.equal(normCode(12345678), '');
});

test('distance is what a map says', () => {
  const km = kmBetween({ lat: 41.0082, lng: 28.9784 }, { lat: 39.9334, lng: 32.8597 });   // Istanbul to Ankara
  assert.ok(km > 340 && km < 360, String(km));
});

test('sharing a gym: its owner gets the code, nobody else does', t => {
  const { gyms } = fresh(t);
  const g = gyms.save('u_a', HOME);
  assert.match(g.id, /^gym_[0-9a-f]{16}$/);
  assert.equal(g.mine, true);
  assert.equal(g.members, 1);
  assert.equal(g.rev, 1);
  assert.equal(g.code.length, CODE_LENGTH);
  assert.equal(g.visibility, 'code');
  const seen = gyms.byCode('u_b', g.code);
  assert.equal(seen.mine, false);
  assert.equal(seen.joined, false);
  assert.equal('code' in seen, false);
  assert.equal('owner' in seen, false, 'the owner is never named');
  assert.deepEqual(seen.equipment, HOME.equipment);
});

test('a gym by code is not listed and not readable by its id', t => {
  const { gyms } = fresh(t);
  const g = gyms.save('u_a', HOME);
  assert.deepEqual(gyms.find('u_b'), []);
  refused(() => gyms.get('u_b', g.id), 404, 'unknown');
  refused(() => gyms.join('u_b', { id: g.id }), 404, 'unknown');
  refused(() => gyms.byCode('u_b', 'ZZZZZZZZ'), 404, 'code');
  refused(() => gyms.byCode('u_b', ''), 404, 'code');
  assert.equal(gyms.get('u_a', g.id).name, 'Garage');
});

test('joining by code, then leaving', t => {
  const { gyms } = fresh(t);
  const g = gyms.save('u_a', HOME);
  const j = gyms.join('u_b', { code: g.code.toLowerCase().replace(/(.{4})/, '$1-') });
  assert.equal(j.joined, true);
  assert.equal(j.members, 2);
  assert.equal(gyms.join('u_b', { code: g.code }).members, 2, 'joining twice is joining once');
  assert.deepEqual(gyms.mine('u_b').map(x => x.id), [g.id]);
  assert.equal(gyms.get('u_b', g.id).joined, true, 'a member reads it by id');
  gyms.leave('u_b', g.id);
  assert.deepEqual(gyms.mine('u_b'), []);
  refused(() => gyms.leave('u_b', g.id), 404, 'unknown');
  refused(() => gyms.leave('u_a', g.id), 400, 'owner');
});

test('a public gym is found by name, by address and by distance', t => {
  const { gyms } = fresh(t);
  const club = gyms.save('u_a', CLUB);
  const far = gyms.save('u_a', { name: 'Kadıköy Fit', kind: 'club', lat: 40.99, lng: 29.03, visibility: 'public' });
  const unpinned = gyms.save('u_c', { name: 'No Pin Gym', visibility: 'public' });
  gyms.save('u_a', HOME);
  assert.deepEqual(gyms.find('u_b', { q: 'cankaya' }).map(x => x.id), [club.id], 'letters without their marks');
  assert.deepEqual(gyms.find('u_b', { q: 'tunali ankara' }).map(x => x.id), [club.id]);
  assert.deepEqual(gyms.find('u_b', { q: 'kadikoy' }).map(x => x.id), [far.id]);
  const near = gyms.find('u_b', { lat: 39.92, lng: 32.85 });
  assert.deepEqual(near.map(x => x.id), [club.id, far.id, unpinned.id], 'nearest first, the ones off the map last');
  assert.ok(near[0].km < 5 && near[1].km > 300);
  assert.equal('km' in near[2], false);
  assert.equal(gyms.find('u_b', { limit: 1 }).length, 1);
  assert.equal(gyms.find('u_b', {}, uid => uid !== 'u_a').length, 1, 'a disabled owner’s gyms are not listed');
  assert.equal(gyms.join('u_b', { id: club.id }).joined, true);
});

test('only the owner changes a gym, and every change moves the revision', t => {
  const { gyms } = fresh(t);
  const g = gyms.save('u_a', CLUB);
  gyms.join('u_b', { id: g.id });
  refused(() => gyms.save('u_b', { ...CLUB, id: g.id, name: 'Mine now' }), 404, 'unknown');
  const next = gyms.save('u_a', { ...CLUB, id: g.id, equipment: [...CLUB.equipment, 'dip bars'] });
  assert.equal(next.rev, 2);
  assert.equal(next.code, g.code);
  assert.equal(next.members, 2, 'who joined stays');
  assert.ok(gyms.get('u_b', g.id).equipment.includes('dip bars'));
  const rotated = gyms.save('u_a', { ...CLUB, id: g.id, rotate: true });
  assert.notEqual(rotated.code, g.code);
  refused(() => gyms.byCode('u_c', g.code), 404, 'code');
});

test('stopping sharing: the owner, or an admin', t => {
  const { gyms } = fresh(t);
  const a = gyms.save('u_a', CLUB), b = gyms.save('u_a', HOME);
  refused(() => gyms.remove('u_b', a.id), 404, 'unknown');
  assert.equal(gyms.remove('u_b', a.id, { force: true }).name, CLUB.name);
  gyms.remove('u_a', b.id);
  assert.equal(gyms.size, 0);
});

test('a profile shares and joins only so many', t => {
  const { gyms } = fresh(t);
  for (let i = 0; i < LIMITS.owned; i++) gyms.save('u_a', { name: 'G' + i, visibility: 'public' });
  refused(() => gyms.save('u_a', { name: 'one more' }), 409, 'too-many');
  assert.equal(gyms.save('u_b', { name: 'somebody else’s' }).rev, 1);
});

test('an account that is gone takes its gyms and its memberships along', t => {
  const { gyms } = fresh(t);
  const mine = gyms.save('u_a', CLUB), theirs = gyms.save('u_b', { ...CLUB, name: 'Other' });
  gyms.join('u_a', { id: theirs.id });
  gyms.join('u_c', { id: mine.id });
  gyms.removeUser('u_a');
  assert.deepEqual(gyms.mine('u_a'), []);
  assert.deepEqual(gyms.mine('u_c'), []);
  assert.equal(gyms.get('u_b', theirs.id).members, 1);
});

test('the list is on disk: a restart reads it back', t => {
  const { gyms, dataDir } = fresh(t);
  const g = gyms.save('u_a', { ...HOME, inventory: { dumbbells: { kg: [5, 10] } } });
  gyms.join('u_b', { code: g.code });
  const again = createGyms({ dataDir, log: quiet });
  assert.equal(again.size, 1);
  assert.deepEqual(again.get('u_b', g.id).inventory, { dumbbells: { kg: [5, 10] } });
  assert.equal(JSON.parse(fs.readFileSync(path.join(dataDir, 'gyms.json'), 'utf8')).v, 1);
});

test('a damaged file is kept aside and the copy of the last save is used', t => {
  const { gyms, dataDir } = fresh(t);
  gyms.save('u_a', CLUB);
  fs.writeFileSync(path.join(dataDir, 'gyms.json'), '{"v":1,"gyms":[{"id":"gym_');
  const again = createGyms({ dataDir, log: quiet });
  assert.equal(again.size, 1);
  assert.ok(fs.readdirSync(dataDir).some(f => f.startsWith('gyms.json.unreadable-')));
  fs.writeFileSync(path.join(dataDir, 'gyms.json'), 'nope');
  fs.writeFileSync(path.join(dataDir, 'gyms.json.bak'), 'nope');
  assert.equal(createGyms({ dataDir, log: quiet }).size, 0, 'with neither readable the list starts empty rather than stopping the server');
});

/* ---------- ratings and comments ---------- */

test('a rating is one to five whole stars, a comment plain text of a sane length', () => {
  for (const stars of [0, 6, 2.5, '5', null, undefined]) refused(() => cleanReview({ stars }), 400, 'stars');
  refused(() => cleanReview(null), 400, 'stars');
  const r = cleanReview({ stars: 4, text: '  Good racks.\r\n\r\n\r\n\r\nBusy  after\tsix. \u0007 ', name: '  Sam\n ', uid: 'u_x', at: 1 });
  assert.deepEqual(r, { stars: 4, text: 'Good racks.\n\nBusy after six.', name: 'Sam' });
  assert.equal(cleanReview({ stars: 1, text: 'x'.repeat(2000) }).text.length, LIMITS.comment);
  assert.deepEqual(cleanReview({ stars: 5 }), { stars: 5, text: '', name: '' });
});

test('the average is to one decimal, and null when nobody rated', () => {
  assert.deepEqual(ratingOf([]), { avg: null, count: 0 });
  assert.deepEqual(ratingOf(undefined), { avg: null, count: 0 });
  assert.deepEqual(ratingOf([{ stars: 5 }, { stars: 4 }, { stars: 4 }]), { avg: 4.3, count: 3 });
  assert.deepEqual(ratingOf([{ stars: 5 }, { stars: 9 }, null]), { avg: 5, count: 1 });
});

test('whoever joined rates a gym, once, and may change their mind', t => {
  const { gyms } = fresh(t);
  const g = gyms.save('u_a', CLUB);
  refused(() => gyms.review('u_b', g.id, { stars: 5 }), 404, 'unknown');           // not in it yet
  gyms.join('u_b', { id: g.id });
  gyms.join('u_c', { id: g.id });
  const first = gyms.review('u_b', g.id, { stars: 5, text: 'Great squat racks', name: 'Bea' });
  assert.deepEqual(first.rating, { avg: 5, count: 1 });
  assert.equal(first.reviews.length, 1);
  assert.deepEqual({ ...first.reviews[0], id: 0, at: 0 }, { id: 0, stars: 5, text: 'Great squat racks', name: 'Bea', at: 0, mine: true });
  assert.match(first.reviews[0].id, /^rv_[0-9a-f]{12}$/);
  gyms.review('u_c', g.id, { stars: 2 });
  const again = gyms.review('u_b', g.id, { stars: 3, text: 'Crowded lately' });
  assert.deepEqual(again.rating, { avg: 2.5, count: 2 }, 'a second rating replaces the first');
  assert.equal(again.reviews.find(r => r.mine).name, '', 'the name is whatever the latest one says');
  assert.equal(again.reviews[0].mine, true, 'newest first');
  assert.equal(again.rev, 1, 'a rating is not a change to the gym');
});

test('a rating never says whose account wrote it', t => {
  const { gyms } = fresh(t);
  const g = gyms.save('u_a', CLUB);
  gyms.join('u_b', { id: g.id });
  gyms.review('u_b', g.id, { stars: 4, text: 'ok' });
  const seen = gyms.get('u_c', g.id);
  assert.deepEqual(Object.keys(seen.reviews[0]).sort(), ['at', 'id', 'name', 'stars', 'text']);
  assert.equal(JSON.stringify(seen).includes('u_b'), false);
  assert.deepEqual(gyms.find('u_c')[0].rating, { avg: 4, count: 1 }, 'the list carries the average');
  assert.equal('reviews' in gyms.find('u_c')[0], false, 'and not the comments');
  assert.equal('reviews' in gyms.mine('u_b')[0], false);
});

test('the owner neither rates their own gym nor removes what others said', t => {
  const { gyms } = fresh(t);
  const g = gyms.save('u_a', CLUB);
  gyms.join('u_b', { id: g.id });
  const rid = gyms.review('u_b', g.id, { stars: 1, text: 'broken cable' }).reviews[0].id;
  refused(() => gyms.review('u_a', g.id, { stars: 5 }), 403, 'owner');
  refused(() => gyms.unreview('u_a', g.id, { reviewId: rid }), 404, 'review');
  refused(() => gyms.unreview('u_c', g.id, { reviewId: rid }), 404, 'review');
  assert.equal(gyms.get('u_a', g.id).rating.count, 1);
});

test('a rating is taken back by its author, or removed by an admin', t => {
  const { gyms } = fresh(t);
  const g = gyms.save('u_a', CLUB);
  gyms.join('u_b', { id: g.id }); gyms.join('u_c', { id: g.id });
  gyms.review('u_b', g.id, { stars: 5 });
  const rid = gyms.review('u_c', g.id, { stars: 1, text: 'spam' }).reviews.find(r => r.mine).id;
  const out = gyms.unreview('u_admin', g.id, { reviewId: rid, force: true });
  assert.equal(out.removed.uid, 'u_c');
  assert.deepEqual(out.gym.rating, { avg: 5, count: 1 });
  assert.deepEqual(gyms.unreview('u_b', g.id).gym.rating, { avg: null, count: 0 });
  refused(() => gyms.unreview('u_b', g.id), 404, 'review');
});

test('a rating goes with its author: leaving the gym, or the account deleted', t => {
  const { gyms } = fresh(t);
  const g = gyms.save('u_a', CLUB);
  gyms.join('u_b', { id: g.id }); gyms.join('u_c', { id: g.id });
  gyms.review('u_b', g.id, { stars: 5 }); gyms.review('u_c', g.id, { stars: 3 });
  gyms.leave('u_b', g.id);
  assert.deepEqual(gyms.get('u_a', g.id).rating, { avg: 3, count: 1 });
  gyms.removeUser('u_c');
  assert.deepEqual(gyms.get('u_a', g.id).rating, { avg: null, count: 0 });
});

test('ratings survive a restart and the owner’s changes to the gym', t => {
  const { gyms, dataDir } = fresh(t);
  const g = gyms.save('u_a', CLUB);
  gyms.join('u_b', { id: g.id });
  gyms.review('u_b', g.id, { stars: 4, text: 'solid' });
  gyms.save('u_a', { ...CLUB, id: g.id, name: 'Renamed' });
  const again = createGyms({ dataDir, log: quiet });
  assert.equal(again.get('u_b', g.id).reviews[0].text, 'solid');
  assert.equal(again.get('u_b', g.id).name, 'Renamed');
});

test('a long list of ratings is cut to the newest, the caller’s own always among them', t => {
  const { gyms } = fresh(t);
  const g = gyms.save('u_a', CLUB);
  for (let i = 0; i < LIMITS.reviews + 5; i++) { gyms.join('u_' + i, { id: g.id }); gyms.review('u_' + i, g.id, { stars: 1 + (i % 5) }); }
  const oldest = gyms.get('u_0', g.id);
  assert.equal(oldest.reviews.length, LIMITS.reviews);
  assert.equal(oldest.reviews.filter(r => r.mine).length, 1);
  assert.equal(oldest.rating.count, LIMITS.reviews + 5, 'the average counts them all');
});

test('reports and blocks: seen gyms only, never your own, once each, and kept over a restart', t => {
  const { gyms, dataDir } = fresh(t);
  const club = gyms.save('u_a', CLUB), home = gyms.save('u_a', HOME);
  gyms.join('u_b', { id: club.id });
  const review = gyms.review('u_b', club.id, { stars: 1, text: 'x' }).reviews[0].id;
  refused(() => gyms.report('u_a', { id: club.id }), 400, 'own');
  refused(() => gyms.report('u_c', { id: home.id }), 404, 'unknown');
  refused(() => gyms.report('u_c', { id: club.id, reviewId: 'rv_none' }), 404, 'review');
  assert.equal(gyms.report('u_c', { id: home.id, code: home.code, reason: 'Spam or scam' }), true, 'its code shows it');
  assert.equal(gyms.report('u_c', { id: club.id }), true);
  assert.equal(gyms.report('u_c', { id: club.id }), false, 'the same report again');
  assert.equal(gyms.report('u_c', { id: club.id, reviewId: review }), true);

  gyms.block('u_c', { id: club.id, reviewId: review });
  assert.equal(gyms.get('u_c', club.id).reviews.length, 0, 'the author’s rating is left out');
  assert.equal(gyms.get('u_a', club.id).reviews.length, 1, 'for the blocker only');
  gyms.block('u_c', { id: club.id });
  refused(() => gyms.get('u_c', club.id), 404, 'unknown');
  gyms.block('u_b', { id: club.id });
  assert.equal(gyms.get('u_b', club.id).id, club.id, 'a member keeps the gym they are in');

  const again = createGyms({ dataDir, log: quiet });
  assert.equal(again.reports().length, 3);
  assert.equal(again.blockedCount('u_c'), 2);
  again.removeUser('u_a');
  assert.equal(again.reports().length, 0);
  assert.equal(again.blockedCount('u_c'), 1);
  again.unblockAll('u_c');
  assert.equal(again.blockedCount('u_c'), 0);
});
