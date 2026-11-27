// Pure rekenregels voor de in-lite module. Leest uitsluitend uit inlite.config.json.
import config from '../config/inlite.config.json';

const round = (n) => Math.max(0, Math.round(n));

export const euro = (n) =>
  new Intl.NumberFormat(config.meta.locale || 'nl-NL', {
    style: 'currency',
    currency: config.meta.currency || 'EUR',
    maximumFractionDigits: 0,
  }).format(Math.round(n || 0));

// Lichtpunten + accessoires voor één kavel (accommodatie).
export function kavelCounts(acc, level) {
  const t = config.tuinmaten[acc.tuin] || config.tuinmaten.M;
  const lvl = config.levels[level] || config.levels.basis;
  const dens = lvl.densiteit || 1;

  let grondspot = round(t.grondspot * dens);
  let padlamp = round(t.padlamp * dens) + round((acc.padMeters || 0) * config.extras.padlampPerMeter);
  let wandlamp = t.wandlamp;

  if (acc.parkeer) {
    grondspot += config.extras.parkeerplek.grondspot;
    padlamp += config.extras.parkeerplek.padlamp;
  }

  const counts = { grondspot, padlamp, wandlamp, hub: 1 };
  (lvl.sensoren || []).forEach((s) => { counts[s] = (counts[s] || 0) + 1; });
  return counts;
}

// Lichtpunten + hubs voor de centrale/park-infrastructuur.
export function parkInfraCounts(park, level) {
  const lvl = config.levels[level] || config.levels.basis;
  const padlamp = round((park.centralePadMeters || 0) * config.extras.centralePadlampPerMeter);
  const wandlamp = round((park.parkeerterreinPlekken || 0) * config.extras.parkeerterreinWandlampPerPlek);
  const lichtpunten = padlamp + wandlamp;
  const hub = lichtpunten > 0 ? Math.max(1, Math.ceil(lichtpunten / config.extras.puntenPerParkHub)) : 0;
  const counts = { padlamp, wandlamp, hub };
  if (lichtpunten > 0) (lvl.sensoren || []).forEach((s) => { counts[s] = (counts[s] || 0) + 1; });
  return counts;
}

function priceFromCounts(counts) {
  let producten = 0;
  let lichtpunten = 0;
  let hubs = counts.hub || 0;
  Object.entries(counts).forEach(([key, qty]) => {
    const p = config.products[key];
    if (!p || !qty) return;
    producten += p.prijs * qty;
    if (p.lichtpunt) lichtpunten += qty;
  });
  const installatie = lichtpunten * config.installatie.perLichtpunt + hubs * config.installatie.perHub;
  return { producten, installatie, lichtpunten, hubs, totaal: producten + installatie };
}

export function lineItems(counts) {
  return config.products.order
    .filter((key) => counts[key])
    .map((key) => ({ key, qty: counts[key], ...config.products[key], subtotaal: config.products[key].prijs * counts[key] }));
}

export function beplantingPrice(beplanting, acc) {
  if (!beplanting.aan) return 0;
  const pak = config.beplanting.pakketten[beplanting.pakket];
  if (!pak) return 0;
  return (pak.prijs[acc.tuin] || 0);
}

// Volledige berekening voor huidige invoer.
export function computePlan(state) {
  const { level, acc, park, beplanting } = state;
  const aantal = Math.max(1, Number(acc.aantal) || 1);

  const kavel = kavelCounts(acc, level);
  const kavelPrijs = priceFromCounts(kavel);
  const kavelBeplanting = beplantingPrice(beplanting, acc);

  const infra = parkInfraCounts(park, level);
  const infraPrijs = priceFromCounts(infra);

  const perKavelTotaal = kavelPrijs.totaal + kavelBeplanting;
  const kavelsTotaal = perKavelTotaal * aantal;
  const parkTotaal = kavelsTotaal + infraPrijs.totaal;

  return {
    aantal,
    kavel: { counts: kavel, prijs: kavelPrijs, beplanting: kavelBeplanting, perKavelTotaal, items: lineItems(kavel) },
    infra: { counts: infra, prijs: infraPrijs, items: lineItems(infra), heeft: infraPrijs.totaal > 0 },
    totaal: { kavelsTotaal, infraTotaal: infraPrijs.totaal, parkTotaal },
  };
}

// Gecombineerde energiebesparing uit geselecteerde scenario's (multiplicatief, gemaximeerd).
export function savingsPct(activeScenarios) {
  const pcts = config.scenarios.order
    .filter((id) => activeScenarios[id] && config.scenarios[id].besparingPct > 0)
    .map((id) => config.scenarios[id].besparingPct / 100);
  if (!pcts.length) return 0;
  const combined = 1 - pcts.reduce((acc, p) => acc * (1 - p), 1);
  return Math.round(Math.min(combined * 100, config.energie.maxBesparingPct));
}

export { config as inliteConfig };
