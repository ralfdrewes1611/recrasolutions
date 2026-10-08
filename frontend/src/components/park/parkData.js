export const DEFAULT_MODELS = {
  chalet: 'lodge-terras', lodge_kap: 'chalet-kap', glamping: 'glamping-tent', sanitair: 'sanitair-unit', receptie: 'receptie', horeca: 'receptie', techniek_ruimte: 'sanitair-unit',
  camperplaats: 'camperplaats', hottub: 'wellness-hottub', sauna: 'barrel-sauna', boom: 'loofboom', den: 'den', haag: 'haag', picknicktafel: 'picknicktafel',
  speeltoestel: 'speeltoestel', laadpaal: 'servicezuil', sensor_temp: 'servicezuil', sensor_energie: 'servicezuil', sensor_water: 'servicezuil', afvalpunt: 'servicezuil',
  camera: 'camera', wifi_ap: 'lichtmast', lichtmast: 'lichtmast', sfeerlicht: 'lichtmast', slagboom: 'slagboom',
};
export const modelUrl = (item) => item.model_glb || (DEFAULT_MODELS[item.type_key || item.key] ? `/park/models/${DEFAULT_MODELS[item.type_key || item.key]}.glb` : '');
export const parkId = () => crypto.randomUUID();
export const isSurface = (item) => ['weg', 'pad', 'terras', 'vijver', 'grasveld', 'zwembad'].includes(item.type_key || item.key);
export const emptyPark = (name = 'Mijn parkontwerp') => ({ id: null, name, base_image: '', scale_m_per_px: .1, canvas_w: 900, canvas_h: 600, elements: [], dxf: null, dxf_layers: {}, dxf_walls: true, dxf_wall_height: 2.6, terrain_style: 'grass', show_base_plan: true, snap_m: .5 });
export const constrainPosition = (el, x, y, project) => {
  const sc = project.scale_m_per_px;
  const step = project.snap_m ? project.snap_m / sc : 0;
  const snap = n => step ? Math.round(n / step) * step : n;
  const angle = (el.rotation || 0) * Math.PI / 180;
  const rx = (Math.abs(Math.cos(angle)) * el.w_m + Math.abs(Math.sin(angle)) * el.h_m) / sc / 2;
  const ry = (Math.abs(Math.sin(angle)) * el.w_m + Math.abs(Math.cos(angle)) * el.h_m) / sc / 2;
  const cx = Math.max(rx, Math.min(project.canvas_w - rx, snap(x) + el.w_m / sc / 2));
  const cy = Math.max(ry, Math.min(project.canvas_h - ry, snap(y) + el.h_m / sc / 2));
  return { x: cx - el.w_m / sc / 2, y: cy - el.h_m / sc / 2 };
};
export const elementFromPalette = (item, project, point) => {
  const el = { ...item, id: parkId(), type_key: item.key, label: item.label, categorie: item.categorie, leverancier: item.leverancier || '', w_m: item.w_m, h_m: item.h_m, height_m: item.height_m, rotation: 0, color: item.color, model_glb: modelUrl(item), finish: 'natural', locked: false, linked_pitch_ids: [] };
  return { ...el, ...constrainPosition(el, (point?.x ?? project.canvas_w / 2) - el.w_m / project.scale_m_per_px / 2, (point?.y ?? project.canvas_h / 2) - el.h_m / project.scale_m_per_px / 2, project) };
};
export const examplePark = (palette) => {
  const p = { ...emptyPark('Bosrand · voorbeeldpark'), canvas_w: 640, canvas_h: 440, terrain_style: 'grass' };
  const catalog = Object.values(palette || {}).flat();
  const add = (key, x, y, extra = {}) => {
    const item = catalog.find(i => i.key === key); if (!item) return;
    const el = elementFromPalette(item, p, { x: x * 10, y: y * 10 }); p.elements.push({ ...el, ...extra });
  };
  add('weg', 31, 22, { w_m: 4, h_m: 39, x: 290, y: 20 });
  add('weg', 31, 25, { w_m: 50, h_m: 3.5, x: 50, y: 232.5 });
  add('vijver', 51, 34, { w_m: 14, h_m: 9, x: 440, y: 295 });
  [[13, 10], [13, 33], [23, 10], [44, 10]].forEach(([x, y], i) => add(i === 2 ? 'lodge_kap' : 'chalet', x, y, { w_m: 8.4, h_m: 6.8, height_m: i === 2 ? 4.5 : 3.5 }));
  add('glamping', 54, 11); add('sanitair', 40, 32, { rotation: 180 });
  add('hottub', 22, 33); add('sauna', 25, 38);
  add('camperplaats', 11, 19); add('camperplaats', 22, 19);
  [[13, 15.5], [23, 15.5], [44, 16], [54, 17], [13, 28], [40, 27]].forEach(([x, y]) => add('pad', x, y, { h_m: 7 }));
  add('picknicktafel', 48, 24); add('lichtmast', 28, 21); add('lichtmast', 34, 27); add('slagboom', 31, 41);
  [[4,4],[8,3],[17,3],[27,4],[38,3],[49,3],[60,5],[60,16],[61,26],[60,38],[55,41],[43,40],[34,40],[7,39],[3,32],[4,21],[4,12],[19,39],[37,18]].forEach(([x,y],i) => add(i%3 ? 'boom' : 'den',x,y));
  [[8,13.5],[18,13.5],[22,5.5],[43,5.5],[55,6.5],[8,30]].forEach(([x,y]) => add('haag',x,y));
  return p;
};