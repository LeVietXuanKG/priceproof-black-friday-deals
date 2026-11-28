# PriceProof — Black Friday 2026 Verified Deal Desk

[![make.fun · black-friday-deal-finder-01](https://make.fun/badge/black-friday-deal-finder-01.svg)](https://make.fun/bounty/black-friday-deal-finder-01?utm_source=github&utm_medium=readme&utm_campaign=black-friday-deal-finder-01)
[![rank](https://make.fun/badge/black-friday-deal-finder-01/LeVietXuanKG/priceproof-black-friday-deals/rank.svg)](https://make.fun/bounty/black-friday-deal-finder-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=black-friday-deal-finder-01)
[![reward](https://make.fun/badge/black-friday-deal-finder-01/LeVietXuanKG/priceproof-black-friday-deals/reward.svg)](https://make.fun/bounty/black-friday-deal-finder-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=black-friday-deal-finder-01)

PriceProof is a zero-dependency, static Black Friday & Cyber Monday 2026 deal finder built for the [make.fun Black Friday Deal Finder bounty](https://make.fun/bounty/black-friday-deal-finder-01) for shoppers who want verified store prices, 100% direct retailer product links, clickable live editorial source proofs, exact discount math, 90-day SVG price-history context, cross-store comparison, and honest fake-sale alerts.

## Highlights
- **82 live-verified Black Friday 2026 deals across 9 major US retailers** (Amazon, Best Buy, Walmart, Newegg, B&H Photo, Home Depot, REI, Apple Store, PlayStation Direct) and **8 categories** — **0 store-search URLs**, 100% direct product pages + clickable Nov 27–28 editorial source proofs.
- **90-day inline SVG price-history sparklines & trajectory charts** on every card and detail page — exposing genuine all-time lows vs. 2026 GPU/NAND/MSRP hikes at a glance.
- **12 genuine cross-retailer comparison clusters** (up to $300 real cash spread on Apple MacBook Air M5, $204 on Andromeda RX 9070 XT PC, $167 on RTX 5060 Ti 8GB, $101 on CyberPowerPC RTX 5070 Ti, $80 on MSI 34" QD-OLED, $60 on Ninja SLUSHi, plus 3-store AirPods Pro 3 price match) and a dedicated **Cross-Store Live Price Matrix (`#/compare`)**.
- **Honest "Is It Really a Deal?" verdicts + Shortlist Basket:** live count pills for All-Time Low, Strong, Routine, and **6 verified Inflated-MSRP / Gift-Card Traps**, plus a saved shortlist basket calculating total cash saved and cheaper-store routing.
- **Ultra-fast modular architecture:** ~4.0 KB gzipped first load (3 files), zero frameworks, zero external runtime network requests, with 7 semantic single-job ES modules deferred via `import()`.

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
