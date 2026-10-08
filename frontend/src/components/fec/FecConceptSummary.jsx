import React from 'react';
import { ArrowUpRight, RotateCw, Trash2 } from 'lucide-react';
import { AttractionArt } from './AttractionArt';
import { euros, FEC_COLORS } from './fecPlan';

export const FecFinancials = ({ report, prefix = 'fec-live', showNote = true }) => <div className="fec-financials" data-testid={`${prefix}-financials`}>
  <div className="fec-financial-heading"><span className="fec-eyebrow">{report?.financials_complete===false?'BEKENDE SUBTOTALEN':'INDICATIEVE BUSINESSCASE'}</span><span className="fec-live-dot" /></div>
  {report?.financials_complete===false&&<p role="alert" data-testid={`${prefix}-incomplete`}>Onvolledig: prijs en omzet op aanvraag voor {report.unpriced_products.join(', ')}. Onbekende bedragen zijn niet nul.</p>}
  <dl>
    <div><dt>Investering incl. installatie</dt><dd data-testid={`${prefix}-investment`}>{euros(report?.total_investment)}</dd></div>
    <div><dt>Omzet per maand</dt><dd data-testid={`${prefix}-revenue`}>{euros(report?.total_monthly_revenue)}</dd></div>
    <div className="fec-net-result"><dt>Operationeel resultaat / mnd</dt><dd className={report?.net_operating_monthly < 0 ? 'is-negative' : ''} data-testid={`${prefix}-net`}>{report?.financials_complete===false?'Onbekend':euros(report?.net_operating_monthly)}</dd></div>
    <div className="fec-payback-row"><dt>Terugverdientijd op resultaat</dt><dd data-testid={`${prefix}-payback`}>{report?.financials_complete===false?'Onbekend':report ? report.payback_months >= 999 ? 'Niet rendabel' : `${report.payback_months.toLocaleString('nl-NL')} mnd` : '—'}</dd></div>
  </dl>
  {showNote && <p data-testid={`${prefix}-assumptions`}>{report ? `${report.occupancy_pct}% bezetting · ${euros(report.total_opex_monthly)} kosten/mnd. Exclusief financiering en belasting; geen rendementsbelofte.` : 'Nog geen berekening. Plaats attracties voor je businesscase.'}</p>}
</div>;

export const FecConceptSummary = ({ report, items, products, selected, onSelect, onDetail, onRotate, onDelete, onBusinesscase, area }) => {
  const item = items.find(i => i.uid === selected);
  const product = products.find(p => p.id === item?.product_id);
  const used = items.reduce((s, i) => s + i.w_m * i.h_m, 0);
  return <aside className="fec-concept-sidebar" data-testid="fec-concept-sidebar">
    <div className="fec-summary-heading"><h2>Het concept</h2><span data-testid="fec-summary-count">{items.length} attracties</span></div>
    {product && <section className="fec-selection-detail" data-testid="fec-selection-detail"><div className="fec-selection-art"><AttractionArt product={product} /></div><span className="fec-eyebrow">GESELECTEERD</span><h3 data-testid="fec-selection-name">{product.name}</h3><p data-testid="fec-selection-size">{product.supplier} · {product.footprint_m2} m²</p><div className="fec-selection-actions"><button onClick={() => onDetail(product)} data-testid="fec-selection-details">Productdetails <ArrowUpRight size={14} /></button><button title="Draai attractie" onClick={() => onRotate(item.uid)} data-testid="fec-selection-rotate"><RotateCw size={16} /></button><button title="Verwijder attractie" onClick={() => onDelete(item.uid)} data-testid="fec-selection-delete"><Trash2 size={16} /></button></div></section>}
    <FecFinancials report={report} />
    <button className="fec-summary-link" onClick={onBusinesscase} data-testid="fec-summary-businesscase">Bekijk aannames & kosten <ArrowUpRight size={15} /></button>
    <div className="fec-space-summary"><div><span>Ruimtegebruik</span><b data-testid="fec-space-percentage">{Math.round(used / area * 100)}%</b></div><div className="fec-space-track"><i style={{ width: `${Math.min(100, used / area * 100)}%` }} /></div><small data-testid="fec-space-used">{Math.round(used)} m² attracties · {Math.max(0, Math.round(area - used))} m² overig</small></div>
    <div className="fec-concept-list"><span className="fec-eyebrow">IN JE CONCEPT</span>{items.length === 0 && <p className="fec-muted" data-testid="fec-concept-empty">Je concept is nog leeg.</p>}{items.map((it, i) => { const p = products.find(p => p.id === it.product_id); return p && <button key={it.uid} className={selected === it.uid ? 'is-active' : ''} onClick={() => onSelect(it.uid)} data-testid={`fec-concept-item-${it.uid}`}><span style={{ color: FEC_COLORS[p.category] }}>{String(i + 1).padStart(2, '0')}</span><span>{p.name}</span><small>{p.footprint_m2} m²</small></button>; })}</div>
  </aside>;
};