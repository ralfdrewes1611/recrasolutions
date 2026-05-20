/* Premium Design Variants for FlowSelector. The user can switch between
 * V1 (Dark Luxury), V2 (Editorial), V3 (Tech-Luxury) via a top picker.
 * After choosing, the winning variant should be promoted to FlowSelector.jsx.
 */
import React from 'react';
import { Tent, Home, Gamepad2, ArrowRight, BarChart3, Map, Settings, Beer, UserSquare2, Building2, Sparkles } from 'lucide-react';

export const FLOWS = [
  { id: 'recreatie', label: 'Recreatie Infra', description: 'Campings, camperplaatsen, vakantieparken — sanitair, slagbomen, camera\'s, WiFi', icon: Tent, color: '#70C26C', image: 'https://images.unsplash.com/photo-1504280390367-361c6d9f38f4?w=1600&h=1200&fit=crop' },
  { id: 'chalet', label: 'Chalet & Stay', description: 'Chalets, glamping, tiny houses — units configureren en plaatsen', icon: Home, color: '#2563eb', image: 'https://images.unsplash.com/photo-1518780664697-55e3ad937233?w=1600&h=1200&fit=crop' },
  { id: 'fec', label: 'FEC & Experience', description: 'Fun & Entertainment Centers — attracties, horeca, beleving', icon: Gamepad2, color: '#f59e0b', image: 'https://images.unsplash.com/photo-1511882150382-421056c89033?w=1600&h=1200&fit=crop' },
  { id: 'horeca', label: 'Horeca & Bar', description: 'Bar, POS-kassa\'s, bestelzuilen, vending, pub games & terras', icon: Beer, color: '#b45309', image: 'https://images.unsplash.com/photo-1514933651103-005eec06c04b?w=1600&h=1200&fit=crop' },
  { id: 'acquisition', label: 'Acquisitie & Potentie', description: 'AI-rapport bij aan- of verkoop van campings — × ACSI Broker', icon: Building2, color: '#0f766e', image: 'https://images.unsplash.com/photo-1488646953014-85cb44e25828?w=1600&h=1200&fit=crop' },
  { id: 'dashboard', label: 'Platform Dashboard', description: 'Trends, benchmarks, lead scoring — marktdata uit de configurator', icon: BarChart3, color: '#8B6914', image: 'https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=1600&h=1200&fit=crop' },
  { id: 'roadmap', label: 'Idee naar Realisatie', description: 'Stapsgewijs van ontwerp naar vergunning, bouw en exploitatie', icon: Map, color: '#8b5cf6', image: 'https://images.unsplash.com/photo-1503387762-592deb58ef4e?w=1600&h=1200&fit=crop' },
  { id: 'admin-suppliers', label: 'Leveranciersbeheer', description: 'Leveranciers toevoegen, bewerken en configurator-toewijzing beheren', icon: Settings, color: '#64748b', image: 'https://images.unsplash.com/photo-1556761175-5973dc0f32e7?w=1600&h=1200&fit=crop' },
  { id: 'admin-partners', label: 'Partner Profielen', description: 'Rijke partner-pagina\'s beheren — Ticra, Eijsink, Madino, Arcabo en meer', icon: UserSquare2, color: '#c026d3', image: 'https://images.unsplash.com/photo-1521737711867-e3b97375f902?w=1600&h=1200&fit=crop' },
];


// ============================================================
// VARIANT 1 — DARK LUXURY (Aman Resorts / Rolls Royce)
// Diepgroen + goud, serif typografie, donker fond, premium foto's
// ============================================================
export function FlowSelectorDarkLuxury({ onSelect }) {
  return (
    <div className="min-h-screen bg-[#0e1814]" style={{ fontFamily: 'Georgia, "Playfair Display", serif' }} data-testid="variant-dark">
      <header className="border-b border-[#d4af37]/15 px-6 py-5 sticky top-0 z-30 backdrop-blur-md bg-[#0e1814]/85">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-baseline gap-3">
            <div className="text-[#d4af37] tracking-[0.3em] text-xs">RECRA</div>
            <div className="text-white/60 text-xs italic">Solutions</div>
          </div>
          <div className="text-[10px] text-white/40 tracking-[0.35em] hidden md:block">PRIVATE CONFIGURATOR · MEMBER ACCESS</div>
        </div>
      </header>

      <div className="px-6 py-16 lg:py-24">
        <div className="max-w-7xl mx-auto">
          <div className="mb-16 max-w-2xl">
            <div className="flex items-center gap-3 mb-5">
              <div className="h-px w-12 bg-[#d4af37]" />
              <span className="text-[10px] tracking-[0.35em] text-[#d4af37]">PROLOOG · 01</span>
            </div>
            <h1 className="text-5xl lg:text-7xl font-light text-white tracking-tight mb-6 leading-[1.05]" style={{ fontFamily: '"Cormorant Garamond", Georgia, serif', fontWeight: 300 }}>
              Een nieuw <em className="text-[#d4af37] not-italic font-normal italic">tijdperk</em><br/> voor recreatie.
            </h1>
            <p className="text-base text-white/55 leading-relaxed font-sans">
              RECRA Solutions begeleidt parkeigenaren, investeerders en brokers van eerste schets tot realisatie. Kies een traject — wij zorgen voor het verhaal eromheen.
            </p>
          </div>

          <div className="grid gap-px lg:grid-cols-3 bg-[#d4af37]/15">
            {FLOWS.map((flow, idx) => {
              const Icon = flow.icon;
              return (
                <button
                  key={flow.id}
                  onClick={() => onSelect(flow.id)}
                  className="group relative bg-[#0e1814] hover:bg-[#162520] transition-all duration-500 overflow-hidden text-left p-8 min-h-[280px] flex flex-col justify-between"
                  data-testid={`v1-flow-${flow.id}`}
                >
                  {/* Background image (subtle) */}
                  <div className="absolute inset-0 opacity-15 group-hover:opacity-30 transition-opacity duration-700">
                    <img src={flow.image} alt={flow.label} loading="lazy" className="w-full h-full object-cover" />
                    <div className="absolute inset-0 bg-gradient-to-br from-[#0e1814] via-transparent to-[#0e1814]" />
                  </div>

                  <div className="relative z-10">
                    <div className="flex items-center justify-between mb-4">
                      <div className="text-[10px] tracking-[0.3em] text-[#d4af37]/70 font-sans">
                        {String(idx + 1).padStart(2, '0')} · {flow.id.toUpperCase()}
                      </div>
                      <Icon size={16} className="text-[#d4af37]/60" strokeWidth={1.2} />
                    </div>

                    <h2 className="text-2xl lg:text-3xl text-white font-light tracking-tight leading-tight" style={{ fontFamily: '"Cormorant Garamond", Georgia, serif' }}>
                      {flow.label}
                    </h2>
                  </div>

                  <div className="relative z-10 mt-6">
                    <p className="text-sm text-white/55 mb-6 leading-relaxed font-sans line-clamp-2">{flow.description}</p>
                    <div className="flex items-center gap-3 text-[#d4af37] text-xs tracking-[0.2em] font-sans">
                      ONTDEK
                      <div className="h-px w-6 bg-[#d4af37] group-hover:w-12 transition-all duration-300" />
                      <ArrowRight size={12} strokeWidth={1.5} />
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          <div className="mt-16 text-center">
            <div className="text-[10px] tracking-[0.4em] text-white/30 font-sans">RECRA SOLUTIONS · POWERED BY PLEISUREWORLD</div>
          </div>
        </div>
      </div>
    </div>
  );
}


// ============================================================
// VARIANT 2 — EDITORIAL / MAGAZINE (Cereal / Kinfolk / Soho House)
// Crème + warm hout + brons, magazine-typografie, grote foto's, veel whitespace
// ============================================================
export function FlowSelectorEditorial({ onSelect }) {
  return (
    <div className="min-h-screen bg-[#f5efe4]" style={{ fontFamily: 'Georgia, "Playfair Display", serif' }} data-testid="variant-editorial">
      <header className="border-b border-[#7c5e3c]/15 px-6 py-6 sticky top-0 z-30 bg-[#f5efe4]/90 backdrop-blur-md">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-baseline gap-3">
            <div className="text-[#3a2e1f] tracking-[0.3em] text-xs font-semibold">RECRA</div>
            <div className="text-[#7c5e3c] text-xs italic">est. 2026</div>
          </div>
          <div className="text-[10px] text-[#7c5e3c] tracking-[0.4em] hidden md:block">VOLUME I · CONFIGURATOR</div>
        </div>
      </header>

      <div className="px-6 py-20 lg:py-28">
        <div className="max-w-6xl mx-auto">
          {/* Editorial intro */}
          <div className="grid lg:grid-cols-12 gap-12 mb-24">
            <div className="lg:col-span-1">
              <div className="text-[#7c5e3c] text-xs tracking-[0.4em] [writing-mode:vertical-rl] rotate-180">CHAPTER 01 · CHOICE</div>
            </div>
            <div className="lg:col-span-7">
              <h1 className="text-5xl lg:text-7xl text-[#3a2e1f] font-light tracking-tight leading-[1.05] mb-8" style={{ fontFamily: '"Cormorant Garamond", Georgia, serif', fontWeight: 400 }}>
                Het begint met<br/>een <em className="text-[#7c5e3c]">keuze.</em>
              </h1>
              <div className="h-px w-16 bg-[#7c5e3c] mb-8" />
              <p className="text-lg text-[#5a4a35] leading-relaxed max-w-xl font-light italic">
                Negen trajecten. Eén platform. Welke route past bij jouw recreatieverhaal vandaag?
              </p>
            </div>
            <div className="lg:col-span-4">
              <div className="aspect-[3/4] rounded-sm overflow-hidden">
                <img src="https://images.unsplash.com/photo-1499793983690-e29da59ef1c2?w=800&h=1000&fit=crop" alt="" className="w-full h-full object-cover" />
              </div>
            </div>
          </div>

          {/* Flow grid */}
          <div className="grid gap-y-16 gap-x-10 md:grid-cols-2 lg:grid-cols-3">
            {FLOWS.map((flow, idx) => {
              const Icon = flow.icon;
              return (
                <button
                  key={flow.id}
                  onClick={() => onSelect(flow.id)}
                  className="group text-left"
                  data-testid={`v2-flow-${flow.id}`}
                >
                  <div className="aspect-[4/5] overflow-hidden bg-[#e8dfce] mb-5 relative">
                    <img src={flow.image} alt={flow.label} loading="lazy" className="w-full h-full object-cover transition-transform duration-1000 group-hover:scale-110" />
                    <div className="absolute top-4 left-4 bg-[#f5efe4]/95 backdrop-blur-sm px-3 py-1 text-[10px] tracking-[0.3em] text-[#3a2e1f]">
                      № {String(idx + 1).padStart(2, '0')}
                    </div>
                  </div>
                  <div className="flex items-baseline gap-2 mb-1">
                    <Icon size={14} className="text-[#7c5e3c]" strokeWidth={1.5} />
                    <div className="text-[10px] tracking-[0.3em] text-[#7c5e3c] uppercase font-sans">{flow.id.replace('-', ' ')}</div>
                  </div>
                  <h2 className="text-2xl text-[#3a2e1f] font-normal tracking-tight mb-2 leading-tight group-hover:text-[#7c5e3c] transition-colors" style={{ fontFamily: '"Cormorant Garamond", Georgia, serif' }}>
                    {flow.label}
                  </h2>
                  <p className="text-sm text-[#5a4a35]/80 leading-relaxed font-sans italic">{flow.description}</p>
                  <div className="mt-4 text-[10px] tracking-[0.3em] text-[#3a2e1f] font-sans border-b border-[#3a2e1f] inline-block pb-0.5 group-hover:border-[#7c5e3c] group-hover:text-[#7c5e3c] transition-colors">
                    LEES VERDER →
                  </div>
                </button>
              );
            })}
          </div>

          <div className="text-center mt-24 pt-12 border-t border-[#7c5e3c]/20">
            <div className="text-[10px] tracking-[0.4em] text-[#7c5e3c] italic">RECRA · A PLEISUREWORLD PUBLICATION</div>
          </div>
        </div>
      </div>
    </div>
  );
}


// ============================================================
// VARIANT 3 — TECH-LUXURY (Linear / Stripe Atlas / Apple)
// Light + glassmorphism + subtiele gradients + sharp typografie
// ============================================================
export function FlowSelectorTechLuxury({ onSelect }) {
  return (
    <div className="min-h-screen bg-gradient-to-br from-[#fafaf8] via-[#f3f1e9] to-[#e9e2d3] relative overflow-hidden" data-testid="variant-tech">
      {/* Decorative blurred orbs */}
      <div className="absolute top-20 -left-40 w-[500px] h-[500px] rounded-full bg-gradient-to-br from-[#70C26C]/20 to-transparent blur-3xl" />
      <div className="absolute bottom-20 -right-40 w-[600px] h-[600px] rounded-full bg-gradient-to-br from-[#244628]/20 to-transparent blur-3xl" />
      <div className="absolute top-1/2 left-1/3 w-[400px] h-[400px] rounded-full bg-gradient-to-br from-[#fbbf24]/15 to-transparent blur-3xl" />

      <header className="relative z-30 border-b border-white/30 px-6 py-4 sticky top-0 backdrop-blur-xl bg-white/40">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-[#244628] to-[#70C26C] flex items-center justify-center">
              <Sparkles size={16} className="text-white" />
            </div>
            <div className="font-semibold text-[#244628] tracking-tight">RECRA</div>
            <div className="text-xs text-[#244628]/50 tracking-wider hidden md:block">SOLUTIONS</div>
          </div>
          <div className="text-xs text-[#244628]/60 hidden md:flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-[#10b981] animate-pulse" />
            Configurator v2.0 · Live
          </div>
        </div>
      </header>

      <div className="relative z-10 px-6 py-16 lg:py-20">
        <div className="max-w-7xl mx-auto">
          {/* Hero */}
          <div className="text-center mb-16 max-w-3xl mx-auto">
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/60 backdrop-blur-md border border-white/80 mb-6 shadow-sm">
              <Sparkles size={12} className="text-[#fbbf24]" />
              <span className="text-xs text-[#244628] font-medium">AI-powered Recreatie Platform</span>
            </div>
            <h1 className="text-5xl lg:text-7xl font-bold text-[#0a1f15] tracking-tighter mb-5 leading-[1.05]"
                style={{ background: 'linear-gradient(135deg, #0a1f15 0%, #244628 50%, #70C26C 100%)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text' }}>
              Bouw je park.<br/>In stappen.
            </h1>
            <p className="text-base text-[#244628]/65 leading-relaxed max-w-xl mx-auto">
              Kies een module en RECRA brengt je van eerste idee tot een compleet rapport — met partners, subsidies en investerings-analyse.
            </p>
          </div>

          {/* Tiles */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {FLOWS.map((flow, idx) => {
              const Icon = flow.icon;
              return (
                <button
                  key={flow.id}
                  onClick={() => onSelect(flow.id)}
                  className="group relative text-left rounded-3xl overflow-hidden bg-white/55 backdrop-blur-xl border border-white/80 hover:border-white shadow-sm hover:shadow-2xl hover:-translate-y-1.5 transition-all duration-500"
                  data-testid={`v3-flow-${flow.id}`}
                >
                  {/* Top image */}
                  <div className="relative aspect-[16/9] overflow-hidden">
                    <img src={flow.image} alt={flow.label} loading="lazy" className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110" />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/30 to-transparent" />
                    <div className="absolute top-3 left-3 px-2.5 py-1 rounded-lg bg-white/85 backdrop-blur-md text-[10px] font-mono tracking-widest text-[#244628]">
                      {String(idx + 1).padStart(2, '0')}
                    </div>
                    <div className="absolute top-3 right-3 w-9 h-9 rounded-xl flex items-center justify-center backdrop-blur-md border border-white/80 shadow-sm" style={{ background: `linear-gradient(135deg, ${flow.color}EE, ${flow.color}88)` }}>
                      <Icon size={16} className="text-white" />
                    </div>
                  </div>

                  {/* Content */}
                  <div className="p-5">
                    <h2 className="text-lg font-bold text-[#244628] tracking-tight mb-1.5">{flow.label}</h2>
                    <p className="text-xs text-[#244628]/65 leading-relaxed mb-4 line-clamp-2">{flow.description}</p>
                    <div className="flex items-center justify-between">
                      <div className="text-[10px] uppercase tracking-widest font-semibold" style={{ color: flow.color }}>
                        Open module
                      </div>
                      <div className="w-7 h-7 rounded-full flex items-center justify-center transition-all group-hover:translate-x-1" style={{ backgroundColor: `${flow.color}18`, color: flow.color }}>
                        <ArrowRight size={14} />
                      </div>
                    </div>
                  </div>

                  {/* Bottom gradient bar */}
                  <div className="absolute bottom-0 left-0 right-0 h-1 origin-left scale-x-0 group-hover:scale-x-100 transition-transform duration-500" style={{ background: `linear-gradient(90deg, ${flow.color}, ${flow.color}55)` }} />
                </button>
              );
            })}
          </div>

          <div className="mt-16 text-center">
            <div className="inline-flex items-center gap-3 px-4 py-2 rounded-full bg-white/40 backdrop-blur-md border border-white/60 text-xs text-[#244628]/70">
              <div className="w-1.5 h-1.5 rounded-full bg-[#10b981]" />
              All systems operational · RECRA × Pleisureworld
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}


// ============================================================
// PICKER — toggle between variants
// ============================================================
export function FlowSelectorVariantPicker({ onSelect, defaultVariant = 'dark' }) {
  const [variant, setVariant] = React.useState(defaultVariant);
  const variants = [
    { id: 'dark', label: 'V1 · Dark Luxury', sub: 'Aman Resorts / Rolls Royce' },
    { id: 'editorial', label: 'V2 · Editorial', sub: 'Cereal / Kinfolk / Soho House' },
    { id: 'tech', label: 'V3 · Tech-Luxury', sub: 'Linear / Stripe / Apple' },
  ];

  return (
    <div className="relative">
      {/* Floating picker bar */}
      <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 bg-black/85 backdrop-blur-xl rounded-full px-2 py-1.5 shadow-2xl border border-white/15 flex gap-1" data-testid="design-picker">
        {variants.map(v => (
          <button
            key={v.id}
            onClick={() => setVariant(v.id)}
            className={`px-4 py-2 rounded-full text-xs transition-all ${variant === v.id ? 'bg-white text-black font-semibold' : 'text-white/70 hover:text-white hover:bg-white/10'}`}
            title={v.sub}
            data-testid={`design-pick-${v.id}`}
          >
            {v.label}
          </button>
        ))}
      </div>

      {variant === 'dark' && <FlowSelectorDarkLuxury onSelect={onSelect} />}
      {variant === 'editorial' && <FlowSelectorEditorial onSelect={onSelect} />}
      {variant === 'tech' && <FlowSelectorTechLuxury onSelect={onSelect} />}
    </div>
  );
}
