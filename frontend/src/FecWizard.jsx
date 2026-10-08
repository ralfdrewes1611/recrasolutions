import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import axios from 'axios';
import { toast } from 'sonner';
import {
  Building2, Gamepad2, Users, TrendingUp, ChevronRight, ChevronLeft,
  Plus, Sparkles, AlertTriangle, Zap, Trophy, ArrowRight,
  LayoutGrid, Coffee, Car, Sword, Baby, Ticket, Route, X, Download,
  Package, Map, ExternalLink, Send, Loader2,
} from 'lucide-react';
import { Button } from './components/ui/button';
import { Input } from './components/ui/input';
import { Label } from './components/ui/label';
import { ScrollArea } from './components/ui/scroll-area';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './components/ui/select';
import { SubsidyModule } from './SubsidyModule';
import { LocationMap } from './LocationMap';
import FecPartners from './FecPartners';
import { FecCatalog } from './components/fec/FecCatalog';
import { FecStudioStage } from './components/fec/FecStudioStage';
import { FecConceptSummary } from './components/fec/FecConceptSummary';
import { FecPresentation } from './components/fec/FecPresentation';
import { FecBuilderPanel, fecBuilderResult } from './components/fec/FecBuilderPanel';
import { createExamplePlan, getProductDims, FEC_COLORS } from './components/fec/fecPlan';
import './components/fec/fec-studio.css';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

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
  { id: 4, title: 'Businesscase', icon: TrendingUp },
];

const DEFAULT_OCC = { laag_doordeweeks: 15, laag_weekend: 40, hoog_doordeweeks: 35, hoog_weekend: 70, weekend_share: 30, hoogseizoen_share: 35 };
const DEFAULT_OPEX = { personeel_pct: 30, energie_per_m2: 4, onderhoud_pct_jaar: 6, huisvesting_per_m2: 10, overig_pct: 12 };
const OPEX_LABELS = { personeel: 'Personeel', huisvesting: 'Huisvesting / huur', energie: 'Energie', onderhoud: 'Onderhoud', overig: 'Overig' };

export function FecWizard({ onBack, userTier }) {
  const [step, setStep] = useState(3);
  const [fecProducts, setFecProducts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [showRoadmap, setShowRoadmap] = useState(false);
  const [showSubsidy, setShowSubsidy] = useState(false);
  const [showPartners, setShowPartners] = useState(false);
  const [showPresentation, setShowPresentation] = useState(false);
  const [showBuilder,setShowBuilder]=useState(false);
  const [builderProject,setBuilderProject]=useState(null);
  const extraUnpriced=useMemo(()=>(builderProject?.elements||[]).filter(e=>!e.fec_product_id).map(e=>e.label),[builderProject]);
  const [productSearch, setProductSearch] = useState('');
  const [catalogLoading, setCatalogLoading] = useState(true);
  const [catalogError, setCatalogError] = useState(false);
  const revenueRequest = useRef(0);
  const [project, setProject] = useState({
    name: 'Mijn FEC-concept',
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
  const CANVAS_W = project.layout_width_m ? project.layout_width_m*20 : Math.max(700, Math.sqrt(project.total_area_m2) * 22);
  const CANVAS_H = project.layout_depth_m ? project.layout_depth_m*20 : Math.max(450, Math.sqrt(project.total_area_m2) * 15);
  const PX_PER_M2 = (CANVAS_W * CANVAS_H) / project.total_area_m2;
  const pxPerM = Math.sqrt(PX_PER_M2);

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

  const loadCatalog = useCallback(() => {
    setCatalogLoading(true);
    setCatalogError(false);
    axios.get(`${API}/fec/products`).then(r => setFecProducts(r.data)).catch(() => setCatalogError(true)).finally(() => setCatalogLoading(false));
  }, []);
  useEffect(() => {
    loadCatalog();
    axios.get(`${API}/fec/businesscase-defaults`).then(r => {
      if (r.data?.occupancy) setOccupancy(r.data.occupancy);
      if (r.data?.opex) setOpex(r.data.opex);
    }).catch(() => {});
  }, [loadCatalog]);

  const calculateRevenue = useCallback(async () => {
    const requestId = ++revenueRequest.current;
    setRevenueReport(null);
    if (selectedProducts.length === 0&&!extraUnpriced.length) { setRevenueReport(null); return; }
    try {
      const res = await axios.post(`${API}/fec/calculate-revenue`, {
        products: selectedProducts.map(sp => ({ product_id: sp.product_id, quantity: sp.quantity })),
        unpriced_custom_products:extraUnpriced,
        operating_hours: project.operating_hours,
        operating_days: project.operating_days,
        occupancy,
        opex,
        project: { total_area_m2: project.total_area_m2, ceiling_height_m: project.ceiling_height_m, zones: project.zones },
      });
      if (requestId === revenueRequest.current) setRevenueReport(res.data);
    } catch { if (requestId === revenueRequest.current) setRevenueReport(null); }
  }, [selectedProducts, project.operating_hours, project.operating_days, project.total_area_m2, project.ceiling_height_m, project.zones, occupancy, opex,extraUnpriced]);

  useEffect(() => { calculateRevenue(); }, [calculateRevenue]);

  const totalFootprint = placedItems.reduce((s, it) => s + (it.w_m * it.h_m), 0);
  const zoneArea = project.zones.reduce((s, z) => s + z.area_m2, 0);
  const remainingM2 = project.total_area_m2 - totalFootprint;

  // Footprint-afmetingen (meters) afleiden uit footprint_m2
  const productDims = getProductDims;
  const loadExample = () => {
    if (placedItems.length || project.zones.length) return;
    const example = createExamplePlan(fecProducts);
    setProject(prev => ({ ...prev, total_area_m2: 500, name: prev.name === 'Mijn FEC-concept' ? 'Family Social Club' : prev.name, zones: example.zones }));
    setPlacedItems(example.items);
    setSelectedPlaced(null);
    setStep(3);
    toast.success('Voorbeeldindeling toegevoegd aan je concept');
  };

  // Plaats een attractie als tegel op de plattegrond (= toevoegen aan configuratie)
  const addProduct = (productId) => {
    const p = fecProducts.find(fp => fp.id === productId);
    if (!p) return;
    const { w_m, h_m } = productDims(p);
    const wpx = w_m * pxPerM, hpx = h_m * pxPerM;
    if (wpx > CANVAS_W - 16 || hpx > CANVAS_H - 16) {
      toast.error('Deze attractie past niet binnen de hal. Vergroot de oppervlakte bij Locatie.');
      return;
    }

    // Bestaande tegel-rechthoeken (px) voor botsingvrije plaatsing
    const rects = placedItems.map(it => {
      const w = it.rotation % 180 === 90 ? it.h_m * pxPerM : it.w_m * pxPerM;
      const h = it.rotation % 180 === 90 ? it.w_m * pxPerM : it.h_m * pxPerM;
      return { x: it.x, y: it.y, w, h };
    });
    const collides = (x, y) => rects.some(r => x < r.x + r.w + 4 && x + wpx + 4 > r.x && y < r.y + r.h + 4 && y + hpx + 4 > r.y);

    // Zoekgebied: bijpassende zone indien aanwezig, anders het hele canvas
    const zone = project.zones.find(z => z.type === p.category);
    const region = zone
      ? { x0: zone.x + 3, y0: zone.y + 3, x1: zone.x + zone.w - 3, y1: zone.y + zone.h - 3 }
      : { x0: 10, y0: 10, x1: CANVAS_W - 10, y1: CANVAS_H - 10 };

    const stepX = 8, stepY = 8;
    let x = region.x0, y = region.y0, found = false;
    for (let yy = region.y0; yy + hpx <= region.y1 && !found; yy += stepY) {
      for (let xx = region.x0; xx + wpx <= region.x1 && !found; xx += stepX) {
        if (!collides(xx, yy)) { x = xx; y = yy; found = true; }
      }
    }
    if (!found) {
      for (let yy = 8; yy + hpx <= CANVAS_H - 8 && !found; yy += stepY) {
        for (let xx = 8; xx + wpx <= CANVAS_W - 8 && !found; xx += stepX) {
          if (!collides(xx, yy)) { x = xx; y = yy; found = true; }
        }
      }
    }
    if (!found) { toast.error('Geen vrije plek voor deze attractie. Pas de indeling of haloppervlakte aan.'); return; }

    const uid = `pi-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setPlacedItems(prev => [...prev, { uid, product_id: productId, w_m, h_m, x: Math.round(x), y: Math.round(y), rotation: 0 }]);
    setSelectedPlaced(uid);
    toast.success(`${p.name} geplaatst op de plattegrond`);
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
    setPlacedItems(prev => prev.map(it => {
      if (it.uid !== uid) return it;
      const rotation = (it.rotation + 90) % 360;
      const w = (rotation % 180 === 90 ? it.h_m : it.w_m) * pxPerM;
      const h = (rotation % 180 === 90 ? it.w_m : it.h_m) * pxPerM;
      if (w > CANVAS_W || h > CANVAS_H) return it;
      return { ...it, rotation, x: Math.max(0, Math.min(it.x, CANVAS_W - w)), y: Math.max(0, Math.min(it.y, CANVAS_H - h)) };
    }));
  };

  const addZone = (type) => {
    const meta = ZONE_META[type];
    const { w, h } = m2ToPx(50);
    // Stack zones with offset so they don't overlap
    const offsetIdx = project.zones.length;
    const x = Math.min(CANVAS_W - w, 20 + (offsetIdx % 3) * (w + 16));
    const y = Math.min(CANVAS_H - h, 20 + Math.floor(offsetIdx / 3) * (h + 16));
    const newZone = {
      id: `zone-${Date.now()}`, type, name: meta.label, area_m2: 50,
      expected_capacity: 20, color: FEC_COLORS[type],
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
    const scale = rect.width / CANVAS_W;
    setDragState({ zoneId: zone.id, offsetX: (e.clientX - rect.left) / scale - zone.x, offsetY: (e.clientY - rect.top) / scale - zone.y });
    setSelectedZone(zone.id);
  }, [CANVAS_W]);

  useEffect(() => {
    if (!dragState) return;
    const handleMove = (e) => {
      const rect = canvasRef.current.getBoundingClientRect();
      const scale = rect.width / CANVAS_W;
      const zone = project.zones.find(z => z.id === dragState.zoneId);
      if (!zone) return;
      const newX = Math.max(0, Math.min(CANVAS_W - zone.w, (e.clientX - rect.left) / scale - dragState.offsetX));
      const newY = Math.max(0, Math.min(CANVAS_H - zone.h, (e.clientY - rect.top) / scale - dragState.offsetY));
      setProject(prev => ({ ...prev, zones: prev.zones.map(z => z.id === dragState.zoneId ? { ...z, x: Math.round(newX), y: Math.round(newY) } : z) }));
    };
    const handleUp = () => setDragState(null);
    document.addEventListener('pointermove', handleMove);
    document.addEventListener('pointerup', handleUp);
    document.addEventListener('pointercancel', handleUp);
    return () => { document.removeEventListener('pointermove', handleMove); document.removeEventListener('pointerup', handleUp); document.removeEventListener('pointercancel', handleUp); };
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
      const scale = canvasRef.current.getBoundingClientRect().width / CANVAS_W;
      const zone = project.zones.find(z => z.id === resizeState.zoneId);
      if (!zone) return;
      const dx = (e.clientX - resizeState.startX) / scale;
      const dy = (e.clientY - resizeState.startY) / scale;
      const newW = Math.max(60, Math.min(CANVAS_W - zone.x, resizeState.startW + dx));
      const newH = Math.max(40, Math.min(CANVAS_H - zone.y, resizeState.startH + dy));
      const newM2 = Math.round(newW * newH / PX_PER_M2);
      setProject(prev => ({ ...prev, zones: prev.zones.map(z =>
        z.id === resizeState.zoneId ? { ...z, w: Math.round(newW), h: Math.round(newH), area_m2: Math.max(5, newM2) } : z
      ) }));
    };
    const handleUp = () => setResizeState(null);
    document.addEventListener('pointermove', handleMove);
    document.addEventListener('pointerup', handleUp);
    document.addEventListener('pointercancel', handleUp);
    return () => { document.removeEventListener('pointermove', handleMove); document.removeEventListener('pointerup', handleUp); document.removeEventListener('pointercancel', handleUp); };
  }, [resizeState, CANVAS_W, CANVAS_H, project.zones, PX_PER_M2]);

  // Deselect on canvas click
  const handleCanvasClick = (e) => {
    if (e.target === canvasRef.current) { setSelectedZone(null); setSelectedPlaced(null); }
  };

  // ============ PLACED ATTRACTIE DRAG ============
  const tileSize = useCallback((it) => {
    const wpx = it.w_m * pxPerM, hpx = it.h_m * pxPerM;
    return it.rotation % 180 === 90 ? { w: hpx, h: wpx } : { w: wpx, h: hpx };
  }, [pxPerM]);

  const handlePlacedMouseDown = useCallback((e, it) => {
    e.stopPropagation();
    e.preventDefault();
    const rect = canvasRef.current.getBoundingClientRect();
    const scale = rect.width / CANVAS_W;
    setPlaceDrag({ uid: it.uid, offsetX: (e.clientX - rect.left) / scale - it.x, offsetY: (e.clientY - rect.top) / scale - it.y });
    setSelectedPlaced(it.uid);
  }, [CANVAS_W]);

  // Zone-magnetisme: klik een tegel in de bijpassende zone zodra je 'm daar loslaat
  const snapToZone = useCallback((it) => {
    const product = fecProducts.find(fp => fp.id === it.product_id);
    const cat = product?.category;
    const zone = project.zones.find(z => z.type === cat);
    if (!zone) return it;
    const { w, h } = it.rotation % 180 === 90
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
      const scale = rect.width / CANVAS_W;
      setPlacedItems(prev => prev.map(it => {
        if (it.uid !== placeDrag.uid) return it;
        const { w, h } = tileSize(it);
        const nx = Math.max(0, Math.min(CANVAS_W - w, (e.clientX - rect.left) / scale - placeDrag.offsetX));
        const ny = Math.max(0, Math.min(CANVAS_H - h, (e.clientY - rect.top) / scale - placeDrag.offsetY));
        return { ...it, x: Math.round(nx), y: Math.round(ny) };
      }));
    };
    const handleUp = () => {
      setPlacedItems(prev => prev.map(it => it.uid === placeDrag.uid ? snapToZone(it) : it));
      setPlaceDrag(null);
    };
    document.addEventListener('pointermove', handleMove);
    document.addEventListener('pointerup', handleUp);
    document.addEventListener('pointercancel', handleUp);
    return () => { document.removeEventListener('pointermove', handleMove); document.removeEventListener('pointerup', handleUp); document.removeEventListener('pointercancel', handleUp); };
  }, [placeDrag, CANVAS_W, CANVAS_H, pxPerM, snapToZone, tileSize]);

  // Attracties die buiten hun bijpassende zone staan (waarschuwing)
  const zoneWarnUids = useMemo(() => {
    const bad = new Set();
    if (!project.zones.length) return bad;
    placedItems.forEach(it => {
      const product = fecProducts.find(fp => fp.id === it.product_id);
      const cat = product?.category;
      const matching = project.zones.filter(z => z.type === cat);
      if (matching.length === 0) return;
      const { w, h } = it.rotation % 180 === 90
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
      const { w, h } = it.rotation % 180 === 90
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

  const submitQuote = async () => {
    if (!detailProduct) return;
    if (!quoteForm.naam || !quoteForm.email) { toast.error('Naam en e-mail zijn verplicht'); return; }
    try {
      setQuoteSending(true);
      await axios.post(`${API}/crm/leads`, {
        naam: quoteForm.naam, email: quoteForm.email, telefoon: quoteForm.telefoon, bedrijf: quoteForm.bedrijf,
        flow_type: 'fec', bron: 'fec',
        project_beschrijving: `FEC offerteaanvraag: ${detailProduct.name} (${detailProduct.supplier}) - investering ${detailProduct.pricing_status==='on_request'?'op aanvraag':`ca. € ${detailProduct.price_purchase?.toLocaleString()}`}.`,
        investering: detailProduct.pricing_status==='on_request'?'Op aanvraag':`€ ${detailProduct.price_purchase?.toLocaleString()}`,
      });
      toast.success('Offerteaanvraag verstuurd, RECRA koppelt u aan de leverancier');
      // Open mailto naar leverancier (of RECRA als fallback)
      const to = detailProduct.contact_email || 'info@recra-connect.nl';
      const subject = encodeURIComponent(`Offerteaanvraag: ${detailProduct.name}`);
      const body = encodeURIComponent(
        `Beste ${detailProduct.supplier || 'team'},\n\nVia RECRA Connect wil ik graag een offerte aanvragen voor:\n` +
        `Product: ${detailProduct.name}\nLeverancier: ${detailProduct.supplier}\nIndicatie investering: ${detailProduct.pricing_status==='on_request'?'Op aanvraag':`€ ${detailProduct.price_purchase?.toLocaleString()}`}\n\n` +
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
    const printWindow = window.open('', '_blank');
    if (!printWindow) { toast.error('Sta het openen van het rapport in een nieuw tabblad toe.'); return; }
    printWindow.document.title = 'Businesscase voorbereiden · RECRA Connect';
    const status = printWindow.document.createElement('p');
    status.textContent = 'Je businesscase wordt voorbereid…';
    status.setAttribute('role', 'status');
    status.setAttribute('data-testid', 'fec-report-loading');
    status.style.cssText = 'margin:48px;color:#263e35;font:18px sans-serif;';
    printWindow.document.body.appendChild(status);
    try {
      setLoading(true);
      const res = await axios.post(`${API}/fec/pdf`, {
        products: selectedProducts.map(sp => ({ product_id: sp.product_id, quantity: sp.quantity })),
        unpriced_custom_products:extraUnpriced,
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
      const url = URL.createObjectURL(new Blob([res.data.html], { type: 'text/html;charset=utf-8' }));
      printWindow.onload = () => { printWindow.focus(); printWindow.print(); };
      printWindow.location.href = url;
      setTimeout(() => URL.revokeObjectURL(url), 60000);
      toast.success('Businesscase rapport geopend');
    } catch {
      printWindow.close();
      toast.error('Kon PDF niet genereren');
    } finally {
      setLoading(false);
    }
  };

  if(showBuilder)return <FecBuilderPanel project={project} items={placedItems} occupancy={occupancy} opex={opex} width={CANVAS_W} height={CANVAS_H} pxPerM={pxPerM} cached={builderProject} onClose={p=>{if(p){const result=fecBuilderResult(p,project);setProject(result.project);setPlacedItems(result.items);setBuilderProject(p);if(p.fec_context?.occupancy)setOccupancy(p.fec_context.occupancy);if(p.fec_context?.opex)setOpex(p.fec_context.opex);}setSelectedPlaced(null);setShowBuilder(false);}}/>;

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
    <div className="fec-studio" data-testid="fec-studio">
      {/* Header */}
      <header className="fec-studio-header">
        <div className="fec-studio-brand">
          <button onClick={onBack} className="flex items-center gap-2 hover:opacity-80" data-testid="fec-back-btn">
            <img src="/recra-logo-white.png" alt="RECRA Connect" className="h-8" />
          </button>
          <span data-testid="fec-studio-name">Fun & Beleving</span>
        </div>
        <div className="fec-header-actions">
          <button className="fec-report-button" onClick={()=>setShowBuilder(true)} data-testid="fec-open-builder"><Building2 size={14}/>FEC builder 3D</button>
          <button onClick={() => setShowPartners(true)}
            className="text-white/60 hover:text-white text-xs flex items-center gap-1 px-3 py-1.5 rounded-full hover:bg-white/10 transition-all"
            data-testid="fec-partners-btn">
            <Users size={14} /> Partners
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
            className="fec-report-button"
            data-testid="fec-pdf-btn">
            <Download size={14} /> {loading ? 'Genereren...' : 'Businesscase rapport'}
          </button>
        </div>
      </header>

      <div className="fec-studio-body">
        {/* Left Sidebar - Steps & Input */}
        <div className="fec-editor-sidebar">
          {/* Step Navigation */}
          <div className="fec-step-navigation">
              {FEC_STEPS.map((s) => {
                const Icon = s.icon;
                const isActive = step === s.id;
                return (
                  <button key={s.id} onClick={() => setStep(s.id)}
                    className={isActive ? 'is-active' : ''}
                    aria-current={isActive ? 'step' : undefined}
                    data-testid={`fec-step-${s.id}`}
                  >
                    <Icon size={17} />
                    <span>{s.title}</span>
                  </button>
                );
              })}
          </div>

          {/* Step Content */}
          <div className="fec-sidebar-scroll">
            {step === 1 && (
              <div className="space-y-4" data-testid="fec-step-1-content">
                <h3 className="font-bold text-[#333] text-sm">FEC Locatie & Ruimte</h3>
                <div>
                  <Label htmlFor="fec-concept-name" className="text-sm text-[#333]">Naam van je concept</Label>
                  <Input id="fec-concept-name" value={project.name} maxLength={80} onChange={e => setProject(prev => ({ ...prev, name: e.target.value }))} className="mt-1 bg-white" data-testid="fec-concept-name" />
                </div>
                <div>
                  <Label className="text-sm text-[#333]">Totale oppervlakte (m²)</Label>
                  <Input type="number" value={project.total_area_m2} onChange={(e) => setProject(prev => ({ ...prev, layout_width_m:null,layout_depth_m:null,total_area_m2: parseInt(e.target.value) || 100 }))}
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
                            <button className="flex items-center gap-2" onClick={() => setSelectedZone(isSelected ? null : zone.id)} data-testid={`fec-select-zone-${zone.id}`}>
                              <Icon size={14} style={{ color: zone.color }} />
                              <span className="text-xs font-medium text-[#333]">{zone.name}</span>
                            </button>
                            <Button variant="ghost" size="icon" className="h-6 w-6 text-[#777] hover:text-red-500" onClick={() => removeZone(zone.id)} aria-label="Verwijder zone" data-testid={`fec-sidebar-delete-zone-${zone.id}`}>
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
                                className="h-7 text-xs bg-white border-[#e5e2d9]" data-testid={`fec-zone-area-${zone.id}`} />
                            </div>
                            <div className="flex-1">
                              <Label className="text-[10px] text-[#777]">Capaciteit</Label>
                              <Input type="number" value={zone.expected_capacity} onChange={(e) => updateZone(zone.id, { expected_capacity: parseInt(e.target.value) || 0 })}
                                className="h-7 text-xs bg-white border-[#e5e2d9]" data-testid={`fec-zone-capacity-${zone.id}`} />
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

            {step === 3 && <FecCatalog products={fecProducts} selected={selectedProducts} category={selectedCategory} setCategory={setSelectedCategory} search={productSearch} setSearch={setProductSearch} onDetail={setDetailProduct} onAdd={addProduct} onRemove={removeProduct} loading={catalogLoading} error={catalogError} onRetry={loadCatalog} />}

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
                    {revenueReport.financials_complete===false&&<div role="alert" className="p-3 bg-amber-50 text-amber-900 text-xs" data-testid="fec-incomplete-warning">Onvolledige businesscase. Prijs en omzet op aanvraag voor {revenueReport.unpriced_products.join(', ')}. Onderstaande bedragen zijn alleen bekende subtotalen; geen volledige rendementsberekening.</div>}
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
                        <div className={`font-bold ${revenueReport.net_operating_monthly >= 0 ? 'text-[#244628]' : 'text-red-500'}`} data-testid="fec-net-monthly">{revenueReport.financials_complete===false?'Onbekend':`€ ${revenueReport.net_operating_monthly.toLocaleString()}`}</div>
                        <div className="text-[9px] text-[#777]">{revenueReport.financials_complete===false?'Gegevens ontbreken':`${revenueReport.net_margin_pct}% marge`}</div>
                      </div>
                      <div className="p-3 rounded-xl bg-[#8b5cf6]/10 border border-[#8b5cf6]/20">
                        <div className="text-[10px] text-[#777]">Terugverdientijd</div>
                        <div className="font-bold text-[#8b5cf6]" data-testid="fec-payback">{revenueReport.financials_complete===false?'Onbekend':revenueReport.payback_months >= 999 ? 'n.v.t.' : `${revenueReport.payback_months} mnd`}</div>
                        <div className="text-[9px] text-[#777]">op netto resultaat</div>
                      </div>
                    </div>

                    {/* Hint bij negatief netto resultaat: ruimte onderbenut */}
                    {revenueReport.financials_complete!==false&&revenueReport.net_operating_monthly < 0 && (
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
                              <span>Omzet min lease (vóór OPEX)</span>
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
                        <ArrowRight size={12} /> Bekijk Parkontwerp & Inrichting voor buitenuitbreiding
                      </button>
                      <button onClick={onBack} className="flex items-center gap-2 text-white/50 text-xs hover:underline mt-1" data-testid="fec-crosssell-chalet">
                        <ArrowRight size={12} /> Overweeg Verblijf & Wellness voor verblijfsomzet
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
          </div>

          {/* Navigation */}
          <div className="fec-sidebar-nav">
            <Button variant="outline" onClick={() => setStep(prev => Math.max(1, prev - 1))} disabled={step === 1} className="flex-1 border-[#e5e2d9] bg-white" data-testid="fec-prev-btn">
              <ChevronLeft size={16} className="mr-1" /> Vorige
            </Button>
            <Button onClick={() => setStep(prev => Math.min(4, prev + 1))} disabled={step === 4} className="flex-1 bg-[#f59e0b] hover:bg-[#e68a00] text-white" data-testid="fec-next-btn">
              Volgende <ChevronRight size={16} className="ml-1" />
            </Button>
          </div>
        </div>

        <FecStudioStage project={project} products={fecProducts} items={placedItems} used={totalFootprint} remaining={remainingM2}
          onExample={loadExample} onBrowse={() => setStep(3)} onPresent={() => setShowPresentation(true)}
          canvasProps={{ width: CANVAS_W, height: CANVAS_H, pxPerM, canvasRef, selected: selectedPlaced, selectedZone,
            overlap: overlapUids, zoneWarnings: zoneWarnUids, onItemDown: handlePlacedMouseDown,
            onSelect: setSelectedPlaced, onRotate: rotatePlaced, onDelete: removePlacedItem,
            onZoneDown: handleZoneMouseDown, onZoneResize: handleResizeMouseDown, onZoneDelete: removeZone, onCanvasClick: handleCanvasClick }} />
        <FecConceptSummary report={revenueReport} items={placedItems} products={fecProducts} selected={selectedPlaced}
          onSelect={setSelectedPlaced} onDetail={setDetailProduct} onRotate={rotatePlaced} onDelete={removePlacedItem}
          onBusinesscase={() => { setStep(4); setShowBcSettings(true); }} area={project.total_area_m2} />
      </div>

      {showPresentation && <FecPresentation onClose={() => setShowPresentation(false)} project={project} products={fecProducts}
        items={placedItems} report={revenueReport} width={CANVAS_W} height={CANVAS_H} pxPerM={pxPerM}
        overlap={overlapUids} zoneWarnings={zoneWarnUids} />}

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
                <img src={detailProduct.image} alt={detailProduct.name} className="w-full h-48 object-contain bg-[#f5f7f3]" data-testid="fec-detail-img" />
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
                    ['Capaciteit', detailProduct.pricing_status==='on_request'?'Nog te bevestigen':`${detailProduct.capacity_per_hour}/uur`],
                    detailProduct.players_max ? ['Max spelers', detailProduct.players_max] : null,
                    detailProduct.session_min ? ['Sessieduur', `${detailProduct.session_min} min`] : null,
                    ['Omzet/uur', detailProduct.pricing_status==='on_request'?'Op aanvraag':`€ ${detailProduct.revenue_per_hour}`],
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
                    <div className="text-sm font-bold text-[#f59e0b]" data-testid="fec-detail-investment">{detailProduct.pricing_status==='on_request'?'Op aanvraag':`€ ${detailProduct.price_purchase?.toLocaleString()}`}</div>
                  </div>
                  <div className="p-2.5 rounded-lg bg-[#244628]/10 border border-[#244628]/20">
                    <div className="text-[10px] text-[#777]">Lease/mnd</div>
                    <div className="text-sm font-bold text-[#244628]" data-testid="fec-detail-lease">{detailProduct.pricing_status==='on_request'?'Op aanvraag':`€ ${detailProduct.price_lease_monthly?.toLocaleString()}`}</div>
                  </div>
                  <div className="p-2.5 rounded-lg bg-[#10b981]/10 border border-[#10b981]/20">
                    <div className="text-[10px] text-[#777]">Investering / omzet</div>
                    <div className="text-sm font-bold text-[#10b981]" data-testid="fec-detail-roi">{detailProduct.pricing_status==='on_request'?'Onbekend':`${realisticRoi(detailProduct)} mnd`}</div>
                    <div className="text-[9px] text-[#777]">bij {Math.round(blendedOcc * 100)}% bezetting, vóór operationele kosten</div>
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
