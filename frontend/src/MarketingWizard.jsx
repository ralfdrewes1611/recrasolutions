import React, { useEffect, useMemo, useState } from 'react';
import axios from 'axios';
import { toast } from 'sonner';
import {
  ArrowLeft, ArrowRight, Megaphone, Loader2, Sparkles, CheckCircle2,
  Euro, Target, CalendarDays, TrendingUp, Zap, Lightbulb, RotateCcw, Check,
} from 'lucide-react';
import { Button } from './components/ui/button';
import { Input } from './components/ui/input';
import { Textarea } from './components/ui/textarea';
import { Slider } from './components/ui/slider';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './components/ui/select';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const STEPS = [
  { id: 1, title: 'Park profiel' },
  { id: 2, title: 'Diensten kiezen' },
  { id: 3, title: 'AI Marketingplan' },
];

const TARGET_GROUPS = ['Gezinnen met kinderen', '50-plussers', 'Camperaars', 'Rustzoekers', 'Sportief/actief', 'Internationale gasten'];
const CURRENT_CHANNELS = ['Eigen website', 'Social media', 'ACSI-vermelding', 'Booking.com', 'Google Ads', 'Nieuwsbrief'];

const PRIO_STYLE = {
  hoog: { bg: '#fee2e2', color: '#991b1b' },
  middel: { bg: '#fef3c7', color: '#92400e' },
  laag: { bg: '#dcfce7', color: '#166534' },
};

const eur = (n) => `€ ${Number(n || 0).toLocaleString('nl-NL')}`;

function Chip({ label, active, onClick, testId }) {
  return (
    <button
      onClick={onClick}
      data-testid={testId}
      className={`text-xs px-3 py-1.5 rounded-full border transition-colors ${active
        ? 'bg-[#244628] text-white border-[#244628]'
        : 'bg-white text-[#555] border-[#e5e2d9] hover:border-[#244628]'}`}
    >
      {label}
    </button>
  );
}

export default function MarketingWizard({ onBack }) {
  const [step, setStep] = useState(1);
  const [catalog, setCatalog] = useState({ categories: [], services: [] });
  const [selected, setSelected] = useState([]);
  const [plan, setPlan] = useState(null);
  const [loading, setLoading] = useState(false);
  const [profile, setProfile] = useState({
    park_name: '', park_type: 'camping', region: '', num_pitches: 100,
    target_groups: [], current_channels: [], annual_budget: 10000, ambition: '',
  });

  useEffect(() => {
    axios.get(`${API}/marketing/catalog`).then(r => setCatalog(r.data)).catch(() => toast.error('Kon marketingcatalogus niet laden'));
  }, []);

  const toggleList = (key, value) => setProfile(p => ({
    ...p, [key]: p[key].includes(value) ? p[key].filter(v => v !== value) : [...p[key], value],
  }));
  const toggleService = (id) => setSelected(s => s.includes(id) ? s.filter(x => x !== id) : [...s, id]);

  const totals = useMemo(() => {
    const sel = catalog.services.filter(s => selected.includes(s.id));
    return {
      setup: sel.reduce((a, s) => a + s.price_setup, 0),
      annual: sel.reduce((a, s) => a + s.price_annual, 0),
      count: sel.length,
    };
  }, [catalog.services, selected]);

  const generatePlan = async () => {
    setLoading(true);
    setPlan(null);
    try {
      const r = await axios.post(`${API}/marketing/plan`, { profile, selected_service_ids: selected });
      setPlan(r.data);
    } catch (e) {
      toast.error('Marketingplan mislukt: ' + (e.response?.data?.detail || e.message));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#fafaf7]" data-testid="marketing-wizard-page">
      <header className="sticky top-0 z-30 bg-white/90 backdrop-blur border-b border-[#e5e2d9]">
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
          <button onClick={onBack} className="flex items-center gap-2 text-sm text-[#244628] hover:opacity-70" data-testid="marketing-back-btn">
            <ArrowLeft size={16} /> Terug
          </button>
          <div className="flex items-center gap-2">
            <Megaphone size={16} className="text-[#0ea5e9]" />
            <div className="font-bold text-[#244628]">Marketing & Vindbaarheid</div>
            <span className="text-xs text-[#777] hidden sm:block">· Powered by ACSI</span>
          </div>
          <div className="flex items-center gap-1.5">
            {STEPS.map(s => (
              <div key={s.id} className={`w-2 h-2 rounded-full ${step >= s.id ? 'bg-[#0ea5e9]' : 'bg-[#e5e2d9]'}`} />
            ))}
          </div>
        </div>
      </header>

      <div className="max-w-6xl mx-auto px-6 py-8">
        <div className="mb-6">
          <div className="text-xs text-[#0ea5e9] font-bold uppercase tracking-wider mb-1">Stap {step} van 3 · {STEPS[step - 1].title}</div>
          <h1 className="text-3xl sm:text-4xl font-bold text-[#244628] tracking-tight">
            {step === 1 && 'Vertel over je park'}
            {step === 2 && 'Stel je marketingmix samen'}
            {step === 3 && 'Jouw AI Marketingplan'}
          </h1>
        </div>

        {/* STAP 1 — PROFIEL */}
        {step === 1 && (
          <div className="bg-white border border-[#e5e2d9] rounded-2xl p-6 max-w-3xl space-y-5">
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="text-xs text-[#777]">Naam van het park</label>
                <Input value={profile.park_name} onChange={e => setProfile(p => ({ ...p, park_name: e.target.value }))}
                  placeholder="Camping De Veluwe" className="mt-1 bg-[#fafaf7] border-[#e5e2d9]" data-testid="mkt-park-name" />
              </div>
              <div>
                <label className="text-xs text-[#777]">Type</label>
                <Select value={profile.park_type} onValueChange={v => setProfile(p => ({ ...p, park_type: v }))}>
                  <SelectTrigger className="mt-1 bg-[#fafaf7] border-[#e5e2d9]" data-testid="mkt-park-type"><SelectValue /></SelectTrigger>
                  <SelectContent className="bg-white">
                    <SelectItem value="camping">Camping</SelectItem>
                    <SelectItem value="vakantiepark">Vakantiepark</SelectItem>
                    <SelectItem value="glamping">Glamping</SelectItem>
                    <SelectItem value="camperplaats">Camperplaats</SelectItem>
                    <SelectItem value="fec">FEC / Entertainment</SelectItem>
                    <SelectItem value="horeca">Horeca</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <label className="text-xs text-[#777]">Regio</label>
                <Input value={profile.region} onChange={e => setProfile(p => ({ ...p, region: e.target.value }))}
                  placeholder="Veluwe, Gelderland" className="mt-1 bg-[#fafaf7] border-[#e5e2d9]" data-testid="mkt-region" />
              </div>
              <div>
                <label className="text-xs text-[#777]">Aantal plaatsen / units</label>
                <Input type="number" value={profile.num_pitches} onChange={e => setProfile(p => ({ ...p, num_pitches: parseInt(e.target.value) || 0 }))}
                  className="mt-1 bg-[#fafaf7] border-[#e5e2d9]" data-testid="mkt-pitches" />
              </div>
            </div>

            <div>
              <label className="text-xs text-[#777] block mb-2">Belangrijkste doelgroepen</label>
              <div className="flex flex-wrap gap-2">
                {TARGET_GROUPS.map(g => (
                  <Chip key={g} label={g} active={profile.target_groups.includes(g)} onClick={() => toggleList('target_groups', g)} testId={`mkt-target-${g.split(' ')[0].toLowerCase()}`} />
                ))}
              </div>
            </div>

            <div>
              <label className="text-xs text-[#777] block mb-2">Wat doe je nu al aan marketing?</label>
              <div className="flex flex-wrap gap-2">
                {CURRENT_CHANNELS.map(c => (
                  <Chip key={c} label={c} active={profile.current_channels.includes(c)} onClick={() => toggleList('current_channels', c)} testId={`mkt-channel-${c.split(' ')[0].toLowerCase()}`} />
                ))}
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="text-xs text-[#777]">Marketingbudget per jaar</label>
                <span className="text-sm font-bold text-[#244628]" data-testid="mkt-budget-value">{eur(profile.annual_budget)}</span>
              </div>
              <Slider value={[profile.annual_budget]} onValueChange={([v]) => setProfile(p => ({ ...p, annual_budget: v }))}
                min={2500} max={75000} step={2500} data-testid="mkt-budget-slider" />
            </div>

            <div>
              <label className="text-xs text-[#777]">Ambitie (optioneel)</label>
              <Textarea rows={2} value={profile.ambition} onChange={e => setProfile(p => ({ ...p, ambition: e.target.value }))}
                placeholder="Bv. laagseizoen beter vullen, meer directe boekingen, internationale gasten trekken..."
                className="mt-1 bg-[#fafaf7] border-[#e5e2d9] text-sm" data-testid="mkt-ambition" />
            </div>

            <div className="flex justify-end pt-2">
              <Button onClick={() => setStep(2)} className="bg-[#0ea5e9] hover:bg-[#0284c7] text-white font-bold" data-testid="mkt-next-btn">
                Naar diensten <ArrowRight size={16} className="ml-2" />
              </Button>
            </div>
          </div>
        )}

        {/* STAP 2 — DIENSTEN */}
        {step === 2 && (
          <div className="grid lg:grid-cols-[1fr_300px] gap-6 items-start">
            <div className="space-y-6">
              {catalog.categories.map(cat => {
                const services = catalog.services.filter(s => s.category === cat.id);
                return (
                  <div key={cat.id}>
                    <div className="mb-2">
                      <h3 className="text-sm font-bold text-[#244628] uppercase tracking-wide">{cat.label}</h3>
                      <p className="text-xs text-[#999]">{cat.description}</p>
                    </div>
                    <div className="grid sm:grid-cols-2 gap-3">
                      {services.map(s => {
                        const active = selected.includes(s.id);
                        return (
                          <button
                            key={s.id}
                            onClick={() => toggleService(s.id)}
                            data-testid={`mkt-service-${s.id}`}
                            className={`text-left p-4 rounded-xl border transition-colors relative ${active
                              ? 'border-[#0ea5e9] bg-[#f0f9ff]' : 'border-[#e5e2d9] bg-white hover:border-[#0ea5e9]/50'}`}
                          >
                            <div className="flex items-start justify-between gap-2 mb-1">
                              <strong className="text-sm text-[#244628] leading-tight">{s.name}</strong>
                              <div className={`w-5 h-5 rounded-full flex-shrink-0 flex items-center justify-center border ${active ? 'bg-[#0ea5e9] border-[#0ea5e9]' : 'border-[#d5d2c9]'}`}>
                                {active && <Check size={12} className="text-white" />}
                              </div>
                            </div>
                            <div className="flex items-center gap-1.5 mb-1.5">
                              <span className={`text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded ${s.supplier === 'ACSI' ? 'bg-[#fef3c7] text-[#92400e]' : 'bg-[#f0ede6] text-[#777]'}`}>
                                {s.supplier}
                              </span>
                              {s.popular && <span className="text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded bg-[#dcfce7] text-[#166534]">Populair</span>}
                            </div>
                            <p className="text-xs text-[#666] leading-relaxed mb-2">{s.description}</p>
                            <div className="text-xs font-semibold text-[#0f766e]">
                              {s.price_setup > 0 && <span>{eur(s.price_setup)} eenmalig</span>}
                              {s.price_setup > 0 && s.price_annual > 0 && <span className="text-[#ccc]"> · </span>}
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

            {/* Sidebar totalen */}
            <div className="lg:sticky lg:top-24 bg-white border border-[#e5e2d9] rounded-2xl p-5" data-testid="mkt-totals">
              <h3 className="text-xs font-bold text-[#333] uppercase tracking-wider mb-3 flex items-center gap-2"><Euro size={13} /> Investering</h3>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between"><span className="text-[#777]">Diensten</span><strong data-testid="mkt-total-count">{totals.count}</strong></div>
                <div className="flex justify-between"><span className="text-[#777]">Eenmalig</span><strong data-testid="mkt-total-setup">{eur(totals.setup)}</strong></div>
                <div className="flex justify-between"><span className="text-[#777]">Per jaar</span><strong data-testid="mkt-total-annual">{eur(totals.annual)}</strong></div>
                <div className="border-t border-[#f0ede6] pt-2 flex justify-between text-[#244628]">
                  <span className="font-semibold">1e jaar totaal</span>
                  <strong data-testid="mkt-total-year1">{eur(totals.setup + totals.annual)}</strong>
                </div>
              </div>
              {profile.annual_budget > 0 && (
                <div className={`mt-3 text-[10px] px-2.5 py-1.5 rounded-lg ${totals.setup + totals.annual > profile.annual_budget ? 'bg-[#fef2f2] text-[#991b1b]' : 'bg-[#f0fdf4] text-[#166534]'}`}>
                  {totals.setup + totals.annual > profile.annual_budget
                    ? `Boven je budget van ${eur(profile.annual_budget)}`
                    : `Past binnen je budget van ${eur(profile.annual_budget)}`}
                </div>
              )}
              <Button onClick={() => setStep(3)} disabled={totals.count === 0}
                className="w-full mt-4 bg-[#0ea5e9] hover:bg-[#0284c7] text-white font-bold" data-testid="mkt-to-plan-btn">
                Naar AI-plan <ArrowRight size={15} className="ml-2" />
              </Button>
              <button onClick={() => setStep(1)} className="w-full mt-2 text-xs text-[#999] hover:text-[#244628]">← Terug naar profiel</button>
            </div>
          </div>
        )}

        {/* STAP 3 — AI PLAN */}
        {step === 3 && (
          <div className="space-y-5 max-w-4xl">
            <div className="bg-white border border-[#e5e2d9] rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
              <div className="text-sm text-[#555]">
                <strong className="text-[#244628]">{profile.park_name || 'Jouw park'}</strong> · {totals.count} diensten ·
                eenmalig <strong>{eur(totals.setup)}</strong> · jaarlijks <strong>{eur(totals.annual)}</strong>
              </div>
              <div className="flex gap-2">
                <Button variant="outline" onClick={() => setStep(2)} data-testid="mkt-edit-services-btn">Diensten aanpassen</Button>
                <Button onClick={generatePlan} disabled={loading} className="bg-[#0ea5e9] hover:bg-[#0284c7] text-white font-bold" data-testid="mkt-generate-plan-btn">
                  {loading ? <><Loader2 className="animate-spin mr-2" size={15} /> AI schrijft plan…</> : <><Sparkles size={15} className="mr-2" /> Genereer AI Marketingplan</>}
                </Button>
              </div>
            </div>

            {plan && (
              <div className="space-y-5" data-testid="mkt-plan-result">
                <div className="bg-[#244628] rounded-2xl p-6 text-white">
                  <h3 className="text-sm font-bold text-[#70C26C] uppercase tracking-wide mb-2 flex items-center gap-2"><Target size={14} /> Positionering</h3>
                  <p className="text-sm leading-relaxed text-white/90">{plan.positionering}</p>
                  {plan.verwachte_impact && (
                    <div className="mt-4 pt-3 border-t border-white/10 flex items-start gap-2 text-sm">
                      <TrendingUp size={15} className="text-[#fbbf24] mt-0.5 flex-shrink-0" />
                      <span className="text-white/90">{plan.verwachte_impact}</span>
                    </div>
                  )}
                </div>

                {plan.kanaal_strategie?.length > 0 && (
                  <div className="bg-white rounded-2xl p-5 border border-[#e5e2d9]">
                    <h3 className="text-sm font-bold text-[#244628] uppercase tracking-wide mb-3 flex items-center gap-2"><Megaphone size={14} /> Kanaalstrategie</h3>
                    <div className="space-y-2.5">
                      {plan.kanaal_strategie.map((k, i) => {
                        const ps = PRIO_STYLE[k.prioriteit] || PRIO_STYLE.middel;
                        return (
                          <div key={i} className="p-3 rounded-xl bg-[#fafaf7] border border-[#e5e2d9]">
                            <div className="flex flex-wrap items-center gap-2 mb-0.5">
                              <strong className="text-sm text-[#244628]">{k.kanaal}</strong>
                              <span className="text-[9px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full" style={{ background: ps.bg, color: ps.color }}>{k.prioriteit}</span>
                            </div>
                            <p className="text-xs text-[#555]">{k.aanpak}</p>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                <div className="grid md:grid-cols-2 gap-5">
                  {plan.quick_wins?.length > 0 && (
                    <div className="bg-white rounded-2xl p-5 border border-[#e5e2d9]">
                      <h3 className="text-sm font-bold text-[#244628] uppercase tracking-wide mb-3 flex items-center gap-2"><Zap size={14} className="text-[#f59e0b]" /> Quick wins (30 dagen)</h3>
                      <ul className="space-y-2">
                        {plan.quick_wins.map((q, i) => (
                          <li key={i} className="flex items-start gap-2 text-xs text-[#555]">
                            <CheckCircle2 size={13} className="text-[#10b981] mt-0.5 flex-shrink-0" /> {q}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                  <div className="bg-white rounded-2xl p-5 border border-[#e5e2d9]">
                    <h3 className="text-sm font-bold text-[#244628] uppercase tracking-wide mb-3 flex items-center gap-2"><Euro size={14} /> Budget-advies</h3>
                    <p className="text-xs text-[#555] leading-relaxed">{plan.budget_advies}</p>
                  </div>
                </div>

                {plan.jaarplanning?.length > 0 && (
                  <div className="bg-white rounded-2xl p-5 border border-[#e5e2d9]">
                    <h3 className="text-sm font-bold text-[#244628] uppercase tracking-wide mb-3 flex items-center gap-2"><CalendarDays size={14} /> Jaarplanning</h3>
                    <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
                      {plan.jaarplanning.map((k, i) => (
                        <div key={i} className="p-3 rounded-xl bg-[#fafaf7] border border-[#e5e2d9]">
                          <div className="text-xs font-bold text-[#0ea5e9] mb-1.5">{k.kwartaal}</div>
                          <ul className="space-y-1">
                            {k.acties.map((a, j) => <li key={j} className="text-[11px] text-[#555] leading-snug">• {a}</li>)}
                          </ul>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {plan.acsi_tip && (
                  <div className="bg-[#fffbeb] border border-[#fcd34d] rounded-2xl p-4 flex items-start gap-3" data-testid="mkt-acsi-tip">
                    <Lightbulb size={16} className="text-[#d97706] mt-0.5 flex-shrink-0" />
                    <div>
                      <div className="text-[10px] uppercase tracking-wider text-[#92400e] font-bold mb-1">ACSI Insider tip</div>
                      <p className="text-xs text-[#78350f]">{plan.acsi_tip}</p>
                    </div>
                  </div>
                )}

                <div className="flex justify-center pb-8">
                  <Button variant="outline" onClick={() => { setPlan(null); setSelected([]); setStep(1); }} data-testid="mkt-reset-btn">
                    <RotateCcw size={14} className="mr-2" /> Nieuw plan
                  </Button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
