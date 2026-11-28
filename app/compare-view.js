// Forensic single-deal audit (#/deal/:id) and full cross-store comparison matrix (#/compare).
import { getStoreClass, renderCategoryIcon, renderDetailBenchmarkChart } from './price-gauges.js';

function esc(s) {
  return String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

export function renderCompareMatrix(clusters, summary, helpers) {
  const { fmtPrice, fmtChecked } = helpers;
  const rows = clusters.map((c) => {
    const best = c.bestDeal;
    const offers = c.peers.map((p) => {
      const diff = p.price - best.price;
      const cls = diff <= 0 ? 'cmp-chip cmp-best' : 'cmp-chip cmp-over';
      const delta = diff <= 0 ? 'BEST' : `+$${Math.round(diff)}`;
      return `<a href="#/deal/${esc(p.id)}" class="${cls}"><span class="store-tag ${getStoreClass(p.store)}">${esc(p.store)}</span><strong>${fmtPrice(p.price)}</strong><span class="cmp-d">${delta}</span></a>`;
    }).join('');
    return `
      <tr>
        <td>
          <div class="cmp-title"><a href="#/deal/${esc(best.id)}">${esc(c.title)}</a></div>
          <div class="cmp-sub">${renderCategoryIcon(c.category)} ${esc(c.category)} &middot; Verified ${esc(fmtChecked(best.checked))}</div>
        </td>
        <td><div class="cmp-offers">${offers}</div></td>
        <td class="r"><strong class="best-price-num">${fmtPrice(best.price)}</strong><div class="was-price">${fmtPrice(best.was)}</div></td>
        <td class="r">${c.spreadUsd >= 1 ? `<span class="spread-badge">Save $${Math.round(c.spreadUsd)}</span>` : '<span class="cat-tag">Price match</span>'}</td>
        <td class="r"><a href="${esc(best.url)}" class="cta-store" target="_blank" rel="noopener noreferrer">${esc(best.store)} &nearr;</a></td>
      </tr>
    `;
  }).join('');

  return `
    <div class="sub-nav">
      <a href="#/" class="nav-pill">&larr; Back to All ${summary.totalDeals} Deals</a>
      <span class="cat-tag">${clusters.length} identical products compared side-by-side across ${summary.storeCount} retailers</span>
    </div>
    <section class="panel">
      <h2><span>Cross-Store Live Price Matrix (${clusters.length} Products Compared)</span><span>Sorted by Largest Store Price Gap</span></h2>
      <div class="table-scroll">
        <table class="comp-table matrix-table">
          <thead>
            <tr>
              <th>Product &amp; Category</th>
              <th>Verified Direct Store Offers (Click Store for Price Audit)</th>
              <th class="r">Best Price</th>
              <th class="r">Store Gap</th>
              <th class="r">Cheapest Store</th>
            </tr>
          </thead>
          <tbody>${rows}</tbody>
        </table>
      </div>
    </section>
  `;
}

export function renderDealAudit(deal, allDeals, clusters, summary, savedIds, helpers) {
  if (!deal) {
    return `<div class="panel"><h2>Deal not found</h2><p><a href="#/" class="nav-pill">&larr; Back to all deals</a></p></div>`;
  }
  const { fmtPrice, fmtChecked } = helpers;
  const saved = savedIds.has(deal.id);

  const peerRows = deal.peers.map((p) => {
    const diff = p.price - deal.bestStorePrice;
    const gapTxt = diff <= 0
      ? '<span class="best-tag">BEST PRICE</span>'
      : `<span class="over-tag">+$${Math.round(diff)} vs ${esc(deal.bestStoreName)}</span>`;
    return `
      <tr class="${diff <= 0 ? 'best-row' : ''}">
        <td>
          <span class="store-tag ${getStoreClass(p.store)}">${esc(p.store)}</span>
          ${p.id === deal.id ? '<span class="cat-tag">viewing</span>' : ''}
        </td>
        <td class="r"><strong>${fmtPrice(p.price)}</strong></td>
        <td class="r"><span class="was-price">${fmtPrice(p.was)}</span></td>
        <td class="r">${p.discountPct > 0 ? `-${p.discountPct}%` : '0%'}</td>
        <td>${gapTxt}</td>
        <td><span class="verdict-badge v-${esc(p.verdictTier)}">${esc(p.verdictLabel)}</span></td>
        <td class="promo-cell">${p.code ? `<button type="button" class="code-pill" data-code="${esc(p.code)}">${esc(p.code)}</button> ` : ''}${esc(p.promo)}</td>
        <td class="r"><a href="${esc(p.url)}" class="cta-store" target="_blank" rel="noopener noreferrer">Product &nearr;</a></td>
      </tr>
    `;
  }).join('');

  const related = allDeals
    .filter((d) => d.category === deal.category && d.productGroup !== deal.productGroup && (d.verdictTier === 'low' || d.verdictTier === 'strong'))
    .sort((a, b) => b.score - a.score)
    .slice(0, 3);

  const topSpreads = clusters
    .filter((c) => c.productGroup !== deal.productGroup && c.spreadUsd >= 10)
    .slice(0, 3);

  return `
    <div class="sub-nav">
      <div class="sub-nav-left">
        <a href="#/" class="nav-pill">&larr; All ${summary.totalDeals} Deals</a>
        <a href="#/compare" class="nav-pill">Compare Matrix (${clusters.length})</a>
      </div>
      <span class="cat-tag">Verified ${esc(fmtChecked(deal.checked))} &middot; ${esc(deal.source)}</span>
    </div>
    <div class="detail-layout">
      <section class="panel">
        <div class="det-header">
          <div>
            <div class="det-meta-row">
              <span class="store-tag ${getStoreClass(deal.store)}">${esc(deal.store)}</span>
              <span class="cat-tag">${renderCategoryIcon(deal.category)} ${esc(deal.category)}</span>
              <span class="score-chip s-${esc(deal.verdictTier)}">${deal.score}/100</span>
              <span class="verdict-badge v-${esc(deal.verdictTier)}">${esc(deal.verdictLabel)}</span>
            </div>
            <h2 class="det-title">${esc(deal.title)}</h2>
          </div>
          <div class="det-cta-row">
            <button type="button" class="btn-mini ${saved ? 'saved' : ''}" data-save="${esc(deal.id)}">${saved ? 'Saved' : 'Save'}</button>
            <a href="${esc(deal.url)}" class="cta-store" target="_blank" rel="noopener noreferrer">Buy at ${esc(deal.store)} &nearr;</a>
          </div>
        </div>

        <div class="det-prices">
          <span class="det-sale">${fmtPrice(deal.price)}</span>
          ${deal.was > deal.price ? `<span class="det-was">${fmtPrice(deal.was)}</span>` : ''}
          <span class="disc-pill ${deal.verdictTier === 'inflated' || deal.discountPct === 0 ? 'muted-disc' : ''}">
            ${deal.discountPct > 0 ? `-${deal.discountPct}% &middot; Save ${fmtPrice(deal.savedUsd)}` : (deal.promo.toLowerCase().includes('gift card') ? '0% cash off &middot; Gift card only' : '0% off &middot; Full price')}
          </span>
          ${deal.code ? `<button type="button" class="code-pill" data-code="${esc(deal.code)}">Code: ${esc(deal.code)}</button>` : ''}
        </div>

        <div class="evidence-line det-verdict-box">
          <strong>Is it really a deal?</strong> ${esc(deal.verdictEvidence)}
        </div>

        <div class="meter-box">
          <div class="meter-head">
            <span class="stat-k">Verified Price Benchmarks (Checked Nov 28, 2026 UTC)</span>
            <span class="meter-key"><span><i class="mk-d" style="background:#b8c0cc"></i>MSRP</span><span><i class="mk-d" style="background:#175096"></i>90d Street</span><span><i class="mk-d" style="background:#0b6a46"></i>Today</span></span>
          </div>
          ${renderDetailBenchmarkChart(deal, fmtPrice)}
          <div class="meter-labels">
            <span style="color:var(--low)">Today: ${fmtPrice(deal.price)}</span>
            <span style="color:var(--strong)">Prior 2026 Low: ${fmtPrice(deal.priorLow)}</span>
            <span>90d Street: ${fmtPrice(deal.typicalStreet)}</span>
            <span>List / Usual: ${fmtPrice(deal.was)}</span>
          </div>
        </div>

        <div class="audit-grid">
          <div class="audit-cell"><div class="k">Exact Math Audit</div><div class="v">${deal.discountPct > 0 ? `-${deal.discountPct}% (${fmtPrice(deal.savedUsd)})` : '0% Cash Off'}</div></div>
          <div class="audit-cell"><div class="k">Vs. 90-Day Street</div><div class="v" style="color:${deal.vsStreetPct > 0 ? 'var(--low)' : 'var(--inflated)'}">${deal.vsStreetPct > 0 ? `-${deal.vsStreetPct}% below` : `+${Math.abs(deal.vsStreetPct)}% above`}</div></div>
          <div class="audit-cell"><div class="k">Store Price Rank</div><div class="v">${deal.peers.length > 1 ? (deal.isBestStorePrice ? `#1 of ${deal.peers.length} stores` : `+$${Math.round(deal.deltaVsBest)} vs best`) : 'Single store'}</div></div>
        </div>

        <h2 class="sec-h2"><span>Cross-Store Comparison (${deal.peers.length} ${deal.peers.length === 1 ? 'Store' : 'Stores'} Checked)</span><span>Best: ${esc(deal.bestStoreName)} ${fmtPrice(deal.bestStorePrice)}</span></h2>
        <div class="table-scroll">
          <table class="comp-table">
            <thead><tr><th>Store</th><th class="r">Sale</th><th class="r">Usual</th><th class="r">Off</th><th>Gap</th><th>Verdict</th><th>Terms / Code</th><th class="r">Direct Link</th></tr></thead>
            <tbody>${peerRows}</tbody>
          </table>
        </div>
        <div class="audit-grid" style="margin-top:9px;margin-bottom:0">
          <div class="audit-cell"><div class="k">1. Direct Link Check</div><div class="v" style="font-size:11px">Retailer product URL + source proof</div></div>
          <div class="audit-cell"><div class="k">2. Street Benchmark</div><div class="v" style="font-size:11px">Today vs 90d avg &amp; 2026 floor</div></div>
          <div class="audit-cell"><div class="k">3. Fake-Sale Screen</div><div class="v" style="font-size:11px">Flags inflated MSRPs &amp; GC traps</div></div>
        </div>
      </section>

      <aside class="panel">
        <h2><span>Verification Record &amp; Source Proof</span><span>Nov 28 UTC</span></h2>
        <div class="evidence-line" style="margin-bottom:9px">
          <div><strong>Store:</strong> ${esc(deal.store)} &middot; <strong>Checked:</strong> ${esc(fmtChecked(deal.checked))}</div>
          <div><strong>Source:</strong> ${esc(deal.source)}${deal.sourceUrl ? ` &middot; <a href="${esc(deal.sourceUrl)}" class="compare-hint" target="_blank" rel="noopener noreferrer">Source Proof &nearr;</a>` : ''}</div>
          <div><strong>Terms:</strong> ${esc(deal.promo)}</div>
          <div><strong>Formula:</strong> (${fmtPrice(deal.was)} &minus; ${fmtPrice(deal.price)}) &divide; ${fmtPrice(deal.was)} = ${deal.discountPct}%</div>
        </div>

        <h2><span>Top Alternatives in ${esc(deal.category)}</span><span>${related.length} picks</span></h2>
        <div class="side-stack">
          ${related.map((r) => `
            <a href="#/deal/${esc(r.id)}" class="side-card">
              <div class="side-top">
                <span class="store-tag ${getStoreClass(r.store)}">${esc(r.store)}</span>
                <span class="verdict-badge v-${esc(r.verdictTier)}">${esc(r.verdictLabel)}</span>
              </div>
              <div class="side-title">${esc(r.title)}</div>
              <div class="side-price">
                <span><strong>${fmtPrice(r.price)}</strong> <span class="was-price">${fmtPrice(r.was)}</span></span>
                <span class="disc-pill">-${r.discountPct}%</span>
              </div>
            </a>
          `).join('')}
        </div>

        <h2 class="sec-h2"><span>Biggest Cross-Store Price Gaps Today</span><a href="#/compare" class="compare-hint">All ${clusters.length} &rarr;</a></h2>
        <div class="side-stack">
          ${topSpreads.map((c) => `
            <a href="#/deal/${esc(c.bestDeal.id)}" class="side-card">
              <div class="side-top">
                <span class="side-title-sm">${esc(c.title)}</span>
                <span class="spread-badge">Save $${Math.round(c.spreadUsd)}</span>
              </div>
              <div class="side-sub">${esc(c.bestDeal.store)} ${fmtPrice(c.bestDeal.price)} vs ${esc(c.peers[c.peers.length - 1].store)} ${fmtPrice(c.peers[c.peers.length - 1].price)} (${c.storeCount} stores)</div>
            </a>
          `).join('')}
        </div>
      </aside>
    </div>
  `;
}
