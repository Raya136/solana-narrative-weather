'use strict';
// Renders /api/weather (or window.DEMO_DATA in the static demo).
// textContent only — API strings are never injected as HTML.

function el(tag, text, className) {
  const node = document.createElement(tag);
  if (text != null) node.textContent = text;
  if (className) node.className = className;
  return node;
}

function fmtPct(v) {
  if (!Number.isFinite(v)) return 'n/a';
  return `${v >= 0 ? '+' : ''}${v.toFixed(2)}%`;
}

function fmtUsd(v) {
  if (!Number.isFinite(v)) return 'n/a';
  if (Math.abs(v) >= 1e12) return `$${(v / 1e12).toFixed(2)}T`;
  if (Math.abs(v) >= 1e9) return `$${(v / 1e9).toFixed(2)}B`;
  if (Math.abs(v) >= 1e6) return `$${(v / 1e6).toFixed(1)}M`;
  return `$${Math.round(v).toLocaleString('en-US')}`;
}

const TEMP_LABEL = {
  hot: 'Hot',
  warm: 'Warm',
  mild: 'Mild',
  cool: 'Cool',
  cold: 'Cold',
  unknown: 'Unknown',
};

function render(model) {
  const meta = document.getElementById('meta');
  meta.textContent =
    model.mode === 'live'
      ? `Live data · updated ${model.recorded_at}`
      : `Recorded snapshot · ${model.recorded_at} · ${model.source}`;

  document.getElementById('daily-card').textContent = model.daily_card;
  const copyBtn = document.getElementById('copy-card');
  copyBtn.addEventListener('click', async () => {
    const status = document.getElementById('copy-status');
    try {
      await navigator.clipboard.writeText(model.daily_card);
      status.textContent = 'Copied.';
    } catch {
      status.textContent = 'Copy failed — select the text manually.';
    }
  });

  const chart = document.getElementById('chart');
  chart.replaceChildren();
  for (const bar of model.bars || []) {
    const row = el('div', null, 'bar-row');
    row.append(el('span', bar.label, 'bar-label'));
    const track = el('div', null, 'bar-track');
    const fill = el('div', null, `bar-fill temp-${bar.temperature}`);
    fill.style.width = `${bar.width_pct}%`;
    track.append(fill);
    row.append(track);
    row.append(el('span', fmtPct(bar.change_24h_pct), 'bar-value'));
    chart.append(row);
  }

  const grid = document.getElementById('sectors');
  grid.replaceChildren();
  const sectors = [...model.sectors].sort(
    (a, b) => (b.change_24h_pct ?? -Infinity) - (a.change_24h_pct ?? -Infinity)
  );
  for (const s of sectors) {
    const card = el('article', null, `sector temp-${s.temperature || 'unknown'}`);
    card.append(el('h3', s.label));
    if (s.missing) {
      card.append(el('p', 'Data unavailable in this snapshot.'));
    } else {
      card.append(el('p', `${TEMP_LABEL[s.temperature]} · ${fmtPct(s.change_24h_pct)}`, 'temp'));
      card.append(el('p', `Market cap ${fmtUsd(s.market_cap_usd)}`));
      card.append(el('p', `24h volume ${fmtUsd(s.volume_24h_usd)}`));
    }
    grid.append(card);
  }

  const b = model.breadth;
  const breadth = document.getElementById('breadth');
  breadth.replaceChildren(
    el('p', `${b.green_24h} of ${b.tracked} top Solana ecosystem coins are green in 24h; ${b.green_7d} of ${b.tracked} over 7 days.`),
    el('p', `Median 24h change: ${fmtPct(b.median_change_24h_pct)}.`)
  );

  const movers = document.getElementById('movers');
  movers.replaceChildren();
  for (const m of b.top_movers) {
    movers.append(el('li', `${m.symbol} (${m.name}) ${fmtPct(m.change_24h_pct)}`));
  }

  const pools = document.getElementById('pools');
  pools.replaceChildren();
  for (const p of model.pools) {
    pools.append(
      el('li', `${p.name} — 24h volume ${fmtUsd(p.volume_24h_usd)}, price ${fmtPct(p.change_24h_pct)}`)
    );
  }
}

async function main() {
  if (window.DEMO_DATA) return render({ mode: 'replay', ...window.DEMO_DATA });
  const res = await fetch('/api/weather');
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  render(await res.json());
}

main().catch((err) => {
  document.getElementById('meta').textContent = `Could not load data: ${err.message}`;
});
