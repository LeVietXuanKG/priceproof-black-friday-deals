// Forensic deal valuation engine: verifies exact discount math, classifies real lows vs
// routine/inflated sales, and links identical products across stores for comparison.

export function computeDiscountPct(price, was) {
  if (!was || was <= 0 || price >= was) return 0;
  return Math.round(((was - price) / was) * 100);
}

export function computeDollarSavings(price, was) {
  return Math.max(0, Number((was - price).toFixed(2)));
}

export function evaluateDealQuality(deal) {
  const discountPct = computeDiscountPct(deal.price, deal.was);
  const savedUsd = computeDollarSavings(deal.price, deal.was);
  const vsStreetPct = deal.typicalStreet > 0
    ? Math.round(((deal.typicalStreet - deal.price) / deal.typicalStreet) * 100)
    : discountPct;
  const vsPriorLowDiff = Number((deal.price - deal.priorLow).toFixed(2));

  const tierLabels = {
    low: 'All-Time Low',
    strong: 'Strong Deal',
    routine: 'Routine Sale',
    inflated: 'Inflated List',
  };

  // Transparent 0-100 shopper value score combining real street savings, historical low proximity, and honesty penalty.
  const tierBase = deal.verdictTier === 'low' ? 62 : deal.verdictTier === 'strong' ? 46 : deal.verdictTier === 'routine' ? 24 : 8;
  const score = Math.max(5, Math.min(99, Math.round(tierBase + Math.max(0, vsStreetPct) * 0.65 + (vsPriorLowDiff <= 0 ? 12 : 0))));

  return {
    ...deal,
    discountPct,
    savedUsd,
    vsStreetPct,
    vsPriorLowDiff,
    verdictLabel: tierLabels[deal.verdictTier] || 'Checked',
    score,
  };
}

export function buildComparisonGroups(enrichedDeals) {
  const byGroup = new Map();
  for (const d of enrichedDeals) {
    if (!d.productGroup) continue;
    const list = byGroup.get(d.productGroup) || [];
    list.push(d);
    byGroup.set(d.productGroup, list);
  }
  for (const list of byGroup.values()) {
    list.sort((a, b) => a.price - b.price || b.score - a.score);
  }
  return enrichedDeals.map((d) => {
    const peers = d.productGroup ? (byGroup.get(d.productGroup) || [d]) : [d];
    const best = peers[0];
    return {
      ...d,
      storeCount: peers.length,
      isBestStorePrice: d.price <= best.price,
      bestStoreName: best.store,
      bestStorePrice: best.price,
      deltaVsBest: Number((d.price - best.price).toFixed(2)),
      peers,
    };
  });
}

export function summarizeCatalog(deals) {
  const stores = new Set(deals.map((d) => d.store));
  const categories = new Set(deals.map((d) => d.category));
  const counts = { low: 0, strong: 0, routine: 0, inflated: 0 };
  let totalSavings = 0;
  let comparedProducts = 0;
  const seenGroups = new Set();

  for (const d of deals) {
    counts[d.verdictTier] = (counts[d.verdictTier] || 0) + 1;
    if (d.verdictTier === 'low' || d.verdictTier === 'strong') totalSavings += d.savedUsd;
    if (d.storeCount > 1 && !seenGroups.has(d.productGroup)) {
      seenGroups.add(d.productGroup);
      comparedProducts++;
    }
  }
  return {
    totalDeals: deals.length,
    storeCount: stores.size,
    categoryCount: categories.size,
    counts,
    comparedProducts,
    totalSavings: Math.round(totalSavings),
  };
}
