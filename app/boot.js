// Minimal first-load bootstrap: keeps initial bundle tiny and defers catalog + UI modules via import().
window.__shotReady = false;

async function startPriceProof() {
  const { mountDealDesk } = await import('./render.js');
  mountDealDesk();
}

startPriceProof();
