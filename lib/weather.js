'use strict';

// Pure logic for Solana Narrative Weather. No network, no I/O: every
// function takes recorded or live CoinGecko payloads and returns the
// minimized, display-ready model. Descriptive only — nothing here
// recommends buying or selling anything.

// Curated narrative sectors. The raw categories endpoint returns 785
// categories including junk/outliers (a 620% 24h jump was observed in
// probing), so the board shows only these 12 established narratives.
// Sector market caps are global (CoinGecko categories are not chain
// scoped), except Solana Meme which is Solana-specific; the UI labels
// this honestly.
const SECTORS = [
  ['ai-agents', 'AI Agents'],
  ['artificial-intelligence', 'Artificial Intelligence'],
  ['decentralized-finance-defi', 'DeFi'],
  ['decentralized-exchange', 'DEX'],
  ['lending-borrowing', 'Lending'],
  ['real-world-assets-rwa', 'Real World Assets'],
  ['depin', 'DePIN'],
  ['gaming', 'Gaming'],
  ['meme-token', 'Meme'],
  ['solana-meme-coins', 'Solana Meme'],
  ['non-fungible-tokens-nft', 'NFT'],
  ['liquid-staking', 'Liquid Staking'],
];

function temperature(change24h) {
  if (!Number.isFinite(change24h)) return 'unknown';
  if (change24h >= 3) return 'hot';
  if (change24h >= 0.5) return 'warm';
  if (change24h > -0.5) return 'mild';
  if (change24h > -3) return 'cool';
  return 'cold';
}

function minimizeSectors(categories) {
  const byId = new Map((categories || []).map((c) => [c.id, c]));
  return SECTORS.map(([id, label]) => {
    const c = byId.get(id);
    if (!c) return { id, label, missing: true };
    return {
      id,
      label,
      market_cap_usd: c.market_cap ?? null,
      volume_24h_usd: c.volume_24h ?? null,
      change_24h_pct: c.market_cap_change_24h ?? null,
      temperature: temperature(c.market_cap_change_24h),
    };
  });
}

function median(values) {
  const sorted = [...values].sort((a, b) => a - b);
  if (!sorted.length) return null;
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

// Breadth of the Solana ecosystem: how many of the top coins are green.
function solanaBreadth(markets) {
  const coins = (markets || []).filter((c) => c && c.symbol);
  const green24 = coins.filter((c) => c.price_change_percentage_24h > 0).length;
  const green7d = coins.filter(
    (c) => c.price_change_percentage_7d_in_currency > 0
  ).length;
  return {
    tracked: coins.length,
    green_24h: green24,
    green_7d: green7d,
    median_change_24h_pct: median(
      coins.map((c) => c.price_change_percentage_24h).filter(Number.isFinite)
    ),
    top_movers: [...coins]
      .sort((a, b) => b.price_change_percentage_24h - a.price_change_percentage_24h)
      .slice(0, 5)
      .map((c) => ({
        symbol: String(c.symbol).toUpperCase(),
        name: c.name,
        change_24h_pct: c.price_change_percentage_24h,
      })),
  };
}

function minimizePools(trendingPools) {
  return ((trendingPools && trendingPools.data) || []).slice(0, 8).map((p) => ({
    name: p.attributes?.name ?? 'unknown pool',
    volume_24h_usd: Number(p.attributes?.volume_usd?.h24) || null,
    change_24h_pct: Number(p.attributes?.price_change_percentage?.h24) || null,
  }));
}

function minimizeGlobal(global) {
  const d = (global && global.data) || {};
  return {
    total_market_cap_usd: d.total_market_cap?.usd ?? null,
    market_cap_change_24h_pct: d.market_cap_change_percentage_24h_usd ?? null,
    btc_dominance_pct: d.market_cap_percentage?.btc ?? null,
  };
}

function fmtPct(v) {
  if (!Number.isFinite(v)) return 'n/a';
  return `${v >= 0 ? '+' : ''}${v.toFixed(2)}%`;
}

// One shareable, descriptive summary. Every number comes from the model;
// no advice, no prediction.
function dailyCard(model) {
  const sectors = model.sectors.filter((s) => !s.missing);
  const hottest = [...sectors].sort(
    (a, b) => b.change_24h_pct - a.change_24h_pct
  )[0];
  const coldest = [...sectors].sort(
    (a, b) => a.change_24h_pct - b.change_24h_pct
  )[0];
  const g = model.global;
  const b = model.breadth;
  const lines = [
    `Crypto market cap ${fmtPct(g.market_cap_change_24h_pct)} in 24h (BTC dominance ${
      Number.isFinite(g.btc_dominance_pct) ? g.btc_dominance_pct.toFixed(1) + '%' : 'n/a'
    }).`,
    hottest
      ? `Warmest narrative: ${hottest.label} ${fmtPct(hottest.change_24h_pct)}. Coldest: ${coldest.label} ${fmtPct(coldest.change_24h_pct)}.`
      : 'Sector data unavailable.',
    `Solana breadth: ${b.green_24h} of ${b.tracked} top ecosystem coins green in 24h, ${b.green_7d} of ${b.tracked} green over 7d.`,
    'Descriptive data only, not financial advice. Powered by CoinGecko API.',
  ];
  return lines.join(' ');
}

function buildModel({ categories, markets, global, trendingPools, recordedAt, source }) {
  const model = {
    recorded_at: recordedAt,
    source,
    sectors: minimizeSectors(categories),
    breadth: solanaBreadth(markets),
    pools: minimizePools(trendingPools),
    global: minimizeGlobal(global),
  };
  model.bars = sectorBars(model.sectors);
  model.daily_card = dailyCard(model);
  return model;
}

// Bar lengths for the sector chart: scaled to the largest absolute
// 24h change so hot and cold sectors share one honest axis.
function sectorBars(sectors) {
  const present = (sectors || []).filter(
    (s) => !s.missing && Number.isFinite(s.change_24h_pct)
  );
  const max = Math.max(0, ...present.map((s) => Math.abs(s.change_24h_pct)));
  return present
    .map((s) => ({
      label: s.label,
      change_24h_pct: s.change_24h_pct,
      temperature: s.temperature,
      width_pct: max === 0 ? 0 : Math.round((Math.abs(s.change_24h_pct) / max) * 100),
      direction: s.change_24h_pct >= 0 ? 'up' : 'down',
    }))
    .sort((a, b) => b.change_24h_pct - a.change_24h_pct);
}

module.exports = {
  SECTORS,
  temperature,
  minimizeSectors,
  solanaBreadth,
  minimizePools,
  minimizeGlobal,
  dailyCard,
  buildModel,
  fmtPct,
  sectorBars,
};
