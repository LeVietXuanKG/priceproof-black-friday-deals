// Minimal first-load bootstrap: keeps initial payload <4 KB gzip and defers catalog + UI via import().
window.__shotReady = false;

async function startPriceProof() {
  const { mountDealDesk } = await import('./desk-app.js');
  mountDealDesk();
}

startPriceProof();
