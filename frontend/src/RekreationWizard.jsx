import React, { useEffect, useMemo, useState } from 'react';
import axios from 'axios';
import { toast } from 'sonner';
import {
  ArrowLeft, ArrowRight, Compass, Loader2, Sparkles, Check, CheckCircle2,
  Euro, CalendarDays, TrendingUp, Phone, Send, RotateCcw, Building2, ScanSearch,
} from 'lucide-react';
import { Button } from './components/ui/button';
import { Input } from './components/ui/input';
import { Textarea } from './components/ui/textarea';
import { Slider } from './components/ui/slider';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './components/ui/select';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from './components/ui/dialog';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;
const eur = (n) => `€ ${Number(n || 0).toLocaleString('nl-NL')}`;

const URGENTIE_STYLE = {
  hoog: { bg: '#fee2e2', color: '#991b1b' },
  middel: { bg: '#fef3c7', color: '#92400e' },
  laag: { bg: '#dcfce7', color: '#166534' },
};

export default function RekreationWizard({ onBack, prefill }) {
  const [step, setStep] = useState(1);
  const [catalog, setCatalog] = useState({ categories: [], services: [] });
  const [selected, setSelected] = useState([]);
  const [concept, setConcept] = useState(null);
  const [loading, setLoading] = useState(false);
  const [leadOpen, setLeadOpen] = useState(false);
  const [leadSending, setLeadSending] = useState(false);
  const [lead, setLead] = useState({ naam: '', email: '', telefoon: '', bedrijf: '' });
  const [profile, setProfile] = useState({
    park_name: prefill?.park_name || '',
    park_type: prefill?.park_type || 'camping',
    region: prefill?.region || '',
    size_ha: 5,
    num_units: 100,
    current_state: prefill?.current_state || 'matig',
    ambition: prefill?.ambition || '',
    budget: 500000,
    scan_summary: prefill?.scan_summary || '',
  });

  useEffect(() => {
    axios.get(`${API}/rekreation/catalog`).then(r => setCatalog(r.data)).catch(() => toast.error('Kon Rekreation-catalogus niet laden'));
  }, []);

  const toggleService = (id) => setSelected(s => s.includes(id) ? s.filter(x => x !== id) : [...s, id]);

  const totals = useMemo(() => {
    const sel = catalog.services.filter(s => selected.includes(s.id));
    return {
      setup: sel.reduce((a, s) => a + s.price_setup, 0),
      annual: sel.reduce((a, s) => a + s.price_annual, 0),
      count: sel.length,
    };
  }, [catalog.services, selected]);

  const generateConcept = async () => {
    setLoading(true);
    setConcept(null);
    try {
      const r = await axios.post(`${API}/rekreation/concept`, { profile, selected_service_ids: selected });
      setConcept(r.data);
    } catch (e) {
      toast.error('Totaalconcept mislukt: ' + (e.response?.data?.detail || e.message));
    } finally {
      setLoading(false);
    }
  };

  const submitLead = async () => {
    if (!lead.naam || !lead.email) { toast.error('Naam en e-mail zijn verplicht'); return; }
    setLeadSending(true);
    try {
      await axios.post(`${API}/crm/leads`, {
        naam: lead.naam,
        email: lead.email,
        telefoon: lead.telefoon,
        bedrijf: lead.bedrijf || profile.park_name,
        flow_type: profile.park_type,
        bron: 'rekreation',
        project_beschrijving: `Totaalconcept ${profile.park_name || 'park'} (${profile.park_type}, ${profile.current_state}) — ${profile.ambition || 'revitalisering'}`,
        investering: eur(profile.budget),
        notities: `REKREATION LEAD · diensten: ${catalog.services.filter(s => selected.includes(s.id)).map(s => s.name).join(', ') || 'geen'}${concept?.concepten?.[0] ? ` · concept: ${concept.concepten[0].naam}` : ''}`,
      });
      toast.success('Aanvraag verzonden — Rekreation neemt contact met je op!');
      setLeadOpen(false);
    } catch (e) {
      toast.error('Versturen mislukt: ' + (e.response?.data?.detail || e.message));
    } finally {
      setLeadSending(false);
    }
  };

  const urg = URGENTIE_STYLE[concept?.revitalisering_urgentie] || URGENTIE_STYLE.middel;

  return (
    <div className="min-h-screen bg-[#fafaf7]" data-testid="rekreation-wizard-page">
      <header className="sticky top-0 z-30 bg-white/90 backdrop-blur border-b border-[#e5e2d9]">
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
          <button onClick={onBack} className="flex items-center gap-2 text-sm text-[#244628] hover:opacity-70" data-testid="rek-back-btn">
            <ArrowLeft size={16} /> Terug
          </button>
          <div className="flex items-center gap-2">
            <Compass size={16} className="text-[#c2410c]" />
            <div className="font-bold text-[#244628]">Totaalconcept & Revitalisering</div>
            <span className="text-xs text-[#777] hidden sm:block">· Powered by Rekreation</span>
          </div>
          <div className="flex items-center gap-1.5">
            {[1, 2, 3].map(s => <div key={s} className={`w-2 h-2 rounded-full ${step >= s ? 'bg-[#c2410c]' : 'bg-[#e5e2d9]'}`} />)}
          </div>
        </div>
      </header>

      <div className="max-w-6xl mx-auto px-6 py-8">
        <div className="mb-6">
          <div className="text-xs text-[#c2410c] font-bold uppercase tracking-wider mb-1">Stap {step} van 3</div>
          <h1 className="text-3xl sm:text-4xl font-bold text-[#244628] tracking-tight">
            {step === 1 && 'Waar staat je park?'}
            {step === 2 && 'Kies Rekreation-diensten'}
            {step === 3 && 'AI Totaalconcept'}
          </h1>
        </div>

        {profile.scan_summary && step === 1 && (
          <div className="mb-5 max-w-3xl bg-[#fff7ed] border border-[#fdba74] rounded-2xl p-4 flex items-start gap-3" data-testid="rek-scan-prefill">
            <ScanSearch size={16} className="text-[#c2410c] mt-0.5 flex-shrink-0" />
            <div>
              <div className="text-[10px] uppercase tracking-wider text-[#9a3412] font-bold mb-1">Meegenomen uit AI Terrein Scan</div>
              <p className="text-xs text-[#7c2d12]">{profile.scan_summary}</p>
            </div>
          </div>
        )}

        {/* STAP 1 */}
        {step === 1 && (
          <div className="bg-white border border-[#e5e2d9] rounded-2xl p-6 max-w-3xl space-y-5">
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="text-xs text-[#777]">Naam van het park</label>
                <Input value={profile.park_name} onChange={e => setProfile(p => ({ ...p, park_name: e.target.value }))}
                  placeholder="Vakantiepark De Toekomst" className="mt-1 bg-[#fafaf7] border-[#e5e2d9]" data-testid="rek-park-name" />
              </div>
              <div>
                <label className="text-xs text-[#777]">Type</label>
                <Select value={profile.park_type} onValueChange={v => setProfile(p => ({ ...p, park_type: v }))}>
                  <SelectTrigger className="mt-1 bg-[#fafaf7] border-[#e5e2d9]" data-testid="rek-park-type"><SelectValue /></SelectTrigger>
                  <SelectContent className="bg-white">
                    <SelectItem value="camping">Camping</SelectItem>
                    <SelectItem value="vakantiepark">Vakantiepark</SelectItem>
                    <SelectItem value="glamping">Glamping</SelectItem>
                    <SelectItem value="mixed">Mixed / gecombineerd</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <label className="text-xs text-[#777]">Regio</label>
                <Input value={profile.region} onChange={e => setProfile(p => ({ ...p, region: e.target.value }))}
                  placeholder="Veluwe, Gelderland" className="mt-1 bg-[#fafaf7] border-[#e5e2d9]" data-testid="rek-region" />
              </div>
              <div>
                <label className="text-xs text-[#777]">Huidige staat</label>
                <Select value={profile.current_state} onValueChange={v => setProfile(p => ({ ...p, current_state: v }))}>
                  <SelectTrigger className="mt-1 bg-[#fafaf7] border-[#e5e2d9]" data-testid="rek-state"><SelectValue /></SelectTrigger>
                  <SelectContent className="bg-white">
                    <SelectItem value="slecht">Slecht — verouderd, achterstallig onderhoud</SelectItem>
                    <SelectItem value="matig">Matig — gedateerd maar functioneel</SelectItem>
                    <SelectItem value="goed">Goed — maar toe aan nieuw verhaal</SelectItem>
                    <SelectItem value="uitstekend">Uitstekend — blanco canvas / nieuwbouw</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <label className="text-xs text-[#777]">Omvang (ha)</label>
                <Input type="number" value={profile.size_ha} onChange={e => setProfile(p => ({ ...p, size_ha: parseFloat(e.target.value) || 0 }))}
                  className="mt-1 bg-[#fafaf7] border-[#e5e2d9]" data-testid="rek-size" />
              </div>
              <div>
                <label className="text-xs text-[#777]">Aantal plaatsen / units</label>
                <Input type="number" value={profile.num_units} onChange={e => setProfile(p => ({ ...p, num_units: parseInt(e.target.value) || 0 }))}
                  className="mt-1 bg-[#fafaf7] border-[#e5e2d9]" data-testid="rek-units" />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="text-xs text-[#777]">Investeringsbudget</label>
                <span className="text-sm font-bold text-[#244628]" data-testid="rek-budget-value">{eur(profile.budget)}</span>
              </div>
              <Slider value={[profile.budget]} onValueChange={([v]) => setProfile(p => ({ ...p, budget: v }))}
                min={100000} max={5000000} step={100000} data-testid="rek-budget-slider" />
            </div>

            <div>
              <label className="text-xs text-[#777]">Ambitie</label>
              <Textarea rows={2} value={profile.ambition} onChange={e => setProfile(p => ({ ...p, ambition: e.target.value }))}
                placeholder="Bv. van seizoenscamping naar jaarrond vakantiepark, nieuwe doelgroep aantrekken, park verkoop-klaar maken..."
                className="mt-1 bg-[#fafaf7] border-[#e5e2d9] text-sm" data-testid="rek-ambition" />
            </div>

            <div className="flex justify-end pt-2">
              <Button onClick={() => setStep(2)} className="bg-[#c2410c] hover:bg-[#9a3412] text-white font-bold" data-testid="rek-next-btn">
                Naar diensten <ArrowRight size={16} className="ml-2" />
              </Button>
            </div>
          </div>
        )}

        {/* STAP 2 */}
        {step === 2 && (
          <div className="grid lg:grid-cols-[1fr_300px] gap-6 items-start">
            <div className="space-y-6">
              {catalog.categories.map(cat => {
                const services = catalog.services.filter(s => s.category === cat.id);
                if (!services.length) return null;
                return (
                  <div key={cat.id}>
                    <h3 className="text-sm font-bold text-[#244628] uppercase tracking-wide mb-2">{cat.label}</h3>
                    <div className="grid sm:grid-cols-2 gap-3">
                      {services.map(s => {
                        const active = selected.includes(s.id);
                        return (
                          <button key={s.id} onClick={() => toggleService(s.id)} data-testid={`rek-service-${s.id}`}
                            className={`text-left p-4 rounded-xl border transition-colors ${active
                              ? 'border-[#c2410c] bg-[#fff7ed]' : 'border-[#e5e2d9] bg-white hover:border-[#c2410c]/50'}`}>
                            <div className="flex items-start justify-between gap-2 mb-1">
                              <strong className="text-sm text-[#244628] leading-tight">{s.name}</strong>
                              <div className={`w-5 h-5 rounded-full flex-shrink-0 flex items-center justify-center border ${active ? 'bg-[#c2410c] border-[#c2410c]' : 'border-[#d5d2c9]'}`}>
                                {active && <Check size={12} className="text-white" />}
                              </div>
                            </div>
                            <div className="flex items-center gap-1.5 mb-1.5">
                              <span className="text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded bg-[#ffedd5] text-[#9a3412]">Rekreation</span>
                              {s.popular && <span className="text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded bg-[#dcfce7] text-[#166534]">Populair</span>}
                              <span className="text-[9px] text-[#999]">{s.duur}</span>
                            </div>
                            <p className="text-xs text-[#666] leading-relaxed mb-2">{s.description}</p>
                            <div className="text-xs font-semibold text-[#0f766e]">
                              {s.price_setup > 0 && <span>vanaf {eur(s.price_setup)}</span>}
                              {s.price_annual > 0 && <span>{eur(s.price_annual)}/jaar</span>}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="lg:sticky lg:top-24 bg-white border border-[#e5e2d9] rounded-2xl p-5" data-testid="rek-totals">
              <h3 className="text-xs font-bold text-[#333] uppercase tracking-wider mb-3 flex items-center gap-2"><Euro size={13} /> Adviestraject</h3>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between"><span className="text-[#777]">Diensten</span><strong data-testid="rek-total-count">{totals.count}</strong></div>
                <div className="flex justify-between"><span className="text-[#777]">Eenmalig</span><strong data-testid="rek-total-setup">{eur(totals.setup)}</strong></div>
                {totals.annual > 0 && <div className="flex justify-between"><span className="text-[#777]">Per jaar</span><strong data-testid="rek-total-annual">{eur(totals.annual)}</strong></div>}
              </div>
              <p className="mt-3 text-[10px] text-[#aaa]">Indicatieve tarieven — definitieve scope in overleg met Rekreation.</p>
              <Button onClick={() => setStep(3)} className="w-full mt-4 bg-[#c2410c] hover:bg-[#9a3412] text-white font-bold" data-testid="rek-to-concept-btn">
                Naar totaalconcept <ArrowRight size={15} className="ml-2" />
              </Button>
              <button onClick={() => setStep(1)} className="w-full mt-2 text-xs text-[#999] hover:text-[#244628]">← Terug naar situatie</button>
            </div>
          </div>
        )}

        {/* STAP 3 */}
        {step === 3 && (
          <div className="space-y-5 max-w-4xl">
            <div className="bg-white border border-[#e5e2d9] rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
              <div className="text-sm text-[#555]">
                <strong className="text-[#244628]">{profile.park_name || 'Jouw park'}</strong> · {profile.park_type} · staat: {profile.current_state} · budget {eur(profile.budget)}
              </div>
              <div className="flex gap-2">
                <Button variant="outline" onClick={() => setStep(2)} data-testid="rek-edit-services-btn">Diensten aanpassen</Button>
                <Button onClick={generateConcept} disabled={loading} className="bg-[#c2410c] hover:bg-[#9a3412] text-white font-bold" data-testid="rek-generate-btn">
                  {loading ? <><Loader2 className="animate-spin mr-2" size={15} /> AI ontwikkelt concept…</> : <><Sparkles size={15} className="mr-2" /> Genereer totaalconcept</>}
                </Button>
              </div>
            </div>

            {concept && (
              <div className="space-y-5" data-testid="rek-concept-result">
                <div className="bg-[#244628] rounded-2xl p-6 text-white">
                  <div className="flex flex-wrap items-center justify-between gap-3 mb-2">
                    <h3 className="text-sm font-bold text-[#70C26C] uppercase tracking-wide flex items-center gap-2"><Compass size={14} /> Rekreation aanpak</h3>
                    <span className="text-xs font-bold uppercase tracking-wider px-3 py-1 rounded-full" style={{ background: urg.bg, color: urg.color }} data-testid="rek-urgentie-badge">
                      Revitalisering-urgentie: {concept.revitalisering_urgentie}
                    </span>
                  </div>
                  <p className="text-sm leading-relaxed text-white/90">{concept.rekreation_rol}</p>
                  {concept.verwachte_impact && (
                    <div className="mt-4 pt-3 border-t border-white/10 flex items-start gap-2 text-sm">
                      <TrendingUp size={15} className="text-[#fbbf24] mt-0.5 flex-shrink-0" />
                      <span className="text-white/90">{concept.verwachte_impact}</span>
                    </div>
                  )}
                </div>

                <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {concept.concepten.map((c, i) => (
                    <div key={i} className="bg-white rounded-2xl border border-[#e5e2d9] p-5 flex flex-col" data-testid={`rek-concept-${i}`}>
                      <div className="text-[10px] uppercase tracking-wider text-[#c2410c] font-bold mb-1">Concept {i + 1} · {c.thema}</div>
                      <h4 className="text-lg font-bold text-[#244628] leading-tight mb-1">{c.naam}</h4>
                      <div className="text-xs text-[#777] mb-2 flex items-center gap-1.5"><Building2 size={11} /> {c.doelgroep}</div>
                      <p className="text-xs text-[#555] leading-relaxed mb-3 flex-1">{c.beschrijving}</p>
                      <ul className="space-y-1 mb-3">
                        {c.usps.map((u, j) => (
                          <li key={j} className="flex items-start gap-1.5 text-[11px] text-[#555]">
                            <CheckCircle2 size={12} className="text-[#10b981] mt-0.5 flex-shrink-0" /> {u}
                          </li>
                        ))}
                      </ul>
                      {c.investering_indicatie && (
                        <div className="text-xs font-semibold text-[#0f766e] border-t border-[#f0ede6] pt-2">{c.investering_indicatie}</div>
                      )}
                    </div>
                  ))}
                </div>

                {concept.fasering?.length > 0 && (
                  <div className="bg-white rounded-2xl p-5 border border-[#e5e2d9]">
                    <h3 className="text-sm font-bold text-[#244628] uppercase tracking-wide mb-3 flex items-center gap-2"><CalendarDays size={14} /> Van visie tot uitvoering</h3>
                    <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
                      {concept.fasering.map((f, i) => (
                        <div key={i} className="p-3 rounded-xl bg-[#fafaf7] border border-[#e5e2d9]">
                          <div className="text-xs font-bold text-[#c2410c] leading-tight mb-0.5">{f.fase}</div>
                          <div className="text-[10px] text-[#999] mb-1.5">{f.duur}</div>
                          <ul className="space-y-1">
                            {f.activiteiten.map((a, j) => <li key={j} className="text-[11px] text-[#555] leading-snug">• {a}</li>)}
                          </ul>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div className="bg-[#fff7ed] border border-[#fdba74] rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <div className="font-bold text-[#244628] flex items-center gap-2"><Phone size={15} className="text-[#c2410c]" /> Klaar voor de volgende stap?</div>
                    <p className="text-xs text-[#7c2d12] mt-1">Plan een vrijblijvend gesprek met Rekreation over dit concept.</p>
                  </div>
                  <Button onClick={() => setLeadOpen(true)} className="bg-[#c2410c] hover:bg-[#9a3412] text-white font-bold" data-testid="rek-lead-cta">
                    Plan een gesprek <ArrowRight size={15} className="ml-2" />
                  </Button>
                </div>

                <div className="flex justify-center pb-8">
                  <Button variant="outline" onClick={() => { setConcept(null); setSelected([]); setStep(1); }} data-testid="rek-reset-btn">
                    <RotateCcw size={14} className="mr-2" /> Nieuw traject
                  </Button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Lead modal */}
      <Dialog open={leadOpen} onOpenChange={setLeadOpen}>
        <DialogContent className="bg-white max-w-md" data-testid="rek-lead-modal">
          <DialogHeader>
            <DialogTitle className="text-[#244628]">Gesprek met Rekreation</DialogTitle>
            <DialogDescription className="text-xs text-[#777]">Vrijblijvend kennismakingsgesprek over jouw totaalconcept.</DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <Input placeholder="Naam *" value={lead.naam} onChange={e => setLead(l => ({ ...l, naam: e.target.value }))} className="bg-[#fafaf7] border-[#e5e2d9]" data-testid="rek-lead-naam" />
            <Input placeholder="E-mail *" type="email" value={lead.email} onChange={e => setLead(l => ({ ...l, email: e.target.value }))} className="bg-[#fafaf7] border-[#e5e2d9]" data-testid="rek-lead-email" />
            <Input placeholder="Telefoon" value={lead.telefoon} onChange={e => setLead(l => ({ ...l, telefoon: e.target.value }))} className="bg-[#fafaf7] border-[#e5e2d9]" data-testid="rek-lead-telefoon" />
            <Input placeholder="Bedrijf / parknaam" value={lead.bedrijf} onChange={e => setLead(l => ({ ...l, bedrijf: e.target.value }))} className="bg-[#fafaf7] border-[#e5e2d9]" data-testid="rek-lead-bedrijf" />
            <Button onClick={submitLead} disabled={leadSending} className="w-full bg-[#c2410c] hover:bg-[#9a3412] text-white font-bold" data-testid="rek-lead-submit">
              {leadSending ? <Loader2 className="animate-spin" size={15} /> : <><Send size={14} className="mr-2" /> Verstuur aanvraag</>}
            </Button>
            <p className="text-[10px] text-[#aaa] text-center">Je aanvraag wordt als Rekreation-lead geregistreerd in het RECRA CRM.</p>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
