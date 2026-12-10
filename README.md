# Solana Narrative Weather

Which crypto narratives are heating up, which are cooling down — and how
healthy is the Solana ecosystem underneath?

A descriptive analytics board built for the Long Tail hackathon
(Analytics, Data & Media track). It turns CoinGecko market data into a
"weather map" of narrative rotation, plus Solana ecosystem breadth and
on-chain pool activity, and generates a one-paragraph daily summary you
can copy and share.

**Descriptive data only — not financial advice, no signals, no
recommendations, no wallet, no trading.**

![Solana Narrative Weather](screenshots/01-weather.png)

## What it shows

1. **Today's weather report** — a shareable one-paragraph summary
   generated from the data (market direction, warmest/coldest narrative,
   Solana breadth), with a copy button.
2. **Narrative sectors (24h)** — 12 curated sectors (AI Agents, AI,
   DeFi, DEX, Lending, Real World Assets, DePIN, Gaming, Meme, Solana
   Meme, NFT, Liquid Staking) with temperature bands from 24h market-cap
   change: hot ≥ +3%, warm ≥ +0.5%, mild within ±0.5%, cool > −3%,
   cold ≤ −3%.
3. **Solana ecosystem breadth** — how many of the top 50 Solana
   ecosystem coins are green over 24h and 7d, the median 24h change,
   and the top movers.
4. **Trending Solana pools (on-chain)** — pools with the most on-chain
   attention right now, with 24h volume and price change.

Example insight from the recorded snapshot (2026-12-10): total crypto
market cap fell 6.64% in 24h and only 13 of the top 50 Solana ecosystem
coins were green — yet the AI Agents narrative rose 3.67% against the
tape. That rotation is what this board makes visible at a glance.

## How CoinGecko API is used

CoinGecko data is the core of the product; every number on the page
comes from these endpoints:

- `GET /coins/categories` — sector market caps, 24h volumes, and 24h
  market-cap changes. The raw endpoint returns ~785 categories
  including junk/outliers (a +620% 24h jump was observed while
  probing), so the board curates 12 established narratives and
  documents that choice in `lib/weather.js`.
- `GET /coins/markets?category=solana-ecosystem&per_page=50&price_change_percentage=24h,7d`
  — Solana ecosystem breadth and top movers.
- `GET /global` — total market cap change and BTC dominance for the
  daily summary.
- `GET /onchain/networks/solana/trending_pools` — on-chain Solana pool
  activity (this is the Solana integration: real DEX pool data, read
  only).

Attribution: "Powered by CoinGecko API" is shown in the footer and in
the generated daily summary.

## How Solana is used

- Ecosystem breadth is computed over CoinGecko's `solana-ecosystem`
  category (top 50 by market cap). Note: that category includes some
  bridged/wrapped representations of non-native assets, so top movers
  can occasionally include familiar tickers from other ecosystems —
  this is CoinGecko's categorization, shown as-is.
- Trending pools come from CoinGecko's on-chain data for the Solana
  network. Read-only; no wallet connection, signing, or transactions.

Sector market caps are **global** CoinGecko categories (categories are
not chain-scoped), except Solana Meme which is Solana-specific. The UI
labels this honestly rather than implying the sectors are Solana-only.

## Run it

Requires Node.js ≥ 18 (tested on Node v24.x). Zero dependencies.

```bash
npm start          # replay mode: recorded snapshot, no API key needed
# open http://127.0.0.1:4174
```

Live mode (fresh CoinGecko data, 60-second cache):

```bash
cp .env.example .env   # fill in your own key; never commit .env
COINGECKO_API_KEY=your_key MODE=live npm start
```

Set `COINGECKO_API_PLAN=demo` if you use a Demo key (default is `pro`;
the plan selects the API host and header).

## Static demo

`docs/` is a static snapshot demo (GitHub Pages source) generated from
the recorded fixtures — it makes zero external requests and is labeled
as a recorded snapshot, not live data. Rebuild it after re-recording
fixtures:

```bash
COINGECKO_API_KEY=your_key node scripts/record-fixtures.mjs
node scripts/build-demo.mjs
```

## Tests

```bash
npm test
```

Unit tests cover temperature bands, sector curation/missing handling,
breadth/median math, daily-card wording (including a no-advice-words
check), the recorded fixture's completeness, the replay server, and
the static demo (snapshot embedded, no keys, no `innerHTML`).

## Limitations

- Replay/demo data is a recorded snapshot (timestamp shown on the
  page), not live.
- Live mode was tested with the 4 endpoints above; there is no
  historical time series — "rotation" is read from 24h changes and
  7d breadth, not from stored history.
- Sector definitions are CoinGecko's categories, curated to 12; a
  different curation would tell a slightly different story.

## What was built during the hackathon

Everything in this repo: the weather model (`lib/weather.js`), the
zero-dependency server, the UI, fixture recording, the static demo,
and the tests. Built with AI assistance; a real person owns the entry.

## License

MIT — see `LICENSE`.
