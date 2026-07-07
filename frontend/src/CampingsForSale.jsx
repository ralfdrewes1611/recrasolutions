import React, { useEffect, useState, useMemo } from 'react';
import axios from 'axios';
import { toast } from 'sonner';
import {
  ArrowLeft, MapPin, Euro, TrendingUp, Users, Star, Building2, Sparkles,
  Filter, X, CheckCircle2, AlertTriangle, ArrowRight, Home, ChevronDown,
} from 'lucide-react';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const STATE_COLORS = {
  uitstekend: { bg: '#dcfce7', color: '#166534', label: 'Uitstekend' },
  goed: { bg: '#dbeafe', color: '#1e40af', label: 'Goed' },
  matig: { bg: '#fef3c7', color: '#92400e', label: 'Matig' },
  slecht: { bg: '#fee2e2', color: '#991b1b', label: 'Slecht' },
};

const TYPE_LABELS = {
  camping: 'Camping',
  vakantiepark: 'Vakantiepark',
  glamping: 'Glamping',
  mixed: 'Mixed (camping + park)',
};

function CampingCard({ camping, onOpen }) {
  const stateCfg = STATE_COLORS[camping.current_state] || STATE_COLORS.matig;
  const gross_margin = camping.yearly_revenue > 0
    ? Math.round(((camping.yearly_revenue - (camping.yearly_costs || 0)) / camping.yearly_revenue) * 100)
    : 0;
  return (
    <button
      onClick={() => onOpen(camping)}
      className="group text-left bg-white border border-[#e5e2d9] rounded-2xl overflow-hidden hover:shadow-xl hover:-translate-y-1 transition-all duration-300"
      data-testid={`camping-card-${camping.id}`}
    >
      <div className="relative aspect-[16/10] overflow-hidden">
        <img
          src={camping.hero_image}
          alt={camping.name}
          loading="lazy"
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent" />
        <div className="absolute top-3 left-3 flex gap-2">
          <span
            className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full"
            style={{ background: stateCfg.bg, color: stateCfg.color }}
          >
            {stateCfg.label}
          </span>
          <span className="text-[10px] font-medium bg-white/85 backdrop-blur px-2.5 py-1 rounded-full text-[#244628]">
            {TYPE_LABELS[camping.type] || camping.type}
          </span>
        </div>
        <div className="absolute bottom-3 right-3 bg-[#244628]/90 backdrop-blur text-white text-xs font-mono px-3 py-1 rounded-full">
          € {(camping.asking_price / 1000000).toFixed(2)}M
        </div>
      </div>
      <div className="p-4">
        <h3 className="font-bold text-[#244628] text-base mb-1 line-clamp-1">{camping.name}</h3>
        <div className="flex items-center gap-1 text-xs text-[#777] mb-3">
          <MapPin size={11} /> {camping.address}
        </div>
        <div className="grid grid-cols-3 gap-2 text-center">
          <div className="bg-[#fafaf7] rounded-lg p-2">
            <div className="text-[9px] uppercase tracking-wider text-[#999]">Units</div>
            <div className="text-sm font-bold text-[#244628]">{camping.num_units}</div>
          </div>
          <div className="bg-[#fafaf7] rounded-lg p-2">
            <div className="text-[9px] uppercase tracking-wider text-[#999]">Bezetting</div>
            <div className="text-sm font-bold text-[#244628]">{camping.occupancy_pct}%</div>
          </div>
          <div className="bg-[#fafaf7] rounded-lg p-2">
            <div className="text-[9px] uppercase tracking-wider text-[#999]">Marge</div>
            <div className={`text-sm font-bold ${gross_margin >= 35 ? 'text-[#10b981]' : 'text-[#f59e0b]'}`}>
              {gross_margin}%
            </div>
          </div>
        </div>
        <div className="mt-3 pt-3 border-t border-[#f0ede6] flex items-center justify-between">
          <div className="text-[10px] uppercase tracking-widest text-[#70C26C] font-semibold">
            Bekijk detail
          </div>
          <ArrowRight size={14} className="text-[#70C26C] group-hover:translate-x-1 transition-transform" />
        </div>
      </div>
    </button>
  );
}

function DetailModal({ camping, onClose, onConfigure, onAnalyse }) {
  if (!camping) return null;
  const stateCfg = STATE_COLORS[camping.current_state] || STATE_COLORS.matig;
  const yearly_profit = (camping.yearly_revenue || 0) - (camping.yearly_costs || 0);
  const roi_years = yearly_profit > 0 ? (camping.asking_price / yearly_profit).toFixed(1) : '—';

  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
      onClick={onClose}
      data-testid="camping-detail-modal"
    >
      <div
        className="bg-white rounded-3xl max-w-4xl w-full max-h-[92vh] overflow-y-auto shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Hero */}
        <div className="relative aspect-[21/9] overflow-hidden rounded-t-3xl">
          <img src={camping.hero_image} alt={camping.name} className="w-full h-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
          <button
            onClick={onClose}
            className="absolute top-4 right-4 w-10 h-10 rounded-full bg-white/90 backdrop-blur flex items-center justify-center hover:bg-white transition-colors"
            data-testid="close-camping-detail"
          >
            <X size={18} />
          </button>
          <div className="absolute bottom-6 left-6 right-6 text-white">
            <div className="flex items-center gap-2 mb-2">
              <span
                className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full"
                style={{ background: stateCfg.bg, color: stateCfg.color }}
              >
                {stateCfg.label}
              </span>
              <span className="text-[10px] font-medium bg-white/25 backdrop-blur px-2.5 py-1 rounded-full">
                {TYPE_LABELS[camping.type] || camping.type}
              </span>
              <span className="text-[10px] font-medium bg-white/25 backdrop-blur px-2.5 py-1 rounded-full">
                × ACSI Broker
              </span>
            </div>
            <h2 className="text-3xl font-bold mb-1">{camping.name}</h2>
            <div className="flex items-center gap-1 text-sm opacity-90">
              <MapPin size={14} /> {camping.address}
            </div>
          </div>
        </div>

        {/* Body */}
        <div className="p-6 space-y-6">
          {/* Kerncijfers */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <div className="bg-[#244628] text-white rounded-2xl p-4">
              <div className="text-[10px] uppercase tracking-wider opacity-70">Vraagprijs</div>
              <div className="text-2xl font-bold mt-1">€ {(camping.asking_price / 1000000).toFixed(2)}M</div>
            </div>
            <div className="bg-[#fafaf7] rounded-2xl p-4 border border-[#e5e2d9]">
              <div className="text-[10px] uppercase tracking-wider text-[#999]">Jaaromzet</div>
              <div className="text-2xl font-bold text-[#244628] mt-1">
                € {(camping.yearly_revenue / 1000).toFixed(0)}k
              </div>
            </div>
            <div className="bg-[#fafaf7] rounded-2xl p-4 border border-[#e5e2d9]">
              <div className="text-[10px] uppercase tracking-wider text-[#999]">Kosten/jaar</div>
              <div className="text-2xl font-bold text-[#f59e0b] mt-1">
                € {((camping.yearly_costs || 0) / 1000).toFixed(0)}k
              </div>
            </div>
            <div className="bg-[#fafaf7] rounded-2xl p-4 border border-[#e5e2d9]">
              <div className="text-[10px] uppercase tracking-wider text-[#999]">ROI (payback)</div>
              <div className="text-2xl font-bold text-[#10b981] mt-1">{roi_years} jr</div>
            </div>
          </div>

          {/* Details grid */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-sm">
            <Info label="Oppervlak" value={`${camping.total_area_ha} ha`} icon={Home} />
            <Info label="Units" value={camping.num_units} icon={Users} />
            <Info label="% Verhuur" value={`${camping.pct_unit_rental}%`} icon={TrendingUp} />
            <Info label="Bezetting" value={`${camping.occupancy_pct}%`} icon={Star} />
            <Info label="Laatste renovatie" value={camping.year_last_renovation} icon={Building2} />
            <Info label="Seizoensverdeling" value={camping.seasonality} icon={Star} />
            <Info label="Horeca" value={camping.has_horeca ? 'Ja' : 'Nee'} icon={Star} />
            <Info label="Wellness/Zwembad" value={(camping.has_pool || camping.has_wellness) ? 'Ja' : 'Nee'} icon={Star} />
          </div>

          {/* USP's & Issues */}
          <div className="grid md:grid-cols-2 gap-4">
            {camping.usps?.length > 0 && (
              <div className="bg-[#f0fdf4] border border-[#86efac] rounded-2xl p-4">
                <div className="text-[10px] uppercase tracking-wider text-[#166534] font-bold mb-2">
                  Sterke punten
                </div>
                <ul className="space-y-1.5">
                  {camping.usps.map((u, i) => (
                    <li key={i} className="flex items-start gap-2 text-xs text-[#166534]">
                      <CheckCircle2 size={13} className="mt-0.5 flex-shrink-0" />
                      <span>{u}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {camping.issues?.length > 0 && (
              <div className="bg-[#fef3c7] border border-[#fcd34d] rounded-2xl p-4">
                <div className="text-[10px] uppercase tracking-wider text-[#92400e] font-bold mb-2">
                  Aandachtspunten
                </div>
                <ul className="space-y-1.5">
                  {camping.issues.map((u, i) => (
                    <li key={i} className="flex items-start gap-2 text-xs text-[#92400e]">
                      <AlertTriangle size={13} className="mt-0.5 flex-shrink-0" />
                      <span>{u}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          {/* Upgrade potentie */}
          {camping.upgrade_potential && (
            <div className="bg-gradient-to-br from-[#244628] to-[#0a1f15] text-white rounded-2xl p-5">
              <div className="flex items-center gap-2 text-[10px] uppercase tracking-wider text-[#70C26C] font-bold mb-2">
                <Sparkles size={13} /> Upgrade-potentieel
              </div>
              <p className="text-sm leading-relaxed">{camping.upgrade_potential}</p>
              {camping.nearby_attractions && (
                <p className="text-xs opacity-70 mt-3 pt-3 border-t border-white/10">
                  <strong>Omgeving:</strong> {camping.nearby_attractions}
                </p>
              )}
            </div>
          )}

          {/* Park plattegrond */}
          {camping.floorplan_image && (
            <div className="bg-white border border-[#e5e2d9] rounded-2xl overflow-hidden" data-testid="camping-floorplan">
              <div className="px-4 py-3 border-b border-[#f0ede6] flex items-center gap-2 text-xs font-bold text-[#244628]">
                <Home size={13} className="text-[#70C26C]" /> Park plattegrond
              </div>
              <img
                src={camping.floorplan_image}
                alt={`Plattegrond van ${camping.name}`}
                loading="lazy"
                className="w-full object-cover"
              />
            </div>
          )}

          {/* Kaart */}
          {camping.address && (
            <div className="bg-white border border-[#e5e2d9] rounded-2xl overflow-hidden" data-testid="camping-map">
              <div className="px-4 py-3 border-b border-[#f0ede6] flex items-center justify-between">
                <div className="flex items-center gap-2 text-xs font-bold text-[#244628]">
                  <MapPin size={13} className="text-[#0f766e]" /> Locatie · satellietweergave
                </div>
                <a
                  href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(camping.address)}`}
                  target="_blank"
                  rel="noreferrer"
                  className="text-[10px] text-[#0f766e] hover:underline flex items-center gap-1"
                  data-testid="camping-map-open"
                >
                  Open in Google Maps <ArrowRight size={11} />
                </a>
              </div>
              <iframe
                title={`Kaart van ${camping.name}`}
                src={`https://www.google.com/maps?q=${encodeURIComponent(camping.address)}&t=k&output=embed`}
                width="100%"
                height="280"
                loading="lazy"
                style={{ border: 0 }}
                referrerPolicy="no-referrer-when-downgrade"
              />
            </div>
          )}

          {/* CTAs */}
          <div className="grid md:grid-cols-2 gap-3 pt-2">
            <button
              onClick={() => onConfigure(camping)}
              className="group flex items-center justify-between p-5 rounded-2xl border border-[#70C26C] bg-[#70C26C]/5 hover:bg-[#70C26C] hover:text-white transition-all"
              data-testid="cta-configure"
            >
              <div className="text-left">
                <div className="text-xs uppercase tracking-wider text-[#70C26C] group-hover:text-white/80 font-semibold mb-1">
                  Optie 1
                </div>
                <div className="font-bold text-[#244628] group-hover:text-white">
                  Configureer deze camping
                </div>
                <div className="text-xs text-[#777] group-hover:text-white/70 mt-0.5">
                  Recreatie-flow met prefill (units, oppervlak, staat)
                </div>
              </div>
              <ArrowRight size={20} className="text-[#70C26C] group-hover:text-white group-hover:translate-x-1 transition-transform" />
            </button>
            <button
              onClick={() => onAnalyse(camping)}
              className="group flex items-center justify-between p-5 rounded-2xl border border-[#0f766e] bg-[#0f766e]/5 hover:bg-[#0f766e] hover:text-white transition-all"
              data-testid="cta-analyse"
            >
              <div className="text-left">
                <div className="text-xs uppercase tracking-wider text-[#0f766e] group-hover:text-white/80 font-semibold mb-1">
                  Optie 2
                </div>
                <div className="font-bold text-[#244628] group-hover:text-white">
                  Doe M&A / Acquisitie-analyse
                </div>
                <div className="text-xs text-[#777] group-hover:text-white/70 mt-0.5">
                  AI-rapport met ROI, kansen en risico&apos;s
                </div>
              </div>
              <ArrowRight size={20} className="text-[#0f766e] group-hover:text-white group-hover:translate-x-1 transition-transform" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function Info({ label, value, icon: Icon }) {
  return (
    <div className="bg-white border border-[#e5e2d9] rounded-xl p-3">
      <div className="flex items-center gap-1 text-[10px] uppercase tracking-wider text-[#999]">
        <Icon size={10} /> {label}
      </div>
      <div className="text-sm font-bold text-[#244628] mt-1">{value}</div>
    </div>
  );
}

export default function CampingsForSale({ onBack, onConfigure, onAnalyse }) {
  const [campings, setCampings] = useState([]);
  const [meta, setMeta] = useState({ provinces: [], types: [] });
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState(null);
  const [filterProvince, setFilterProvince] = useState('all');
  const [filterType, setFilterType] = useState('all');
  const [maxPrice, setMaxPrice] = useState('');

  useEffect(() => {
    (async () => {
      try {
        const res = await axios.get(`${API}/campings-for-sale/list`);
        setCampings(res.data.campings || []);
        setMeta({ provinces: res.data.provinces || [], types: res.data.types || [] });
      } catch (e) {
        toast.error('Kon campings niet laden');
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const filtered = useMemo(() => {
    return campings.filter(c => {
      if (filterProvince !== 'all' && c.province !== filterProvince) return false;
      if (filterType !== 'all' && c.type !== filterType) return false;
      if (maxPrice && c.asking_price > parseFloat(maxPrice) * 1000000) return false;
      return true;
    });
  }, [campings, filterProvince, filterType, maxPrice]);

  const handleOpenDetail = async (camping) => {
    // fetch full detail (list only returns partial data)
    try {
      const res = await axios.get(`${API}/campings-for-sale/${camping.id}`);
      setSelected(res.data);
    } catch {
      setSelected(camping);
    }
  };

  return (
    <div className="min-h-screen bg-[#fafaf7]" data-testid="campings-for-sale-page">
      {/* Header */}
      <header className="sticky top-0 z-30 bg-white/90 backdrop-blur border-b border-[#e5e2d9]">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <button
            onClick={onBack}
            className="flex items-center gap-2 text-sm text-[#244628] hover:opacity-70"
            data-testid="back-btn"
          >
            <ArrowLeft size={16} /> Terug
          </button>
          <div className="flex items-center gap-2">
            <Building2 size={16} className="text-[#0f766e]" />
            <div className="font-bold text-[#244628]">Campings te koop</div>
            <span className="text-xs text-[#777]">· × ACSI Broker Services</span>
          </div>
          <div className="w-16" />
        </div>
      </header>

      {/* Hero */}
      <div className="max-w-7xl mx-auto px-6 py-10">
        <div className="mb-8">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#0f766e]/10 text-[#0f766e] text-xs font-semibold mb-3">
            <Sparkles size={12} /> ACSI Broker × RECRA
          </div>
          <h1 className="text-4xl sm:text-5xl font-bold text-[#244628] tracking-tight mb-2">
            {filtered.length} campings te koop
          </h1>
          <p className="text-[#555] max-w-2xl">
            Kies een object, bekijk de kerncijfers en start direct een configuratie of AI-analyse.
            Geen makelaars-tour meer nodig — jij ziet wat het waard is.</p>
        </div>

        {/* Filters */}
        <div className="bg-white border border-[#e5e2d9] rounded-2xl p-4 mb-8 flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#244628]">
            <Filter size={14} /> Filters
          </div>

          <div className="flex items-center gap-2 flex-1 min-w-[180px]">
            <label className="text-xs text-[#777]">Provincie:</label>
            <div className="relative">
              <select
                value={filterProvince}
                onChange={(e) => setFilterProvince(e.target.value)}
                className="text-xs bg-[#fafaf7] border border-[#e5e2d9] rounded-lg pl-3 pr-8 py-1.5 appearance-none cursor-pointer"
                data-testid="filter-province"
              >
                <option value="all">Alle</option>
                {meta.provinces.map(p => <option key={p} value={p}>{p}</option>)}
              </select>
              <ChevronDown size={12} className="absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none text-[#777]" />
            </div>
          </div>

          <div className="flex items-center gap-2 flex-1 min-w-[180px]">
            <label className="text-xs text-[#777]">Type:</label>
            <div className="relative">
              <select
                value={filterType}
                onChange={(e) => setFilterType(e.target.value)}
                className="text-xs bg-[#fafaf7] border border-[#e5e2d9] rounded-lg pl-3 pr-8 py-1.5 appearance-none cursor-pointer"
                data-testid="filter-type"
              >
                <option value="all">Alle</option>
                {meta.types.map(t => (
                  <option key={t} value={t}>{TYPE_LABELS[t] || t}</option>
                ))}
              </select>
              <ChevronDown size={12} className="absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none text-[#777]" />
            </div>
          </div>

          <div className="flex items-center gap-2 flex-1 min-w-[180px]">
            <label className="text-xs text-[#777]">Max prijs (M€):</label>
            <input
              type="number"
              step="0.5"
              placeholder="6.0"
              value={maxPrice}
              onChange={(e) => setMaxPrice(e.target.value)}
              className="text-xs bg-[#fafaf7] border border-[#e5e2d9] rounded-lg px-3 py-1.5 w-20"
              data-testid="filter-max-price"
            />
          </div>

          {(filterProvince !== 'all' || filterType !== 'all' || maxPrice) && (
            <button
              onClick={() => { setFilterProvince('all'); setFilterType('all'); setMaxPrice(''); }}
              className="text-xs text-[#70C26C] hover:underline flex items-center gap-1"
              data-testid="clear-filters"
            >
              <X size={11} /> Wis filters
            </button>
          )}
        </div>

        {/* Grid */}
        {loading ? (
          <div className="text-center py-20 text-[#777]">Laden…</div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-20 text-[#777]">Geen campings gevonden met deze filters.</div>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5" data-testid="campings-grid">
            {filtered.map(c => (
              <CampingCard key={c.id} camping={c} onOpen={handleOpenDetail} />
            ))}
          </div>
        )}
      </div>

      <DetailModal
        camping={selected}
        onClose={() => setSelected(null)}
        onConfigure={(c) => { setSelected(null); onConfigure?.(c); }}
        onAnalyse={(c) => { setSelected(null); onAnalyse?.(c); }}
      />
    </div>
  );
}
