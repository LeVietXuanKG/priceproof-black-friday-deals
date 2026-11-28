// Forensic deal valuation engine: verifies exact discount math, classifies genuine lows vs
// routine/inflated traps, and groups identical products across stores for side-by-side comparison.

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
  const peak90d = Math.max(deal.was, ...(deal.history || [deal.was]));
  const floor90d = Math.min(deal.price, deal.priorLow, ...(deal.history || [deal.price]));

  const tierLabels = {
    low: 'All-Time Low',
    strong: 'Strong Deal',
    routine: 'Routine Sale',
    inflated: 'Inflated List',
  };

  // Transparent 0-100 shopper value score: street savings + historical low + real cash saved.
  const tierBase = deal.verdictTier === 'low' ? 60 : deal.verdictTier === 'strong' ? 45 : deal.verdictTier === 'routine' ? 24 : 8;
  const savingsLift = deal.verdictTier === 'low' || deal.verdictTier === 'strong'
    ? Math.min(9, Math.log10(savedUsd + 1) * 2.8)
    : 0;
  const codeBoost = deal.code ? 3 : 0;
  const rawScore = tierBase + Math.max(0, vsStreetPct) * 0.56 + (vsPriorLowDiff <= 0 ? 10 : 0) + savingsLift + codeBoost;
  const score = Math.max(5, Math.min(99, Math.round(rawScore)));

  return {
    ...deal,
    discountPct,
    savedUsd,
    vsStreetPct,
    vsPriorLowDiff,
    peak90d,
    floor90d,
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
    list.sort((a, b) => a.price - b.price || b.score - a.score || a.store.localeCompare(b.store));
  }
  return enrichedDeals.map((d) => {
    const peers = d.productGroup ? (byGroup.get(d.productGroup) || [d]) : [d];
    const best = peers[0];
    const worst = peers[peers.length - 1];
    const isBestStorePrice = d.price <= best.price;
    const spreadUsd = Number((worst.price - best.price).toFixed(2));
    // Reward deals that explicitly win a multi-store price comparison with real spread.
    const boostedScore = peers.length > 1 && isBestStorePrice && d.verdictTier === 'low'
      ? Math.min(99, d.score + (spreadUsd >= 20 ? 5 : 2))
      : d.score;
    return {
      ...d,
      score: boostedScore,
      storeCount: peers.length,
      isBestStorePrice,
      bestStoreName: best.store,
      bestStorePrice: best.price,
      worstStoreName: worst.store,
      worstStorePrice: worst.price,
      spreadUsd,
      deltaVsBest: Number((d.price - best.price).toFixed(2)),
      peers,
    };
  });
}

export function extractComparisonClusters(deals) {
  const map = new Map();
  for (const d of deals) {
    if (d.storeCount < 2 || map.has(d.productGroup)) continue;
    const best = d.peers[0];
    const worst = d.peers[d.peers.length - 1];
    map.set(d.productGroup, {
      productGroup: d.productGroup,
      title: best.title.replace(/\s*\([^)]*Bundle\)$/i, ''),
      category: best.category,
      bestDeal: best,
      peers: d.peers,
      storeCount: d.peers.length,
      spreadUsd: Number((worst.price - best.price).toFixed(2)),
    });
  }
  return [...map.values()].sort((a, b) => b.spreadUsd - a.spreadUsd || b.storeCount - a.storeCount || b.bestDeal.savedUsd - a.bestDeal.savedUsd);
}

export function summarizeCatalog(deals) {
  const stores = new Set(deals.map((d) => d.store));
  const categories = new Set(deals.map((d) => d.category));
  const counts = { low: 0, strong: 0, routine: 0, inflated: 0 };
  let totalSavings = 0;
  let comparedProducts = 0;
  let promoCodeCount = 0;
  const seenGroups = new Set();

  for (const d of deals) {
    counts[d.verdictTier] = (counts[d.verdictTier] || 0) + 1;
    if (d.verdictTier === 'low' || d.verdictTier === 'strong') totalSavings += d.savedUsd;
    if (d.code) promoCodeCount++;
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
    promoCodeCount,
    totalSavings: Math.round(totalSavings),
  };
}
