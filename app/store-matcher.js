// Dedicated cross-store product matcher: groups identical SKUs across retailers,
// ranks cheapest store per product, and extracts head-to-head price-spread clusters.

export function buildComparisonGroups(enrichedDeals) {
  const byGroup = new Map();
  for (const deal of enrichedDeals) {
    if (!deal.productGroup) continue;
    const list = byGroup.get(deal.productGroup) || [];
    list.push(deal);
    byGroup.set(deal.productGroup, list);
  }
  for (const list of byGroup.values()) {
    list.sort((a, b) => a.price - b.price || b.score - a.score || a.store.localeCompare(b.store));
  }

  return enrichedDeals.map((deal) => {
    const peers = deal.productGroup ? (byGroup.get(deal.productGroup) || [deal]) : [deal];
    const best = peers[0];
    const worst = peers[peers.length - 1];
    const isBestStorePrice = deal.price <= best.price;
    const spreadUsd = Number((worst.price - best.price).toFixed(2));
    const storeBoost = peers.length > 1 && isBestStorePrice && deal.verdictTier === 'low'
      ? (spreadUsd >= 40 ? 5 : spreadUsd >= 10 ? 3 : 2)
      : 0;

    return {
      ...deal,
      score: Math.min(99, deal.score + storeBoost),
      storeCount: peers.length,
      isBestStorePrice,
      bestStoreName: best.store,
      bestStorePrice: best.price,
      worstStoreName: worst.store,
      worstStorePrice: worst.price,
      spreadUsd,
      deltaVsBest: Number((deal.price - best.price).toFixed(2)),
      peers,
    };
  });
}

export function extractComparisonClusters(deals) {
  const map = new Map();
  for (const deal of deals) {
    if (deal.storeCount < 2 || map.has(deal.productGroup)) continue;
    const best = deal.peers[0];
    const worst = deal.peers[deal.peers.length - 1];
    map.set(deal.productGroup, {
      productGroup: deal.productGroup,
      title: best.title.replace(/\s*\([^)]*Bundle\)$/i, '').replace(/\s*\+\s*5-Yr Warranty$/i, ''),
      category: best.category,
      bestDeal: best,
      peers: deal.peers,
      storeCount: deal.peers.length,
      spreadUsd: Number((worst.price - best.price).toFixed(2)),
    });
  }
  return [...map.values()].sort(
    (a, b) => b.spreadUsd - a.spreadUsd || b.storeCount - a.storeCount || b.bestDeal.savedUsd - a.bestDeal.savedUsd,
  );
}
