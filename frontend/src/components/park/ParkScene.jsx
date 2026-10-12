import React, { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { AlertTriangle, Loader2 } from 'lucide-react';
import { createParkScene } from './parkSceneEngine';

export const ParkScene = forwardRef(function ParkScene({ project, selected, pending, tool, grid, presentation, orbit, lighting, onChange, onSelect, onPlace }, ref) {
  const mount = useRef(null), engine=useRef(null), latest=useRef({onChange,onSelect,onPlace});
  latest.current={onChange,onSelect,onPlace};
  const [status,setStatus]=useState({loaded:0,total:0,errors:[]}),[error,setError]=useState('');
  useImperativeHandle(ref,()=>({fit:mode=>engine.current?.fit(mode),exportImage:()=>engine.current?.exportImage(),ledAnimation:v=>engine.current?.setLedAnimation(v),tour:v=>engine.current?.tour(v)}),[]);
  useEffect(()=>{
    try {engine.current=createParkScene(mount.current,{change:(...args)=>latest.current.onChange(...args),select:id=>latest.current.onSelect(id),place:(...args)=>latest.current.onPlace(...args),status:setStatus,error:setError});}
    catch(e){setError('3D kon niet worden gestart. De 2D-plattegrond blijft beschikbaar.');}
    return ()=>{engine.current?.dispose();engine.current=null;};
  },[]);
  useEffect(()=>{engine.current?.update(project);},[project]);
  useEffect(()=>{engine.current?.select(selected);},[selected]);
  useEffect(()=>{engine.current?.setPending(pending);},[pending]);
  useEffect(()=>{engine.current?.setTool(tool);},[tool]);
  useEffect(()=>{engine.current?.setGrid(grid);},[grid]);
  useEffect(()=>{engine.current?.setPresentation(presentation);},[presentation]);
  useEffect(()=>{engine.current?.setOrbit(orbit);},[orbit]);
  useEffect(()=>{engine.current?.setLight(lighting);},[lighting]);
  return <div className="pb-scene" data-testid="pb-3d"><div ref={mount} className="pb-scene-mount" />
    {status.loaded<status.total&&!status.errors.length&&<div className="pb-model-status" role="status" data-testid="pb-model-loading"><Loader2 size={13} className="animate-spin" />3D-modellen {status.loaded}/{status.total}</div>}
    {(error||status.errors.length>0)&&<div className="pb-scene-error" role="alert" data-testid="pb-scene-error"><AlertTriangle size={16}/>{error||`Model niet geladen: ${status.errors.join(', ')}. Posities zijn behouden.`}</div>}
    <span className="sr-only" data-testid="pb-model-count">{status.loaded} van {status.total} modellen geladen</span>
  </div>;
});