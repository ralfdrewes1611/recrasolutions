import * as T from 'three';
export const buildSanitaryLines=project=>{
  const group=new T.Group(),sc=project.scale_m_per_px,w=project.canvas_w*sc,d=project.canvas_h*sc;
  const center=e=>new T.Vector3(e.x*sc+e.w_m/2-w/2,.13,e.y*sc+e.h_m/2-d/2);
  project.elements.forEach(unit=>(unit.linked_pitch_ids||[]).forEach(id=>{const p=project.elements.find(e=>e.id===id);if(!p)return;const line=new T.Line(new T.BufferGeometry().setFromPoints([center(unit),center(p)]),new T.LineDashedMaterial({color:'#2f929b',dashSize:.4,gapSize:.2,depthTest:false}));line.computeLineDistances();line.renderOrder=3;group.add(line);}));return group;
};