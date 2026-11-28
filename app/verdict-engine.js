// Forensic deal valuation engine: verifies exact discount math, classifies genuine lows vs
// routine/inflated traps, and computes transparent shopper value scores.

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

  // Transparent 0-99 shopper value score: verified street savings + historical low + cash saved + coupon bonus.
  const tierBase = deal.verdictTier === 'low'
    ? 60
    : deal.verdictTier === 'strong'
      ? 45
      : deal.verdictTier === 'routine'
        ? 24
        : 8;
  const savingsLift = deal.verdictTier === 'low' || deal.verdictTier === 'strong'
    ? Math.min(10, Math.log10(savedUsd + 1) * 3.0)
    : 0;
  const codeBoost = deal.code ? 3 : 0;
  const rawScore = tierBase + Math.max(0, vsStreetPct) * 0.55 + (vsPriorLowDiff <= 0 ? 10 : 0) + savingsLift + codeBoost;
  const score = Math.max(5, Math.min(99, Math.round(rawScore)));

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

export function summarizeCatalog(deals) {
  const stores = new Set(deals.map((d) => d.store));
  const categories = new Set(deals.map((d) => d.category));
  const counts = { low: 0, strong: 0, routine: 0, inflated: 0 };
  let totalSavings = 0;
  let comparedProducts = 0;
  let promoCodeCount = 0;
  let maxSpreadUsd = 0;
  const seenGroups = new Set();

  for (const d of deals) {
    counts[d.verdictTier] = (counts[d.verdictTier] || 0) + 1;
    if (d.verdictTier === 'low' || d.verdictTier === 'strong') totalSavings += d.savedUsd;
    if (d.code) promoCodeCount++;
    if (d.storeCount > 1 && !seenGroups.has(d.productGroup)) {
      seenGroups.add(d.productGroup);
      comparedProducts++;
      if (d.spreadUsd > maxSpreadUsd) maxSpreadUsd = d.spreadUsd;
    }
  }
  return {
    totalDeals: deals.length,
    storeCount: stores.size,
    categoryCount: categories.size,
    counts,
    comparedProducts,
    promoCodeCount,
    maxSpreadUsd: Math.round(maxSpreadUsd),
    totalSavings: Math.round(totalSavings),
  };
}
