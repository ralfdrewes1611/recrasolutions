export const formatPoolPrice=pool=>Number.isFinite(pool?.base_price_eur)&&pool.base_price_eur>0
  ?new Intl.NumberFormat('nl-NL',{style:'currency',currency:'EUR',maximumFractionDigits:0}).format(pool.base_price_eur):null;
export const POOL_SITE_FIELDS=[
  {key:'ground_type',label:'Ondergrond',options:{unknown:'Nog te bepalen',sand:'Zand',clay:'Klei / leem',peat:'Veen / slappe grond',rock:'Rots',mixed:'Gemengd / anders'}},
  {key:'groundwater',label:'Grondwater',options:{unknown:'Nog te onderzoeken',low:'Laag (opgegeven)',high:'Hoog (opgegeven)'}},
  {key:'site_access',label:'Bereikbaarheid locatie',options:{unknown:'Nog te beoordelen',standard:'Vrij toegankelijk',restricted:'Beperkt toegankelijk'}},
];
export const poolSiteSummary=pool=>POOL_SITE_FIELDS.map(f=>`${f.label}: ${f.options[pool[f.key]||'unknown']||f.options.unknown}`).join('; ');
export const poolPriceQuote=pool=>`${formatPoolPrice(pool)?`vanafprijs ${formatPoolPrice(pool)}`:'vanafprijs nog te bevestigen'} inclusief techniek; exclusief graafwerkzaamheden en grondafvoer; btw-status nog te bevestigen; ${poolSiteSummary(pool)}; eventuele locatie-/ondergrondtoeslagen op aanvraag; definitieve projectprijs nog niet berekend`;

// Enrich a still-open pre-pricing draft from the real catalog, without changing its geometry.
export const withCurrentPoolPrices=(project,palette)=>{
  const byKey=new Map(Object.values(palette).flat().filter(p=>p.pool).map(p=>[p.key,p.pool]));
  let changed=false;
  const elements=project.elements.map(e=>{
    const reference=byKey.get(e.type_key);
    if(!e.pool||e.pool.base_price_eur!=null||!reference)return e;
    changed=true;return {...e,pricing_status:'starting_price',pool:{...e.pool,base_price_eur:reference.base_price_eur,price_source:reference.price_source,price_type:reference.price_type,vat_status:reference.vat_status,excavation_included:false,soil_removal_included:false}};
  });
  return changed?{...project,elements}:project;
};