// Lightweight 3D viewer for the home page teaser: one car, live paint, slow orbit.
// Uses the same models and studio lighting as the full Build Studio (/studio/).
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';

export const TEASER_CARS = {
  'ferrari-f8': { label: 'Ferrari F8 Tributo', len: 4.61, paint: ['Ferrari_F8TributoRewardRecycled_2020Paint_Material'] },
  'mclaren-570s': { label: 'McLaren 570S', len: 4.53, paint: ['carpaint'] },
  'audi-r8': { label: 'Audi R8', len: 4.43, paint: ['body'] },
  'ferrari-roma': { label: 'Ferrari Roma', len: 4.66, paint: ['Ferrari_RomaRewardRecycled_2020Paint_Material'] },
  'lamborghini-revuelto': { label: 'Lamborghini Revuelto', len: 4.95, paint: ['Body'] },
  'porsche-taycan': { label: 'Porsche Taycan', len: 4.96, paint: ['por_taycan_paint'] },
  'mercedes-benz-mersedes-g63': { label: 'Mercedes-AMG G 63', len: 4.87, paint: ['bodypaint'] },
  'bmw-x5': { label: 'BMW X5', len: 4.94, paint: ['Marina_Bay_Blue_Metallic'] },
  'bmw-m3': { label: 'BMW M3', len: 4.79, paint: ['m3g81law'] },
  'nissan-gt-r': { label: 'Nissan GT-R', len: 4.60, paint: ['Material.001'] },
  'rolls-royce-phantom': { label: 'Rolls-Royce Phantom', len: 5.76, paint: ['car_body_in'] },
};
export const FINISHES = {
  gloss: { m: .35, r: .28, cc: 1, ccr: .03 },
  metallic: { m: .75, r: .32, cc: 1, ccr: .03 },
  satin: { m: .45, r: .48, cc: .35, ccr: .45 },
  matte: { m: .3, r: .72, cc: 0, ccr: .8 },
};

function studioEnv(renderer) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const s = new THREE.Scene();
  const room = new THREE.Mesh(new THREE.BoxGeometry(40, 14, 40), new THREE.MeshBasicMaterial({ color: 0x020203, side: THREE.BackSide }));
  room.position.y = 6; s.add(room);
  const lm = v => new THREE.MeshBasicMaterial({ color: new THREE.Color(v, v, v), side: THREE.DoubleSide });
  for (let i = -3; i <= 3; i++) { const st = new THREE.Mesh(new THREE.PlaneGeometry(.55, 26), lm(i === 0 ? 7 : 4.2)); st.rotation.x = Math.PI / 2; st.position.set(i * 2.1, 12.5, 0); s.add(st); }
  for (const x of [-15, 15]) { const b = new THREE.Mesh(new THREE.PlaneGeometry(20, 3.2), lm(1.6)); b.position.set(x, 4, 0); b.rotation.y = x > 0 ? -Math.PI / 2 : Math.PI / 2; s.add(b); }
  const back = new THREE.Mesh(new THREE.PlaneGeometry(18, 5), lm(1.1)); back.position.set(0, 5, -19); s.add(back);
  const red = new THREE.Mesh(new THREE.PlaneGeometry(24, .25), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, .16, .14), side: THREE.DoubleSide }));
  red.position.set(0, .9, -19.5); s.add(red);
  const tex = pmrem.fromScene(s, .025).texture;
  s.traverse(o => { if (o.isMesh) { o.geometry.dispose(); o.material.dispose(); } });
  pmrem.dispose();
  return tex;
}

function radialTex(stops) {
  const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d');
  const g = x.createRadialGradient(128, 128, 0, 128, 128, 128); stops.forEach(([o, col]) => g.addColorStop(o, col));
  x.fillStyle = g; x.fillRect(0, 0, 256, 256); return new THREE.CanvasTexture(c);
}

export function createViewer(canvas, { base = '/studio/assets/cars/', pixelRatio = Math.min(devicePixelRatio, 1.75), preserve = false, autoRotate = true, interactive = true } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: preserve, powerPreference: 'high-performance' });
  renderer.setPixelRatio(pixelRatio);
  renderer.toneMapping = THREE.AgXToneMapping;
  renderer.toneMappingExposure = 1;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.setClearColor(0x000000, 0);
  const scene = new THREE.Scene();
  scene.environment = studioEnv(renderer);
  const camera = new THREE.PerspectiveCamera(30, 1, .1, 200);
  camera.position.set(7.6, 1.9, 5.6);
  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true; controls.dampingFactor = .07; controls.enablePan = false; controls.enableZoom = false;
  controls.minPolarAngle = Math.PI * .28; controls.maxPolarAngle = Math.PI * .48; controls.target.set(0, .55, 0);
  controls.autoRotate = autoRotate; controls.autoRotateSpeed = .55; controls.enabled = interactive;

  const floor = new THREE.Mesh(new THREE.CircleGeometry(9, 72), new THREE.MeshStandardMaterial({ color: 0x060607, roughness: .34, metalness: .1, envMapIntensity: .28, alphaMap: radialTex([[0, '#fff'], [.3, '#8a8a8a'], [.65, '#151515'], [1, '#000']]), transparent: true, depthWrite: false }));
  floor.rotation.x = -Math.PI / 2; scene.add(floor);
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: radialTex([[0, 'rgba(0,0,0,.95)'], [.55, 'rgba(0,0,0,.75)'], [1, 'rgba(0,0,0,0)']]), transparent: true, depthWrite: false }));
  shadow.rotation.x = -Math.PI / 2; shadow.position.y = .003; scene.add(shadow);

  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const root = new THREE.Group(); scene.add(root);
  let car = null, paintMats = [], running = true, raf = 0, onFrame = null;

  function size() {
    const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return;
    renderer.setSize(w, h, false); camera.aspect = w / h;
    // keep the whole car in frame on narrow screens
    camera.fov = w / h < 1 ? 40 : w / h < 1.4 ? 31 : 25;
    camera.updateProjectionMatrix();
  }
  const ro = new ResizeObserver(size); ro.observe(canvas); size();

  async function load(id, onProgress) {
    const def = TEASER_CARS[id];
    const gltf = await loader.loadAsync(base + id + '.glb', e => e.total && onProgress && onProgress(e.loaded / e.total));
    const model = gltf.scene;
    let box = new THREE.Box3().setFromObject(model);
    const s = box.getSize(new THREE.Vector3());
    model.scale.multiplyScalar(def.len / Math.max(s.x, s.z));
    box = new THREE.Box3().setFromObject(model);
    const c = box.getCenter(new THREE.Vector3());
    model.position.sub(new THREE.Vector3(c.x, box.min.y, c.z));
    model.updateMatrixWorld(true);
    const d = new THREE.Box3().setFromObject(model).getSize(new THREE.Vector3());
    shadow.scale.set(d.x * 1.35, d.z * 1.25, 1);
    const set = new Set(def.paint), map = new Map(); paintMats = [];
    model.traverse(o => {
      if (!o.isMesh) return;
      const arr = Array.isArray(o.material) ? o.material : [o.material];
      const next = arr.map(m => {
        if (!set.has(m.name)) return m;
        if (!map.has(m.uuid)) {
          const p = new THREE.MeshPhysicalMaterial({ color: m.color.clone(), metalness: m.metalness, roughness: m.roughness, clearcoat: 1, clearcoatRoughness: .03 });
          for (const k of ['map', 'normalMap', 'aoMap']) if (m[k]) p[k] = m[k];
          p.userData.stock = m.color.clone(); map.set(m.uuid, p); paintMats.push(p);
        }
        return map.get(m.uuid);
      });
      o.material = Array.isArray(o.material) ? next : next[0];
    });
    if (car) { root.remove(car); car.traverse(o => { if (o.isMesh) { o.geometry.dispose(); (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => m.dispose && m.dispose()); } }); }
    car = model; root.add(model);
    return def;
  }

  function paint(hex, fin = 'gloss') {
    const f = FINISHES[fin] || FINISHES.gloss;
    for (const m of paintMats) { m.color.set(hex); m.metalness = f.m; m.roughness = f.r; m.clearcoat = f.cc; m.clearcoatRoughness = f.ccr; m.needsUpdate = true; }
  }

  function loop() { if (!running) return; raf = requestAnimationFrame(loop); controls.update(); renderer.render(scene, camera); onFrame && onFrame(); }
  loop();

  return {
    load, paint, renderer, camera, controls, scene,
    set onFrame(fn) { onFrame = fn; },
    setView(az, el = .22, dist = 9.4) { camera.position.set(Math.sin(az) * dist * Math.cos(el), .55 + Math.sin(el) * dist, Math.cos(az) * dist * Math.cos(el)); controls.update(); },
    pause() { running = false; cancelAnimationFrame(raf); },
    resume() { if (!running) { running = true; loop(); } },
    renderOnce() { controls.update(); renderer.render(scene, camera); },
  };
}
