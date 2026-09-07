import React, { useState } from 'react';
import axios from 'axios';
import { toast } from 'sonner';
import {
  ArrowLeft, ChevronRight, ChevronLeft, Building2, MapPin, TrendingUp,
  FileText, Loader2, Sparkles, AlertTriangle, CheckCircle2, Trophy,
  Download, Euro, Calendar, Users, Star, Award, Quote,
} from 'lucide-react';
import { Button } from './components/ui/button';
import { Input } from './components/ui/input';
import { Label } from './components/ui/label';
import { Textarea } from './components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './components/ui/select';
import { LocationMap } from './LocationMap';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const STEPS = [
  { id: 1, title: 'Object', icon: Building2 },
  { id: 2, title: 'Financieel', icon: Euro },
  { id: 3, title: 'Voorzieningen', icon: Star },
  { id: 4, title: 'Rapport', icon: FileText },
];

const EMPTY_OBJ = {
  name: '',
  address: '',
  province: '',
  type: 'camping',
  total_area_ha: 5,
  num_units: 80,
  pct_unit_rental: 60,
  year_last_renovation: 2010,
  current_state: 'matig',
  asking_price: 1500000,
  yearly_revenue: 450000,
  yearly_costs: 280000,
  occupancy_pct: 55,
  seasonality: 'voorjaar-najaar',
  has_horeca: false,
  has_pool: false,
  has_wellness: false,
  usps: [],
  issues: [],
  nearby_attractions: '',
};

export default function AcquisitionWizard({ onBack, onOpenPartner, prefillObj, onRekreation }) {
  const [step, setStep] = useState(1);
  const [obj, setObj] = useState(prefillObj ? { ...EMPTY_OBJ, ...prefillObj } : EMPTY_OBJ);
  const [perspective, setPerspective] = useState('buyer');
  const [analysis, setAnalysis] = useState(null);
  const [loading, setLoading] = useState(false);
  const [uspInput, setUspInput] = useState('');
  const [issueInput, setIssueInput] = useState('');

  const update = (patch) => setObj({ ...obj, ...patch });

  const addUsp = () => { if (uspInput.trim()) { update({ usps: [...obj.usps, uspInput.trim()] }); setUspInput(''); } };
  const addIssue = () => { if (issueInput.trim()) { update({ issues: [...obj.issues, issueInput.trim()] }); setIssueInput(''); } };

  async function runAnalysis() {
    if (!obj.name) { toast.error('Vul minimaal een naam in'); return; }
    setLoading(true);
    try {
      const r = await axios.post(`${API}/acquisition/analyze`, { obj, perspective });
      setAnalysis(r.data);
      setStep(4);
    } catch (e) {
      toast.error('Analyse mislukt: ' + (e.response?.data?.detail || e.message));
    } finally {
      setLoading(false);
    }
  }

  async function downloadPdf() {
    const w = window.open('', '_blank');
    if (!w) {
      toast.error('Popup-blocker actief - sta popups toe voor deze site');
      return;
    }
    w.document.write('<!DOCTYPE html><html><body style="font-family:sans-serif;padding:40px;color:#555;">Rapport wordt gegenereerd…</body></html>');
    try {
      const r = await axios.post(`${API}/acquisition/pdf`, { analysis });
      const blob = new Blob([r.data.html], { type: 'text/html' });
      const url = URL.createObjectURL(blob);
      w.location.href = url;
      setTimeout(() => { try { w.focus(); w.print(); } catch { /* ignore */ } }, 1200);
      setTimeout(() => URL.revokeObjectURL(url), 60000);
    } catch (e) {
      try { w.close(); } catch { /* ignore */ }
      toast.error('PDF mislukt: ' + (e.response?.data?.detail || e.message));
    }
  }

  return (
    <div className="min-h-screen bg-[#FDF9ED]" data-testid="acquisition-wizard">
      <header className="bg-[#244628] text-white px-6 py-4 sticky top-0 z-30 shadow-md">
        <div className="max-w-6xl mx-auto flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button onClick={onBack} className="p-2 hover:bg-white/10 rounded-lg" data-testid="acquisition-back">
              <ArrowLeft size={18} />
            </button>
            <div className="flex items-center gap-2">
              <Building2 size={20} className="text-[#fbbf24]" />
              <div>
                <h1 className="text-base font-bold">Acquisitie &amp; Potentie</h1>
                <p className="text-[10px] text-white/70 tracking-wide">RECRA × ACSI Broker Services</p>
              </div>
            </div>
          </div>
          <div className="hidden md:flex items-center gap-2">
            {STEPS.map(s => {
              const Icon = s.icon;
              const active = step === s.id;
              const done = step > s.id;
              return (
                <div key={s.id} className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-xs ${active ? 'bg-[#fbbf24] text-[#244628] font-semibold' : done ? 'bg-white/20 text-white' : 'bg-white/5 text-white/50'}`}>
                  <Icon size={14} /> {s.title}
                </div>
              );
            })}
          </div>
        </div>
      </header>

      <div className="max-w-4xl mx-auto p-6">
        {/* Step 1 - Object */}
        {step === 1 && (
          <div data-testid="acq-step-1">
            <SectionHeader number="01" title="Object" subtitle="Basisgegevens van de camping/het park" />
            <div className="bg-white rounded-2xl p-6 border border-[#e5e2d9] space-y-4">
              <Row>
                <Field label="Naam *"><Input value={obj.name} onChange={e => update({ name: e.target.value })} placeholder="Camping De Veluwe" data-testid="acq-name" /></Field>
                <Field label="Adres"><Input value={obj.address} onChange={e => update({ address: e.target.value })} placeholder="Apeldoornseweg 12, Beekbergen" data-testid="acq-address" /></Field>
              </Row>
              <LocationMap address={obj.address} height={200} testId="acq-location-map" />
              <Row>
                <Field label="Provincie"><Input value={obj.province} onChange={e => update({ province: e.target.value })} placeholder="Gelderland" /></Field>
                <Field label="Type">
                  <Select value={obj.type} onValueChange={v => update({ type: v })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="camping">Camping</SelectItem>
                      <SelectItem value="vakantiepark">Vakantiepark</SelectItem>
                      <SelectItem value="glamping">Glamping</SelectItem>
                      <SelectItem value="mixed">Mixed</SelectItem>
                    </SelectContent>
                  </Select>
                </Field>
              </Row>
              <Row>
                <Field label="Oppervlakte (ha)"><Input type="number" step="0.1" value={obj.total_area_ha} onChange={e => update({ total_area_ha: Number(e.target.value) })} /></Field>
                <Field label="Aantal units/plekken"><Input type="number" value={obj.num_units} onChange={e => update({ num_units: Number(e.target.value) })} /></Field>
              </Row>
              <Row>
                <Field label="Jaar laatste renovatie"><Input type="number" value={obj.year_last_renovation} onChange={e => update({ year_last_renovation: Number(e.target.value) })} /></Field>
                <Field label="Huidige staat">
                  <Select value={obj.current_state} onValueChange={v => update({ current_state: v })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="slecht">Slecht</SelectItem>
                      <SelectItem value="matig">Matig</SelectItem>
                      <SelectItem value="goed">Goed</SelectItem>
                      <SelectItem value="uitstekend">Uitstekend</SelectItem>
                    </SelectContent>
                  </Select>
                </Field>
              </Row>
              <Field label="Nabije attracties / context">
                <Textarea rows={2} value={obj.nearby_attractions} onChange={e => update({ nearby_attractions: e.target.value })} placeholder="Bv. Hoge Veluwe op 5km, Apenheul op 15km..." />
              </Field>
              <Field label="Perspectief rapport">
                <Select value={perspective} onValueChange={setPerspective}>
                  <SelectTrigger data-testid="acq-perspective"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="buyer">Koper - due diligence focus</SelectItem>
                    <SelectItem value="seller">Verkoper / Broker - potentie pitch</SelectItem>
                  </SelectContent>
                </Select>
              </Field>
            </div>
            <div className="flex justify-end mt-6">
              <Button onClick={() => setStep(2)} className="bg-[#244628] text-white" data-testid="acq-next-1">
                Volgende <ChevronRight size={16} className="ml-1" />
              </Button>
            </div>
          </div>
        )}

        {/* Step 2 - Financieel */}
        {step === 2 && (
          <div data-testid="acq-step-2">
            <SectionHeader number="02" title="Financieel" subtitle="Vraagprijs, omzet, kosten en bezetting" />
            <div className="bg-white rounded-2xl p-6 border border-[#e5e2d9] space-y-4">
              <Row>
                <Field label="Vraagprijs (€)"><Input type="number" value={obj.asking_price} onChange={e => update({ asking_price: Number(e.target.value) })} data-testid="acq-asking" /></Field>
                <Field label="% Verhuur (rest = jaarplaats/verkoop)"><Input type="number" value={obj.pct_unit_rental} onChange={e => update({ pct_unit_rental: Number(e.target.value) })} /></Field>
              </Row>
              <Row>
                <Field label="Jaaromzet (€)"><Input type="number" value={obj.yearly_revenue} onChange={e => update({ yearly_revenue: Number(e.target.value) })} data-testid="acq-revenue" /></Field>
                <Field label="Jaarkosten (€)"><Input type="number" value={obj.yearly_costs} onChange={e => update({ yearly_costs: Number(e.target.value) })} /></Field>
              </Row>
              <Row>
                <Field label="Bezettings­percentage (%)"><Input type="number" value={obj.occupancy_pct} onChange={e => update({ occupancy_pct: Number(e.target.value) })} /></Field>
                <Field label="Seizoenspatroon">
                  <Select value={obj.seasonality} onValueChange={v => update({ seasonality: v })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="zomerseizoen">Alleen zomer</SelectItem>
                      <SelectItem value="voorjaar-najaar">Voorjaar t/m najaar</SelectItem>
                      <SelectItem value="heel jaar">Heel jaar</SelectItem>
                    </SelectContent>
                  </Select>
                </Field>
              </Row>

              <div className="grid grid-cols-2 gap-2 pt-2 border-t border-[#e5e2d9]">
                <div className="text-xs">
                  <div className="text-[#777]">Bruto marge</div>
                  <div className="font-bold text-[#244628]">€ {(obj.yearly_revenue - obj.yearly_costs).toLocaleString('nl-NL')}</div>
                </div>
                <div className="text-xs">
                  <div className="text-[#777]">Bruto marge %</div>
                  <div className="font-bold text-[#244628]">{obj.yearly_revenue > 0 ? ((obj.yearly_revenue - obj.yearly_costs) / obj.yearly_revenue * 100).toFixed(0) : 0}%</div>
                </div>
              </div>
            </div>
            <div className="flex justify-between mt-6">
              <Button variant="outline" onClick={() => setStep(1)}><ChevronLeft size={16} className="mr-1" /> Terug</Button>
              <Button onClick={() => setStep(3)} className="bg-[#244628] text-white" data-testid="acq-next-2">
                Volgende <ChevronRight size={16} className="ml-1" />
              </Button>
            </div>
          </div>
        )}

        {/* Step 3 - Voorzieningen + USPs/Issues */}
        {step === 3 && (
          <div data-testid="acq-step-3">
            <SectionHeader number="03" title="Voorzieningen & Context" subtitle="Wat is er nu aanwezig, USPs en issues" />
            <div className="bg-white rounded-2xl p-6 border border-[#e5e2d9] space-y-5">
              <div>
                <Label className="text-xs">Aanwezige voorzieningen</Label>
                <div className="flex flex-wrap gap-3 mt-2">
                  {[
                    { key: 'has_horeca', label: 'Horeca / restaurant' },
                    { key: 'has_pool', label: 'Zwembad' },
                    { key: 'has_wellness', label: 'Wellness / spa' },
                  ].map(c => (
                    <label key={c.key} className={`flex items-center gap-2 px-4 py-2 rounded-xl border cursor-pointer transition-colors ${obj[c.key] ? 'bg-[#244628] text-white border-[#244628]' : 'bg-white border-[#e5e2d9] text-[#244628]'}`}>
                      <input type="checkbox" checked={obj[c.key]} onChange={e => update({ [c.key]: e.target.checked })} className="hidden" />
                      {obj[c.key] ? <CheckCircle2 size={14} /> : <span className="w-3.5 h-3.5 rounded-sm border border-current" />}
                      <span className="text-sm">{c.label}</span>
                    </label>
                  ))}
                </div>
              </div>

              <div>
                <Label className="text-xs">USPs / Sterke punten</Label>
                <div className="flex gap-2 mt-2">
                  <Input value={uspInput} onChange={e => setUspInput(e.target.value)} onKeyDown={e => e.key === 'Enter' && (e.preventDefault(), addUsp())} placeholder="Bv. uniek bos-locatie, kindvriendelijk..." />
                  <Button variant="outline" onClick={addUsp}>+ Toevoegen</Button>
                </div>
                <div className="flex flex-wrap gap-1.5 mt-2">
                  {obj.usps.map((u, i) => (
                    <span key={i} className="text-xs bg-[#70C26C]/15 text-[#244628] px-2 py-1 rounded-full">
                      {u} <button className="ml-1" onClick={() => update({ usps: obj.usps.filter((_, idx) => idx !== i) })}>×</button>
                    </span>
                  ))}
                </div>
              </div>

              <div>
                <Label className="text-xs">Issues / aandachtspunten</Label>
                <div className="flex gap-2 mt-2">
                  <Input value={issueInput} onChange={e => setIssueInput(e.target.value)} onKeyDown={e => e.key === 'Enter' && (e.preventDefault(), addIssue())} placeholder="Bv. verouderd sanitair, asbest, vergunningskwesties..." />
                  <Button variant="outline" onClick={addIssue}>+ Toevoegen</Button>
                </div>
                <div className="flex flex-wrap gap-1.5 mt-2">
                  {obj.issues.map((u, i) => (
                    <span key={i} className="text-xs bg-[#fef2f2] text-[#b91c1c] px-2 py-1 rounded-full">
                      {u} <button className="ml-1" onClick={() => update({ issues: obj.issues.filter((_, idx) => idx !== i) })}>×</button>
                    </span>
                  ))}
                </div>
              </div>
            </div>
            <div className="flex justify-between mt-6">
              <Button variant="outline" onClick={() => setStep(2)}><ChevronLeft size={16} className="mr-1" /> Terug</Button>
              <Button onClick={runAnalysis} disabled={loading} className="bg-[#fbbf24] hover:bg-[#fbbf24]/90 text-[#244628] font-bold" data-testid="acq-analyze-btn">
                {loading ? <><Loader2 className="animate-spin mr-2" size={16} /> AI analyseert...</> : <><Sparkles size={16} className="mr-2" /> Start AI-analyse</>}
              </Button>
            </div>
          </div>
        )}

        {/* Step 4 - Rapport */}
        {step === 4 && analysis && (
          <div data-testid="acq-step-4">
            <div className="flex items-center justify-between mb-6">
              <div>
                <SectionHeader number="04" title="Acquisitie-rapport" subtitle={`${analysis.object_summary.name} - ${analysis.object_summary.type}`} />
              </div>
              <div className="flex gap-2">
                <Button variant="outline" onClick={() => setStep(3)}><ChevronLeft size={16} className="mr-1" /> Aanpassen</Button>
                <Button onClick={downloadPdf} className="bg-[#244628] text-white" data-testid="acq-pdf-btn">
                  <Download size={16} className="mr-2" /> PDF
                </Button>
              </div>
            </div>

            {/* Valuation */}
            <div className="bg-[#244628] rounded-2xl p-6 text-white mb-5" data-testid="acq-valuation">
              <div className="flex items-center gap-2 mb-3"><Trophy size={16} className="text-[#fbbf24]" /><h3 className="text-sm font-bold text-[#fbbf24] uppercase tracking-wide">Indicatieve waardering</h3></div>
              <div className="grid grid-cols-3 gap-3 mb-3">
                <div className="bg-white/5 rounded-xl p-3 text-center">
                  <div className="text-[10px] text-white/60 uppercase">Conservatief</div>
                  <div className="text-lg font-bold">€ {analysis.valuation.low.toLocaleString('nl-NL')}</div>
                </div>
                <div className="bg-[#70C26C]/20 ring-2 ring-[#70C26C] rounded-xl p-3 text-center">
                  <div className="text-[10px] text-[#70C26C] uppercase font-bold">Indicatie</div>
                  <div className="text-2xl font-bold text-[#70C26C]">€ {analysis.valuation.mid.toLocaleString('nl-NL')}</div>
                </div>
                <div className="bg-white/5 rounded-xl p-3 text-center">
                  <div className="text-[10px] text-white/60 uppercase">Optimistisch</div>
                  <div className="text-lg font-bold">€ {analysis.valuation.high.toLocaleString('nl-NL')}</div>
                </div>
              </div>
              <div className="text-xs text-white/70 pt-3 border-t border-white/10">
                <span className="font-semibold text-[#fbbf24]">Multiplier:</span> {analysis.valuation.multiplier_used} · <span className="font-semibold text-[#fbbf24]">Vraagprijs:</span> € {analysis.object_summary.asking_price.toLocaleString('nl-NL')}
              </div>
            </div>

            {/* Thesis */}
            {analysis.investment_thesis && (
              <div className="bg-[#fffbeb] border border-[#fcd34d] rounded-2xl p-5 mb-5 relative">
                <Quote size={48} className="absolute top-2 right-2 text-[#fbbf24]/20" />
                <h3 className="text-sm font-bold text-[#244628] uppercase tracking-wide mb-2">Investment Thesis</h3>
                <p className="text-[#244628] italic">{analysis.investment_thesis}</p>
              </div>
            )}

            {/* Region */}
            <div className="bg-white rounded-2xl p-5 border border-[#e5e2d9] mb-5">
              <h3 className="text-sm font-bold text-[#244628] uppercase tracking-wide mb-3 flex items-center gap-2"><MapPin size={14} /> Regio-analyse</h3>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-3">
                <Metric label="Drukte" value={analysis.region.drukte_index} />
                <Metric label="Seizoen" value={`${analysis.region.seizoenslengte_maanden} mnd`} />
                <Metric label="Concurrentie" value={analysis.region.concurrentie_dichtheid} />
                <Metric label="Demografie" value={analysis.region.demografie} small />
              </div>
              <p className="text-sm text-[#555] leading-relaxed">{analysis.region.samenvatting}</p>
              {analysis.region.grote_attracties?.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {analysis.region.grote_attracties.map((a, i) => (
                    <span key={i} className="text-xs bg-[#fafaf7] border border-[#e5e2d9] px-2 py-1 rounded-full">{a}</span>
                  ))}
                </div>
              )}
            </div>

            {/* Locatie kaart in rapport */}
            {obj.address && (
              <div className="mb-5">
                <LocationMap address={obj.address} satellite height={260} title={`Locatie & omgeving - ${obj.name}`} testId="acq-report-map" />
              </div>
            )}

            {/* Opp & Risks */}
            <div className="grid md:grid-cols-2 gap-5 mb-5">
              <div className="bg-white rounded-2xl p-5 border border-[#e5e2d9]">
                <h3 className="text-sm font-bold text-[#10b981] uppercase tracking-wide mb-3 flex items-center gap-2"><TrendingUp size={14} /> Kansen</h3>
                <ul className="space-y-2">
                  {analysis.opportunities.map((o, i) => (
                    <li key={i} className="text-sm">
                      <div className="font-semibold text-[#244628]">{o.titel} <span className="text-[10px] uppercase tracking-wider text-[#10b981]">({o.impact})</span></div>
                      <div className="text-xs text-[#555]">{o.beschrijving}</div>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="bg-white rounded-2xl p-5 border border-[#e5e2d9]">
                <h3 className="text-sm font-bold text-[#f59e0b] uppercase tracking-wide mb-3 flex items-center gap-2"><AlertTriangle size={14} /> Risico's</h3>
                <ul className="space-y-2">
                  {analysis.risks.map((r, i) => (
                    <li key={i} className="text-sm">
                      <div className="font-semibold text-[#244628]">{r.titel} <span className="text-[10px] uppercase tracking-wider text-[#f59e0b]">({r.impact})</span></div>
                      <div className="text-xs text-[#555]">{r.beschrijving}</div>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            {/* Upgrade scenarios + ROI */}
            <div className="bg-white rounded-2xl p-5 border border-[#e5e2d9] mb-5">
              <h3 className="text-sm font-bold text-[#244628] uppercase tracking-wide mb-3">Upgrade-scenario's</h3>
              <div className="grid md:grid-cols-3 gap-3">
                {analysis.upgrade_scenarios.map((s, i) => (
                  <div key={i} className={`p-4 rounded-xl border ${s.naam === 'Gemiddeld' ? 'bg-[#244628] text-white border-[#244628]' : 'bg-[#fafaf7] border-[#e5e2d9]'}`}>
                    <div className="text-xs uppercase tracking-wide opacity-70">{s.naam}</div>
                    <div className="text-xl font-bold mt-1">€ {Number(s.investering).toLocaleString('nl-NL')}</div>
                    <div className={`text-xs mt-1 ${s.naam === 'Gemiddeld' ? 'text-[#70C26C]' : 'text-[#10b981]'} font-semibold`}>+{s.verwachte_omzet_uplift_pct}% omzet</div>
                    <p className="text-xs mt-2 opacity-80">{s.uitleg}</p>
                  </div>
                ))}
              </div>
              {analysis.roi_indicatief?.terugverdientijd_jaren && (
                <div className="mt-4 bg-[#f0f9ed] border border-[#70C26C]/30 rounded-xl p-3 text-sm">
                  <strong className="text-[#244628]">ROI Gemiddeld scenario:</strong> Investering € {analysis.roi_indicatief.investering.toLocaleString('nl-NL')} · Uplift € {analysis.roi_indicatief.omzet_uplift_eur.toLocaleString('nl-NL')}/jr · <strong className="text-[#10b981]">Terugverdientijd {analysis.roi_indicatief.terugverdientijd_jaren} jaar</strong>
                </div>
              )}
            </div>

            {/* Rekreation cross-sell bij matig/slecht */}
            {onRekreation && ['slecht', 'matig'].includes(obj.current_state) && (
              <div className="bg-[#fff7ed] border border-[#fdba74] rounded-2xl p-5 mb-5 flex flex-wrap items-center justify-between gap-4" data-testid="acq-rekreation-cta">
                <div>
                  <div className="font-bold text-[#244628]">Revitalisering via Rekreation</div>
                  <p className="text-xs text-[#7c2d12] mt-0.5 max-w-lg">
                    Dit object verkeert in {obj.current_state === 'slecht' ? 'slechte' : 'matige'} staat - juist daar zit de waardesprong.
                    Partner <strong>Rekreation</strong> ontwikkelt een totaalconcept van visie tot uitvoering.
                  </p>
                </div>
                <button
                  onClick={() => onRekreation({
                    park_name: obj.name,
                    park_type: obj.type === 'mixed' ? 'mixed' : obj.type,
                    region: obj.address,
                    current_state: obj.current_state,
                    ambition: `Overname-object revitaliseren: ${obj.name}`,
                    scan_summary: analysis.investment_thesis || '',
                  })}
                  className="px-4 py-2 rounded-lg bg-[#c2410c] hover:bg-[#9a3412] text-white text-sm font-bold"
                  data-testid="acq-rekreation-btn"
                >
                  Genereer totaalconcept →
                </button>
              </div>
            )}

            {/* Subsidies */}
            {analysis.subsidies?.length > 0 && (
              <div className="bg-white rounded-2xl p-5 border border-[#e5e2d9] mb-5">
                <h3 className="text-sm font-bold text-[#244628] uppercase tracking-wide mb-3 flex items-center gap-2"><Award size={14} /> Subsidie-mogelijkheden</h3>
                <div className="grid md:grid-cols-2 gap-3">
                  {analysis.subsidies.map((s, i) => (
                    <div key={i} className="border border-[#e5e2d9] rounded-xl p-3 bg-[#fafaf7]">
                      <div className="flex items-start justify-between gap-2 mb-1">
                        <strong className="text-sm text-[#244628]">{s.naam}</strong>
                        <span className="text-[10px] uppercase tracking-wider text-[#70C26C] font-bold">{s.geschikt_voor}</span>
                      </div>
                      <div className="text-[11px] text-[#777] mb-1">{s.bron}</div>
                      <p className="text-xs text-[#555] mb-2">{s.waarom_relevant}</p>
                      <div className="text-xs font-semibold text-[#10b981]">{s.indicatief_bedrag}</div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Partners */}
            {analysis.recommended_partners?.length > 0 && (
              <div className="bg-white rounded-2xl p-5 border border-[#e5e2d9] mb-12">
                <h3 className="text-sm font-bold text-[#244628] uppercase tracking-wide mb-3 flex items-center gap-2"><Users size={14} /> Aanbevolen partners uit netwerk</h3>
                <div className="space-y-2">
                  {analysis.recommended_partners.map((p, i) => (
                    <button
                      key={i}
                      onClick={() => onOpenPartner && onOpenPartner(p.partner_id)}
                      className="w-full text-left flex items-center gap-3 p-3 bg-[#fafaf7] rounded-xl border border-[#e5e2d9] hover:border-[#70C26C] transition-colors"
                      data-testid={`acq-partner-${p.partner_id}`}
                    >
                      <div className="w-10 h-10 rounded-full bg-[#70C26C]/20 flex items-center justify-center text-[#244628] font-bold">
                        {p.naam[0]}
                      </div>
                      <div className="flex-1">
                        <div className="font-semibold text-sm text-[#244628]">{p.naam}</div>
                        <div className="text-xs text-[#555]">{p.reden}</div>
                      </div>
                      <ChevronRight size={16} className="text-[#999]" />
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

function SectionHeader({ number, title, subtitle }) {
  return (
    <div className="mb-5">
      <div className="flex items-center gap-3 mb-1">
        <div className="h-px w-8 bg-[#70C26C]" />
        <span className="text-xs font-mono tracking-widest text-[#70C26C]">{number}</span>
      </div>
      <h2 className="text-2xl md:text-3xl font-bold text-[#244628] tracking-tight">{title}</h2>
      {subtitle && <p className="text-sm text-[#777] mt-1">{subtitle}</p>}
    </div>
  );
}

function Row({ children }) { return <div className="grid sm:grid-cols-2 gap-3">{children}</div>; }
function Field({ label, children }) { return <div><Label className="text-xs">{label}</Label>{children}</div>; }
function Metric({ label, value, small }) {
  return (
    <div className="bg-[#fafaf7] rounded-xl p-3">
      <div className="text-[10px] text-[#777] uppercase tracking-wide">{label}</div>
      <div className={`font-bold text-[#244628] ${small ? 'text-xs' : 'text-base'} capitalize`}>{value || '-'}</div>
    </div>
  );
}
