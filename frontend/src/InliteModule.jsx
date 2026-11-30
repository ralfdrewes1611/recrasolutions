import React, { useMemo, useState, useCallback, useEffect } from 'react';
import {
  ArrowLeft, Lightbulb, Route, Home, Wifi, Footprints, Sun, Leaf, Sparkles,
  Download, MessageCircle, Car, Gauge, Moon, Snowflake, UserCheck, Check, Info, Zap, X, Upload, Map,
} from 'lucide-react';
import { toast } from 'sonner';
import config from './config/inlite.config.json';
import { computePlan, savingsPct, euro } from './inlite/inliteCalc';
import InliteService from './inlite/InliteService';
import InlitePlan, { buildPoints, VB } from './inlite/InlitePlan';

const PRODUCT_ICON = { spot: Lightbulb, path: Route, wall: Home, hub: Wifi, motion: Footprints, light: Sun };
const SCENARIO_ICON = { welcome: UserCheck, occupancy: Moon, motion: Footprints, season: Snowflake };

const Switch = ({ checked, onChange, testId, label }) => (
  <button type="button" role="switch" aria-checked={checked} aria-label={label} data-testid={testId}
    onClick={() => onChange(!checked)}
    className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors duration-300 ${checked ? 'bg-[#70C26C]' : 'bg-[#cfcabb]'}`}>
    <span className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform duration-300 ${checked ? 'translate-x-5' : 'translate-x-0.5'}`} />
  </button>
);

const Field = ({ label, children, hint }) => (
  <label className="block">
    <span className="text-xs font-semibold text-[#244628]/70 uppercase tracking-wide">{label}</span>
    <div className="mt-1.5">{children}</div>
    {hint && <span className="text-[11px] text-[#244628]/45 mt-1 block">{hint}</span>}
  </label>
);

const inputCls = 'w-full rounded-xl border border-[#dcd7c8] bg-white/80 px-3 py-2 text-sm text-[#244628] focus:outline-none focus:ring-2 focus:ring-[#70C26C]/40 focus:border-[#70C26C]';

export default function InliteModule({ onBack }) {
  const [level, setLevel] = useState('comfort');
  const [acc, setAcc] = useState({ aantal: 8, tuin: 'M', parkeer: true, padMeters: 6 });
  const [park, setPark] = useState({ centralePadMeters: 0, parkeerterreinPlekken: 0 });
  const [beplanting, setBeplanting] = useState({ aan: config.beplanting.standaardAan, pakket: config.beplanting.order[0] });
  const [scenarios, setScenarios] = useState({ gastAankomst: false, bezettingLichtsensor: false, beweging: false, seizoensthema: false });
  const [env, setEnv] = useState({ bezet: true, bewegingActief: false });
  const [nightLevel, setNightLevel] = useState(0.5);
  const [lightbox, setLightbox] = useState(null);
  const [planMode, setPlanMode] = useState('voorbeeld');
  const [customBg, setCustomBg] = useState(null);
  const [customPos, setCustomPos] = useState(() => { try { return JSON.parse(localStorage.getItem('inlite_custom_pos') || '{}'); } catch { return {}; } });
  useEffect(() => { try { localStorage.setItem('inlite_custom_pos', JSON.stringify(customPos)); } catch { /* quota */ } }, [customPos]);
  const onUpload = (e) => { const f = e.target.files?.[0]; if (!f) return; const r = new FileReader(); r.onload = () => setCustomBg(r.result); r.readAsDataURL(f); };
  const [hub, setHub] = useState(null);

  const plan = useMemo(() => computePlan({ level, acc, park, beplanting }), [level, acc, park, beplanting]);
  const savings = savingsPct(scenarios);

  const activeColor = scenarios.seizoensthema ? config.scenarios.seizoensthema.kleur
    : scenarios.gastAankomst ? config.scenarios.gastAankomst.kleur : '#ffd9a0';
  const scenarioState = { ...scenarios, bezet: env.bezet, bewegingActief: env.bewegingActief, schemering: nightLevel > 0.4, nightLevel, baseColor: activeColor };

  const syncHub = useCallback(async (next) => {
    const active = config.scenarios.order.find((id) => next[id]) || 'none';
    await InliteService.setScene(active);
    if (active !== 'none') await InliteService.setColor(config.scenarios[active].kleur);
    setHub(await InliteService.getHubStatus());
  }, []);

  const toggleScenario = (id) => {
    setScenarios((s) => {
      const next = { ...s, [id]: !s[id] };
      syncHub(next);
      return next;
    });
  };

  const updateAcc = (patch) => setAcc((a) => ({ ...a, ...patch }));

  const downloadPlan = () => {
    const rows = plan.kavel.items.map((it) => `<tr><td>${it.naam}</td><td style="text-align:center">${it.qty}</td><td style="text-align:right">${euro(it.subtotaal)}</td></tr>`).join('');
    const infraRows = plan.infra.heeft ? plan.infra.items.map((it) => `<tr><td>${it.naam}</td><td style="text-align:center">${it.qty}</td><td style="text-align:right">${euro(it.subtotaal)}</td></tr>`).join('') : '';
    const chosen = config.scenarios.order.filter((id) => scenarios[id]).map((id) => config.scenarios[id].label).join(', ') || 'geen';
    const planImg = planMode === 'eigen' ? customBg : `${window.location.origin}/inlite/kavel-topdown-nocar.jpg`;
    const planPts = buildPoints(plan.kavel.counts, acc.parkeer).map((p) => (planMode === 'eigen' && customPos[p.id] ? { ...p, x: customPos[p.id].x, y: customPos[p.id].y } : p));
    const dots = planImg ? planPts.filter((p) => !p.sensor).map((p) => `<span style="position:absolute;left:${(p.x / VB * 100).toFixed(1)}%;top:${(p.y / VB * 100).toFixed(1)}%;width:12px;height:12px;transform:translate(-50%,-50%);border-radius:50%;background:#ffcf85;box-shadow:0 0 9px 3px rgba(255,200,120,.75);"></span>`).join('') : '';
    const planBlock = planImg ? `<h3>Verlichtingsplan (${planMode === 'eigen' ? 'eigen plattegrond' : 'voorbeeldkavel'})</h3><div style="position:relative;width:340px;height:340px;margin:6px 0 18px;border-radius:12px;overflow:hidden;background:#14201a;"><img src="${planImg}" style="width:340px;height:340px;object-fit:cover;display:block;"/>${dots}</div>` : '';
    const html = `<!doctype html><html lang="nl"><head><meta charset="utf-8"><title>in-lite verlichtingsplan</title>
      <style>body{font-family:-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;color:#1f2d20;margin:40px;}
      h1{font-size:22px;margin:0 0 2px} .sub{color:#6b7563;font-size:13px;margin-bottom:24px}
      table{width:100%;border-collapse:collapse;margin:10px 0 18px;font-size:13px}
      td,th{border-bottom:1px solid #e5e2d9;padding:7px 4px} th{text-align:left;color:#6b7563;font-weight:600}
      .tot{font-size:16px;font-weight:700} .box{background:#f6f4ec;border-radius:12px;padding:14px 18px;margin:10px 0}
      .dis{color:#8a6a2f;font-size:12px;margin-top:18px}</style></head><body>
      <h1>Buitenverlichting & tuin \u2014 in-lite (demo)</h1>
      <div class="sub">RECRA Connect \u00b7 indicatief verlichtingsplan</div>
      <div class="box"><b>Niveau:</b> ${config.levels[level].label} &nbsp;|&nbsp; <b>Accommodaties:</b> ${plan.aantal} &nbsp;|&nbsp; <b>Tuin:</b> ${config.tuinmaten[acc.tuin].label}${acc.parkeer ? ' + parkeerplek' : ''}</div>
      ${planBlock}
      <h3>Per accommodatie</h3>
      <table><thead><tr><th>Onderdeel</th><th style="text-align:center">Aantal</th><th style="text-align:right">Subtotaal</th></tr></thead><tbody>${rows}</tbody></table>
      <p>Producten: ${euro(plan.kavel.prijs.producten)} \u00b7 Installatie-indicatie: ${euro(plan.kavel.prijs.installatie)}${plan.kavel.beplanting ? ` \u00b7 Beplanting: ${euro(plan.kavel.beplanting)}` : ''}</p>
      <p class="tot">Per accommodatie: ${euro(plan.kavel.perKavelTotaal)}</p>
      ${plan.infra.heeft ? `<h3>Centrale terreininfrastructuur</h3><table><tbody>${infraRows}</tbody></table><p class="tot">Terrein: ${euro(plan.totaal.infraTotaal)}</p>` : ''}
      <div class="box"><div class="tot">Totaal park (indicatie): ${euro(plan.totaal.parkTotaal)}</div>
      <div>Gekozen scenario's: ${chosen} \u00b7 Geschatte besparing t.o.v. ${config.energie.baselineLabel}: ${savings}%</div></div>
      <div class="dis">${config.meta.priceDisclaimer}. ${config.meta.placeholderNote}</div>
      <script>window.onload=function(){setTimeout(function(){window.print();},250);};<\/script>
      </body></html>`;
    const url = URL.createObjectURL(new Blob([html], { type: 'text/html' }));
    window.open(url, '_blank');
    setTimeout(() => URL.revokeObjectURL(url), 60000);
    toast.success('Plan geopend \u2013 kies "Opslaan als PDF" in het printvenster');
  };

  const openContact = (href) => { window.open(href, '_blank'); };

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#fafaf8] via-[#f4f2ea] to-[#ece6da] text-[#244628]" data-testid="inlite-module">
      {/* Header */}
      <header className="sticky top-0 z-30 backdrop-blur-xl bg-white/55 border-b border-white/70">
        <div className="max-w-6xl mx-auto px-5 py-3.5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button onClick={onBack} data-testid="inlite-back"
              className="w-9 h-9 rounded-full flex items-center justify-center bg-white/80 border border-[#e3ddcd] hover:bg-white transition-colors shrink-0">
              <ArrowLeft size={17} />
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="w-7 h-7 rounded-lg bg-[#244628] flex items-center justify-center shrink-0"><Lightbulb size={15} className="text-[#e7c67d]" /></span>
                <h1 className="text-base sm:text-lg font-bold truncate" data-testid="inlite-title">{config.meta.moduleTitle}</h1>
              </div>
              <p className="text-[11px] text-[#244628]/55 truncate">{config.meta.moduleSubtitle}</p>
            </div>
          </div>
          <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#8a6a2f] bg-[#f3ead5] border border-[#e6d5ab] rounded-full px-3 py-1 shrink-0" data-testid="inlite-demo-badge">
            <span className="w-1.5 h-1.5 rounded-full bg-[#caa25a] animate-pulse" /> {config.meta.demoBadge}
          </span>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-5 py-10 space-y-12">
        {/* Intro */}
        <section className="max-w-3xl">
          <div className="inline-flex items-center gap-2 text-[11px] font-medium text-[#244628]/70 bg-white/70 border border-white rounded-full px-3 py-1 mb-4">
            <Sparkles size={12} className="text-[#caa25a]" /> {config.meta.placeholderNote}
          </div>
          <h2 className="text-3xl sm:text-4xl font-bold leading-tight mb-3">{config.meta.tagline}</h2>
          <p className="text-[#244628]/65 leading-relaxed">{config.meta.intro}</p>
        </section>

        {/* 1 · Configurator */}
        <section data-testid="inlite-configurator">
          <SectionTitle n="1" title="Verlichtingsplan" subtitle="Stel je representatieve kavel en terrein samen." />

          <div className="grid gap-3 sm:grid-cols-3 mb-6">
            {config.levels.order.map((id) => {
              const lvl = config.levels[id];
              const on = level === id;
              return (
                <button key={id} onClick={() => setLevel(id)} data-testid={`inlite-level-${id}`}
                  className={`text-left rounded-2xl p-4 border transition-all duration-300 ${on ? 'bg-[#244628] border-[#244628] text-white shadow-lg' : 'bg-white/70 border-[#e6e1d3] hover:border-[#70C26C]'}`}>
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="font-bold">{lvl.label}</span>
                    {lvl.smart && <span className={`text-[10px] px-2 py-0.5 rounded-full ${on ? 'bg-white/20' : 'bg-[#eaf4e8] text-[#2f7d2a]'}`}>smart</span>}
                  </div>
                  <p className={`text-xs leading-snug ${on ? 'text-white/70' : 'text-[#244628]/60'}`}>{lvl.beschrijving}</p>
                </button>
              );
            })}
          </div>

          <div className="grid gap-5 lg:grid-cols-2">
            <div className="rounded-2xl bg-white/70 border border-[#e6e1d3] p-5 space-y-4">
              <h4 className="text-sm font-bold flex items-center gap-2"><Home size={15} className="text-[#70C26C]" /> Per accommodatie</h4>
              <div className="grid grid-cols-2 gap-4">
                <Field label="Aantal accommodaties">
                  <input type="number" min="1" max="500" value={acc.aantal} data-testid="inlite-aantal"
                    onChange={(e) => updateAcc({ aantal: Math.max(1, Math.min(500, Number(e.target.value) || 1)) })} className={inputCls} />
                </Field>
                <Field label="Tuinmaat">
                  <select value={acc.tuin} onChange={(e) => updateAcc({ tuin: e.target.value })} className={inputCls} data-testid="inlite-tuin">
                    {config.tuinmaten.order.map((t) => <option key={t} value={t}>{config.tuinmaten[t].label} ({t})</option>)}
                  </select>
                </Field>
                <Field label="Pad naar voordeur (m)">
                  <input type="number" min="0" max="60" value={acc.padMeters} data-testid="inlite-pad"
                    onChange={(e) => updateAcc({ padMeters: Math.max(0, Math.min(60, Number(e.target.value) || 0)) })} className={inputCls} />
                </Field>
                <div className="flex items-center justify-between pt-6">
                  <span className="text-sm font-medium flex items-center gap-1.5"><Car size={15} className="text-[#70C26C]" /> Parkeerplek</span>
                  <Switch checked={acc.parkeer} onChange={(v) => updateAcc({ parkeer: v })} testId="inlite-parkeer" label="Parkeerplek" />
                </div>
              </div>
            </div>

            <div className="rounded-2xl bg-white/70 border border-[#e6e1d3] p-5 space-y-4">
              <h4 className="text-sm font-bold flex items-center gap-2"><Route size={15} className="text-[#70C26C]" /> Centraal terrein (optioneel)</h4>
              <div className="grid grid-cols-2 gap-4">
                <Field label="Centrale paden (m)" hint="Verlichting langs hoofdpaden">
                  <input type="number" min="0" max="5000" value={park.centralePadMeters} data-testid="inlite-centrale-pad"
                    onChange={(e) => setPark((p) => ({ ...p, centralePadMeters: Math.max(0, Number(e.target.value) || 0) }))} className={inputCls} />
                </Field>
                <Field label="Parkeerterrein (plekken)" hint="Centrale parkeerplaats">
                  <input type="number" min="0" max="2000" value={park.parkeerterreinPlekken} data-testid="inlite-parkeerterrein"
                    onChange={(e) => setPark((p) => ({ ...p, parkeerterreinPlekken: Math.max(0, Number(e.target.value) || 0) }))} className={inputCls} />
                </Field>
              </div>
              <p className="text-[11px] text-[#244628]/45 flex items-start gap-1.5"><Info size={13} className="mt-0.5 shrink-0" /> Elke accommodatie krijgt een eigen hub die tuin én parkeerplek verlicht. Centrale infrastructuur krijgt losse hub(s).</p>
            </div>
          </div>
        </section>

        {/* 2 · Plattegrond + Smart */}
        <section data-testid="inlite-smart">
          <SectionTitle n="2" title="Plattegrond & slimme besturing" subtitle="Bekijk je kavel en speel met de gesimuleerde in-lite-scenario's." />
          <div className="flex flex-wrap items-center gap-2 mb-4">
            <div className="inline-flex rounded-xl border border-[#e6e1d3] bg-white/70 p-1">
              <button onClick={() => setPlanMode('voorbeeld')} data-testid="inlite-mode-voorbeeld"
                className={`flex items-center gap-1.5 text-xs font-semibold rounded-lg px-3 py-1.5 transition ${planMode === 'voorbeeld' ? 'bg-[#244628] text-white' : 'text-[#244628]/70'}`}>
                <Map size={13} /> Voorbeeldkavel
              </button>
              <button onClick={() => setPlanMode('eigen')} data-testid="inlite-mode-eigen"
                className={`flex items-center gap-1.5 text-xs font-semibold rounded-lg px-3 py-1.5 transition ${planMode === 'eigen' ? 'bg-[#244628] text-white' : 'text-[#244628]/70'}`}>
                <Upload size={13} /> Eigen plattegrond
              </button>
            </div>
            {planMode === 'eigen' && (
              <>
                <label className="inline-flex items-center gap-2 text-xs font-semibold rounded-xl border border-[#e6e1d3] bg-white/70 px-3 py-2 cursor-pointer hover:border-[#70C26C]">
                  <Upload size={14} /> {customBg ? 'Andere afbeelding' : 'Kies afbeelding'}
                  <input type="file" accept="image/*" className="hidden" data-testid="inlite-upload" onChange={onUpload} />
                </label>
                <span className="text-[11px] text-[#244628]/55">Sleep de lampen; scènes &amp; animatie zijn alleen op de voorbeeldkavel.</span>
              </>
            )}
          </div>
          <div className="grid gap-6 lg:grid-cols-2">
            <div className="rounded-2xl bg-gradient-to-b from-[#1c2a1e] to-[#16211a] p-4 sm:p-6">
              <InlitePlan counts={plan.kavel.counts} scenarioState={scenarioState} config={config} aantal={plan.aantal} parkeer={acc.parkeer} mode={planMode} bgImage={customBg} positions={customPos} onPositionsChange={setCustomPos} />
            </div>

            <div className={`space-y-4 ${planMode === 'eigen' ? 'opacity-40 pointer-events-none select-none' : ''}`}>
              <div className="rounded-2xl bg-white/70 border border-[#e6e1d3] p-5">
                <div className="flex items-center justify-between mb-3">
                  <h4 className="text-sm font-bold">Scenario's</h4>
                  <span className="text-[11px] text-[#8a6a2f] bg-[#f3ead5] rounded-full px-2.5 py-0.5">{config.meta.demoBadge}</span>
                </div>
                <div className="space-y-2.5">
                  {config.scenarios.order.map((id) => {
                    const sc = config.scenarios[id];
                    const Icon = SCENARIO_ICON[sc.icon] || Sparkles;
                    return (
                      <div key={id} className="flex items-start justify-between gap-3 py-1.5">
                        <div className="flex items-start gap-2.5 min-w-0">
                          <span className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0 mt-0.5" style={{ background: `${sc.kleur}22`, color: sc.kleur }}><Icon size={15} /></span>
                          <div className="min-w-0">
                            <div className="text-sm font-medium flex items-center gap-2">{sc.label}{sc.besparingPct > 0 && <span className="text-[10px] text-[#2f7d2a] bg-[#eaf4e8] rounded-full px-1.5">−{sc.besparingPct}%</span>}</div>
                            <p className="text-[11px] text-[#244628]/55 leading-snug">{sc.beschrijving}</p>
                          </div>
                        </div>
                        <Switch checked={scenarios[id]} onChange={() => toggleScenario(id)} testId={`inlite-scenario-${id}`} label={sc.label} />
                      </div>
                    );
                  })}
                </div>

                {/* Demo-omgeving */}
                <div className="mt-4 pt-4 border-t border-[#ece7d9]">
                  <p className="text-[11px] font-semibold text-[#244628]/60 uppercase tracking-wide mb-2">Demo-omgeving</p>
                  <div className="mb-3">
                    <div className="flex items-center justify-between text-[11px] text-[#244628]/60 mb-1">
                      <span className="flex items-center gap-1"><Sun size={12} /> Dag</span>
                      <span className="flex items-center gap-1">Nacht <Moon size={12} /></span>
                    </div>
                    <input type="range" min="0" max="100" value={Math.round(nightLevel * 100)}
                      onChange={(e) => setNightLevel(Number(e.target.value) / 100)}
                      className="w-full accent-[#244628] cursor-pointer" data-testid="inlite-daynight" aria-label="Dag naar nacht" />
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Chip active={env.bezet} onClick={() => setEnv((e) => ({ ...e, bezet: !e.bezet }))} icon={UserCheck} label="Huisje bezet" testId="inlite-env-bezet" />
                    <Chip active={env.bewegingActief} onClick={() => setEnv((e) => ({ ...e, bewegingActief: !e.bewegingActief }))} icon={Footprints} label="Beweging op pad" testId="inlite-env-beweging" />
                  </div>
                </div>
              </div>

              {/* Besparing + hub */}
              <div className="rounded-2xl bg-[#244628] text-white p-5 flex items-center justify-between" data-testid="inlite-savings">
                <div>
                  <div className="flex items-center gap-2 text-white/70 text-xs mb-1"><Gauge size={14} /> Geschatte besparing</div>
                  <div className="text-3xl font-bold text-[#8fd98a]">{savings}%</div>
                  <div className="text-[11px] text-white/50 mt-0.5">t.o.v. {config.energie.baselineLabel}</div>
                </div>
                <div className="text-right text-[11px] text-white/60 max-w-[45%]">
                  <div className="inline-flex items-center gap-1.5 mb-1 text-[#8fd98a]"><Wifi size={13} /> Hub {hub?.online ? 'online' : 'gereed'}</div>
                  <div>Scène: {hub ? (hub.scene === 'none' ? '—' : (config.scenarios[hub.scene]?.label || hub.scene)) : '—'}</div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 3 · Beplanting */}
        <section data-testid="inlite-beplanting">
          <SectionTitle n="3" title="Beplantingsplan" subtitle="Optioneel een passend groenpakket per tuinmaat." />
          <div className="rounded-2xl bg-white/70 border border-[#e6e1d3] p-5">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium flex items-center gap-2"><Leaf size={16} className="text-[#70C26C]" /> {config.beplanting.label}</span>
              <Switch checked={beplanting.aan} onChange={(v) => setBeplanting((b) => ({ ...b, aan: v }))} testId="inlite-beplanting-toggle" label="Beplantingsplan" />
            </div>
            {beplanting.aan && (
              <div className="grid gap-3 sm:grid-cols-3 mt-4">
                {config.beplanting.order.map((id) => {
                  const pak = config.beplanting.pakketten[id];
                  const on = beplanting.pakket === id;
                  return (
                    <button key={id} onClick={() => setBeplanting((b) => ({ ...b, pakket: id }))} data-testid={`inlite-beplanting-${id}`}
                      className={`text-left rounded-xl p-4 border transition-all ${on ? 'border-[#70C26C] bg-[#eef6ec]' : 'border-[#e6e1d3] bg-white/60 hover:border-[#70C26C]/50'}`}>
                      <div className="flex items-center justify-between mb-1">
                        <span className="font-semibold text-sm">{pak.label}</span>
                        {on && <Check size={15} className="text-[#70C26C]" />}
                      </div>
                      <p className="text-[11px] text-[#244628]/60 leading-snug mb-2">{pak.omschrijving}</p>
                      <span className="text-sm font-bold">{euro(pak.prijs[acc.tuin])}</span>
                      <span className="text-[11px] text-[#244628]/45"> / tuin {acc.tuin}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </section>

        {/* 4 · Overzicht */}
        <section data-testid="inlite-overview">
          <SectionTitle n="4" title="Overzicht & indicatie" subtitle="Aantallen, indicatieprijs en volgende stap." />
          <div className="grid gap-6 lg:grid-cols-5">
            <div className="lg:col-span-3 rounded-2xl bg-white/70 border border-[#e6e1d3] p-5">
              <h4 className="text-sm font-bold mb-3">Per accommodatie ({config.levels[level].label})</h4>
              <table className="w-full text-sm">
                <tbody>
                  {plan.kavel.items.map((it) => {
                    const Icon = PRODUCT_ICON[it.icon] || Lightbulb;
                    return (
                      <tr key={it.key} className="border-b border-[#ece7d9] last:border-0" data-testid={`inlite-line-${it.key}`}>
                        <td className="py-2">
                          <div className="flex items-center gap-3">
                            {it.foto ? (
                              <button onClick={() => setLightbox(it)} data-testid={`inlite-foto-${it.key}`}
                                className="w-11 h-11 rounded-lg overflow-hidden border border-[#e6e1d3] bg-white shrink-0 hover:ring-2 hover:ring-[#70C26C]/50 transition">
                                <img src={it.foto} alt={it.naam} className="w-full h-full object-cover" />
                              </button>
                            ) : (
                              <span className="w-11 h-11 rounded-lg bg-[#eef6ec] flex items-center justify-center shrink-0"><Icon size={16} className="text-[#70C26C]" /></span>
                            )}
                            <span className="leading-snug">{it.naam}</span>
                          </div>
                        </td>
                        <td className="py-2 text-center text-[#244628]/60 w-16">×{it.qty}</td>
                        <td className="py-2 text-right font-medium w-24">{it.subtotaal ? euro(it.subtotaal) : 'inbegrepen'}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              <div className="mt-3 text-xs text-[#244628]/60 space-y-1">
                <div className="flex justify-between"><span>Producten</span><span>{euro(plan.kavel.prijs.producten)}</span></div>
                <div className="flex justify-between"><span>{config.installatie.label}</span><span>{euro(plan.kavel.prijs.installatie)}</span></div>
                {plan.kavel.beplanting > 0 && <div className="flex justify-between"><span>Beplanting ({config.beplanting.pakketten[beplanting.pakket].label})</span><span>{euro(plan.kavel.beplanting)}</span></div>}
                <div className="flex justify-between font-bold text-sm text-[#244628] pt-1 border-t border-[#ece7d9] mt-1"><span>Per accommodatie</span><span data-testid="inlite-per-kavel">{euro(plan.kavel.perKavelTotaal)}</span></div>
              </div>
              {plan.infra.heeft && (
                <div className="mt-4 pt-3 border-t border-[#ece7d9] text-xs text-[#244628]/60">
                  <div className="font-semibold text-[#244628] mb-1.5">Centraal terrein</div>
                  {plan.infra.items.map((it) => <div key={it.key} className="flex justify-between py-0.5"><span>{it.naam} ×{it.qty}</span><span>{euro(it.subtotaal)}</span></div>)}
                  <div className="flex justify-between"><span>Installatie-indicatie</span><span>{euro(plan.infra.prijs.installatie)}</span></div>
                </div>
              )}
            </div>

            <div className="lg:col-span-2 space-y-4">
              <div className="rounded-2xl bg-[#244628] text-white p-6">
                <div className="text-xs text-white/60 mb-1">Totaal park · {plan.aantal} accommodaties{plan.infra.heeft ? ' + terrein' : ''}</div>
                <div className="text-4xl font-bold mb-1" data-testid="inlite-park-total">{euro(plan.totaal.parkTotaal)}</div>
                <div className="text-xs text-white/55 space-y-0.5 mt-3">
                  <div className="flex justify-between"><span>Accommodaties ({plan.aantal}×)</span><span>{euro(plan.totaal.kavelsTotaal)}</span></div>
                  {plan.infra.heeft && <div className="flex justify-between"><span>Centraal terrein</span><span>{euro(plan.totaal.infraTotaal)}</span></div>}
                  <div className="flex justify-between text-[#8fd98a]"><span>Besparing scenario's</span><span>{savings}%</span></div>
                </div>
                <div className="mt-4 flex items-center gap-1.5 text-[11px] text-[#e7c67d] bg-white/5 rounded-lg px-3 py-2">
                  <Info size={13} className="shrink-0" /> {config.meta.priceDisclaimer}
                </div>
              </div>

              <button onClick={downloadPlan} data-testid="inlite-download"
                className="w-full flex items-center justify-center gap-2 rounded-xl bg-white border border-[#e6e1d3] py-3 font-semibold text-sm hover:border-[#70C26C] hover:shadow-sm transition-all">
                <Download size={16} /> Plan downloaden als PDF
              </button>
              <button onClick={() => openContact(config.contact.whatsapp)} data-testid="inlite-cta-whatsapp"
                className="w-full flex items-center justify-center gap-2 rounded-xl bg-[#70C26C] text-white py-3.5 font-semibold text-sm hover:bg-[#5fad5b] transition-colors shadow-sm">
                <MessageCircle size={17} /> {config.contact.ctaLabel}
              </button>
              <button onClick={() => openContact(config.contact.email)} data-testid="inlite-cta-email"
                className="w-full text-center text-xs text-[#244628]/55 hover:text-[#244628] underline underline-offset-2">
                of stuur een e-mail
              </button>
            </div>
          </div>
        </section>

        <footer className="pt-6 border-t border-[#e6e1d3] text-[11px] text-[#244628]/45 flex items-center gap-2">
          <Zap size={13} className="text-[#caa25a]" /> {config.meta.pricingBron} Besturing is een gesimuleerde in-lite-koppeling ({config.meta.demoBadge}).
        </footer>

        {lightbox && (
          <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-6" onClick={() => setLightbox(null)} data-testid="inlite-lightbox">
            <div className="bg-white rounded-2xl overflow-hidden max-w-md w-full shadow-2xl" onClick={(e) => e.stopPropagation()}>
              <img src={lightbox.foto} alt={lightbox.naam} className="w-full aspect-square object-cover bg-[#f1efe8]" />
              <div className="p-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="font-bold text-lg leading-snug">{lightbox.naam}</div>
                  <button onClick={() => setLightbox(null)} aria-label="Sluiten" className="w-8 h-8 rounded-full bg-[#f1efe8] hover:bg-[#e6e1d3] flex items-center justify-center shrink-0"><X size={16} /></button>
                </div>
                <p className="text-sm text-[#244628]/65 mt-2 leading-relaxed">{lightbox.omschrijving}</p>
                <div className="mt-3 flex items-center justify-between">
                  <span className="text-xs text-[#244628]/45">{lightbox.leverancier || 'in-lite'}</span>
                  <span className="font-bold text-[#8a6a2f]">{lightbox.prijs ? `vanaf € ${lightbox.prijs}` : 'inbegrepen'}</span>
                </div>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

const SectionTitle = ({ n, title, subtitle }) => (
  <div className="mb-5">
    <div className="flex items-center gap-3">
      <span className="w-7 h-7 rounded-full bg-[#eef6ec] text-[#2f7d2a] text-sm font-bold flex items-center justify-center">{n}</span>
      <h3 className="text-xl font-bold">{title}</h3>
    </div>
    {subtitle && <p className="text-sm text-[#244628]/55 mt-1 ml-10">{subtitle}</p>}
  </div>
);

const Chip = ({ active, onClick, icon: Icon, label, testId }) => (
  <button type="button" onClick={onClick} data-testid={testId}
    className={`inline-flex items-center gap-1.5 text-xs font-medium rounded-full px-3 py-1.5 border transition-colors ${active ? 'bg-[#244628] text-white border-[#244628]' : 'bg-white/70 text-[#244628]/70 border-[#e6e1d3] hover:border-[#70C26C]'}`}>
    <Icon size={13} /> {label}
  </button>
);
