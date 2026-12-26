import test from 'node:test';
import assert from 'node:assert/strict';
import { readPage } from '../server.js';

test('the reader refuses anything but public web pages before it starts a browser', async () => {
  await assert.rejects(readPage('file:///etc/passwd'), e => e.status === 400);
  await assert.rejects(readPage('http://127.0.0.1:5432/'), e => e.status === 400);
  await assert.rejects(readPage('http://172.17.0.1:9200/'), e => e.status === 400);
  await assert.rejects(readPage('http://localhost/'), e => e.status === 400);
});
