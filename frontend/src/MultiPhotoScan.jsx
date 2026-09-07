import React, { useRef, useState } from 'react';
import axios from 'axios';
import { toast } from 'sonner';
import {
  ArrowLeft, Camera, X, Loader2, Sparkles, AlertTriangle, CheckCircle2,
  TrendingUp, Euro, ImagePlus, ScanSearch, RotateCcw,
} from 'lucide-react';
import { Button } from './components/ui/button';
import { Textarea } from './components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './components/ui/select';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;
const MAX_PHOTOS = 8;

const CONDITION_COLORS = {
  uitstekend: { bg: '#dcfce7', color: '#166534' },
  goed: { bg: '#dbeafe', color: '#1e40af' },
  matig: { bg: '#fef3c7', color: '#92400e' },
  slecht: { bg: '#fee2e2', color: '#991b1b' },
};

const PRIO_COLORS = {
  hoog: { bg: '#fee2e2', color: '#991b1b' },
  middel: { bg: '#fef3c7', color: '#92400e' },
  laag: { bg: '#dcfce7', color: '#166534' },
};

function resizeImage(file) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      const maxDim = 1280;
      let { width, height } = img;
      if (width > maxDim || height > maxDim) {
        const scale = maxDim / Math.max(width, height);
        width = Math.round(width * scale);
        height = Math.round(height * scale);
      }
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      canvas.getContext('2d').drawImage(img, 0, 0, width, height);
      URL.revokeObjectURL(url);
      resolve(canvas.toDataURL('image/jpeg', 0.8));
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('Kon afbeelding niet lezen')); };
    img.src = url;
  });
}

export default function MultiPhotoScan({ onBack, onRekreation }) {
  const [photos, setPhotos] = useState([]);
  const [context, setContext] = useState('');
  const [flowType, setFlowType] = useState('camping');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const fileRef = useRef(null);

  const addFiles = async (files) => {
    const list = Array.from(files).filter(f => f.type.startsWith('image/'));
    if (!list.length) return;
    if (photos.length + list.length > MAX_PHOTOS) {
      toast.error(`Maximaal ${MAX_PHOTOS} foto's per scan`);
      return;
    }
    try {
      const resized = await Promise.all(list.map(resizeImage));
      setPhotos(prev => [...prev, ...resized]);
    } catch {
      toast.error('Kon een of meer foto\'s niet verwerken');
    }
  };

  const runScan = async () => {
    if (photos.length < 2) { toast.error('Upload minimaal 2 foto\'s voor een multi-camera scan'); return; }
    setLoading(true);
    setResult(null);
    try {
      const r = await axios.post(`${API}/ai/multi-photo-scan`, {
        images_base64: photos,
        context,
        flow_type: flowType,
      });
      setResult(r.data);
    } catch (e) {
      toast.error('Scan mislukt: ' + (e.response?.data?.detail || e.message));
    } finally {
      setLoading(false);
    }
  };

  const condCfg = CONDITION_COLORS[result?.overall_condition] || CONDITION_COLORS.matig;

  return (
    <div className="min-h-screen bg-[#fafaf7]" data-testid="multi-photo-scan-page">
      <header className="sticky top-0 z-30 bg-white/90 backdrop-blur border-b border-[#e5e2d9]">
        <div className="max-w-5xl mx-auto px-6 py-4 flex items-center justify-between">
          <button onClick={onBack} className="flex items-center gap-2 text-sm text-[#244628] hover:opacity-70" data-testid="scan-back-btn">
            <ArrowLeft size={16} /> Terug
          </button>
          <div className="flex items-center gap-2">
            <ScanSearch size={16} className="text-[#e11d48]" />
            <div className="font-bold text-[#244628]">AI Terrein Scan</div>
            <span className="text-xs text-[#777]">· Multi-camera analyse</span>
          </div>
          <div className="w-16" />
        </div>
      </header>

      <div className="max-w-5xl mx-auto px-6 py-10">
        <div className="mb-8">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#e11d48]/10 text-[#e11d48] text-xs font-semibold mb-3">
            <Camera size={12} /> Multi-camera AI scan
          </div>
          <h1 className="text-4xl sm:text-5xl font-bold text-[#244628] tracking-tight mb-2">
            Fotografeer. Upload. Krijg advies.
          </h1>
          <p className="text-[#555] max-w-2xl">
            Upload meerdere foto&apos;s van je terrein, gebouwen of faciliteiten. De AI analyseert alle beelden
            samen en geeft een staat-beoordeling met concrete verbeter-aanbevelingen en indicatieve kosten.
          </p>
        </div>

        {/* Upload zone */}
        <div className="bg-white border border-[#e5e2d9] rounded-2xl p-6 mb-6">
          <div className="flex flex-wrap items-center gap-4 mb-4">
            <div className="flex items-center gap-2 flex-1 min-w-[200px]">
              <label className="text-xs text-[#777] whitespace-nowrap">Type object:</label>
              <Select value={flowType} onValueChange={setFlowType}>
                <SelectTrigger className="h-8 text-xs bg-[#fafaf7] border-[#e5e2d9] w-48" data-testid="scan-type-select">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-white">
                  <SelectItem value="camping">Camping / camperplaats</SelectItem>
                  <SelectItem value="vakantiepark">Vakantiepark / chalets</SelectItem>
                  <SelectItem value="fec">FEC / Entertainment</SelectItem>
                  <SelectItem value="horeca">Horeca / Bar</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="text-xs text-[#999]">{photos.length}/{MAX_PHOTOS} foto&apos;s</div>
          </div>

          <div
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => { e.preventDefault(); addFiles(e.dataTransfer.files); }}
            className="grid grid-cols-2 sm:grid-cols-4 gap-3"
          >
            {photos.map((p, i) => (
              <div key={i} className="relative aspect-[4/3] rounded-xl overflow-hidden border border-[#e5e2d9] group">
                <img src={p} alt={`Foto ${i + 1}`} className="w-full h-full object-cover" />
                <button
                  onClick={() => setPhotos(photos.filter((_, idx) => idx !== i))}
                  className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-black/60 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                  data-testid={`remove-photo-${i}`}
                >
                  <X size={12} />
                </button>
                <div className="absolute bottom-1.5 left-1.5 text-[9px] bg-black/60 text-white px-1.5 py-0.5 rounded font-mono">
                  CAM {i + 1}
                </div>
              </div>
            ))}
            {photos.length < MAX_PHOTOS && (
              <button
                onClick={() => fileRef.current?.click()}
                className="aspect-[4/3] rounded-xl border-2 border-dashed border-[#d5d2c9] hover:border-[#e11d48] hover:bg-[#e11d48]/5 flex flex-col items-center justify-center gap-2 text-[#999] hover:text-[#e11d48] transition-colors"
                data-testid="add-photos-btn"
              >
                <ImagePlus size={22} />
                <span className="text-[10px] font-medium">Foto&apos;s toevoegen</span>
              </button>
            )}
          </div>
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            multiple
            className="hidden"
            onChange={(e) => { addFiles(e.target.files); e.target.value = ''; }}
            data-testid="scan-file-input"
          />

          <div className="mt-4">
            <label className="text-xs text-[#777]">Extra context (optioneel)</label>
            <Textarea
              rows={2}
              value={context}
              onChange={(e) => setContext(e.target.value)}
              placeholder="Bv. camping uit 1985, 120 plaatsen, sanitair is 15 jaar oud, we overwegen glamping-uitbreiding..."
              className="mt-1 bg-[#fafaf7] border-[#e5e2d9] text-sm"
              data-testid="scan-context-input"
            />
          </div>

          <div className="mt-4 flex items-center justify-between gap-3">
            <p className="text-[10px] text-[#aaa]">
              Tip: fotografeer vanuit meerdere hoeken zoals entree, sanitair, standplaatsen en gebouwen voor het beste advies.
            </p>
            <Button
              onClick={runScan}
              disabled={loading || photos.length < 2}
              className="bg-[#e11d48] hover:bg-[#be123c] text-white font-bold flex-shrink-0"
              data-testid="scan-analyze-btn"
            >
              {loading
                ? <><Loader2 className="animate-spin mr-2" size={16} /> AI analyseert {photos.length} foto&apos;s…</>
                : <><Sparkles size={16} className="mr-2" /> Start AI-scan</>}
            </Button>
          </div>
        </div>

        {/* Result */}
        {result && (
          <div className="space-y-5" data-testid="scan-result">
            <div className="bg-[#244628] rounded-2xl p-6 text-white">
              <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
                <h3 className="text-sm font-bold text-[#70C26C] uppercase tracking-wide flex items-center gap-2">
                  <ScanSearch size={15} /> Scan-resultaat · {result.photos_analyzed} foto&apos;s
                </h3>
                <span
                  className="text-xs font-bold uppercase tracking-wider px-3 py-1 rounded-full"
                  style={{ background: condCfg.bg, color: condCfg.color }}
                  data-testid="scan-condition-badge"
                >
                  Algemene staat: {result.overall_condition}
                </span>
              </div>
              <p className="text-sm leading-relaxed text-white/90">{result.summary}</p>
              {result.investment_range && (
                <div className="mt-4 pt-3 border-t border-white/10 flex items-center gap-2 text-sm">
                  <Euro size={14} className="text-[#fbbf24]" />
                  <span className="text-white/70">Indicatieve investering totaal:</span>
                  <strong className="text-[#fbbf24]">{result.investment_range}</strong>
                </div>
              )}
            </div>

            {result.observations?.length > 0 && (
              <div className="bg-white rounded-2xl p-5 border border-[#e5e2d9]">
                <h3 className="text-sm font-bold text-[#244628] uppercase tracking-wide mb-3 flex items-center gap-2">
                  <Camera size={14} /> Observaties per gebied
                </h3>
                <div className="grid md:grid-cols-2 gap-3">
                  {result.observations.map((o, i) => {
                    const oc = CONDITION_COLORS[o.staat] || CONDITION_COLORS.matig;
                    return (
                      <div key={i} className="border border-[#e5e2d9] rounded-xl p-3 bg-[#fafaf7]">
                        <div className="flex items-start justify-between gap-2 mb-1">
                          <strong className="text-sm text-[#244628]">{o.area}</strong>
                          <span className="text-[9px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full flex-shrink-0" style={{ background: oc.bg, color: oc.color }}>
                            {o.staat}
                          </span>
                        </div>
                        <p className="text-xs text-[#555]">{o.bevinding}</p>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {result.recommendations?.length > 0 && (
              <div className="bg-white rounded-2xl p-5 border border-[#e5e2d9]">
                <h3 className="text-sm font-bold text-[#244628] uppercase tracking-wide mb-3 flex items-center gap-2">
                  <TrendingUp size={14} /> Aanbevelingen
                </h3>
                <div className="space-y-2.5">
                  {result.recommendations.map((r, i) => {
                    const pc = PRIO_COLORS[r.prioriteit] || PRIO_COLORS.middel;
                    return (
                      <div key={i} className="flex items-start gap-3 p-3 rounded-xl bg-[#fafaf7] border border-[#e5e2d9]">
                        {r.prioriteit === 'hoog'
                          ? <AlertTriangle size={16} className="text-[#dc2626] mt-0.5 flex-shrink-0" />
                          : <CheckCircle2 size={16} className="text-[#10b981] mt-0.5 flex-shrink-0" />}
                        <div className="flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <strong className="text-sm text-[#244628]">{r.titel}</strong>
                            <span className="text-[9px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full" style={{ background: pc.bg, color: pc.color }}>
                              {r.prioriteit}
                            </span>
                          </div>
                          <p className="text-xs text-[#555] mt-0.5">{r.beschrijving}</p>
                          {r.indicatieve_kosten && (
                            <div className="text-xs font-semibold text-[#0f766e] mt-1">{r.indicatieve_kosten}</div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {result.recra_modules?.length > 0 && (
              <div className="bg-[#f0fdf4] border border-[#86efac] rounded-2xl p-4">
                <div className="text-[10px] uppercase tracking-wider text-[#166534] font-bold mb-2">
                  Relevante RECRA-modules voor vervolg
                </div>
                <div className="flex flex-wrap gap-2">
                  {result.recra_modules.map((m, i) => (
                    <span key={i} className="text-xs bg-white border border-[#86efac] text-[#166534] px-3 py-1 rounded-full">{m}</span>
                  ))}
                </div>
              </div>
            )}

            {onRekreation && ['matig', 'slecht'].includes(result.overall_condition) && (
              <div className="bg-[#fff7ed] border border-[#fdba74] rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4" data-testid="scan-rekreation-cta">
                <div className="flex items-start gap-3">
                  <AlertTriangle size={18} className="text-[#c2410c] mt-0.5 flex-shrink-0" />
                  <div>
                    <div className="font-bold text-[#244628]">Revitalisering aanbevolen</div>
                    <p className="text-xs text-[#7c2d12] mt-0.5 max-w-md">
                      De scan wijst op een {result.overall_condition === 'slecht' ? 'verouderd park met achterstallig onderhoud' : 'gedateerd park'}.
                      Partner <strong>Rekreation</strong> ontwikkelt totaalconcepten, van visie tot uitvoering.
                    </p>
                  </div>
                </div>
                <Button
                  onClick={() => onRekreation({
                    park_type: flowType === 'fec' || flowType === 'horeca' ? 'mixed' : flowType,
                    current_state: result.overall_condition,
                    ambition: context,
                    scan_summary: result.summary,
                  })}
                  className="bg-[#c2410c] hover:bg-[#9a3412] text-white font-bold"
                  data-testid="scan-rekreation-btn"
                >
                  Genereer totaalconcept met Rekreation
                </Button>
              </div>
            )}

            <div className="flex justify-center pb-8">
              <Button variant="outline" onClick={() => { setResult(null); setPhotos([]); setContext(''); }} data-testid="scan-reset-btn">
                <RotateCcw size={14} className="mr-2" /> Nieuwe scan
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
