import React from 'react';
import { AlertTriangle, X } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '../ui/dialog';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import { InfraBenchmarks } from './InfraBenchmarks';
import { EMPTY_INFRA_DRAFT, calculateInfraEstimate, formatInfraEuro } from './infraEstimate';
import './infra-budget.css';

export const InfraBudgetDialog = ({ project, setProject, onClose }) => {
  const draft = { ...EMPTY_INFRA_DRAFT, ...(project.infra_estimate || {}) };
  const pitches = (project.num_spots || 0) + (project.num_large_spots || 0);
  const budget = calculateInfraEstimate(draft, pitches);
  const change = (key, raw, max = 1000000, min = 0) => {
    const value = raw === '' ? null : Number(raw);
    if (value !== null && (!Number.isFinite(value) || value < min || value > max)) return;
    setProject(prev => ({ ...prev, infra_estimate: { ...EMPTY_INFRA_DRAFT, ...(prev.infra_estimate || {}), [key]: value } }));
  };
  const dimension = (key, label, max, min) => <div key={key}><Label htmlFor={`infra-${key}`}>{label}</Label><Input id={`infra-${key}`} type="number" step="0.1" min={min} max={max} value={draft[key] ?? ''}
    onChange={e => { if (e.target.value !== '' || key === 'trench_length_m') change(key, e.target.value, max, min); }} data-testid={`infra-${key}`} /></div>;
  return <Dialog open onOpenChange={v => { if (!v) onClose(); }}><DialogContent className="infra-budget-dialog" data-testid="infra-budget-dialog">
    <header className="infra-budget-heading"><div><span>TERREIN / INFRASTRUCTUUR</span><DialogTitle>Infra-werkraming</DialogTitle><DialogDescription>Eigen hoeveelheden en tarieven, los van je productofferte.</DialogDescription></div><button type="button" onClick={onClose} aria-label="Sluit infra-raming" data-testid="infra-budget-close"><X size={20} /></button></header>
    <div className="infra-budget-body">
      <p className="infra-budget-notice" role="note" data-testid="infra-budget-notice"><AlertTriangle size={17} /><span>Voorbereidende raming, geen offerte. Grondwerk gaat per m³; water, kabels en riool per strekkende meter. Alle eigen tarieven hieronder zijn excl. btw.</span></p>
      <section className="infra-trench"><h3>Gedeelde sleuf</h3><div className="infra-dimensions">{dimension('trench_length_m', 'Lengte (m)', 100000, 0)}{dimension('trench_width_m', 'Breedte (m)', 20, 0.1)}{dimension('trench_depth_m', 'Diepte (m)', 20, 0.1)}</div><div className="infra-volume" data-testid="infra-trench-volume">{budget.rows[0].quantity === null ? 'Volume nog te bepalen' : `${budget.rows[0].quantity.toLocaleString('nl-NL', { maximumFractionDigits: 2 })} m³ grondwerk`}<small>Lengte × breedte × diepte. Breedte en diepte zijn aanpasbare rekenaannames, geen aanlegvoorschrift.</small></div></section>
      <section className="infra-cost-lines" aria-label="Raming per onderdeel">
        {budget.rows.map(row => <div className="infra-cost-line" key={row.id} data-testid={`infra-line-${row.id}`}><div className="infra-line-name"><h3>{row.label}</h3><p>{row.note}</p></div><div><Label htmlFor={`infra-quantity-${row.id}`}>Hoeveelheid ({row.unit})</Label><Input id={`infra-quantity-${row.id}`} type="number" step="0.1" min="0" max="100000" disabled={row.id === 'earth'} value={row.quantity === null ? '' : Math.round(row.quantity * 100) / 100} placeholder="Nog te meten" onChange={e => change(row.quantityKey, e.target.value, 100000)} data-testid={`infra-quantity-${row.id}`} /></div><div><Label htmlFor={`infra-rate-${row.id}`}>Tarief (€/{row.unit})</Label><Input id={`infra-rate-${row.id}`} type="number" step="0.01" min="0" max="1000000" placeholder="Eigen aanname" value={row.rate ?? ''} onChange={e => change(row.id === 'earth' ? 'earth_rate_eur' : `${row.id}_rate_eur`, e.target.value)} data-testid={`infra-rate-${row.id}`} /></div><strong data-testid={`infra-amount-${row.id}`} className={row.missing ? 'infra-open' : ''}>{formatInfraEuro(row.amount)}</strong></div>)}
      </section>
      <div className="infra-budget-totals"><div><Label htmlFor="infra-contingency">Eigen reserve (%)</Label><Input id="infra-contingency" type="number" min="0" max="100" value={draft.contingency_pct} onChange={e => change('contingency_pct', e.target.value === '' ? '0' : e.target.value, 100)} data-testid="infra-contingency" /><small data-testid="infra-contingency-amount">{formatInfraEuro(budget.contingency)} reserve</small></div><div><span>Subtotaal ingevulde posten + reserve</span><strong data-testid="infra-budget-total">{budget.hasAmounts ? formatInfraEuro(budget.total) : 'Nog te ramen'}</strong><small data-testid="infra-budget-per-pitch">{budget.hasAmounts && budget.perPitch !== null ? `${formatInfraEuro(budget.perPitch)} per plaats · ${pitches} plaatsen · excl. btw` : 'Exclusief btw'}</small><p data-testid="infra-budget-completeness">{budget.missingCount ? `${budget.missingCount} onderdelen nog open; dit is geen volledig infrabudget.` : 'Werkraming van de vier ingevulde onderdelen; overige projectkosten zijn niet inbegrepen.'}</p></div></div>
      <p className="infra-budget-exclusions" data-testid="infra-budget-exclusions">Niet inbegrepen: hoofdaansluitingen en netverzwaring, verdeelkasten/servicezuilen, pompen en inspectieputten, drainage, wegverharding, bodemonderzoek, bemaling, vervuilde grond, ontwerp en vergunningen. Een gecombineerd tracé vereist technische afstemming; graafwerk niet dubbel begroten.</p>
      <InfraBenchmarks />
      <footer className="infra-budget-footer" data-testid="infra-budget-save-note">Deze aannames worden bewaard via ‘Opslaan’ bij je project. Ze worden niet opgeteld bij de productofferte of leaseberekening.</footer>
    </div>
  </DialogContent></Dialog>;
};