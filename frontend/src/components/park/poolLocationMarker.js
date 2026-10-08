import * as T from 'three';

export const makePoolLocationMarker=()=>{
  const group=new T.Group();group.userData.generic=true;group.userData.locationMarker=true;
  const base=new T.Mesh(new T.CylinderGeometry(.38,.38,.1,28),new T.MeshBasicMaterial({color:'#287788',depthTest:false}));base.position.y=.08;base.renderOrder=8;group.add(base);
  const ring=new T.Mesh(new T.TorusGeometry(.28,.025,8,28),new T.MeshBasicMaterial({color:'#ffffff',depthTest:false}));ring.rotation.x=-Math.PI/2;ring.position.y=.14;ring.renderOrder=9;group.add(ring);
  const canvas=document.createElement('canvas');canvas.width=384;canvas.height=112;
  const ctx=canvas.getContext('2d');ctx.fillStyle='#ffffff';ctx.fillRect(0,0,384,112);ctx.fillStyle='#287788';ctx.fillRect(0,0,7,112);ctx.font='bold 25px sans-serif';ctx.textAlign='center';ctx.fillText('TVR TECHNIEK',194,44);ctx.font='20px sans-serif';ctx.fillText('Locatie in woning',194,80);
  const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;
  const label=new T.Sprite(new T.SpriteMaterial({map:texture,depthTest:false}));label.scale.set(2,.58,1);label.position.y=.68;label.renderOrder=10;group.add(label);
  return group;
};