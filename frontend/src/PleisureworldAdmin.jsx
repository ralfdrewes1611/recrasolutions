import React, { useState } from 'react';
import axios from 'axios';
import { toast } from 'sonner';
import {
  X, Plus, Trash2, Pencil, Save, UserPlus, Users, Loader2, Calendar, ChevronDown, ChevronUp,
} from 'lucide-react';
import { Button } from './components/ui/button';
import { Input } from './components/ui/input';
import { Textarea } from './components/ui/textarea';

const ACCENT = '#e4572e';
const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const TYPE_OPTIONS = [
  { value: 'kennistafel', label: 'Kennistafel' },
  { value: 'groepsreis', label: 'Groepsreis' },
  { value: 'netwerk', label: 'Netwerkevent' },
];
const typeLabel = (v) => (TYPE_OPTIONS.find(t => t.value === v) || {}).label || 'Event';

const EMPTY = {
  type: 'kennistafel', title: '', subtitle: '', date_label: '', date_start: '', date_end: '',
  duur: '', start_point: '', description: '', image: '', price_label: '', book_url: '', info_url: '',
  featured: false, max_leveranciers: 10, max_eigenaren: 30,
  highlights: [], location: { name: '', city: '', address: '', maps_query: '' },
};

export default function PleisureworldAdmin({ events, onClose, onChanged }) {
  const [editing, setEditing] = useState(null); // event obj or EMPTY (new)
  const [form, setForm] = useState(EMPTY);
  const [saving, setSaving] = useState(false);
  const [expanded, setExpanded] = useState(null); // event id for participant mgmt
  const [pForm, setPForm] = useState({ naam: '', deelnemer_type: 'eigenaar', organisatie: '', functie: '', linkedin_url: '', community_url: '' });
  const [pBusy, setPBusy] = useState(false);

  const startNew = () => { setForm({ ...EMPTY, highlights: [], location: { ...EMPTY.location } }); setEditing('new'); };
  const startEdit = (ev) => {
    setForm({
      ...EMPTY, ...ev,
      start_point: ev.start_point || '',
      highlights: ev.highlights || [],
      location: { ...EMPTY.location, ...(ev.location || {}) },
    });
    setEditing(ev.id);
  };

  const saveEvent = async () => {
    if (!form.title) { toast.error('Titel is verplicht'); return; }
    setSaving(true);
    const payload = {
      ...form,
      type_label: typeLabel(form.type),
      max_leveranciers: Number(form.max_leveranciers) || 0,
      max_eigenaren: Number(form.max_eigenaren) || 0,
      highlights: Array.isArray(form.highlights) ? form.highlights : String(form.highlights).split('\n').map(s => s.trim()).filter(Boolean),
    };
    try {
      if (editing === 'new') await axios.post(`${API}/pleisureworld/events`, payload);
      else await axios.put(`${API}/pleisureworld/events/${editing}`, payload);
      toast.success('Event opgeslagen');
      setEditing(null);
      onChanged();
    } catch (e) {
      toast.error('Opslaan mislukt: ' + (e.response?.data?.detail || e.message));
    } finally { setSaving(false); }
  };

  const deleteEvent = async (id) => {
    if (!window.confirm('Dit event verwijderen?')) return;
    try { await axios.delete(`${API}/pleisureworld/events/${id}`); toast.success('Verwijderd'); onChanged(); }
    catch (e) { toast.error('Verwijderen mislukt'); }
  };

  const addParticipant = async (eventId) => {
    if (!pForm.naam) { toast.error('Naam is verplicht'); return; }
    setPBusy(true);
    try {
      await axios.post(`${API}/pleisureworld/events/${eventId}/participants`, pForm);
      toast.success('Deelnemer toegevoegd');
      setPForm({ naam: '', deelnemer_type: 'eigenaar', organisatie: '', functie: '', linkedin_url: '', community_url: '' });
      onChanged();
    } catch (e) {
      toast.error(e.response?.data?.detail || 'Toevoegen mislukt');
    } finally { setPBusy(false); }
  };

  const removeParticipant = async (eventId, pid) => {
    try { await axios.delete(`${API}/pleisureworld/events/${eventId}/participants/${pid}`); onChanged(); }
    catch (e) { toast.error('Verwijderen mislukt'); }
  };

  const setF = (k, v) => setForm(f => ({ ...f, [k]: v }));
  const setLoc = (k, v) => setForm(f => ({ ...f, location: { ...f.location, [k]: v } }));

  return (
    <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex justify-end" data-testid="pw-admin">
      <div className="bg-[#faf7f5] w-full max-w-2xl h-full overflow-y-auto shadow-2xl">
        <div className="sticky top-0 bg-white border-b border-[#eadfd8] px-6 py-4 flex items-center justify-between z-10">
          <div className="font-bold text-[#3a2a20] flex items-center gap-2"><Calendar size={16} style={{ color: ACCENT }} /> Events beheren</div>
          <button onClick={onClose} className="text-[#8a7568] hover:text-[#3a2a20]" data-testid="pw-admin-close"><X size={20} /></button>
        </div>

        <div className="p-6 space-y-4">
          {!editing && (
            <Button onClick={startNew} className="text-white font-bold" style={{ background: ACCENT }} data-testid="pw-admin-new">
              <Plus size={16} className="mr-2" /> Nieuw event
            </Button>
          )}

          {/* Event form */}
          {editing && (
            <div className="bg-white rounded-2xl border border-[#eadfd8] p-5 space-y-3" data-testid="pw-admin-form">
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-[#3a2a20]">{editing === 'new' ? 'Nieuw event' : 'Event bewerken'}</h3>
                <button onClick={() => setEditing(null)} className="text-xs text-[#8a7568] hover:text-[#3a2a20]">Annuleren</button>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[10px] uppercase tracking-wide text-[#8a7568] font-semibold">Type</label>
                  <select value={form.type} onChange={e => setF('type', e.target.value)} className="w-full mt-1 bg-[#faf7f5] border border-[#eadfd8] rounded-md px-3 py-2 text-sm" data-testid="pw-admin-type">
                    {TYPE_OPTIONS.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
                  </select>
                </div>
                <div className="flex items-end gap-2">
                  <label className="flex items-center gap-2 text-sm text-[#3a2a20]">
                    <input type="checkbox" checked={!!form.featured} onChange={e => setF('featured', e.target.checked)} /> Uitgelicht
                  </label>
                </div>
              </div>
              <Field label="Titel *"><Input value={form.title} onChange={e => setF('title', e.target.value)} data-testid="pw-admin-title" /></Field>
              <Field label="Subtitel"><Input value={form.subtitle} onChange={e => setF('subtitle', e.target.value)} /></Field>
              <div className="grid grid-cols-2 gap-3">
                <Field label="Datum label"><Input value={form.date_label} onChange={e => setF('date_label', e.target.value)} placeholder="17 november 2026" /></Field>
                <Field label="Duur"><Input value={form.duur} onChange={e => setF('duur', e.target.value)} placeholder="Dagdeel" /></Field>
                <Field label="Datum start"><Input type="date" value={form.date_start} onChange={e => setF('date_start', e.target.value)} /></Field>
                <Field label="Datum eind"><Input type="date" value={form.date_end} onChange={e => setF('date_end', e.target.value)} /></Field>
              </div>
              <Field label="Vertrekpunt (optioneel)"><Input value={form.start_point} onChange={e => setF('start_point', e.target.value)} /></Field>
              <div className="grid grid-cols-2 gap-3">
                <Field label="Locatie naam"><Input value={form.location.name} onChange={e => setLoc('name', e.target.value)} /></Field>
                <Field label="Plaats"><Input value={form.location.city} onChange={e => setLoc('city', e.target.value)} /></Field>
              </div>
              <Field label="Maps zoekterm"><Input value={form.location.maps_query} onChange={e => setLoc('maps_query', e.target.value)} placeholder="Evenementenhal Hardenberg" /></Field>
              <Field label="Beschrijving"><Textarea rows={3} value={form.description} onChange={e => setF('description', e.target.value)} /></Field>
              <Field label="Highlights (1 per regel)">
                <Textarea rows={3} value={Array.isArray(form.highlights) ? form.highlights.join('\n') : form.highlights} onChange={e => setF('highlights', e.target.value.split('\n'))} />
              </Field>
              <Field label="Afbeelding URL"><Input value={form.image} onChange={e => setF('image', e.target.value)} placeholder="/pw-...jpeg of https://" /></Field>
              <div className="grid grid-cols-2 gap-3">
                <Field label="Boek-URL"><Input value={form.book_url} onChange={e => setF('book_url', e.target.value)} /></Field>
                <Field label="Info-URL"><Input value={form.info_url} onChange={e => setF('info_url', e.target.value)} /></Field>
              </div>
              <Field label="Prijs label"><Input value={form.price_label} onChange={e => setF('price_label', e.target.value)} /></Field>
              <div className="grid grid-cols-2 gap-3">
                <Field label="Max leveranciers"><Input type="number" value={form.max_leveranciers} onChange={e => setF('max_leveranciers', e.target.value)} data-testid="pw-admin-max-lev" /></Field>
                <Field label="Max camping/resort eigenaren"><Input type="number" value={form.max_eigenaren} onChange={e => setF('max_eigenaren', e.target.value)} data-testid="pw-admin-max-eig" /></Field>
              </div>
              <Button onClick={saveEvent} disabled={saving} className="w-full text-white font-bold" style={{ background: ACCENT }} data-testid="pw-admin-save">
                {saving ? <Loader2 className="animate-spin" size={15} /> : <><Save size={15} className="mr-2" /> Opslaan</>}
              </Button>
            </div>
          )}

          {/* Events list */}
          {!editing && events.map(ev => (
            <div key={ev.id} className="bg-white rounded-2xl border border-[#eadfd8] overflow-hidden" data-testid={`pw-admin-event-${ev.id}`}>
              <div className="p-4 flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-[10px] font-bold uppercase tracking-wider" style={{ color: ACCENT }}>{ev.type_label}</div>
                  <div className="font-semibold text-[#3a2a20] text-sm truncate">{ev.title}</div>
                  <div className="text-xs text-[#8a7568] mt-1">{ev.date_label} · Lev {ev.leveranciers_count}/{ev.max_leveranciers} · Eig {ev.eigenaren_count}/{ev.max_eigenaren}</div>
                </div>
                <div className="flex items-center gap-1 flex-shrink-0">
                  <button onClick={() => setExpanded(expanded === ev.id ? null : ev.id)} className="p-2 rounded-lg hover:bg-[#faf7f5] text-[#8a7568]" title="Deelnemers" data-testid={`pw-admin-participants-${ev.id}`}>
                    <Users size={15} />{expanded === ev.id ? <ChevronUp size={12} className="inline ml-0.5" /> : <ChevronDown size={12} className="inline ml-0.5" />}
                  </button>
                  <button onClick={() => startEdit(ev)} className="p-2 rounded-lg hover:bg-[#faf7f5] text-[#8a7568]" title="Bewerken" data-testid={`pw-admin-edit-${ev.id}`}><Pencil size={15} /></button>
                  <button onClick={() => deleteEvent(ev.id)} className="p-2 rounded-lg hover:bg-red-50 text-red-500" title="Verwijderen" data-testid={`pw-admin-delete-${ev.id}`}><Trash2 size={15} /></button>
                </div>
              </div>

              {/* Participant management */}
              {expanded === ev.id && (
                <div className="border-t border-[#eadfd8] p-4 bg-[#faf7f5]" data-testid={`pw-admin-plist-${ev.id}`}>
                  <div className="space-y-1.5 mb-3">
                    {(ev.participants || []).length === 0 && <div className="text-xs text-[#8a7568]">Nog geen deelnemers.</div>}
                    {(ev.participants || []).map(p => (
                      <div key={p.id} className="flex items-center justify-between bg-white rounded-lg border border-[#eadfd8] px-3 py-2">
                        <div className="min-w-0">
                          <span className="text-sm text-[#3a2a20] font-medium">{p.naam}</span>
                          <span className={`ml-2 text-[9px] font-bold uppercase px-1.5 py-0.5 rounded ${p.deelnemer_type === 'leverancier' ? 'bg-amber-100 text-amber-700' : 'bg-emerald-100 text-emerald-700'}`}>{p.deelnemer_type}</span>
                          <div className="text-xs text-[#8a7568] truncate">{p.organisatie}{p.functie ? ` · ${p.functie}` : ''}</div>
                        </div>
                        <button onClick={() => removeParticipant(ev.id, p.id)} className="text-red-400 hover:text-red-600 p-1"><Trash2 size={13} /></button>
                      </div>
                    ))}
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <Input placeholder="Naam" value={pForm.naam} onChange={e => setPForm(f => ({ ...f, naam: e.target.value }))} className="bg-white" data-testid={`pw-admin-pnaam-${ev.id}`} />
                    <select value={pForm.deelnemer_type} onChange={e => setPForm(f => ({ ...f, deelnemer_type: e.target.value }))} className="bg-white border border-[#eadfd8] rounded-md px-2 text-sm">
                      <option value="eigenaar">Camping/resort eigenaar</option>
                      <option value="leverancier">Leverancier</option>
                    </select>
                    <Input placeholder="Organisatie / camping" value={pForm.organisatie} onChange={e => setPForm(f => ({ ...f, organisatie: e.target.value }))} className="bg-white" />
                    <Input placeholder="Functie" value={pForm.functie} onChange={e => setPForm(f => ({ ...f, functie: e.target.value }))} className="bg-white" />
                    <Input placeholder="LinkedIn URL" value={pForm.linkedin_url} onChange={e => setPForm(f => ({ ...f, linkedin_url: e.target.value }))} className="bg-white" />
                    <Input placeholder="Community URL" value={pForm.community_url} onChange={e => setPForm(f => ({ ...f, community_url: e.target.value }))} className="bg-white" />
                  </div>
                  <Button onClick={() => addParticipant(ev.id)} disabled={pBusy} className="w-full mt-2 text-white font-semibold" style={{ background: ACCENT }} data-testid={`pw-admin-padd-${ev.id}`}>
                    {pBusy ? <Loader2 className="animate-spin" size={14} /> : <><UserPlus size={14} className="mr-2" /> Deelnemer toevoegen</>}
                  </Button>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function Field({ label, children }) {
  return (
    <div>
      <label className="text-[10px] uppercase tracking-wide text-[#8a7568] font-semibold">{label}</label>
      <div className="mt-1">{children}</div>
    </div>
  );
}
