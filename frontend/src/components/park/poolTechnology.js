import { constrainPosition, parkId } from './parkData';

export const TECHNOLOGY_LOCATIONS={integrated:'Bij zwembad · bestaande vaste opstelling',poolside:'Bij het zwembad',beside_home:'Naast chalet / woning',inside_home:'In chalet / woning'};
export const getPoolUnit=(p,id)=>p.elements.find(e=>e.pool_parent_id===id);
export const poolConnections=p=>p.elements.filter(e=>e.pool_parent_id).flatMap(unit=>{const pool=p.elements.find(e=>e.id===unit.pool_parent_id);return pool?[{pool,unit}]:[];});
const rotated=(x,y,r)=>{const a=r*Math.PI/180;return {x:x*Math.cos(a)-y*Math.sin(a),y:x*Math.sin(a)+y*Math.cos(a)};};
const center=(e,p)=>({x:e.x*p.scale_m_per_px+e.w_m/2,y:e.y*p.scale_m_per_px+e.h_m/2});
const atCenter=(e,c,p)=>({...e,x:(c.x-e.w_m/2)/p.scale_m_per_px,y:(c.y-e.h_m/2)/p.scale_m_per_px});
const bounds=(e,p)=>{const c=center(e,p),a=(e.rotation||0)*Math.PI/180,w=(Math.abs(Math.cos(a))*e.w_m+Math.abs(Math.sin(a))*e.h_m)/2,h=(Math.abs(Math.sin(a))*e.w_m+Math.abs(Math.cos(a))*e.h_m)/2;return{x:c.x-w,y:c.y-h,w:w*2,h:h*2};};
const near=(unit,home,p)=>{
  const b=bounds(home,p),c=center(home,p);
  for(const gap of [.6,2,4,7])for(const point of [{x:b.x+b.w+gap+unit.w_m/2,y:c.y},{x:b.x-gap-unit.w_m/2,y:c.y},{x:c.x,y:b.y+b.h+gap+unit.h_m/2},{x:c.x,y:b.y-gap-unit.h_m/2}]){
    let candidate=atCenter({...unit,rotation:0},point,p);candidate={...candidate,...constrainPosition(candidate,candidate.x,candidate.y,p)};
    const a=bounds(candidate,p),occupied=[...p.elements.filter(e=>e.id!==unit.id&&e.id!==home.id),home];
    if(!occupied.some(e=>{const b=bounds(e,p);return a.x<b.x+b.w+.05&&a.x+a.w+.05>b.x&&a.y<b.y+b.h+.05&&a.y+a.h+.05>b.y;}))return candidate;
  }
  throw new Error('Geen vrije plek voor de techniek gevonden. Maak ruimte naast het bad of gebouw.');
};
const makeUnit=(pool,p,c)=>atCenter({id:parkId(),type_key:'tvr_pool_technology',label:`TVR techniek · ${pool.pool.basin_length_m} × ${pool.pool.basin_width_m} m`,categorie:'techniek',role:'pool_technology',leverancier:'Partner TVR',pool_parent_id:pool.id,anchor_home_id:'',w_m:1.6,h_m:1.4,height_m:1.35,rotation:pool.rotation||0,color:'#377f8e',model_glb:'/park/models/tvr-technology.glb',finish:'natural',locked:false,catalog_id:'tvr:pool-technology',catalog_version:2,dimension_status:'indicative',asset_origin:'concept',pricing_status:'included',linked_pitch_ids:[],spec_note:'Inbegrepen bij het gekoppelde TVR-bad. Leidingen, bereikbaarheid, ventilatie, geluid en onderhoudsruimte door TVR laten beoordelen.'},c,p);

export const splitPool=(p,original,placement='poolside')=>{
  const c=center(original,p),offset=rotated(-.8,0,original.rotation||0);
  const pool=atCenter({...original,catalog_version:2,w_m:original.pool.basin_length_m+.6,height_m:.865,model_glb:`/park/models/tvr-basin-${original.pool.basin_length_m}x${original.pool.basin_width_m}.glb`,pool:{...original.pool,technology_placement:placement}}, {x:c.x+offset.x,y:c.y+offset.y},p);
  const techOffset=rotated(original.pool.basin_length_m/2+.3,0,original.rotation||0);
  const unit=makeUnit(pool,p,{x:c.x+techOffset.x,y:c.y+techOffset.y});
  return {pool,unit};
};
export const addPoolPackage=(p,original)=>{
  const {pool,unit}=splitPool(p,original);
  return [pool,near(unit,pool,p)];
};
export const locatePoolTechnology=(p,poolId,placement,homeId)=>{
  let pool=p.elements.find(e=>e.id===poolId),unit=getPoolUnit(p,poolId);
  if(!pool?.pool)return p;
  if(pool.locked||unit?.locked)throw new Error('Ontgrendel eerst het bad en de techniekunit.');
  const wasIntegrated=!pool.pool.technology_placement||pool.pool.technology_placement==='integrated';
  if(wasIntegrated){({pool,unit}=splitPool(p,pool,placement));}
  const previous=pool.pool.technology_placement;
  pool={...pool,pool:{...pool.pool,technology_placement:placement}};
  const targetId=homeId!==undefined?homeId:placement==='poolside'?'':unit.anchor_home_id;
  const home=p.elements.find(e=>e.id===targetId);
  let current={...p,elements:p.elements.filter(e=>e.id!==pool.id&&e.id!==unit.id).concat(pool)};
  if(home&&['inside_home','beside_home'].includes(placement)){
    if(home.categorie!=='gebouw')throw new Error('Selecteer een chalet, woning of ander gebouw.');
    if(placement==='inside_home'){
      if(home.w_m<unit.w_m||home.h_m<unit.h_m)throw new Error('Dit gebouw is kleiner dan de conceptreservering van de techniek.');
      unit=atCenter({...unit,rotation:home.rotation||0},center(home,p),p);
    }else unit=near(unit,home,current);
    unit={...unit,anchor_home_id:home.id};
  }else{
    unit={...unit,anchor_home_id:''};
    if(placement==='poolside'&&!wasIntegrated&&previous!=='poolside')unit=near(unit,pool,current);
  }
  return {...current,elements:[...current.elements,unit]};
};
export const decoratePoolProject=p=>({...p,elements:p.elements.map(e=>{
  if(!e.pool_parent_id)return e;
  const pool=p.elements.find(i=>i.id===e.pool_parent_id),home=p.elements.find(i=>i.id===e.anchor_home_id),inside=pool?.pool?.technology_placement==='inside_home';
  return {...e,interior_marker:inside,marker_elevation_m:inside?(home?.height_m||0)+.25:0};
})});
export const followPoolTechnology=(p,elements,id,patch)=>{
  const previous=p.elements.find(e=>e.id===id),next=elements.find(e=>e.id===id),moved=['x','y','rotation'].some(k=>patch[k]!==undefined);
  if(!previous||!next||!moved)return elements;
  if(previous.pool_parent_id)return elements.map(e=>e.id===id&&('x' in patch||'y' in patch)?{...e,anchor_home_id:''}:e);
  const a=center(previous,p),b=center(next,p),angle=(next.rotation||0)-(previous.rotation||0);
  return elements.map(e=>{if(e.anchor_home_id!==id)return e;const c=center(e,p),r=rotated(c.x-a.x,c.y-a.y,angle);return atCenter({...e,rotation:((e.rotation||0)+angle+360)%360},{x:b.x+r.x,y:b.y+r.y},p);});
};
export const duplicatePoolPackage=(p,original,copy)=>{
  const unit=getPoolUnit(p,original.id);if(!unit)return [copy];
  const next={...unit,id:parkId(),pool_parent_id:copy.id,locked:false};
  if(!unit.anchor_home_id){next.x+=copy.x-original.x;next.y+=copy.y-original.y;Object.assign(next,constrainPosition(next,next.x,next.y,p));}
  return [copy,next];
};