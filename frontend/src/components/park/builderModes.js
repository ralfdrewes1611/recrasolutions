import { Building2, Cpu, Sofa, Trees, Waves, Tent, ShowerHead, Gamepad2, Car, Coffee, Package, Zap, MonitorSmartphone, RadioTower, Lightbulb } from 'lucide-react';
import { emptyPark, elementFromPalette } from './parkData';

export const BUILDER_MODES = {
  camping: { title:'Camping builder', name:'Mijn campingontwerp', example:'Camping Bosrand', tabs:[['plaatsen','Plaatsen',Tent],['sanitair','Sanitair',ShowerHead],['landschap','Terrein',Trees],['techniek','Techniek',Cpu],['laadinfra','Laadinfra',Zap],['kiosken','Kiosken',MonitorSmartphone],['sensoren','Sensoren',RadioTower],['verlichting','Verlichting',Lightbulb],['voorzieningen','Faciliteiten',Building2]] },
  chalet: { title:'Chalet buiteninrichter', name:'Mijn verblijfspark', example:'Lodges aan het water', tabs:[['verblijven','Verblijven',Building2],['buiteninrichting','Buiten',Sofa],['wellness','Wellness',Waves],['landschap','Terrein',Trees],['techniek','Techniek',Cpu],['laadinfra','Laadinfra',Zap],['kiosken','Kiosken',MonitorSmartphone],['sensoren','Sensoren',RadioTower],['verlichting','Verlichting',Lightbulb]] },
  fec: { title:'FEC builder', name:'Mijn FEC-ontwerp', example:'Future Play Club', tabs:[['interactief','Interactief',Gamepad2],['socialgaming','Social',Sofa],['karting','Karting',Car],['kiosken','Kiosken',MonitorSmartphone],['sensoren','Sensoren',RadioTower],['verlichting','Verlichting',Lightbulb],['horeca','Horeca',Coffee]] },
};
export const CUSTOM_TAB = ['eigen','Eigen',Package];
export const newBuilderProject = (mode,name) => ({...emptyPark(name||BUILDER_MODES[mode].name),builder_mode:mode,catalog_schema_version:2,custom_products:[],terrain_style:mode==='fec'?'indoor':'grass',canvas_w:mode==='fec'?1000:900,canvas_h:mode==='fec'?700:600,ceiling_height_m:5});
export const builderExample = (palette,mode) => {
  const p=newBuilderProject(mode,BUILDER_MODES[mode].example),catalog=Object.values(palette).flat();
  const add=(key,x,y,patch={})=>{const item=catalog.find(i=>i.key===key);if(!item)return null;const e={...elementFromPalette(item,p,{x:x*10,y:y*10}),...patch};p.elements.push(e);return e;};
  if(mode==='camping'){
    p.canvas_w=640;p.canvas_h=500;
    add('weg',32,25,{w_m:4,h_m:46,x:300,y:20});
    const a=add('camping_private',10,11),b=add('camper_private',23,11);
    add('sanitary_duo',16.5,11,{linked_pitch_ids:[a.id,b.id]});
    const places=[[41,10],[55,10],[41,25],[55,25]].map(([x,y])=>add('camping_luxury',x,y));
    add('sanitary_quad',48,17.5,{linked_pitch_ids:places.map(e=>e.id)});
    add('camping_basic',10,30);add('camper_basic',23,30);add('sanitary_common',13,42);add('receptie',42,42);
    [[3,3],[29,3],[61,3],[61,44],[24,45],[4,42],[61,33]].forEach(([x,y])=>add('boom',x,y));
  }else if(mode==='chalet'){
    p.canvas_w=640;p.canvas_h=440;
    add('weg',32,22,{w_m:4,h_m:40,x:300,y:20});add('chalet',12,10);add('lodge_kap',24,10);add('pod_compact',43,9);add('pod_family',55,9);add('glamping',12,31);add('lodge_premium',44,29);add('vijver',55,37);
    add('madino_lounge',12,17);add('madino_pergola',24,18);add('ticra_sauna',43,17);add('ticra_shower',47,17);add('hottub',53,19);
    [[3,3],[32,3],[61,3],[61,40],[25,39],[3,40]].forEach(([x,y])=>add('boom',x,y));
  }else{
    p.canvas_w=800;p.canvas_h=500;
    const find=word=>catalog.find(e=>e.label.toLowerCase().includes(word))?.key;
    add('fec-kart-m',28,18);add(find('battle square'),60,7);add('fec-time-floor',69,7);add('fec-time-laser',60,18);add('fec-f1-simulator',69,18);add(find('interactive shuffleboard'),60,30);add(find('shuffle showdown'),70,30);add(find('restaurant'),64,42);
  }
  return p;
};