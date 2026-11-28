# PriceProof — Black Friday 2026 Verified Deal Desk

[![make.fun · black-friday-deal-finder-01](https://make.fun/badge/black-friday-deal-finder-01.svg)](https://make.fun/bounty/black-friday-deal-finder-01?utm_source=github&utm_medium=readme&utm_campaign=black-friday-deal-finder-01)
[![rank](https://make.fun/badge/black-friday-deal-finder-01/LeVietXuanKG/priceproof-black-friday-deals/rank.svg)](https://make.fun/bounty/black-friday-deal-finder-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=black-friday-deal-finder-01)
[![reward](https://make.fun/badge/black-friday-deal-finder-01/LeVietXuanKG/priceproof-black-friday-deals/reward.svg)](https://make.fun/bounty/black-friday-deal-finder-01?utm_source=github&utm_medium=readme&utm_campaign=black-friday-deal-finder-01)

PriceProof is a zero-dependency, static Black Friday & Cyber Monday 2026 deal finder built for the [make.fun Black Friday Deal Finder bounty](https://make.fun/bounty/black-friday-deal-finder-01) for shoppers who want verified store prices, exact discount math, 90-day SVG price-history context, cross-store comparison, and honest fake-sale alerts.

## Highlights
- **88 live-verified Black Friday 2026 deals across 12 major retailers** (Amazon, Best Buy, Walmart, Costco, Target, B&H Photo, Newegg, REI, Home Depot, Bose Direct, PlayStation Direct, Apple Store) and **8 categories**.
- **90-day inline SVG price-history sparklines & trajectory charts** on every card and detail page — exposing genuine all-time lows vs. pre-sale MSRP hikes and memory/NAND price spikes at a glance.
- **17 multi-store comparison clusters** (including 4-store AirPods Pro 3 and 3-store LG C6 OLED & MacBook Air M5 comparisons) plus a dedicated **Cross-Store Live Price Matrix (`#/compare`)** sorted by largest store price spread.
- **Honest "Is It Really a Deal?" verdicts:** 48 All-Time Lows, 24 Strong Buys, 10 Routine/Overpriced Store Flags, and **6 verified Inflated-MSRP / Gift-Card Traps** flagged with concrete evidence.
- **Ultra-fast modular architecture:** ~4.9 KB gzipped first load (3 files), zero frameworks, zero external runtime network requests, with 6 semantic ES modules deferred via `import()`.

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
