import { Helper as DxfHelper } from 'dxf';
import dxfDenormalise from 'dxf/lib/denormalise';
import entityToPolyline from 'dxf/lib/entityToPolyline';
import applyTransforms from 'dxf/lib/applyTransforms';

export const drawDxfCanvas = (dxf,layers) => {
  const {bbox,disp}=dxf,canvas=document.createElement('canvas');
  canvas.width=Math.max(1,Math.round((bbox.maxX-bbox.minX)*disp));canvas.height=Math.max(1,Math.round((bbox.maxY-bbox.minY)*disp));
  const ctx=canvas.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.strokeStyle='#47654c';ctx.lineWidth=1;
  dxf.polylines.forEach(p=>{if(layers?.[p.layer||'0']===false)return;ctx.beginPath();p.vertices.forEach((v,i)=>{const x=(v[0]-bbox.minX)*disp,y=(bbox.maxY-v[1])*disp;i?ctx.lineTo(x,y):ctx.moveTo(x,y);});ctx.stroke();});
  return canvas.toDataURL('image/png');
};
export const readParkPlan = async file => {
  if(file.size>8*1024*1024)throw new Error('Kies een bestand van maximaal 8 MB.');
  if(/\.dxf$/i.test(file.name)) {
    const helper=new DxfHelper(await file.text()),entities=dxfDenormalise(helper.parsed);
    const polys=entities.map(e=>({layer:e.layer||'0',vertices:applyTransforms(entityToPolyline(e),e.transforms)})).filter(p=>p.vertices?.length>=2);
    if(!polys.length)throw new Error('Geen ondersteunde 2D-geometrie gevonden in deze DXF.');
    if(polys.reduce((n,p)=>n+p.vertices.length,0)>50000)throw new Error('Deze DXF bevat te veel geometrie. Exporteer alleen de benodigde terreinlagen.');
    let minX=Infinity,minY=Infinity,maxX=-Infinity,maxY=-Infinity;
    polys.forEach(p=>p.vertices.forEach(v=>{minX=Math.min(minX,v[0]);maxX=Math.max(maxX,v[0]);minY=Math.min(minY,v[1]);maxY=Math.max(maxY,v[1]);}));
    const w=maxX-minX,h=maxY-minY;if(!Number.isFinite(w+h)||w<=0||h<=0)throw new Error('De tekening heeft geen geldig terreinoppervlak.');
    const disp=1200/Math.max(w,h),dxf={bbox:{minX,minY,maxX,maxY},disp,polylines:polys},dxf_layers={};
    polys.forEach(p=>{dxf_layers[p.layer]=true;});
    const unit=helper.parsed.header?.$INSUNITS??helper.parsed.header?.insUnits;
    const meters=({4:.001,5:.01,6:1,1:.0254,2:.3048})[unit]||1;
    return {base_image:drawDxfCanvas(dxf,dxf_layers),canvas_w:Math.max(1,Math.round(w*disp)),canvas_h:Math.max(1,Math.round(h*disp)),scale_m_per_px:Math.max(.00001,meters/disp),dxf,dxf_layers,dxf_walls:true,dxf_wall_height:2.6,show_base_plan:true};
  }
  if(!/\.(png|jpe?g|webp)$/i.test(file.name))throw new Error('Kies een PNG, JPG, WebP of DXF.');
  const url=URL.createObjectURL(file);
  try {
    const img=new Image();img.src=url;await img.decode();
    const ratio=Math.min(1,1600/Math.max(img.naturalWidth,img.naturalHeight)),canvas=document.createElement('canvas');
    canvas.width=Math.max(1,Math.round(img.naturalWidth*ratio));canvas.height=Math.max(1,Math.round(img.naturalHeight*ratio));
    const ctx=canvas.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(img,0,0,canvas.width,canvas.height);
    return {base_image:canvas.toDataURL('image/jpeg',.88),canvas_w:canvas.width,canvas_h:canvas.height,dxf:null,dxf_layers:{},show_base_plan:true};
  } catch {throw new Error('Deze afbeelding kon niet worden gelezen. Je huidige plan is behouden.');}
  finally {URL.revokeObjectURL(url);}
};