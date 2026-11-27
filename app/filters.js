// Pure filter, search, facet extraction, and sorting module for PriceProof.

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
      const hay = `${d.title} ${d.brand} ${d.store} ${d.category} ${d.verdictLabel} ${d.promo}`.toLowerCase();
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
      return copy.sort((a, b) => b.score - a.score || b.discountPct - a.discountPct || a.price - b.price);
  }
}
