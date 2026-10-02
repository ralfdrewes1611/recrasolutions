import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { toast } from 'sonner';
import { X, ExternalLink, Star, Send, Loader2, Globe, Users } from 'lucide-react';
import { Button } from './components/ui/button';
import { Input } from './components/ui/input';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const STATUS_META = {
  prospect: { label: 'Prospect', color: '#94a3b8' },
  benaderd: { label: 'Benaderd', color: '#6366f1' },
  in_gesprek: { label: 'In gesprek', color: '#f59e0b' },
  partner: { label: 'Partner', color: '#22c55e' },
};

const CAT_LABEL = {
  interactive: 'Interactief & active', arcade: 'Arcade & redemption', karting: 'Karting',
  indoor_play: 'Indoor play & climbing', horeca: 'Food & beverage', entree: 'Ticketing & cashless',
};

const Monogram = ({ name, color }) => (
  <div className="w-10 h-10 rounded-lg flex items-center justify-center text-white font-bold text-sm flex-shrink-0" style={{ background: color }}>
    {name.split(' ').slice(0, 2).map(w => w[0]).join('').toUpperCase()}
  </div>
);

export default function FecPartners({ onClose }) {
  const [data, setData] = useState({ partners: [], statuses: [] });
  const [tab, setTab] = useState('etalage');
  const [loading, setLoading] = useState(true);
  const [offerFor, setOffer] = useState(null);
  const [form, setForm] = useState({ naam: '', email: '', telefoon: '', bedrijf: '' });
  const [sending, setSending] = useState(false);

  const load = () => axios.get(`${API}/fec/partners`).then(r => { setData(r.data); setLoading(false); }).catch(() => setLoading(false));
  useEffect(() => { load(); }, []);

  const setStatus = async (id, status) => {
    setData(d => ({ ...d, partners: d.partners.map(p => p.id === id ? { ...p, status } : p) }));
    try { await axios.put(`${API}/fec/partners/${id}`, { status }); toast.success('Status bijgewerkt'); }
    catch { toast.error('Opslaan mislukt'); load(); }
  };

  const submitOffer = async () => {
    if (!form.naam || !form.email) { toast.error('Naam en e-mail zijn verplicht'); return; }
    setSending(true);
    try {
      await axios.post(`${API}/crm/leads`, {
        naam: form.naam, email: form.email, telefoon: form.telefoon, bedrijf: form.bedrijf,
        flow_type: 'fec', bron: 'fec',
        project_beschrijving: `FEC interesse in leverancier: ${offerFor.name} (${offerFor.specialization}).`,
      });
      toast.success('Interesse verstuurd, RECRA neemt contact op');
      setOffer(null); setForm({ naam: '', email: '', telefoon: '', bedrijf: '' });
    } catch { toast.error('Versturen mislukt'); } finally { setSending(false); }
  };

  const featured = data.partners.filter(p => p.featured);
  const byCat = {};
  data.partners.forEach(p => (p.categories || ['overig']).forEach(c => { (byCat[c] = byCat[c] || []).push(p); }));

  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4" onClick={onClose} data-testid="fec-partners-overlay">
      <div className="bg-[#FDF9ED] rounded-2xl w-full max-w-5xl max-h-[90vh] flex flex-col overflow-hidden" onClick={e => e.stopPropagation()}>
        <div className="bg-[#244628] px-6 py-4 flex items-center justify-between flex-shrink-0">
          <div className="flex items-center gap-3">
            <Users size={20} className="text-[#f59e0b]" />
            <h2 className="text-white font-bold">FEC Leveranciers & Partners</h2>
          </div>
          <button onClick={onClose} data-testid="fec-partners-close"><X size={20} className="text-white/80 hover:text-white" /></button>
        </div>

        <div className="flex gap-1 px-6 pt-3 flex-shrink-0">
          {[['etalage', 'Etalage'], ['pijplijn', 'Onboarding-pijplijn']].map(([k, l]) => (
            <button key={k} onClick={() => setTab(k)} data-testid={`fec-partners-tab-${k}`}
              className={`px-4 py-2 text-sm rounded-t-lg font-medium ${tab === k ? 'bg-white text-[#244628] shadow-sm' : 'text-[#777] hover:bg-white/50'}`}>{l}</button>
          ))}
        </div>

        <div className="flex-1 overflow-y-auto p-6">
          {loading ? <div className="flex justify-center py-12"><Loader2 className="animate-spin text-[#f59e0b]" /></div> : tab === 'etalage' ? (
            <div className="space-y-7">
              <div>
                <div className="flex items-center gap-2 mb-3"><Star size={15} className="text-[#f59e0b]" /><h3 className="font-bold text-[#333] text-sm">Uitgelichte koplopers</h3></div>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                  {featured.map(p => {
                    const st = STATUS_META[p.status] || STATUS_META.prospect;
                    return (
                      <div key={p.id} className="bg-white rounded-xl border border-[#e5e2d9] overflow-hidden flex flex-col" data-testid={`fec-partner-card-${p.id}`}>
                        {p.image ? <img src={p.image} alt={p.name} className="h-28 w-full object-cover" /> : <div className="h-28 w-full" style={{ background: `${p.logo_color}22` }} />}
                        <div className="p-3 flex-1 flex flex-col">
                          <div className="flex items-center gap-2 mb-1">
                            <Monogram name={p.name} color={p.logo_color} />
                            <div className="min-w-0">
                              <div className="font-bold text-sm text-[#333] truncate">{p.name}</div>
                              <div className="text-[10px] text-[#777] flex items-center gap-1"><Globe size={10} /> {p.country}{p.city ? ` · ${p.city}` : ''}</div>
                            </div>
                            <span className="ml-auto text-[9px] font-bold px-2 py-0.5 rounded-full text-white flex-shrink-0" style={{ background: st.color }}>{st.label}</span>
                          </div>
                          <p className="text-[11px] text-[#555] leading-snug flex-1">{p.specialization}</p>
                          <div className="flex items-center gap-2 mt-2">
                            {p.website && <a href={p.website} target="_blank" rel="noreferrer" className="text-[11px] text-[#244628] font-medium flex items-center gap-1 hover:underline" data-testid={`fec-partner-web-${p.id}`}><ExternalLink size={11} /> Website</a>}
                            <Button size="sm" className="ml-auto h-7 text-xs bg-[#f59e0b] hover:bg-[#e68a00] text-white" onClick={() => setOffer(p)} data-testid={`fec-partner-offer-${p.id}`}><Send size={11} className="mr-1" />Interesse</Button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {Object.keys(byCat).sort().map(cat => (
                <div key={cat}>
                  <h3 className="font-bold text-[#333] text-sm mb-2">{CAT_LABEL[cat] || cat}</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                    {byCat[cat].map(p => {
                      const st = STATUS_META[p.status] || STATUS_META.prospect;
                      return (
                        <div key={p.id + cat} className="bg-white rounded-lg border border-[#e5e2d9] p-2.5 flex items-center gap-2.5" data-testid={`fec-vitrine-${p.id}`}>
                          <Monogram name={p.name} color={p.logo_color} />
                          <div className="min-w-0 flex-1">
                            <div className="font-semibold text-xs text-[#333] truncate">{p.name} <span className="text-[10px] text-[#999] font-normal">· {p.country}</span></div>
                            <div className="text-[10px] text-[#777] line-clamp-1">{p.specialization}</div>
                          </div>
                          <span className="text-[9px] font-bold px-2 py-0.5 rounded-full text-white flex-shrink-0" style={{ background: st.color }}>{st.label}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="space-y-2">
              <p className="text-xs text-[#777] mb-3">Beheer de onboarding: zet elke koploper stap voor stap door naar <b>Partner</b>. Statussen worden bewaard.</p>
              {[...data.partners].sort((a, b) => (b.featured - a.featured)).map(p => (
                <div key={p.id} className="bg-white rounded-lg border border-[#e5e2d9] p-3 flex items-center gap-3" data-testid={`fec-pipeline-${p.id}`}>
                  <Monogram name={p.name} color={p.logo_color} />
                  <div className="min-w-0 flex-1">
                    <div className="font-semibold text-xs text-[#333] truncate">{p.name} {p.featured && <Star size={11} className="inline text-[#f59e0b]" />}</div>
                    <div className="text-[10px] text-[#777] line-clamp-1">{p.country} · {p.specialization}</div>
                  </div>
                  <div className="flex gap-1 flex-shrink-0">
                    {data.statuses.map(s => {
                      const active = p.status === s;
                      const m = STATUS_META[s];
                      return (
                        <button key={s} onClick={() => setStatus(p.id, s)} data-testid={`fec-status-${p.id}-${s}`}
                          className={`text-[10px] px-2 py-1 rounded-full font-medium border transition-all ${active ? 'text-white border-transparent' : 'text-[#777] border-[#e5e2d9] hover:bg-[#f4f6f3]'}`}
                          style={active ? { background: m.color } : {}}>{m.label}</button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {offerFor && (
        <div className="fixed inset-0 z-[60] bg-black/50 flex items-center justify-center p-4" onClick={() => setOffer(null)} data-testid="fec-offer-modal">
          <div className="bg-white rounded-2xl w-full max-w-md p-5" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-bold text-[#333]">Interesse in {offerFor.name}</h3>
              <button onClick={() => setOffer(null)}><X size={18} /></button>
            </div>
            <p className="text-xs text-[#777] mb-3">{offerFor.specialization}</p>
            <div className="space-y-2.5">
              <Input placeholder="Naam *" value={form.naam} onChange={e => setForm(f => ({ ...f, naam: e.target.value }))} data-testid="fec-offer-naam" />
              <Input placeholder="E-mail *" type="email" value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} data-testid="fec-offer-email" />
              <Input placeholder="Telefoon" value={form.telefoon} onChange={e => setForm(f => ({ ...f, telefoon: e.target.value }))} data-testid="fec-offer-telefoon" />
              <Input placeholder="Bedrijf / FEC" value={form.bedrijf} onChange={e => setForm(f => ({ ...f, bedrijf: e.target.value }))} data-testid="fec-offer-bedrijf" />
            </div>
            <Button onClick={submitOffer} disabled={sending} className="w-full mt-4 bg-[#f59e0b] hover:bg-[#e68a00] text-white" data-testid="fec-offer-submit">
              {sending ? <Loader2 size={16} className="animate-spin" /> : <><Send size={15} className="mr-1.5" />Interesse versturen</>}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
