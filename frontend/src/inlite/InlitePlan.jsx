import React, { useMemo, useState } from 'react';

const VB_W = 420;
const VB_H = 330;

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

const GARDEN = [[55, 150], [55, 288], [120, 306], [300, 306], [365, 288], [365, 150]];
const PAD = [[210, 134], [210, 306]];
const WALL = [[160, 122], [260, 122]];

function buildPoints(counts, parkeer) {
  const pts = [];
  let id = 0;
  along(GARDEN, counts.grondspot || 0).forEach(([x, y]) => pts.push({ id: id++, x, y, key: 'grondspot', r: 5.5 }));
  along(PAD, counts.padlamp || 0).forEach(([x, y], i) => pts.push({ id: id++, x: x + (i % 2 ? 17 : -17), y, key: 'padlamp', r: 6, isPath: true }));
  along(WALL, counts.wandlamp || 0).forEach(([x, y]) => pts.push({ id: id++, x, y, key: 'wandlamp', r: 6 }));
  if (counts.bewegingssensor) pts.push({ id: id++, x: 243, y: 172, key: 'bewegingssensor', r: 5, sensor: true, isPath: true });
  if (counts.lichtsensor) pts.push({ id: id++, x: 168, y: 58, key: 'lichtsensor', r: 5, sensor: true });
  return pts;
}

// Lichtsterkte (0..1) en kleur per punt op basis van actieve scenario's.
function styleFor(pt, s, cfg) {
  if (pt.sensor) return { on: 0, color: '#9ca3af', sensor: true };
  if (s.seizoensthema) return { on: 1, color: cfg.scenarios.seizoensthema.kleur };
  if (s.gastAankomst) return { on: 1, color: cfg.scenarios.gastAankomst.kleur };
  let on = 1;
  if (s.bezettingLichtsensor) on = s.bezet && s.schemering ? 1 : 0.05;
  if (s.beweging && pt.isPath) on = s.bewegingActief ? 1 : Math.max(on, 0.3);
  return { on, color: s.baseColor };
}

export default function InlitePlan({ counts, scenarioState, config, aantal, parkeer }) {
  const [hover, setHover] = useState(null);
  const points = useMemo(() => buildPoints(counts, parkeer), [counts, parkeer]);
  const pulse = scenarioState.gastAankomst && !scenarioState.seizoensthema;

  return (
    <div className="relative w-full" data-testid="inlite-plan">
      <style>{`@keyframes ilPulse{0%,100%{opacity:.25}50%{opacity:1}}@keyframes ilPulseCore{0%,100%{opacity:.5}50%{opacity:1}} .il-pulse{animation:ilPulse 1.4s ease-in-out infinite} .il-pulse-core{animation:ilPulseCore 1.4s ease-in-out infinite}`}</style>
      <svg viewBox={`0 0 ${VB_W} ${VB_H}`} className="w-full h-auto rounded-2xl" role="img"
        aria-label="Bovenaanzicht van één kavel met verlichtingspunten">
        <defs>
          <radialGradient id="il-tuin" cx="50%" cy="38%" r="75%">
            <stop offset="0%" stopColor="#eef4ea" />
            <stop offset="100%" stopColor="#dde7d6" />
          </radialGradient>
          <linearGradient id="il-chalet" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#8a6a46" />
            <stop offset="100%" stopColor="#6f5538" />
          </linearGradient>
        </defs>

        <rect x="8" y="8" width={VB_W - 16} height={VB_H - 16} rx="22" fill="url(#il-tuin)" stroke="#c7d3bd" />

        {/* parkeerplek */}
        {parkeer && (
          <g>
            <rect x="300" y="150" width="86" height="104" rx="8" fill="#d7dbcf" stroke="#b9c2a7" strokeDasharray="5 5" />
            <text x="343" y="206" textAnchor="middle" fontSize="11" fill="#6b7563">Parkeren</text>
          </g>
        )}

        {/* pad */}
        <path d="M194 134 L194 312 L226 312 L226 134 Z" fill="#e7e1d2" stroke="#cfc6b0" />

        {/* chalet */}
        <rect x="150" y="46" width="120" height="78" rx="6" fill="url(#il-chalet)" />
        <polygon points="144,46 276,46 260,30 160,30" fill="#5a4530" />
        <rect x="200" y="96" width="20" height="28" rx="2" fill="#2f2417" />
        <text x="210" y="76" textAnchor="middle" fontSize="12" fill="#f4ead9" fontWeight="600">Chalet</text>

        {/* lichtpunten */}
        {points.map((pt) => {
          const st = styleFor(pt, scenarioState, config);
          const opacity = st.sensor ? 0.9 : 0.14 + 0.86 * st.on;
          const haloR = pt.r * (st.sensor ? 1.6 : 2.2 + 1.6 * st.on);
          return (
            <g key={pt.id} onMouseEnter={() => setHover(pt)} onMouseLeave={() => setHover(null)}
              onClick={() => setHover((h) => (h && h.id === pt.id ? null : pt))} style={{ cursor: 'pointer' }}
              data-testid={`inlite-point-${pt.key}`}>
              {!st.sensor && <circle cx={pt.x} cy={pt.y} r={haloR} fill={st.color} opacity={0.22 * st.on}
                className={pulse && !st.sensor ? 'il-pulse' : undefined} style={pulse ? { animationDelay: `${(pt.id % 6) * 0.14}s` } : undefined} />}
              <circle cx={pt.x} cy={pt.y} r={pt.r} fill={st.sensor ? '#fff' : st.color} opacity={opacity}
                className={pulse && !st.sensor ? 'il-pulse-core' : undefined} style={pulse ? { animationDelay: `${(pt.id % 6) * 0.14}s` } : undefined}
                stroke={st.sensor ? '#6b7280' : '#00000022'} strokeWidth={st.sensor ? 1.4 : 0.6} />
              {st.sensor && <circle cx={pt.x} cy={pt.y} r={pt.r * 0.42} fill="#6b7280" />}
              <title>{config.products[pt.key].naam}</title>
            </g>
          );
        })}
      </svg>

      {hover && (
        <div className="absolute z-20 pointer-events-none px-3 py-2 rounded-xl bg-[#1c2a1e] text-white shadow-xl text-xs max-w-[220px]"
          style={{ left: `${(hover.x / VB_W) * 100}%`, top: `${(hover.y / VB_H) * 100}%`, transform: 'translate(-50%, calc(-100% - 10px))' }}
          data-testid="inlite-point-tooltip">
          <div className="font-semibold mb-0.5">{config.products[hover.key].naam}</div>
          <div className="text-white/70 leading-snug mb-1">{config.products[hover.key].omschrijving}</div>
          <div className="font-semibold text-[#e7c67d]">{config.products[hover.key].prijs ? `vanaf € ${config.products[hover.key].prijs}` : 'inbegrepen'}</div>
        </div>
      )}

      <p className="mt-2 text-[11px] text-center text-[#244628]/50">
        Schematisch bovenaanzicht van één kavel · beweeg over een lichtpunt voor product &amp; prijs · ×{aantal} in het park
      </p>
    </div>
  );
}
