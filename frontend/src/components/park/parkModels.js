import * as T from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { parkTexture, surfaceModel } from './parkMaterials';
import { isSurface, modelUrl } from './parkData';
import { makePoolLocationMarker } from './poolLocationMarker';
import { buildKartTrack, KART_TRACK_RE, kartLayoutFromUrl } from './kartTrackRuntime';

const cache = new Map();
export const loadParkModel = (url) => {
  if (!cache.has(url)) cache.set(url, new GLTFLoader().loadAsync(url).catch(error => { cache.delete(url); throw error; }));
  return cache.get(url);
};
export const makeParkModel = async (item) => {
  if(item.interior_marker)return makePoolLocationMarker();
  if (isSurface(item)) return surfaceModel(item);
  const url = modelUrl(item);
  if (url && KART_TRACK_RE.test(url)) {
    const g = buildKartTrack(item.w_m, item.h_m, kartLayoutFromUrl(url));
    g.userData.generic = true; g.userData.modelUrl = url; return g;
  }
  if (!url) {
    const g = new T.Group(); const mesh = new T.Mesh(new T.BoxGeometry(item.w_m, item.height_m, item.h_m), new T.MeshStandardMaterial({ color: item.color || '#9b9f93', roughness: .8 }));
    mesh.position.y = item.height_m / 2; mesh.castShadow = true; g.add(mesh); g.userData.generic = true; return g;
  }
  const gltf = await loadParkModel(url); const model = gltf.scene.clone(true);
  const box = new T.Box3().setFromObject(model), size = box.getSize(new T.Vector3()), center = box.getCenter(new T.Vector3());
  const wrapper = new T.Group(); model.position.sub(new T.Vector3(center.x, box.min.y, center.z)); wrapper.add(model);
  wrapper.scale.set(item.w_m / Math.max(.01,size.x), item.height_m / Math.max(.01,size.y), item.h_m / Math.max(.01,size.z));
  model.traverse(o => {
    if (!o.isMesh) return;
    o.castShadow = true; o.receiveShadow = true;
    const update = original => {
      const mat = original.clone();
      if (mat.name?.startsWith('Timber')) { mat.map = parkTexture('wood'); mat.roughness = .8; if (item.finish === 'dark') mat.color.set('#535b54'); if (item.finish === 'sand') mat.color.set('#d9ccb4'); }
      if (mat.name === 'Water') { mat.map = parkTexture('water'); mat.roughness = .16; }
      return mat;
    };
    o.material = Array.isArray(o.material) ? o.material.map(update) : update(o.material);
  });
  wrapper.userData.modelUrl = url; return wrapper;
};

// Materials belong to scene clones; cached GLTF geometry and shared textures remain reusable.
export const disposeParkObject = (group) => group.traverse(o => {
  if(o.isSprite){if(group.userData.locationMarker||o.parent?.userData.locationMarker)o.material.map?.dispose();o.material.dispose();}
  if (o.isMesh) { (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => m?.dispose()); if (group.userData.surface || group.userData.generic || o.parent?.userData.locationMarker) o.geometry?.dispose(); }
});