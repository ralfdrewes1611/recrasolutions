import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';

// Read-only 3D-weergave van de ingerichte FEC-hal.
// Props: placedItems, zones, fecProducts, canvasW, canvasH, pxPerM, ceilingHeight
export default function FecHall3D({ placedItems, zones, fecProducts, canvasW, canvasH, pxPerM, ceilingHeight = 5 }) {
  const mountRef = useRef(null);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;
    let disposed = false;
    let raf = 0;

    const W = mount.clientWidth || 800;
    const H = mount.clientHeight || 500;
    const hallW = canvasW / pxPerM;   // meters
    const hallD = canvasH / pxPerM;   // meters
    const maxDim = Math.max(hallW, hallD);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#eef2ee');

    const cam = new THREE.PerspectiveCamera(50, W / H, 0.1, maxDim * 20);
    cam.position.set(hallW * 0.15, maxDim * 1.05, hallD * 1.0);

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(W, H);
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    mount.appendChild(renderer.domElement);

    const controls = new OrbitControls(cam, renderer.domElement);
    controls.target.set(0, 0, 0);
    controls.enableDamping = true;
    controls.maxPolarAngle = Math.PI / 2.05;
    controls.update();

    scene.add(new THREE.AmbientLight(0xffffff, 0.85));
    const dir = new THREE.DirectionalLight(0xffffff, 0.9);
    dir.position.set(maxDim, maxDim * 1.5, maxDim);
    scene.add(dir);

    // Vloer
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(hallW, hallD),
      new THREE.MeshStandardMaterial({ color: '#f7f4ec' })
    );
    floor.rotation.x = -Math.PI / 2;
    scene.add(floor);
    const grid = new THREE.GridHelper(maxDim, Math.max(4, Math.round(maxDim)), 0xcdd6cf, 0xe3e8e2);
    scene.add(grid);

    // Wanden (dun, laag, ter oriëntatie)
    const wallMat = new THREE.MeshStandardMaterial({ color: '#dfe4dc', transparent: true, opacity: 0.35, side: THREE.DoubleSide });
    const wallH = Math.min(ceilingHeight, 6);
    const mkWall = (w, d, x, z) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, wallH, d), wallMat);
      m.position.set(x, wallH / 2, z);
      scene.add(m);
    };
    mkWall(hallW, 0.1, 0, -hallD / 2);
    mkWall(hallW, 0.1, 0, hallD / 2);
    mkWall(0.1, hallD, -hallW / 2, 0);
    mkWall(0.1, hallD, hallW / 2, 0);

    // px (canvas) -> wereld (meters), hal gecentreerd op origin
    const toWorldX = (px, wM) => (px / pxPerM) - hallW / 2 + wM / 2;
    const toWorldZ = (py, dM) => (py / pxPerM) - hallD / 2 + dM / 2;

    // Zones als gekleurde vloervlakken
    (zones || []).forEach(z => {
      const zw = z.w / pxPerM, zd = z.h / pxPerM;
      const patch = new THREE.Mesh(
        new THREE.PlaneGeometry(zw, zd),
        new THREE.MeshStandardMaterial({ color: z.color, transparent: true, opacity: 0.18 })
      );
      patch.rotation.x = -Math.PI / 2;
      patch.position.set(toWorldX(z.x, zw), 0.02, toWorldZ(z.y, zd));
      scene.add(patch);
    });

    // Geplaatste attracties als blokken, foto op bovenzijde
    const loader = new THREE.TextureLoader();
    const catColor = { arcade: '#8b5cf6', karting: '#ef4444', interactive: '#f59e0b', indoor_play: '#10b981', horeca: '#f97316', entree: '#6366f1', routing: '#94a3b8' };
    (placedItems || []).forEach(it => {
      const product = (fecProducts || []).find(fp => fp.id === it.product_id);
      if (!product) return;
      const rot = it.rotation === 90;
      const bw = rot ? it.h_m : it.w_m;
      const bd = rot ? it.w_m : it.h_m;
      const bh = Math.max(1.2, product.min_height_m || 2.5);
      const color = catColor[product.category] || '#64748b';
      const side = new THREE.MeshStandardMaterial({ color });
      let mats = side;
      if (product.image) {
        const top = new THREE.MeshStandardMaterial({ color: '#ffffff' });
        loader.load(product.image, (tex) => { if (!disposed) { top.map = tex; top.needsUpdate = true; } }, undefined, () => {});
        mats = [side, side, top, side, side, side];
      }
      const box = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bd), mats);
      box.position.set(toWorldX(it.x, bw), bh / 2, toWorldZ(it.y, bd));
      const edges = new THREE.LineSegments(
        new THREE.EdgesGeometry(box.geometry),
        new THREE.LineBasicMaterial({ color: 0x1a1a1a, transparent: true, opacity: 0.2 })
      );
      box.add(edges);
      scene.add(box);
    });

    const animate = () => {
      if (disposed) return;
      controls.update();
      renderer.render(scene, cam);
      raf = requestAnimationFrame(animate);
    };
    animate();

    const onResize = () => {
      const w = mount.clientWidth, h = mount.clientHeight;
      if (!w || !h) return;
      cam.aspect = w / h; cam.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    const ro = new ResizeObserver(onResize);
    ro.observe(mount);

    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      ro.disconnect();
      controls.dispose();
      renderer.dispose();
      scene.traverse(o => {
        if (o.geometry) o.geometry.dispose();
        if (o.material) { const m = Array.isArray(o.material) ? o.material : [o.material]; m.forEach(x => { if (x.map) x.map.dispose(); x.dispose(); }); }
      });
      if (renderer.domElement && renderer.domElement.parentNode) renderer.domElement.parentNode.removeChild(renderer.domElement);
    };
  }, [placedItems, zones, fecProducts, canvasW, canvasH, pxPerM, ceilingHeight]);

  return <div ref={mountRef} className="w-full h-full" data-testid="fec-hall-3d" />;
}
