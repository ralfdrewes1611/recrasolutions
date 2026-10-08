import React from 'react';
import { Crosshair, Waves } from 'lucide-react';
import { getPoolUnit, TECHNOLOGY_LOCATIONS } from './poolTechnology';

export const PoolTechnologyControls=({pool,project,onLocation,onSelect,selectedId})=>{
  const placement=pool.pool.technology_placement||'integrated',unit=getPoolUnit(project,pool.id),locked=pool.locked||unit?.locked;
  const homes=project.elements.filter(e=>e.categorie==='gebouw'&&!e.pool&&!e.pool_parent_id);
  return <section className="pb-pool-location" data-testid="pb-pool-location">
    <h3>Locatie zwembadtechniek</h3>
    <label>Opstelling<select value={placement} disabled={locked} onChange={e=>onLocation(pool.id,e.target.value)} data-testid="pb-pool-tech-placement">
      {Object.entries(TECHNOLOGY_LOCATIONS).filter(([id])=>id!=='integrated'||placement==='integrated').map(([id,label])=><option key={id} value={id}>{label}</option>)}
    </select></label>
    {['beside_home','inside_home'].includes(placement)&&<label>Chalet / woning<select value={unit?.anchor_home_id||''} disabled={locked} onChange={e=>onLocation(pool.id,placement,e.target.value)} data-testid="pb-pool-tech-home"><option value="">Vrije locatie · geen gebouw gekoppeld</option>{homes.map((home,i)=><option key={home.id} value={home.id}>{`${i+1}. ${home.label}`}</option>)}</select></label>}
    <p data-testid="pb-pool-tech-included">Techniek inbegrepen in dit zwembadpakket. Leidingen en installatiekosten nog te bevestigen.</p>
    {placement==='integrated'?<p data-testid="pb-pool-tech-legacy">Bestaande vaste opstelling behouden. De techniek wordt pas losgemaakt wanneer je een andere opstelling kiest.</p>:<>
      {placement==='inside_home'&&<p data-testid="pb-pool-tech-indoor-note">Binnenplaatsing is een zichtbare locatiemarkering, geen uitgewerkte installatieruimte. Ventilatie, geluid, bereikbaarheid en onderhoud door TVR laten beoordelen.</p>}
      {['beside_home','inside_home'].includes(placement)&&!unit?.anchor_home_id&&<p role="status" data-testid="pb-pool-tech-unassigned">Nog geen chalet of woning gekoppeld; de getoonde locatie is vrij geplaatst.</p>}
      <p data-testid="pb-pool-tech-link-note">De stippellijn geeft de koppeling aan, niet het werkelijke leidingtracé.</p>
      {unit&&<div className="pb-pool-location-actions">{selectedId!==unit.id&&<button onClick={()=>onSelect(unit.id)} data-testid="pb-select-pool-technology"><Crosshair size={14}/>Techniek selecteren</button>}{selectedId!==pool.id&&<button onClick={()=>onSelect(pool.id)} data-testid="pb-select-parent-pool"><Waves size={14}/>Naar zwembad</button>}</div>}
    </>}
  </section>;
};

export const PoolTechnologyInspector=({element,project,onLocation,onSelect})=>{
  const pool=project.elements.find(e=>e.id===element.pool_parent_id);
  if(!pool)return null;
  return <section className="pb-pool-specs" data-testid="pb-pool-tech-inspector"><p data-testid="pb-pool-tech-parent">Onderdeel van {pool.label}</p><PoolTechnologyControls pool={pool} project={project} onLocation={onLocation} onSelect={onSelect} selectedId={element.id}/></section>;
};