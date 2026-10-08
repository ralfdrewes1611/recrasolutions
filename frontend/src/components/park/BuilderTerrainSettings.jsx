import React from 'react';
import { Package } from 'lucide-react';
import { Input } from '../ui/input';
import { toast } from 'sonner';

export const BuilderTerrainSettings=({project:p,setProject,mode,onProducts})=>{
  const resize=(key,value)=>{const meters=Number(value);if(!Number.isFinite(meters)||meters<5||meters>1000)return;const px=Math.round(meters/p.scale_m_per_px);if(px>16000)return;
    const next={...p,[key]:px};
    const outside=next.elements.some(e=>{const a=(e.rotation||0)*Math.PI/180,hw=(Math.abs(Math.cos(a))*e.w_m+Math.abs(Math.sin(a))*e.h_m)/2,hd=(Math.abs(Math.sin(a))*e.w_m+Math.abs(Math.cos(a))*e.h_m)/2,cx=e.x*p.scale_m_per_px+e.w_m/2,cy=e.y*p.scale_m_per_px+e.h_m/2;return cx-hw<-.01||cy-hd<-.01||cx+hw>next.canvas_w*p.scale_m_per_px+.01||cy+hd>next.canvas_h*p.scale_m_per_px+.01;});
    if(outside){toast.error('Verplaats eerst objecten die buiten deze afmetingen zouden vallen.');return;}setProject(next);
  };
  return <div className="pb-library-bottom"><button className="pb-manage-products" onClick={onProducts} data-testid="pb-manage-products"><Package size={14}/>Eigen leveranciersproducten</button><span data-testid="pb-terrain-dimensions">{(p.canvas_w*p.scale_m_per_px).toFixed(1)} × {(p.canvas_h*p.scale_m_per_px).toFixed(1)} m {mode==='fec'?'hal':'terrein'}</span>
    <div className="pb-number-pair">{[['canvas_w','Breedte'],['canvas_h','Diepte']].map(([key,label])=><label key={key}>{label} (m)<Input key={`${key}-${p.id}-${p[key]}`} type="number" min="5" max="1000" step=".1" defaultValue={+(p[key]*p.scale_m_per_px).toFixed(2)} onBlur={e=>{resize(key,e.target.value);e.target.value=+(p[key]*p.scale_m_per_px).toFixed(2);}} data-testid={`pb-terrain-${key}`}/></label>)}</div>
    <label>Schaal · m/px<Input type="number" min=".00001" max="10" step=".01" value={p.scale_m_per_px} onChange={e=>{const n=Number(e.target.value);if(n>0&&n<=10)setProject(v=>({...v,scale_m_per_px:n}));}} data-testid="pb-scale"/></label>
    {mode==='fec'?<label>Plafondhoogte (m)<Input type="number" min="1" max="30" step=".1" value={p.ceiling_height_m} onChange={e=>{const n=Number(e.target.value);if(n>=1&&n<=30)setProject(v=>({...v,ceiling_height_m:n}));}} data-testid="pb-ceiling-height"/></label>:<select aria-label="Terreinondergrond" value={p.terrain_style||'grass'} onChange={e=>setProject(v=>({...v,terrain_style:e.target.value}))} data-testid="pb-terrain-style"><option value="grass">Ondergrond · gras</option><option value="sand">Ondergrond · zand</option></select>}
    {p.base_image&&<label className="pb-check-label"><input type="checkbox" checked={p.show_base_plan!==false} onChange={e=>setProject(v=>({...v,show_base_plan:e.target.checked}))} data-testid="pb-show-base-plan"/>Eigen plan zichtbaar</label>}
  </div>;
};