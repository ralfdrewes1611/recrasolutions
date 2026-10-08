import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AlertTriangle, RotateCw, Trash2, X } from 'lucide-react';
import { AttractionArt } from './AttractionArt';
import { FEC_COLORS, FEC_LABELS } from './fecPlan';

export const FecFloorplan = ({ products, items, zones, width, height, pxPerM, canvasRef, selected, selectedZone,
  overlap = new Set(), zoneWarnings = new Set(), showZones = true, showGrid = true, readOnly = false,
  prefix = 'fec', onItemDown, onSelect, onRotate, onDelete, onZoneDown, onZoneResize, onZoneDelete, onCanvasClick }) => {
  const viewport = useRef(null);
  const ownRef = useRef(null);
  const [scale, setScale] = useState(1);
  const [hovered, setHovered] = useState(null);
  useEffect(() => {
    const el = viewport.current;
    const resize = () => {
      const maxHeight = window.innerWidth > 800 ? Math.max(260, window.innerHeight - (prefix === 'fec-presentation' ? 310 : 400)) : Infinity;
      setScale(Math.max(.1, Math.min((el.clientWidth - 56) / width, maxHeight / height)));
    };
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(el);
    window.addEventListener('resize', resize);
    window.addEventListener('beforeprint', resize);
    return () => { observer.disconnect(); window.removeEventListener('resize', resize); window.removeEventListener('beforeprint', resize); };
  }, [width, height, prefix]);
  useEffect(() => { setHovered(null); }, [items]);
  const hoverItem = (event, it, product) => {
    const rect = event.currentTarget.getBoundingClientRect();
    const tooltipWidth = Math.min(266, window.innerWidth - 24);
    setHovered({ it, product, width: tooltipWidth, x: Math.max(12, Math.min(window.innerWidth - tooltipWidth - 12, rect.left)), y: Math.max(12, Math.min(window.innerHeight - 164, rect.bottom + 12)) });
  };
  const keySelect = (e, it) => {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onSelect?.(it.uid); }
    if (!readOnly && e.key === 'Delete') onDelete?.(it.uid);
  };
  return <div className="fec-floorplan" ref={viewport} data-testid={`${prefix}-floorplan`}>
    <div className="fec-plan-dimension" style={{ maxWidth: width * scale, marginLeft: 'auto', marginRight: 'auto' }} data-testid={`${prefix}-plan-width`}>{(width / pxPerM).toFixed(1).replace('.', ',')} m</div>
    <div className="fec-plan-frame" style={{ width: width * scale, height: height * scale }}>
      <div className={`fec-plan-scene ${showGrid ? 'with-grid' : ''}`} ref={canvasRef || ownRef}
        style={{ width, height, transform: `scale(${scale})`, backgroundSize: `${pxPerM}px ${pxPerM}px` }}
        onClick={onCanvasClick} data-testid={`${prefix}-canvas`}>
        {showZones && zones.map(zone => <div key={zone.id} data-testid={`${prefix}-canvas-zone-${zone.id}`}
          className={`fec-plan-zone ${selectedZone === zone.id && !readOnly ? 'is-selected' : ''}`}
          style={{ left: zone.x, top: zone.y, width: zone.w, height: zone.h, '--zone-color': FEC_COLORS[zone.type] || zone.color }}
          onPointerDown={readOnly ? undefined : e => onZoneDown?.(e, zone)}>
          <span className="fec-zone-label" data-testid={`${prefix}-zone-label-${zone.id}`}>{zone.name}</span>
          {selectedZone === zone.id && !readOnly && <>
            <button className="fec-zone-delete" title="Verwijder zone" data-testid={`fec-delete-zone-${zone.id}`} onPointerDown={e => e.stopPropagation()} onClick={e => { e.stopPropagation(); onZoneDelete?.(zone.id); }}><X size={12} /></button>
            <button className="fec-zone-resize" title="Zone vergroten of verkleinen" data-testid={`fec-resize-${zone.id}`} onPointerDown={e => onZoneResize?.(e, zone)} />
          </>}
        </div>)}
        {items.map((it, i) => {
          const product = products.find(p => p.id === it.product_id);
          if (!product) return null;
          const w = (it.rotation % 180 === 90 ? it.h_m : it.w_m) * pxPerM;
          const h = (it.rotation % 180 === 90 ? it.w_m : it.h_m) * pxPerM;
          const isSelected = selected === it.uid && !readOnly;
          const problem = overlap.has(it.uid) || zoneWarnings.has(it.uid);
          return <div key={it.uid} className={`fec-plan-attraction ${isSelected ? 'is-selected' : ''} ${problem ? 'has-warning' : ''}`}
            style={{ left: it.x, top: it.y, width: w, height: h, '--attraction-color': FEC_COLORS[product.category], cursor: readOnly ? 'default' : 'grab' }}
            role="button" tabIndex={0} aria-label={`${i + 1}. ${product.name}`} aria-pressed={isSelected} data-testid={`${prefix}-placed-${it.uid}`}
            onPointerDown={readOnly ? undefined : e => { setHovered(null); onItemDown?.(e, it); }}
            onClick={e => { e.stopPropagation(); onSelect?.(it.uid); hoverItem(e, it, product); }}
            onKeyDown={e => keySelect(e, it)} onMouseEnter={e => hoverItem(e, it, product)} onMouseLeave={() => setHovered(null)}
            onFocus={e => hoverItem(e, it, product)} onBlur={() => setHovered(null)}>
            <div className="fec-art-rotation" style={{ width: it.w_m * pxPerM, height: it.h_m * pxPerM, transform: `translate(-50%, -50%) rotate(${it.rotation}deg)` }}>
              <AttractionArt product={product} className="fec-attraction-art" testId={`${prefix}-art-${it.uid}`} />
            </div>
            <span className="fec-item-number" data-testid={`${prefix}-item-number-${it.uid}`}>{String(i + 1).padStart(2, '0')}</span>
            {problem && <span className="fec-item-warning" data-testid={`${prefix}-placed-warn-${it.uid}`} title={overlap.has(it.uid) ? 'Overlap' : 'Buiten passende zone'}><AlertTriangle size={12} /></span>}
            {isSelected && <div className="fec-tile-actions">
              <button title="Draai 90°" aria-label="Draai attractie" data-testid={`fec-placed-rotate-${it.uid}`} onPointerDown={e => e.stopPropagation()} onClick={e => { e.stopPropagation(); setHovered(null); onRotate(it.uid); }}><RotateCw size={14} /></button>
              <button title="Verwijder attractie" aria-label="Verwijder attractie" data-testid={`fec-placed-delete-${it.uid}`} onPointerDown={e => e.stopPropagation()} onClick={e => { e.stopPropagation(); setHovered(null); onDelete(it.uid); }}><Trash2 size={14} /></button>
            </div>}
          </div>;
        })}
      </div>
    </div>
    <div className="fec-plan-caption" style={{ maxWidth: width * scale, marginLeft: 'auto', marginRight: 'auto' }} data-testid={`${prefix}-plan-caption`}><span>BOVENAANZICHT · {(height / pxPerM).toFixed(1).replace('.', ',')} m diep</span><span>Schematisch · geen bouwtekening</span></div>
    {hovered && createPortal(<div className="fec-map-tooltip" role="tooltip" style={{ left: hovered.x, top: hovered.y, width: hovered.width }} data-testid={`${prefix}-placed-label-${hovered.it.uid}`}>
      <span className="fec-eyebrow">{FEC_LABELS[hovered.product.category]}</span>
      <strong data-testid={`${prefix}-hover-name`}>{hovered.product.name}</strong>
      <span data-testid={`${prefix}-hover-supplier`}>{hovered.product.supplier}</span>
      <div data-testid={`${prefix}-hover-dimensions`}>{hovered.product.footprint_m2} m² · ca. {hovered.it.w_m.toFixed(1)} × {hovered.it.h_m.toFixed(1)} m</div>
      <small>Indicatieve indelingsmaat</small>
    </div>, document.body)}
  </div>;
};