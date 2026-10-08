import React, { useEffect, useState } from 'react';
import {
  Tent, Home, Gamepad2, BarChart3, Map, Settings,
  Beer, UserSquare2, Building2, Sparkles, Sun, Moon, ScanSearch, Megaphone, Compass, Users, ShowerHead, CalendarHeart,
} from 'lucide-react';

const FLOWS = [
  {
    id: 'recreatie',
    label: 'Parkontwerp & Inrichting',
    description: 'Ontwerp je terrein, voorzieningen en infrastructuur.',
    icon: Tent,
    color: '#70C26C',
    image: '/modules/parkontwerp-concept.webp',
    alt: 'Concepttekening van een camping met standplaatsen, wegen en voorzieningen in ontwikkeling',
    credit: 'AI-conceptbeeld',
  },
  {
    id: 'chalet',
    label: 'Verblijf & Wellness',
    description: 'Stel je verblijven en buitenruimte samen.',
    icon: Home,
    color: '#2563eb',
    image: '/modules/verblijf-wellness-concept.webp',
    alt: 'Conceptbeeld van een groen recreatiepark met houten lodges en een jacuzzi op het terras',
    credit: 'AI-conceptbeeld',
  },
  {
    id: 'fec',
    label: 'Fun & Beleving',
    description: 'Ontwerp je entertainmentcentrum en bereken de businesscase.',
    icon: Gamepad2,
    color: '#f59e0b',
    image: '/modules/experience-antwerp-action.webp',
    alt: 'Spelers in actie op de Magma Mayhem-lichtvloer bij Experience Factory Antwerp',
    credit: 'Experience Factory Antwerp',
  },
  {
    id: 'sanitair',
    label: 'Sanitair',
    description: 'Sanitair units voor parken, prijs of premium, smart-opties en maatwerk',
    icon: ShowerHead,
    color: '#0891b2',
    image: '/sanitair-twin.jpeg',
  },
  {
    id: 'horeca',
    label: 'Horeca & Bar',
    description: 'Bar, POS-kassa\'s, bestelzuilen, vending, pub games & terras',
    icon: Beer,
    color: '#b45309',
    image: 'https://images.unsplash.com/photo-1572116469696-31de0f17cc34?w=1600&h=900&fit=crop',
  },
  {
    id: 'acquisition',
    label: 'Acquisitie & Potentie',
    description: 'AI-rapport bij aan- of verkoop van campings en parken, × ACSI Broker',
    icon: Building2,
    color: '#0f766e',
    image: 'https://images.unsplash.com/photo-1554469384-e58fac16e23a?w=1600&h=900&fit=crop',
  },
  {
    id: 'campings-for-sale',
    label: 'Campings te koop',
    description: '10 handgeselecteerde parken × ACSI Broker, direct configureren of AI-analyse',
    icon: Home,
    color: '#0891b2',
    image: 'https://images.unsplash.com/photo-1445308394109-4ec2920981b1?w=1600&h=900&fit=crop',
  },
  {
    id: 'community',
    label: 'Community & Coaching',
    description: 'Sluit je aan bij 900+ campings, coaching, masterclasses en de Circle-community',
    icon: Users,
    color: '#db2777',
    image: 'https://images.unsplash.com/photo-1529156069898-49953e39b3ac?w=1600&h=900&fit=crop',
  },
  {
    id: 'pleisureworld',
    label: 'Pleisureworld',
    description: 'Kennisevents, kennistafels en groepsreizen van de Pleisureworld community, direct boekbaar',
    icon: CalendarHeart,
    color: '#e4572e',
    image: '/pw-netwerklunch.jpeg',
  },
  {
    id: 'rekreation',
    label: 'Totaalconcept & Revitalisering',
    description: 'Van visie tot uitvoering met Rekreation, conceptontwikkeling, revitalisering en projectregie',
    icon: Compass,
    color: '#c2410c',
    image: 'https://images.unsplash.com/photo-1470770841072-f978cf4d019e?w=1600&h=900&fit=crop',
  },
  {
    id: 'marketing',
    label: 'Marketing & Vindbaarheid',
    description: 'ACSI-vermeldingen, boekingsplatformen en online zichtbaarheid, met AI-marketingplan',
    icon: Megaphone,
    color: '#0ea5e9',
    image: 'https://images.unsplash.com/photo-1460925895917-afdab827c52f?w=1600&h=900&fit=crop',
  },
  {
    id: 'ai-scan',
    label: 'AI Terrein Scan',
    description: 'Upload meerdere foto\'s van je terrein, AI beoordeelt de staat en adviseert',
    icon: ScanSearch,
    color: '#e11d48',
    image: 'https://images.unsplash.com/photo-1473968512647-3e447244af8f?w=1600&h=900&fit=crop',
  },
  {
    id: 'dashboard',
    label: 'Platform Dashboard',
    description: 'Trends, benchmarks, lead scoring, marktdata uit de configurator',
    icon: BarChart3,
    color: '#8B6914',
    image: 'https://images.unsplash.com/photo-1460925895917-afdab827c52f?w=1600&h=900&fit=crop',
  },
  {
    id: 'roadmap',
    label: 'Idee naar Realisatie',
    description: 'Stapsgewijs van ontwerp naar vergunning, bouw en exploitatie',
    icon: Map,
    color: '#8b5cf6',
    image: 'https://images.unsplash.com/photo-1503387837-b154d5074bd2?w=1600&h=900&fit=crop',
  },
  {
    id: 'admin-suppliers',
    label: 'Leveranciersbeheer',
    description: 'Leveranciers toevoegen, bewerken en configurator-toewijzing beheren',
    icon: Settings,
    color: '#64748b',
    image: 'https://images.unsplash.com/photo-1586528116311-ad8dd3c8310d?w=1600&h=900&fit=crop',
  },
  {
    id: 'admin-partners',
    label: 'Partner Profielen',
    description: 'Rijke partner-pagina\'s beheren, Ticra, Eijsink, Madino, Arcabo en meer',
    icon: UserSquare2,
    color: '#c026d3',
    image: 'https://images.unsplash.com/photo-1556761175-b413da4baf72?w=1600&h=900&fit=crop',
  },
];

function useTheme() {
  const [theme, setTheme] = useState(() => {
    if (typeof window === 'undefined') return 'light';
    return localStorage.getItem('recra-theme') || 'light';
  });
  useEffect(() => {
    localStorage.setItem('recra-theme', theme);
  }, [theme]);
  return [theme, setTheme];
}

const ModuleTile = ({ flow, featured = false, onSelect, isDark }) => (
  <button type="button" className={`group relative text-left rounded-3xl overflow-hidden backdrop-blur-xl border shadow-sm hover:shadow-2xl hover:-translate-y-1.5 duration-500 transition-[transform,box-shadow,border-color] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#70C26C] ${
    isDark ? 'bg-white/[0.04] border-white/10 hover:border-white/20' : 'bg-white/55 border-white/80 hover:border-white'
  }`} onClick={() => onSelect(flow.id)}
    data-testid={`flow-${flow.id}`} aria-labelledby={`flow-title-${flow.id}`} aria-describedby={`flow-description-${flow.id}`}>
    <div className="relative aspect-[16/9] overflow-hidden">
      <img src={flow.image} alt={flow.alt || flow.label} loading={featured ? 'eager' : 'lazy'} decoding="async"
        className="w-full h-full object-cover object-center transition-transform duration-700 group-hover:scale-110"
        data-testid={`flow-image-${flow.id}`} />
      <div className={`absolute inset-0 bg-gradient-to-t pointer-events-none ${isDark ? 'from-black/60 via-black/10 to-transparent' : 'from-black/30 to-transparent'}`} />
      {flow.credit && <span className="absolute bottom-2 right-3 text-[8px] text-white drop-shadow-sm" data-testid={`flow-image-credit-${flow.id}`}>{flow.credit}</span>}
    </div>
    <div className="p-5">
      <h2 className={`text-lg font-bold mb-1.5 ${isDark ? 'text-white' : 'text-[#244628]'}`} id={`flow-title-${flow.id}`} data-testid={`flow-title-${flow.id}`}>{flow.label}</h2>
      <p className={`text-xs leading-relaxed mb-4 ${isDark ? 'text-white/55' : 'text-[#244628]/65'}`} id={`flow-description-${flow.id}`} data-testid={`flow-description-${flow.id}`}>{flow.description}</p>
    </div>
    <div className="absolute bottom-0 left-0 right-0 h-1 origin-left scale-x-0 group-hover:scale-x-100 transition-transform duration-500"
      style={{ background: `linear-gradient(90deg, ${flow.color}, ${flow.color}55)` }} />
  </button>
);

export function FlowSelector({ onSelect }) {
  const [theme, setTheme] = useTheme();
  const isDark = theme === 'dark';

  return (
    <div
      className={`min-h-screen relative overflow-hidden transition-colors duration-500 ${
        isDark ? 'bg-gradient-to-br from-[#050a08] via-[#0a1a13] to-[#0e2418]' : 'bg-gradient-to-br from-[#fafaf8] via-[#f3f1e9] to-[#e9e2d3]'
      }`}
      data-testid="flow-selector"
      data-theme={theme}
    >
      <div aria-hidden="true" className={`absolute top-20 -left-40 w-[500px] h-[500px] rounded-full blur-3xl pointer-events-none ${isDark ? 'bg-[#70C26C]/10' : 'bg-[#70C26C]/20'}`} />
      <div aria-hidden="true" className={`absolute bottom-20 -right-40 w-[600px] h-[600px] rounded-full blur-3xl pointer-events-none ${isDark ? 'bg-[#244628]/40' : 'bg-[#244628]/20'}`} />
      <div aria-hidden="true" className={`absolute top-1/2 left-1/3 w-[400px] h-[400px] rounded-full blur-3xl pointer-events-none ${isDark ? 'bg-[#fbbf24]/8' : 'bg-[#fbbf24]/15'}`} />
      {/* Header */}
      <header
        className={`relative z-30 px-6 py-4 sticky top-0 backdrop-blur-xl border-b transition-colors ${
          isDark ? 'bg-[#050a08]/70 border-white/10' : 'bg-white/40 border-white/30'
        }`}
      >
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-2" data-testid="home-logo">
            <img
              src={isDark ? '/recra-logo-white.png' : '/recra-logo.png'}
              alt="RECRA Connect"
              className="h-9"
              onError={(e) => { e.target.style.display = 'none'; }}
            />
          </div>

          <div className="flex items-center gap-3">
            <div className={`hidden md:flex items-center gap-2 text-xs ${isDark ? 'text-white/60' : 'text-[#244628]/60'}`} data-testid="home-brand-tagline">
              <div className="w-2 h-2 rounded-full bg-[#10b981] animate-pulse" />
              Configurator v2.0 · Live
            </div>
            <button
              onClick={() => setTheme(isDark ? 'light' : 'dark')}
              className={`w-9 h-9 rounded-full flex items-center justify-center backdrop-blur-md border transition-all ${
                isDark
                  ? 'bg-white/10 border-white/15 text-[#fbbf24] hover:bg-white/15'
                  : 'bg-white/70 border-white/80 text-[#244628] hover:bg-white shadow-sm'
              }`}
              data-testid="theme-toggle"
              aria-label={isDark ? 'Lichte weergave' : 'Donkere weergave'}
            >
              {isDark ? <Sun size={16} /> : <Moon size={16} />}
            </button>
          </div>
        </div>
      </header>

      {/* Main */}
      <div className="relative z-10 px-6 py-16 lg:py-20">
        <div className="max-w-7xl mx-auto">
          {/* Hero */}
          <div className="text-center mb-16 max-w-3xl mx-auto" data-testid="home-intro">
            <div
              className={`inline-flex items-center gap-2 px-4 py-1.5 rounded-full backdrop-blur-md border mb-6 shadow-sm ${
                isDark ? 'bg-white/5 border-white/10' : 'bg-white/60 border-white/80'
              }`}
            >
              <Sparkles size={12} className="text-[#fbbf24]" />
              <span className={`text-xs font-medium ${isDark ? 'text-white/80' : 'text-[#244628]'}`}>
                AI Partner Recreatie Platform
              </span>
            </div>

            <h1
              className="text-5xl lg:text-7xl font-bold mb-5 leading-[1.05]"
              style={isDark ? { color: '#ffffff' } : {
                background: 'linear-gradient(135deg, #0a1f15 0%, #244628 50%, #70C26C 100%)',
                WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text',
              }}
              data-testid="home-heading"
            >
              Bouw je park.<br />
              <span className={isDark ? 'text-transparent bg-clip-text bg-gradient-to-r from-[#70C26C] to-[#c8e8c4]' : ''}>In stappen.</span>
            </h1>

            <p className={`text-base leading-relaxed max-w-xl mx-auto ${isDark ? 'text-white/60' : 'text-[#244628]/65'}`} data-testid="home-description">
              Kies een module en RECRA brengt je van eerste idee tot een compleet rapport, met partners, subsidies en investerings-analyse.
            </p>
          </div>

          <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3" aria-label="Hoofdmodules" data-testid="primary-modules">
            {FLOWS.slice(0, 3).map(flow => <ModuleTile key={flow.id} flow={flow} featured onSelect={onSelect} isDark={isDark} />)}
          </section>
          <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 mt-4" aria-label="Overige modules" data-testid="secondary-modules">
            {FLOWS.slice(3).map(flow => <ModuleTile key={flow.id} flow={flow} onSelect={onSelect} isDark={isDark} />)}
          </section>

          {/* Footer status pill */}
          <footer className="mt-16 text-center" data-testid="home-image-sources">
            <div className={`inline-flex items-center gap-3 px-4 py-2 rounded-full backdrop-blur-md border text-xs ${isDark ? 'bg-white/5 border-white/10 text-white/60' : 'bg-white/40 border-white/60 text-[#244628]/70'}`}>
              RECRA × Pleisureworld
            </div>
            <p className={`text-[9px] mt-4 ${isDark ? 'text-white/55' : 'text-[#244628]/60'}`}>Actiefoto: <a className="underline" href="https://www.experience-factory.com/antwerp/nl/" target="_blank" rel="noreferrer" data-testid="experience-image-source">Experience Factory Antwerp</a> · Park- en verblijfsbeelden zijn AI-conceptvisualisaties.</p>
          </footer>
        </div>
      </div>
    </div>
  );
}
