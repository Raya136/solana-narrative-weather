// Records real CoinGecko responses into fixtures/weather.json (minimized
// model only). Requires COINGECKO_API_KEY in the environment.
// Usage: COINGECKO_API_KEY=... node scripts/record-fixtures.mjs
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { buildModel } = require('../lib/weather.js');
const { ENDPOINTS } = require('../server.js');

const root = fileURLToPath(new URL('..', import.meta.url));
const key = process.env.COINGECKO_API_KEY || '';
const plan = process.env.COINGECKO_API_PLAN === 'demo' ? 'demo' : 'pro';
const base =
  plan === 'demo'
    ? 'https://api.coingecko.com/api/v3'
    : 'https://pro-api.coingecko.com/api/v3';
if (!key) {
  console.error('COINGECKO_API_KEY is required');
  process.exit(1);
}

async function get(apiPath) {
  const res = await fetch(base + apiPath, {
    headers: {
      accept: 'application/json',
      [plan === 'demo' ? 'x-cg-demo-api-key' : 'x-cg-pro-api-key']: key,
    },
  });
  if (!res.ok) throw new Error(`${apiPath} -> HTTP ${res.status}`);
  return res.json();
}

const [categories, markets, global, trendingPools] = await Promise.all([
  get(ENDPOINTS.categories),
  get(ENDPOINTS.markets),
  get(ENDPOINTS.global),
  get(ENDPOINTS.trendingPools),
]);

const model = buildModel({
  categories,
  markets,
  global,
  trendingPools,
  recordedAt: new Date().toISOString(),
  source: 'recorded CoinGecko API responses (minimized)',
});
writeFileSync(join(root, 'fixtures/weather.json'), JSON.stringify(model, null, 2) + '\n');
console.log('recorded', model.recorded_at);
console.log(model.daily_card);
