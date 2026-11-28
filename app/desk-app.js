// PriceProof main application controller: hash router, live search/filters, contextual facets, shortlist & catalog grid.
import { CATALOG_CHECKED_UTC, RAW_DEALS } from './deals-catalog.js';
import { evaluateDealQuality, summarizeCatalog } from './verdict-engine.js';
import { buildComparisonGroups, extractComparisonClusters } from './store-matcher.js';
import { computeContextualCounts, diversifyLeadingDeals, extractFacets, filterDeals, sortDeals } from './filters.js';
import { getStoreClass, renderCardPriceGauge, renderCategoryIcon } from './price-gauges.js';
import { renderCompareMatrix, renderDealAudit } from './compare-view.js';
import { computeBasketSummary, renderBasketBanner } from './shortlist-basket.js';

const ALL_DEALS = buildComparisonGroups(RAW_DEALS.map(evaluateDealQuality));
const CLUSTERS = extractComparisonClusters(ALL_DEALS);
const SUMMARY = summarizeCatalog(ALL_DEALS);
const FACETS = extractFacets(ALL_DEALS);

function loadSavedIds() {
  const defaults = ['macbook-air-m5-amazon', 'sony-wh1000xm5-bestbuy', 'dyson-v9-motorbar-target'];
  try {
    const raw = window.localStorage.getItem('priceproof_shortlist_v5');
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return new Set(parsed);
    }
  } catch {}
  return new Set(defaults);
}

const state = {
  search: '',
  category: 'all',
  store: 'all',
  verdict: 'all',
  minDiscount: 0,
  sortBy: 'score',
  comparedOnly: false,
  savedOnly: false,
  savedIds: loadSavedIds(),
  limit: 12,
};

function esc(s) {
  return String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function fmtPrice(n) {
  return `$${Number.isInteger(n) ? n.toLocaleString() : n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function fmtChecked(iso) {
  return iso.replace('T', ' ').replace(':00Z', ' UTC').slice(5);
}

const HELPERS = { fmtPrice, fmtChecked };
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
      if (q.get('limit')) state.limit = Math.max(2, Number(q.get('limit')) || 12);
    }
  }
  if (routePart === '#/compare') return { view: 'compare' };
  const matchDeal = routePart.match(/^#\/deal\/([^/?]+)/);
  if (matchDeal) return { view: 'deal', id: decodeURIComponent(matchDeal[1]) };
  return { view: 'list' };
}

export function renderHeaderControls(route) {
  const basket = computeBasketSummary(ALL_DEALS, state.savedIds);
  document.getElementById('mastRight').innerHTML = `
    <a href="#/" class="nav-pill ${route.view === 'list' && !state.savedOnly ? 'active' : ''}" id="navAll">All Deals (${SUMMARY.totalDeals})</a>
    <a href="#/compare" class="nav-pill ${route.view === 'compare' ? 'active' : ''}" id="navCompare">Store Compare (${SUMMARY.comparedProducts})</a>
    <button type="button" class="nav-pill ${state.savedOnly && route.view === 'list' ? 'active' : ''}" id="navSaved">Shortlist (${basket.items.length} &middot; Save $${Math.round(basket.cashSaved).toLocaleString()})</button>
  `;
  document.getElementById('navSaved').addEventListener('click', () => {
    state.savedOnly = !state.savedOnly;
    state.comparedOnly = false;
    if (route.view !== 'list') window.location.hash = '#/';
    else renderCurrentView();
  });
}

export function renderStatsRibbon(visibleDeals) {
  const lows = visibleDeals.filter((d) => d.verdictTier === 'low').length;
  const strongs = visibleDeals.filter((d) => d.verdictTier === 'strong').length;
  const inflated = visibleDeals.filter((d) => d.verdictTier === 'inflated').length;
  const routine = visibleDeals.filter((d) => d.verdictTier === 'routine').length;
  const visibleStores = new Set(visibleDeals.map((d) => d.store)).size;
  const genuineDeals = visibleDeals.filter((d) => d.verdictTier === 'low' || d.verdictTier === 'strong');
  const avgDisc = genuineDeals.length
    ? Math.round(genuineDeals.reduce((s, d) => s + d.discountPct, 0) / genuineDeals.length)
    : (visibleDeals.length ? Math.round(visibleDeals.reduce((s, d) => s + d.discountPct, 0) / visibleDeals.length) : 0);

  return `
    <section class="stats-ribbon" aria-label="Catalog verification summary">
      <div class="stat-box">
        <div class="stat-k">Verified Direct Deals</div>
        <div class="stat-v">${visibleDeals.length} / ${SUMMARY.totalDeals}</div>
        <div class="stat-s">${visibleStores} of ${SUMMARY.storeCount} stores &middot; 100% direct product URLs</div>
      </div>
      <div class="stat-box">
        <div class="stat-k">Genuine Lows &amp; Strong Buys</div>
        <div class="stat-v" style="color:var(--low)">${lows + strongs} verified</div>
        <div class="stat-s">${lows} all-time lows &middot; ${strongs} strong drops</div>
      </div>
      <div class="stat-box">
        <div class="stat-k">Fake / Routine Traps Flagged</div>
        <div class="stat-v" style="color:var(--inflated)">${inflated + routine} flagged</div>
        <div class="stat-s">${inflated} inflated MSRP &middot; ${routine} routine/overpriced</div>
      </div>
      <div class="stat-box">
        <div class="stat-k">Genuine Avg Off &amp; Compares</div>
        <div class="stat-v">${avgDisc}% off</div>
        <div class="stat-s">${SUMMARY.comparedProducts} cross-store audits &middot; ${SUMMARY.promoCodeCount} promo codes</div>
      </div>
    </section>
  `;
}

export function renderFilterBar(ctxCounts) {
  const catOpts = FACETS.categories.map(([c, n]) =>
    `<option value="${esc(c)}" ${state.category === c ? 'selected' : ''}>${esc(c)} (${n})</option>`).join('');
  const storeOpts = FACETS.stores.map(([s, n]) =>
    `<option value="${esc(s)}" ${state.store === s ? 'selected' : ''}>${esc(s)} (${n})</option>`).join('');
  const verdictBtns = [
    ['all', `All (${ctxCounts.all})`],
    ['low', `All-Time Low (${ctxCounts.low})`],
    ['strong', `Strong (${ctxCounts.strong})`],
    ['routine', `Routine (${ctxCounts.routine})`],
    ['inflated', `Inflated (${ctxCounts.inflated})`],
  ].map(([v, lbl]) => `<button type="button" class="pill-btn ${state.verdict === v ? 'active' : ''}" data-verdict="${v}">${lbl}</button>`).join('');

  return `
    <section class="filter-bar" aria-label="Search and filter deals">
      <input id="searchInput" class="search-input ${state.search.trim() ? 'is-active' : ''}" type="search" value="${esc(state.search)}" placeholder="Search product, brand, store, code..." autocomplete="off">
      <select id="catSelect" class="filter-select ${state.category !== 'all' ? 'is-active' : ''}" aria-label="Category">
        <option value="all">All Categories (${FACETS.categories.length})</option>${catOpts}
      </select>
      <select id="storeSelect" class="filter-select ${state.store !== 'all' ? 'is-active' : ''}" aria-label="Store">
        <option value="all">All Stores (${FACETS.stores.length})</option>${storeOpts}
      </select>
      <select id="discSelect" class="filter-select ${state.minDiscount > 0 ? 'is-active' : ''}" aria-label="Minimum discount">
        <option value="0" ${state.minDiscount === 0 ? 'selected' : ''}>Any Discount</option>
        <option value="15" ${state.minDiscount === 15 ? 'selected' : ''}>15%+ Off</option>
        <option value="25" ${state.minDiscount === 25 ? 'selected' : ''}>25%+ Off</option>
        <option value="35" ${state.minDiscount === 35 ? 'selected' : ''}>35%+ Off</option>
        <option value="45" ${state.minDiscount === 45 ? 'selected' : ''}>45%+ Off</option>
      </select>
      <div class="pill-row" id="verdictPills">${verdictBtns}</div>
      <select id="sortSelect" class="filter-select ${state.sortBy !== 'score' ? 'is-active' : ''}" aria-label="Sort deals">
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
  if (state.comparedOnly) chips.push('Multi-Store Only');
  if (state.savedOnly) chips.push('Saved Shortlist');
  if (state.sortBy !== 'score') chips.push(`Sort: ${sortLabels[state.sortBy] || state.sortBy}`);
  if (!chips.length) return '';
  return `<div class="active-bar"><strong>Showing ${matchedCount} of ${SUMMARY.totalDeals} deals:</strong> ${chips.map((c) => `<span class="active-chip">${esc(c)}</span>`).join('')}</div>`;
}

export function renderRedFlagStrip() {
  const flagged = [
    ALL_DEALS.find((d) => d.id === 'macbook-air-m5-apple'),
    ALL_DEALS.find((d) => d.id === 'rtx-5060-ti-bestbuy'),
    ALL_DEALS.find((d) => d.id === 'samsung-990-pro-2tb-newegg'),
  ].filter(Boolean);
  if (!flagged.length) return '';
  return `
    <section class="alert-strip" aria-label="Fake sale and inflated MSRP alerts">
      <div class="alert-head">
        <span>Honest Deal Watch: Inflated List Prices &amp; Gift-Card Traps Flagged Nov 28</span>
        <span>${SUMMARY.counts.inflated} Inflated MSRP &middot; ${SUMMARY.counts.routine} Routine / Overpriced</span>
      </div>
      <div class="alert-grid">
        ${flagged.map((d) => `
          <a href="#/deal/${esc(d.id)}" class="alert-item">
            <div class="alert-item-top">
              <span>${esc(d.title.replace(' — Gift Card Offer', ''))} (${esc(d.store)})</span>
              <span class="verdict-badge v-inflated">${esc(d.verdictLabel)}</span>
            </div>
            <div class="alert-item-sub"><strong>${fmtPrice(d.price)}</strong>${d.discountPct > 0 ? ` (was ${fmtPrice(d.was)}, -${d.discountPct}%)` : ' (0% cash off)'} &mdash; ${esc(d.verdictEvidence)}</div>
          </a>
        `).join('')}
      </div>
    </section>
  `;
}

export function renderPeerStrip(d) {
  if (d.storeCount < 2) return '';
  const ordered = [...d.peers].sort((a, b) => (a.price - b.price) || (a.id === d.id ? -1 : b.id === d.id ? 1 : a.store.localeCompare(b.store)));
  const items = ordered.slice(0, 3).map((p, idx) => {
    const diff = p.price - d.bestStorePrice;
    const isBest = diff <= 0;
    const shortStore = p.store.replace(' Store', '').replace(' Direct', '');
    const suffix = isBest ? (idx === 0 ? ' BEST' : ' TIE') : (diff >= 1 ? ` +$${Math.round(diff)}` : '');
    return `<span class="peer-pill ${isBest ? 'peer-best' : 'peer-over'}">${esc(shortStore)} ${fmtPrice(p.price)}${suffix}</span>`;
  }).join('');
  return `<a href="#/deal/${esc(d.id)}" class="peer-strip" title="Compare same product across ${d.storeCount} stores">${items}</a>`;
}

export function renderDealCard(d) {
  const saved = state.savedIds.has(d.id);
  const compareHtml = d.storeCount > 1
    ? (d.isBestStorePrice
      ? `<a href="#/deal/${esc(d.id)}" class="compare-hint">${d.spreadUsd >= 7 ? `Beats ${esc(d.worstStoreName)} by $${Math.round(d.spreadUsd)}` : `Compare ${d.storeCount} stores`} &rarr;</a>`
      : `<a href="#/deal/${esc(d.id)}" class="compare-hint ${d.deltaVsBest >= 1 ? 'warn-link' : ''}">${d.deltaVsBest >= 1 ? `Save $${Math.round(d.deltaVsBest)} at ${esc(d.bestStoreName)}` : `Compare ${d.storeCount} stores`} &rarr;</a>`)
    : `<a href="#/deal/${esc(d.id)}" class="compare-hint">Price Audit &rarr;</a>`;

  const streetDelta = d.vsStreetPct > 0
    ? `-${d.vsStreetPct}% vs 90d`
    : d.vsStreetPct === 0 ? 'At 90d street' : `+${Math.abs(d.vsStreetPct)}% over 90d`;

  return `
    <article class="deal-card tier-${esc(d.verdictTier)}">
      <div class="card-top">
        <div class="card-brand-row">
          <span class="store-tag ${getStoreClass(d.store)}">${esc(d.store)}</span>
          <span class="cat-tag">${renderCategoryIcon(d.category)} ${esc(d.category)}</span>
        </div>
        <div class="badge-pair">
          <span class="score-chip s-${esc(d.verdictTier)}" title="PriceProof value score">${d.score}</span>
          <span class="verdict-badge v-${esc(d.verdictTier)}">${esc(d.verdictLabel)}</span>
        </div>
      </div>
      <h2 class="card-title"><a href="#/deal/${esc(d.id)}">${esc(d.title)}</a></h2>
      <div class="price-row">
        <div class="price-main">
          <span class="sale-price">${fmtPrice(d.price)}</span>
          ${d.was > d.price ? `<span class="was-price">${fmtPrice(d.was)}</span>` : ''}
        </div>
        <span class="disc-pill ${d.verdictTier === 'inflated' || d.discountPct === 0 ? 'muted-disc' : ''}">
          ${d.discountPct > 0 ? `-${d.discountPct}% &middot; Save $${Math.round(d.savedUsd).toLocaleString()}` : (d.promo.toLowerCase().includes('gift card') ? '0% cash &middot; GC only' : '0% off &middot; Full price')}
        </span>
      </div>
      <div class="gauge-row" title="Verified today price vs 90-day street average and prior low">
        ${renderCardPriceGauge(d)}
        <div class="gauge-meta">
          <div class="gauge-delta ${d.vsStreetPct <= 0 ? 'warn-cap' : ''}">${esc(streetDelta)}</div>
          <div class="gauge-ref">90d ${fmtPrice(d.typicalStreet)} &middot; Low ${fmtPrice(d.priorLow)}</div>
        </div>
      </div>
      <div class="evidence-line">${esc(d.verdictEvidence)}</div>
      ${renderPeerStrip(d)}
      <div class="promo-line">
        <span class="promo-txt">
          ${d.code ? `<button type="button" class="code-pill" data-code="${esc(d.code)}">${esc(d.code)}</button> ` : ''}${esc(d.promo)}
        </span>
        ${compareHtml}
      </div>
      <div class="card-foot">
        <div class="provenance">
          Checked ${esc(fmtChecked(d.checked))}<br>
          ${d.sourceUrl ? `<a href="${esc(d.sourceUrl)}" class="prov-link" target="_blank" rel="noopener noreferrer">${esc(d.source)} &nearr;</a>` : esc(d.source)}
        </div>
        <div class="card-actions">
          <button type="button" class="btn-mini ${saved ? 'saved' : ''}" data-save="${esc(d.id)}">${saved ? 'Saved' : 'Save'}</button>
          <a href="${esc(d.url)}" class="cta-store" target="_blank" rel="noopener noreferrer">View at ${esc(d.store)} &nearr;</a>
        </div>
      </div>
    </article>
  `;
}

function renderListView() {
  const isDefaultView = !state.search.trim() && state.category === 'all' && state.store === 'all' && state.verdict === 'all' && state.minDiscount === 0 && !state.comparedOnly && !state.savedOnly && state.sortBy === 'score';
  const ctxCounts = computeContextualCounts(ALL_DEALS, state);
  const sorted = sortDeals(filterDeals(ALL_DEALS, state), state.sortBy);
  const matched = isDefaultView ? diversifyLeadingDeals(sorted, 6) : sorted;
  const shown = matched.slice(0, state.limit);
  const app = document.getElementById('app');
  const basket = state.savedOnly ? renderBasketBanner(computeBasketSummary(ALL_DEALS, state.savedIds), fmtPrice) : '';

  app.innerHTML = `
    ${renderStatsRibbon(matched)}
    ${renderFilterBar(ctxCounts)}
    ${renderActiveFilterChips(matched.length)}
    ${basket}
    <section class="deals-grid" id="dealsGrid">
      ${shown.length ? shown.map(renderDealCard).join('') : `<div class="panel" style="grid-column:1/-1;text-align:center;padding:24px">No deals match those filters. Click Reset to view all ${SUMMARY.totalDeals} verified Black Friday 2026 deals.</div>`}
    </section>
    <div class="more-row">
      <span>Showing <strong>${shown.length}</strong> of <strong>${matched.length}</strong> matching verified deals (${SUMMARY.totalDeals} total across ${SUMMARY.storeCount} stores &middot; 100% direct product URLs)</span>
      <span>${matched.length > shown.length ? `<button type="button" class="nav-pill" id="showAllBtn">Show all ${matched.length} deals</button>` : 'All matching deals displayed'}</span>
    </div>
    ${isDefaultView ? renderRedFlagStrip() : ''}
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
    Object.assign(state, { search: '', category: 'all', store: 'all', verdict: 'all', minDiscount: 0, sortBy: 'score', comparedOnly: false, savedOnly: false, limit: 12 });
    if (window.location.hash.includes('?')) window.location.hash = '#/';
    renderCurrentView();
  });
  const showAll = document.getElementById('showAllBtn');
  if (showAll) showAll.addEventListener('click', () => { state.limit = matched.length; renderCurrentView(); });
}

function bindGlobalActions() {
  document.getElementById('app').addEventListener('click', (e) => {
    const saveBtn = e.target.closest('[data-save]');
    if (saveBtn) {
      const id = saveBtn.dataset.save;
      if (state.savedIds.has(id)) state.savedIds.delete(id);
      else state.savedIds.add(id);
      try { window.localStorage.setItem('priceproof_shortlist_v5', JSON.stringify([...state.savedIds])); } catch {}
      renderCurrentView();
      return;
    }
    const codeBtn = e.target.closest('[data-code]');
    if (codeBtn) {
      const code = codeBtn.dataset.code;
      try { navigator.clipboard?.writeText(code); } catch {}
      codeBtn.textContent = `Copied ${code}`;
      setTimeout(() => { codeBtn.textContent = code; }, 1400);
    }
  });
}

function renderCurrentView() {
  window.__shotReady = false;
  const route = parseRoute();
  renderHeaderControls(route);
  const app = document.getElementById('app');
  if (route.view === 'compare') {
    document.title = 'Cross-Store Comparison Matrix — PriceProof';
    app.innerHTML = renderCompareMatrix(CLUSTERS, SUMMARY, HELPERS);
  } else if (route.view === 'deal') {
    const found = ALL_DEALS.find((d) => d.id === route.id);
    document.title = `${found ? found.title : 'Deal'} — PriceProof`;
    app.innerHTML = renderDealAudit(found, ALL_DEALS, CLUSTERS, SUMMARY, state.savedIds, HELPERS);
  } else {
    document.title = 'PriceProof — Black Friday 2026 Verified Deal Desk';
    renderListView();
  }
  document.getElementById('siteFooter').innerHTML = `
    <span>PriceProof &middot; ${SUMMARY.totalDeals} Black Friday &amp; Cyber Weekend 2026 deals verified ${esc(fmtChecked(CATALOG_CHECKED_UTC))} across ${SUMMARY.storeCount} stores (direct product links + source proofs).</span>
    <span>Discount math audited live; 90-day street &amp; prior-low benchmarks expose inflated MSRPs &amp; gift-card traps.</span>
  `;
  window.scrollTo(0, 0);
  window.__shotReady = true;
}

export function mountDealDesk() {
  bindGlobalActions();
  window.addEventListener('hashchange', renderCurrentView);
  renderCurrentView();
}
