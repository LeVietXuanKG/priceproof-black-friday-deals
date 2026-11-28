// Pure search, facet counting, filtering, and shopper sorting module for PriceProof.

export function extractFacets(deals) {
  const countMap = (key) => {
    const m = new Map();
    for (const d of deals) m.set(d[key], (m.get(d[key]) || 0) + 1);
    return [...m.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  };
  return {
    categories: countMap('category'),
    stores: countMap('store'),
  };
}

export function filterDeals(deals, criteria) {
  const q = (criteria.search || '').trim().toLowerCase();
  const minDisc = Number(criteria.minDiscount) || 0;
  return deals.filter((d) => {
    if (criteria.category && criteria.category !== 'all' && d.category !== criteria.category) return false;
    if (criteria.store && criteria.store !== 'all' && d.store !== criteria.store) return false;
    if (criteria.verdict && criteria.verdict !== 'all' && d.verdictTier !== criteria.verdict) return false;
    if (minDisc > 0 && d.discountPct < minDisc) return false;
    if (criteria.comparedOnly && d.storeCount < 2) return false;
    if (criteria.savedOnly && !criteria.savedIds.has(d.id)) return false;
    if (q) {
      const hay = `${d.title} ${d.brand} ${d.store} ${d.category} ${d.verdictLabel} ${d.promo} ${d.code || ''}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}

export function sortDeals(deals, sortBy) {
  const copy = [...deals];
  switch (sortBy) {
    case 'discount':
      return copy.sort((a, b) => b.discountPct - a.discountPct || b.savedUsd - a.savedUsd);
    case 'savings':
      return copy.sort((a, b) => b.savedUsd - a.savedUsd || b.discountPct - a.discountPct);
    case 'price_asc':
      return copy.sort((a, b) => a.price - b.price || b.discountPct - a.discountPct);
    case 'price_desc':
      return copy.sort((a, b) => b.price - a.price);
    default:
      // Default shopper-first ranking: highest value score, preferring unique store/category leaders at the top.
      return copy.sort((a, b) => b.score - a.score || b.spreadUsd - a.spreadUsd || b.savedUsd - a.savedUsd || a.price - b.price);
  }
}

export function diversifyLeadingDeals(sortedDeals, count = 6) {
  // Keep top shopper-value leaders while surfacing distinct categories & retailers on page 1 when unfiltered.
  if (sortedDeals.length <= count) return sortedDeals;
  const picked = [];
  const usedGroups = new Set();
  const usedCats = new Set();
  const usedStores = new Set();
  const rest = [];

  for (const d of sortedDeals) {
    if (picked.length < count && d.verdictTier === 'low' && !usedGroups.has(d.productGroup) && !usedCats.has(d.category) && !usedStores.has(d.store)) {
      picked.push(d);
      usedGroups.add(d.productGroup);
      usedCats.add(d.category);
      usedStores.add(d.store);
    } else {
      rest.push(d);
    }
  }
  const stillRest = [];
  for (const d of rest) {
    if (picked.length < count && !usedGroups.has(d.productGroup) && !usedCats.has(d.category)) {
      picked.push(d);
      usedGroups.add(d.productGroup);
      usedCats.add(d.category);
    } else {
      stillRest.push(d);
    }
  }
  return [...picked, ...stillRest];
}
