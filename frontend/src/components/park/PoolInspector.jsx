import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { Input } from '../ui/input';
import { PoolTechnologyControls } from './PoolTechnologyControls';
import { getPoolUnit, TECHNOLOGY_LOCATIONS } from './poolTechnology';

export const poolQuoteSummary=(el,project)=>{
  const p=el.pool;if(!p)return '';
  const country={NL:'Nederland',DE:'Duitsland',BE:'België'}[p.country]||p.country;
  const unit=project&&getPoolUnit(project,el.id),home=project?.elements.find(e=>e.id===unit?.anchor_home_id);
  const location=`Techniek: ${TECHNOLOGY_LOCATIONS[p.technology_placement||'integrated']}${home?` bij ${home.label}`:''}${unit?`; locatie X ${(unit.x*project.scale_m_per_px).toFixed(2)}m / Y ${(unit.y*project.scale_m_per_px).toFixed(2)}m; rotatie ${unit.rotation||0}°`:''}; inbegrepen, geen tweede pakket; leidingen en installatie nog te bevestigen`;
  return `Bassin ${p.basin_length_m}×${p.basin_width_m} m; compleet incl. techniek (specificatie TVR nog bevestigen); ${location}; land ${country}${p.region?` / ${p.region}`:''}; waterdiepte ${p.water_depth_m} m (concept); zonneplatform ${p.sun_platform_depth_m==null?'nog te bepalen':`${Math.round(p.sun_platform_depth_m*100)} cm water (concept)`}; pakketprijs op aanvraag; ${p.country==='NL'?'Nederlandse referentie, geen landtoeslag vastgesteld':'eventuele landgebonden techniektoeslag op aanvraag'}; veiligheid/toezicht niet beoordeeld`;
};

export const PoolInspector=({element:el,project,onChange,onLocation,onSelect})=>{
  const [countries,setCountries]=useState(null),[error,setError]=useState(false),[attempt,setAttempt]=useState(0),[depthError,setDepthError]=useState('');
  const p=el.pool;
  useEffect(()=>{const ctrl=new AbortController();setError(false);axios.get(`${process.env.REACT_APP_BACKEND_URL}/api/park-builder/pool-country-profiles`,{signal:ctrl.signal}).then(r=>setCountries(r.data)).catch(e=>{if(!axios.isCancel(e))setError(true);});return()=>ctrl.abort();},[attempt]);
  if(!p)return null;
  const patch=change=>onChange(el.id,{pool:{...p,...change}}),profile=countries?.[p.country],region=profile?.regions.find(r=>r.value===p.region);
  const depth=(key,raw)=>{
    const value=raw===''?null:Number(raw)/100;
    if(value!==null&&!Number.isFinite(value)||key==='water_depth_m'&&(value===null||value<=0||value>3)||key==='sun_platform_depth_m'&&value!==null&&(value<=0||value>=p.water_depth_m)||key==='water_depth_m'&&p.sun_platform_depth_m!==null&&p.sun_platform_depth_m>=value){setDepthError('Vul een geldige ontwerpdiepte in; het platform moet ondieper zijn dan het hoofdbad.');return false;}
    setDepthError('');if(p[key]!==value)patch({[key]:value});return true;
  };
  const sources=[...(profile?.sources||[]),...(region?[{label:`Regels ${region.label}`,url:region.url}]:[])];
  return <section className="pb-pool-specs" data-testid="pb-pool-specs"><h3>TVR · compleet inclusief techniek</h3>
    <p className="pb-pool-basin" data-testid="pb-pool-basin-size">Bassin {p.basin_length_m} × {p.basin_width_m} m</p>
    <p data-testid="pb-pool-footprint">Conceptreservering {(!p.technology_placement||p.technology_placement==='integrated')?'incl. rand en techniek':'bassin incl. rand; techniek apart'}: {el.w_m} × {el.h_m} m. Vrije veiligheidsruimte nog bepalen.</p>
    <PoolTechnologyControls pool={el} project={project} onLocation={onLocation} onSelect={onSelect} selectedId={el.id}/>
    <div className="pb-pool-warning" role="note" data-testid="pb-pool-safety-warning"><strong>Veiligheid en toezicht nog te beoordelen</strong>Diepte en techniek geven geen automatische toestemming voor gebruik zonder toezicht. Laat ontwerp en exploitatie lokaal toetsen.</div>
    <label>Land van plaatsing<select value={p.country} disabled={el.locked} onChange={e=>patch({country:e.target.value,region:''})} data-testid="pb-pool-country"><option value="NL">Nederland · uitgangspunt</option><option value="DE">Duitsland</option><option value="BE">België</option></select></label>
    {p.country==='BE'?<label>Gewest<select value={p.region} disabled={el.locked} onChange={e=>patch({region:e.target.value})} data-testid="pb-pool-region"><option value="">Nog te bepalen</option>{(profile?.regions||[]).map(r=><option key={r.value} value={r.value}>{r.label}</option>)}</select></label>:<label>{p.country==='DE'?'Bundesland':'Provincie'}<Input value={p.region} disabled={el.locked} maxLength={80} placeholder="Nog te bepalen" onChange={e=>patch({region:e.target.value})} data-testid="pb-pool-region"/></label>}
    <p data-testid="pb-pool-country-guidance">{profile?.summary||'Landvoorwaarden laden…'}</p>{region&&<p data-testid="pb-pool-region-guidance">{region.summary}</p>}
    {error&&<div role="alert" data-testid="pb-pool-guidance-error">Landvoorwaarden niet beschikbaar. Lokale toetsing blijft nodig.<button onClick={()=>setAttempt(v=>v+1)} data-testid="pb-pool-guidance-retry">Opnieuw laden</button></div>}
    <div className="pb-pool-pricing" data-testid="pb-pool-pricing"><dl><dt>Pakketprijs</dt><dd data-testid="pb-pool-base-price">Op aanvraag</dd><dt>Techniek</dt><dd data-testid="pb-pool-technology">Inbegrepen*</dd><dt>{p.country==='NL'?'Landbasis':'Eventuele techniektoeslag'}</dt><dd data-testid="pb-pool-surcharge">{p.country==='NL'?'Nederland · referentie':'Op aanvraag'}</dd><dt>Totaal</dt><dd data-testid="pb-pool-total">Nog niet berekend</dd></dl><p>*Samenstelling, capaciteit en aanleg/aansluitingen door TVR te bevestigen. Een extra techniekprijs is niet automatisch verschuldigd en vervangt geen veiligheids- of toezichtmaatregelen.</p></div>
    <label>Waterdiepte hoofdbad (cm) · concept<Input key={`water-${p.water_depth_m}`} type="number" min="1" max="300" step="1" disabled={el.locked} defaultValue={Math.round(p.water_depth_m*100)} onBlur={e=>{if(!depth('water_depth_m',e.target.value))e.target.value=Math.round(p.water_depth_m*100);}} data-testid="pb-pool-water-depth"/></label>
    <label>Water boven zonneplatform (cm) · concept<Input key={`shelf-${p.sun_platform_depth_m}`} type="number" min="1" max={Math.ceil(p.water_depth_m*100)-1} step="1" disabled={el.locked} placeholder="Nog te bepalen" defaultValue={p.sun_platform_depth_m==null?'':Math.round(p.sun_platform_depth_m*100)} onBlur={e=>{if(!depth('sun_platform_depth_m',e.target.value))e.target.value=p.sun_platform_depth_m==null?'':Math.round(p.sun_platform_depth_m*100);}} data-testid="pb-pool-platform-depth"/></label>
    {depthError&&<p role="alert" data-testid="pb-pool-depth-error">{depthError}</p>}
    <p data-testid="pb-pool-depth-note">De ingevulde dieptes zijn ontwerpaannames, geen wettelijke veiligheidsgrenzen. De 3D-doorsnede en het zonneplatform zijn schematisch; exacte uitvoering nog te bevestigen.</p>
    <details data-testid="pb-pool-sources"><summary data-testid="pb-pool-sources-toggle">Regelgeving en bronnen</summary>{sources.map((s,i)=><a key={s.url} href={s.url} target="_blank" rel="noreferrer" data-testid={`pb-pool-source-${i}`}>{s.label} ↗</a>)}<p>Geen certificering of juridisch advies. Laat de actuele locatie- en gebruikseisen toetsen door een zwembadveiligheidsdeskundige en de bevoegde instantie.</p></details>
  </section>;
};