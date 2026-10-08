import React from 'react';

export const SanitaryLinks = ({element,project,onChange}) => {
  const links=element.linked_pitch_ids||[],pitches=project.elements.filter(e=>e.role==='pitch');
  const assigned=project.elements.find(e=>(e.linked_pitch_ids||[]).includes(element.id));
  if(element.role==='pitch')return <section className="pb-relations" data-testid="pb-pitch-sanitary"><h3>Sanitair bij deze plaats</h3><p data-testid="pb-pitch-assignment">{assigned?assigned.label:element.pitch_tier==='basic'?'Algemeen sanitair':'Nog geen privéunit gekoppeld'}</p></section>;
  if(element.role!=='sanitary')return null;
  return <section className="pb-relations" data-testid="pb-sanitary-links"><h3>Gekoppelde plaatsen</h3>
    {element.type_key==='sanitary_quad'&&<label>4-unit voor<select value={element.sanitary_capacity} disabled={element.locked} onChange={e=>onChange(element.id,{sanitary_capacity:Number(e.target.value),linked_pitch_ids:links.slice(0,Number(e.target.value))})} data-testid="pb-quad-capacity"><option value="2">2 plaatsen · 2 ruimtes per plaats</option><option value="4">4 plaatsen · 1 ruimte per plaats</option></select></label>}
    <p data-testid="pb-sanitary-capacity">{links.length} / {element.sanitary_capacity} plaatsen gekoppeld</p>
    {!pitches.length&&<p data-testid="pb-no-pitches">Nog geen standplaatsen in dit plan.</p>}
    {pitches.map((p,i)=>{const other=project.elements.find(e=>e.id!==element.id&&(e.linked_pitch_ids||[]).includes(p.id));return <label key={p.id}><input type="checkbox" checked={links.includes(p.id)} disabled={element.locked||!!other||(!links.includes(p.id)&&links.length>=element.sanitary_capacity)} onChange={e=>onChange(element.id,{linked_pitch_ids:e.target.checked?[...links,p.id]:links.filter(id=>id!==p.id)})} data-testid={`pb-link-pitch-${p.id}`}/><span>{i+1}. {p.label}{other?' · reeds gekoppeld':''}</span></label>;})}
  </section>;
};

export const sanitaryConnections = project => project.elements.flatMap(unit=>(unit.linked_pitch_ids||[]).flatMap(id=>{const pitch=project.elements.find(e=>e.id===id);return pitch?[{unit,pitch}]:[];}));