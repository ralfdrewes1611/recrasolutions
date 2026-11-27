import React, { useMemo, useState } from 'react';

const VB = 1000;
const BG = '/inlite/kavel-topdown.jpg';

// Puntverdeling langs een polylijn (gelijkmatig).
function pointAt(poly, t) {
  const segs = [];
  let total = 0;
  for (let i = 1; i < poly.length; i++) {
    const d = Math.hypot(poly[i][0] - poly[i - 1][0], poly[i][1] - poly[i - 1][1]);
    segs.push(d);
    total += d;
  }
  let target = t * total;
  for (let i = 0; i < segs.length; i++) {
    if (target <= segs[i] || i === segs.length - 1) {
      const f = segs[i] ? target / segs[i] : 0;
      return [poly[i][0] + (poly[i + 1][0] - poly[i][0]) * f, poly[i][1] + (poly[i + 1][1] - poly[i][1]) * f];
    }
    target -= segs[i];
  }
  return poly[0];
}
function along(poly, n) {
  const res = [];
  for (let i = 0; i < n; i++) res.push(pointAt(poly, n === 1 ? 0.5 : i / (n - 1)));
  return res;
}

// Posities afgestemd op de top-down render (chalet boven-midden, pad naar beneden, parkeren rechts).
const GARDEN = [[150, 250], [150, 840], [320, 935], [560, 915], [775, 840], [885, 560], [885, 210]];
const PATH = [[500, 418], [478, 560], [458, 705], [440, 850], [424, 965]];
const WALL = [[446, 372], [558, 372]];
const PARK = [[640, 560], [770, 560]];

function buildPoints(counts, parkeer) {
  const pts = [];
  let id = 0;
  let spots = counts.grondspot || 0;
  let parkSpots = parkeer ? Math.min(2, spots) : 0;
  along(GARDEN, spots - parkSpots).forEach(([x, y]) => pts.push({ id: id++, x, y, key: 'grondspot', r: 9 }));
  if (parkSpots) along(PARK, parkSpots).forEach(([x, y]) => pts.push({ id: id++, x, y, key: 'grondspot', r: 9 }));
  along(PATH, counts.padlamp || 0).forEach(([x, y], i) => pts.push({ id: id++, x: x + (i % 2 ? 30 : -30), y, key: 'padlamp', r: 10, isPath: true }));
  along(WALL, counts.wandlamp || 0).forEach(([x, y]) => pts.push({ id: id++, x, y, key: 'wandlamp', r: 11 }));
  if (counts.bewegingssensor) pts.push({ id: id++, x: 512, y: 635, key: 'bewegingssensor', r: 10, sensor: true, isPath: true });
  if (counts.lichtsensor) pts.push({ id: id++, x: 520, y: 250, key: 'lichtsensor', r: 10, sensor: true });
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
