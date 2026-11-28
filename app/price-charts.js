// Zero-dependency inline SVG generators: 90-day price history sparklines, full audit charts & category icons.

const TIER_STROKE = {
  low: '#0b6a46',
  strong: '#175096',
  routine: '#995508',
  inflated: '#8f1d32',
};

const TIER_FILL = {
  low: 'rgba(11,106,70,0.14)',
  strong: 'rgba(23,80,150,0.13)',
  routine: 'rgba(153,85,8,0.14)',
  inflated: 'rgba(143,29,50,0.15)',
};

const STORE_SLUGS = {
  'Amazon': 'amz',
  'Best Buy': 'bby',
  'Walmart': 'wmt',
  'Target': 'tgt',
  'Costco': 'cst',
  'B&H Photo': 'bhp',
  'Newegg': 'neg',
  'REI': 'rei',
  'Home Depot': 'thd',
  'Bose Direct': 'dir',
  'PlayStation Direct': 'dir',
  'Apple Store': 'apl',
};

export function getStoreClass(store) {
  return `st-${STORE_SLUGS[store] || 'def'}`;
}

export function renderCategoryIcon(category) {
  const paths = {
    'TVs & Displays': '<rect x="1.5" y="2.5" width="11" height="7.5" rx="1.2"/><path d="M5 12h4"/>',
    'Audio': '<path d="M2.5 8.5v-1a4.5 4.5 0 0 1 9 0v1"/><rect x="1.8" y="8" width="2.4" height="4" rx="1"/><rect x="9.8" y="8" width="2.4" height="4" rx="1"/>',
    'Laptops & Tablets': '<rect x="2.5" y="2.5" width="9" height="6.5" rx="1"/><path d="M1 11.2h12"/>',
    'Phones & Wearables': '<rect x="4" y="1.5" width="6" height="11" rx="1.4"/><circle cx="7" cy="10.4" r="0.6"/>',
    'PC & Components': '<rect x="3.5" y="3.5" width="7" height="7" rx="1"/><path d="M5.5 1.5v2M8.5 1.5v2M5.5 10.5v2M8.5 10.5v2M1.5 5.5h2M1.5 8.5h2M10.5 5.5h2M10.5 8.5h2"/>',
    'Gaming & Cameras': '<rect x="1.5" y="4" width="11" height="7" rx="2"/><path d="M4.5 6.2v2.6M3.2 7.5h2.6"/><circle cx="9.6" cy="6.8" r="0.6"/><circle cx="10.8" cy="8.1" r="0.6"/>',
    'Home & Kitchen': '<path d="M2 7l5-4.5L12 7"/><path d="M3.5 6.5V12h7V6.5"/>',
    'Smart Home & Outdoor': '<path d="M1.5 11.5L5.8 4.5l2.7 4 1.6-2.2 2.4 5.2Z"/>',
  };
  const d = paths[category] || '<circle cx="7" cy="7" r="5"/>';
  return `<svg class="cat-ico" viewBox="0 0 14 14" width="12" height="12" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
}

export function renderCardSparkline(deal) {
  const pts = deal.history && deal.history.length >= 2
    ? deal.history
    : [deal.was, deal.typicalStreet, deal.priorLow, deal.price];
  const w = 136;
  const h = 30;
  const padX = 5;
  const padY = 4;
  const minV = Math.min(...pts, deal.priorLow, deal.typicalStreet) * 0.94;
  const maxV = Math.max(...pts, deal.was, deal.typicalStreet) * 1.04;
  const span = Math.max(1, maxV - minV);
  const toX = (i) => padX + (i / (pts.length - 1)) * (w - padX * 2);
  const toY = (v) => padY + (1 - (v - minV) / span) * (h - padY * 2);

  const coords = pts.map((v, i) => [toX(i), toY(v)]);
  const line = coords.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
  const area = `${coords[0][0].toFixed(1)},${(h - 2).toFixed(1)} ${line} ${coords[coords.length - 1][0].toFixed(1)},${(h - 2).toFixed(1)}`;
  const streetY = toY(deal.typicalStreet).toFixed(1);
  const [endX, endY] = coords[coords.length - 1];
  const stroke = TIER_STROKE[deal.verdictTier] || '#12161c';
  const fill = TIER_FILL[deal.verdictTier] || 'rgba(18,22,28,0.1)';

  return `
    <svg class="spark-svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="90-day price trend">
      <line x1="${padX}" y1="${streetY}" x2="${w - padX}" y2="${streetY}" stroke="#9ca3af" stroke-width="1" stroke-dasharray="2.5 2.5"/>
      <polygon points="${area}" fill="${fill}"/>
      <polyline points="${line}" fill="none" stroke="${stroke}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>
      <circle cx="${endX.toFixed(1)}" cy="${endY.toFixed(1)}" r="3.4" fill="${stroke}" stroke="#fffdf9" stroke-width="1.4"/>
    </svg>
  `;
}

export function renderDetailHistoryChart(deal, fmtPrice) {
  const pts = deal.history && deal.history.length >= 2
    ? deal.history
    : [deal.was, deal.typicalStreet, deal.priorLow, deal.price];
  const labels = ['Sep 1', 'Sep 25', 'Oct 15', 'Nov 1', 'Pre-BF', 'Nov 28'];
  const w = 520;
  const h = 150;
  const padL = 58;
  const padR = 24;
  const padT = 22;
  const padB = 24;
  const minV = Math.min(...pts, deal.priorLow, deal.typicalStreet) * 0.91;
  const maxV = Math.max(...pts, deal.was, deal.typicalStreet) * 1.05;
  const span = Math.max(1, maxV - minV);
  const toX = (i) => padL + (i / (pts.length - 1)) * (w - padL - padR);
  const toY = (v) => padT + (1 - (v - minV) / span) * (h - padT - padB);

  const coords = pts.map((v, i) => [toX(i), toY(v)]);
  const line = coords.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
  const area = `${coords[0][0].toFixed(1)},${(h - padB).toFixed(1)} ${line} ${coords[coords.length - 1][0].toFixed(1)},${(h - padB).toFixed(1)}`;
  const streetY = toY(deal.typicalStreet);
  const priorY = toY(deal.priorLow);
  const wasY = toY(deal.was);
  const stroke = TIER_STROKE[deal.verdictTier] || '#0b6a46';
  const fill = TIER_FILL[deal.verdictTier] || 'rgba(11,106,70,0.14)';
  const [endX, endY] = coords[coords.length - 1];

  const xTicks = pts.map((_, i) => `
    <text x="${toX(i).toFixed(1)}" y="${h - 6}" text-anchor="middle" fill="#5b6472" font-size="10" font-family="monospace">${labels[i] || `P${i + 1}`}</text>
  `).join('');

  const dots = coords.map(([x, y], i) => {
    const isLast = i === coords.length - 1;
    return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${isLast ? 5.5 : 3}" fill="${isLast ? '#c6351d' : stroke}" stroke="#fffdf9" stroke-width="${isLast ? 2 : 1}"/>`;
  }).join('');

  return `
    <svg viewBox="0 0 ${w} ${h}" width="100%" height="${h}" role="img" aria-label="90-day audited price history chart">
      <rect x="${padL}" y="${Math.min(streetY, priorY).toFixed(1)}" width="${w - padL - padR}" height="${Math.max(4, Math.abs(priorY - streetY)).toFixed(1)}" fill="rgba(23,80,150,0.09)"/>
      <line x1="${padL}" y1="${wasY.toFixed(1)}" x2="${w - padR}" y2="${wasY.toFixed(1)}" stroke="#9ca3af" stroke-width="1" stroke-dasharray="4 3"/>
      <text x="${padL - 6}" y="${(wasY + 3).toFixed(1)}" text-anchor="end" fill="#6c7583" font-size="9.5" font-family="monospace">${fmtPrice(deal.was)}</text>
      <line x1="${padL}" y1="${streetY.toFixed(1)}" x2="${w - padR}" y2="${streetY.toFixed(1)}" stroke="#175096" stroke-width="1.2" stroke-dasharray="3 3"/>
      <text x="${padL - 6}" y="${(streetY + 3).toFixed(1)}" text-anchor="end" fill="#175096" font-size="9.5" font-weight="700" font-family="monospace">${fmtPrice(deal.typicalStreet)}</text>
      <text x="${padL - 6}" y="${(endY + 3).toFixed(1)}" text-anchor="end" fill="#c6351d" font-size="10" font-weight="700" font-family="monospace">${fmtPrice(deal.price)}</text>
      <polygon points="${area}" fill="${fill}"/>
      <polyline points="${line}" fill="none" stroke="${stroke}" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round"/>
      ${dots}
      <g transform="translate(${(endX - 108).toFixed(1)},${Math.max(4, Math.min(h - padB - 24, endY - 27)).toFixed(1)})">
        <rect width="108" height="18" rx="4" fill="#fdece9" stroke="#f0c0b8" stroke-width="1"/>
        <text x="54" y="12.5" text-anchor="middle" fill="#c6351d" font-size="10" font-weight="700" font-family="monospace">Today ${fmtPrice(deal.price)}</text>
      </g>
      ${xTicks}
    </svg>
  `;
}
