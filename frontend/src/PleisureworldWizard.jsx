import React, { useEffect, useMemo, useState, useCallback } from 'react';
import axios from 'axios';
import { toast } from 'sonner';
import {
  ArrowLeft, Calendar, MapPin, Clock, Loader2, ExternalLink, Ticket, Send,
  Users, Bus, GraduationCap, PartyPopper, ChevronRight, Globe, Heart,
  Linkedin, Building2, UserPlus, Settings, Truck, Tent, Utensils, BedDouble, Coffee, CheckCircle2, Flag,
} from 'lucide-react';
import { Button } from './components/ui/button';
import { Input } from './components/ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from './components/ui/dialog';
import PleisureworldAdmin from './PleisureworldAdmin';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;
const ACCENT = '#e4572e';
const TYPE_ICON = { kennistafel: GraduationCap, groepsreis: Bus, netwerk: PartyPopper };

const initials = (n = '') => n.split(' ').filter(Boolean).slice(0, 2).map(w => w[0]).join('').toUpperCase();
const avatarColor = (t) => (t === 'leverancier' ? { bg: '#fef3c7', fg: '#b45309' } : { bg: '#d1fae5', fg: '#047857' });

export default function PleisureworldWizard({ onBack }) {
  const [data, setData] = useState(null);
  const [filter, setFilter] = useState('alles');
  const [active, setActive] = useState(null);
  const [selPerson, setSelPerson] = useState(null);
  const [regType, setRegType] = useState(null); // 'leverancier' | 'eigenaar'
  const [reg, setReg] = useState({ naam: '', organisatie: '', functie: '', linkedin_url: '', community_url: '' });
  const [sending, setSending] = useState(false);
  const [showAdmin, setShowAdmin] = useState(false);

  const load = useCallback(() => {
    return axios.get(`${API}/pleisureworld/catalog`)
      .then(r => {
        setData(r.data);
        setActive(prev => prev ? r.data.events.find(e => e.id === prev.id) || null : null);
        return r.data;
      })
      .catch(() => toast.error('Kon Pleisureworld-events niet laden'));
  }, []);

  useEffect(() => { load(); }, [load]);

  const events = useMemo(() => {
    if (!data) return [];
    return filter === 'alles' ? data.events : data.events.filter(e => e.type === filter);
  }, [data, filter]);

  const submitReg = async () => {
    if (!reg.naam) { toast.error('Naam is verplicht'); return; }
    setSending(true);
    try {
      await axios.post(`${API}/pleisureworld/events/${active.id}/participants`, { ...reg, deelnemer_type: regType });
      // ook als lead registreren voor opvolging
      axios.post(`${API}/crm/leads`, {
        naam: reg.naam, email: '', bedrijf: reg.organisatie,
        flow_type: 'pleisureworld', bron: 'pleisureworld',
        project_beschrijving: `Aanmelding (${regType}) voor: ${active.title}`,
        notities: `PLEISUREWORLD aanmelding · ${reg.organisatie} · ${reg.functie}`,
      }).catch(() => {});
      toast.success('Je staat op de deelnemerslijst!');
      setRegType(null);
      setReg({ naam: '', organisatie: '', functie: '', linkedin_url: '', community_url: '' });
      await load();
    } catch (e) {
      toast.error(e.response?.data?.detail || 'Aanmelden mislukt');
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
      <header className="sticky top-0 z-30 bg-white/90 backdrop-blur border-b border-[#eadfd8]">
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
          <button onClick={onBack} className="flex items-center gap-2 text-sm text-[#3a2a20] hover:opacity-70" data-testid="pw-back-btn">
            <ArrowLeft size={16} /> Terug
          </button>
          <img src="/pleisureworld-logo.png" alt="Pleisureworld" className="h-7" />
          <button onClick={() => setShowAdmin(true)} className="text-xs text-[#8a7568] hover:text-[#3a2a20] flex items-center gap-1.5" data-testid="pw-admin-open">
            <Settings size={14} /> Beheer
          </button>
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
        <div className="flex flex-wrap gap-2 mb-8" data-testid="pw-filters">
          {data.types.map(t => (
            <button key={t.key} onClick={() => setFilter(t.key)}
              className={`text-sm font-medium px-4 py-2 rounded-full border transition-colors ${filter === t.key ? 'text-white border-transparent' : 'bg-white text-[#5a463a] border-[#eadfd8] hover:border-[#e4572e]/50'}`}
              style={filter === t.key ? { background: ACCENT } : {}} data-testid={`pw-filter-${t.key}`}>
              {t.label}
            </button>
          ))}
        </div>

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
                  <span className="absolute bottom-3 right-3 inline-flex items-center gap-1 text-[10px] font-bold px-2 py-1 rounded-full bg-white/90 text-[#3a2a20]" data-testid={`pw-spots-${ev.id}`}>
                    <Users size={11} /> {ev.bezet_totaal}/{ev.plekken_totaal} plekken
                  </span>
                </button>
                <div className="p-5 flex flex-col flex-1">
                  <div className="flex items-center gap-1.5 text-xs font-semibold mb-2" style={{ color: ACCENT }}>
                    <Calendar size={13} /> {ev.date_label}
                  </div>
                  <h3 className="font-bold text-[#3a2a20] text-[15px] leading-snug mb-1.5">{ev.title}</h3>
                  <div className="flex items-center gap-1 text-xs text-[#8a7568] mb-3">
                    <MapPin size={12} /> {ev.location.name}, {ev.location.city}
                  </div>
                  {/* mini avatars */}
                  <div className="flex items-center gap-1 mb-3">
                    <AvatarStack participants={ev.participants} />
                  </div>
                  <button onClick={() => setActive(ev)} className="mt-auto flex items-center justify-between text-sm font-semibold text-[#3a2a20] hover:opacity-70" data-testid={`pw-detail-${ev.id}`}>
                    Bekijk, deelnemers & boeken <ChevronRight size={16} style={{ color: ACCENT }} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        <div className="mt-12 rounded-3xl p-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-5" style={{ background: 'linear-gradient(135deg,#3a2a20,#5a3a28)' }} data-testid="pw-membership">
          <div>
            <h3 className="text-white text-xl font-bold mb-1">Word lid van de Pleisureworld community</h3>
            <p className="text-white/70 text-sm max-w-xl">Toegang tot alle kennistafels, netwerkevents en inspiratiereizen, plus het netwerk van experts en collega-ondernemers.</p>
          </div>
          <a href={data.intro.partner_worden_url} target="_blank" rel="noreferrer" data-testid="pw-membership-btn">
            <Button className="font-bold text-white whitespace-nowrap" style={{ background: ACCENT }}><Heart size={15} className="mr-2" /> Meer informatie</Button>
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
                <span className="absolute top-4 left-4 inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full text-white" style={{ background: ACCENT }}>{active.type_label}</span>
                <div className="absolute bottom-4 left-5 right-5">
                  <div className="text-white/80 text-xs mb-1">{active.subtitle}</div>
                  <h2 className="text-white text-xl font-bold leading-tight">{active.title}</h2>
                </div>
              </div>
              <div className="p-6">
                <div className="grid sm:grid-cols-2 gap-3 mb-5">
                  <Meta icon={Calendar} label="Datum" value={active.date_label} />
                  <Meta icon={Clock} label="Duur" value={active.duur} />
                  <Meta icon={MapPin} label="Locatie" value={`${active.location.name}, ${active.location.city}`} />
                  {active.start_point && <Meta icon={Bus} label="Vertrek" value={active.start_point} />}
                </div>

                <p className="text-sm text-[#5a463a] leading-relaxed mb-5">{active.description}</p>

                {/* Capaciteit */}
                <div className="grid sm:grid-cols-2 gap-3 mb-5" data-testid="pw-capacity">
                  <CapacityBar icon={Truck} label="Leveranciers" count={active.leveranciers_count} max={active.max_leveranciers} />
                  <CapacityBar icon={Tent} label="Camping / resort eigenaren" count={active.eigenaren_count} max={active.max_eigenaren} />
                </div>

                {/* Deelnemers */}
                <div className="mb-5" data-testid="pw-participants">
                  <div className="flex items-center gap-2 mb-3">
                    <Users size={15} style={{ color: ACCENT }} />
                    <h3 className="text-sm font-bold text-[#3a2a20]">Wie gaan er mee ({active.bezet_totaal})</h3>
                  </div>
                  {(active.participants || []).length === 0 ? (
                    <p className="text-xs text-[#8a7568]">Nog geen aanmeldingen, wees de eerste!</p>
                  ) : (
                    <div className="grid sm:grid-cols-2 gap-2">
                      {active.participants.map(p => {
                        const c = avatarColor(p.deelnemer_type);
                        return (
                          <button key={p.id} onClick={() => setSelPerson(p)} className="flex items-center gap-3 bg-[#faf7f5] hover:bg-[#f2e9e3] border border-[#eadfd8] rounded-xl p-2.5 text-left transition-colors" data-testid={`pw-person-${p.id}`}>
                            <span className="w-9 h-9 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0" style={{ background: c.bg, color: c.fg }}>{initials(p.naam)}</span>
                            <div className="min-w-0">
                              <div className="text-sm font-medium text-[#3a2a20] truncate">{p.naam}</div>
                              <div className="text-[11px] text-[#8a7568] truncate">{p.organisatie || (p.deelnemer_type === 'leverancier' ? 'Leverancier' : 'Camping / resort')}</div>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Reisprogramma */}
                {active.itinerary?.length > 0 && (
                  <div className="mb-5" data-testid="pw-itinerary">
                    <div className="flex items-center gap-2 mb-3">
                      <Bus size={15} style={{ color: ACCENT }} />
                      <h3 className="text-sm font-bold text-[#3a2a20]">Reisprogramma</h3>
                    </div>
                    <Itinerary stops={active.itinerary} />
                  </div>
                )}

                {/* Aanmelden */}
                <div className="flex flex-col sm:flex-row gap-2 mb-3">
                  <Button onClick={() => setRegType('eigenaar')} disabled={active.beschikbaar_eigenaren <= 0} className="flex-1 text-white font-semibold disabled:opacity-40" style={{ background: ACCENT }} data-testid="pw-reg-eigenaar">
                    <Tent size={15} className="mr-2" /> {active.beschikbaar_eigenaren > 0 ? 'Aanmelden als eigenaar' : 'Vol (eigenaren)'}
                  </Button>
                  <Button onClick={() => setRegType('leverancier')} disabled={active.beschikbaar_leveranciers <= 0} variant="outline" className="flex-1 font-semibold border-[#eadfd8] text-[#3a2a20] disabled:opacity-40" data-testid="pw-reg-leverancier">
                    <Truck size={15} className="mr-2" /> {active.beschikbaar_leveranciers > 0 ? 'Aanmelden als leverancier' : 'Vol (leveranciers)'}
                  </Button>
                </div>

                {/* Boeken */}
                <div className="flex flex-col sm:flex-row gap-2">
                  <a href={active.book_url} target="_blank" rel="noreferrer" className="flex-1" data-testid="pw-book-btn">
                    <Button className="w-full font-bold text-white" style={{ background: '#3a2a20' }}><Ticket size={15} className="mr-2" /> Boek jouw ticket</Button>
                  </a>
                  <a href={active.info_url} target="_blank" rel="noreferrer" className="flex-1" data-testid="pw-info-btn">
                    <Button variant="outline" className="w-full font-semibold border-[#eadfd8] text-[#3a2a20]"><ExternalLink size={15} className="mr-2" /> Meer info</Button>
                  </a>
                </div>

                {/* map */}
                <div className="rounded-2xl overflow-hidden border border-[#eadfd8] mt-5" data-testid="pw-detail-map">
                  <iframe title={`Kaart ${active.location.name}`} src={`https://www.google.com/maps?q=${encodeURIComponent(active.location.maps_query)}&output=embed`} className="w-full h-44 border-0" loading="lazy" />
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Person profile modal */}
      <Dialog open={!!selPerson} onOpenChange={(o) => !o && setSelPerson(null)}>
        <DialogContent className="bg-white max-w-sm" data-testid="pw-person-modal">
          {selPerson && (
            <div className="text-center">
              {(() => { const c = avatarColor(selPerson.deelnemer_type); return (
                <span className="w-16 h-16 rounded-full flex items-center justify-center text-xl font-bold mx-auto mb-3" style={{ background: c.bg, color: c.fg }}>{initials(selPerson.naam)}</span>
              ); })()}
              <h3 className="text-lg font-bold text-[#3a2a20]">{selPerson.naam}</h3>
              <div className="text-xs font-bold uppercase tracking-wider mt-1" style={{ color: ACCENT }}>{selPerson.deelnemer_type === 'leverancier' ? 'Leverancier' : 'Camping / resort eigenaar'}</div>
              {(selPerson.organisatie || selPerson.functie) && (
                <div className="flex items-center justify-center gap-1.5 text-sm text-[#5a463a] mt-2">
                  <Building2 size={14} className="text-[#8a7568]" /> {selPerson.organisatie}{selPerson.functie ? ` · ${selPerson.functie}` : ''}
                </div>
              )}
              <div className="flex flex-col gap-2 mt-5">
                {selPerson.linkedin_url ? (
                  <a href={selPerson.linkedin_url} target="_blank" rel="noreferrer" data-testid="pw-person-linkedin">
                    <Button className="w-full font-semibold text-white" style={{ background: '#0a66c2' }}><Linkedin size={15} className="mr-2" /> LinkedIn profiel</Button>
                  </a>
                ) : null}
                {selPerson.community_url ? (
                  <a href={selPerson.community_url} target="_blank" rel="noreferrer" data-testid="pw-person-community">
                    <Button variant="outline" className="w-full font-semibold border-[#eadfd8] text-[#3a2a20]"><Globe size={15} className="mr-2" /> Community profiel</Button>
                  </a>
                ) : null}
                {!selPerson.linkedin_url && !selPerson.community_url && (
                  <p className="text-xs text-[#8a7568]">Geen profiel-link beschikbaar.</p>
                )}
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Registration modal */}
      <Dialog open={!!regType} onOpenChange={(o) => !o && setRegType(null)}>
        <DialogContent className="bg-white max-w-md" data-testid="pw-reg-modal">
          <DialogHeader>
            <DialogTitle className="text-[#3a2a20]">Aanmelden als {regType === 'leverancier' ? 'leverancier' : 'camping/resort eigenaar'}</DialogTitle>
            <DialogDescription className="text-xs text-[#8a7568]">{active?.title}</DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <Input placeholder="Naam *" value={reg.naam} onChange={e => setReg(r => ({ ...r, naam: e.target.value }))} className="bg-[#faf7f5] border-[#eadfd8]" data-testid="pw-reg-naam" />
            <Input placeholder={regType === 'leverancier' ? 'Bedrijf' : 'Camping / resort'} value={reg.organisatie} onChange={e => setReg(r => ({ ...r, organisatie: e.target.value }))} className="bg-[#faf7f5] border-[#eadfd8]" data-testid="pw-reg-org" />
            <Input placeholder="Functie" value={reg.functie} onChange={e => setReg(r => ({ ...r, functie: e.target.value }))} className="bg-[#faf7f5] border-[#eadfd8]" />
            <Input placeholder="LinkedIn URL (optioneel)" value={reg.linkedin_url} onChange={e => setReg(r => ({ ...r, linkedin_url: e.target.value }))} className="bg-[#faf7f5] border-[#eadfd8]" />
            <Input placeholder="Community URL (optioneel)" value={reg.community_url} onChange={e => setReg(r => ({ ...r, community_url: e.target.value }))} className="bg-[#faf7f5] border-[#eadfd8]" />
            <Button onClick={submitReg} disabled={sending} className="w-full text-white font-bold" style={{ background: ACCENT }} data-testid="pw-reg-submit">
              {sending ? <Loader2 className="animate-spin" size={15} /> : <><UserPlus size={14} className="mr-2" /> Zet mij op de lijst</>}
            </Button>
            <p className="text-[10px] text-[#b7a99e] text-center">Je aanmelding is zichtbaar in de deelnemerslijst en wordt geregistreerd in het RECRA CRM.</p>
          </div>
        </DialogContent>
      </Dialog>

      {showAdmin && (
        <PleisureworldAdmin events={data.events} onClose={() => setShowAdmin(false)} onChanged={load} />
      )}
    </div>
  );
}

const STOP_ICON = { verzamelen: Flag, reis: Bus, eten: Utensils, bezoek: MapPin, overnachting: BedDouble, vrij: Coffee };

function Itinerary({ stops = [] }) {
  const days = [];
  stops.forEach(s => {
    const d = days.find(x => x.day === s.day);
    if (d) d.items.push(s); else days.push({ day: s.day, items: [s] });
  });
  return (
    <div className="space-y-4">
      {days.map((d, di) => (
        <div key={di}>
          <div className="text-[11px] font-bold uppercase tracking-wider text-[#3a2a20] mb-2">{d.day}</div>
          <div className="relative pl-5 space-y-3 border-l-2 border-[#eadfd8]">
            {d.items.map((s, i) => {
              const Icon = STOP_ICON[s.type] || MapPin;
              return (
                <div key={i} className="relative" data-testid="pw-itinerary-stop">
                  <span className="absolute -left-[27px] top-0 w-5 h-5 rounded-full flex items-center justify-center bg-white border-2" style={{ borderColor: ACCENT }}>
                    <Icon size={10} style={{ color: ACCENT }} />
                  </span>
                  <div className="flex items-baseline gap-2">
                    {s.time && <span className="text-xs font-bold text-[#3a2a20] tabular-nums">{s.time}</span>}
                    <span className="text-sm font-semibold text-[#3a2a20]">{s.title}</span>
                  </div>
                  {s.location && (
                    <a
                      href={s.maps_query ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(s.maps_query)}` : undefined}
                      target={s.maps_query ? '_blank' : undefined}
                      rel="noreferrer"
                      className={`inline-flex items-center gap-1 text-[11px] ${s.maps_query ? 'text-[#0a66c2] hover:underline' : 'text-[#8a7568]'}`}
                    >
                      <MapPin size={11} /> {s.location}
                    </a>
                  )}
                  {s.description && <p className="text-[11px] text-[#6a564a] leading-snug mt-0.5">{s.description}</p>}
                </div>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}

function AvatarStack({ participants = [] }) {
  const show = participants.slice(0, 4);
  const extra = participants.length - show.length;
  if (participants.length === 0) return <span className="text-[11px] text-[#b7a99e]">Nog geen aanmeldingen</span>;
  return (
    <div className="flex items-center">
      {show.map((p, i) => {
        const c = avatarColor(p.deelnemer_type);
        return <span key={p.id} className="w-7 h-7 rounded-full flex items-center justify-center text-[10px] font-bold border-2 border-white" style={{ background: c.bg, color: c.fg, marginLeft: i ? -8 : 0 }}>{initials(p.naam)}</span>;
      })}
      {extra > 0 && <span className="text-[11px] text-[#8a7568] ml-2">+{extra} meer</span>}
    </div>
  );
}

function CapacityBar({ icon: Icon, label, count, max }) {
  const pct = max > 0 ? Math.min(100, Math.round((count / max) * 100)) : 0;
  const full = count >= max && max > 0;
  return (
    <div className="bg-[#faf7f5] border border-[#eadfd8] rounded-xl p-3">
      <div className="flex items-center justify-between mb-1.5">
        <span className="flex items-center gap-1.5 text-xs font-semibold text-[#3a2a20]"><Icon size={14} style={{ color: ACCENT }} /> {label}</span>
        <span className={`text-xs font-bold ${full ? 'text-red-500' : 'text-[#5a463a]'}`}>{count}/{max}</span>
      </div>
      <div className="h-2 rounded-full bg-[#eadfd8] overflow-hidden">
        <div className="h-full rounded-full transition-all" style={{ width: `${pct}%`, background: full ? '#ef4444' : ACCENT }} />
      </div>
      <div className="text-[10px] text-[#8a7568] mt-1">{full ? 'Vol' : `Nog ${max - count} plekken`}</div>
    </div>
  );
}

function Meta({ icon: Icon, label, value }) {
  return (
    <div className="flex items-start gap-2.5 bg-[#faf7f5] p-3 rounded-xl border border-[#eadfd8]">
      <Icon size={16} style={{ color: ACCENT }} className="flex-shrink-0 mt-0.5" />
      <div>
        <div className="text-[10px] uppercase tracking-wide text-[#b7a99e] font-semibold">{label}</div>
        <div className="text-xs text-[#3a2a20] leading-snug">{value}</div>
      </div>
    </div>
  );
}
