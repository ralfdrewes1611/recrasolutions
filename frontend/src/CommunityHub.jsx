import React, { useState } from 'react';
import axios from 'axios';
import { toast } from 'sonner';
import {
  ArrowLeft, ArrowRight, Users, Heart, MessageCircle, GraduationCap,
  Sparkles, Loader2, Send, ExternalLink, ScanSearch, Megaphone, Compass, Landmark, Link2, Copy,
} from 'lucide-react';
import { Button } from './components/ui/button';
import { Input } from './components/ui/input';
import { Textarea } from './components/ui/textarea';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

// ── Coach & community branding: pas hier naam/URL aan zodra bekend ──
export const COMMUNITY = {
  coachName: 'De Campingcoach',
  communityName: 'Camping Community',
  members: '900+ campings',
  circleUrl: 'https://community.circle.so',
  tagline: 'Adviseur & coach voor campingondernemers',
};

const COACH_SERVICES = [
  { icon: MessageCircle, title: 'Community Q&A', desc: 'Dagelijks sparren met 900+ collega-campings en de coach in Circle — van prijsbeleid tot personeel.' },
  { icon: GraduationCap, title: 'Masterclasses & programma\'s', desc: 'Live sessies en trajecten over bezetting, gastbeleving en toekomstbestendig ondernemen.' },
  { icon: Heart, title: '1-op-1 coaching', desc: 'Persoonlijke begeleiding bij groeivragen, opvolging of professionalisering van je bedrijf.' },
];

const MEMBER_TOOLS = [
  { flow: 'ai-scan', icon: ScanSearch, color: '#e11d48', title: 'AI Terrein Scan', desc: 'Upload foto\'s, krijg direct een staat-beoordeling met advies' },
  { flow: 'marketing', icon: Megaphone, color: '#0ea5e9', title: 'Marketingplan', desc: 'ACSI-vindbaarheid en een AI-marketingplan voor je park' },
  { flow: 'rekreation', icon: Compass, color: '#c2410c', title: 'Totaalconcept', desc: 'Revitalisering en conceptrichtingen met Rekreation' },
  { flow: 'campings-for-sale', icon: Landmark, color: '#0891b2', title: 'Campings te koop', desc: 'Actueel overzicht van parken te koop via ACSI' },
];

export default function CommunityHub({ onBack, onNavigate }) {
  const [lead, setLead] = useState({ naam: '', email: '', camping: '', vraag: '' });
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);

  const shareBase = window.location.origin;
  const copyLink = (flow) => {
    navigator.clipboard.writeText(`${shareBase}/?flow=${flow}&via=community`);
    toast.success('Deelbare link gekopieerd — plak hem in een Circle-post!');
  };

  const submitLead = async () => {
    if (!lead.naam || !lead.email || !lead.vraag) { toast.error('Naam, e-mail en je vraag zijn verplicht'); return; }
    setSending(true);
    try {
      await axios.post(`${API}/crm/leads`, {
        naam: lead.naam,
        email: lead.email,
        bedrijf: lead.camping,
        flow_type: 'camping',
        bron: 'community',
        project_beschrijving: lead.vraag,
        notities: `COMMUNITY LEAD · via ${COMMUNITY.communityName} (${COMMUNITY.coachName})`,
      });
      setSent(true);
      toast.success('Vraag verstuurd — de coach neemt contact met je op!');
    } catch (e) {
      toast.error('Versturen mislukt: ' + (e.response?.data?.detail || e.message));
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#fafaf7]" data-testid="community-hub-page">
      <header className="sticky top-0 z-30 bg-white/90 backdrop-blur border-b border-[#e5e2d9]">
        <div className="max-w-5xl mx-auto px-6 py-4 flex items-center justify-between">
          <button onClick={onBack} className="flex items-center gap-2 text-sm text-[#244628] hover:opacity-70" data-testid="community-back-btn">
            <ArrowLeft size={16} /> Terug
          </button>
          <div className="flex items-center gap-2">
            <Users size={16} className="text-[#db2777]" />
            <div className="font-bold text-[#244628]">Community & Coaching</div>
            <span className="text-xs text-[#777] hidden sm:block">· {COMMUNITY.members}</span>
          </div>
          <div className="w-16" />
        </div>
      </header>

      <div className="max-w-5xl mx-auto px-6 py-10 space-y-8">
        {/* Hero */}
        <div className="bg-[#244628] rounded-2xl p-8 text-white relative overflow-hidden">
          <div className="relative z-10 max-w-xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#db2777]/20 text-[#f9a8d4] text-xs font-semibold mb-3">
              <Users size={12} /> {COMMUNITY.communityName} · {COMMUNITY.members}
            </div>
            <h1 className="text-3xl sm:text-4xl font-bold tracking-tight mb-2">{COMMUNITY.coachName}</h1>
            <p className="text-white/80 text-sm leading-relaxed mb-5">
              {COMMUNITY.tagline}. RECRA is het verlengstuk van de community: gebruik de tools hieronder,
              deel je resultaten in Circle en krijg advies van de coach én 900+ collega-ondernemers.
            </p>
            <div className="flex flex-wrap gap-3">
              <a href={COMMUNITY.circleUrl} target="_blank" rel="noreferrer" data-testid="community-circle-cta">
                <Button className="bg-[#db2777] hover:bg-[#be185d] text-white font-bold">
                  Word lid van de community <ExternalLink size={14} className="ml-2" />
                </Button>
              </a>
              <Button variant="outline" className="border-white/30 bg-transparent text-white hover:bg-white/10" onClick={() => document.getElementById('coach-vraag')?.scrollIntoView({ behavior: 'smooth' })} data-testid="community-ask-scroll-btn">
                Stel je vraag aan de coach
              </Button>
            </div>
          </div>
        </div>

        {/* Coach diensten */}
        <div>
          <h2 className="text-lg font-bold text-[#244628] mb-3">Wat de coach voor je doet</h2>
          <div className="grid md:grid-cols-3 gap-4">
            {COACH_SERVICES.map((s, i) => (
              <div key={i} className="bg-white border border-[#e5e2d9] rounded-2xl p-5">
                <s.icon size={20} className="text-[#db2777] mb-2" />
                <div className="font-bold text-[#244628] text-sm mb-1">{s.title}</div>
                <p className="text-xs text-[#666] leading-relaxed">{s.desc}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Tools voor leden */}
        <div>
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-lg font-bold text-[#244628]">Tools voor community-leden</h2>
            <span className="text-[10px] text-[#999] flex items-center gap-1"><Link2 size={11} /> Kopieer een link en deel hem in Circle</span>
          </div>
          <div className="grid sm:grid-cols-2 gap-4">
            {MEMBER_TOOLS.map((t) => (
              <div key={t.flow} className="bg-white border border-[#e5e2d9] rounded-2xl p-5 flex items-start gap-4 hover:border-[#db2777]/40 transition-colors" data-testid={`community-tool-${t.flow}`}>
                <div className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0" style={{ background: `${t.color}15` }}>
                  <t.icon size={18} style={{ color: t.color }} />
                </div>
                <div className="flex-1">
                  <div className="font-bold text-[#244628] text-sm">{t.title}</div>
                  <p className="text-xs text-[#666] leading-relaxed mb-2">{t.desc}</p>
                  <div className="flex gap-2">
                    <button onClick={() => onNavigate?.(t.flow)} className="text-xs font-semibold text-[#244628] hover:text-[#db2777] flex items-center gap-1" data-testid={`community-open-${t.flow}`}>
                      Open tool <ArrowRight size={11} />
                    </button>
                    <button onClick={() => copyLink(t.flow)} className="text-xs text-[#999] hover:text-[#db2777] flex items-center gap-1" data-testid={`community-copy-${t.flow}`}>
                      <Copy size={11} /> Circle-link
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Vraag aan de coach */}
        <div id="coach-vraag" className="bg-white border border-[#e5e2d9] rounded-2xl p-6 max-w-2xl">
          <h2 className="text-lg font-bold text-[#244628] mb-1 flex items-center gap-2"><Sparkles size={16} className="text-[#db2777]" /> Stel je vraag aan de coach</h2>
          <p className="text-xs text-[#777] mb-4">Je vraag komt als community-lead in het RECRA CRM en wordt door de coach opgepakt.</p>
          {sent ? (
            <div className="bg-[#f0fdf4] border border-[#86efac] rounded-xl p-4 text-sm text-[#166534]" data-testid="community-lead-success">
              ✅ Verstuurd! De coach neemt contact met je op via {lead.email}.
            </div>
          ) : (
            <div className="space-y-3">
              <div className="grid sm:grid-cols-2 gap-3">
                <Input placeholder="Naam *" value={lead.naam} onChange={e => setLead(l => ({ ...l, naam: e.target.value }))} className="bg-[#fafaf7] border-[#e5e2d9]" data-testid="community-lead-naam" />
                <Input placeholder="E-mail *" type="email" value={lead.email} onChange={e => setLead(l => ({ ...l, email: e.target.value }))} className="bg-[#fafaf7] border-[#e5e2d9]" data-testid="community-lead-email" />
              </div>
              <Input placeholder="Naam van je camping/park" value={lead.camping} onChange={e => setLead(l => ({ ...l, camping: e.target.value }))} className="bg-[#fafaf7] border-[#e5e2d9]" data-testid="community-lead-camping" />
              <Textarea rows={3} placeholder="Waar loop je tegenaan? *" value={lead.vraag} onChange={e => setLead(l => ({ ...l, vraag: e.target.value }))} className="bg-[#fafaf7] border-[#e5e2d9] text-sm" data-testid="community-lead-vraag" />
              <Button onClick={submitLead} disabled={sending} className="bg-[#db2777] hover:bg-[#be185d] text-white font-bold" data-testid="community-lead-submit">
                {sending ? <Loader2 className="animate-spin" size={15} /> : <><Send size={14} className="mr-2" /> Verstuur naar de coach</>}
              </Button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
