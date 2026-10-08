export const EMPTY_INFRA_DRAFT = {
  trench_length_m: null, trench_width_m: 0.6, trench_depth_m: 0.8, earth_rate_eur: null,
  water_length_m: null, water_rate_eur: null, electric_length_m: null, electric_rate_eur: null,
  sewer_length_m: null, sewer_rate_eur: null, contingency_pct: 0,
};

export const INFRA_LINES = [
  { id: 'earth', label: 'Grondwerk', unit: 'm³', quantity: 'trench_length_m', rate: 'earth_rate_eur', note: 'Gedeelde sleuf: één keer begroten.' },
  { id: 'water', label: 'Waterleiding', unit: 'm', quantity: 'water_length_m', rate: 'water_rate_eur', note: 'Materiaal + aanleg, zonder grondwerk.' },
  { id: 'electric', label: 'Elektra', unit: 'm', quantity: 'electric_length_m', rate: 'electric_rate_eur', note: 'Kabel + aanleg, zonder grondwerk of zuilen.' },
  { id: 'sewer', label: 'Riolering', unit: 'm', quantity: 'sewer_length_m', rate: 'sewer_rate_eur', note: 'Buis + aanleg, zonder grondwerk of pompen.' },
];

export const calculateInfraEstimate = (input = {}, pitches = 0) => {
  const draft = { ...EMPTY_INFRA_DRAFT, ...input };
  const rows = INFRA_LINES.map(line => {
    const quantity = draft[line.quantity] === null ? null : line.id === 'earth'
      ? draft.trench_length_m * draft.trench_width_m * draft.trench_depth_m : draft[line.quantity];
    const rate = draft[line.rate];
    const missing = quantity === null || (quantity > 0 && rate === null);
    return { ...line, quantityKey: line.quantity, quantity, rate, missing, amount: missing ? null : quantity === 0 ? 0 : quantity * rate };
  });
  const subtotal = rows.reduce((sum, row) => sum + (row.amount || 0), 0);
  const contingency = subtotal * draft.contingency_pct / 100;
  const total = subtotal + contingency;
  return { rows, subtotal, contingency, total, perPitch: pitches > 0 ? total / pitches : null,
    missingCount: rows.filter(row => row.missing).length, hasAmounts: rows.some(row => row.quantity > 0 && row.amount !== null) };
};

export const formatInfraEuro = (amount) => amount === null ? 'Nog open' : new Intl.NumberFormat('nl-NL', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 }).format(amount);