'use strict';

// Solana Narrative Weather server. Zero dependencies (node:http only).
// Binds 127.0.0.1 only. Default mode "replay" serves recorded,
// minimized CoinGecko fixtures — no API key needed. MODE=live fetches
// fresh data with COINGECKO_API_KEY from the environment.

const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { buildModel } = require('./lib/weather');

const ROOT = __dirname;
const PUBLIC_DIR = path.join(ROOT, 'public');
const FIXTURES_DIR = path.join(ROOT, 'fixtures');
const MODE = process.env.MODE === 'live' ? 'live' : 'replay';
const PORT = Number(process.env.PORT || 4174);
const API_KEY = process.env.COINGECKO_API_KEY || '';
const API_PLAN = process.env.COINGECKO_API_PLAN === 'demo' ? 'demo' : 'pro';
const API_BASE =
  API_PLAN === 'demo'
    ? 'https://api.coingecko.com/api/v3'
    : 'https://pro-api.coingecko.com/api/v3';

const STATIC_FILES = {
  '/': ['index.html', 'text/html; charset=utf-8'],
  '/index.html': ['index.html', 'text/html; charset=utf-8'],
  '/app.js': ['app.js', 'text/javascript; charset=utf-8'],
  '/styles.css': ['styles.css', 'text/css; charset=utf-8'],
};

const ENDPOINTS = {
  categories: '/coins/categories',
  markets:
    '/coins/markets?vs_currency=usd&category=solana-ecosystem&order=market_cap_desc&per_page=50&page=1&price_change_percentage=24h,7d',
  global: '/global',
  trendingPools: '/onchain/networks/solana/trending_pools?page=1',
};

let cache = null;
let cacheAt = 0;

async function cgFetch(apiPath) {
  const headers = { accept: 'application/json' };
  if (API_KEY) {
    headers[API_PLAN === 'demo' ? 'x-cg-demo-api-key' : 'x-cg-pro-api-key'] = API_KEY;
  }
  const res = await fetch(API_BASE + apiPath, { headers });
  if (!res.ok) throw new Error(`CoinGecko ${apiPath} -> HTTP ${res.status}`);
  return res.json();
}

async function liveModel() {
  if (cache && Date.now() - cacheAt < 60_000) return cache;
  const [categories, markets, global, trendingPools] = await Promise.all([
    cgFetch(ENDPOINTS.categories),
    cgFetch(ENDPOINTS.markets),
    cgFetch(ENDPOINTS.global),
    cgFetch(ENDPOINTS.trendingPools),
  ]);
  cache = buildModel({
    categories,
    markets,
    global,
    trendingPools,
    recordedAt: new Date().toISOString(),
    source: 'live CoinGecko API',
  });
  cacheAt = Date.now();
  return cache;
}

function replayModel() {
  const fixture = JSON.parse(
    fs.readFileSync(path.join(FIXTURES_DIR, 'weather.json'), 'utf8')
  );
  return fixture;
}

function sendJson(res, status, body) {
  const text = JSON.stringify(body);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(text),
    'Cache-Control': 'no-store',
  });
  res.end(text);
}

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://127.0.0.1');
    if (url.pathname === '/api/weather') {
      const model = MODE === 'live' ? await liveModel() : replayModel();
      return sendJson(res, 200, { mode: MODE, ...model });
    }
    const entry = STATIC_FILES[url.pathname];
    if (!entry) return sendJson(res, 404, { error: 'not found' });
    const [file, type] = entry;
    const body = fs.readFileSync(path.join(PUBLIC_DIR, file));
    res.writeHead(200, { 'Content-Type': type, 'Cache-Control': 'no-store' });
    return res.end(body);
  } catch (err) {
    return sendJson(res, 502, { error: String(err.message || err) });
  }
});

if (require.main === module) {
  server.listen(PORT, '127.0.0.1', () => {
    console.log(`Solana Narrative Weather (${MODE}) at http://127.0.0.1:${PORT}`);
  });
}

module.exports = { server, ENDPOINTS };
