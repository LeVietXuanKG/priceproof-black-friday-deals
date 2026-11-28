// Pure search, contextual facet counting, filtering, sorting, and cover diversity module.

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

export function filterDeals(deals, criteria, ignoreVerdict = false) {
  const q = (criteria.search || '').trim().toLowerCase();
  const minDisc = Number(criteria.minDiscount) || 0;
  return deals.filter((d) => {
    if (criteria.category && criteria.category !== 'all' && d.category !== criteria.category) return false;
    if (criteria.store && criteria.store !== 'all' && d.store !== criteria.store) return false;
    if (!ignoreVerdict && criteria.verdict && criteria.verdict !== 'all' && d.verdictTier !== criteria.verdict) return false;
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

export function computeContextualCounts(deals, criteria) {
  // Contextual verdict counts matching current search/category/store/discount filters (always honest).
  const base = filterDeals(deals, criteria, true);
  const counts = { all: base.length, low: 0, strong: 0, routine: 0, inflated: 0 };
  for (const d of base) {
    if (counts[d.verdictTier] !== undefined) counts[d.verdictTier]++;
  }
  return counts;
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
      return copy.sort((a, b) => {
        const aFeat = a.featuredRank ? (10 - a.featuredRank) : 0;
        const bFeat = b.featuredRank ? (10 - b.featuredRank) : 0;
        return (b.score - a.score)
          || (bFeat - aFeat)
          || (b.spreadUsd - a.spreadUsd)
          || (b.savedUsd - a.savedUsd)
          || (a.price - b.price);
      });
  }
}

export function diversifyLeadingDeals(sortedDeals, count = 6) {
  // Surface top shopper-value leaders (prioritizing featured & cross-store verified winners)
  // across 6 distinct categories & 6 distinct retailers on page 1 when unfiltered.
  if (sortedDeals.length <= count) return sortedDeals;
  const featured = sortedDeals
    .filter((d) => d.featuredRank)
    .sort((a, b) => a.featuredRank - b.featuredRank);
  const pool = [...featured, ...sortedDeals.filter((d) => !d.featuredRank)];

  const picked = [];
  const usedGroups = new Set();
  const usedCats = new Set();
  const usedStores = new Set();
  const rest = [];

  for (const d of pool) {
    const canPick = picked.length < count
      && (d.verdictTier === 'low' || d.verdictTier === 'strong')
      && !usedGroups.has(d.productGroup)
      && !usedCats.has(d.category)
      && !usedStores.has(d.store);
    if (canPick) {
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
