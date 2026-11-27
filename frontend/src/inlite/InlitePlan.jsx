import React, { useMemo, useState, useEffect } from 'react';

const VB = 1000;
const BG = '/inlite/kavel-topdown-nocar.jpg';

// Lineaire verdeling van n punten tussen a en b.
function along1d(a, b, n) {
  if (n <= 0) return [];
  if (n === 1) return [(a + b) / 2];
  return Array.from({ length: n }, (_, i) => a + (b - a) * (i / (n - 1)));
}

// Posities exact afgestemd op de top-down render (chalet boven-midden, voordeur ~y405,
// looppad verticaal door het midden, linker boom ~(240,455), rechter boom ~(788,418),
// grind-parkeerplaats rechtsonder ~(620-900, 560-850)).
function buildPoints(counts, parkeer) {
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

export default function InlitePlan({ counts, scenarioState, config, aantal, parkeer }) {
  const [hover, setHover] = useState(null);
  const [arrivalKey, setArrivalKey] = useState(0);
  const arrival = scenarioState.gastAankomst && !scenarioState.seizoensthema;

  useEffect(() => { if (arrival) setArrivalKey((k) => k + 1); /* herstart bij activeren */ // eslint-disable-next-line
  }, [scenarioState.gastAankomst, scenarioState.seizoensthema]);

  const points = useMemo(() => buildPoints(counts, parkeer), [counts, parkeer]);
  const night = Math.max(scenarioState.nightLevel ?? 0.5, arrival ? 0.78 : 0, scenarioState.seizoensthema ? 0.68 : 0);
  const glowF = 0.3 + night * 0.7;

  return (
    <div className="relative w-full" data-testid="inlite-plan">
      <style>{`
        @keyframes ilRise{from{opacity:0}to{opacity:1}}
        .il-arrive{animation:ilRise .7s ease-out both var(--d)}
        @keyframes ilCarIn{0%{transform:translate(90px,500px);opacity:0}18%{opacity:1}100%{transform:translate(0,0);opacity:1}}
        .il-car{animation:ilCarIn 2.8s cubic-bezier(.22,.61,.36,1) both}
        @keyframes ilWalkIn{0%{transform:translate(0,470px);opacity:0}25%{opacity:1}100%{transform:translate(0,0);opacity:1}}
        .il-walk{animation:ilWalkIn 2.6s ease-out both}
      `}</style>
      <svg viewBox={`0 0 ${VB} ${VB}`} className="w-full h-auto" role="img"
        aria-label="Top-down weergave van een chalet met tuin en de in-lite verlichting">
        <defs><clipPath id="il-clip"><rect x="0" y="0" width={VB} height={VB} rx="34" /></clipPath></defs>
        <g clipPath="url(#il-clip)">
          <image href={BG} x="0" y="0" width={VB} height={VB} preserveAspectRatio="xMidYMid slice" />
          <rect x="0" y="0" width={VB} height={VB} fill="#0a1226" style={{ opacity: 0.12 + night * 0.56, transition: 'opacity .6s ease' }} />

          {/* auto op de parkeerplaats (rijdt binnen bij gast-aankomst) */}
          <g key={`car${arrivalKey}`} className={arrival ? 'il-car' : undefined}>
            <rect x="672" y="598" width="150" height="74" rx="20" fill="#1b2330" />
            <rect x="700" y="610" width="96" height="50" rx="14" fill="#38506e" opacity="0.85" />
            {[[686, 606], [808, 606], [686, 664], [808, 664]].map(([wx, wy], i) => <rect key={i} x={wx - 9} y={wy - 6} width="18" height="12" rx="4" fill="#0c0f14" />)}
            <circle cx="676" cy="614" r="5" fill="#fff3cf" />
            <circle cx="676" cy="656" r="5" fill="#fff3cf" />
          </g>

          {/* lichtgloed */}
          {points.filter((p) => !p.sensor).map((pt) => {
            const st = styleFor(pt, scenarioState, config);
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

          {/* gasten lopen naar het chalet */}
          {arrival && (
            <g key={`ppl${arrivalKey}`}>
              <Person x={476} y={498} delay={2.2} />
              <Person x={524} y={516} delay={2.5} />
            </g>
          )}

          {/* interactieve punten + sensoren */}
          {points.map((pt) => {
            const st = styleFor(pt, scenarioState, config);
            return (
              <g key={pt.id} onMouseEnter={() => setHover(pt)} onMouseLeave={() => setHover(null)}
                onClick={() => setHover((h) => (h && h.id === pt.id ? null : pt))} style={{ cursor: 'pointer' }}
                data-testid={`inlite-point-${pt.key}`}>
                {st.sensor
                  ? (<><circle cx={pt.x} cy={pt.y} r={pt.r} fill="#ffffff" opacity="0.9" stroke="#64748b" strokeWidth="2" /><circle cx={pt.x} cy={pt.y} r={pt.r * 0.42} fill="#64748b" /></>)
                  : (<circle cx={pt.x} cy={pt.y} r={pt.r * 1.3} fill="transparent" />)}
                <title>{config.products[pt.key].naam}</title>
              </g>
            );
          })}
        </g>
      </svg>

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
        Top-down impressie van één kavel · beweeg over een lichtpunt voor product &amp; prijs · ×{aantal} in het park
      </p>
    </div>
  );
}
