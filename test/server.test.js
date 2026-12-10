'use strict';
const test = require('node:test');
const assert = require('node:assert');
const { server } = require('../server');

test('replay server serves page and weather API', async (t) => {
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  t.after(() => server.close());
  const base = `http://127.0.0.1:${server.address().port}`;

  const page = await fetch(base + '/');
  assert.equal(page.status, 200);
  assert.match(await page.text(), /Solana Narrative Weather/);

  const api = await fetch(base + '/api/weather');
  assert.equal(api.status, 200);
  const body = await api.json();
  assert.equal(body.mode, 'replay');
  assert.equal(body.sectors.length, 12);
  assert.equal(body.breadth.tracked, 50);

  const missing = await fetch(base + '/nope');
  assert.equal(missing.status, 404);
});
