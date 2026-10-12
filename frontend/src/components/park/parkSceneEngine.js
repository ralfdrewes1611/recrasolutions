import * as T from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { TransformControls } from 'three/examples/jsm/controls/TransformControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { makeParkModel, disposeParkObject } from './parkModels';
import { buildParkGround, disposeGround } from './parkGround';
import { constrainPosition, elementFromPalette, modelUrl } from './parkData';
import { buildSanitaryLines } from './parkLinks';

export const createParkScene = (mount, callbacks) => {
  const scene = new T.Scene(); scene.background = new T.Color('#edf0e9');
  const renderer = new T.WebGLRenderer({ antialias:true, preserveDrawingBuffer:true, alpha:false });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.6)); renderer.shadowMap.enabled=true; renderer.shadowMap.type=T.PCFSoftShadowMap;
  renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;
  renderer.domElement.setAttribute('data-testid','pb-webgl-canvas');renderer.domElement.setAttribute('aria-label','Interactief 3D-parkontwerp');renderer.domElement.tabIndex=0;
  mount.appendChild(renderer.domElement);
  const camera = new T.PerspectiveCamera(40,1,.1,4000);
  const orbit = new OrbitControls(camera,renderer.domElement); orbit.enableDamping=true;orbit.dampingFactor=.09;orbit.maxPolarAngle=Math.PI/2-.015;orbit.minDistance=2;
  const environment = new RoomEnvironment(), pmrem = new T.PMREMGenerator(renderer), env = pmrem.fromScene(environment,.04);
  scene.environment=env.texture; environment.dispose();pmrem.dispose();
  scene.add(new T.HemisphereLight('#f5f8ee','#979f80',1.25));
  const sun = new T.DirectionalLight('#fff6df',3);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.normalBias=.04;sun.shadow.bias=-.0001;scene.add(sun);scene.add(sun.target);
  const gizmo = new TransformControls(camera,renderer.domElement);gizmo.setSize(.7);scene.add(gizmo.getHelper ? gizmo.getHelper() : gizmo);
  gizmo.addEventListener('dragging-changed', e => { orbit.enabled=!e.value; if(!e.value) commit(gizmo.object); });
  const ray = new T.Raycaster(), pointer = new T.Vector2(), plane = new T.Plane(new T.Vector3(0,1,0),0), point = new T.Vector3();
  const groups = new Map(); let project=null, ground=null, groundSig='', selected=null, tool='select', pending=null, ghost=null, alive=true, frame=0, raf;
  let drag=null, presentation=false, showGrid=false, autoRotate=false, tween=null, bounds=null, ghostVersion=0, links=null, ledAnim=false, ledMats=[], tour=null;
  const dimensions = () => [project.canvas_w*project.scale_m_per_px,project.canvas_h*project.scale_m_per_px];
  const setWorld = (group,e) => { const [w,d]=dimensions();group.position.set(e.x*project.scale_m_per_px+e.w_m/2-w/2,e.marker_elevation_m||0,e.y*project.scale_m_per_px+e.h_m/2-d/2);group.rotation.y=-(e.rotation||0)*Math.PI/180; };
  const projectPoint = (event) => { const r=renderer.domElement.getBoundingClientRect();pointer.set((event.clientX-r.left)/r.width*2-1,-(event.clientY-r.top)/r.height*2+1);ray.setFromCamera(pointer,camera);return ray.ray.intersectPlane(plane,point); };
  const removeBounds = () => { if(bounds) { scene.remove(bounds);bounds.geometry.dispose();bounds.material.dispose();bounds=null; } };
  const highlight = () => {
    removeBounds();gizmo.detach(); const group=groups.get(selected);if(!group||presentation)return;
    bounds=new T.BoxHelper(group,'#cfa854');bounds.material.depthTest=false;bounds.material.transparent=true;bounds.material.opacity=.85;bounds.renderOrder=5;scene.add(bounds);
    if(tool!=='select'&&!group.userData.element.locked){gizmo.attach(group);gizmo.setMode(tool);gizmo.showX=tool==='translate';gizmo.showY=tool==='rotate';gizmo.showZ=tool==='translate';gizmo.setTranslationSnap(project.snap_m||null);gizmo.setRotationSnap(project.builder_mode==='fec'?Math.PI/2:Math.PI/12);}
  };
  const report = () => { if(alive) callbacks.status?.({ loaded:[...groups.values()].filter(g=>g.userData.ready).length, total:groups.size, errors:[...groups.values()].filter(g=>g.userData.error).map(g=>g.userData.element.label) }); };
  const commit = (group) => {
    if(!group||!project)return;const e=group.userData.element;if(!e||e.locked)return;
    const [w,d]=dimensions(), rotation=((Math.round(-group.rotation.y*180/Math.PI)+360)%360);
    const pos=constrainPosition({...e,rotation},(group.position.x+w/2-e.w_m/2)/project.scale_m_per_px,(group.position.z+d/2-e.h_m/2)/project.scale_m_per_px,project);
    callbacks.change?.(e.id,{...pos,rotation});
  };
  const requestModel = (group,e) => {
    const signature=JSON.stringify([modelUrl(e),e.type_key,e.w_m,e.h_m,e.height_m,e.finish,e.color,e.interior_marker]);
    if(group.userData.signature===signature)return;
    group.userData.signature=signature;group.userData.ready=false;group.userData.error=false;
    const placeholder=new T.Mesh(new T.BoxGeometry(e.w_m,Math.max(.05,e.height_m),e.h_m),new T.MeshBasicMaterial({color:'#78927b',wireframe:true,transparent:true,opacity:.15}));placeholder.position.y=e.height_m/2;placeholder.userData.generic=true;
    if(!group.children.length)group.add(placeholder);else {placeholder.geometry.dispose();placeholder.material.dispose();}
    makeParkModel(e).then(model=>{
      if(!alive||!groups.has(e.id)||group.userData.signature!==signature){disposeParkObject(model);return;}
      group.children.slice().forEach(child=>{group.remove(child);disposeParkObject(child);});group.add(model);group.userData.ready=true;report();if(selected===e.id)highlight();if(ledAnim)collectLeds();
    }).catch(()=>{if(alive&&group.userData.signature===signature){group.userData.error=true;report();}});
  };
  const update = (next) => {
    project=next;const [w,d]=dimensions();
    const signature=JSON.stringify([next.canvas_w,next.canvas_h,next.scale_m_per_px,next.base_image,next.dxf,next.dxf_layers,next.dxf_walls,next.dxf_wall_height,next.terrain_style,next.show_base_plan,next.ceiling_height_m]);
    if(signature!==groundSig){if(ground){scene.remove(ground);disposeGround(ground);}ground=buildParkGround(next,callbacks.error);ground.getObjectByName('metric-grid').visible=showGrid&&!presentation;scene.add(ground);groundSig=signature;
      const size=Math.max(w,d);sun.position.set(-size*.4,size*.85,size*.3);Object.assign(sun.shadow.camera,{left:-size*.7,right:size*.7,top:size*.7,bottom:-size*.7,near:.1,far:size*3});sun.shadow.camera.updateProjectionMatrix();orbit.maxDistance=size*4;camera.far=Math.max(1000,size*7);camera.updateProjectionMatrix();fit('overview',false);
    }
    const ids=new Set(next.elements.map(e=>e.id));
    for(const [id,g] of groups){if(!ids.has(id)){scene.remove(g);disposeParkObject(g);groups.delete(id);}}
    next.elements.forEach(e=>{let group=groups.get(e.id);if(!group){group=new T.Group();group.userData.elId=e.id;groups.set(e.id,group);scene.add(group);}group.userData.element=e;setWorld(group,e);requestModel(group,e);});
    if(links){scene.remove(links);disposeGround(links);}links=buildSanitaryLines(next);scene.add(links);
    renderer.domElement.dataset.sanitaryLinks=String(links.userData.sanitaryCount);
    renderer.domElement.dataset.poolLinks=String(links.userData.poolCount);
    renderer.domElement.dataset.indoorMarkers=String(next.elements.filter(e=>e.interior_marker).length);
    report();highlight();
  };
  const fit = (view='overview', animate=true) => {
    if(!project)return;const [w,d]=dimensions();let target=new T.Vector3(0,0,0),span=Math.max(w,d);
    const chosen=groups.get(selected);
    let box=new T.Box3(new T.Vector3(-w/2,-.4,-d/2),new T.Vector3(w/2,Math.max(project.builder_mode==='fec'?project.ceiling_height_m||5:1,...project.elements.map(e=>e.height_m+(e.marker_elevation_m||0))),d/2));
    if(view==='focus'&&chosen){box=new T.Box3().setFromObject(chosen);span=Math.max(chosen.userData.element.w_m,chosen.userData.element.h_m);}
    box.getCenter(target);
    const direction=(view==='top'?new T.Vector3(0,1,.001):new T.Vector3(.64,.67,.78)).normalize();
    const right=new T.Vector3().crossVectors(new T.Vector3(0,1,0),direction).normalize(),up=new T.Vector3().crossVectors(direction,right).normalize();
    const tangent=Math.tan(T.MathUtils.degToRad(camera.fov/2)),aspect=Math.max(.2,camera.aspect);
    const fill=Math.max(.5,Math.min(.82,(mount.clientHeight-155)/Math.max(1,mount.clientHeight)));
    let distance=2;
    for(const x of [box.min.x,box.max.x])for(const y of [box.min.y,box.max.y])for(const z of [box.min.z,box.max.z]){
      const v=new T.Vector3(x,y,z).sub(target),depth=v.dot(direction);
      distance=Math.max(distance,Math.abs(v.dot(up))/(tangent*fill)+depth,Math.abs(v.dot(right))/(tangent*aspect*fill)+depth);
    }
    let dest=target.clone().addScaledVector(direction,distance);
    orbit.maxPolarAngle=Math.PI/2-.01;
    if(view==='eye'){target.set(chosen?.position.x||0,1.5,chosen?.position.z||0);dest=target.clone().add(new T.Vector3(span*.5,.2,span*.55));orbit.maxPolarAngle=Math.PI/2-.001;}
    if(animate)tween={from:camera.position.clone(),to:dest,fromTarget:orbit.target.clone(),target,start:performance.now()};else{camera.position.copy(dest);orbit.target.copy(target);orbit.update();}
  };
  const select = id => {selected=id;highlight();renderer.domElement.dataset.selectedId=id||'';};
  const setPending = item => {
    pending=item;ghostVersion++;const token=ghostVersion;if(ghost){scene.remove(ghost);disposeParkObject(ghost);ghost=null;}renderer.domElement.style.cursor=item?'crosshair':'grab';
    if(!item||!project)return;
    const e=elementFromPalette(item,project),holder=new T.Group();ghost=holder;scene.add(holder);setWorld(holder,e);
    makeParkModel(e).then(model=>{if(!alive||token!==ghostVersion){disposeParkObject(model);return;}model.traverse(o=>{if(o.isMesh)(Array.isArray(o.material)?o.material:[o.material]).forEach(m=>{m.transparent=true;m.opacity=.55;});});holder.add(model);}).catch(()=>callbacks.error?.('Voorbeeldmodel niet geladen.'));
  };
  const onDown = ev => {
    if(ev.button!==0||presentation||!project)return;if(gizmo.axis&&gizmo.object)return;
    const groundHit=projectPoint(ev);
    if(pending){if(groundHit){const [w,d]=dimensions();callbacks.place?.(pending,{x:(point.x+w/2)/project.scale_m_per_px,y:(point.z+d/2)/project.scale_m_per_px});}ev.stopImmediatePropagation();return;}
    const hits=ray.intersectObjects([...groups.values()],true);let group=hits[0]?.object;while(group&&group.userData.elId==null)group=group.parent;
    if(group){select(group.userData.elId);callbacks.select?.(group.userData.elId);if(!group.userData.element.locked){drag={group,off:point.clone().sub(group.position),x:ev.clientX,y:ev.clientY,moved:false};orbit.enabled=false;renderer.domElement.setPointerCapture(ev.pointerId);ev.stopImmediatePropagation();}}
    else{select(null);callbacks.select?.(null);}
  };
  const onMove = ev => {
    if(!project||!projectPoint(ev))return;
    if(pending&&ghost){const [w,d]=dimensions();const e=elementFromPalette(pending,project,{x:(point.x+w/2)/project.scale_m_per_px,y:(point.z+d/2)/project.scale_m_per_px});setWorld(ghost,e);}
    if(!drag)return;if(Math.hypot(ev.clientX-drag.x,ev.clientY-drag.y)<3&&!drag.moved)return;drag.moved=true;
    const e=drag.group.userData.element,[w,d]=dimensions();const next=point.clone().sub(drag.off);
    const pos=constrainPosition(e,(next.x+w/2-e.w_m/2)/project.scale_m_per_px,(next.z+d/2-e.h_m/2)/project.scale_m_per_px,project);setWorld(drag.group,{...e,...pos});bounds?.update();
  };
  const onUp = () => { if(drag?.moved)commit(drag.group);drag=null;orbit.enabled=true; };
  renderer.domElement.addEventListener('pointerdown',onDown,true);renderer.domElement.addEventListener('pointermove',onMove);renderer.domElement.addEventListener('pointerup',onUp);renderer.domElement.addEventListener('pointercancel',onUp);
  const resize = () => {const w=mount.clientWidth,h=mount.clientHeight;if(!w||!h)return;renderer.setSize(w,h);camera.aspect=w/h;camera.updateProjectionMatrix();};
  const observer=new ResizeObserver(resize);observer.observe(mount);resize();
  const collectLeds = () => { const seen=new Set();ledMats=[];scene.traverse(o=>{if(o.isMesh){const ms=Array.isArray(o.material)?o.material:[o.material];ms.forEach(m=>{if(m&&typeof m.name==='string'&&m.name.indexOf('LED_')===0&&!seen.has(m)){seen.add(m);if(!m.userData.baseEmissive)m.userData.baseEmissive=m.emissive.clone();ledMats.push(m);}});}}); };
  const buildTour = () => {
    if(!project)return null;
    let box=null;const kg=[...groups.values()].find(g=>g.userData.ready&&/kart/i.test(g.userData.element?.model_glb||''));
    if(kg)box=new T.Box3().setFromObject(kg);
    if(!box||box.isEmpty()){const [w,d]=dimensions();box=new T.Box3(new T.Vector3(-w/2,0,-d/2),new T.Vector3(w/2,Math.max(4,project.ceiling_height_m||5),d/2));}
    const C=box.getCenter(new T.Vector3()),Sz=box.getSize(new T.Vector3()),span=Math.max(Sz.x,Sz.z),top=box.max.y;
    const iso=new T.Vector3(.64,.6,.78).normalize();
    const segs=[
      {p:C.clone().addScaledVector(iso,span*1.5),t:C.clone()},
      {p:C.clone().add(new T.Vector3(span*.6,top*.5+2,span*.18)),t:C.clone().add(new T.Vector3(0,top*.4,0))},
      {p:C.clone().add(new T.Vector3(-span*.1,top*.55+1.6,span*.6)),t:C.clone().add(new T.Vector3(span*.12,top*.3,0))},
      {p:C.clone().add(new T.Vector3(span*.05,top+span*.55,-span*.05)),t:C.clone()},
      {p:C.clone().addScaledVector(iso,span*1.5),t:C.clone()},
    ];
    return {segs,durs:[3400,4200,4200,4000],i:0,start:performance.now()};
  };
  const loop = () => {
    if(!alive)return;raf=requestAnimationFrame(loop);frame++;
    if(tour){const dur=tour.durs[tour.i],k=Math.min(1,(performance.now()-tour.start)/dur),ease=k<.5?2*k*k:1-((2-2*k)**2)/2;
      const a=tour.segs[tour.i],b=tour.segs[tour.i+1];camera.position.lerpVectors(a.p,b.p,ease);orbit.target.lerpVectors(a.t,b.t,ease);
      if(k>=1){tour.i=(tour.i+1)%(tour.segs.length-1);tour.start=performance.now();}}
    else if(tween){const t=Math.min(1,(performance.now()-tween.start)/650),ease=1-(1-t)**3;camera.position.lerpVectors(tween.from,tween.to,ease);orbit.target.lerpVectors(tween.fromTarget,tween.target,ease);if(t===1)tween=null;}
    if(ledAnim&&ledMats.length){const tt=performance.now()*.00022;ledMats.forEach((m,i)=>{m.emissive.setHSL((tt+i*.37)%1,.85,.55);m.emissiveIntensity=1.1+.5*Math.sin(tt*30+i);});}
    orbit.autoRotate=presentation&&autoRotate&&!tour;orbit.autoRotateSpeed=.45;orbit.update();bounds?.update();renderer.render(scene,camera);
    if(frame%30===0){renderer.domElement.dataset.renderedModels=String([...groups.values()].filter(g=>g.userData.ready).length);renderer.domElement.dataset.frame=String(frame);}
  };loop();
  return {
    update,select,fit,setPending,
    setTool(value){tool=value;highlight();},
    setGrid(value){showGrid=value;if(ground)ground.getObjectByName('metric-grid').visible=value&&!presentation;},
    setPresentation(value){presentation=value;highlight();if(ground)ground.getObjectByName('metric-grid').visible=showGrid&&!value;},
    setOrbit(value){autoRotate=value;},
    setLight(value){sun.color.set(value==='golden'?'#ffe1ac':'#fff6df');sun.intensity=value==='golden'?2.5:3;renderer.toneMappingExposure=value==='golden'?1.1:1.05;},
    setLedAnimation(value){ledAnim=value;if(value)collectLeds();else ledMats.forEach(m=>{if(m.userData.baseEmissive)m.emissive.copy(m.userData.baseEmissive);m.emissiveIntensity=1.4;});},
    tour(value){if(value){tour=buildTour();if(tour)orbit.enabled=false;}else{tour=null;orbit.enabled=true;}},
    exportImage(){const pr=renderer.getPixelRatio();renderer.setPixelRatio(Math.min(3,(window.devicePixelRatio||1)*2));resize();renderer.render(scene,camera);const data=renderer.domElement.toDataURL('image/png');renderer.setPixelRatio(pr);resize();renderer.render(scene,camera);return data;},
    dispose(){alive=false;ghostVersion++;cancelAnimationFrame(raf);observer.disconnect();drag=null;gizmo.dispose();orbit.dispose();removeBounds();for(const g of groups.values())disposeParkObject(g);if(ground)disposeGround(ground);if(links)disposeGround(links);if(ghost)disposeParkObject(ghost);env.dispose();sun.shadow.map?.dispose();renderer.dispose();renderer.forceContextLoss();renderer.domElement.remove();},
  };
};