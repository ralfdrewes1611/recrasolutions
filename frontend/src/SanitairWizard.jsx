import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { toast } from 'sonner';
import {
  ArrowLeft, ArrowRight, ShowerHead, Loader2, Check, CheckCircle2, Send,
  Sun, BatteryCharging, Ruler, Clock, Sparkles, KeyRound, Euro, Lock,
  Droplets, Waves, ChevronLeft, MapPin, Star,
} from 'lucide-react';
import { Button } from './components/ui/button';
import { Input } from './components/ui/input';
import { Textarea } from './components/ui/textarea';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from './components/ui/dialog';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;
const eur = (n) => `€ ${Number(n || 0).toLocaleString('nl-NL')}`;

export default function SanitairWizard({ onBack }) {
  const [catalog, setCatalog] = useState(null);
  const [choice, setChoice] = useState(null); // 'premium' | 'instap'
  const [smartOn, setSmartOn] = useState(false);
  const [gallery, setGallery] = useState(null); // {fotos, index}
  const [leadOpen, setLeadOpen] = useState(false);
  const [leadSending, setLeadSending] = useState(false);
  const [lead, setLead] = useState({ naam: '', email: '', telefoon: '', bedrijf: '', parknaam: '' });

  useEffect(() => {
    axios.get(`${API}/sanitair/catalog`)
      .then(r => setCatalog(r.data))
      .catch(() => toast.error('Kon Sanitair-catalogus niet laden'));
  }, []);

  const profile = catalog?.profiles?.find(p => p.id === choice);

  const submitLead = async (context) => {
    if (!lead.naam || !lead.email) { toast.error('Naam en e-mail zijn verplicht'); return; }
    setLeadSending(true);
    try {
      await axios.post(`${API}/crm/leads`, {
        naam: lead.naam,
        email: lead.email,
        telefoon: lead.telefoon,
        bedrijf: lead.bedrijf || lead.parknaam,
        flow_type: 'sanitair',
        bron: 'sanitair',
        project_beschrijving: `Sanitair aanvraag: ${context}`,
        investering: profile?.price_from ? `vanaf ${eur(profile.price_from)}` : 'op aanvraag',
        notities: `SANITAIR LEAD · profiel: ${profile?.prijsklasse_label || '-'}${smartOn ? ' · incl. Smart-optiepakket' : ''} · park: ${lead.parknaam || '-'}`,
      });
      toast.success('Aanvraag verzonden, we nemen contact met je op!');
      setLeadOpen(false);
      setLead({ naam: '', email: '', telefoon: '', bedrijf: '', parknaam: '' });
    } catch (e) {
      toast.error('Versturen mislukt: ' + (e.response?.data?.detail || e.message));
    } finally {
      setLeadSending(false);
    }
  };

  if (!catalog) {
    return (
      <div className="min-h-screen bg-[#fafaf7] flex items-center justify-center" data-testid="sanitair-loading">
        <Loader2 className="animate-spin text-[#0891b2]" size={28} />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#fafaf7]" data-testid="sanitair-wizard-page">
      {/* Header */}
      <header className="sticky top-0 z-30 bg-white/90 backdrop-blur border-b border-[#e5e2d9]">
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
          <button onClick={onBack} className="flex items-center gap-2 text-sm text-[#244628] hover:opacity-70" data-testid="san-back-btn">
            <ArrowLeft size={16} /> Terug
          </button>
          <div className="flex items-center gap-2">
            <ShowerHead size={16} className="text-[#0891b2]" />
            <div className="font-bold text-[#244628]">Sanitair</div>
          </div>
          <div className="flex items-center gap-1.5">
            {[1, 2].map(s => <div key={s} className={`w-2 h-2 rounded-full ${(choice ? 2 : 1) >= s ? 'bg-[#0891b2]' : 'bg-[#e5e2d9]'}`} />)}
          </div>
        </div>
      </header>

      <div className="max-w-6xl mx-auto px-6 py-8">
        {/* STAP 1: filtervraag */}
        {!choice && (
          <div data-testid="san-step-filter">
            <div className="text-center max-w-2xl mx-auto mb-10">
              <div className="text-xs text-[#0891b2] font-bold uppercase tracking-wider mb-2">Stap 1 van 2</div>
              <h1 className="text-3xl sm:text-4xl font-bold text-[#244628] tracking-tight mb-3">Waar hecht u het meeste waarde aan?</h1>
              <p className="text-[#777] text-sm">Kies een richting, dan tonen we het bijpassende sanitair-profiel.</p>
            </div>

            <div className="grid sm:grid-cols-2 gap-5 max-w-3xl mx-auto">
              {catalog.profiles.map(p => (
                <button
                  key={p.id}
                  onClick={() => setChoice(p.id)}
                  className="group text-left rounded-3xl overflow-hidden border border-[#e5e2d9] bg-white hover:border-[#0891b2] hover:shadow-xl transition-all"
                  data-testid={`san-choose-${p.id}`}
                >
                  <div className="relative aspect-[16/10] overflow-hidden">
                    <img src={p.hero_image} alt={p.prijsklasse_label} className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105" />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/55 to-transparent" />
                    {p.coming_soon && (
                      <span className="absolute top-3 left-3 text-[10px] font-bold uppercase tracking-wider px-2 py-1 rounded-full bg-[#fef3c7] text-[#92400e]">Binnenkort beschikbaar</span>
                    )}
                    <div className="absolute bottom-3 left-4 right-4">
                      <div className="text-white/80 text-[11px] uppercase tracking-widest">{p.prijsklasse_kort}</div>
                      <div className="text-white text-2xl font-bold">{p.prijsklasse_label}</div>
                    </div>
                  </div>
                  <div className="p-5">
                    <p className="text-sm text-[#555] leading-relaxed mb-3">{p.pitch}</p>
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-semibold text-[#0891b2]">
                        {p.price_from ? `vanaf ${eur(p.price_from)}` : 'Prijs op aanvraag'}
                      </span>
                      <span className="w-8 h-8 rounded-full bg-[#0891b2]/10 text-[#0891b2] flex items-center justify-center group-hover:translate-x-1 transition-transform">
                        <ArrowRight size={15} />
                      </span>
                    </div>
                  </div>
                </button>
              ))}
            </div>

            {/* Maatwerk showcase */}
            {catalog.showcase?.length > 0 && (
              <div className="mt-14 max-w-5xl mx-auto" data-testid="san-showcase">
                <div className="flex items-center gap-3 mb-5">
                  <div className="h-px w-8 bg-[#0891b2]" />
                  <span className="text-xs font-mono tracking-widest text-[#0891b2] uppercase">Maatwerk uitgelicht</span>
                </div>
                <p className="text-sm text-[#777] mb-5 max-w-2xl">Recent geleverd maatwerk, buiten de standaardprofielen. Ter inspiratie voor wat mogelijk is op uw park.</p>
                <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {catalog.showcase.map(sc => (
                    <div key={sc.id} className="rounded-2xl overflow-hidden border border-[#e5e2d9] bg-white" data-testid={`san-showcase-${sc.id}`}>
                      <button onClick={() => setGallery({ fotos: sc.fotos, index: 0 })} className="relative aspect-[16/10] w-full overflow-hidden block">
                        <img src={sc.fotos[0]} alt={sc.parknaam} className="w-full h-full object-cover hover:scale-105 transition-transform duration-500" />
                        <span className="absolute top-2 left-2 flex items-center gap-1 text-[10px] font-medium px-2 py-0.5 rounded-full bg-white/90 text-[#244628]"><MapPin size={10} /> {sc.regio}, {sc.land}</span>
                      </button>
                      <div className="p-4">
                        <h4 className="font-bold text-[#244628] text-sm mb-1">{sc.parknaam}</h4>
                        <p className="text-xs text-[#666] leading-relaxed mb-3">{sc.beschrijving}</p>
                        <button onClick={() => { setChoice('premium'); setTimeout(() => setLeadOpen(true), 100); }} className="text-xs font-semibold text-[#0891b2] hover:underline" data-testid={`san-showcase-cta-${sc.id}`}>
                          Vraag naar de mogelijkheden voor uw park →
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* STAP 2: partnerprofiel detail */}
        {choice && profile && (
          <div data-testid="san-step-detail">
            <button onClick={() => { setChoice(null); setSmartOn(false); }} className="flex items-center gap-1 text-sm text-[#777] hover:text-[#244628] mb-5" data-testid="san-change-choice">
              <ChevronLeft size={15} /> Andere keuze
            </button>

            <div className="grid lg:grid-cols-[1fr_340px] gap-6 items-start">
              {/* Left: profiel */}
              <div className="space-y-5">
                <div className="rounded-3xl overflow-hidden border border-[#e5e2d9] bg-white">
                  <div className="relative aspect-[16/8] overflow-hidden">
                    <img src={profile.hero_image} alt={profile.partnernaam} className="w-full h-full object-cover" />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
                    <div className="absolute bottom-4 left-5 right-5">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-[#0891b2] text-white">{profile.prijsklasse_label}</span>
                        {profile.coming_soon && <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-[#fef3c7] text-[#92400e]">Binnenkort</span>}
                      </div>
                      <h1 className="text-white text-2xl font-bold">{profile.type_unit}</h1>
                    </div>
                  </div>
                  <div className="p-6">
                    <p className="text-[#333] text-[15px] leading-relaxed mb-1 font-medium">{profile.pitch}</p>
                    <p className="text-xs text-[#777] mb-5">{profile.doelgroep}</p>

                    {/* Specs */}
                    <div className="grid sm:grid-cols-2 gap-3" data-testid="san-specs">
                      <Spec icon={Sun} label="Solar-ready" value={profile.solar_ready_tekst} />
                      <Spec icon={BatteryCharging} label="Accu" value={profile.accu_optie_tekst} />
                      <Spec icon={Droplets} label="Riool" value={profile.rioolaansluiting} />
                      <Spec icon={Waves} label="Water" value={profile.wateraansluiting} />
                      <Spec icon={Ruler} label="Afmetingen" value={profile.afmetingen} />
                      <Spec icon={Clock} label="Levertijd" value={profile.levertijd} />
                    </div>

                    {/* USP's */}
                    <div className="grid sm:grid-cols-2 gap-2 mt-5">
                      {profile.usps.map((u, i) => (
                        <div key={i} className="flex items-start gap-2 bg-[#fafaf7] p-2.5 rounded-xl border border-[#e5e2d9]">
                          <CheckCircle2 size={16} className="text-[#0891b2] flex-shrink-0 mt-0.5" />
                          <span className="text-xs text-[#333]">{u}</span>
                        </div>
                      ))}
                    </div>

                    {/* Foto's */}
                    {profile.fotos?.length > 0 && (
                      <div className="grid grid-cols-3 gap-2 mt-5" data-testid="san-photos">
                        {profile.fotos.map((f, i) => (
                          <button key={i} onClick={() => setGallery({ fotos: profile.fotos, index: i })} className="aspect-square rounded-xl overflow-hidden">
                            <img src={f} alt={`foto ${i + 1}`} className="w-full h-full object-cover hover:scale-105 transition-transform" />
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                {/* PMS toegang badge */}
                {profile.pms_access && (
                  <div className="rounded-2xl border border-[#0891b2]/25 bg-[#ecfeff] p-5 flex items-start gap-3" data-testid="san-pms-badge">
                    <div className="w-10 h-10 rounded-xl bg-[#0891b2]/15 flex items-center justify-center flex-shrink-0">
                      <KeyRound size={18} className="text-[#0891b2]" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="font-bold text-[#244628] text-sm">{catalog.pms_badge.titel}</h3>
                        <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-[#0891b2] text-white">{catalog.pms_badge.tier}</span>
                      </div>
                      <p className="text-xs text-[#155e63] leading-relaxed mt-1">{catalog.pms_badge.beschrijving}</p>
                    </div>
                  </div>
                )}

                {/* Toekomstige modules */}
                {catalog.future_modules?.length > 0 && (
                  <div className="rounded-2xl border border-[#e5e2d9] bg-white p-5" data-testid="san-future">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-[#777] mb-3">Uit te breiden modules</h3>
                    <div className="grid sm:grid-cols-2 gap-3">
                      {catalog.future_modules.map(m => (
                        <div key={m.key} className="flex items-center gap-3 p-2 rounded-xl bg-[#fafaf7] border border-[#e5e2d9]">
                          <img src={m.image} alt={m.label} className="w-14 h-14 rounded-lg object-cover flex-shrink-0" />
                          <div>
                            <div className="text-sm font-semibold text-[#244628] flex items-center gap-1">{m.label} <span className="text-[9px] text-[#999] font-normal">binnenkort</span></div>
                            <p className="text-[11px] text-[#777] leading-snug">{m.desc}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Right: prijs + smart + CTA */}
              <div className="lg:sticky lg:top-24 space-y-4">
                <div className="bg-white border border-[#e5e2d9] rounded-2xl p-5" data-testid="san-summary">
                  <h3 className="text-xs font-bold text-[#333] uppercase tracking-wider mb-3 flex items-center gap-2"><Euro size={13} /> Investering</h3>
                  {profile.price_from ? (
                    <>
                      <div className="flex items-end justify-between">
                        <span className="text-[#777] text-sm">Unit vanaf</span>
                        <strong className="text-[#244628] text-lg" data-testid="san-price">{eur(profile.price_from)}</strong>
                      </div>
                      {profile.lease_from && (
                        <div className="flex items-end justify-between mt-1">
                          <span className="text-[#777] text-sm">Lease vanaf</span>
                          <strong className="text-[#b45309]">{eur(profile.lease_from)}/mnd</strong>
                        </div>
                      )}
                    </>
                  ) : (
                    <div className="text-sm text-[#777] flex items-center gap-2"><Lock size={13} /> Prijs op aanvraag</div>
                  )}

                  {/* Smart bundel toggle (alleen premium) */}
                  {!profile.coming_soon && catalog.smart_bundle && (
                    <button
                      onClick={() => setSmartOn(v => !v)}
                      className={`w-full mt-4 text-left p-3 rounded-xl border transition-colors ${smartOn ? 'border-[#0891b2] bg-[#ecfeff]' : 'border-[#e5e2d9] bg-[#fafaf7] hover:border-[#0891b2]/50'}`}
                      data-testid="san-smart-toggle"
                    >
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <span className="text-sm font-bold text-[#244628] flex items-center gap-1.5"><Sparkles size={14} className="text-[#0891b2]" /> {catalog.smart_bundle.name}</span>
                        <div className={`w-5 h-5 rounded-full flex-shrink-0 flex items-center justify-center border ${smartOn ? 'bg-[#0891b2] border-[#0891b2]' : 'border-[#d5d2c9]'}`}>
                          {smartOn && <Check size={12} className="text-white" />}
                        </div>
                      </div>
                      <p className="text-[11px] text-[#666] leading-snug mb-2">{catalog.smart_bundle.beschrijving}</p>
                      <ul className="space-y-1 mb-2">
                        {catalog.smart_bundle.opties.map(o => (
                          <li key={o.key} className="flex items-start gap-1.5 text-[11px] text-[#555]">
                            <Star size={10} className="text-[#0891b2] mt-0.5 flex-shrink-0" /> {o.label}
                          </li>
                        ))}
                      </ul>
                      <div className="text-xs font-semibold text-[#0891b2]">+ {eur(catalog.smart_bundle.price_from)} · {eur(catalog.smart_bundle.lease_from)}/mnd</div>
                    </button>
                  )}

                  <Button
                    onClick={() => { setLead(l => ({ ...l, parknaam: '' })); setLeadOpen(true); }}
                    className="w-full mt-4 bg-[#0891b2] hover:bg-[#0e7490] text-white font-bold"
                    data-testid="san-request-btn"
                  >
                    <Send size={15} className="mr-2" /> Vraag aan
                  </Button>
                  <p className="text-[10px] text-[#aaa] mt-2 text-center">Indicatieve prijzen, definitieve offerte in overleg.</p>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Foto lightbox */}
      <Dialog open={!!gallery} onOpenChange={(o) => !o && setGallery(null)}>
        <DialogContent className="bg-black/95 border-none max-w-3xl p-2" data-testid="san-gallery">
          {gallery && (
            <img src={gallery.fotos[gallery.index]} alt="foto" className="w-full h-auto rounded-lg max-h-[80vh] object-contain" />
          )}
        </DialogContent>
      </Dialog>

      {/* Lead modal */}
      <Dialog open={leadOpen} onOpenChange={setLeadOpen}>
        <DialogContent className="bg-white max-w-md" data-testid="san-lead-modal">
          <DialogHeader>
            <DialogTitle className="text-[#244628]">Sanitair aanvragen</DialogTitle>
            <DialogDescription className="text-xs text-[#777]">
              {profile ? `${profile.prijsklasse_label} sanitair${smartOn ? ' incl. Smart-optiepakket' : ''}` : 'Vrijblijvende aanvraag'}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <Input placeholder="Naam *" value={lead.naam} onChange={e => setLead(l => ({ ...l, naam: e.target.value }))} className="bg-[#fafaf7] border-[#e5e2d9]" data-testid="san-lead-naam" />
            <Input placeholder="E-mail *" type="email" value={lead.email} onChange={e => setLead(l => ({ ...l, email: e.target.value }))} className="bg-[#fafaf7] border-[#e5e2d9]" data-testid="san-lead-email" />
            <Input placeholder="Telefoon" value={lead.telefoon} onChange={e => setLead(l => ({ ...l, telefoon: e.target.value }))} className="bg-[#fafaf7] border-[#e5e2d9]" data-testid="san-lead-telefoon" />
            <Input placeholder="Parknaam" value={lead.parknaam} onChange={e => setLead(l => ({ ...l, parknaam: e.target.value }))} className="bg-[#fafaf7] border-[#e5e2d9]" data-testid="san-lead-parknaam" />
            <Textarea placeholder="Wensen / opmerkingen (optioneel)" rows={2} value={lead.opmerking || ''} onChange={e => setLead(l => ({ ...l, opmerking: e.target.value }))} className="bg-[#fafaf7] border-[#e5e2d9] text-sm" data-testid="san-lead-opmerking" />
            <Button onClick={() => submitLead(`${profile?.prijsklasse_label || ''} unit${smartOn ? ' + smart-pakket' : ''}${lead.opmerking ? ' · ' + lead.opmerking : ''}`)} disabled={leadSending} className="w-full bg-[#0891b2] hover:bg-[#0e7490] text-white font-bold" data-testid="san-lead-submit">
              {leadSending ? <Loader2 className="animate-spin" size={15} /> : <><Send size={14} className="mr-2" /> Verstuur aanvraag</>}
            </Button>
            <p className="text-[10px] text-[#aaa] text-center">Je aanvraag wordt geregistreerd in het RECRA CRM.</p>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function Spec({ icon: Icon, label, value }) {
  return (
    <div className="flex items-start gap-2.5 bg-[#fafaf7] p-3 rounded-xl border border-[#e5e2d9]">
      <Icon size={16} className="text-[#0891b2] flex-shrink-0 mt-0.5" />
      <div>
        <div className="text-[10px] uppercase tracking-wide text-[#999] font-semibold">{label}</div>
        <div className="text-xs text-[#333] leading-snug">{value}</div>
      </div>
    </div>
  );
}
