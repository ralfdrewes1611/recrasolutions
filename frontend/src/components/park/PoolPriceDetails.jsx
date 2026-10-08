import React from 'react';
import { formatPoolPrice, POOL_SITE_FIELDS } from './poolPricing';

export const PoolPriceHeadline=({pool})=><div className="pb-pool-price-headline" data-testid="pb-pool-price-headline">
  <strong data-testid="pb-pool-from-price">{formatPoolPrice(pool)?`Vanaf ${formatPoolPrice(pool)}`:'Vanafprijs nog te bevestigen'}</strong>
  <span data-testid="pb-pool-price-inclusions">Inclusief techniek</span>
  <span data-testid="pb-pool-price-exclusions">Exclusief graafwerkzaamheden en grondafvoer</span>
  <small data-testid="pb-pool-price-vat">Btw-status nog te bevestigen</small>
</div>;

export const PoolPriceDetails=({pool:p,locked,onChange})=><section className="pb-pool-pricing" data-testid="pb-pool-pricing">
  <h3>Prijs & locatie</h3>
  <dl><dt>Vanafprijs pakket</dt><dd data-testid="pb-pool-base-price">{formatPoolPrice(p)||'Nog te bevestigen'}</dd>
    <dt>Techniek</dt><dd data-testid="pb-pool-technology">Inbegrepen</dd>
    <dt>Graafwerk</dt><dd data-testid="pb-pool-excavation">Niet inbegrepen</dd>
    <dt>Grondafvoer</dt><dd data-testid="pb-pool-soil-removal">Niet inbegrepen</dd>
    <dt>Btw</dt><dd data-testid="pb-pool-vat-status">Nog te bevestigen</dd>
    <dt>{p.country==='NL'?'Landbasis':'Eventuele techniektoeslag'}</dt><dd data-testid="pb-pool-surcharge">{p.country==='NL'?'Nederland · referentie':'Op aanvraag'}</dd>
    <dt>Locatie / ondergrond</dt><dd data-testid="pb-pool-site-surcharge">Op aanvraag</dd>
    <dt>Definitieve projectprijs</dt><dd data-testid="pb-pool-total">Nog niet berekend</dd>
  </dl>
  {POOL_SITE_FIELDS.map(field=><label key={field.key}>{field.label}<select value={p[field.key]||'unknown'} disabled={locked} onChange={e=>onChange({[field.key]:e.target.value})} data-testid={`pb-pool-${field.key.replaceAll('_','-')}`}>{Object.entries(field.options).map(([value,label])=><option key={value} value={value}>{label}</option>)}</select></label>)}
  <p data-testid="pb-pool-site-pricing-note">Locatiegegevens worden meegenomen in de aanvraag. Zonder bevestigde tarieven wordt geen toeslag of definitieve projectprijs berekend; onbekende werkzaamheden zijn niet gratis.</p>
  {p.ground_type&&p.ground_type!=='unknown'&&<p data-testid="pb-pool-ground-review">Grondopbouw en benodigde fundering/grondverbetering op locatie te beoordelen. Graafwerk en grondafvoer vallen buiten de vanafprijs.</p>}
  {p.groundwater==='high'&&<p data-testid="pb-pool-groundwater-review">Eventuele bemaling en uitvoeringsmaatregelen nader te beoordelen en te offreren.</p>}
  {p.site_access==='restricted'&&<p data-testid="pb-pool-access-review">Benodigde machines, hijsmiddelen en logistiek nader te bepalen.</p>}
  <p data-testid="pb-pool-installation-scope">Samenstelling, capaciteit, plaatsing, leidingen en aansluitingen door TVR te bevestigen. De vanafprijs is geen definitieve offerte of bevestiging van veiligheids- en toezichtvoorwaarden.</p>
</section>;