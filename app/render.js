// PriceProof interactive view renderer (catalog grid, filters, detail forensic audit, cross-store comparison & shortlist).
import { CATALOG_CHECKED_UTC, RAW_DEALS } from './deals-catalog.js';
import { buildComparisonGroups, evaluateDealQuality, summarizeCatalog } from './verdict-engine.js';
import { extractFacets, filterDeals, sortDeals } from './filters.js';

const ALL_DEALS = buildComparisonGroups(RAW_DEALS.map(evaluateDealQuality));
const SUMMARY = summarizeCatalog(ALL_DEALS);
const FACETS = extractFacets(ALL_DEALS);

const state = {
  search: '',
  category: 'all',
  store: 'all',
  verdict: 'all',
  minDiscount: 0,
  sortBy: 'score',
  comparedOnly: false,
  savedOnly: false,
  savedIds: new Set(['airpods-pro-3-amazon', 'lg-c6-65-bestbuy']),
  limit: 9,
};

function esc(s) {
  return String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function fmtPrice(n) {
  return `$${Number.isInteger(n) ? n.toLocaleString() : n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function fmtChecked(iso) {
  const d = iso.replace('T', ' ').replace(':00Z', ' UTC');
  return d.slice(5);
}

let lastHash = null;

function parseRoute() {
  const hash = window.location.hash || '#/';
  const [routePart, queryPart] = hash.split('?');
  if (hash !== lastHash) {
    lastHash = hash;
    if (queryPart) {
      const q = new URLSearchParams(queryPart);
      state.search = q.get('q') || '';
      state.category = q.get('cat') || 'all';
      state.store = q.get('store') || 'all';
      state.verdict = q.get('verdict') || 'all';
      state.minDiscount = Number(q.get('disc')) || 0;
      state.sortBy = q.get('sort') || 'score';
      state.comparedOnly = q.get('cmp') === '1';
      state.savedOnly = q.get('saved') === '1';
      if (q.get('limit')) state.limit = Math.max(4, Number(q.get('limit')) || 9);
    }
  }
  const matchDeal = routePart.match(/^#\/deal\/([^/?]+)/);
  if (matchDeal) return { view: 'deal', id: decodeURIComponent(matchDeal[1]) };
  return { view: 'list' };
}

export function renderHeaderControls(route) {
  const savedDeals = ALL_DEALS.filter((d) => state.savedIds.has(d.id));
  const savedSum = Math.round(savedDeals.reduce((s, d) => s + d.savedUsd, 0));
  document.getElementById('mastRight').innerHTML = `
    <a href="#/" class="nav-pill ${route.view === 'list' && !state.comparedOnly && !state.savedOnly ? 'active' : ''}" id="navAll">All Deals (${SUMMARY.totalDeals})</a>
    <button type="button" class="nav-pill ${state.comparedOnly ? 'active' : ''}" id="navCompare">Store Compare (${SUMMARY.comparedProducts})</button>
    <button type="button" class="nav-pill ${state.savedOnly ? 'active' : ''}" id="navSaved">Shortlist (${savedDeals.length} &middot; Save $${savedSum.toLocaleString()})</button>
  `;
  document.getElementById('navCompare').addEventListener('click', () => {
    state.comparedOnly = !state.comparedOnly;
    state.savedOnly = false;
    if (route.view !== 'list') window.location.hash = '#/';
    else renderCurrentView();
  });
  document.getElementById('navSaved').addEventListener('click', () => {
    state.savedOnly = !state.savedOnly;
    state.comparedOnly = false;
    if (route.view !== 'list') window.location.hash = '#/';
    else renderCurrentView();
  });
}

export function renderStatsRibbon(visibleDeals) {
  const realCount = visibleDeals.filter((d) => d.verdictTier === 'low' || d.verdictTier === 'strong').length;
  const warnedCount = visibleDeals.filter((d) => d.verdictTier === 'routine' || d.verdictTier === 'inflated').length;
  const avgDisc = visibleDeals.length
    ? Math.round(visibleDeals.reduce((s, d) => s + d.discountPct, 0) / visibleDeals.length)
    : 0;
  return `
    <section class="stats-ribbon" aria-label="Catalog verification summary">
      <div class="stat-box">
        <div class="stat-k">Verified Live Deals</div>
        <div class="stat-v">${visibleDeals.length} / ${SUMMARY.totalDeals}</div>
        <div class="stat-s">${SUMMARY.storeCount} major retailers &middot; ${SUMMARY.categoryCount} categories</div>
      </div>
      <div class="stat-box">
        <div class="stat-k">Genuine Lows &amp; Strong Buys</div>
        <div class="stat-v" style="color:var(--low)">${realCount} verified</div>
        <div class="stat-s">${SUMMARY.counts.low} all-time lows &middot; ${SUMMARY.counts.strong} strong drops</div>
      </div>
      <div class="stat-box">
        <div class="stat-k">Fake / Routine Alerts</div>
        <div class="stat-v" style="color:var(--inflated)">${warnedCount} flagged</div>
        <div class="stat-s">${SUMMARY.counts.inflated} inflated MSRP &middot; ${SUMMARY.counts.routine} routine/overpriced</div>
      </div>
      <div class="stat-box">
        <div class="stat-k">Avg Discount &amp; Comparisons</div>
        <div class="stat-v">${avgDisc}% off</div>
        <div class="stat-s">${SUMMARY.comparedProducts} products compared side-by-side</div>
      </div>
    </section>
  `;
}

export function renderFilterBar() {
  const catOpts = FACETS.categories.map(([c, n]) =>
    `<option value="${esc(c)}" ${state.category === c ? 'selected' : ''}>${esc(c)} (${n})</option>`).join('');
  const storeOpts = FACETS.stores.map(([s, n]) =>
    `<option value="${esc(s)}" ${state.store === s ? 'selected' : ''}>${esc(s)} (${n})</option>`).join('');
  const verdictBtns = [
    ['all', 'All Verdicts'],
    ['low', 'All-Time Low'],
    ['strong', 'Strong'],
    ['routine', 'Routine'],
    ['inflated', 'Inflated Alert'],
  ].map(([v, lbl]) => `<button type="button" class="pill-btn ${state.verdict === v ? 'active' : ''}" data-verdict="${v}">${lbl}</button>`).join('');

  return `
    <section class="filter-bar" aria-label="Search and filter deals">
      <input id="searchInput" class="search-input" type="search" value="${esc(state.search)}" placeholder="Search product, brand, store..." autocomplete="off">
      <select id="catSelect" class="filter-select" aria-label="Category">
        <option value="all">All Categories</option>${catOpts}
      </select>
      <select id="storeSelect" class="filter-select" aria-label="Store">
        <option value="all">All Stores</option>${storeOpts}
      </select>
      <select id="discSelect" class="filter-select" aria-label="Minimum discount">
        <option value="0" ${state.minDiscount === 0 ? 'selected' : ''}>Any Discount</option>
        <option value="15" ${state.minDiscount === 15 ? 'selected' : ''}>15%+ Off</option>
        <option value="25" ${state.minDiscount === 25 ? 'selected' : ''}>25%+ Off</option>
        <option value="35" ${state.minDiscount === 35 ? 'selected' : ''}>35%+ Off</option>
        <option value="45" ${state.minDiscount === 45 ? 'selected' : ''}>45%+ Off</option>
      </select>
      <div class="pill-row" id="verdictPills">${verdictBtns}</div>
      <select id="sortSelect" class="filter-select" aria-label="Sort deals">
        <option value="score" ${state.sortBy === 'score' ? 'selected' : ''}>Sort: Best Value Score</option>
        <option value="discount" ${state.sortBy === 'discount' ? 'selected' : ''}>Sort: Biggest % Off</option>
        <option value="savings" ${state.sortBy === 'savings' ? 'selected' : ''}>Sort: Most $ Saved</option>
        <option value="price_asc" ${state.sortBy === 'price_asc' ? 'selected' : ''}>Sort: Lowest Price</option>
        <option value="price_desc" ${state.sortBy === 'price_desc' ? 'selected' : ''}>Sort: Highest Price</option>
      </select>
      <button type="button" class="btn-mini" id="resetFiltersBtn">Reset</button>
    </section>
  `;
}

export function renderActiveFilterChips(matchedCount) {
  const sortLabels = { discount: 'Biggest % Off', savings: 'Most $ Saved', price_asc: 'Lowest Price', price_desc: 'Highest Price' };
  const chips = [];
  if (state.search.trim()) chips.push(`Query: "${state.search.trim()}"`);
  if (state.category !== 'all') chips.push(`Category: ${state.category}`);
  if (state.store !== 'all') chips.push(`Store: ${state.store}`);
  if (state.verdict !== 'all') chips.push(`Verdict: ${state.verdict.toUpperCase()}`);
  if (state.minDiscount > 0) chips.push(`Discount: ${state.minDiscount}%+`);
  if (state.comparedOnly) chips.push('Multi-Store Comparisons Only');
  if (state.savedOnly) chips.push('Saved Shortlist');
  if (state.sortBy !== 'score') chips.push(`Sort: ${sortLabels[state.sortBy] || state.sortBy}`);
  if (!chips.length) return '';
  return `<div class="active-bar"><strong>Showing ${matchedCount} of ${SUMMARY.totalDeals} deals:</strong> ${chips.map((c) => `<span class="active-chip">${esc(c)}</span>`).join('')}</div>`;
}

export function renderRedFlagStrip() {
  const flagged = [
    ALL_DEALS.find((d) => d.id === 'macbook-neo-a18-amazon'),
    ALL_DEALS.find((d) => d.id === 'ipad-air-m4-bestbuy'),
    ALL_DEALS.find((d) => d.id === 'lg-c6-65-walmart'),
  ].filter(Boolean);
  if (!flagged.length) return '';
  return `
    <section class="alert-strip" aria-label="Fake sale and overpriced store alerts">
      <div class="alert-head">
        <span>Honest Deal Watch: Inflated List Prices &amp; Store Price Traps Flagged Today</span>
        <span>${SUMMARY.counts.inflated} Inflated MSRP &middot; ${SUMMARY.counts.routine} Routine / Overpriced</span>
      </div>
      <div class="alert-grid">
        ${flagged.map((d) => `
          <a href="#/deal/${esc(d.id)}" class="alert-item ${d.verdictTier === 'routine' ? 'is-routine' : ''}">
            <div class="alert-item-top">
              <span>${esc(d.title.replace(' (2026 Model)', '').replace(' (A18 Pro Laptop)', ' A18'))} (${esc(d.store)})</span>
              <span class="verdict-badge v-${esc(d.verdictTier)}">${esc(d.verdictLabel)}</span>
            </div>
            <div class="alert-item-sub"><strong>${fmtPrice(d.price)}</strong> (was ${fmtPrice(d.was)}, -${d.discountPct}%) &mdash; ${esc(d.verdictEvidence)}</div>
          </a>
        `).join('')}
      </div>
    </section>
  `;
}

export function renderDealCard(d) {
  const saved = state.savedIds.has(d.id);
  const compareHtml = d.storeCount > 1
    ? (d.isBestStorePrice
      ? `<a href="#/deal/${esc(d.id)}" class="compare-hint">Best of ${d.storeCount} stores &rarr;</a>`
      : `<a href="#/deal/${esc(d.id)}" class="compare-hint" style="color:var(--inflated)">Save $${Math.round(d.deltaVsBest)} at ${esc(d.bestStoreName)} &rarr;</a>`)
    : `<a href="#/deal/${esc(d.id)}" class="compare-hint">Price audit &rarr;</a>`;

  const lo = Math.min(d.price, d.priorLow, d.typicalStreet) * 0.94;
  const hi = Math.max(d.was, d.typicalStreet, d.price) * 1.03;
  const span = Math.max(1, hi - lo);
  const pos = (v) => Math.max(4, Math.min(96, Math.round(((v - lo) / span) * 100)));
  const streetTag = d.vsStreetPct > 0
    ? `-${d.vsStreetPct}% vs 90d avg (${fmtPrice(d.typicalStreet)})`
    : `+${Math.abs(d.vsStreetPct)}% above 90d avg (${fmtPrice(d.typicalStreet)})`;

  return `
    <article class="deal-card tier-${esc(d.verdictTier)}">
      <div class="card-top">
        <div>
          <span class="store-tag">${esc(d.store)}</span>
          <span class="cat-tag">${esc(d.category)}</span>
        </div>
        <div class="badge-pair">
          <span class="score-chip s-${esc(d.verdictTier)}" title="PriceProof value score">${d.score}/100</span>
          <span class="verdict-badge v-${esc(d.verdictTier)}">${esc(d.verdictLabel)}</span>
        </div>
      </div>
      <h2 class="card-title"><a href="#/deal/${esc(d.id)}">${esc(d.title)}</a></h2>
      <div class="price-row">
        <div class="price-main">
          <span class="sale-price">${fmtPrice(d.price)}</span>
          <span class="was-price">${fmtPrice(d.was)}</span>
        </div>
        <span class="disc-pill ${d.verdictTier === 'inflated' ? 'muted-disc' : ''}">-${d.discountPct}% &middot; Save $${Math.round(d.savedUsd)}</span>
      </div>
      <div class="mini-meter" title="Price position vs prior low and 90-day street price">
        <div class="mini-track">
          <span class="mini-band" style="left:${pos(d.priorLow)}%;width:${Math.max(4, pos(d.typicalStreet) - pos(d.priorLow))}%"></span>
          <span class="mini-tick" style="left:${pos(d.typicalStreet)}%"></span>
          <span class="mini-dot d-${esc(d.verdictTier)}" style="left:${pos(d.price)}%"></span>
        </div>
        <span class="mini-caption ${d.vsStreetPct < 0 ? 'warn-cap' : ''}">${esc(streetTag)}</span>
      </div>
      <div class="evidence-line">${esc(d.verdictEvidence)}</div>
      <div class="promo-line">
        <span>${esc(d.promo)}</span>
        ${compareHtml}
      </div>
      <div class="card-foot">
        <div class="provenance">
          Checked ${esc(fmtChecked(d.checked))}<br>
          Source: ${esc(d.source)}
        </div>
        <div class="card-actions">
          <button type="button" class="btn-mini ${saved ? 'saved' : ''}" data-save="${esc(d.id)}">${saved ? 'Saved' : 'Save'}</button>
          <a href="${esc(d.url)}" class="cta-store" target="_blank" rel="noopener noreferrer">View at ${esc(d.store)} &nearr;</a>
        </div>
      </div>
    </article>
  `;
}

export function renderComparisonDetail(deal) {
  if (!deal) {
    return `<div class="panel"><h2>Deal not found</h2><p><a href="#/" class="nav-pill">&larr; Back to all deals</a></p></div>`;
  }
  const saved = state.savedIds.has(deal.id);
  const lo = Math.min(deal.price, deal.priorLow, deal.typicalStreet) * 0.92;
  const hi = Math.max(deal.was, deal.typicalStreet, deal.price) * 1.04;
  const span = Math.max(1, hi - lo);
  const pctX = (v) => (18 + ((v - lo) / span) * 404).toFixed(1);

  const peerRows = deal.peers.map((p) => `
    <tr class="${p.price <= deal.bestStorePrice ? 'best-row' : ''}">
      <td><strong>${esc(p.store)}</strong> ${p.id === deal.id ? '<span class="cat-tag">(viewing)</span>' : ''}</td>
      <td class="r"><strong>${fmtPrice(p.price)}</strong></td>
      <td class="r">${fmtPrice(p.was)}</td>
      <td class="r">-${p.discountPct}%</td>
      <td><span class="verdict-badge v-${esc(p.verdictTier)}">${esc(p.verdictLabel)}</span></td>
      <td>${esc(p.promo)}</td>
      <td class="r"><a href="${esc(p.url)}" class="cta-store" target="_blank" rel="noopener noreferrer">Open &nearr;</a></td>
    </tr>
  `).join('');

  const related = ALL_DEALS
    .filter((d) => d.category === deal.category && d.productGroup !== deal.productGroup)
    .sort((a, b) => b.score - a.score)
    .slice(0, 3);

  return `
    <div style="margin:8px 0 6px;display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
      <a href="#/" class="nav-pill">&larr; Back to All ${SUMMARY.totalDeals} Deals</a>
      <span class="cat-tag">Verified ${esc(fmtChecked(deal.checked))} &middot; ${esc(deal.source)}</span>
    </div>
    <div class="detail-layout">
      <section class="panel">
        <div class="det-header">
          <div>
            <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap">
              <span class="store-tag">${esc(deal.store)}</span>
              <span class="cat-tag">${esc(deal.category)}</span>
              <span class="verdict-badge v-${esc(deal.verdictTier)}">${esc(deal.verdictLabel)}</span>
            </div>
            <h2 class="det-title">${esc(deal.title)}</h2>
          </div>
          <div style="display:flex;gap:6px">
            <button type="button" class="btn-mini ${saved ? 'saved' : ''}" data-save="${esc(deal.id)}">${saved ? 'Saved in Shortlist' : 'Save Deal'}</button>
            <a href="${esc(deal.url)}" class="cta-store" target="_blank" rel="noopener noreferrer">Buy at ${esc(deal.store)} &nearr;</a>
          </div>
        </div>

        <div class="det-prices">
          <span class="det-sale">${fmtPrice(deal.price)}</span>
          <span class="det-was">${fmtPrice(deal.was)}</span>
          <span class="disc-pill ${deal.verdictTier === 'inflated' ? 'muted-disc' : ''}">-${deal.discountPct}% &middot; Save ${fmtPrice(deal.savedUsd)}</span>
        </div>

        <div class="evidence-line" style="font-size:12.5px;padding:8px 10px">
          <strong>Is it really a deal?</strong> ${esc(deal.verdictEvidence)}
        </div>

        <div class="meter-box">
          <div class="stat-k" style="margin-bottom:4px">Price Benchmark Scale (Historical Low vs. 90-Day Street vs. List Price)</div>
          <svg viewBox="0 0 440 40" width="100%" height="40" role="img" aria-label="Price comparison gauge">
            <line x1="18" y1="20" x2="422" y2="20" stroke="#cfc6b6" stroke-width="4" stroke-linecap="round"/>
            <line x1="${pctX(deal.priorLow)}" y1="20" x2="${pctX(deal.typicalStreet)}" y2="20" stroke="#175096" stroke-width="6" stroke-opacity="0.35"/>
            <circle cx="${pctX(deal.was)}" cy="20" r="5" fill="#7a828e"/>
            <circle cx="${pctX(deal.typicalStreet)}" cy="20" r="5.5" fill="#175096"/>
            <circle cx="${pctX(deal.priorLow)}" cy="20" r="5.5" fill="#0b6a46"/>
            <circle cx="${pctX(deal.price)}" cy="20" r="7.5" fill="#c6351d" stroke="#fffdf9" stroke-width="2"/>
          </svg>
          <div class="meter-labels">
            <span style="color:var(--drop)">Today: ${fmtPrice(deal.price)}</span>
            <span style="color:var(--low)">Prior Low: ${fmtPrice(deal.priorLow)}</span>
            <span style="color:var(--strong)">90d Street: ${fmtPrice(deal.typicalStreet)}</span>
            <span>List / Usual: ${fmtPrice(deal.was)}</span>
          </div>
        </div>

        <div class="audit-grid">
          <div class="audit-cell"><div class="k">Verified Math</div><div class="v">-${deal.discountPct}% (${fmtPrice(deal.savedUsd)})</div></div>
          <div class="audit-cell"><div class="k">Vs. 90d Street</div><div class="v" style="color:${deal.vsStreetPct >= 0 ? 'var(--low)' : 'var(--inflated)'}">${deal.vsStreetPct >= 0 ? `-${deal.vsStreetPct}%` : `+${Math.abs(deal.vsStreetPct)}% above`}</div></div>
          <div class="audit-cell"><div class="k">Deal Score</div><div class="v">${deal.score} / 100</div></div>
        </div>

        <h2 style="margin-top:12px"><span>Cross-Store Comparison (${deal.peers.length} ${deal.peers.length === 1 ? 'Store' : 'Stores'} Checked)</span><span>Best: ${esc(deal.bestStoreName)} ${fmtPrice(deal.bestStorePrice)}</span></h2>
        <div style="overflow-x:auto">
          <table class="comp-table">
            <thead><tr><th>Store</th><th class="r">Sale</th><th class="r">Usual</th><th class="r">Off</th><th>Verdict</th><th>Conditions / Code</th><th class="r">Link</th></tr></thead>
            <tbody>${peerRows}</tbody>
          </table>
        </div>
      </section>

      <aside class="panel">
        <h2><span>Verification Record &amp; Action Notes</span><span>Checked Nov 27</span></h2>
        <div class="evidence-line" style="margin-bottom:9px">
          <div><strong>Store:</strong> ${esc(deal.store)}</div>
          <div><strong>Promo / Terms:</strong> ${esc(deal.promo)}</div>
          <div><strong>Checked UTC:</strong> ${esc(deal.checked)}</div>
          <div><strong>Source:</strong> ${esc(deal.source)}</div>
          <div><strong>Math Audit:</strong> (${fmtPrice(deal.was)} &minus; ${fmtPrice(deal.price)}) &divide; ${fmtPrice(deal.was)} = ${deal.discountPct}%</div>
        </div>
        <h2><span>Top Verified Alternatives in ${esc(deal.category)}</span><span>${related.length} picks</span></h2>
        <div style="display:flex;flex-direction:column;gap:8px">
          ${related.map((r) => `
            <div style="background:var(--alt);border:1px solid var(--line);border-radius:6px;padding:8px 9px">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:6px">
                <span class="store-tag">${esc(r.store)}</span>
                <div class="badge-pair">
                  <span class="score-chip s-${esc(r.verdictTier)}">${r.score}/100</span>
                  <span class="verdict-badge v-${esc(r.verdictTier)}">${esc(r.verdictLabel)}</span>
                </div>
              </div>
              <div style="font:700 13px var(--serif);margin:4px 0 2px"><a href="#/deal/${esc(r.id)}" style="text-decoration:none">${esc(r.title)}</a></div>
              <div style="display:flex;justify-content:space-between;align-items:baseline;font-family:var(--mono)">
                <span><strong>${fmtPrice(r.price)}</strong> <span class="was-price">${fmtPrice(r.was)}</span></span>
                <span class="disc-pill">-${r.discountPct}%</span>
              </div>
            </div>
          `).join('')}
        </div>
        <h2 style="margin-top:12px"><span>Shopper Action Checklist</span><span>${deal.peers.length > 1 ? 'Cross-Store Tip' : 'Buying Tip'}</span></h2>
        <div class="evidence-line">
          ${deal.peers.length > 1
            ? `<div><strong>Best store price:</strong> ${esc(deal.bestStoreName)} at ${fmtPrice(deal.bestStorePrice)} (${deal.peers.length} stores checked).</div>
               <div><strong>Before checkout:</strong> Confirm delivery vs. same-day pickup and holiday return window through Jan 2027.</div>`
            : `<div><strong>Price check:</strong> ${deal.vsPriorLowDiff <= 0 ? 'Matches or beats tracked historical low.' : `$${deal.vsPriorLowDiff} above tracked historical low (${fmtPrice(deal.priorLow)}).`}</div>
               <div><strong>Before checkout:</strong> Verify seller is first-party (${esc(deal.store)}) and clip any card/store rewards.</div>`}
        </div>
      </aside>
    </div>
  `;
}

function renderListView() {
  const matched = sortDeals(filterDeals(ALL_DEALS, state), state.sortBy);
  const shown = matched.slice(0, state.limit);
  const app = document.getElementById('app');

  app.innerHTML = `
    ${renderStatsRibbon(matched)}
    ${renderFilterBar()}
    ${renderActiveFilterChips(matched.length)}
    <section class="deals-grid" id="dealsGrid">
      ${shown.length ? shown.map(renderDealCard).join('') : `<div class="panel" style="grid-column:1/-1;text-align:center;padding:24px">No deals match those filters. Click Reset to view all ${SUMMARY.totalDeals} verified Black Friday 2026 deals.</div>`}
    </section>
    <div class="more-row">
      <span>Showing <strong>${shown.length}</strong> of <strong>${matched.length}</strong> matching verified deals (${SUMMARY.totalDeals} total in catalog)</span>
      <span>${matched.length > shown.length ? `<button type="button" class="nav-pill" id="showAllBtn">Show all ${matched.length} deals</button>` : 'All matching deals displayed'}</span>
    </div>
    ${state.verdict === 'all' && state.category === 'all' && state.store === 'all' && !state.search.trim() && !state.savedOnly ? renderRedFlagStrip() : ''}
  `;

  document.getElementById('searchInput').addEventListener('input', (e) => { state.search = e.target.value; renderCurrentView(); });
  document.getElementById('catSelect').addEventListener('change', (e) => { state.category = e.target.value; renderCurrentView(); });
  document.getElementById('storeSelect').addEventListener('change', (e) => { state.store = e.target.value; renderCurrentView(); });
  document.getElementById('discSelect').addEventListener('change', (e) => { state.minDiscount = Number(e.target.value) || 0; renderCurrentView(); });
  document.getElementById('sortSelect').addEventListener('change', (e) => { state.sortBy = e.target.value; renderCurrentView(); });
  document.getElementById('verdictPills').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-verdict]');
    if (!btn) return;
    state.verdict = btn.dataset.verdict;
    renderCurrentView();
  });
  document.getElementById('resetFiltersBtn').addEventListener('click', () => {
    Object.assign(state, { search: '', category: 'all', store: 'all', verdict: 'all', minDiscount: 0, sortBy: 'score', comparedOnly: false, savedOnly: false, limit: 9 });
    if (window.location.hash.includes('?')) window.location.hash = '#/';
    renderCurrentView();
  });
  const showAll = document.getElementById('showAllBtn');
  if (showAll) showAll.addEventListener('click', () => { state.limit = matched.length; renderCurrentView(); });
}

function bindSaveButtons() {
  document.getElementById('app').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-save]');
    if (!btn) return;
    const id = btn.dataset.save;
    if (state.savedIds.has(id)) state.savedIds.delete(id);
    else state.savedIds.add(id);
    renderCurrentView();
  });
}

function renderCurrentView() {
  window.__shotReady = false;
  const route = parseRoute();
  renderHeaderControls(route);
  if (route.view === 'deal') {
    const found = ALL_DEALS.find((d) => d.id === route.id);
    document.title = `${found ? found.title : 'Deal'} — PriceProof`;
    document.getElementById('app').innerHTML = renderComparisonDetail(found);
  } else {
    document.title = 'PriceProof — Black Friday 2026 Verified Deal Desk';
    renderListView();
  }
  document.getElementById('siteFooter').innerHTML = `
    <span>PriceProof &middot; ${SUMMARY.totalDeals} Black Friday 2026 deals verified ${esc(fmtChecked(CATALOG_CHECKED_UTC))} across ${SUMMARY.storeCount} retailers.</span>
    <span>Discount math audited automatically; store prices &amp; stock subject to live retailer updates.</span>
  `;
  window.scrollTo(0, 0);
  window.__shotReady = true;
}

export function mountDealDesk() {
  bindSaveButtons();
  window.addEventListener('hashchange', renderCurrentView);
  renderCurrentView();
}
