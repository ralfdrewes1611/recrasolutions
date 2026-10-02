import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import axios from 'axios';
import { toast } from 'sonner';
import {
  Building2, Gamepad2, Users, DollarSign, TrendingUp, ChevronRight, ChevronLeft,
  Plus, Minus, Sparkles, AlertTriangle, Zap, Trophy, ArrowRight,
  LayoutGrid, Coffee, Car, Sword, Baby, Ticket, Route, X, Download, Lock,
  Check, Package, Map, ExternalLink, Send, Loader2, RotateCw,
} from 'lucide-react';
import { Button } from './components/ui/button';
import { Input } from './components/ui/input';
import { Label } from './components/ui/label';
import { ScrollArea } from './components/ui/scroll-area';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './components/ui/select';
import { SubsidyModule } from './SubsidyModule';
import { LocationMap } from './LocationMap';
import FecPartners from './FecPartners';
import FecHall3D from './FecHall3D';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const CATEGORY_META = {
  arcade: { label: 'Arcade & Games', icon: Gamepad2, color: '#8b5cf6' },
  karting: { label: 'Karting', icon: Car, color: '#ef4444' },
  interactive: { label: 'Interactive Experiences', icon: Sword, color: '#f59e0b' },
  indoor_play: { label: 'Indoor Speelparadijs', icon: Baby, color: '#10b981' },
  horeca: { label: 'Food & Beverage', icon: Coffee, color: '#f97316' },
};

const ZONE_META = {
  entree: { label: 'Entree & Ticketing', icon: Ticket, color: '#6366f1' },
  arcade: { label: 'Arcade & Games', icon: Gamepad2, color: '#8b5cf6' },
  karting: { label: 'Karting', icon: Car, color: '#ef4444' },
  interactive: { label: 'Interactive', icon: Sword, color: '#f59e0b' },
  indoor_play: { label: 'Indoor Play', icon: Baby, color: '#10b981' },
  horeca: { label: 'Food & Beverage', icon: Coffee, color: '#f97316' },
  routing: { label: 'Routing & Looppad', icon: Route, color: '#94a3b8' },
};

const FEC_STEPS = [
  { id: 1, title: 'Locatie', icon: Building2 },
  { id: 2, title: 'Zones', icon: LayoutGrid },
  { id: 3, title: 'Attracties', icon: Gamepad2 },
  { id: 4, title: 'Revenue', icon: TrendingUp },
];

const DEFAULT_OCC = { laag_doordeweeks: 15, laag_weekend: 40, hoog_doordeweeks: 35, hoog_weekend: 70, weekend_share: 30, hoogseizoen_share: 35 };
const DEFAULT_OPEX = { personeel_pct: 30, energie_per_m2: 4, onderhoud_pct_jaar: 6, huisvesting_per_m2: 10, overig_pct: 12 };
const OPEX_LABELS = { personeel: 'Personeel', huisvesting: 'Huisvesting / huur', energie: 'Energie', onderhoud: 'Onderhoud', overig: 'Overig' };

export function FecWizard({ onBack, userTier }) {
  const [step, setStep] = useState(1);
  const [fecProducts, setFecProducts] = useState([]);
  const [top5, setTop5] = useState([]);
  const [loading, setLoading] = useState(false);
  const [showRoadmap, setShowRoadmap] = useState(false);
  const [showSubsidy, setShowSubsidy] = useState(false);
  const [showPartners, setShowPartners] = useState(false);
  const [project, setProject] = useState({
    total_area_m2: 500,
    ceiling_height_m: 5.0,
    target_audience: 'families',
    budget_range: 'midrange',
    address: '',
    operating_hours: 10,
    operating_days: 30,
    zones: [],
  });
  const [placedItems, setPlacedItems] = useState([]);   // {uid, product_id, w_m, h_m, x, y, rotation}
  const [selectedPlaced, setSelectedPlaced] = useState(null);
  const [placeDrag, setPlaceDrag] = useState(null);
  const [view3d, setView3d] = useState(false);
  const [revenueReport, setRevenueReport] = useState(null);
  const [occupancy, setOccupancy] = useState(DEFAULT_OCC);
  const [opex, setOpex] = useState(DEFAULT_OPEX);
  const [showBcSettings, setShowBcSettings] = useState(false);
  const [detailProduct, setDetailProduct] = useState(null);
  const [quoteForm, setQuoteForm] = useState({ naam: '', email: '', telefoon: '', bedrijf: '' });
  const [quoteSending, setQuoteSending] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [selectedZone, setSelectedZone] = useState(null);
  const [dragState, setDragState] = useState(null); // { zoneId, offsetX, offsetY }
  const [resizeState, setResizeState] = useState(null); // { zoneId, startX, startY, startW, startH }
  const canvasRef = useRef(null);

  // Canvas dimensions
  const CANVAS_W = Math.max(700, Math.sqrt(project.total_area_m2) * 22);
  const CANVAS_H = Math.max(450, Math.sqrt(project.total_area_m2) * 15);
  const PX_PER_M2 = (CANVAS_W * CANVAS_H) / project.total_area_m2;
  const pxPerM = Math.sqrt(PX_PER_M2);

  const pxToM2 = (w, h) => Math.round((w * h) / PX_PER_M2);
  const m2ToPx = (m2) => {
    const side = Math.sqrt(m2 * PX_PER_M2);
    return { w: Math.round(side * 1.4), h: Math.round(side / 1.4) };
  };

  // Geplaatste attracties = de configuratie (aantal per product = aantal tegels)
  const selectedProducts = useMemo(() => {
    const counts = {};
    placedItems.forEach(it => { counts[it.product_id] = (counts[it.product_id] || 0) + 1; });
    return Object.entries(counts).map(([product_id, quantity]) => ({ product_id, quantity }));
  }, [placedItems]);

  // Gemengde bezettingsgraad (0..1) op basis van de ingestelde aannames
  const blendedOcc = useMemo(() => {
    const o = occupancy || {};
    const hoog = (o.hoogseizoen_share ?? 35) / 100, wknd = (o.weekend_share ?? 30) / 100;
    const f = ((1 - hoog) * (1 - wknd) * (o.laag_doordeweeks ?? 15)
      + (1 - hoog) * wknd * (o.laag_weekend ?? 40)
      + hoog * (1 - wknd) * (o.hoog_doordeweeks ?? 35)
      + hoog * wknd * (o.hoog_weekend ?? 70)) / 100;
    return Math.max(0, Math.min(1, f));
  }, [occupancy]);

  const realisticRoi = useCallback((product) => {
    if (!product) return 999;
    const invest = (product.price_purchase || 0) + (product.installation_cost || 0);
    const monthly = (product.revenue_per_hour || 0) * (project.operating_hours || 10) * (project.operating_days || 30) * blendedOcc;
    return monthly > 0 ? Math.round(invest / monthly * 10) / 10 : 999;
  }, [blendedOcc, project.operating_hours, project.operating_days]);

  useEffect(() => {
    axios.get(`${API}/fec/products`).then(r => setFecProducts(r.data)).catch(() => {});
    axios.get(`${API}/fec/top5`).then(r => setTop5(r.data)).catch(() => {});
    axios.get(`${API}/fec/businesscase-defaults`).then(r => {
      if (r.data?.occupancy) setOccupancy(r.data.occupancy);
      if (r.data?.opex) setOpex(r.data.opex);
    }).catch(() => {});
  }, []);

  const calculateRevenue = useCallback(async () => {
    if (selectedProducts.length === 0) { setRevenueReport(null); return; }
    try {
      const res = await axios.post(`${API}/fec/calculate-revenue`, {
        products: selectedProducts.map(sp => ({ product_id: sp.product_id, quantity: sp.quantity })),
        operating_hours: project.operating_hours,
        operating_days: project.operating_days,
        occupancy,
        opex,
        project: { total_area_m2: project.total_area_m2, ceiling_height_m: project.ceiling_height_m, zones: project.zones },
      });
      setRevenueReport(res.data);
    } catch { setRevenueReport(null); }
  }, [selectedProducts, project.operating_hours, project.operating_days, project.total_area_m2, project.ceiling_height_m, project.zones, occupancy, opex]);

  useEffect(() => { calculateRevenue(); }, [calculateRevenue]);

  const totalFootprint = placedItems.reduce((s, it) => s + (it.w_m * it.h_m), 0);
  const zoneArea = project.zones.reduce((s, z) => s + z.area_m2, 0);
  const remainingM2 = project.total_area_m2 - totalFootprint;

  // Footprint-afmetingen (meters) afleiden uit footprint_m2
  const productDims = (product) => {
    const fp = Math.max(1, product.footprint_m2 || 4);
    const side = Math.sqrt(fp);
    const w_m = Math.max(1, Math.round(side * 1.3 * 10) / 10);
    const h_m = Math.max(1, Math.round((fp / w_m) * 10) / 10);
    return { w_m, h_m };
  };

  // Plaats een attractie als tegel op de plattegrond (= toevoegen aan configuratie)
  const addProduct = (productId) => {
    const p = fecProducts.find(fp => fp.id === productId);
    if (!p) return;
    const { w_m, h_m } = productDims(p);
    const wpx = w_m * pxPerM, hpx = h_m * pxPerM;
    let x, y;
    // Zone-magnetisme: plaats direct in de bijpassende zone indien aanwezig
    const zone = project.zones.find(z => z.type === p.category);
    if (zone) {
      const n = placedItems.filter(it => {
        const pp = fecProducts.find(f => f.id === it.product_id);
        return pp && pp.category === p.category;
      }).length;
      x = Math.max(zone.x, Math.min(zone.x + Math.max(0, zone.w - wpx) , zone.x + 4 + (n % 3) * 16));
      y = Math.max(zone.y, Math.min(zone.y + Math.max(0, zone.h - hpx), zone.y + 4 + Math.floor(n / 3) * 16));
    } else {
      const count = placedItems.length;
      x = Math.max(0, Math.min(CANVAS_W - wpx - 8, 16 + (count % 5) * 44));
      y = Math.max(0, Math.min(CANVAS_H - hpx - 8, 16 + Math.floor(count / 5) * 44));
    }
    const uid = `pi-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setPlacedItems(prev => [...prev, { uid, product_id: productId, w_m, h_m, x: Math.round(x), y: Math.round(y), rotation: 0 }]);
    setSelectedPlaced(uid);
    toast.success(zone ? `${p.name} geplaatst in zone ${zone.name}` : `${p.name} geplaatst op de plattegrond`);
  };

  // Verwijder de laatst geplaatste tegel van dit product
  const removeProduct = (productId) => {
    setPlacedItems(prev => {
      for (let i = prev.length - 1; i >= 0; i--) {
        if (prev[i].product_id === productId) return prev.filter((_, idx) => idx !== i);
      }
      return prev;
    });
  };

  const removePlacedItem = (uid) => {
    setPlacedItems(prev => prev.filter(it => it.uid !== uid));
    if (selectedPlaced === uid) setSelectedPlaced(null);
  };

  const rotatePlaced = (uid) => {
    setPlacedItems(prev => prev.map(it => it.uid === uid ? { ...it, rotation: (it.rotation + 90) % 180 } : it));
  };

  const addZone = (type) => {
    const meta = ZONE_META[type];
    const { w, h } = m2ToPx(50);
    // Stack zones with offset so they don't overlap
    const offsetIdx = project.zones.length;
    const x = 20 + (offsetIdx % 3) * (w + 16);
    const y = 20 + Math.floor(offsetIdx / 3) * (h + 16);
    const newZone = {
      id: `zone-${Date.now()}`, type, name: meta.label, area_m2: 50,
      expected_capacity: 20, color: meta.color,
      x, y, w, h,
    };
    setProject(prev => ({ ...prev, zones: [...prev.zones, newZone] }));
  };

  const updateZone = (zoneId, updates) => {
    setProject(prev => ({ ...prev, zones: prev.zones.map(z => z.id === zoneId ? { ...z, ...updates } : z) }));
  };

  const removeZone = (zoneId) => {
    setProject(prev => ({ ...prev, zones: prev.zones.filter(z => z.id !== zoneId) }));
    if (selectedZone === zoneId) setSelectedZone(null);
  };

  // ============ DRAG LOGIC ============
  const handleZoneMouseDown = useCallback((e, zone) => {
    e.stopPropagation();
    e.preventDefault();
    const rect = canvasRef.current.getBoundingClientRect();
    setDragState({ zoneId: zone.id, offsetX: e.clientX - rect.left - zone.x, offsetY: e.clientY - rect.top - zone.y });
    setSelectedZone(zone.id);
  }, []);

  useEffect(() => {
    if (!dragState) return;
    const handleMove = (e) => {
      const rect = canvasRef.current.getBoundingClientRect();
      const zone = project.zones.find(z => z.id === dragState.zoneId);
      if (!zone) return;
      const newX = Math.max(0, Math.min(CANVAS_W - zone.w, e.clientX - rect.left - dragState.offsetX));
      const newY = Math.max(0, Math.min(CANVAS_H - zone.h, e.clientY - rect.top - dragState.offsetY));
      setProject(prev => ({ ...prev, zones: prev.zones.map(z => z.id === dragState.zoneId ? { ...z, x: Math.round(newX), y: Math.round(newY) } : z) }));
    };
    const handleUp = () => setDragState(null);
    document.addEventListener('mousemove', handleMove);
    document.addEventListener('mouseup', handleUp);
    return () => { document.removeEventListener('mousemove', handleMove); document.removeEventListener('mouseup', handleUp); };
  }, [dragState, CANVAS_W, CANVAS_H, project.zones]);

  // ============ RESIZE LOGIC ============
  const handleResizeMouseDown = useCallback((e, zone) => {
    e.stopPropagation();
    e.preventDefault();
    setResizeState({ zoneId: zone.id, startX: e.clientX, startY: e.clientY, startW: zone.w, startH: zone.h });
    setSelectedZone(zone.id);
  }, []);

  useEffect(() => {
    if (!resizeState) return;
    const handleMove = (e) => {
      const dx = e.clientX - resizeState.startX;
      const dy = e.clientY - resizeState.startY;
      const newW = Math.max(60, resizeState.startW + dx);
      const newH = Math.max(40, resizeState.startH + dy);
      const newM2 = pxToM2(newW, newH);
      setProject(prev => ({ ...prev, zones: prev.zones.map(z =>
        z.id === resizeState.zoneId ? { ...z, w: Math.round(newW), h: Math.round(newH), area_m2: Math.max(5, newM2) } : z
      ) }));
    };
    const handleUp = () => setResizeState(null);
    document.addEventListener('mousemove', handleMove);
    document.addEventListener('mouseup', handleUp);
    return () => { document.removeEventListener('mousemove', handleMove); document.removeEventListener('mouseup', handleUp); };
  }, [resizeState]);

  // Deselect on canvas click
  const handleCanvasClick = (e) => {
    if (e.target === canvasRef.current) { setSelectedZone(null); setSelectedPlaced(null); }
  };

  // ============ PLACED ATTRACTIE DRAG ============
  const tileSize = (it) => {
    const wpx = it.w_m * pxPerM, hpx = it.h_m * pxPerM;
    return it.rotation === 90 ? { w: hpx, h: wpx } : { w: wpx, h: hpx };
  };

  const handlePlacedMouseDown = useCallback((e, it) => {
    e.stopPropagation();
    e.preventDefault();
    const rect = canvasRef.current.getBoundingClientRect();
    setPlaceDrag({ uid: it.uid, offsetX: e.clientX - rect.left - it.x, offsetY: e.clientY - rect.top - it.y });
    setSelectedPlaced(it.uid);
  }, []);

  // Zone-magnetisme: klik een tegel in de bijpassende zone zodra je 'm daar loslaat
  const snapToZone = useCallback((it) => {
    const product = fecProducts.find(fp => fp.id === it.product_id);
    const cat = product?.category;
    const zone = project.zones.find(z => z.type === cat);
    if (!zone) return it;
    const { w, h } = it.rotation === 90
      ? { w: it.h_m * pxPerM, h: it.w_m * pxPerM }
      : { w: it.w_m * pxPerM, h: it.h_m * pxPerM };
    const cx = it.x + w / 2, cy = it.y + h / 2;
    if (cx >= zone.x && cx <= zone.x + zone.w && cy >= zone.y && cy <= zone.y + zone.h) {
      const nx = Math.max(zone.x, Math.min(zone.x + Math.max(0, zone.w - w), it.x));
      const ny = Math.max(zone.y, Math.min(zone.y + Math.max(0, zone.h - h), it.y));
      return { ...it, x: Math.round(nx), y: Math.round(ny) };
    }
    return it;
  }, [fecProducts, project.zones, pxPerM]);

  useEffect(() => {
    if (!placeDrag) return;
    const handleMove = (e) => {
      const rect = canvasRef.current.getBoundingClientRect();
      setPlacedItems(prev => prev.map(it => {
        if (it.uid !== placeDrag.uid) return it;
        const { w, h } = tileSize(it);
        const nx = Math.max(0, Math.min(CANVAS_W - w, e.clientX - rect.left - placeDrag.offsetX));
        const ny = Math.max(0, Math.min(CANVAS_H - h, e.clientY - rect.top - placeDrag.offsetY));
        return { ...it, x: Math.round(nx), y: Math.round(ny) };
      }));
    };
    const handleUp = () => {
      setPlacedItems(prev => prev.map(it => it.uid === placeDrag.uid ? snapToZone(it) : it));
      setPlaceDrag(null);
    };
    document.addEventListener('mousemove', handleMove);
    document.addEventListener('mouseup', handleUp);
    return () => { document.removeEventListener('mousemove', handleMove); document.removeEventListener('mouseup', handleUp); };
  }, [placeDrag, CANVAS_W, CANVAS_H, pxPerM, snapToZone]);

  // Attracties die buiten hun bijpassende zone staan (waarschuwing)
  const zoneWarnUids = useMemo(() => {
    const bad = new Set();
    if (!project.zones.length) return bad;
    placedItems.forEach(it => {
      const product = fecProducts.find(fp => fp.id === it.product_id);
      const cat = product?.category;
      const matching = project.zones.filter(z => z.type === cat);
      if (matching.length === 0) return;
      const { w, h } = it.rotation === 90
        ? { w: it.h_m * pxPerM, h: it.w_m * pxPerM }
        : { w: it.w_m * pxPerM, h: it.h_m * pxPerM };
      const inside = matching.some(z => it.x >= z.x - 3 && it.y >= z.y - 3 && it.x + w <= z.x + z.w + 3 && it.y + h <= z.y + z.h + 3);
      if (!inside) bad.add(it.uid);
    });
    return bad;
  }, [placedItems, project.zones, fecProducts, pxPerM]);

  // Overlap-detectie (AABB) tussen geplaatste tegels
  const overlapUids = useMemo(() => {
    const boxes = placedItems.map(it => {
      const { w, h } = it.rotation === 90
        ? { w: it.h_m * pxPerM, h: it.w_m * pxPerM }
        : { w: it.w_m * pxPerM, h: it.h_m * pxPerM };
      return { uid: it.uid, x1: it.x, y1: it.y, x2: it.x + w, y2: it.y + h };
    });
    const bad = new Set();
    for (let i = 0; i < boxes.length; i++) {
      for (let j = i + 1; j < boxes.length; j++) {
        const a = boxes[i], b = boxes[j];
        if (a.x1 < b.x2 && a.x2 > b.x1 && a.y1 < b.y2 && a.y2 > b.y1) { bad.add(a.uid); bad.add(b.uid); }
      }
    }
    return bad;
  }, [placedItems, pxPerM]);

  const filteredProducts = selectedCategory === 'all' ? fecProducts : fecProducts.filter(p => p.category === selectedCategory);

  const submitQuote = async () => {
    if (!detailProduct) return;
    if (!quoteForm.naam || !quoteForm.email) { toast.error('Naam en e-mail zijn verplicht'); return; }
    try {
      setQuoteSending(true);
      await axios.post(`${API}/crm/leads`, {
        naam: quoteForm.naam, email: quoteForm.email, telefoon: quoteForm.telefoon, bedrijf: quoteForm.bedrijf,
        flow_type: 'fec', bron: 'fec',
        project_beschrijving: `FEC offerteaanvraag: ${detailProduct.name} (${detailProduct.supplier}) - investering ca. € ${detailProduct.price_purchase?.toLocaleString()}.`,
        investering: `€ ${detailProduct.price_purchase?.toLocaleString()}`,
      });
      toast.success('Offerteaanvraag verstuurd, RECRA koppelt u aan de leverancier');
      // Open mailto naar leverancier (of RECRA als fallback)
      const to = detailProduct.contact_email || 'info@recra-connect.nl';
      const subject = encodeURIComponent(`Offerteaanvraag: ${detailProduct.name}`);
      const body = encodeURIComponent(
        `Beste ${detailProduct.supplier || 'team'},\n\nVia RECRA Connect wil ik graag een offerte aanvragen voor:\n` +
        `Product: ${detailProduct.name}\nLeverancier: ${detailProduct.supplier}\nIndicatie investering: € ${detailProduct.price_purchase?.toLocaleString()}\n\n` +
        `Naam: ${quoteForm.naam}\nBedrijf: ${quoteForm.bedrijf}\nE-mail: ${quoteForm.email}\nTelefoon: ${quoteForm.telefoon}\n\nMet vriendelijke groet,\n${quoteForm.naam}`
      );
      window.open(`mailto:${to}?subject=${subject}&body=${body}`, '_blank');
      setQuoteForm({ naam: '', email: '', telefoon: '', bedrijf: '' });
      setDetailProduct(null);
    } catch {
      toast.error('Kon offerteaanvraag niet versturen');
    } finally {
      setQuoteSending(false);
    }
  };

  const exportFecPDF = async () => {
    if (selectedProducts.length === 0) { toast.error('Selecteer eerst attracties'); return; }
    try {
      setLoading(true);
      const res = await axios.post(`${API}/fec/pdf`, {
        products: selectedProducts.map(sp => ({ product_id: sp.product_id, quantity: sp.quantity })),
        operating_hours: project.operating_hours,
        operating_days: project.operating_days,
        occupancy,
        opex,
        project: {
          total_area_m2: project.total_area_m2,
          ceiling_height_m: project.ceiling_height_m,
          target_audience: project.target_audience,
          zones: project.zones,
        },
      });
      const printWindow = window.open('', '_blank');
      printWindow.document.write(res.data.html);
      printWindow.document.close();
      printWindow.focus();
      setTimeout(() => printWindow.print(), 500);
      toast.success('Business Case PDF gegenereerd');
    } catch {
      toast.error('Kon PDF niet genereren');
    } finally {
      setLoading(false);
    }
  };

  if (showRoadmap) {
    const { RoadmapView } = require('./RoadmapView');
    return (
      <RoadmapView
        flowType="fec"
        onBack={() => setShowRoadmap(false)}
        projectSummary={revenueReport ? {
          name: 'FEC Business Case',
          details: `${project.total_area_m2}m² · ${selectedProducts.length} attracties · ${project.target_audience}`,
          investment: revenueReport.total_investment,
        } : null}
      />
    );
  }

  return (
    <div className="h-screen w-full flex flex-col overflow-hidden bg-[#FDF9ED]">
      {/* Header */}
      <header className="h-16 bg-[#244628] flex items-center justify-between px-6 flex-shrink-0">
        <div className="flex items-center gap-4">
          <button onClick={onBack} className="flex items-center gap-2 hover:opacity-80" data-testid="fec-back-btn">
            <img src="/recra-logo-white.png" alt="RECRA Connect" className="h-8" />
          </button>
          <span className="text-white/40">|</span>
          <span className="text-[#f59e0b] text-sm font-medium">FEC & Experience</span>
          <span className="bg-[#f59e0b]/20 text-[#f59e0b] text-xs px-2 py-0.5 rounded-full font-medium">Revenue Engine</span>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={() => setShowPartners(true)}
            className="text-white/60 hover:text-white text-xs flex items-center gap-1 px-3 py-1.5 rounded-full hover:bg-white/10 transition-all"
            data-testid="fec-partners-btn">
            <Users size={14} /> Leveranciers & Partners
          </button>
          <button onClick={() => setShowSubsidy(!showSubsidy)}
            className={`text-xs flex items-center gap-1 px-3 py-1.5 rounded-full transition-all ${showSubsidy ? 'bg-[#f59e0b] text-white font-bold' : 'text-white/60 hover:text-white hover:bg-white/10'}`}
            data-testid="fec-subsidy-btn">
            <TrendingUp size={14} /> Subsidie Check
          </button>
          <button onClick={() => setShowRoadmap(true)}
            className="text-white/60 hover:text-white text-xs flex items-center gap-1 px-3 py-1.5 rounded-full hover:bg-white/10 transition-all"
            data-testid="fec-roadmap-btn">
            <Map size={14} /> Roadmap
          </button>
          <button onClick={exportFecPDF} disabled={selectedProducts.length === 0 || loading}
            className="text-white/90 hover:text-white text-xs flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#f59e0b] hover:bg-[#e68a00] disabled:opacity-40 transition-all font-medium"
            data-testid="fec-pdf-btn">
            <Download size={14} /> {loading ? 'Genereren...' : 'Business Case PDF'}
          </button>
        </div>
      </header>

      <div className="flex-1 flex overflow-hidden">
        {/* Left Sidebar - Steps & Input */}
        <div className="w-80 flex-shrink-0 border-r border-[#e5e2d9] bg-[#FFFEF8] flex flex-col">
          {/* Step Navigation */}
          <div className="p-3 border-b border-[#e5e2d9]">
            <div className="flex gap-1">
              {FEC_STEPS.map((s) => {
                const Icon = s.icon;
                const isActive = step === s.id;
                const isDone = step > s.id;
                return (
                  <button key={s.id} onClick={() => setStep(s.id)}
                    className={`flex-1 flex flex-col items-center gap-1 p-2 rounded-lg transition-all text-center ${isActive ? 'bg-[#f59e0b]/10 border border-[#f59e0b]/30' : isDone ? 'bg-[#f59e0b]/5' : 'hover:bg-[#FDF9ED]'}`}
                    data-testid={`fec-step-${s.id}`}
                  >
                    <div className={`w-7 h-7 rounded-lg flex items-center justify-center ${isActive || isDone ? 'bg-[#f59e0b] text-white' : 'bg-[#e5e2d9] text-[#777]'}`}>
                      {isDone ? <Check size={14} /> : <Icon size={14} />}
                    </div>
                    <span className={`text-[10px] font-medium ${isActive ? 'text-[#f59e0b]' : 'text-[#777]'}`}>{s.title}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Step Content */}
          <ScrollArea className="flex-1 p-4">
            {step === 1 && (
              <div className="space-y-4" data-testid="fec-step-1-content">
                <h3 className="font-bold text-[#333] text-sm">FEC Locatie & Ruimte</h3>
                <div>
                  <Label className="text-sm text-[#333]">Totale oppervlakte (m²)</Label>
                  <Input type="number" value={project.total_area_m2} onChange={(e) => setProject(prev => ({ ...prev, total_area_m2: parseInt(e.target.value) || 100 }))}
                    className="mt-1 bg-white border-[#e5e2d9]" data-testid="fec-area-input" />
                </div>
                <div>
                  <Label className="text-sm text-[#333]">Plafondhoogte (m)</Label>
                  <Input type="number" step="0.5" value={project.ceiling_height_m} onChange={(e) => setProject(prev => ({ ...prev, ceiling_height_m: parseFloat(e.target.value) || 3 }))}
                    className="mt-1 bg-white border-[#e5e2d9]" data-testid="fec-ceiling-input" />
                  <p className="text-[10px] text-[#777] mt-1">Volume: {Math.round(project.total_area_m2 * project.ceiling_height_m).toLocaleString()} m³</p>
                </div>
                <div>
                  <Label className="text-sm text-[#333]">Doelgroep</Label>
                  <Select value={project.target_audience} onValueChange={(v) => setProject(prev => ({ ...prev, target_audience: v }))}>
                    <SelectTrigger className="mt-1 bg-white border-[#e5e2d9]" data-testid="fec-audience-select">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="bg-white">
                      <SelectItem value="families">Families met kinderen</SelectItem>
                      <SelectItem value="teens">Tieners & jongvolwassenen</SelectItem>
                      <SelectItem value="all_ages">Alle leeftijden</SelectItem>
                      <SelectItem value="corporate">Zakelijk / teambuilding</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <Label className="text-sm text-[#333]">Openingsuren/dag</Label>
                    <Input type="number" value={project.operating_hours} onChange={(e) => setProject(prev => ({ ...prev, operating_hours: parseFloat(e.target.value) || 8 }))}
                      className="mt-1 bg-white border-[#e5e2d9]" data-testid="fec-hours-input" />
                  </div>
                  <div>
                    <Label className="text-sm text-[#333]">Dagen/maand</Label>
                    <Input type="number" value={project.operating_days} onChange={(e) => setProject(prev => ({ ...prev, operating_days: parseInt(e.target.value) || 25 }))}
                      className="mt-1 bg-white border-[#e5e2d9]" data-testid="fec-days-input" />
                  </div>
                </div>
                <div>
                  <Label className="text-sm text-[#333]">Adres</Label>
                  <Input value={project.address} onChange={(e) => setProject(prev => ({ ...prev, address: e.target.value }))}
                    className="mt-1 bg-white border-[#e5e2d9]" placeholder="Straat, Stad" data-testid="fec-address-input" />
                </div>
                <LocationMap address={project.address} height={170} testId="fec-location-map" />
              </div>
            )}

            {step === 2 && (
              <div className="space-y-4" data-testid="fec-step-2-content">
                <h3 className="font-bold text-[#333] text-sm">Zones Indelen</h3>
                <p className="text-xs text-[#777]">Bouw eerst uw zones voordat u attracties selecteert.</p>

                <div className="grid grid-cols-2 gap-2">
                  {Object.entries(ZONE_META).map(([type, meta]) => {
                    const Icon = meta.icon;
                    const hasZone = project.zones.some(z => z.type === type);
                    return (
                      <button key={type} onClick={() => addZone(type)}
                        className={`p-2.5 rounded-xl border-2 text-left transition-all bg-white ${hasZone ? 'border-current opacity-60' : 'border-[#e5e2d9] hover:border-current'}`}
                        style={{ '--tw-border-opacity': 1, borderColor: hasZone ? meta.color : undefined }}
                        data-testid={`add-zone-${type}`}
                      >
                        <Icon size={18} style={{ color: meta.color }} />
                        <div className="text-[11px] font-medium text-[#333] mt-1">{meta.label}</div>
                      </button>
                    );
                  })}
                </div>

                {project.zones.length > 0 && (
                  <div className="space-y-2">
                    <div className="flex justify-between text-xs text-[#777]">
                      <span>{project.zones.length} zones</span>
                      <span>{zoneArea}m² / {project.total_area_m2}m²</span>
                    </div>
                    {project.zones.map((zone) => {
                      const meta = ZONE_META[zone.type];
                      const Icon = meta?.icon || Package;
                      const isSelected = selectedZone === zone.id;
                      return (
                        <div key={zone.id} className={`p-2.5 rounded-lg border bg-white transition-all ${isSelected ? 'ring-2 ring-offset-1' : ''}`} style={{ borderColor: zone.color + '40', '--tw-ring-color': zone.color }} data-testid={`zone-item-${zone.id}`}>
                          <div className="flex items-center justify-between mb-2">
                            <button className="flex items-center gap-2" onClick={() => setSelectedZone(isSelected ? null : zone.id)}>
                              <Icon size={14} style={{ color: zone.color }} />
                              <span className="text-xs font-medium text-[#333]">{zone.name}</span>
                            </button>
                            <Button variant="ghost" size="icon" className="h-6 w-6 text-[#777] hover:text-red-500" onClick={() => removeZone(zone.id)}>
                              <X size={12} />
                            </Button>
                          </div>
                          <div className="flex gap-2">
                            <div className="flex-1">
                              <Label className="text-[10px] text-[#777]">m²</Label>
                              <Input type="number" value={zone.area_m2} onChange={(e) => {
                                const newM2 = parseInt(e.target.value) || 10;
                                const { w, h } = m2ToPx(newM2);
                                updateZone(zone.id, { area_m2: newM2, w, h });
                              }}
                                className="h-7 text-xs bg-white border-[#e5e2d9]" />
                            </div>
                            <div className="flex-1">
                              <Label className="text-[10px] text-[#777]">Capaciteit</Label>
                              <Input type="number" value={zone.expected_capacity} onChange={(e) => updateZone(zone.id, { expected_capacity: parseInt(e.target.value) || 0 })}
                                className="h-7 text-xs bg-white border-[#e5e2d9]" />
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* Zone area bar */}
                {project.zones.length > 0 && (
                  <div className="rounded-lg overflow-hidden h-6 flex" data-testid="zone-bar">
                    {project.zones.map(z => (
                      <div key={z.id} style={{ width: `${Math.max(2, (z.area_m2 / project.total_area_m2) * 100)}%`, backgroundColor: z.color }}
                        className={`h-full flex items-center justify-center cursor-pointer transition-opacity ${selectedZone && selectedZone !== z.id ? 'opacity-40' : ''}`}
                        onClick={() => setSelectedZone(selectedZone === z.id ? null : z.id)}>
                        <span className="text-[8px] text-white font-bold truncate px-1">{z.area_m2}m²</span>
                      </div>
                    ))}
                    {remainingM2 > 0 && (
                      <div style={{ width: `${(remainingM2 / project.total_area_m2) * 100}%` }} className="h-full bg-[#e5e2d9] flex items-center justify-center">
                        <span className="text-[8px] text-[#777] font-bold">{Math.round(remainingM2)}m²</span>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {step === 3 && (
              <div className="space-y-3" data-testid="fec-step-3-content">
                <div className="p-2.5 rounded-lg bg-[#244628] text-white">
                  <div className="text-xs font-bold flex items-center gap-1.5"><LayoutGrid size={13} /> Stel uw FEC samen</div>
                  <p className="text-[10px] text-white/70 mt-0.5">Plaats attracties op de plattegrond; sleep ze op hun plek en roteer ze. De bezette ruimte en businesscase updaten mee.</p>
                </div>
                <h3 className="font-bold text-[#333] text-sm">Top Geldverdieners</h3>

                {/* Top 5 highlight */}
                {top5.length > 0 && (
                  <div className="p-3 rounded-xl bg-[#f59e0b]/10 border border-[#f59e0b]/20">
                    <div className="flex items-center gap-2 mb-2">
                      <Trophy size={16} className="text-[#f59e0b]" />
                      <span className="text-xs font-bold text-[#333]">Top 5 per m² omzet</span>
                    </div>
                    <div className="space-y-1">
                      {top5.map((p, i) => (
                        <button key={p.id} onClick={() => addProduct(p.id)}
                          className="w-full flex items-center justify-between p-1.5 rounded-lg hover:bg-white/80 transition-all text-left"
                          data-testid={`top5-${i}`}
                        >
                          <div className="flex items-center gap-2">
                            <span className="text-[10px] font-bold text-[#f59e0b] w-4">#{i + 1}</span>
                            <span className="text-xs text-[#333] font-medium truncate">{p.name}</span>
                          </div>
                          <span className="text-[10px] font-bold text-[#f59e0b]">€{p.revenue_per_m2}/m²</span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Category filter */}
                <Select value={selectedCategory} onValueChange={setSelectedCategory}>
                  <SelectTrigger className="bg-white border-[#e5e2d9]" data-testid="fec-category-select">
                    <SelectValue placeholder="Alle categorieën" />
                  </SelectTrigger>
                  <SelectContent className="bg-white">
                    <SelectItem value="all">Alle categorieën</SelectItem>
                    {Object.entries(CATEGORY_META).map(([key, meta]) => (
                      <SelectItem key={key} value={key}>{meta.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                {/* Products */}
                <div className="space-y-2">
                  {filteredProducts.map((product) => {
                    const meta = CATEGORY_META[product.category] || { icon: Package, color: '#777', label: product.category };
                    const Icon = meta.icon;
                    const selected = selectedProducts.find(sp => sp.product_id === product.id);
                    return (
                      <div key={product.id}
                        className={`p-3 rounded-xl border-2 bg-white transition-all ${selected ? 'border-[#f59e0b] bg-[#f59e0b]/5' : 'border-[#e5e2d9] hover:border-[#f59e0b]/50'}`}
                        data-testid={`fec-product-${product.id}`}
                      >
                        <div className="flex items-start gap-2.5 cursor-pointer" onClick={() => setDetailProduct(product)} data-testid={`fec-product-detail-${product.id}`}>
                          {product.image ? (
                            <img src={product.image} alt={product.name} className="w-11 h-11 rounded-lg object-cover flex-shrink-0" data-testid={`fec-product-img-${product.id}`} />
                          ) : (
                            <div className="w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0" style={{ backgroundColor: `${meta.color}15` }}>
                              <Icon size={18} style={{ color: meta.color }} />
                            </div>
                          )}
                          <div className="flex-1 min-w-0">
                            <div className="font-semibold text-xs text-[#333] truncate flex items-center gap-1">{product.name}<ChevronRight size={12} className="text-[#f59e0b] flex-shrink-0" /></div>
                            <div className="text-[10px] text-[#777] line-clamp-1">{product.supplier} · {product.footprint_m2}m²{product.website ? ' · koploper' : ''}</div>
                            <div className="flex items-center gap-3 mt-1">
                              <span className="text-xs font-bold text-[#f59e0b]">€{product.revenue_per_hour}/uur</span>
                              <span className="text-[10px] text-[#777]">ROI {realisticRoi(product)} mnd</span>
                              <span className="text-[10px] text-[#777]">Lease €{product.price_lease_monthly}/mnd</span>
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-2 mt-2">
                          {selected ? (
                            <div className="flex items-center gap-2 flex-1">
                              <Button variant="outline" size="icon" className="h-7 w-7 border-[#e5e2d9]" onClick={() => removeProduct(product.id)} data-testid={`fec-product-remove-${product.id}`}>
                                <Minus size={12} />
                              </Button>
                              <span className="text-sm font-bold text-[#333] w-6 text-center" data-testid={`fec-product-qty-${product.id}`}>{selected.quantity}</span>
                              <Button variant="outline" size="icon" className="h-7 w-7 border-[#e5e2d9]" onClick={() => addProduct(product.id)} data-testid={`fec-product-place-more-${product.id}`}>
                                <Plus size={12} />
                              </Button>
                              <span className="text-[10px] text-[#777] ml-auto">geplaatst</span>
                            </div>
                          ) : (
                            <Button size="sm" className="w-full h-7 bg-[#f59e0b] hover:bg-[#e68a00] text-white text-xs" onClick={() => addProduct(product.id)} data-testid={`fec-product-place-${product.id}`}>
                              <Plus size={12} className="mr-1" /> Plaats op plattegrond · €{product.price_purchase.toLocaleString()}
                            </Button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {step === 4 && (
              <div className="space-y-4" data-testid="fec-step-4-content">
                <div className="flex items-center justify-between">
                  <h3 className="font-bold text-[#333] text-sm">Businesscase</h3>
                  <button onClick={() => setShowBcSettings(v => !v)}
                    className="text-[11px] font-medium text-[#f59e0b] hover:underline flex items-center gap-1"
                    data-testid="fec-bc-settings-toggle">
                    {showBcSettings ? 'Verberg aannames' : 'Pas aannames aan'}
                  </button>
                </div>

                {/* Businesscase aannames: bezetting + opex */}
                {showBcSettings && (
                  <div className="p-3 rounded-xl bg-[#FDF9ED] border border-[#f59e0b]/30 space-y-3" data-testid="fec-bc-settings">
                    <div>
                      <div className="text-[11px] font-bold text-[#333] mb-1.5">Bezettingsgraad (%)</div>
                      <div className="grid grid-cols-2 gap-2">
                        {[
                          ['laag_doordeweeks', 'Laagseizoen doordeweeks'],
                          ['laag_weekend', 'Laagseizoen weekend'],
                          ['hoog_doordeweeks', 'Hoogseizoen doordeweeks'],
                          ['hoog_weekend', 'Hoogseizoen weekend'],
                          ['weekend_share', '% dagen weekend/vakantie'],
                          ['hoogseizoen_share', '% periode hoogseizoen'],
                        ].map(([key, label]) => (
                          <div key={key}>
                            <Label className="text-[10px] text-[#777]">{label}</Label>
                            <Input type="number" value={occupancy[key]}
                              onChange={(e) => setOccupancy(prev => ({ ...prev, [key]: parseFloat(e.target.value) || 0 }))}
                              className="mt-0.5 h-7 text-xs bg-white border-[#e5e2d9]" data-testid={`fec-occ-${key}`} />
                          </div>
                        ))}
                      </div>
                    </div>
                    <div>
                      <div className="text-[11px] font-bold text-[#333] mb-1.5">Operationele kosten (OPEX)</div>
                      <div className="grid grid-cols-2 gap-2">
                        {[
                          ['personeel_pct', 'Personeel (% omzet)'],
                          ['overig_pct', 'Overig (% omzet)'],
                          ['huisvesting_per_m2', 'Huur (€/m²/mnd)'],
                          ['energie_per_m2', 'Energie (€/m²/mnd)'],
                          ['onderhoud_pct_jaar', 'Onderhoud (%/jaar invest.)'],
                        ].map(([key, label]) => (
                          <div key={key}>
                            <Label className="text-[10px] text-[#777]">{label}</Label>
                            <Input type="number" value={opex[key]}
                              onChange={(e) => setOpex(prev => ({ ...prev, [key]: parseFloat(e.target.value) || 0 }))}
                              className="mt-0.5 h-7 text-xs bg-white border-[#e5e2d9]" data-testid={`fec-opex-${key}`} />
                          </div>
                        ))}
                      </div>
                    </div>
                    <button onClick={() => { setOccupancy(DEFAULT_OCC); setOpex(DEFAULT_OPEX); }}
                      className="text-[10px] text-[#777] hover:underline" data-testid="fec-bc-reset">
                      Herstel realistische standaarden
                    </button>
                  </div>
                )}

                {revenueReport ? (
                  <>
                    {/* Key metrics */}
                    <div className="grid grid-cols-2 gap-2">
                      <div className="p-3 rounded-xl bg-[#f59e0b]/10 border border-[#f59e0b]/20">
                        <div className="text-[10px] text-[#777]">Investering</div>
                        <div className="font-bold text-[#f59e0b]" data-testid="fec-total-investment">€ {revenueReport.total_investment.toLocaleString()}</div>
                      </div>
                      <div className="p-3 rounded-xl bg-[#10b981]/10 border border-[#10b981]/20">
                        <div className="text-[10px] text-[#777]">Omzet/maand ({revenueReport.occupancy_pct}%)</div>
                        <div className="font-bold text-[#10b981]" data-testid="fec-monthly-revenue">€ {revenueReport.total_monthly_revenue.toLocaleString()}</div>
                      </div>
                      <div className="p-3 rounded-xl bg-[#244628]/10 border border-[#244628]/20">
                        <div className="text-[10px] text-[#777]">Netto resultaat/mnd</div>
                        <div className={`font-bold ${revenueReport.net_operating_monthly >= 0 ? 'text-[#244628]' : 'text-red-500'}`} data-testid="fec-net-monthly">€ {revenueReport.net_operating_monthly.toLocaleString()}</div>
                        <div className="text-[9px] text-[#777]">{revenueReport.net_margin_pct}% marge</div>
                      </div>
                      <div className="p-3 rounded-xl bg-[#8b5cf6]/10 border border-[#8b5cf6]/20">
                        <div className="text-[10px] text-[#777]">Terugverdientijd</div>
                        <div className="font-bold text-[#8b5cf6]" data-testid="fec-payback">{revenueReport.payback_months >= 999 ? 'n.v.t.' : `${revenueReport.payback_months} mnd`}</div>
                        <div className="text-[9px] text-[#777]">op netto resultaat</div>
                      </div>
                    </div>

                    {/* Hint bij negatief netto resultaat: ruimte onderbenut */}
                    {revenueReport.net_operating_monthly < 0 && (
                      <div className="p-2.5 rounded-lg bg-amber-50 border border-amber-300 flex items-start gap-2" data-testid="fec-negative-hint">
                        <AlertTriangle size={14} className="text-amber-500 mt-0.5 flex-shrink-0" />
                        <div className="text-[11px] text-[#92600a]">
                          Netto resultaat is nog negatief: uw {project.total_area_m2} m² is onderbenut met de huidige attracties (de huur loopt door over de hele ruimte). Voeg meer attracties toe om de omzet per m² te verhogen, of pas de aannames aan voor uw specifieke case.
                        </div>
                      </div>
                    )}

                    {/* OPEX breakdown */}
                    <div className="p-3 rounded-xl bg-white border border-[#e5e2d9]" data-testid="fec-opex-breakdown">
                      <div className="flex items-center justify-between mb-1.5">
                        <span className="text-xs font-bold text-[#333]">Operationele kosten / maand</span>
                        <span className="text-xs font-bold text-[#ef4444]">€ {revenueReport.total_opex_monthly.toLocaleString()}</span>
                      </div>
                      <div className="space-y-1">
                        {Object.entries(OPEX_LABELS).map(([key, label]) => (
                          <div key={key} className="flex justify-between text-[11px]">
                            <span className="text-[#777]">{label}</span>
                            <span className="text-[#333] font-medium">€ {(revenueReport.opex_breakdown?.[key] || 0).toLocaleString()}</span>
                          </div>
                        ))}
                      </div>
                      <div className="h-px bg-[#e5e2d9] my-1.5" />
                      <div className="flex justify-between text-[11px]">
                        <span className="text-[#777]">Bruto omzet (realistisch)</span>
                        <span className="text-[#10b981] font-bold">€ {revenueReport.total_monthly_revenue.toLocaleString()}</span>
                      </div>
                      <div className="flex justify-between text-[11px]">
                        <span className="text-[#777]">Theoretisch (100% bezetting)</span>
                        <span className="text-[#777]">€ {revenueReport.theoretical_monthly_revenue.toLocaleString()}</span>
                      </div>
                    </div>

                    {/* Lease option */}
                    {revenueReport.total_lease_monthly > 0 && (
                      <div className="p-3 rounded-xl bg-white border border-[#e5e2d9]">
                        <div className="text-xs font-bold text-[#333] mb-1.5">Operational Lease</div>
                        <div className="flex justify-between text-sm mb-1">
                          <span className="text-[#777]">Totaal lease/maand</span>
                          <span className="font-bold text-[#f59e0b]" data-testid="fec-lease-monthly">€ {revenueReport.total_lease_monthly.toLocaleString()}</span>
                        </div>
                        <div className="flex justify-between text-xs text-[#777]">
                          <span>Netto winst/mnd (omzet min lease)</span>
                          <span className="font-bold text-[#10b981]">€ {(revenueReport.total_monthly_revenue - revenueReport.total_lease_monthly).toLocaleString()}</span>
                        </div>
                        <p className="text-[10px] text-[#777] mt-1.5">60 maanden incl. SLA onderhoudscontract</p>
                      </div>
                    )}

                    {/* Top performers */}
                    <div className="p-3 rounded-xl bg-white border border-[#e5e2d9]">
                      <div className="flex items-center gap-2 mb-2">
                        <Trophy size={16} className="text-[#f59e0b]" />
                        <span className="font-bold text-xs text-[#333]">Top Performers</span>
                      </div>
                      <div className="space-y-1.5">
                        {revenueReport.top_performers.map((p, i) => (
                          <div key={i} className="flex items-center justify-between p-2 rounded-lg bg-[#FDF9ED]">
                            <div>
                              <div className="text-xs font-medium text-[#333]">{p.product_name}</div>
                              <div className="text-[10px] text-[#777]">{p.category} · ROI {p.roi_months} mnd</div>
                              {p.lease_monthly > 0 && <div className="text-[10px] text-[#f59e0b]">Lease €{p.lease_monthly}/mnd</div>}
                            </div>
                            <div className="text-right">
                              <div className="text-xs font-bold text-[#10b981]">€{p.monthly_revenue.toLocaleString()}/mnd</div>
                              <div className="text-[10px] text-[#777]">€{p.revenue_per_m2}/m²</div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* AI Suggestions */}
                    {revenueReport.suggestions?.length > 0 && (
                      <div className="space-y-2">
                        <div className="flex items-center gap-2">
                          <Sparkles size={16} className="text-[#f59e0b]" />
                          <span className="font-bold text-xs text-[#333]">AI Advies</span>
                        </div>
                        {revenueReport.suggestions.map((s, i) => (
                          <div key={i} className={`p-2.5 rounded-lg border bg-white ${s.type === 'warning' ? 'border-amber-300' : s.type === 'optimization' ? 'border-[#10b981]' : 'border-[#f59e0b]'}`} data-testid={`fec-suggestion-${i}`}>
                            <div className="flex items-start gap-2">
                              {s.type === 'warning' ? <AlertTriangle size={14} className="text-amber-500 mt-0.5" /> : <Zap size={14} className="text-[#f59e0b] mt-0.5" />}
                              <div>
                                <div className="text-xs font-medium text-[#333]">{s.title}</div>
                                <div className="text-[10px] text-[#777] mt-0.5">{s.description}</div>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Locatie kaart */}
                    {project.address && (
                      <LocationMap address={project.address} satellite height={170} title="Locatie" testId="fec-report-map" />
                    )}

                    {/* Cross-sell */}
                    <div className="p-3 rounded-xl bg-[#244628] text-white">
                      <div className="text-xs font-medium text-white/80 mb-2">Volgende stappen</div>
                      <button onClick={exportFecPDF} disabled={loading}
                        className="flex items-center gap-2 text-[#f59e0b] text-xs hover:underline mb-1 w-full" data-testid="fec-export-pdf-step4">
                        <Download size={12} /> Download Business Case PDF
                      </button>
                      <button onClick={() => setShowRoadmap(true)}
                        className="flex items-center gap-2 text-[#70C26C] text-xs hover:underline mb-1 w-full" data-testid="fec-roadmap-step4">
                        <Map size={12} /> Bekijk Roadmap: Idee naar Realisatie
                      </button>
                      <div className="h-px bg-white/10 my-2" />
                      <button onClick={onBack} className="flex items-center gap-2 text-white/50 text-xs hover:underline" data-testid="fec-crosssell-recreatie">
                        <ArrowRight size={12} /> Bekijk Recreatie Infra voor buitenuitbreiding
                      </button>
                      <button onClick={onBack} className="flex items-center gap-2 text-white/50 text-xs hover:underline mt-1" data-testid="fec-crosssell-chalet">
                        <ArrowRight size={12} /> Overweeg Chalet & Stay voor verblijfsomzet
                      </button>
                    </div>
                  </>
                ) : (
                  <div className="text-center py-8 text-[#777]">
                    <TrendingUp size={32} className="mx-auto mb-2 opacity-50" />
                    <p className="text-xs">Selecteer attracties om de omzetberekening te zien</p>
                  </div>
                )}
              </div>
            )}
          </ScrollArea>

          {/* Navigation */}
          <div className="p-4 border-t border-[#e5e2d9] flex gap-2">
            <Button variant="outline" onClick={() => setStep(prev => Math.max(1, prev - 1))} disabled={step === 1} className="flex-1 border-[#e5e2d9] bg-white" data-testid="fec-prev-btn">
              <ChevronLeft size={16} className="mr-1" /> Vorige
            </Button>
            <Button onClick={() => setStep(prev => Math.min(4, prev + 1))} disabled={step === 4} className="flex-1 bg-[#f59e0b] hover:bg-[#e68a00] text-white" data-testid="fec-next-btn">
              Volgende <ChevronRight size={16} className="ml-1" />
            </Button>
          </div>
        </div>

        {/* Main Canvas - FEC Floor Plan (Interactive Drag & Resize) */}
        <div className="flex-1 flex flex-col overflow-hidden">
          <div className="h-12 bg-white border-b border-[#e5e2d9] flex items-center justify-between px-4">
            <div className="flex items-center gap-3">
              <span className="text-sm text-[#777]">FEC Layout · {project.total_area_m2}m² / {project.ceiling_height_m}m hoog</span>
              {selectedZone && (
                <span className="text-xs text-[#f59e0b] bg-[#f59e0b]/10 px-2 py-0.5 rounded-full">
                  Zone geselecteerd, versleep of resize
                </span>
              )}
              {overlapUids.size > 0 && (
                <span className="text-xs text-red-500 bg-red-50 px-2 py-0.5 rounded-full flex items-center gap-1" data-testid="fec-overlap-warning">
                  <AlertTriangle size={11} /> {overlapUids.size} overlappend
                </span>
              )}
              {zoneWarnUids.size > 0 && (
                <span className="text-xs text-amber-600 bg-amber-50 px-2 py-0.5 rounded-full flex items-center gap-1" data-testid="fec-zone-warning">
                  <AlertTriangle size={11} /> {zoneWarnUids.size} buiten zone
                </span>
              )}
            </div>
            <div className="flex items-center gap-3 text-xs text-[#777]">
              <div className="flex rounded-full border border-[#e5e2d9] overflow-hidden" data-testid="fec-view-toggle">
                <button onClick={() => setView3d(false)}
                  className={`px-2.5 py-1 text-[11px] font-medium transition-colors ${!view3d ? 'bg-[#244628] text-white' : 'bg-white text-[#777] hover:bg-[#f7f4ec]'}`}
                  data-testid="fec-view-2d">2D</button>
                <button onClick={() => setView3d(true)}
                  className={`px-2.5 py-1 text-[11px] font-medium transition-colors ${view3d ? 'bg-[#244628] text-white' : 'bg-white text-[#777] hover:bg-[#f7f4ec]'}`}
                  data-testid="fec-view-3d">3D</button>
              </div>
              <span data-testid="fec-placed-count">{placedItems.length} attracties</span>
              <span>Bezet: {Math.round(totalFootprint)}m²</span>
              <span className={remainingM2 < 0 ? 'text-red-500 font-bold' : ''} data-testid="fec-free-m2">Vrij: {Math.max(0, Math.round(remainingM2))}m²</span>
            </div>
          </div>

          <div className="flex-1 overflow-auto bg-[#FDF9ED] p-4">
            {view3d ? (
              <div className="w-full h-full min-h-[400px] rounded-xl overflow-hidden border-2 border-[#e5e2d9] bg-white">
                {placedItems.length === 0 ? (
                  <div className="w-full h-full flex items-center justify-center text-center p-8">
                    <div>
                      <Package size={32} className="mx-auto mb-2 text-[#e5e2d9]" />
                      <p className="text-sm text-[#777]">Plaats attracties in 2D; schakel dan naar 3D om je hal ruimtelijk te beleven.</p>
                    </div>
                  </div>
                ) : (
                  <FecHall3D
                    placedItems={placedItems}
                    zones={project.zones}
                    fecProducts={fecProducts}
                    canvasW={CANVAS_W}
                    canvasH={CANVAS_H}
                    pxPerM={pxPerM}
                    ceilingHeight={project.ceiling_height_m}
                  />
                )}
              </div>
            ) : (
            <div ref={canvasRef}
              className="relative bg-white rounded-xl shadow-lg mx-auto border-2 border-[#e5e2d9] select-none"
              style={{
                width: CANVAS_W, height: CANVAS_H, minWidth: 600,
                backgroundImage: 'linear-gradient(to right, rgba(0,0,0,0.02) 1px, transparent 1px), linear-gradient(to bottom, rgba(0,0,0,0.02) 1px, transparent 1px)',
                backgroundSize: '24px 24px',
              }}
              onClick={handleCanvasClick}
              data-testid="fec-canvas"
            >
              {/* Interactive zones */}
              {project.zones.map((zone) => {
                const meta = ZONE_META[zone.type];
                const Icon = meta?.icon || Package;
                const isSelected = selectedZone === zone.id;
                const isDragging = dragState?.zoneId === zone.id;
                const isResizing = resizeState?.zoneId === zone.id;

                return (
                  <div key={zone.id}
                    className={`absolute rounded-xl border-2 flex flex-col items-center justify-center select-none transition-shadow ${isDragging ? 'cursor-grabbing shadow-2xl z-20 opacity-90' : isResizing ? 'z-20' : isSelected ? 'cursor-grab shadow-lg z-10 ring-2 ring-offset-2' : 'cursor-grab hover:shadow-md z-0'}`}
                    style={{
                      left: zone.x, top: zone.y, width: zone.w, height: zone.h,
                      backgroundColor: `${zone.color}18`, borderColor: `${zone.color}${isSelected ? 'cc' : '60'}`,
                      '--tw-ring-color': zone.color,
                    }}
                    onMouseDown={(e) => handleZoneMouseDown(e, zone)}
                    data-testid={`fec-canvas-zone-${zone.id}`}
                  >
                    <Icon size={Math.min(zone.w, zone.h) * 0.25} style={{ color: zone.color }} className="pointer-events-none" />
                    <span className="text-xs font-bold mt-1 pointer-events-none" style={{ color: zone.color }}>{zone.name}</span>
                    <span className="text-[10px] text-[#777] pointer-events-none">{zone.area_m2}m²</span>

                    {/* Resize handle (bottom-right corner) */}
                    <div
                      className={`absolute bottom-0 right-0 w-5 h-5 cursor-se-resize rounded-tl-lg rounded-br-xl transition-opacity ${isSelected ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'}`}
                      style={{ backgroundColor: zone.color }}
                      onMouseDown={(e) => handleResizeMouseDown(e, zone)}
                      data-testid={`fec-resize-${zone.id}`}
                    >
                      <svg width="12" height="12" viewBox="0 0 12 12" className="absolute bottom-0.5 right-0.5 text-white">
                        <path d="M10 2L2 10M10 6L6 10M10 10L10 10" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                      </svg>
                    </div>

                    {/* Delete button (top-right) */}
                    {isSelected && (
                      <button
                        className="absolute -top-2 -right-2 w-5 h-5 bg-red-500 text-white rounded-full flex items-center justify-center shadow-md hover:bg-red-600 z-30"
                        onClick={(e) => { e.stopPropagation(); removeZone(zone.id); }}
                        data-testid={`fec-delete-zone-${zone.id}`}
                      >
                        <X size={10} />
                      </button>
                    )}
                  </div>
                );
              })}

              {/* Geplaatste attracties (foto-tegels op schaal) */}
              {placedItems.map((it) => {
                const product = fecProducts.find(fp => fp.id === it.product_id);
                if (!product) return null;
                const { w, h } = tileSize(it);
                const isSel = selectedPlaced === it.uid;
                const isOverlap = overlapUids.has(it.uid);
                const isWarn = zoneWarnUids.has(it.uid);
                const meta = CATEGORY_META[product.category] || { color: '#777' };
                return (
                  <div key={it.uid}
                    className={`absolute rounded-lg overflow-hidden select-none transition-shadow ${placeDrag?.uid === it.uid ? 'cursor-grabbing shadow-2xl z-40' : 'cursor-grab z-30 hover:shadow-lg'}`}
                    style={{
                      left: it.x, top: it.y, width: Math.max(28, w), height: Math.max(22, h),
                      border: `2px solid ${isOverlap ? '#ef4444' : isWarn ? '#d97706' : isSel ? '#f59e0b' : meta.color}`,
                      boxShadow: isSel ? '0 0 0 3px rgba(245,158,11,0.3)' : undefined,
                    }}
                    onMouseDown={(e) => handlePlacedMouseDown(e, it)}
                    data-testid={`fec-placed-${it.uid}`}
                  >
                    {product.image ? (
                      <img src={product.image} alt={product.name} className="w-full h-full object-cover pointer-events-none" draggable={false} />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center pointer-events-none" style={{ backgroundColor: `${meta.color}22` }}>
                        <Package size={16} style={{ color: meta.color }} />
                      </div>
                    )}
                    <div className="absolute inset-x-0 bottom-0 bg-black/55 px-1 py-0.5 pointer-events-none">
                      <div className="text-[8px] text-white font-medium truncate leading-tight">{product.name}</div>
                      <div className="text-[7px] text-white/70 leading-tight">{it.w_m}×{it.h_m}m</div>
                    </div>
                    {isOverlap && (
                      <div className="absolute top-0.5 left-0.5 bg-red-500 text-white rounded px-1 text-[7px] font-bold pointer-events-none">overlap</div>
                    )}
                    {!isOverlap && isWarn && (
                      <div className="absolute top-0.5 left-0.5 bg-amber-500 text-white rounded px-1 text-[7px] font-bold pointer-events-none" data-testid={`fec-placed-warn-${it.uid}`}>buiten zone</div>
                    )}
                    {isSel && (
                      <>
                        <button
                          className="absolute top-0.5 right-0.5 w-4 h-4 bg-white/90 text-[#333] rounded flex items-center justify-center shadow hover:bg-white z-50"
                          onClick={(e) => { e.stopPropagation(); rotatePlaced(it.uid); }}
                          onMouseDown={(e) => e.stopPropagation()}
                          data-testid={`fec-placed-rotate-${it.uid}`}
                        >
                          <RotateCw size={9} />
                        </button>
                        <button
                          className="absolute -top-2 -left-2 w-4 h-4 bg-red-500 text-white rounded-full flex items-center justify-center shadow hover:bg-red-600 z-50"
                          onClick={(e) => { e.stopPropagation(); removePlacedItem(it.uid); }}
                          onMouseDown={(e) => e.stopPropagation()}
                          data-testid={`fec-placed-delete-${it.uid}`}
                        >
                          <X size={8} />
                        </button>
                      </>
                    )}
                  </div>
                );
              })}

              {/* Empty state */}
              {project.zones.length === 0 && placedItems.length === 0 && (
                <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                  <div className="text-center max-w-sm p-8">
                    <LayoutGrid size={32} className="mx-auto mb-2 text-[#e5e2d9]" />
                    <h3 className="font-semibold text-[#333] mb-2">Stel uw FEC samen</h3>
                    <p className="text-sm text-[#777]">Voeg zones toe in Stap 2 en plaats echte attracties in Stap 3. Sleep ze op hun plek, net als in een park-tycoon.</p>
                  </div>
                </div>
              )}

              {/* Revenue hotspots */}
              {revenueReport && revenueReport.top_performers.length > 0 && (
                <div className="absolute top-2 right-2 bg-white/90 backdrop-blur-sm rounded-lg p-2 border border-[#e5e2d9] shadow-sm pointer-events-none">
                  <div className="text-[10px] font-bold text-[#333] mb-1 flex items-center gap-1">
                    <DollarSign size={10} className="text-[#f59e0b]" /> Hotspots
                  </div>
                  {revenueReport.top_performers.slice(0, 3).map((p, i) => (
                    <div key={i} className="text-[9px] text-[#777] flex items-center gap-1">
                      <div className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: CATEGORY_META[p.category]?.color || '#777' }} />
                      {p.product_name.split(' ').slice(0, 2).join(' ')} · €{p.revenue_per_m2}/m²
                    </div>
                  ))}
                </div>
              )}
            </div>
            )}
          </div>
        </div>

        {/* Right Sidebar - Quick Revenue Summary */}
        <div className="w-72 flex-shrink-0 border-l border-[#e5e2d9] bg-[#FFFEF8] flex flex-col">
          <div className="p-3 border-b border-[#e5e2d9]">
            <div className="flex items-center gap-2">
              <TrendingUp size={16} className="text-[#f59e0b]" />
              <span className="font-bold text-sm text-[#333]">Business Case</span>
            </div>
          </div>
          <ScrollArea className="flex-1 p-4">
            <div className="space-y-3">
              {/* Selected products summary */}
              {selectedProducts.length > 0 ? (
                <>
                  <div className="space-y-1.5">
                    {selectedProducts.map((sp) => {
                      const p = fecProducts.find(fp => fp.id === sp.product_id);
                      if (!p) return null;
                      const meta = CATEGORY_META[p.category] || { icon: Package, color: '#777' };
                      const Icon = meta.icon;
                      return (
                        <div key={sp.product_id} className="flex items-center justify-between p-2 rounded-lg bg-white border border-[#e5e2d9]">
                          <div className="flex items-center gap-2">
                            <div className="w-7 h-7 rounded flex items-center justify-center" style={{ backgroundColor: `${meta.color}15` }}>
                              <Icon size={12} style={{ color: meta.color }} />
                            </div>
                            <div>
                              <div className="text-[10px] font-medium text-[#333] truncate max-w-[120px]">{p.name}</div>
                              <div className="text-[9px] text-[#777]">{sp.quantity}x - €{(p.price_purchase * sp.quantity).toLocaleString()} | Lease €{((p.price_lease_monthly || 0) * sp.quantity).toLocaleString()}/mnd</div>
                            </div>
                          </div>
                          <div className="text-right">
                            <div className="text-[10px] font-bold text-[#10b981]">€{(p.revenue_per_hour * sp.quantity * project.operating_hours).toLocaleString()}/dag</div>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {revenueReport && (
                    <div className="p-3 rounded-xl bg-[#244628] text-white">
                      <div className="flex justify-between mb-1">
                        <span className="text-white/80 text-xs">Investering</span>
                        <span className="font-bold text-sm">€{revenueReport.total_investment.toLocaleString()}</span>
                      </div>
                      <div className="flex justify-between mb-1">
                        <span className="text-white/80 text-xs">Omzet/mnd</span>
                        <span className="font-bold text-sm text-[#70C26C]">€{revenueReport.total_monthly_revenue.toLocaleString()}</span>
                      </div>
                      {revenueReport.total_lease_monthly > 0 && (
                        <div className="flex justify-between mb-1">
                          <span className="text-white/80 text-xs">Lease/mnd</span>
                          <span className="text-sm text-[#f59e0b]">€{revenueReport.total_lease_monthly.toLocaleString()}</span>
                        </div>
                      )}
                      <div className="h-px bg-white/20 my-1.5" />
                      <div className="flex justify-between">
                        <span className="text-white/80 text-xs">Break-even</span>
                        <span className="font-bold text-[#f59e0b]">{revenueReport.break_even_months} maanden</span>
                      </div>
                    </div>
                  )}
                </>
              ) : (
                <div className="text-center py-8 text-[#777]">
                  <DollarSign size={24} className="mx-auto mb-2 opacity-50" />
                  <p className="text-xs">Selecteer attracties voor de business case</p>
                </div>
              )}
            </div>
          </ScrollArea>
        </div>
      </div>

      {/* Subsidie Panel */}
      {showSubsidy && (
        <div className="w-80 flex-shrink-0 border-l border-[#e5e2d9] bg-[#FFFEF8]" data-testid="fec-subsidy-panel">
          <SubsidyModule
            onClose={() => setShowSubsidy(false)}
            projectContext={{
              sector: 'Recreatie',
              projectomschrijving: `FEC ${project.total_area_m2}m², ${selectedProducts.length} attracties`,
              investering: revenueReport ? (revenueReport.total_investment > 100000 ? '> €100K' : revenueReport.total_investment > 25000 ? '€25K, €100K' : '€10K, €25K') : '',
            }}
          />
        </div>
      )}
      {showPartners && <FecPartners onClose={() => setShowPartners(false)} />}

      {/* Productdetail modal */}
      {detailProduct && (
        <div className="fixed inset-0 z-[70] bg-black/60 flex items-center justify-center p-4" onClick={() => setDetailProduct(null)} data-testid="fec-product-detail-modal">
          <div className="bg-white rounded-2xl w-full max-w-lg max-h-[90vh] overflow-hidden flex flex-col" onClick={e => e.stopPropagation()}>
            <div className="relative">
              {detailProduct.image ? (
                <img src={detailProduct.image} alt={detailProduct.name} className="w-full h-48 object-cover" data-testid="fec-detail-img" />
              ) : (
                <div className="w-full h-32 bg-[#244628] flex items-center justify-center"><Package size={40} className="text-white/40" /></div>
              )}
              <button onClick={() => setDetailProduct(null)} className="absolute top-3 right-3 w-8 h-8 rounded-full bg-black/50 text-white flex items-center justify-center hover:bg-black/70" data-testid="fec-detail-close">
                <X size={16} />
              </button>
              {detailProduct.website && (
                <span className="absolute top-3 left-3 bg-[#f59e0b] text-white text-[10px] font-bold px-2 py-1 rounded-full">KOPLOPER</span>
              )}
            </div>
            <ScrollArea className="flex-1">
              <div className="p-5 space-y-4">
                <div>
                  <h3 className="font-bold text-lg text-[#333]" data-testid="fec-detail-name">{detailProduct.name}</h3>
                  <div className="flex items-center gap-2 text-sm text-[#777]">
                    <span>{detailProduct.brand || detailProduct.supplier}</span>
                    {detailProduct.website && (
                      <a href={detailProduct.website} target="_blank" rel="noreferrer" className="text-[#f59e0b] hover:underline flex items-center gap-0.5 text-xs" data-testid="fec-detail-website">
                        <ExternalLink size={11} /> website
                      </a>
                    )}
                  </div>
                </div>
                <p className="text-sm text-[#555]" data-testid="fec-detail-description">{detailProduct.description}</p>

                {/* Specs */}
                <div className="grid grid-cols-2 gap-2" data-testid="fec-detail-specs">
                  {[
                    ['Footprint', `${detailProduct.footprint_m2} m²`],
                    ['Min. hoogte', `${detailProduct.min_height_m} m`],
                    ['Capaciteit', `${detailProduct.capacity_per_hour}/uur`],
                    detailProduct.players_max ? ['Max spelers', detailProduct.players_max] : null,
                    detailProduct.session_min ? ['Sessieduur', `${detailProduct.session_min} min`] : null,
                    ['Omzet/uur', `€ ${detailProduct.revenue_per_hour}`],
                  ].filter(Boolean).map(([label, val], i) => (
                    <div key={i} className="p-2 rounded-lg bg-[#FDF9ED] border border-[#f59e0b]/15">
                      <div className="text-[10px] text-[#777]">{label}</div>
                      <div className="text-sm font-bold text-[#333]">{val}</div>
                    </div>
                  ))}
                </div>

                {/* ROI / investering */}
                <div className="grid grid-cols-3 gap-2">
                  <div className="p-2.5 rounded-lg bg-[#f59e0b]/10 border border-[#f59e0b]/20">
                    <div className="text-[10px] text-[#777]">Investering</div>
                    <div className="text-sm font-bold text-[#f59e0b]">€ {detailProduct.price_purchase?.toLocaleString()}</div>
                  </div>
                  <div className="p-2.5 rounded-lg bg-[#244628]/10 border border-[#244628]/20">
                    <div className="text-[10px] text-[#777]">Lease/mnd</div>
                    <div className="text-sm font-bold text-[#244628]">€ {detailProduct.price_lease_monthly?.toLocaleString()}</div>
                  </div>
                  <div className="p-2.5 rounded-lg bg-[#10b981]/10 border border-[#10b981]/20">
                    <div className="text-[10px] text-[#777]">Terugverdientijd</div>
                    <div className="text-sm font-bold text-[#10b981]" data-testid="fec-detail-roi">{realisticRoi(detailProduct)} mnd</div>
                    <div className="text-[9px] text-[#777]">bij {Math.round(blendedOcc * 100)}% · 100%: {detailProduct.roi_months} mnd</div>
                  </div>
                </div>

                <Button onClick={() => { addProduct(detailProduct.id); setDetailProduct(null); }} className="w-full bg-[#244628] hover:bg-[#1a331d] text-white" data-testid="fec-detail-add">
                  <Plus size={14} className="mr-1" /> Plaats op plattegrond
                </Button>

                {/* Offerte aanvragen */}
                <div className="p-3 rounded-xl bg-[#FDF9ED] border border-[#f59e0b]/30">
                  <div className="text-xs font-bold text-[#333] mb-2">Vraag offerte aan bij {detailProduct.supplier}</div>
                  <div className="space-y-2">
                    <Input placeholder="Naam *" value={quoteForm.naam} onChange={e => setQuoteForm(f => ({ ...f, naam: e.target.value }))} className="h-8 text-sm bg-white border-[#e5e2d9]" data-testid="fec-quote-naam" />
                    <Input placeholder="E-mail *" type="email" value={quoteForm.email} onChange={e => setQuoteForm(f => ({ ...f, email: e.target.value }))} className="h-8 text-sm bg-white border-[#e5e2d9]" data-testid="fec-quote-email" />
                    <div className="grid grid-cols-2 gap-2">
                      <Input placeholder="Telefoon" value={quoteForm.telefoon} onChange={e => setQuoteForm(f => ({ ...f, telefoon: e.target.value }))} className="h-8 text-sm bg-white border-[#e5e2d9]" data-testid="fec-quote-telefoon" />
                      <Input placeholder="Bedrijf / FEC" value={quoteForm.bedrijf} onChange={e => setQuoteForm(f => ({ ...f, bedrijf: e.target.value }))} className="h-8 text-sm bg-white border-[#e5e2d9]" data-testid="fec-quote-bedrijf" />
                    </div>
                  </div>
                  <Button onClick={submitQuote} disabled={quoteSending} className="w-full mt-2 bg-[#f59e0b] hover:bg-[#e68a00] text-white" data-testid="fec-quote-submit">
                    {quoteSending ? <Loader2 size={15} className="animate-spin" /> : <><Send size={14} className="mr-1.5" /> Offerte aanvragen</>}
                  </Button>
                </div>
              </div>
            </ScrollArea>
          </div>
        </div>
      )}
    </div>
  );
}
