/** Illustrative TVR package footprint: basin, sun shelf and schematic plant. Not manufacturer BIM. */
export const tvrPoolModels=({T,M,box,cyl,mesh,beam})=>{
  const deep=new T.MeshStandardMaterial({name:'Pool_deep_water',color:'#4d9cae',roughness:.2,metalness:.25});
  const shallow=new T.MeshStandardMaterial({name:'Pool_sun_shelf',color:'#a8d6d5',roughness:.3,metalness:.15});
  const tile=new T.MeshStandardMaterial({name:'Pool_edge',color:'#e8ece7',roughness:.65});
  const pump=new T.MeshStandardMaterial({name:'Pool_plant',color:'#4b6570',roughness:.45});
  const basin=(length,width)=>{
    // True horizontal basin dimensions; vertical section deliberately illustrative.
    box(length+.6,.08,width+.6,M.concrete,0,.04,0);
    for(const z of [-width/2-.15,width/2+.15])box(length+.6,.24,.3,tile,0,.18,z);
    for(const x of [-length/2-.15,length/2+.15])box(.3,.24,width,tile,x,.18,0);
    box(length,.03,width,deep,0,.195,0);
    const shelf=length*.22;
    box(shelf,.032,width-.04,shallow,-length/2+shelf/2,.198,0);
    // Shelf edge and step treads are a schematic layout, not prescribed dimensions.
    box(.05,.02,width-.04,M.white,-length/2+shelf,.23,0);
    for(let i=0;i<3;i++)box(.18,.006,width*.3,shallow,-length/2+shelf+.15+i*.2,.216,0);
    for(const z of [-width*.17,width*.17]){
      beam([-length/2-.17,.28,z],[-length/2-.17,.84,z],.025,M.steel);
      beam([-length/2-.17,.84,z],[-length/2+.48,.84,z],.025,M.steel);
      beam([-length/2+.48,.84,z],[-length/2+.48,.25,z],.025,M.steel);
    }
    // Tile joints, water highlights and inlet/skimmer indication.
    for(let x=-length/2;x<length/2;x+=.5)for(const z of [-width/2-.15,width/2+.15])box(.007,.003,.28,M.concrete,x,.302,z);
    for(let i=0;i<6;i++)box(length*.12,.002,.012,shallow,-length*.12+(i%3)*length*.17,.216,-width*.34+Math.floor(i/3)*width*.59);
    for(const x of [-length*.15,length*.25])box(.11,.065,.014,M.white,x,.245,-width/2+.01);
    box(.32,.08,.02,M.frame,length/2-.01,.26,0,Math.PI/2);
  };
  const technology=(tx,depth)=>{
    // Open-front technical cabinet; generic components only, no unconfirmed supplier bill of materials.
    box(1.6,.08,depth,M.concrete,tx,.04,0);
    box(1.42,1.1,.08,M.frame,tx,.66,-.59);
    for(const x of [tx-.68,tx+.68])box(.06,1.12,1.2,M.frame,x,.66,0);
    box(1.48,.08,1.24,M.frame,tx,1.31,0);
    cyl(.24,.48,pump,tx-.34,.39,0);
    mesh(new T.SphereGeometry(.24,20,12),pump,tx-.34,.61,0);
    box(.15,.12,.15,M.frame,tx-.34,.83,0);
    cyl(.1,.14,M.white,tx-.34,.93,.1,Math.PI/2);
    cyl(.07,.01,M.frame,tx-.34,.93,.18,Math.PI/2);
    cyl(.12,.35,pump,tx+.27,.23,.25,Math.PI/2);
    beam([tx+.26,.22,.05],[tx+.26,.66,.05],.035,M.steel);
    beam([tx+.26,.66,.05],[tx-.34,.66,.05],.035,M.steel);
    box(.4,.28,.09,M.white,tx+.25,.96,-.49);box(.25,.12,.01,deep,tx+.25,.99,-.435);
    for(const x of [tx+.17,tx+.33])cyl(.015,.015,M.red,x,.88,-.43,Math.PI/2);
  };
  return {...Object.fromEntries([[4,2],[6,3],[8,4]].flatMap(([l,w])=>[
    [`tvr-pool-${l}x${w}`,()=>{basin(l,w);technology(l/2+1.1,w+.6);}],
    [`tvr-basin-${l}x${w}`,()=>basin(l,w)],
  ])), 'tvr-technology':()=>technology(0,1.4)};
};