import React, { useEffect, useState } from 'react';
import * as T from 'three';
import { Box } from 'lucide-react';
import { makeParkModel, disposeParkObject } from './parkModels';
import { modelUrl } from './parkData';

let renderer,scene,camera;let queue=Promise.resolve();const images=new Map();
const thumbnail = item => {
  const key=JSON.stringify([modelUrl(item),item.key,item.w_m,item.h_m,item.height_m]);
  if(!images.has(key)) {
    const task=queue.then(async()=>{
      if(!renderer){renderer=new T.WebGLRenderer({alpha:true,antialias:true});renderer.setSize(144,104);renderer.setPixelRatio(1);renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;scene=new T.Scene();scene.add(new T.HemisphereLight('#fff9e9','#b3bca4',3));const sun=new T.DirectionalLight('#ffffff',3);sun.position.set(-5,8,6);scene.add(sun);camera=new T.PerspectiveCamera(36,144/104,.01,1000);}
      const model=await makeParkModel({...item,type_key:item.key});scene.add(model);const size=Math.max(item.w_m,item.h_m,item.height_m),target=new T.Vector3(0,item.height_m*.33,0);camera.position.copy(target).add(new T.Vector3(size*1.05,size*.86,size*1.25));camera.lookAt(target);renderer.render(scene,camera);const data=renderer.domElement.toDataURL('image/png');scene.remove(model);disposeParkObject(model);return data;
    });queue=task.catch(()=>{});images.set(key,task);
  }
  return images.get(key);
};
export const ModelThumbnail = ({item}) => {
  const [src,setSrc]=useState('');
  useEffect(()=>{let alive=true;thumbnail(item).then(url=>{if(alive)setSrc(url);}).catch(()=>{});return()=>{alive=false;};},[item]);
  return <span className="pb-thumbnail">{item.render_url||src?<img src={item.render_url||src} alt="" onError={e=>{if(src)e.currentTarget.src=src;}} data-testid={`pb-thumbnail-${item.key}`} />:<Box size={22} />}</span>;
};