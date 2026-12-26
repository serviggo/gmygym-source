import test from 'node:test';
import assert from 'node:assert/strict';
import { isPrivateAddr, privateHost } from '../guard.js';

test('private, local and special addresses are refused, public ones pass', async () => {
  for (const ip of ['10.0.0.1', '127.0.0.1', '169.254.169.254', '172.17.0.1', '192.168.1.5', '100.64.0.78', '::1', 'fe80::1', 'fd00::1', '::ffff:127.0.0.1', '64:ff9b::a00:1', '0.0.0.0']) assert.equal(isPrivateAddr(ip), true, ip);
  for (const ip of ['8.8.8.8', '1.1.1.1', '2606:4700:4700::1111']) assert.equal(isPrivateAddr(ip), false, ip);
  assert.equal(await privateHost('localhost'), true);
  assert.equal(await privateHost('db.internal'), true);
  assert.equal(await privateHost('menu.example', async () => [{ address: '10.1.2.3' }]), true);
  assert.equal(await privateHost('menu2.example', async () => [{ address: '93.184.216.34' }]), false);
  assert.equal(await privateHost('gone.example', async () => { throw new Error('no'); }), true);
});
