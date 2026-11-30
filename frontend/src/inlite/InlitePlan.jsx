import React, { useMemo, useState, useEffect, useRef } from 'react';
import { Play } from 'lucide-react';

export const VB = 1000;
const BG = '/inlite/kavel-topdown-nocar.jpg';

function along1d(a, b, n) {
  if (n <= 0) return [];
  if (n === 1) return [(a + b) / 2];
  return Array.from({ length: n }, (_, i) => a + (b - a) * (i / (n - 1)));
}

// Posities afgestemd op de voorbeeldkavel-render (chalet boven-midden, looppad midden,
// bomen links/rechts, grind-rijpad + parkeren rechts).
export function buildPoints(counts, parkeer) {
  const pts = [];
  let id = 0;
  const push = (x, y, key, extra = {}) => pts.push({ id: id++, x, y, key, r: extra.r || 10, ...extra });

  const wallAnchors = [[468, 405], [552, 405], [410, 462], [612, 462]];
  for (let i = 0; i < (counts.wandlamp || 0); i++) { const a = wallAnchors[i % wallAnchors.length]; push(a[0], a[1], 'wandlamp', { r: 11 }); }

  along1d(540, 980, counts.padlamp || 0).forEach((y, i) => push(i % 2 ? 527 : 452, y, 'padlamp', { r: 10, isPath: true }));

  const trees = [[240, 455], [788, 418]];
  const parkAcc = parkeer ? [[626, 580], [880, 586], [880, 842]] : [];
  const borders = [[235, 742], [150, 200], [150, 420], [150, 620], [330, 935], [875, 300]];
  const ordered = [...trees, ...parkAcc, ...borders];
  for (let i = 0; i < (counts.grondspot || 0); i++) {
    const a = ordered[i % ordered.length];
    push(a[0], a[1], 'grondspot', { r: i < trees.length ? 13 : 9, tree: i < trees.length });
  }

  if (counts.bewegingssensor) push(500, 700, 'bewegingssensor', { r: 10, sensor: true, isPath: true });
  if (counts.lichtsensor) push(512, 240, 'lichtsensor', { r: 10, sensor: true });
  return pts;
}

function styleFor(pt, s, cfg) {
  if (pt.sensor) return { on: 0, color: '#d1d5db', sensor: true };
  if (s.seizoensthema) return { on: 1, color: cfg.scenarios.seizoensthema.kleur };
  if (s.gastAankomst) return { on: 1, color: cfg.scenarios.gastAankomst.kleur };
  let on = 1;
  if (s.bezettingLichtsensor) on = s.bezet && s.schemering ? 1 : 0.04;
  if (s.beweging && pt.isPath) on = s.bewegingActief ? 1 : Math.max(on, 0.32);
  return { on, color: s.baseColor };
}

const Person = ({ x, y, delay }) => (
  <g className="il-walk" style={{ animationDelay: `${delay}s` }}>
    <ellipse cx={x} cy={y + 10} rx="12" ry="16" fill="#2b2f36" opacity="0.92" />
    <circle cx={x} cy={y - 8} r="9" fill="#3a3f47" />
  </g>
);

export default function InlitePlan({ counts, scenarioState, config, aantal, parkeer, mode = 'voorbeeld', bgImage, positions = {}, onPositionsChange }) {
  const eigen = mode === 'eigen';
  const svgRef = useRef(null);
  const [hover, setHover] = useState(null);
  const [arrivalKey, setArrivalKey] = useState(0);
  const [dragId, setDragId] = useState(null);
  const arrival = !eigen && scenarioState.gastAankomst && !scenarioState.seizoensthema;

  const basePoints = useMemo(() => buildPoints(counts, parkeer), [counts, parkeer]);
  useEffect(() => { if (arrival) setArrivalKey((k) => k + 1); // eslint-disable-next-line
  }, [scenarioState.gastAankomst, scenarioState.seizoensthema]);

  const points = basePoints.map((p) => (positions[p.id] ? { ...p, x: positions[p.id].x, y: positions[p.id].y } : p));
  const night = eigen ? 0.25 : Math.max(scenarioState.nightLevel ?? 0.5, arrival ? 0.78 : 0, scenarioState.seizoensthema ? 0.68 : 0);
  const glowF = 0.3 + night * 0.7;

  const toVB = (e) => {
    const r = svgRef.current.getBoundingClientRect();
    return {
      x: Math.max(0, Math.min(VB, ((e.clientX - r.left) / r.width) * VB)),
      y: Math.max(0, Math.min(VB, ((e.clientY - r.top) / r.height) * VB)),
    };
  };
  const onMove = (e) => { if (dragId != null && onPositionsChange) { const p = toVB(e); onPositionsChange((d) => ({ ...d, [dragId]: p })); } };
  const endDrag = () => setDragId(null);

  return (
    <div className="relative w-full" data-testid="inlite-plan">
      <style>{`
        @keyframes ilRise{from{opacity:0}to{opacity:1}}
        .il-arrive{animation:ilRise .7s ease-out both var(--d)}
        @keyframes ilCarIn{0%{transform:translate(0,440px);opacity:0}15%{opacity:1}100%{transform:translate(0,0);opacity:1}}
        .il-car{animation:ilCarIn 3s cubic-bezier(.3,.6,.3,1) both}
        @keyframes ilWalkIn{0%{transform:translate(250px,330px);opacity:0}25%{opacity:1}100%{transform:translate(0,0);opacity:1}}
        .il-walk{animation:ilWalkIn 2.6s ease-out both}
      `}</style>
      <svg ref={svgRef} viewBox={`0 0 ${VB} ${VB}`} className="w-full h-auto" role="img"
        onPointerMove={eigen ? onMove : undefined} onPointerUp={eigen ? endDrag : undefined} onPointerLeave={eigen ? endDrag : undefined}
        style={{ touchAction: eigen ? 'none' : 'auto' }}
        aria-label="Top-down weergave van een kavel met de in-lite verlichting">
        <defs><clipPath id="il-clip"><rect x="0" y="0" width={VB} height={VB} rx="34" /></clipPath></defs>
        <g clipPath="url(#il-clip)">
          {eigen && !bgImage ? (
            <>
              <rect x="0" y="0" width={VB} height={VB} fill="#14201a" />
              <text x={VB / 2} y={VB / 2 - 14} textAnchor="middle" fill="#ffffff" opacity="0.7" fontSize="30" fontWeight="600">Upload je eigen plattegrond</text>
              <text x={VB / 2} y={VB / 2 + 26} textAnchor="middle" fill="#ffffff" opacity="0.45" fontSize="20">en sleep daarna de lampen naar de juiste plek</text>
            </>
          ) : (
            <image href={eigen ? bgImage : BG} x="0" y="0" width={VB} height={VB} preserveAspectRatio="xMidYMid slice" />
          )}
          <rect x="0" y="0" width={VB} height={VB} fill="#0a1226" style={{ opacity: 0.12 + night * 0.56, transition: 'opacity .6s ease' }} />

          {/* auto rijdt recht over het rechter grind-rijpad omhoog (alleen voorbeeldkavel) */}
          {arrival && (
            <g key={`car${arrivalKey}`} className="il-car">
              <g style={{ mixBlendMode: 'screen' }}>
                <polygon points="738,588 758,588 800,430 700,448" fill="#fff0c8" opacity="0.2" />
                <polygon points="772,588 792,588 840,448 740,430" fill="#fff0c8" opacity="0.2" />
              </g>
              <ellipse cx="765" cy="800" rx="60" ry="22" fill="#000" opacity="0.3" />
              <image href="/inlite/car-topdown.png" x="713" y="583" width="104" height="218" preserveAspectRatio="xMidYMid meet" />
            </g>
          )}

          {/* lichtgloed */}
          {points.filter((p) => !p.sensor).map((pt) => {
            const st = eigen ? { on: 1, color: '#ffd9a0' } : styleFor(pt, scenarioState, config);
            if (st.on < 0.06) return null;
            const d = arrival ? ((VB - pt.y) / VB) * 2.0 : 0;
            return (
              <g key={`g${pt.id}-${arrivalKey}`} className={arrival ? 'il-arrive' : undefined}
                style={{ mixBlendMode: 'screen', ...(arrival ? { '--d': `${d}s` } : {}) }}>
                <circle cx={pt.x} cy={pt.y} r={pt.r * 5.5} fill={st.color} opacity={0.26 * st.on * glowF} />
                <circle cx={pt.x} cy={pt.y} r={pt.r * 2.6} fill={st.color} opacity={0.4 * st.on * glowF} />
                <circle cx={pt.x} cy={pt.y} r={pt.r} fill="#fff6e2" opacity={0.85 * st.on * glowF} />
              </g>
            );
          })}

          {/* gasten lopen naar het chalet (alleen voorbeeldkavel) */}
          {arrival && (
            <g key={`ppl${arrivalKey}`}>
              <Person x={476} y={498} delay={2.2} />
              <Person x={524} y={516} delay={2.5} />
            </g>
          )}

          {/* punten: interactief (voorbeeld) of versleepbaar (eigen) */}
          {points.map((pt) => {
            const st = eigen ? { color: '#ffd9a0', sensor: pt.sensor } : styleFor(pt, scenarioState, config);
            return (
              <g key={pt.id}
                onPointerDown={eigen ? (e) => { e.preventDefault(); setDragId(pt.id); setHover(pt); } : undefined}
                onMouseEnter={() => setHover(pt)} onMouseLeave={() => !eigen && setHover(null)}
                onClick={!eigen ? () => setHover((h) => (h && h.id === pt.id ? null : pt)) : undefined}
                style={{ cursor: eigen ? (dragId === pt.id ? 'grabbing' : 'grab') : 'pointer' }}
                data-testid={`inlite-point-${pt.key}`}>
                {eigen && <circle cx={pt.x} cy={pt.y} r={pt.r + 8} fill="none" stroke="#ffffff" strokeWidth="2.5" opacity="0.85" />}
                {st.sensor
                  ? (<><circle cx={pt.x} cy={pt.y} r={pt.r} fill="#ffffff" opacity="0.9" stroke="#64748b" strokeWidth="2" /><circle cx={pt.x} cy={pt.y} r={pt.r * 0.42} fill="#64748b" /></>)
                  : (eigen
                    ? <circle cx={pt.x} cy={pt.y} r={pt.r} fill="#ffcf85" stroke="#b8822f" strokeWidth="1.5" />
                    : <circle cx={pt.x} cy={pt.y} r={pt.r * 1.3} fill="transparent" />)}
                <title>{config.products[pt.key].naam}</title>
              </g>
            );
          })}
        </g>
      </svg>

      {!eigen && scenarioState.gastAankomst && !scenarioState.seizoensthema && (
        <button onClick={() => setArrivalKey((k) => k + 1)} data-testid="inlite-replay"
          className="absolute bottom-9 right-3 z-20 inline-flex items-center gap-1.5 text-[11px] font-semibold rounded-full bg-white/90 text-[#244628] px-3 py-1.5 shadow hover:bg-white transition">
          <Play size={12} /> Opnieuw afspelen
        </button>
      )}

      {hover && (
        <div className="absolute z-20 pointer-events-none px-3 py-2 rounded-xl bg-[#1c2a1e] text-white shadow-xl text-xs max-w-[230px]"
          style={{ left: `${(hover.x / VB) * 100}%`, top: `${(hover.y / VB) * 100}%`, transform: 'translate(-50%, calc(-100% - 12px))' }}
          data-testid="inlite-point-tooltip">
          <div className="font-semibold mb-0.5">{config.products[hover.key].naam}</div>
          <div className="text-white/70 leading-snug mb-1">{config.products[hover.key].omschrijving}</div>
          <div className="font-semibold text-[#e7c67d]">{config.products[hover.key].prijs ? `vanaf € ${config.products[hover.key].prijs}` : 'inbegrepen'}</div>
        </div>
      )}

      <p className="mt-2 text-[11px] text-center text-white/45">
        {eigen
          ? 'Sleep de lampen naar de juiste plek op je eigen plattegrond · beweeg erover voor product & prijs'
          : <>Top-down impressie van één kavel · beweeg over een lichtpunt voor product &amp; prijs · ×{aantal} in het park</>}
      </p>
    </div>
  );
}
