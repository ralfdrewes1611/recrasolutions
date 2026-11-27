import React, { useMemo, useState } from 'react';

const VB = 1000;
const BG = '/inlite/kavel-topdown.jpg';

// Lineaire verdeling van n punten tussen a en b.
function along1d(a, b, n) {
  if (n <= 0) return [];
  if (n === 1) return [(a + b) / 2];
  return Array.from({ length: n }, (_, i) => a + (b - a) * (i / (n - 1)));
}

// Posities exact afgestemd op de top-down render kavel-topdown.jpg (1000×1000-ruimte):
// chalet boven-midden (voordeur ~y405), looppad verticaal door het midden, linker boom ~(240,455),
// rechter boom ~(788,418), grind-parkeerplaats rechtsonder ~(620-900, 560-850).
function buildPoints(counts, parkeer) {
  const pts = [];
  let id = 0;
  const push = (x, y, key, extra = {}) => pts.push({ id: id++, x, y, key, r: extra.r || 10, ...extra });

  // Buitenverlichting chalet: wandlampen naast de voordeur + porch-hoeken
  const wallAnchors = [[468, 405], [552, 405], [410, 462], [612, 462]];
  for (let i = 0; i < (counts.wandlamp || 0); i++) { const a = wallAnchors[i % wallAnchors.length]; push(a[0], a[1], 'wandlamp', { r: 11 }); }

  // Padlampen langs het looppad (afwisselend links/rechts van het pad)
  along1d(540, 980, counts.padlamp || 0).forEach((y, i) => push(i % 2 ? 527 : 452, y, 'padlamp', { r: 10, isPath: true }));

  // Grondspots: eerst boomaanlichting, dan parkeerplaats, dan border-beplanting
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

// Lichtsterkte (0..1) en kleur per punt op basis van actieve scenario's.
function styleFor(pt, s, cfg) {
  if (pt.sensor) return { on: 0, color: '#d1d5db', sensor: true };
  if (s.seizoensthema) return { on: 1, color: cfg.scenarios.seizoensthema.kleur };
  if (s.gastAankomst) return { on: 1, color: cfg.scenarios.gastAankomst.kleur };
  let on = 1;
  if (s.bezettingLichtsensor) on = s.bezet && s.schemering ? 1 : 0.04;
  if (s.beweging && pt.isPath) on = s.bewegingActief ? 1 : Math.max(on, 0.32);
  return { on, color: s.baseColor };
}

export default function InlitePlan({ counts, scenarioState, config, aantal, parkeer }) {
  const [hover, setHover] = useState(null);
  const points = useMemo(() => buildPoints(counts, parkeer), [counts, parkeer]);
  const pulse = scenarioState.gastAankomst && !scenarioState.seizoensthema;
  const night = scenarioState.schemering || scenarioState.gastAankomst || scenarioState.seizoensthema;

  return (
    <div className="relative w-full" data-testid="inlite-plan">
      <style>{`@keyframes ilPulse{0%,100%{opacity:.2}50%{opacity:1}} .il-pulse{animation:ilPulse 1.5s ease-in-out infinite}`}</style>
      <svg viewBox={`0 0 ${VB} ${VB}`} className="w-full h-auto" role="img"
        aria-label="Top-down weergave van een chalet met tuin en de verlichting">
        <defs>
          <clipPath id="il-clip"><rect x="0" y="0" width={VB} height={VB} rx="34" /></clipPath>
        </defs>
        <g clipPath="url(#il-clip)">
          <image href={BG} x="0" y="0" width={VB} height={VB} preserveAspectRatio="xMidYMid slice" />
          {/* avond-/schemertint */}
          <rect x="0" y="0" width={VB} height={VB} fill="#0a1226"
            style={{ opacity: night ? 0.52 : 0.2, transition: 'opacity .6s ease' }} />

          {/* lichtgloed */}
          {points.filter((p) => !p.sensor).map((pt) => {
            const st = styleFor(pt, scenarioState, config);
            if (st.on < 0.06) return null;
            const common = pulse ? { className: 'il-pulse', style: { mixBlendMode: 'screen', animationDelay: `${(pt.id % 6) * 0.15}s` } } : { style: { mixBlendMode: 'screen' } };
            return (
              <g key={`g${pt.id}`} {...common}>
                <circle cx={pt.x} cy={pt.y} r={pt.r * 5.5} fill={st.color} opacity={0.26 * st.on} />
                <circle cx={pt.x} cy={pt.y} r={pt.r * 2.6} fill={st.color} opacity={0.4 * st.on} />
                <circle cx={pt.x} cy={pt.y} r={pt.r} fill="#fff6e2" opacity={0.85 * st.on} />
              </g>
            );
          })}

          {/* interactieve/zichtbare punten + sensoren */}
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
