import React, { useMemo, useState } from 'react';
import { AlertTriangle, ArrowUpRight, Grid2X2, Layers, MonitorPlay, Sparkles } from 'lucide-react';
import { FecFloorplan } from './FecFloorplan';
import { createExamplePlan, FEC_COLORS, FEC_LABELS } from './fecPlan';

export const FecStudioStage = ({ project, products, items, canvasProps, onExample, onBrowse, onPresent, used, remaining }) => {
  const [showZones, setShowZones] = useState(true);
  const [showGrid, setShowGrid] = useState(true);
  const [showExample, setShowExample] = useState(true);
  const example = useMemo(() => createExamplePlan(products), [products]);
  const preview = showExample && !items.length && !project.zones.length && example.items.length > 0;
  const activeItems = preview ? example.items : items;
  const categories = [...new Set(activeItems.map(it => products.find(p => p.id === it.product_id)?.category).filter(Boolean))];
  return <main className="fec-studio-stage" data-testid="fec-studio-stage">
    <div className="fec-stage-heading"><div><span className="fec-eyebrow">ONTWERPSTUDIO / BOVENAANZICHT</span><h1 data-testid="fec-project-title">{project.name || 'Mijn FEC-concept'}</h1><p data-testid="fec-project-subtitle">{project.total_area_m2.toLocaleString('nl-NL')} m² <span>·</span> {project.ceiling_height_m} m vrije hoogte <span>·</span> {project.address || 'Locatie nog te bepalen'}</p></div><button className="fec-present-primary" disabled={!items.length} onClick={onPresent} data-testid="fec-presentation-mode-btn"><MonitorPlay size={17} /><span>Presenteer concept</span><ArrowUpRight size={15} /></button></div>
    <div className="fec-map-toolbar"><div className="fec-map-status"><span className="fec-live-dot" /><span data-testid="fec-map-status">{preview ? 'VOORBEELDINDELING · 500 M²' : 'JOUW PLATTEGROND'}</span></div><div className="fec-map-toggles">{preview && <button onClick={onExample} data-testid="fec-quick-load-example" className="fec-example-quick"><Sparkles size={14} /><span>Gebruik voorbeeld</span></button>}<button title="Zones tonen of verbergen" aria-label="Zones tonen of verbergen" aria-pressed={showZones} onClick={() => setShowZones(v => !v)} data-testid="fec-toggle-zones"><Layers size={16} /><span>Zones</span></button><button title="Raster tonen of verbergen" aria-label="Raster tonen of verbergen" aria-pressed={showGrid} onClick={() => setShowGrid(v => !v)} data-testid="fec-toggle-grid"><Grid2X2 size={16} /></button></div></div>
    <div className="fec-map-workspace">
      <FecFloorplan {...canvasProps} products={products} items={activeItems} zones={preview ? example.zones : project.zones} showZones={showZones} showGrid={showGrid}
        {...(preview ? { width: 700, height: 450, pxPerM: Math.sqrt(630), readOnly: true, prefix: 'fec-example', canvasRef: undefined, onSelect: undefined, selected: null, selectedZone: null } : {})} />
      {!activeItems.length && !project.zones.length && <div className="fec-empty-plan" data-testid="fec-empty-plan"><h2>Een nieuw begin.</h2><button onClick={onBrowse} data-testid="fec-empty-browse">Kies je eerste attractie <ArrowUpRight size={15} /></button></div>}
      <div className="fec-plan-legend" data-testid="fec-plan-legend">{categories.map(cat => <span key={cat}><i style={{ background: FEC_COLORS[cat] }} />{FEC_LABELS[cat]}</span>)}</div>
      {preview && <div className="fec-example-strip" data-testid="fec-example-banner"><div><span className="fec-eyebrow">VOORBEELDCONCEPT · NOG NIET TOEGEVOEGD</span><strong>Family Social Club</strong><p>Spelen, samenkomen en samen beleven.</p></div><div><button className="fec-use-example" onClick={onExample} data-testid="fec-load-example"><Sparkles size={15} /> Gebruik deze indeling</button><button className="fec-text-button" onClick={() => { setShowExample(false); onBrowse(); }} data-testid="fec-start-empty">Liever leeg beginnen <ArrowUpRight size={13} /></button></div></div>}
      {!preview && <div className="fec-map-bottom"><span data-testid="fec-placed-count">{items.length} attracties</span><span data-testid="fec-occupied-m2">{Math.round(used)} m² ingericht</span><span data-testid="fec-free-m2">{Math.max(0, Math.round(remaining))} m² overig</span>{canvasProps.overlap.size > 0 && <span className="fec-warning" data-testid="fec-overlap-warning"><AlertTriangle size={13} />{canvasProps.overlap.size} overlappend</span>}{canvasProps.zoneWarnings.size > 0 && <span className="fec-warning" data-testid="fec-zone-warning"><AlertTriangle size={13} />{canvasProps.zoneWarnings.size} buiten zone</span>}</div>}
    </div>
  </main>;
};