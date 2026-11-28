// Saved shortlist basket calculator and cheapest-store routing banner.

function esc(s) {
  return String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

export function computeBasketSummary(allDeals, savedIds) {
  const items = allDeals.filter((d) => savedIds.has(d.id));
  const saleTotal = items.reduce((s, d) => s + d.price, 0);
  const listTotal = items.reduce((s, d) => s + d.was, 0);
  const cashSaved = Math.max(0, listTotal - saleTotal);
  const extraStoreSavings = items.reduce((s, d) => s + (d.deltaVsBest > 0 ? d.deltaVsBest : 0), 0);
  const trappedCount = items.filter((d) => d.verdictTier === 'inflated').length;
  return { items, saleTotal, listTotal, cashSaved, extraStoreSavings, trappedCount };
}

export function renderBasketBanner(summary, fmtPrice) {
  if (!summary.items.length) return '';
  const alertTxt = summary.extraStoreSavings > 0
    ? `Save another ${fmtPrice(summary.extraStoreSavings)} by switching to cheaper matched stores.`
    : summary.trappedCount > 0
      ? `${summary.trappedCount} saved item flagged as inflated list — review before checkout.`
      : 'Every saved item is at the lowest verified store price.';
  return `
    <section class="basket-bar" aria-label="Shortlist basket totals">
      <div><strong>Shortlist Basket (${summary.items.length} items):</strong> ${fmtPrice(summary.saleTotal)} total <span class="was-price">${fmtPrice(summary.listTotal)}</span> &middot; <span style="color:var(--low);font-weight:700">Save ${fmtPrice(summary.cashSaved)}</span></div>
      <div class="basket-note">${esc(alertTxt)}</div>
    </section>
  `;
}
