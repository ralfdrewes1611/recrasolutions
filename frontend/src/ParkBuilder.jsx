import React, { useEffect, useRef, useState } from 'react';
import axios from 'axios';
import { toast } from 'sonner';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { Helper as DxfHelper } from 'dxf';
import dxfDenormalise from 'dxf/lib/denormalise';
import entityToPolyline from 'dxf/lib/entityToPolyline';
import applyTransforms from 'dxf/lib/applyTransforms';
import {
  ArrowLeft, Upload, Save, FolderOpen, Plus, Trash2, RotateCw, Box as BoxIcon,
  Building2, Cpu, Sofa, Grid3x3, Loader2, Layers, X, Ruler, Send, ClipboardList,
} from 'lucide-react';
import { Button } from './components/ui/button';
import { Input } from './components/ui/input';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;
const ACCENT = '#244628';
const uid = () => Math.random().toString(36).slice(2, 10);

const gltfCache = new Map();
const loadGLB = (url) => {
  if (!gltfCache.has(url)) {
    const loader = new GLTFLoader();
    gltfCache.set(url, new Promise((res, rej) => loader.load(url, res, undefined, rej)));
  }
  return gltfCache.get(url);
};

const emptyProject = (name) => ({
  id: null, name: name || 'Nieuw park', base_image: '', scale_m_per_px: 0.1,
  canvas_w: 1200, canvas_h: 700, elements: [],
  dxf: null, dxf_layers: {}, dxf_walls: true, dxf_wall_height: 2.6,
});

const drawDxfCanvas = (dxf, layers) => {
  const { bbox, disp } = dxf;
  const w = Math.max(10, Math.round((bbox.maxX - bbox.minX) * disp));
  const h = Math.max(10, Math.round((bbox.maxY - bbox.minY) * disp));
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, w, h);
  ctx.lineWidth = 1; ctx.strokeStyle = '#1a1a1a';
  (dxf.polylines || []).forEach(p => {
    if (layers && layers[p.layer || '0'] === false) return;
    const vs = p.vertices || []; if (vs.length < 2) return;
    ctx.beginPath();
    vs.forEach((v, i) => {
      const x = (v[0] - bbox.minX) * disp;
      const y = (bbox.maxY - v[1]) * disp;
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    });
    ctx.stroke();
  });
  return c.toDataURL('image/png');
};

const normalizeSeed = (list, canvasW, canvasH, scale) => {
  const toPx = (m) => m / (scale || 0.1);
  return (list || []).map((s, i) => ({
    id: uid(), type_key: s.type_key || 'seed', label: s.label || 'Element',
    categorie: s.categorie || 'gebouw', leverancier: s.leverancier || '',
    x: s.x != null ? s.x : canvasW / 2 - toPx(s.w_m || 6) / 2 + i * 20,
    y: s.y != null ? s.y : canvasH / 2 - toPx(s.h_m || 4) / 2 + i * 20,
    w_m: s.w_m || 6, h_m: s.h_m || 4, height_m: s.height_m || 3,
    rotation: s.rotation || 0, color: s.color || '#8B5E3C', model_glb: s.model_glb || '', locked_seed: !!s.locked_seed,
  }));
};

export default function ParkBuilder({ onBack, embedded = false, seedElements = null, bron = 'park-builder', contextLabel = '' }) {
  const [palette, setPalette] = useState(null);
  const [tab, setTab] = useState('gebouwen');
  const [project, setProject] = useState(() => {
    const p = emptyProject(contextLabel ? `Terrein ${contextLabel}` : undefined);
    if (seedElements && seedElements.length) p.elements = normalizeSeed(seedElements, p.canvas_w, p.canvas_h, p.scale_m_per_px);
    return p;
  });
  const [selId, setSelId] = useState(null);
  const [view, setView] = useState('2d');
  const [projects, setProjects] = useState([]);
  const [showLoad, setShowLoad] = useState(false);
  const [saving, setSaving] = useState(false);
  const [showQuote, setShowQuote] = useState(false);
  const [quoteForm, setQuoteForm] = useState({ naam: '', email: '', telefoon: '', bedrijf: '', notities: '' });
  const [sendingQuote, setSendingQuote] = useState(false);
  const [suggestions, setSuggestions] = useState([]);
  const [calib, setCalib] = useState({ active: false, p1: null, p2: null });
  const [calibMeters, setCalibMeters] = useState('');
  const [showDxfPanel, setShowDxfPanel] = useState(false);
  const canvasRef = useRef(null);
  const drag = useRef(null);
  const mount3d = useRef(null);
  const meshMap = useRef({});
  const controlsRef = useRef(null);
  const dragRef = useRef(null);
  const projectRef = useRef(project);
  const selRef = useRef(null);
  const highlightRef = useRef(null);

  useEffect(() => { projectRef.current = project; }, [project]);
  useEffect(() => { selRef.current = selId; if (highlightRef.current) highlightRef.current(); }, [selId]);

  useEffect(() => {
    axios.get(`${API}/park-builder/palette`).then(r => setPalette(r.data)).catch(() => toast.error('Palet laden mislukt'));
  }, []);

  const scale = project.scale_m_per_px || 0.1;
  const toPx = (m) => m / scale;
  const sel = project.elements.find(e => e.id === selId);

  const addElement = (item) => {
    const el = {
      id: uid(), type_key: item.key, label: item.label, categorie: item.categorie,
      leverancier: item.leverancier || '', x: project.canvas_w / 2 - toPx(item.w_m) / 2,
      y: project.canvas_h / 2 - toPx(item.h_m) / 2, w_m: item.w_m, h_m: item.h_m,
      height_m: item.height_m, rotation: 0, color: item.color, model_glb: item.model_glb || '',
    };
    setProject(p => ({ ...p, elements: [...p.elements, el] }));
    setSelId(el.id);
  };

  const updateEl = (id, patch) => setProject(p => ({ ...p, elements: p.elements.map(e => e.id === id ? { ...e, ...patch } : e) }));
  const removeEl = (id) => { setProject(p => ({ ...p, elements: p.elements.filter(e => e.id !== id) })); setSelId(null); };

  // ── drag ──
  const onPointerDownEl = (e, el) => {
    if (calib.active) { onCanvasCalibClick(e); return; }
    e.stopPropagation();
    setSelId(el.id);
    const rect = canvasRef.current.getBoundingClientRect();
    drag.current = { id: el.id, offx: e.clientX - rect.left - el.x, offy: e.clientY - rect.top - el.y };
  };
  const onCanvasMove = (e) => {
    if (!drag.current) return;
    const rect = canvasRef.current.getBoundingClientRect();
    const x = Math.round(e.clientX - rect.left - drag.current.offx);
    const y = Math.round(e.clientY - rect.top - drag.current.offy);
    updateEl(drag.current.id, { x, y });
  };
  const onCanvasUp = () => { drag.current = null; };

  const uploadFile = (file) => {
    if (!file) return;
    if ((file.name || '').toLowerCase().endsWith('.dxf')) uploadDxf(file);
    else uploadImage(file);
  };

  const uploadDxf = (file) => {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const helper = new DxfHelper(reader.result);
        const entities = dxfDenormalise(helper.parsed);
        const polys = entities
          .map(e => ({ layer: e.layer || '0', vertices: applyTransforms(entityToPolyline(e), e.transforms) }))
          .filter(p => p.vertices && p.vertices.length >= 2);
        if (!polys.length) { toast.error('DXF bevat geen tekenbare geometrie'); return; }
        let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
        polys.forEach(p => p.vertices.forEach(v => {
          if (v[0] < minX) minX = v[0]; if (v[0] > maxX) maxX = v[0];
          if (v[1] < minY) minY = v[1]; if (v[1] > maxY) maxY = v[1];
        }));
        const dxfW = maxX - minX, dxfH = maxY - minY;
        if (!dxfW || !dxfH || !isFinite(dxfW) || !isFinite(dxfH)) { toast.error('DXF-afmetingen konden niet bepaald worden'); return; }
        const disp = 1200 / Math.max(dxfW, dxfH);
        const cw = Math.max(120, Math.round(dxfW * disp)), ch = Math.max(120, Math.round(dxfH * disp));
        const dxf = { bbox: { minX, minY, maxX, maxY }, disp, polylines: polys };
        const layers = {}; [...new Set(polys.map(p => p.layer))].forEach(l => { layers[l] = true; });
        const base_image = drawDxfCanvas(dxf, layers);
        setProject(p => ({ ...p, base_image, canvas_w: cw, canvas_h: ch, scale_m_per_px: Math.round((1 / disp) * 1000) / 1000, dxf, dxf_layers: layers, dxf_walls: true, dxf_wall_height: 2.6 }));
        toast.success('DXF geladen, bekijk de 3D-weergave en ijk zo nodig de schaal');
      } catch (err) { toast.error('DXF kon niet gelezen worden'); }
    };
    reader.readAsText(file);
  };

  const toggleLayer = (name) => {
    setProject(p => {
      const layers = { ...p.dxf_layers, [name]: p.dxf_layers[name] === false };
      return { ...p, dxf_layers: layers, base_image: p.dxf ? drawDxfCanvas(p.dxf, layers) : p.base_image };
    });
  };

  const applyCalib = () => {
    const { p1, p2 } = calib;
    const dpx = p1 && p2 ? Math.hypot(p2.x - p1.x, p2.y - p1.y) : 0;
    const m = parseFloat(calibMeters);
    if (!dpx || !m) { toast.error('Klik twee punten en vul de afstand in meters in'); return; }
    setProject(p => ({ ...p, scale_m_per_px: Math.round((m / dpx) * 10000) / 10000 }));
    setCalib({ active: false, p1: null, p2: null }); setCalibMeters('');
    toast.success('Schaal geijkt');
  };

  const onCanvasCalibClick = (ev) => {
    const rect = canvasRef.current.getBoundingClientRect();
    const x = ev.clientX - rect.left, y = ev.clientY - rect.top;
    setCalib(c => (!c.p1 || (c.p1 && c.p2)) ? { active: true, p1: { x, y }, p2: null } : { ...c, p2: { x, y } });
  };

  const uploadImage = (file) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const max = 1600;
        const ratio = Math.min(1, max / Math.max(img.width, img.height));
        const w = Math.round(img.width * ratio), h = Math.round(img.height * ratio);
        const c = document.createElement('canvas'); c.width = w; c.height = h;
        c.getContext('2d').drawImage(img, 0, 0, w, h);
        const durl = c.toDataURL('image/jpeg', 0.82);
        setProject(p => ({ ...p, base_image: durl, canvas_w: Math.max(900, w), canvas_h: Math.max(560, h) }));
        toast.success('Plattegrond geladen');
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  };

  const save = async () => {
    setSaving(true);
    try {
      const payload = { ...project }; delete payload.id;
      let res;
      if (project.id) res = await axios.put(`${API}/park-builder/projects/${project.id}`, payload);
      else res = await axios.post(`${API}/park-builder/projects`, payload);
      setProject(res.data);
      toast.success('Project opgeslagen');
    } catch (e) { toast.error('Opslaan mislukt'); } finally { setSaving(false); }
  };

  const openLoad = async () => {
    try { const r = await axios.get(`${API}/park-builder/projects`); setProjects(r.data); setShowLoad(true); }
    catch { toast.error('Projecten laden mislukt'); }
  };
  const loadProject = async (id) => {
    const r = await axios.get(`${API}/park-builder/projects/${id}`);
    setProject(r.data); setShowLoad(false); setSelId(null); toast.success('Project geladen');
  };

  const productSummary = () => project.elements.map(e => `${e.label}${e.leverancier ? ` (${e.leverancier})` : ''} ${e.w_m}×${e.h_m}m`).join('; ');
  const submitQuote = async () => {
    if (!quoteForm.naam || !quoteForm.email) { toast.error('Naam en e-mail zijn verplicht'); return; }
    setSendingQuote(true);
    try {
      const items = project.elements;
      const gezocht = items.filter(e => !e.leverancier || /gezocht/i.test(e.leverancier)).map(e => e.label);
      const beschrijving = `Terreinindeling "${project.name}"${contextLabel ? ` · ${contextLabel}` : ''} (${items.length} elementen). Producten: ${productSummary() || 'geen'}.` + (gezocht.length ? ` Leverancier gezocht voor: ${gezocht.join(', ')}.` : '');
      await axios.post(`${API}/crm/leads`, {
        naam: quoteForm.naam, email: quoteForm.email, telefoon: quoteForm.telefoon,
        bedrijf: quoteForm.bedrijf, flow_type: bron, bron,
        project_beschrijving: beschrijving, notities: quoteForm.notities,
      });
      toast.success('Aanvraag verstuurd, RECRA neemt contact op');
      setShowQuote(false);
      setQuoteForm({ naam: '', email: '', telefoon: '', bedrijf: '', notities: '' });
    } catch (e) { toast.error('Versturen mislukt'); } finally { setSendingQuote(false); }
  };

  // ── 3D scene: bouw per element-set/view; verplaats & draai imperatief ──
  const elemSig = project.elements.map(e => e.id).join(',');
  useEffect(() => {
    if (view !== '3d') return;
    const el = mount3d.current; if (!el) return;
    let disposed = false;
    const W = el.clientWidth, H = el.clientHeight;
    const p = projectRef.current;
    const sc = p.scale_m_per_px || 0.1;
    const gw = p.canvas_w * sc, gh = p.canvas_h * sc;
    const scene = new THREE.Scene(); scene.background = new THREE.Color('#e8eef0');
    const cam = new THREE.PerspectiveCamera(50, W / H, 0.1, 8000);
    cam.position.set(gw * 0.6, Math.max(gw, gh) * 0.7, gh * 0.9);
    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(W, H); renderer.setPixelRatio(Math.min(2, window.devicePixelRatio));
    renderer.shadowMap.enabled = true; el.appendChild(renderer.domElement);
    const controls = new OrbitControls(cam, renderer.domElement); controls.target.set(0, 0, 0); controls.update();
    controlsRef.current = controls;
    scene.add(new THREE.AmbientLight(0xffffff, 0.8));
    const dir = new THREE.DirectionalLight(0xffffff, 1.0); dir.position.set(gw, Math.max(gw, gh), gh); dir.castShadow = true; scene.add(dir);
    const gmat = (p.base_image && !p.dxf)
      ? new THREE.MeshStandardMaterial({ map: new THREE.TextureLoader().load(p.base_image) })
      : new THREE.MeshStandardMaterial({ color: p.dxf ? '#eef1ec' : '#cdd6cf' });
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(gw, gh), gmat);
    ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
    const grid = new THREE.GridHelper(Math.max(gw, gh), Math.max(2, Math.round(Math.max(gw, gh) / 5)), 0x88a088, 0xbccabc);
    grid.position.y = 0.02; scene.add(grid);

    // DXF-geometrie in 3D: lijnen op de grond + optionele muren
    if (p.dxf && p.dxf.polylines) {
      const d = p.dxf;
      const mpu = sc * d.disp;
      const dW = (d.bbox.maxX - d.bbox.minX) * mpu, dH = (d.bbox.maxY - d.bbox.minY) * mpu;
      const wx = (X) => (X - d.bbox.minX) * mpu - dW / 2;
      const wz = (Y) => (d.bbox.maxY - Y) * mpu - dH / 2;
      const lay = p.dxf_layers || {};
      const wallsOn = p.dxf_walls !== false;
      const wallH = p.dxf_wall_height || 2.6;
      const lineMat = new THREE.LineBasicMaterial({ color: 0x244628 });
      const wallMat = new THREE.MeshStandardMaterial({ color: 0xdfe4dc });
      d.polylines.forEach(pl => {
        if (lay[pl.layer || '0'] === false) return;
        const vs = pl.vertices || []; if (vs.length < 2) return;
        const pts = vs.map(v => new THREE.Vector3(wx(v[0]), 0.06, wz(v[1])));
        scene.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), lineMat));
        if (wallsOn) {
          for (let i = 0; i < pts.length - 1; i++) {
            const a = pts[i], b = pts[i + 1];
            const len = Math.hypot(b.x - a.x, b.z - a.z);
            if (len < 0.05) continue;
            const wall = new THREE.Mesh(new THREE.BoxGeometry(len, wallH, 0.15), wallMat);
            wall.position.set((a.x + b.x) / 2, wallH / 2, (a.z + b.z) / 2);
            wall.rotation.y = -Math.atan2(b.z - a.z, b.x - a.x);
            wall.castShadow = true; scene.add(wall);
          }
        }
      });
    }

    const worldX = (e) => e.x * sc + e.w_m / 2 - gw / 2;
    const worldZ = (e) => e.y * sc + e.h_m / 2 - gh / 2;
    const makeBox = (e) => {
      const ht = Math.max(0.1, e.height_m);
      const geo = new THREE.BoxGeometry(e.w_m, ht, e.h_m);
      const mat = new THREE.MeshStandardMaterial({ color: e.color, transparent: true, opacity: e.categorie === 'gebouw' ? 0.92 : 1 });
      const mesh = new THREE.Mesh(geo, mat); mesh.castShadow = true; mesh.position.y = ht / 2;
      const edges = new THREE.LineSegments(new THREE.EdgesGeometry(geo), new THREE.LineBasicMaterial({ color: 0x1a1a1a, transparent: true, opacity: 0.25 }));
      edges.position.y = ht / 2;
      const g = new THREE.Group(); g.add(mesh); g.add(edges); return g;
    };

    const map = {}; meshMap.current = map;
    p.elements.forEach(e => {
      const group = new THREE.Group();
      group.position.set(worldX(e), 0, worldZ(e));
      group.rotation.y = -(e.rotation || 0) * Math.PI / 180;
      group.userData.elId = e.id;
      const ph = makeBox(e); group.add(ph); group.userData.placeholder = ph;
      scene.add(group); map[e.id] = group;
      if (e.model_glb) {
        loadGLB(e.model_glb).then(gltf => {
          if (disposed || !map[e.id]) return;
          const model = gltf.scene.clone(true);
          const box = new THREE.Box3().setFromObject(model);
          const size = new THREE.Vector3(); box.getSize(size);
          const s = Math.min(e.w_m / (size.x || 1), e.h_m / (size.z || 1));
          model.scale.setScalar(s);
          const box2 = new THREE.Box3().setFromObject(model);
          model.position.y = -box2.min.y;
          model.traverse(o => { if (o.isMesh) o.castShadow = true; });
          if (group.userData.placeholder) { group.remove(group.userData.placeholder); group.userData.placeholder = null; }
          group.add(model);
        }).catch(() => {});
      }
    });

    const applyHighlight = () => {
      Object.entries(map).forEach(([id, g]) => {
        const on = id === selRef.current;
        g.traverse(o => { if (o.isMesh && o.material && 'emissive' in o.material) { o.material.emissive = new THREE.Color(on ? 0x244628 : 0x000000); o.material.emissiveIntensity = on ? 0.45 : 0; } });
      });
    };
    highlightRef.current = applyHighlight; applyHighlight();

    const ray = new THREE.Raycaster();
    const ndc = new THREE.Vector2();
    const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    const hit = new THREE.Vector3();
    const setNdc = (ev) => { const r = renderer.domElement.getBoundingClientRect(); ndc.x = ((ev.clientX - r.left) / r.width) * 2 - 1; ndc.y = -((ev.clientY - r.top) / r.height) * 2 + 1; };
    let offX = 0, offZ = 0;
    const onDown = (ev) => {
      setNdc(ev); ray.setFromCamera(ndc, cam);
      const inter = ray.intersectObjects(Object.values(map), true);
      if (inter.length) {
        let obj = inter[0].object; while (obj && obj.userData.elId == null) obj = obj.parent;
        if (obj) {
          const id = obj.userData.elId;
          setSelId(id); selRef.current = id; applyHighlight();
          ray.ray.intersectPlane(plane, hit);
          offX = hit.x - obj.position.x; offZ = hit.z - obj.position.z;
          dragRef.current = { id, group: obj }; controls.enabled = false;
        }
      } else { setSelId(null); selRef.current = null; applyHighlight(); }
    };
    const onMove = (ev) => {
      if (!dragRef.current) return;
      setNdc(ev); ray.setFromCamera(ndc, cam);
      if (ray.ray.intersectPlane(plane, hit)) {
        dragRef.current.group.position.x = hit.x - offX;
        dragRef.current.group.position.z = hit.z - offZ;
      }
    };
    const onUp = () => {
      if (dragRef.current) {
        const g = dragRef.current.group, id = dragRef.current.id;
        const e = projectRef.current.elements.find(x => x.id === id);
        if (e) {
          const nx = (g.position.x + gw / 2 - e.w_m / 2) / sc;
          const ny = (g.position.z + gh / 2 - e.h_m / 2) / sc;
          updateEl(id, { x: Math.round(nx), y: Math.round(ny) });
        }
      }
      dragRef.current = null; controls.enabled = true;
    };
    renderer.domElement.addEventListener('pointerdown', onDown);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);

    let raf;
    const loop = () => { controls.update(); renderer.render(scene, cam); raf = requestAnimationFrame(loop); };
    loop();
    const onResize = () => { const w2 = el.clientWidth, h2 = el.clientHeight; if (!w2 || !h2) return; cam.aspect = w2 / h2; cam.updateProjectionMatrix(); renderer.setSize(w2, h2); };
    window.addEventListener('resize', onResize);

    return () => {
      disposed = true; cancelAnimationFrame(raf);
      renderer.domElement.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('resize', onResize);
      controls.dispose(); renderer.dispose();
      if (renderer.domElement.parentNode) renderer.domElement.parentNode.removeChild(renderer.domElement);
      meshMap.current = {}; controlsRef.current = null; highlightRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view, elemSig, project.base_image, scale, project.canvas_w, project.canvas_h, project.dxf, project.dxf_walls, project.dxf_wall_height]);

  const rotate3d = (deg) => {
    if (!sel) return;
    const nr = (((sel.rotation || 0) + deg) % 360 + 360) % 360;
    const g = meshMap.current[sel.id]; if (g) g.rotation.y = -nr * Math.PI / 180;
    updateEl(sel.id, { rotation: nr });
  };

  // Leverancier-suggesties bij element zonder (vaste) leverancier
  useEffect(() => {
    if (!sel) { setSuggestions([]); return; }
    const needs = !sel.leverancier || /gezocht/i.test(sel.leverancier);
    if (!needs) { setSuggestions([]); return; }
    axios.get(`${API}/park-builder/supplier-suggestions`, { params: { type_key: sel.type_key, categorie: sel.categorie } })
      .then(r => setSuggestions(r.data.suggestions || [])).catch(() => setSuggestions([]));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selId, sel?.leverancier]);

  const paletteItems = palette ? (tab === 'gebouwen' ? palette.gebouwen : tab === 'techniek' ? palette.techniek : palette.leveranciers) : [];

  return (
    <div className={`${embedded ? 'h-full min-h-[70vh]' : 'min-h-screen'} bg-[#f4f6f3] flex flex-col`} data-testid="park-builder-page">
      {/* Toolbar */}
      <header className="bg-white border-b border-[#dfe4dc] px-4 py-2.5 flex items-center gap-3 flex-wrap">
        {onBack && <button onClick={onBack} className="flex items-center gap-1.5 text-sm text-[#244628] hover:opacity-70" data-testid="pb-back"><ArrowLeft size={16} /> Terug</button>}
        {onBack && <div className="h-5 w-px bg-[#dfe4dc]" />}
        <BoxIcon size={16} style={{ color: ACCENT }} />
        <Input value={project.name} onChange={e => setProject(p => ({ ...p, name: e.target.value }))} className="h-8 w-44 text-sm bg-[#f4f6f3] border-[#dfe4dc]" data-testid="pb-name" />
        <div className="flex items-center gap-1.5 text-xs text-[#5a6b57]" title="Schaal">
          <Ruler size={13} /> 1px =
          <Input type="number" step="0.01" value={scale} onChange={e => setProject(p => ({ ...p, scale_m_per_px: parseFloat(e.target.value) || 0.1 }))} className="h-7 w-16 text-xs bg-[#f4f6f3] border-[#dfe4dc]" data-testid="pb-scale" /> m
          <span className="text-[#9aa89a]">· terrein ≈ {Math.round(project.canvas_w * scale)}×{Math.round(project.canvas_h * scale)}m</span>
        </div>
        <Button variant={calib.active ? 'default' : 'outline'} size="sm" onClick={() => setCalib(c => ({ active: !c.active, p1: null, p2: null }))} disabled={!project.base_image || view !== '2d'} className={calib.active ? 'text-white' : ''} style={calib.active ? { background: ACCENT } : {}} data-testid="pb-calibrate"><Ruler size={13} className="mr-1" />{calib.active ? 'Klik 2 punten' : 'Schaal ijken'}</Button>
        {project.dxf && (
          <div className="relative">
            <Button variant="outline" size="sm" onClick={() => setShowDxfPanel(s => !s)} data-testid="pb-dxf-settings"><Layers size={13} className="mr-1" />DXF</Button>
            {showDxfPanel && (
              <div className="absolute left-0 top-9 z-40 bg-white rounded-xl shadow-xl border border-[#dfe4dc] p-3 w-60" data-testid="pb-dxf-panel">
                <label className="flex items-center justify-between text-xs mb-2 cursor-pointer">
                  <span className="font-semibold text-[#333]">Muren tonen in 3D</span>
                  <input type="checkbox" checked={project.dxf_walls !== false} onChange={e => setProject(p => ({ ...p, dxf_walls: e.target.checked }))} data-testid="pb-dxf-walls" />
                </label>
                <div className="flex items-center justify-between text-xs mb-3">
                  <span className="text-[#5a6b57]">Muurhoogte (m)</span>
                  <Input type="number" step="0.1" value={project.dxf_wall_height} onChange={e => setProject(p => ({ ...p, dxf_wall_height: parseFloat(e.target.value) || 2.6 }))} className="h-7 w-16 text-xs" data-testid="pb-dxf-wall-height" />
                </div>
                <div className="text-[10px] uppercase tracking-wide text-[#8a978a] font-semibold mb-1">Tekeninglagen</div>
                <div className="max-h-40 overflow-y-auto space-y-1">
                  {Object.keys(project.dxf_layers || {}).map(ly => (
                    <label key={ly} className="flex items-center gap-2 text-xs cursor-pointer" data-testid={`pb-layer-${ly}`}>
                      <input type="checkbox" checked={project.dxf_layers[ly] !== false} onChange={() => toggleLayer(ly)} />
                      <span className="truncate">{ly || '(geen laag)'}</span>
                    </label>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
        <div className="flex-1" />
        <label className="cursor-pointer" data-testid="pb-upload-label">
          <input type="file" accept=".dxf,image/*" className="hidden" onChange={e => { uploadFile(e.target.files[0]); e.target.value = ''; }} data-testid="pb-upload" />
          <span className="inline-flex items-center gap-1.5 text-sm px-3 py-1.5 rounded-lg border border-[#dfe4dc] hover:bg-[#f4f6f3]"><Upload size={14} /> Plattegrond / DXF</span>
        </label>
        <div className="flex items-center rounded-lg border border-[#dfe4dc] overflow-hidden" data-testid="pb-view-toggle">
          <button onClick={() => setView('2d')} className={`px-3 py-1.5 text-sm ${view === '2d' ? 'text-white' : 'text-[#5a6b57]'}`} style={view === '2d' ? { background: ACCENT } : {}} data-testid="pb-view-2d"><Grid3x3 size={14} className="inline mr-1" />2D</button>
          <button onClick={() => setView('3d')} className={`px-3 py-1.5 text-sm ${view === '3d' ? 'text-white' : 'text-[#5a6b57]'}`} style={view === '3d' ? { background: ACCENT } : {}} data-testid="pb-view-3d"><Layers size={14} className="inline mr-1" />3D</button>
        </div>
        <Button variant="outline" size="sm" onClick={() => { setProject(emptyProject()); setSelId(null); }} data-testid="pb-new"><Plus size={14} className="mr-1" />Nieuw</Button>
        <Button variant="outline" size="sm" onClick={openLoad} data-testid="pb-load"><FolderOpen size={14} className="mr-1" />Openen</Button>
        <Button size="sm" onClick={save} disabled={saving} className="text-white" style={{ background: ACCENT }} data-testid="pb-save">{saving ? <Loader2 size={14} className="animate-spin" /> : <><Save size={14} className="mr-1" />Opslaan</>}</Button>
        <Button size="sm" onClick={() => setShowQuote(true)} disabled={project.elements.length === 0} className="text-white bg-[#70C26C] hover:bg-[#5fb35b]" data-testid="pb-request-quote"><Send size={14} className="mr-1" />In aanvraag</Button>
      </header>

      <div className="flex flex-1 min-h-0">
        {/* Palette */}
        <aside className="w-56 bg-white border-r border-[#dfe4dc] flex flex-col" data-testid="pb-palette">
          <div className="flex border-b border-[#dfe4dc] text-xs">
            {[['gebouwen', Building2], ['techniek', Cpu], ['leveranciers', Sofa]].map(([k, Ic]) => (
              <button key={k} onClick={() => setTab(k)} className={`flex-1 py-2 flex flex-col items-center gap-0.5 ${tab === k ? 'text-[#244628] border-b-2 border-[#244628] font-semibold' : 'text-[#8a978a]'}`} data-testid={`pb-tab-${k}`}>
                <Ic size={15} /> {k === 'gebouwen' ? 'Gebouw' : k === 'techniek' ? 'Techniek' : 'Leverancier'}
              </button>
            ))}
          </div>
          <div className="p-2 space-y-1.5 overflow-y-auto flex-1">
            {paletteItems.map(item => (
              <button key={item.key} onClick={() => addElement(item)} className="w-full flex items-center gap-2.5 p-2 rounded-lg border border-[#e5e9e2] hover:border-[#244628] hover:bg-[#f4f6f3] text-left" data-testid={`pb-add-${item.key}`}>
                <span className="w-6 h-6 rounded flex-shrink-0" style={{ background: item.color }} />
                <div className="min-w-0">
                  <div className="text-xs font-medium text-[#333] truncate">{item.label}</div>
                  <div className="text-[10px] text-[#9aa89a]">{item.w_m}×{item.h_m}m{item.leverancier ? ` · ${item.leverancier}` : ''}</div>
                </div>
                {item.model_glb && <span className="ml-auto text-[9px] font-bold text-[#0f766e] bg-[#0f766e]/10 rounded px-1.5 py-0.5 flex-shrink-0" title="Echt 3D-model">3D</span>}
              </button>
            ))}
          </div>
        </aside>

        {/* Stage */}
        <main className="flex-1 overflow-auto p-6 flex items-start justify-center">
          {view === '2d' ? (
            <div
              ref={canvasRef}
              onPointerMove={onCanvasMove}
              onPointerUp={onCanvasUp}
              onPointerLeave={onCanvasUp}
              onPointerDown={(ev) => { if (calib.active) onCanvasCalibClick(ev); else setSelId(null); }}
              className="relative shadow-lg border border-[#dfe4dc] flex-shrink-0"
              style={{ width: project.canvas_w, height: project.canvas_h, cursor: calib.active ? 'crosshair' : 'default', backgroundColor: '#dfe6df', backgroundImage: project.base_image ? `url(${project.base_image})` : 'none', backgroundSize: 'cover', backgroundPosition: 'center' }}
              data-testid="pb-canvas"
            >
              {!project.base_image && (
                <div className="absolute inset-0 flex items-center justify-center text-[#9aa89a] text-sm pointer-events-none" style={{ backgroundImage: 'linear-gradient(#c9d3c9 1px,transparent 1px),linear-gradient(90deg,#c9d3c9 1px,transparent 1px)', backgroundSize: '24px 24px' }}>
                  Upload een plattegrond, luchtfoto of DXF-tekening en sleep elementen uit het palet
                </div>
              )}
              {project.elements.map(e => {
                const wpx = toPx(e.w_m), hpx = toPx(e.h_m);
                const isSel = e.id === selId;
                return (
                  <div
                    key={e.id}
                    onPointerDown={(ev) => onPointerDownEl(ev, e)}
                    className="absolute flex items-center justify-center cursor-move select-none"
                    style={{ left: e.x, top: e.y, width: wpx, height: hpx, transform: `rotate(${e.rotation}deg)`, background: e.color + 'cc', border: isSel ? '2px solid #111' : '1px solid rgba(0,0,0,0.35)', borderRadius: 3, boxShadow: isSel ? '0 0 0 3px rgba(36,70,40,0.25)' : 'none' }}
                    data-testid={`pb-el-${e.id}`}
                  >
                    <span className="text-[9px] font-semibold text-white/95 px-1 text-center leading-tight pointer-events-none" style={{ textShadow: '0 1px 2px rgba(0,0,0,0.5)' }}>{e.label}</span>
                  </div>
                );
              })}
              {calib.active && (
                <svg className="absolute inset-0 pointer-events-none" width={project.canvas_w} height={project.canvas_h}>
                  {calib.p1 && <circle cx={calib.p1.x} cy={calib.p1.y} r="5" fill="#244628" />}
                  {calib.p2 && <circle cx={calib.p2.x} cy={calib.p2.y} r="5" fill="#244628" />}
                  {calib.p1 && calib.p2 && <line x1={calib.p1.x} y1={calib.p1.y} x2={calib.p2.x} y2={calib.p2.y} stroke="#244628" strokeWidth="2" strokeDasharray="6 4" />}
                </svg>
              )}
              {calib.active && calib.p1 && calib.p2 && (
                <div className="absolute z-20 bg-white rounded-lg shadow-lg border border-[#dfe4dc] p-2 flex items-center gap-2" style={{ left: Math.min(calib.p1.x, calib.p2.x), top: Math.max(0, Math.min(calib.p1.y, calib.p2.y) - 46) }} data-testid="pb-calib-input">
                  <span className="text-xs text-[#5a6b57]">Afstand</span>
                  <Input type="number" value={calibMeters} onChange={e => setCalibMeters(e.target.value)} className="h-7 w-20 text-xs" placeholder="meter" data-testid="pb-calib-meters" autoFocus />
                  <Button size="sm" className="h-7 text-white" style={{ background: ACCENT }} onClick={applyCalib} data-testid="pb-calib-apply">OK</Button>
                </div>
              )}
            </div>
          ) : (
            <div className="relative w-full">
              <div ref={mount3d} className="w-full h-[70vh] rounded-lg overflow-hidden border border-[#dfe4dc] bg-[#e8eef0]" data-testid="pb-3d" />
              {sel && (
                <div className="absolute top-3 left-3 bg-white/95 backdrop-blur rounded-xl shadow-lg border border-[#dfe4dc] p-2 flex items-center gap-1.5" data-testid="pb-3d-controls">
                  <span className="text-xs font-semibold text-[#333] max-w-[150px] truncate mr-1">{sel.label}</span>
                  <Button size="sm" variant="outline" className="h-8 w-8 p-0" onClick={() => rotate3d(-15)} data-testid="pb-3d-rot-left"><RotateCw size={14} className="scale-x-[-1]" /></Button>
                  <Button size="sm" variant="outline" className="h-8 w-8 p-0" onClick={() => rotate3d(15)} data-testid="pb-3d-rot-right"><RotateCw size={14} /></Button>
                  <Button size="sm" variant="outline" className="h-8 w-8 p-0 text-red-500 border-red-200" onClick={() => removeEl(sel.id)} data-testid="pb-3d-delete"><Trash2 size={14} /></Button>
                </div>
              )}
              <div className="absolute bottom-3 left-3 text-[11px] text-[#5a6b57] bg-white/85 rounded-md px-2 py-1 pointer-events-none">Klik een object om te selecteren · sleep om te verplaatsen · draai met de knoppen</div>
            </div>
          )}
        </main>

        {/* Property panel */}
        {sel && view === '2d' && (
          <aside className="w-56 bg-white border-l border-[#dfe4dc] p-3 space-y-3" data-testid="pb-props">
            <div className="flex items-center justify-between">
              <div className="text-sm font-bold text-[#333]">Element</div>
              <button onClick={() => setSelId(null)} className="text-[#9aa89a]"><X size={15} /></button>
            </div>
            <Prop label="Naam"><Input value={sel.label} onChange={e => updateEl(sel.id, { label: e.target.value })} className="h-8 bg-[#f4f6f3] border-[#dfe4dc]" data-testid="pb-prop-label" /></Prop>
            <Prop label="Leverancier"><Input value={sel.leverancier} placeholder="Leverancier gezocht" onChange={e => updateEl(sel.id, { leverancier: e.target.value })} className="h-8 bg-[#f4f6f3] border-[#dfe4dc]" data-testid="pb-prop-supplier" /></Prop>
            {suggestions.length > 0 && (
              <div data-testid="pb-supplier-suggestions">
                <div className="text-[10px] uppercase tracking-wide text-[#8a978a] font-semibold mb-1">Passende leveranciers</div>
                <div className="flex flex-wrap gap-1">
                  {suggestions.map((s, i) => (
                    <button key={i} onClick={() => updateEl(sel.id, { leverancier: s.naam })} className="text-[11px] px-2 py-1 rounded-full border border-[#cddccb] bg-[#f0f6ee] text-[#244628] hover:bg-[#e2efe0]" data-testid={`pb-suggest-${i}`}>+ {s.naam}</button>
                  ))}
                </div>
              </div>
            )}
            <Prop label="Breedte (m)"><Input type="number" step="0.5" value={sel.w_m} onChange={e => updateEl(sel.id, { w_m: parseFloat(e.target.value) || 1 })} className="h-8 bg-[#f4f6f3] border-[#dfe4dc]" data-testid="pb-prop-w" /></Prop>
            <Prop label="Diepte (m)"><Input type="number" step="0.5" value={sel.h_m} onChange={e => updateEl(sel.id, { h_m: parseFloat(e.target.value) || 1 })} className="h-8 bg-[#f4f6f3] border-[#dfe4dc]" data-testid="pb-prop-h" /></Prop>
            <Prop label="Hoogte (m)"><Input type="number" step="0.5" value={sel.height_m} onChange={e => updateEl(sel.id, { height_m: parseFloat(e.target.value) || 0.5 })} className="h-8 bg-[#f4f6f3] border-[#dfe4dc]" /></Prop>
            <Prop label={`Rotatie: ${sel.rotation}°`}>
              <input type="range" min="0" max="345" step="15" value={sel.rotation} onChange={e => updateEl(sel.id, { rotation: parseInt(e.target.value) })} className="w-full" data-testid="pb-prop-rot" />
            </Prop>
            <div className="flex items-center gap-2">
              <Button size="sm" variant="outline" onClick={() => updateEl(sel.id, { rotation: (sel.rotation + 15) % 360 })} data-testid="pb-rotate"><RotateCw size={14} /></Button>
              <input type="color" value={sel.color} onChange={e => updateEl(sel.id, { color: e.target.value })} className="w-8 h-8 rounded border border-[#dfe4dc]" data-testid="pb-color" />
              <Button size="sm" variant="outline" className="text-red-500 border-red-200 flex-1" onClick={() => removeEl(sel.id)} data-testid="pb-delete"><Trash2 size={14} className="mr-1" />Verwijder</Button>
            </div>
          </aside>
        )}
      </div>

      {/* Load dialog */}
      {showLoad && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4" onClick={() => setShowLoad(false)} data-testid="pb-load-modal">
          <div className="bg-white rounded-2xl w-full max-w-md max-h-[70vh] overflow-y-auto p-4" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-3"><h3 className="font-bold text-[#333]">Projecten</h3><button onClick={() => setShowLoad(false)}><X size={18} /></button></div>
            {projects.length === 0 && <div className="text-sm text-[#9aa89a] py-6 text-center">Nog geen opgeslagen projecten.</div>}
            {projects.map(p => (
              <div key={p.id} className="flex items-center justify-between border border-[#e5e9e2] rounded-lg px-3 py-2 mb-1.5" data-testid={`pb-project-${p.id}`}>
                <button onClick={() => loadProject(p.id)} className="text-left flex-1"><div className="text-sm font-medium text-[#333]">{p.name}</div><div className="text-[10px] text-[#9aa89a]">{(p.updated_at || '').slice(0, 10)}</div></button>
                <button onClick={async () => { await axios.delete(`${API}/park-builder/projects/${p.id}`); openLoad(); }} className="text-red-400 hover:text-red-600 p-1"><Trash2 size={14} /></button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Quote / aanvraag dialog */}
      {showQuote && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4" onClick={() => setShowQuote(false)} data-testid="pb-quote-modal">
          <div className="bg-white rounded-2xl w-full max-w-md max-h-[85vh] overflow-y-auto p-5" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-bold text-[#333] flex items-center gap-2"><ClipboardList size={18} style={{ color: ACCENT }} /> Neem indeling mee in aanvraag</h3>
              <button onClick={() => setShowQuote(false)}><X size={18} /></button>
            </div>
            <div className="bg-[#f4f6f3] rounded-lg p-3 mb-4 text-xs text-[#5a6b57] max-h-32 overflow-y-auto">
              <div className="font-semibold text-[#333] mb-1">{project.elements.length} geplaatste producten</div>
              {project.elements.map(e => (
                <div key={e.id} className="flex justify-between gap-2 py-0.5">
                  <span className="truncate">{e.label}</span>
                  <span className="text-[#9aa89a] flex-shrink-0">{e.leverancier || 'leverancier gezocht'}</span>
                </div>
              ))}
            </div>
            <div className="space-y-2.5">
              <Input placeholder="Naam *" value={quoteForm.naam} onChange={e => setQuoteForm(f => ({ ...f, naam: e.target.value }))} className="bg-[#f4f6f3] border-[#dfe4dc]" data-testid="pb-quote-naam" />
              <Input placeholder="E-mail *" type="email" value={quoteForm.email} onChange={e => setQuoteForm(f => ({ ...f, email: e.target.value }))} className="bg-[#f4f6f3] border-[#dfe4dc]" data-testid="pb-quote-email" />
              <Input placeholder="Telefoon" value={quoteForm.telefoon} onChange={e => setQuoteForm(f => ({ ...f, telefoon: e.target.value }))} className="bg-[#f4f6f3] border-[#dfe4dc]" data-testid="pb-quote-telefoon" />
              <Input placeholder="Bedrijf / park" value={quoteForm.bedrijf} onChange={e => setQuoteForm(f => ({ ...f, bedrijf: e.target.value }))} className="bg-[#f4f6f3] border-[#dfe4dc]" data-testid="pb-quote-bedrijf" />
              <textarea placeholder="Toelichting (optioneel)" value={quoteForm.notities} onChange={e => setQuoteForm(f => ({ ...f, notities: e.target.value }))} rows={2} className="w-full text-sm rounded-md bg-[#f4f6f3] border border-[#dfe4dc] p-2" data-testid="pb-quote-notities" />
            </div>
            <Button onClick={submitQuote} disabled={sendingQuote} className="w-full mt-4 text-white bg-[#70C26C] hover:bg-[#5fb35b]" data-testid="pb-quote-submit">
              {sendingQuote ? <Loader2 size={16} className="animate-spin" /> : <><Send size={15} className="mr-1.5" />Aanvraag versturen</>}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}

function Prop({ label, children }) {
  return <div><label className="text-[10px] uppercase tracking-wide text-[#8a978a] font-semibold">{label}</label><div className="mt-1">{children}</div></div>;
}
