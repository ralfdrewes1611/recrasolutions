// Runtime (in-scene) procedural kart-track geometry.
// Mirrors the bake helpers in scripts/build-park-models.mjs so a placed track can be
// regenerated at any footprint: fixed track width + kart size, only the circuit length grows.
import * as T from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { builderModels } from './builderModels.mjs';

const material = (name, color, roughness = .72, metalness = 0) => new T.MeshStandardMaterial({ name, color, roughness, metalness });
const M = {
  wood: material('Timber_cladding', '#b79a72'), deck: material('Timber_deck', '#a99274'), oak: material('Timber_dark', '#756049'),
  frame: material('Anthracite_frames', '#293330', .4, .35), roof: material('Standing_seam_roof', '#414a46', .6, .3),
  glass: material('Architectural_glass', '#809ea0', .14, .52), concrete: material('Concrete', '#cccbc0'), ivory: material('Interior_plaster', '#e5ded0'),
  white: material('Ceramic', '#f0eee5', .3), cushion: material('Linen', '#cdcaba', .95), warm: material('Warm_lights', '#f3d695'),
  water: material('Water', '#629c9a', .15, .4), rubber: material('Rubber', '#363936'), steel: material('Steel', '#c4c9c4', .2, .8),
  canvas: material('Canvas_fabric', '#ded9bb', .95), red: material('Safety_red', '#b25642'), blue: material('Solar_cells', '#263c46', .25, .5),
};
M.warm.emissive.set('#ecb364'); M.warm.emissiveIntensity = .4;

let root;
function mesh(geometry, mat, x, y, z, rx = 0, ry = 0, rz = 0) { const m = new T.Mesh(geometry, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); root.add(m); return m; }
const box = (w, h, d, mat, x = 0, y = h / 2, z = 0, ry = 0, rz = 0) => mesh(new T.BoxGeometry(w, h, d), mat, x, y, z, 0, ry, rz);
const cyl = (r, h, mat, x = 0, y = h / 2, z = 0, rx = 0, rz = 0, n = 32) => mesh(new T.CylinderGeometry(r, r, h, n), mat, x, y, z, rx, 0, rz);
function beam(a, b, width, mat) {
  const start = new T.Vector3(...a), end = new T.Vector3(...b), delta = end.clone().sub(start);
  const m = mesh(new T.CylinderGeometry(width, width, delta.length(), 10), mat, ...start.clone().add(end).multiplyScalar(.5).toArray());
  m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), delta.normalize());
}
function glazing(w, h, x, y, z, ry = 0) {
  box(w, h, .075, M.glass, x, y, z, ry);
  const group = new T.Group();
  const parts = [[w + .12, .075, 0, h / 2], [w + .12, .075, 0, -h / 2], [.075, h, -w / 2, 0], [.075, h, w / 2, 0], [.055, h, 0, 0]];
  parts.forEach(([pw, ph, px, py]) => { const m = new T.Mesh(new T.BoxGeometry(pw, ph, .13), M.frame); m.position.set(px, py, 0); group.add(m); });
  group.position.set(x, y, z); group.rotation.y = ry; root.add(group);
}

function optimize(group) {
  group.updateMatrixWorld(true); const parts = new Map();
  group.traverse(o => { if (o.isMesh) { const key = o.material.name; if (!parts.has(key)) parts.set(key, { mat: o.material, geos: [] }); parts.get(key).geos.push(o.geometry.clone().applyMatrix4(o.matrixWorld)); } });
  const result = new T.Group();
  for (const { mat, geos } of parts.values()) {
    const merged = mergeGeometries(geos.map(g => g.index ? g.toNonIndexed() : g), false);
    geos.forEach(g => g.dispose());
    const m = new T.Mesh(merged, mat.clone()); m.name = mat.name; m.castShadow = true; m.receiveShadow = true; result.add(m);
  }
  return result;
}

const builders = builderModels({ T, M, box, cyl, mesh, beam, glazing });

export const KART_TRACK_RE = /\/fec-kart(-[a-z]+)?(-(lagune|spiraal))?\.glb$/i;
export const kartLayoutFromUrl = (url = '') => (/-spiraal\.glb$/i.test(url) ? 'spiraal' : /-lagune\.glb$/i.test(url) ? 'lagune' : 'acht');

export function buildKartTrack(w, d, layout = 'acht') {
  root = new T.Group();
  builders['_kartTrack'](Math.max(16, w), Math.max(12, d), layout);
  const model = optimize(root);
  root.traverse(o => { if (o.isMesh) o.geometry.dispose(); });
  root = null;
  const wrapper = new T.Group(); wrapper.add(model); wrapper.userData.kartTrack = true;
  return wrapper;
}
