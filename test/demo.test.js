'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');

test('static demo embeds snapshot and makes no API calls', () => {
  const data = fs.readFileSync(path.join(root, 'docs', 'data.js'), 'utf8');
  assert.match(data, /window\.DEMO_DATA/);
  assert.doesNotMatch(data, /COINGECKO_API_KEY|x-cg-/);
  const html = fs.readFileSync(path.join(root, 'docs', 'index.html'), 'utf8');
  assert.match(html, /data\.js/);
  assert.match(html, /Static demo snapshot/);
  const app = fs.readFileSync(path.join(root, 'docs', 'app.js'), 'utf8');
  assert.doesNotMatch(app, /innerHTML/);
});
