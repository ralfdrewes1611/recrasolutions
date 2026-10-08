import React, { useEffect, useState } from 'react';
import axios from 'axios';
import ParkBuilder from '../../ParkBuilder';
import { newBuilderProject } from '../park/builderModes';
import { elementFromPalette } from '../park/parkData';

export const FecBuilderPanel=({project,items,occupancy,opex,width,height,pxPerM,cached,onClose})=>{
  const [initial,setInitial]=useState(null),[error,setError]=useState(false),[attempt,setAttempt]=useState(0);
  useEffect(()=>{let active=true;setError(false);axios.get(`${process.env.REACT_APP_BACKEND_URL}/api/park-builder/palette?mode=fec`).then(({data})=>{
    if(!active)return;const catalog=Object.values(data).flat(),p={...newBuilderProject('fec'),...cached,name:project.name,canvas_w:Math.round(width/pxPerM*10),canvas_h:Math.round(height/pxPerM*10),scale_m_per_px:.1,ceiling_height_m:project.ceiling_height_m,fec_context:{project,occupancy,opex}};
    p.elements=items.flatMap(it=>{const product=catalog.find(e=>e.fec_product_id===it.product_id);if(!product)return[];const old=cached?.elements.find(e=>e.id===it.uid),rot=it.rotation||0,swap=rot%180!==0;
      return [{...elementFromPalette(product,p),...old,id:it.uid,w_m:it.w_m,h_m:it.h_m,rotation:rot,x:(it.x/pxPerM+(swap?(it.h_m-it.w_m)/2:0))*10,y:(it.y/pxPerM+(swap?(it.w_m-it.h_m)/2:0))*10}];
    });
    p.elements.push(...(cached?.elements||[]).filter(e=>!e.fec_product_id));setInitial(p);
  }).catch(()=>{if(active)setError(true);});return()=>{active=false;};},[attempt,cached,height,items,occupancy,opex,project,pxPerM,width]);
  if(error)return <div className="p-6" role="alert" data-testid="fec-builder-load-error">FEC-bibliotheek niet beschikbaar.<button onClick={()=>setAttempt(v=>v+1)} data-testid="fec-builder-retry">Opnieuw proberen</button><button onClick={()=>onClose(null)} data-testid="fec-builder-error-close">Terug</button></div>;
  if(!initial)return <div className="p-6" role="status" data-testid="fec-builder-loading">FEC builder laden…</div>;
  return <ParkBuilder mode="fec" bron="fec" initialProject={initial} onBack={onClose}/>;
};

export const fecBuilderResult=(p,previous)=>{
  const wm=p.canvas_w*p.scale_m_per_px,dm=p.canvas_h*p.scale_m_per_px,ppm=20;
  const project={...previous,...p.fec_context?.project,name:p.name,total_area_m2:wm*dm,layout_width_m:wm,layout_depth_m:dm,ceiling_height_m:p.ceiling_height_m};
  // Zones have their own old pixel scale; retain them with the equivalent metric position.
  const old=p.fec_context?.project||previous,ow=old.layout_width_m?old.layout_width_m*20:Math.max(700,Math.sqrt(old.total_area_m2)*22),oh=old.layout_depth_m?old.layout_depth_m*20:Math.max(450,Math.sqrt(old.total_area_m2)*15),oldPpm=Math.sqrt(ow*oh/old.total_area_m2);
  project.zones=(old.zones||[]).map(z=>({...z,x:z.x/oldPpm*ppm,y:z.y/oldPpm*ppm,w:z.w/oldPpm*ppm,h:z.h/oldPpm*ppm}));
  const items=p.elements.filter(e=>e.fec_product_id).map(e=>{const swap=(e.rotation||0)%180!==0;return {uid:e.id,product_id:e.fec_product_id,w_m:e.w_m,h_m:e.h_m,rotation:e.rotation||0,x:(e.x*p.scale_m_per_px+(swap?(e.w_m-e.h_m)/2:0))*ppm,y:(e.y*p.scale_m_per_px+(swap?(e.h_m-e.w_m)/2:0))*ppm};});
  return {project,items};
};