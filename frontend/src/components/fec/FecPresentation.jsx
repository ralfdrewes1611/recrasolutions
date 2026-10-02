import React, { useState } from 'react';
import { ArrowLeft, Layers, Printer, TrendingUp } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '../ui/dialog';
import { FecFloorplan } from './FecFloorplan';
import { FecFinancials } from './FecConceptSummary';
import { FEC_COLORS, FEC_LABELS } from './fecPlan';

export const FecPresentation = ({ onClose, project, products, items, report, width, height, pxPerM, overlap, zoneWarnings }) => {
  const [zonesVisible, setZonesVisible] = useState(true);
  const [financesVisible, setFinancesVisible] = useState(true);
  const categories = [...new Set(items.map(it => products.find(p => p.id === it.product_id)?.category).filter(Boolean))];
  const audience = { families: 'Families met kinderen', teens: 'Tieners & jongvolwassenen', all_ages: 'Alle leeftijden', corporate: 'Zakelijk & teambuilding' }[project.target_audience];
  return <Dialog open onOpenChange={open => { if (!open) onClose(); }}><DialogContent className="fec-presentation-dialog" data-testid="fec-presentation-modal">
    <DialogDescription className="sr-only">Klantpresentatie van de huidige FEC-indeling en indicatieve businesscase.</DialogDescription>
    <nav className="fec-presentation-controls" aria-label="Presentatieopties">
      <button onClick={onClose} data-testid="fec-presentation-close"><ArrowLeft size={16} /> Terug naar ontwerp</button>
      <div><button aria-pressed={zonesVisible} onClick={() => setZonesVisible(v => !v)} data-testid="fec-presentation-zones"><Layers size={16} /> Zones</button><button aria-pressed={financesVisible} onClick={() => setFinancesVisible(v => !v)} data-testid="fec-presentation-financials"><TrendingUp size={16} /> Businesscase</button><button onClick={() => window.print()} className="fec-print-button" data-testid="fec-presentation-print"><Printer size={16} /> Afdrukken / PDF</button></div>
    </nav>
    <div className="fec-presentation-sheet">
      <header className="fec-presentation-header"><div><span className="fec-eyebrow">FAMILY ENTERTAINMENT CONCEPT</span><DialogTitle data-testid="fec-presentation-title">{project.name || 'Mijn FEC-concept'}</DialogTitle><p data-testid="fec-presentation-location">{project.address || 'Locatie nog te bepalen'} <span>·</span> {audience}</p></div><img src="/recra-logo.png" alt="RECRA Connect" /></header>
      <div className="fec-presentation-facts" data-testid="fec-presentation-facts"><span><b>{project.total_area_m2.toLocaleString('nl-NL')}</b> m² totaal</span><span><b>{items.length}</b> attracties</span><span><b>{project.ceiling_height_m}</b> m vrije hoogte</span><span className="fec-concept-status">CONCEPTONTWERP</span></div>
      <div className={`fec-presentation-layout ${financesVisible ? '' : 'without-finances'}`}>
        <section className="fec-presentation-plan"><FecFloorplan products={products} items={items} zones={project.zones} width={width} height={height} pxPerM={pxPerM} showGrid={false} showZones={zonesVisible} readOnly prefix="fec-presentation" overlap={overlap} zoneWarnings={zoneWarnings} />
          <div className="fec-plan-legend" data-testid="fec-presentation-legend">{categories.map(cat => <span key={cat}><i style={{ background: FEC_COLORS[cat] }} />{FEC_LABELS[cat]}</span>)}</div>
          {(overlap.size > 0 || zoneWarnings.size > 0) && <p className="fec-plan-caution" data-testid="fec-presentation-warning">Indeling nog af te stemmen: {overlap.size} attracties overlappen; {zoneWarnings.size} staan buiten hun passende zone.</p>}
        </section>
        {financesVisible && <aside className="fec-presentation-businesscase"><FecFinancials report={report} prefix="fec-presentation" /><div className="fec-presentation-basis" data-testid="fec-presentation-basis"><span className="fec-eyebrow">UITGANGSPUNTEN</span><p>{project.operating_hours} uur per dag · {project.operating_days} dagen per maand</p><p>Bezetting en exploitatiekosten volgens de ingestelde aannames.</p></div></aside>}
      </div>
      <div className="fec-presentation-schedule" data-testid="fec-presentation-schedule">{items.map((it, i) => { const p = products.find(p => p.id === it.product_id); return p && <div key={it.uid} data-testid={`fec-presentation-schedule-${it.uid}`}><b>{String(i + 1).padStart(2, '0')}</b><span>{p.name}<small>{p.supplier} · {p.footprint_m2} m²</small></span></div>; })}</div>
      <footer className="fec-presentation-footer" data-testid="fec-presentation-disclaimer"><span>RECRA CONNECT / CONCEPTSTUDIE</span><p>Schematische bovenaanzichten. Indelingsmaten zijn afgeleid van productoppervlakten. Techniek, looproutes en veiligheidsafstanden afstemmen met leveranciers; geen uitvoeringsplan.</p></footer>
    </div>
  </DialogContent></Dialog>;
};