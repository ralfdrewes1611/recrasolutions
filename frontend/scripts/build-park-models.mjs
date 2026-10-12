/** RECRA-authored concept geometry; not manufacturer-accurate BIM models. */
import fs from 'node:fs/promises';
import path from 'node:path';
import * as T from 'three';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { builderModels } from '../src/components/park/builderModels.mjs';
import { tvrPoolModels } from './tvr-pool-models.mjs';

globalThis.FileReader = class {
  async readAsArrayBuffer(blob) { this.result = await blob.arrayBuffer(); this.onloadend?.(); }
  async readAsDataURL(blob) { this.result = `data:${blob.type};base64,${Buffer.from(await blob.arrayBuffer()).toString('base64')}`; this.onloadend?.(); }
};
const out = path.resolve('public/park/models');
await fs.mkdir(out, { recursive: true });
const material = (name, color, roughness = .72, metalness = 0) => new T.MeshStandardMaterial({ name, color, roughness, metalness });
const M = {
  wood: material('Timber_cladding', '#b79a72'), deck: material('Timber_deck', '#a99274'), oak: material('Timber_dark', '#756049'),
  frame: material('Anthracite_frames', '#293330', .4, .35), roof: material('Standing_seam_roof', '#414a46', .6, .3),
  glass: material('Architectural_glass', '#809ea0', .14, .52), concrete: material('Concrete', '#cccbc0'), ivory: material('Interior_plaster', '#e5ded0'),
  white: material('Ceramic', '#f0eee5', .3), cushion: material('Linen', '#cdcaba', .95), warm: material('Warm_lights', '#f3d695'),
  water: material('Water', '#629c9a', .15, .4), rubber: material('Rubber', '#363936'), steel: material('Steel', '#c4c9c4', .2, .8),
  foliage: material('Leaves', '#66804c', .95), foliage2: material('Leaves_light', '#82955a', .95), foliage3: material('Leaves_dark', '#506d3e', .95),
  canvas: material('Canvas_fabric', '#ded9bb', .95), red: material('Safety_red', '#b25642'), blue: material('Solar_cells', '#263c46', .25, .5),
};
M.warm.emissive.set('#ecb364'); M.warm.emissiveIntensity = .4;
let root;
function mesh(geometry, mat, x, y, z, rx = 0, ry = 0, rz = 0) {
  const m = new T.Mesh(geometry, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); root.add(m); return m;
}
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
function deck(w, d, z = 0, y = .18) {
  box(w, .22, d, M.oak, 0, y, z);
  for (let x = -w / 2 + .06; x < w / 2; x += .16) box(.148, .045, d, M.deck, x, y + .135, z);
}
function chair(x, z, rot = 0) {
  const before = root.children.length;
  box(.65, .09, .7, M.oak, x, .52, z); box(.62, .12, .64, M.cushion, x, .62, z);
  box(.65, .48, .07, M.oak, x, .8, z - .32); box(.56, .3, .1, M.cushion, x, .83, z - .27);
  for (const dx of [-.26, .26]) for (const dz of [-.25, .25]) box(.055, .4, .055, M.frame, x + dx, .3, z + dz);
  if (rot) { const group = new T.Group(); group.position.set(x, 0, z); root.children.slice(before).forEach(m => { m.position.x -= x; m.position.z -= z; group.add(m); }); group.rotation.y = rot; root.add(group); }
}
function planter(x, z, r = .32) {
  cyl(r, .48, M.concrete, x, .25, z); cyl(r * .92, .03, M.oak, x, .5, z);
  for (let i = 0; i < 11; i++) {
    const a = i * 2.4, rr = .13 + i % 3 * .04;
    beam([x + Math.sin(a) * rr, .5, z + Math.cos(a) * rr], [x + Math.sin(a) * .25, .9 + i % 4 * .1, z + Math.cos(a) * .25], .018, M.foliage);
  }
}
function lodge(pitched = false, sanitary = false, reception = false) {
  const w = sanitary ? 6 : reception ? 10 : 8, body = sanitary ? 3 : 4.2, front = body / 2;
  deck(w + .4, body + (sanitary ? 1 : 2), sanitary ? .25 : .6);
  box(w, 2.8, body, M.ivory, 0, 1.7, 0);
  for (let x = -w / 2 + .04; x < w / 2; x += .13) {
    box(.105, 2.8, .08, M.wood, x, 1.7, -front - .03);
    if (sanitary || Math.abs(x) > w * .35) box(.105, 2.8, .08, M.wood, x, 1.7, front + .03);
  }
  for (let z = -front; z < front; z += .13) for (const side of [-1, 1]) box(.08, 2.8, .105, M.wood, side * (w / 2 + .03), 1.7, z);
  if (sanitary) {
    for (const x of [-1.85, 0, 1.85]) {
      box(1.38, 2.35, .11, M.frame, x, 1.55, front + .11); box(1.18, 2.12, .07, M.wood, x, 1.53, front + .19);
      box(.8, .34, .04, M.glass, x, 2.35, front + .24); box(.045, .18, .045, M.steel, x + .44, 1.3, front + .27);
      cyl(.085, .04, M.white, x, 2.77, front + .17, Math.PI / 2);
      box(.13, .24, .08, M.warm, x + .77, 2.45, front + .15);
    }
  } else {
    glazing(w * .69, 2.45, 0, 1.7, front + .09);
    glazing(body * .47, 1.45, -w / 2 - .075, 1.85, .05, Math.PI / 2);
    glazing(body * .47, 1.45, w / 2 + .075, 1.85, .05, Math.PI / 2);
    for (const side of [-1, 1]) { box(.42, 2.3, .05, M.cushion, side * w * .3, 1.66, front + .15); planter(side * (w / 2 - .45), front + 1.1); }
    chair(-1.2, front + 1.05, .12); chair(.4, front + 1.05, -.1); cyl(.37, .06, M.oak, -.4, .75, front + 1.12); cyl(.05, .44, M.frame, -.4, .51, front + 1.12);
  }
  if (pitched) {
    const rise = 1.35, half = body / 2 + .3, slope = Math.atan2(rise, half), len = Math.hypot(rise, half);
    for (const sign of [-1, 1]) {
      const roof = box(w + .6, .12, len, M.roof, 0, 3.12 + rise / 2, sign * half / 2); roof.rotation.x = sign * slope;
      for (let x = -w / 2; x <= w / 2; x += .38) { const seam = box(.024, .04, len, M.frame, x, 3.22 + rise / 2, sign * half / 2); seam.rotation.x = sign * slope; }
    }
    beam([-w / 2 - .3, 4.51, 0], [w / 2 + .3, 4.51, 0], .06, M.frame);
  } else {
    box(w + .5, .18, body + .6, M.roof, 0, 3.2, 0);
    for (let x = -w / 2; x < w / 2; x += .35) box(.025, .035, body + .5, M.frame, x, 3.305, 0);
    for (const x of [-2.3, -.75, .8]) { const panel = box(1.35, .055, 1.8, M.blue, x, 3.44, -.3); panel.rotation.x = -.09; }
  }
  for (const x of [-w / 2 + .08, w / 2 - .08]) cyl(.04, 2.9, M.frame, x, 1.6, -front - .14);
  box(w * .4, .12, .5, M.concrete, 0, .08, front + (sanitary ? .85 : 1.7));
}
function tub() {
  deck(3, 3); cyl(1.14, .88, M.oak, 0, .72, 0, 0, 0, 64);
  for (let i = 0; i < 54; i++) { const a = i * Math.PI * 2 / 54; box(.12, .85, .045, M.wood, Math.sin(a) * 1.14, .73, Math.cos(a) * 1.14, a); }
  const ring = mesh(new T.TorusGeometry(1.04, .13, 12, 64), M.white, 0, 1.14, 0, Math.PI / 2);
  cyl(.99, .025, M.water, 0, 1.1, 0, 0, 0, 64);
  for (let i = 0; i < 7; i++) cyl(.045, .015, M.white, Math.cos(i * .9) * .65, 1.12, Math.sin(i * .9) * .65, 0, 0, 12);
  box(.78, .21, .4, M.deck, 0, .38, 1.26);
}
function sauna() {
  deck(3.7, 4.2); mesh(new T.CylinderGeometry(1.45, 1.45, 3.2, 48, 1, true), M.wood, 0, 1.76, -.2, Math.PI / 2);
  for (const z of [-1.8, 1.4]) cyl(1.42, .08, M.oak, 0, 1.76, z, Math.PI / 2, 0, 48);
  for (let i = 0; i < 52; i++) { const a = i * Math.PI * 2 / 52; box(.02, .02, 3.2, M.oak, Math.cos(a) * 1.46, 1.76 + Math.sin(a) * 1.46, -.2); }
  glazing(.8, 1.85, 0, 1.37, 1.46); box(.1, .24, .12, M.oak, .28, 1.3, 1.56);
  for (const z of [-1.4, .9]) mesh(new T.TorusGeometry(1.47, .025, 6, 64), M.steel, 0, 1.76, z);
  cyl(.06, 1, M.frame, .7, 3.25, -1); cyl(.12, .06, M.frame, .7, 3.77, -1);
}
function caravan() {
  deck(8, 5);
  box(4.2, 1.95, 2.15, M.white, -.8, 1.55, -.55);
  box(4.25, .15, 2.2, M.concrete, -.8, 2.58, -.55); box(4.15, .15, 2.17, M.oak, -.8, 1.07, -.55);
  glazing(1.15, .7, -1.6, 1.95, .56); glazing(.65, .55, .3, 2.03, .56);
  box(.73, 1.65, .04, M.concrete, .82, 1.47, .59); box(.55, .55, .03, M.glass, .82, 1.95, .62);
  for (const z of [-1.6, .5]) { cyl(.37, .15, M.rubber, -.4, .49, z, Math.PI / 2); cyl(.18, .17, M.steel, -.4, .49, z, Math.PI / 2); }
  beam([1.32, .6, -.55], [2.4, .42, -.55], .055, M.steel);
  const awning = box(3.4, .045, 1.9, M.canvas, -.65, 2.24, 1.5); awning.rotation.x = .13;
  for (const x of [-2.3, 1]) cyl(.02, 1.99, M.frame, x, 1.2, 2.39);
  chair(-1.3, 1.67); chair(.25, 1.67);
}
function tent() {
  deck(6.5, 7.4, .4);
  const roofshape = new T.Shape(); roofshape.moveTo(-3, .3); roofshape.lineTo(0, 4); roofshape.lineTo(3, .3); roofshape.closePath();
  const roof = mesh(new T.ExtrudeGeometry(roofshape, { depth: 5.3, bevelEnabled: false }), M.canvas, 0, 0, -2.8);
  box(1.6, 1.9, .04, M.frame, 0, 1.3, 2.54); glazing(1.4, 1.7, 0, 1.3, 2.58);
  beam([-2.7, .4, 2.7], [0, 4.04, 2.7], .055, M.oak); beam([2.7, .4, 2.7], [0, 4.04, 2.7], .055, M.oak);
  chair(-1.8, 3.14); chair(1.8, 3.14);
}
function tree(pine = false) {
  mesh(new T.CylinderGeometry(.1, .19, 3.4, 10), M.oak, 0, 1.7, 0);
  let seed = pine ? 83 : 37;
  const random = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
  const count = pine ? 32 : 65;
  for (let i = 0; i < count; i++) {
    const a = random() * Math.PI * 2, h = pine ? 1.7 + random() * 4.2 : 2.6 + random() * 2.2;
    const r = (pine ? (6.2 - h) * .36 : Math.sqrt(Math.max(.05, 1 - ((h - 3.7) / 1.4) ** 2)) * 1.6) * Math.sqrt(random());
    const x = Math.cos(a) * r, z = Math.sin(a) * r;
    if (i % 6 === 0) beam([0, h - .55, 0], [x, h, z], .035, M.oak);
    const crown = mesh(pine ? new T.ConeGeometry(.7, 1.15, 9) : new T.IcosahedronGeometry(.52, 1), [M.foliage, M.foliage2, M.foliage3][i % 3], x, h, z);
    crown.rotation.y = a; crown.scale.set(1 + random() * .4, .8 + random() * .45, 1 + random() * .4);
  }
}
function hedge() { box(4, .08, 1, M.oak, 0, .04, 0); for (let i = 0; i < 14; i++) { const m = mesh(new T.IcosahedronGeometry(.43, 1), [M.foliage, M.foliage2, M.foliage3][i % 3], -1.7 + i % 7 * .55, .6 + Math.floor(i / 7) * .45, (i % 2) * .12); m.scale.set(1, 1.2, 1); } }
function technical(kind) {
  if (kind === 'slagboom') { box(.4, 1, .4, M.concrete, -1.7, .5, 0); box(3.6, .08, .08, M.white, 0, .9, 0); for (let x = -1.4; x < 1.7; x += .5) box(.24, .084, .084, M.red, x, .9, 0); return; }
  if (kind === 'lichtmast' || kind === 'camera' || kind === 'wifi_ap') {
    cyl(.05, 3.7, M.frame); cyl(.14, .12, M.concrete, 0, .06, 0); box(.65, .055, .25, M.frame, .2, 3.72, 0); box(.43, .02, .19, M.warm, .2, 3.69, 0);
    if (kind === 'camera') { box(.14, .12, .28, M.white, .27, 3.45, .13); cyl(.055, .015, M.glass, .27, 3.45, .28, Math.PI / 2); }
    return;
  }
  box(.44, 1.25, .28, M.frame); box(.31, .65, .035, M.concrete, 0, .77, .16); box(.17, .15, .025, M.glass, 0, 1, .19);
  for (const x of [-.09, .09]) cyl(.045, .025, M.rubber, x, .6, .2, Math.PI / 2);
}
function picnic() {
  for (const x of [-.67, .67]) { box(.075, .75, 1.5, M.frame, x, .46, 0); }
  for (let z = -.36; z < .4; z += .17) box(2, .07, .155, M.wood, 0, .88, z);
  for (const z of [-.72, .72]) box(2, .07, .33, M.wood, 0, .5, z);
}
function playground() {
  for (const x of [-1.4, .1]) for (const z of [-1, .5]) cyl(.09, 2.8, M.wood, x, 1.4, z);
  box(1.8, .1, 1.8, M.deck, -.65, 1.4, -.25); mesh(new T.ConeGeometry(1.45, .8, 4), M.roof, -.65, 3.1, -.25, 0, Math.PI / 4);
  const slide = box(.7, .08, 2.4, M.steel, -.65, .85, 1.57); slide.rotation.x = .55;
  for (let i = 0; i < 6; i++) box(.55, .07, .16, M.wood, .55, .16 + i * .22, -.25);
}
function optimize(group) {
  group.updateMatrixWorld(true); const parts = new Map();
  group.traverse(o => { if (o.isMesh) { const key = o.material.name; if (!parts.has(key)) parts.set(key, { mat: o.material, geos: [] }); parts.get(key).geos.push(o.geometry.clone().applyMatrix4(o.matrixWorld)); } });
  const result = new T.Group();
  for (const { mat, geos } of parts.values()) { const merged = mergeGeometries(geos.map(g => g.index ? g.toNonIndexed() : g), false); const m = new T.Mesh(merged, mat); m.name = mat.name; result.add(m); }
  return result;
}
const definitions = {
  ...tvrPoolModels({T,M,box,cyl,mesh,beam}),
  ...builderModels({T,M,box,cyl,mesh,beam,glazing,chair,deck,caravan}),
  'lodge-terras': () => lodge(), 'chalet-kap': () => lodge(true), 'sanitair-unit': () => lodge(false, true), 'receptie': () => lodge(false, false, true),
  'wellness-hottub': tub, 'barrel-sauna': sauna, 'camperplaats': caravan, 'glamping-tent': tent,
  'loofboom': () => tree(), 'den': () => tree(true), 'haag': hedge, 'picknicktafel': picnic, 'speeltoestel': playground,
  'servicezuil': () => technical('servicezuil'), 'lichtmast': () => technical('lichtmast'), 'slagboom': () => technical('slagboom'), 'camera': () => technical('camera'),
};
const manifest = [];
for (const [name, build] of Object.entries(definitions)) {
  if (name.startsWith('_')) continue;
  root = new T.Group(); build(); const model = optimize(root); model.name = name;
  const bounds = new T.Box3().setFromObject(model); const size = bounds.getSize(new T.Vector3());
  const data = await new GLTFExporter().parseAsync(model, { binary: true, onlyVisible: true });
  await fs.writeFile(path.join(out, name + '.glb'), Buffer.from(data));
  manifest.push({ name, file: name + '.glb', bytes: data.byteLength, size_m: size.toArray(), meshes: model.children.length, origin: 'RECRA-authored architectural concept, not supplier BIM' });
  console.log(name, data.byteLength, 'bytes', model.children.length, 'material batches');
}
await fs.writeFile(path.join(out, 'manifest.json'), JSON.stringify(manifest, null, 2));