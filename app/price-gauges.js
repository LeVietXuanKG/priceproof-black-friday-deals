// Forensic inline SVG price-position bullet gauges, verified benchmark audit bars,
// retailer identity styles, and crisp category icons (zero external requests).

const TIER_COLOR = {
  low: '#0b6a46',
  strong: '#175096',
  routine: '#995508',
  inflated: '#9e1c33',
};

const TIER_BAND = {
  low: 'rgba(11,106,70,0.22)',
  strong: 'rgba(23,80,150,0.20)',
  routine: 'rgba(153,85,8,0.20)',
  inflated: 'rgba(158,28,51,0.22)',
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
  'Lenovo': 'lnv',
  'Apple Store': 'apl',
  'PlayStation Direct': 'dir',
  'Sonos': 'sns',
  'Dell': 'dll',
  'Samsung': 'smg',
  'Micro Center': 'mcr',
  'Nordstrom': 'nrd',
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
    'Smart Home & Health': '<path d="M3 7.5a4 4 0 0 1 8 0"/><path d="M5 9.5a2 2 0 0 1 4 0"/><circle cx="7" cy="11.5" r="0.8"/>',
    'Outdoor & Apparel': '<path d="M1.5 11.5L5.8 4.5l2.7 4 1.6-2.2 2.4 5.2Z"/>',
  };
  const d = paths[category] || '<circle cx="7" cy="7" r="5"/>';
  return `<svg class="cat-ico" viewBox="0 0 14 14" width="12" height="12" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
}

export function renderCardPriceGauge(deal) {
  // Consumer-Reports horizontal price-position bullet gauge using ONLY verified reference points:
  // Today's checked price, Prior 2026 Low, Typical 90d Street, and Retailer List / MSRP.
  const w = 152;
  const h = 34;
  const padL = 8;
  const padR = 8;
  const lo = Math.min(deal.price, deal.priorLow, deal.typicalStreet) * 0.90;
  const hi = Math.max(deal.was, deal.typicalStreet, deal.price) * 1.05;
  const span = Math.max(1, hi - lo);
  const toX = (v) => padL + ((v - lo) / span) * (w - padL - padR);

  const xToday = toX(deal.price);
  const xPrior = toX(deal.priorLow);
  const xStreet = toX(deal.typicalStreet);
  const xList = toX(deal.was);
  const trackY = 17;
  const color = TIER_COLOR[deal.verdictTier] || '#12161c';
  const band = TIER_BAND[deal.verdictTier] || 'rgba(18,22,28,0.16)';

  const spanX = Math.min(xToday, xStreet);
  const spanW = Math.max(3, Math.abs(xStreet - xToday));
  const isOver = deal.price > deal.typicalStreet;

  return `
    <svg class="gauge-svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="Verified price position vs 90-day street and prior low">
      <rect x="${padL}" y="${trackY - 3}" width="${w - padL - padR}" height="6" rx="3" fill="#e7dfd1"/>
      <rect x="${Math.min(xPrior, xStreet).toFixed(1)}" y="${trackY - 4}" width="${Math.max(3, Math.abs(xStreet - xPrior)).toFixed(1)}" height="8" rx="2" fill="rgba(23,80,150,0.14)"/>
      <rect x="${spanX.toFixed(1)}" y="${trackY - 3.5}" width="${spanW.toFixed(1)}" height="7" rx="3" fill="${band}"/>
      <line x1="${xList.toFixed(1)}" y1="9" x2="${xList.toFixed(1)}" y2="24" stroke="#9aa3af" stroke-width="1.4" stroke-dasharray="2 1.5"/>
      <line x1="${xStreet.toFixed(1)}" y1="8.5" x2="${xStreet.toFixed(1)}" y2="24.5" stroke="#175096" stroke-width="1.8"/>
      <line x1="${xPrior.toFixed(1)}" y1="11" x2="${xPrior.toFixed(1)}" y2="22" stroke="#0b6a46" stroke-width="1.3" stroke-dasharray="1.5 1.5"/>
      <line x1="${xToday.toFixed(1)}" y1="${trackY}" x2="${xStreet.toFixed(1)}" y2="${trackY}" stroke="${color}" stroke-width="2.4" stroke-linecap="round"/>
      <circle cx="${xToday.toFixed(1)}" cy="${trackY}" r="4.8" fill="${color}" stroke="#fffdf9" stroke-width="1.6"/>
      <text x="${Math.max(14, Math.min(w - 14, xToday)).toFixed(1)}" y="32.5" text-anchor="middle" fill="${color}" font-size="7.5" font-weight="700" font-family="monospace">${isOver ? 'OVER' : 'NOW'}</text>
      <text x="${Math.max(16, Math.min(w - 16, xStreet)).toFixed(1)}" y="6.5" text-anchor="middle" fill="#175096" font-size="7" font-weight="700" font-family="monospace">90d</text>
    </svg>
  `;
}

export function renderDetailBenchmarkChart(deal, fmtPrice) {
  // Horizontal verified 4-benchmark forensic bar chart: List / MSRP, Typical 90d Street, Prior 2026 Low, Today Checked.
  // Never invents unverified intermediate calendar dates.
  const w = 540;
  const h = 148;
  const labelW = 114;
  const rightPad = 92;
  const barW = w - labelW - rightPad;
  const maxVal = Math.max(deal.was, deal.typicalStreet, deal.priorLow, deal.price, 1) * 1.04;
  const tierColor = TIER_COLOR[deal.verdictTier] || '#0b6a46';

  const rows = [
    { label: 'List / MSRP', val: deal.was, fill: '#b8c0cc', text: '#4b5563', note: 'Retailer reference' },
    { label: '90d Street Avg', val: deal.typicalStreet, fill: '#356bb3', text: '#175096', note: 'Typical recent price' },
    { label: 'Prior 2026 Low', val: deal.priorLow, fill: '#2c8a6b', text: '#0b6a46', note: 'Previous floor' },
    {
      label: 'Today Checked',
      val: deal.price,
      fill: tierColor,
      text: tierColor,
      note: deal.vsStreetPct > 0 ? `-${deal.vsStreetPct}% vs street` : `+${Math.abs(deal.vsStreetPct)}% over street`,
      highlight: true,
    },
  ];

  const streetX = labelW + (deal.typicalStreet / maxVal) * barW;
  const rowH = 31;
  const startY = 12;

  const barsHtml = rows.map((r, idx) => {
    const y = startY + idx * rowH;
    const bw = Math.max(8, (r.val / maxVal) * barW);
    const valStr = fmtPrice(r.val);
    const lblX = labelW + bw + 7;
    return `
      <g>
        ${r.highlight ? `<rect x="4" y="${y - 3}" width="${w - 8}" height="26" rx="5" fill="${TIER_BAND[deal.verdictTier] || 'rgba(11,106,70,0.12)'}"/>` : ''}
        <text x="${labelW - 10}" y="${y + 13.5}" text-anchor="end" fill="${r.highlight ? '#12161c' : '#3f4856'}" font-size="11.5" font-weight="${r.highlight ? '800' : '600'}" font-family="system-ui,sans-serif">${r.label}</text>
        <rect x="${labelW}" y="${y + 2}" width="${barW}" height="17" rx="4" fill="#ece5d8"/>
        <rect x="${labelW}" y="${y + 2}" width="${bw.toFixed(1)}" height="17" rx="4" fill="${r.fill}"/>
        <rect x="${(lblX - 3).toFixed(1)}" y="${y + 2}" width="${(valStr.length * 7.6 + 6).toFixed(1)}" height="17" rx="3" fill="${r.highlight ? '#e7f4ed' : '#faf7f1'}" fill-opacity="0.94"/>
        <text x="${lblX.toFixed(1)}" y="${y + 14}" fill="${r.text}" font-size="11.8" font-weight="800" font-family="monospace">${valStr}</text>
      </g>
    `;
  }).join('');

  return `
    <svg viewBox="0 0 ${w} ${h}" width="100%" height="${h}" role="img" aria-label="Verified price benchmarks comparing MSRP, 90-day street, prior low, and today">
      <line x1="${streetX.toFixed(1)}" y1="6" x2="${streetX.toFixed(1)}" y2="${h - 14}" stroke="#175096" stroke-width="1.4" stroke-dasharray="3 3"/>
      ${barsHtml}
      <text x="${streetX.toFixed(1)}" y="${h - 3}" text-anchor="middle" fill="#175096" font-size="9" font-weight="700" font-family="monospace">90d Street Line (${fmtPrice(deal.typicalStreet)})</text>
    </svg>
  `;
}
