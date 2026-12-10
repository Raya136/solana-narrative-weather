'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const {
  SECTORS,
  temperature,
  minimizeSectors,
  solanaBreadth,
  dailyCard,
  buildModel,
  sectorBars,
} = require('../lib/weather');

test('temperature bands', () => {
  assert.equal(temperature(3), 'hot');
  assert.equal(temperature(0.5), 'warm');
  assert.equal(temperature(0), 'mild');
  assert.equal(temperature(-1), 'cool');
  assert.equal(temperature(-3), 'cold');
  assert.equal(temperature(undefined), 'unknown');
});

test('sectors are the curated 12 and missing ones are flagged', () => {
  const out = minimizeSectors([
    { id: 'ai-agents', market_cap: 10, volume_24h: 2, market_cap_change_24h: 3.67 },
  ]);
  assert.equal(out.length, 12);
  assert.equal(SECTORS.length, 12);
  assert.equal(out[0].temperature, 'hot');
  assert.equal(out[1].missing, true);
});

test('breadth counts green coins and median', () => {
  const markets = [
    { symbol: 'a', name: 'A', price_change_percentage_24h: 5, price_change_percentage_7d_in_currency: 1 },
    { symbol: 'b', name: 'B', price_change_percentage_24h: -2, price_change_percentage_7d_in_currency: 3 },
    { symbol: 'c', name: 'C', price_change_percentage_24h: 1, price_change_percentage_7d_in_currency: -1 },
  ];
  const b = solanaBreadth(markets);
  assert.equal(b.tracked, 3);
  assert.equal(b.green_24h, 2);
  assert.equal(b.green_7d, 2);
  assert.equal(b.median_change_24h_pct, 1);
  assert.equal(b.top_movers[0].symbol, 'A');
});

test('daily card is descriptive and carries the disclaimer', () => {
  const model = buildModel({
    categories: [
      { id: 'ai-agents', market_cap: 10, volume_24h: 2, market_cap_change_24h: 3.67 },
      { id: 'meme-token', market_cap: 10, volume_24h: 2, market_cap_change_24h: -2.37 },
    ],
    markets: [
      { symbol: 'sol', name: 'Solana', price_change_percentage_24h: -1, price_change_percentage_7d_in_currency: -2 },
    ],
    global: { data: { total_market_cap: { usd: 3e12 }, market_cap_change_percentage_24h_usd: -6.64, market_cap_percentage: { btc: 54.3 } } },
    trendingPools: { data: [{ attributes: { name: 'X / SOL', volume_usd: { h24: '1000' }, price_change_percentage: { h24: '2.5' } } }] },
    recordedAt: '2026-12-10T17:30:13.391Z',
    source: 'test',
  });
  assert.match(model.daily_card, /AI Agents \+3\.67%/);
  assert.match(model.daily_card, /not financial advice/);
  assert.doesNotMatch(model.daily_card, /buy|sell|signal|target price/i);
  assert.equal(model.pools[0].volume_24h_usd, 1000);
});

test('recorded fixture is complete and sane', () => {
  const fixture = JSON.parse(
    fs.readFileSync(path.join(__dirname, '..', 'fixtures', 'weather.json'), 'utf8')
  );
  assert.equal(fixture.sectors.length, 12);
  assert.equal(fixture.sectors.filter((s) => s.missing).length, 0);
  assert.equal(fixture.breadth.tracked, 50);
  assert.ok(fixture.pools.length > 0);
  assert.match(fixture.daily_card, /Powered by CoinGecko API/);
  assert.ok(fixture.recorded_at);
});

test('sector bars scale to the largest absolute change', () => {
  const bars = sectorBars([
    { label: 'A', change_24h_pct: 4, temperature: 'hot' },
    { label: 'B', change_24h_pct: -2, temperature: 'cool' },
    { label: 'C', missing: true },
  ]);
  assert.equal(bars.length, 2);
  assert.equal(bars[0].label, 'A');
  assert.equal(bars[0].width_pct, 100);
  assert.equal(bars[0].direction, 'up');
  assert.equal(bars[1].width_pct, 50);
  assert.equal(bars[1].direction, 'down');
  assert.deepEqual(sectorBars([]), []);
});
