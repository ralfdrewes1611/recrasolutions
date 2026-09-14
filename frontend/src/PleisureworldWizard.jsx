import React, { useEffect, useMemo, useState } from 'react';
import axios from 'axios';
import { toast } from 'sonner';
import {
  ArrowLeft, Calendar, MapPin, Clock, Loader2, ExternalLink, Ticket, Send,
  Sparkles, Users, Bus, GraduationCap, PartyPopper, ChevronRight, Globe, Heart,
} from 'lucide-react';
import { Button } from './components/ui/button';
import { Input } from './components/ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from './components/ui/dialog';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;
const ACCENT = '#e4572e';

const TYPE_ICON = { kennistafel: GraduationCap, groepsreis: Bus, netwerk: PartyPopper };

export default function PleisureworldWizard({ onBack }) {
  const [data, setData] = useState(null);
  const [filter, setFilter] = useState('alles');
  const [active, setActive] = useState(null); // event in detail modal
  const [leadFor, setLeadFor] = useState(null); // event for interest lead
  const [sending, setSending] = useState(false);
  const [lead, setLead] = useState({ naam: '', email: '', telefoon: '', bedrijf: '' });

  useEffect(() => {
    axios.get(`${API}/pleisureworld/catalog`)
      .then(r => setData(r.data))
      .catch(() => toast.error('Kon Pleisureworld-events niet laden'));
  }, []);

  const events = useMemo(() => {
    if (!data) return [];
    return filter === 'alles' ? data.events : data.events.filter(e => e.type === filter);
  }, [data, filter]);

  const submitLead = async () => {
    if (!lead.naam || !lead.email) { toast.error('Naam en e-mail zijn verplicht'); return; }
    setSending(true);
    try {
      await axios.post(`${API}/crm/leads`, {
        naam: lead.naam, email: lead.email, telefoon: lead.telefoon, bedrijf: lead.bedrijf,
        flow_type: 'pleisureworld', bron: 'pleisureworld',
        project_beschrijving: `Interesse in Pleisureworld event: ${leadFor?.title}`,
        notities: `PLEISUREWORLD · ${leadFor?.type_label} · ${leadFor?.date_label} · ${leadFor?.location?.name}`,
      });
      toast.success('Bedankt! Pleisureworld neemt contact met je op.');
      setLeadFor(null);
      setLead({ naam: '', email: '', telefoon: '', bedrijf: '' });
    } catch (e) {
      toast.error('Versturen mislukt: ' + (e.response?.data?.detail || e.message));
    } finally { setSending(false); }
  };

  if (!data) {
    return (
      <div className="min-h-screen bg-[#faf7f5] flex items-center justify-center" data-testid="pw-loading">
        <Loader2 className="animate-spin" size={28} style={{ color: ACCENT }} />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#faf7f5]" data-testid="pleisureworld-page">
      {/* Header */}
      <header className="sticky top-0 z-30 bg-white/90 backdrop-blur border-b border-[#eadfd8]">
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
          <button onClick={onBack} className="flex items-center gap-2 text-sm text-[#3a2a20] hover:opacity-70" data-testid="pw-back-btn">
            <ArrowLeft size={16} /> Terug
          </button>
          <div className="flex items-center gap-2 font-bold text-[#3a2a20]">
            <Sparkles size={16} style={{ color: ACCENT }} /> Pleisureworld
          </div>
          <a href={data.intro.website_url} target="_blank" rel="noreferrer" className="text-xs text-[#8a7568] hover:text-[#3a2a20] flex items-center gap-1" data-testid="pw-website-link">
            <Globe size={13} /> pleisureworld.nl
          </a>
        </div>
      </header>

      {/* Hero */}
      <div className="relative overflow-hidden" style={{ background: 'linear-gradient(135deg,#2a1a12 0%,#4a2a1a 100%)' }}>
        <div className="max-w-6xl mx-auto px-6 py-14 relative z-10">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-widest px-3 py-1 rounded-full mb-4" style={{ background: ACCENT, color: '#fff' }}>
            <Users size={12} /> Community & kennis
          </span>
          <h1 className="text-4xl sm:text-5xl font-bold text-white tracking-tight mb-4 max-w-2xl">{data.intro.tagline}</h1>
          <p className="text-white/70 text-sm sm:text-base max-w-2xl leading-relaxed">{data.intro.beschrijving}</p>
        </div>
        <div className="absolute -right-16 -top-16 w-72 h-72 rounded-full blur-3xl opacity-30" style={{ background: ACCENT }} />
      </div>

      <div className="max-w-6xl mx-auto px-6 py-10">
        {/* Filter chips */}
        <div className="flex flex-wrap gap-2 mb-8" data-testid="pw-filters">
          {data.types.map(t => (
            <button
              key={t.key}
              onClick={() => setFilter(t.key)}
              className={`text-sm font-medium px-4 py-2 rounded-full border transition-colors ${filter === t.key ? 'text-white border-transparent' : 'bg-white text-[#5a463a] border-[#eadfd8] hover:border-[#e4572e]/50'}`}
              style={filter === t.key ? { background: ACCENT } : {}}
              data-testid={`pw-filter-${t.key}`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Events grid */}
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6" data-testid="pw-events-grid">
          {events.map(ev => {
            const Icon = TYPE_ICON[ev.type] || Calendar;
            return (
              <div key={ev.id} className="group rounded-3xl overflow-hidden border border-[#eadfd8] bg-white hover:shadow-xl transition-all flex flex-col" data-testid={`pw-event-${ev.id}`}>
                <button onClick={() => setActive(ev)} className="relative aspect-[16/10] overflow-hidden block text-left">
                  <img src={ev.image} alt={ev.title} className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105" />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent" />
                  <span className="absolute top-3 left-3 inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full text-white" style={{ background: ACCENT }}>
                    <Icon size={11} /> {ev.type_label}
                  </span>
                  {ev.featured && <span className="absolute top-3 right-3 text-[10px] font-bold uppercase tracking-wider px-2 py-1 rounded-full bg-white/90 text-[#3a2a20]">Uitgelicht</span>}
                </button>
                <div className="p-5 flex flex-col flex-1">
                  <div className="flex items-center gap-1.5 text-xs font-semibold mb-2" style={{ color: ACCENT }}>
                    <Calendar size={13} /> {ev.date_label}
                  </div>
                  <h3 className="font-bold text-[#3a2a20] text-[15px] leading-snug mb-1.5">{ev.title}</h3>
                  <div className="flex items-center gap-1 text-xs text-[#8a7568] mb-3">
                    <MapPin size={12} /> {ev.location.name}, {ev.location.city}
                  </div>
                  <p className="text-xs text-[#6a564a] leading-relaxed line-clamp-3 mb-4 flex-1">{ev.description}</p>
                  <button onClick={() => setActive(ev)} className="mt-auto flex items-center justify-between text-sm font-semibold text-[#3a2a20] hover:opacity-70" data-testid={`pw-detail-${ev.id}`}>
                    Bekijk & boeken <ChevronRight size={16} style={{ color: ACCENT }} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* Word lid */}
        <div className="mt-12 rounded-3xl p-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-5" style={{ background: 'linear-gradient(135deg,#3a2a20,#5a3a28)' }} data-testid="pw-membership">
          <div>
            <h3 className="text-white text-xl font-bold mb-1">Word lid van de Pleisureworld community</h3>
            <p className="text-white/70 text-sm max-w-xl">Toegang tot alle kennistafels, netwerkevents en inspiratiereizen, plus het netwerk van experts en collega-ondernemers.</p>
          </div>
          <a href={data.intro.partner_worden_url} target="_blank" rel="noreferrer" data-testid="pw-membership-btn">
            <Button className="font-bold text-white whitespace-nowrap" style={{ background: ACCENT }}>
              <Heart size={15} className="mr-2" /> Meer informatie
            </Button>
          </a>
        </div>
      </div>

      {/* Event detail modal */}
      <Dialog open={!!active} onOpenChange={(o) => !o && setActive(null)}>
        <DialogContent className="bg-white max-w-2xl p-0 overflow-hidden max-h-[90vh] overflow-y-auto" data-testid="pw-detail-modal">
          {active && (
            <div>
              <div className="relative aspect-[16/9]">
                <img src={active.image} alt={active.title} className="w-full h-full object-cover" />
                <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
                <span className="absolute top-4 left-4 inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full text-white" style={{ background: ACCENT }}>
                  {active.type_label}
                </span>
                <div className="absolute bottom-4 left-5 right-5">
                  <div className="text-white/80 text-xs mb-1">{active.subtitle}</div>
                  <h2 className="text-white text-xl font-bold leading-tight">{active.title}</h2>
                </div>
              </div>
              <div className="p-6">
                {/* meta */}
                <div className="grid sm:grid-cols-2 gap-3 mb-5">
                  <Meta icon={Calendar} label="Datum" value={active.date_label} />
                  <Meta icon={Clock} label="Duur" value={active.duur} />
                  <Meta icon={MapPin} label="Locatie" value={`${active.location.name}, ${active.location.city}`} />
                  {active.start_point && <Meta icon={Bus} label="Vertrek" value={active.start_point} />}
                </div>

                <p className="text-sm text-[#5a463a] leading-relaxed mb-5">{active.description}</p>

                {/* highlights */}
                <div className="grid sm:grid-cols-2 gap-2 mb-5">
                  {active.highlights.map((h, i) => (
                    <div key={i} className="flex items-start gap-2 bg-[#faf7f5] p-2.5 rounded-xl border border-[#eadfd8]">
                      <Sparkles size={14} style={{ color: ACCENT }} className="flex-shrink-0 mt-0.5" />
                      <span className="text-xs text-[#3a2a20]">{h}</span>
                    </div>
                  ))}
                </div>

                {/* map */}
                <div className="rounded-2xl overflow-hidden border border-[#eadfd8] mb-5" data-testid="pw-detail-map">
                  <iframe
                    title={`Kaart ${active.location.name}`}
                    src={`https://www.google.com/maps?q=${encodeURIComponent(active.location.maps_query)}&output=embed`}
                    className="w-full h-48 border-0"
                    loading="lazy"
                  />
                </div>

                {/* CTA's */}
                <div className="flex flex-col sm:flex-row gap-2">
                  <a href={active.book_url} target="_blank" rel="noreferrer" className="flex-1" data-testid="pw-book-btn">
                    <Button className="w-full font-bold text-white" style={{ background: ACCENT }}>
                      <Ticket size={15} className="mr-2" /> Boek jouw ticket
                    </Button>
                  </a>
                  <a href={active.info_url} target="_blank" rel="noreferrer" className="flex-1" data-testid="pw-info-btn">
                    <Button variant="outline" className="w-full font-semibold border-[#eadfd8] text-[#3a2a20]">
                      <ExternalLink size={15} className="mr-2" /> Meer informatie
                    </Button>
                  </a>
                </div>
                <button
                  onClick={() => { setActive(null); setTimeout(() => setLeadFor(active), 150); }}
                  className="w-full mt-3 text-sm font-medium text-[#8a7568] hover:text-[#3a2a20]"
                  data-testid="pw-interest-btn"
                >
                  Of laat je gegevens achter, dan nemen we contact op →
                </button>
                <p className="text-[10px] text-[#b7a99e] mt-2 text-center">{active.price_label}</p>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Interest lead modal */}
      <Dialog open={!!leadFor} onOpenChange={(o) => !o && setLeadFor(null)}>
        <DialogContent className="bg-white max-w-md" data-testid="pw-lead-modal">
          <DialogHeader>
            <DialogTitle className="text-[#3a2a20]">Interesse in dit event</DialogTitle>
            <DialogDescription className="text-xs text-[#8a7568]">{leadFor?.title}</DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <Input placeholder="Naam *" value={lead.naam} onChange={e => setLead(l => ({ ...l, naam: e.target.value }))} className="bg-[#faf7f5] border-[#eadfd8]" data-testid="pw-lead-naam" />
            <Input placeholder="E-mail *" type="email" value={lead.email} onChange={e => setLead(l => ({ ...l, email: e.target.value }))} className="bg-[#faf7f5] border-[#eadfd8]" data-testid="pw-lead-email" />
            <Input placeholder="Telefoon" value={lead.telefoon} onChange={e => setLead(l => ({ ...l, telefoon: e.target.value }))} className="bg-[#faf7f5] border-[#eadfd8]" data-testid="pw-lead-telefoon" />
            <Input placeholder="Parknaam / bedrijf" value={lead.bedrijf} onChange={e => setLead(l => ({ ...l, bedrijf: e.target.value }))} className="bg-[#faf7f5] border-[#eadfd8]" data-testid="pw-lead-bedrijf" />
            <Button onClick={submitLead} disabled={sending} className="w-full font-bold text-white" style={{ background: ACCENT }} data-testid="pw-lead-submit">
              {sending ? <Loader2 className="animate-spin" size={15} /> : <><Send size={14} className="mr-2" /> Verstuur</>}
            </Button>
            <p className="text-[10px] text-[#b7a99e] text-center">Je gegevens worden geregistreerd in het RECRA CRM (bron: Pleisureworld).</p>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function Meta({ icon: Icon, label, value }) {
  return (
    <div className="flex items-start gap-2.5 bg-[#faf7f5] p-3 rounded-xl border border-[#eadfd8]">
      <Icon size={16} style={{ color: '#e4572e' }} className="flex-shrink-0 mt-0.5" />
      <div>
        <div className="text-[10px] uppercase tracking-wide text-[#b7a99e] font-semibold">{label}</div>
        <div className="text-xs text-[#3a2a20] leading-snug">{value}</div>
      </div>
    </div>
  );
}
