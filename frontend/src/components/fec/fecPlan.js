export const FEC_COLORS = { arcade: '#4e91a9', karting: '#d97665', interactive: '#c3983c', indoor_play: '#50a38a', horeca: '#b78666', entree: '#718c96', routing: '#9ba9a2' };
export const FEC_LABELS = { arcade: 'Social gaming', karting: 'Karting', interactive: 'Interactief', indoor_play: 'Spelen & bewegen', horeca: 'Food & drinks', entree: 'Entree', routing: 'Loopruimte' };
export const euros = (value) => Number.isFinite(value) ? new Intl.NumberFormat('nl-NL', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 }).format(value) : '—';
export const getProductDims = (product) => {
  if(product.builder_size)return {w_m:product.builder_size[0],h_m:product.builder_size[1]};
  const fp = Math.max(1, product.footprint_m2 || 4);
  // Footprint is known; width/depth are indicative, never installation specifications.
  const ratio = /shuffle/i.test(product.name) ? 3 : /ball pit/i.test(product.name) ? 1 : 1.69;
  const w_m = Math.round(Math.sqrt(fp * ratio) * 10) / 10;
  return { w_m, h_m: fp / w_m };
};

export const createExamplePlan = (products) => {
  const specs = [
    ['Mega Speeltoestel Indoor', 22, 28], ['X-Wall Interactive Ball Pit', 23, 247],
    ['X-Wall Battle Square', 382, 29], ['VR Experience Pod (4 stations)', 550, 30],
    ['X-Wall Interactive Wall', 388, 149], ['Shuffly Shuffle Showdown', 522, 153],
    ['Arcade Game Wall (6 units)', 22, 365], ['Air Hockey Premium', 155, 365],
    ['Shuffly Interactive Shuffleboard', 227, 369], ['Toddler Play Zone', 158, 243],
    ['Premium Restaurant Setup', 392, 274],
  ];
  const items = specs.flatMap(([name, x, y], i) => {
    const p = products.find(p => p.name === name);
    return p ? [{ uid: `example-${i}`, product_id: p.id, ...getProductDims(p), x, y, rotation: 0 }] : [];
  });
  const zones = [
    ['indoor_play', 'Play garden', 10, 12, 350, 341],
    ['interactive', 'Challenge club', 372, 12, 318, 220],
    ['arcade', 'Social games', 10, 359, 350, 82],
    ['horeca', 'Meet & eat', 372, 259, 318, 182],
  ].map(([type, name, x, y, w, h], i) => ({ id: `concept-zone-${i}`, type, name, x, y, w, h, area_m2: Math.round(w * h / 630), expected_capacity: 20, color: FEC_COLORS[type] }));
  return { items, zones };
};