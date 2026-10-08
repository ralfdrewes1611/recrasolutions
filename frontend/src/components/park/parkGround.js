import * as T from 'three';
import { parkTexture } from './parkMaterials';

export const buildParkGround = (project, onError) => {
  const group = new T.Group(), sc = project.scale_m_per_px, w = project.canvas_w * sc, d = project.canvas_h * sc;
  const map = project.base_image && !project.dxf && project.show_base_plan !== false
    ? new T.TextureLoader().load(project.base_image, t => { t.colorSpace = T.SRGBColorSpace; }, undefined, () => onError?.('De eigen ondergrond kon niet worden geladen.'))
    : parkTexture(project.terrain_style==='indoor'||project.dxf && project.show_base_plan !== false ? 'pavers' : project.terrain_style === 'sand' ? 'sand' : 'grass').clone();
  if (!(project.base_image && !project.dxf && project.show_base_plan !== false)) map.repeat.set(w / 5, d / 5);
  const ground = new T.Mesh(new T.PlaneGeometry(w, d), new T.MeshStandardMaterial({ map, color: '#ffffff', roughness: 1 }));
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; group.add(ground);
  if(project.terrain_style==='indoor'&&!project.dxf){const h=project.ceiling_height_m||5,mat=new T.MeshStandardMaterial({color:'#c4cbc9',roughness:.85});const back=new T.Mesh(new T.BoxGeometry(w,h,.16),mat),side=new T.Mesh(new T.BoxGeometry(.16,h,d),mat);back.position.set(0,h/2,-d/2);side.position.set(-w/2,h/2,0);group.add(back,side);}
  const base = new T.Mesh(new T.BoxGeometry(w, .4, d), new T.MeshStandardMaterial({ color: '#b4b29e', roughness: 1 })); base.position.y = -.21; group.add(base);
  if (project.dxf && project.show_base_plan !== false) {
    const dx = project.dxf, units = sc * dx.disp;
    const wx = x => (x - dx.bbox.minX) * units - w / 2;
    const wz = y => (dx.bbox.maxY - y) * units - d / 2;
    const lineMat = new T.LineBasicMaterial({ color: '#556d58', transparent: true, opacity: .7 });
    const wallMat = new T.MeshStandardMaterial({ color: '#d5d8cc', roughness: .9 });
    dx.polylines.forEach(poly => {
      if (project.dxf_layers?.[poly.layer || '0'] === false || poly.vertices?.length < 2) return;
      const points = poly.vertices.map(v => new T.Vector3(wx(v[0]), .075, wz(v[1])));
      group.add(new T.Line(new T.BufferGeometry().setFromPoints(points), lineMat));
      if (project.dxf_walls === false) return;
      const h = project.dxf_wall_height || 2.6;
      for (let i = 1; i < points.length; i++) {
        const a = points[i-1], b = points[i], length = a.distanceTo(b); if (length < .03) continue;
        const wall = new T.Mesh(new T.BoxGeometry(length,h,.13),wallMat); wall.position.set((a.x+b.x)/2,h/2,(a.z+b.z)/2); wall.rotation.y = -Math.atan2(b.z-a.z,b.x-a.x); wall.castShadow=true;wall.receiveShadow=true;group.add(wall);
      }
    });
  }
  const grid = new T.GridHelper(Math.max(w,d), Math.max(2,Math.round(Math.max(w,d))), '#61795e', '#8b9e7c'); grid.position.y=.012; grid.material.transparent=true;grid.material.opacity=.12;grid.name='metric-grid';group.add(grid);
  return group;
};
export const disposeGround = group => group.traverse(o => { o.geometry?.dispose(); if(o.material) (Array.isArray(o.material)?o.material:[o.material]).forEach(m => { if(m.map) m.map.dispose();m.dispose(); }); });