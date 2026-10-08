import * as T from 'three';

const textures = new Map();
export const parkTexture = (kind) => {
  if (textures.has(kind)) return textures.get(kind);
  const canvas = document.createElement('canvas'); canvas.width = canvas.height = 256;
  const ctx = canvas.getContext('2d');
  const colors = { grass: '#a2af89', sand: '#d5cfb6', gravel: '#c2bda9', asphalt: '#7c827d', pavers: '#c6c6ba', wood: '#ccbca1', water: '#bccdcc' };
  ctx.fillStyle = colors[kind] || colors.grass; ctx.fillRect(0, 0, 256, 256);
  let seed = 1234;
  const random = () => { seed = seed * 16807 % 2147483647; return seed / 2147483647; };
  for (let i = 0; i < 14500; i++) {
    const x = random() * 256, y = random() * 256;
    ctx.fillStyle = random() > .5 ? `rgba(255,255,236,${random() * .17})` : `rgba(38,55,31,${random() * .15})`;
    ctx.fillRect(x, y, kind === 'wood' ? .7 : 1 + random() * 2, kind === 'wood' ? 6 + random() * 70 : kind === 'grass' ? 3 : 1.5);
  }
  if (kind === 'pavers') { ctx.strokeStyle = '#999f9544'; ctx.lineWidth = 1; for (let y = 0; y < 256; y += 32) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(256, y); ctx.stroke(); for (let x = y % 64 ? -32 : 0; x < 256; x += 64) { ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y + 32); ctx.stroke(); } } }
  const texture = new T.CanvasTexture(canvas); texture.wrapS = texture.wrapT = T.RepeatWrapping; texture.colorSpace = T.SRGBColorSpace; texture.anisotropy = 4;
  textures.set(kind, texture); return texture;
};
export const surfaceModel = (item) => {
  const group = new T.Group(), key = item.type_key || item.key;
  const water = ['vijver', 'zwembad'].includes(key);
  const map = parkTexture(key === 'weg' ? 'asphalt' : key === 'pad' ? 'gravel' : key === 'terras' ? 'pavers' : water ? 'water' : 'grass').clone();
  map.repeat.set(item.w_m / (water ? 5 : 2), item.h_m / (water ? 5 : 2));
  const material = new T.MeshStandardMaterial({ color: water ? '#518e91' : '#ffffff', map, roughness: water ? .19 : .95, metalness: water ? .28 : 0 });
  let geo;
  if (key === 'vijver') {
    const shape = new T.Shape();
    for (let i = 0; i <= 48; i++) { const a = i / 48 * Math.PI * 2, r = 1 + Math.sin(a * 3) * .06; const x = Math.cos(a) * item.w_m / 2 * r / 1.06, y = Math.sin(a) * item.h_m / 2 * r / 1.06; if (i === 0) shape.moveTo(x,y); else shape.lineTo(x,y); }
    geo = new T.ShapeGeometry(shape); geo.rotateX(-Math.PI / 2);
  } else { geo = new T.PlaneGeometry(item.w_m, item.h_m); geo.rotateX(-Math.PI / 2); }
  const mesh = new T.Mesh(geo, material); mesh.position.y = key === 'grasveld' ? .018 : water ? .06 : .04; mesh.receiveShadow = true; group.add(mesh);
  if (key === 'zwembad') {
    const mat = new T.MeshStandardMaterial({ color: '#dedbca', roughness: .85 });
    [[item.w_m+.5,.25,0,item.h_m/2+.125],[item.w_m+.5,.25,0,-item.h_m/2-.125],[.25,item.h_m,-item.w_m/2-.125,0],[.25,item.h_m,item.w_m/2+.125,0]].forEach(([w,d,x,z]) => { const edge = new T.Mesh(new T.BoxGeometry(w,.12,d),mat); edge.position.set(x,.06,z); edge.receiveShadow=true;group.add(edge); });
  }
  group.userData.surface = true; group.userData.water = water; return group;
};