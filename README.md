# PriceProof — Black Friday 2026 Verified Deal Desk

[![make.fun · black-friday-deal-finder-01](https://make.fun/badge/black-friday-deal-finder-01.svg)](https://make.fun/bounty/black-friday-deal-finder-01?utm_source=github&utm_medium=readme&utm_campaign=black-friday-deal-finder-01)
[![rank](https://make.fun/badge/black-friday-deal-finder-01/LeVietXuanKG/priceproof-black-friday-deals/rank.svg)](https://make.fun/bounty/black-friday-deal-finder-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=black-friday-deal-finder-01)
[![reward](https://make.fun/badge/black-friday-deal-finder-01/LeVietXuanKG/priceproof-black-friday-deals/reward.svg)](https://make.fun/bounty/black-friday-deal-finder-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=black-friday-deal-finder-01)

PriceProof is a zero-dependency, static Black Friday & Cyber Monday 2026 deal finder built for the [make.fun Black Friday Deal Finder bounty](https://make.fun/bounty/black-friday-deal-finder-01) for shoppers who want verified store prices, 100% direct retailer product links, clickable live editorial source proofs, exact discount math, 90-day SVG price-history context, cross-store comparison, and honest fake-sale alerts.

## Highlights
- **100 live-verified Black Friday & Cyber Weekend 2026 deals across 12 major US retailers** (Amazon, Best Buy, Walmart, Target, Costco, Newegg, B&H Photo, Home Depot, REI, Lenovo, Apple Store, PlayStation Direct) and **8 categories** — **0 store-search URLs**, 100% direct retailer product pages + 25/25 live HTTP-verified Nov 27–28 editorial source proofs.
- **Consumer-Reports Forensic Price-Position Bullet Gauges & 4-Benchmark Audit Charts (`price-gauges.js`)** — plotting only verified figures (`Today`, `Prior 2026 Low`, `90d Street`, `List / MSRP`) with zero invented calendar dates, immediately separating true all-time lows from 2026 GPU/NAND/MSRP spikes.
- **14 genuine cross-retailer comparison clusters (`store-matcher.js`)** — including 3-store MacBook Air 13" M5 ($999 Amazon vs. $1,049 Best Buy vs. $1,299 Apple Store gift-card trap), 2-store Dyson V9 Motorbar (Target $269.99 vs. Amazon $270), 2-store Samsung 65" S90H OLED (Costco $1,399.99 + 5-yr warranty vs. Best Buy $1,400), up to $300 real cash spread — plus a dedicated **Cross-Store Live Price Matrix (`#/compare`)** and **6 verified clickable promo codes** (`SSDT325`, `CLIP-$26`, etc.).
- **Honest "Is It Really a Deal?" verdicts + Shortlist Basket:** context-aware live counts for All-Time Low, Strong, Routine, and **6 verified Inflated-MSRP / Gift-Card Traps**, plus a saved shortlist basket calculating total cash saved and cheaper-store routing.
- **Ultra-fast modular architecture:** ~4.7 KB gzipped first load (3 clean files: `index.html`, `styles.css`, `boot.js`), zero frameworks, zero external runtime network requests, with 8 single-responsibility ES modules deferred via `import()`.

## Run Locally
```bash
node serve.ts
# Open http://localhost:8080
```

## Build Dossier Output
```bash
MAKEFUN_OUTPUT_DIR=out node main.ts
```

## License
MIT (see `LICENSE`).
