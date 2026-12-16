import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { RGBELoader } from 'three/addons/loaders/RGBELoader.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GroundedSkybox } from 'three/addons/objects/GroundedSkybox.js';
import { MeshSurfaceSampler } from 'three/addons/math/MeshSurfaceSampler.js';
import { HorizontalBlurShader } from 'three/addons/shaders/HorizontalBlurShader.js';
import { VerticalBlurShader } from 'three/addons/shaders/VerticalBlurShader.js';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { PRICES, VAT, WA } from './prices.js';
import { STYLES, SPOKES, DEPTH, buildWheel, buildTyre, measureWheels } from './forged.js';

/* =====================================================================
   1. DATA
   ===================================================================== */
// Models and lighting ship with the site (assets/). The public mirrors are a backup only.
const MODEL_BASES = ['./assets/cars/'];
const HDR_BASES = ['./assets/env/', 'https://raw.githubusercontent.com/mrdoob/three.js/r169/examples/textures/equirectangular/'];

// engine: cyl, unev (firing irregularity → burble), red (redline rpm), turbo
const CARS = [
  { id:'mercedes-benz-mersedes-g63', brand:'Mercedes-AMG', name:'G 63', cat:'suv', len:4.87, paint:['bodypaint'], over:{}, front:1,
    engine:{ label:'4.0 V8 biturbo', cyl:8, unev:.34, red:6500, turbo:true }, credit:['Mercedes-Benz G63 AMG','Black Snow','https://sketchfab.com/3d-models/none-e5e2a1d2238048a1a494b3df983c16bb'] },
  { id:'ferrari-f8', brand:'Ferrari', name:'F8 Tributo', cat:'super', len:4.61, paint:['Ferrari_F8TributoRewardRecycled_2020Paint_Material'], over:{}, front:1,
    engine:{ label:'3.9 V8 twin-turbo', cyl:8, unev:.04, red:8000, turbo:true }, credit:['2020 Ferrari F8 Tributo','Ddiaz Design','https://sketchfab.com/3d-models/8a86c4d634f64f8b8ee836bc93fa6ac8'] },
  { id:'ferrari-roma', brand:'Ferrari', name:'Roma', cat:'super', len:4.66, paint:['Ferrari_RomaRewardRecycled_2020Paint_Material'], over:{ 'CHROME':'chrome' }, front:1,
    engine:{ label:'3.9 V8 twin-turbo', cyl:8, unev:.04, red:7500, turbo:true }, credit:['2020 Ferrari Roma','Ddiaz Design','https://sketchfab.com/3d-models/cbc0c13c0fb54fc8bbfa79a9ff99e3aa'] },
  { id:'lamborghini-revuelto', brand:'Lamborghini', name:'Revuelto', cat:'super', len:4.95, paint:['Body'], over:{ 'Taillight_glass':'light','Headlight_glass(\\.001)?':'light','Turning_light_glass':'light','material':'rim' }, front:1,
    engine:{ label:'6.5 V12', cyl:12, unev:.02, red:9500, turbo:false }, credit:['Free Lamborghini Revuelto','ALIEEEN','https://sketchfab.com/3d-models/none-cf52245eb68f48daa909c7ad2a8deaa3'] },
  { id:'mclaren-570s', brand:'McLaren', name:'570S Spider', cat:'super', len:4.53, paint:['carpaint'], over:{ 'material':'rim' }, front:1,
    engine:{ label:'3.8 V8 twin-turbo', cyl:8, unev:.04, red:8500, turbo:true }, credit:['2018 McLaren 570S Spider','Ddiaz Design','https://sketchfab.com/3d-models/a504090e516f44608e35160953b61fcd'] },
  { id:'audi-r8', brand:'Audi', name:'R8', cat:'super', len:4.43, paint:['body'], over:{ 'material':'rim' }, front:1,
    engine:{ label:'5.2 V10', cyl:10, unev:.08, red:8700, turbo:false }, credit:['Audi R8','wallon','https://sketchfab.com/3d-models/none-e17e438f076f4427a58d93aa779edaed'] },
  { id:'porsche-taycan', brand:'Porsche', name:'Taycan Turbo S', cat:'sport', len:4.96, paint:['por_taycan_paint'], over:{}, front:1,
    engine:{ label:'Dual-motor electric', electric:true, red:16000 }, credit:['Porsche Taycan Turbo S (Project Cars 3)','VuckyZ','https://sketchfab.com/3d-models/05d7951204e84686ba12625c66d7a8b7'] },
  { id:'bmw-x5', brand:'BMW', name:'X5 M Competition', cat:'suv', len:4.94, paint:['Marina_Bay_Blue_Metallic'], over:{}, front:1,
    engine:{ label:'4.4 V8 twin-turbo', cyl:8, unev:.28, red:6800, turbo:true }, credit:['2020 BMW X5 M Competition','David_Holiday','https://sketchfab.com/3d-models/9b211d525797457e988c903f67d0b753'] },
  { id:'bmw-m3', brand:'BMW', name:'M3 Competition Touring', cat:'sport', len:4.79, paint:['m3g81law'],
    over:{ 'm3g81law_Wheel1A_Rim':'rim','m3g81law_Glass_Red':'light','m3g81law_Glass_Saphir':'light','m3g81law_taillight':'light','m3g81law_running_rear':'light','m3g81law_headlight_(low|high)':'light' }, front:1,
    engine:{ label:'3.0 straight-six twin-turbo', cyl:6, unev:.02, red:7200, turbo:true }, credit:['BMW M3 Competition Touring (G81)','Black Snow','https://sketchfab.com/3d-models/e2a4d608b2034e639c7eb6a2ef8dbfa1'] },
  { id:'nissan-gt-r', brand:'Nissan', name:'Skyline GT-R R34', cat:'sport', len:4.60, paint:['Material.001'],
    over:{ 'Material':'light','Material\\.006':'glass','Material\\.015':'light','Material\\.009':'light','Material\\.012':'rim','Material\\.010':'tire' }, front:1,
    engine:{ label:'2.6 straight-six twin-turbo', cyl:6, unev:.03, red:8000, turbo:true }, credit:['Nissan Skyline R34 GT-R','Lexyc16','https://sketchfab.com/3d-models/ff8fb2251dfa4bb9979e7022c5a6666c'] },
  { id:'rolls-royce-phantom', brand:'Rolls-Royce', name:'Phantom', cat:'lux', len:5.76, paint:['car_body_in'], over:{ 'mettal_in_w':'chrome','back_glass_rim':'none','front_glass_rim':'none' }, front:1,
    engine:{ label:'6.75 V12 twin-turbo', cyl:12, unev:.01, red:6000, turbo:true }, credit:['Rolls-Royce Phantom','Jaggu_wrld','https://sketchfab.com/3d-models/1a2f117c8f1b4324b5a5dd70d38d396b'] },
  { id:'aston-martin-db11', brand:'Aston Martin', name:'DB11', cat:'super', len:4.74, paint:['amdb11'], over:{}, front:1,
    engine:{ label:'5.2 V12 twin-turbo', cyl:12, unev:.02, red:7000, turbo:true }, credit:['Aston Martin db11','Black Snow','https://sketchfab.com/3d-models/0ce56f01b1ff40b3a4e36bc56873dbc7'] },
  { id:'aston-martin-vantage', brand:'Aston Martin', name:'Vantage Roadster', cat:'sport', len:4.47, paint:['Coloured','OEMPaint'], over:{}, front:1,
    engine:{ label:'4.0 V8 twin-turbo', cyl:8, unev:.05, red:7000, turbo:true }, credit:['Aston Martin Vantage Roadster','vecarz','https://sketchfab.com/3d-models/dbdd5aadc1d64df289f65fc0f6da3c07'] },
  { id:'bugatti-chiron', brand:'Bugatti', name:'Chiron Profilée', cat:'lux', len:4.54, paint:['Meshpart128Mtl','Meshpart71Mtl'], rotY:Math.PI / 2, over:{}, front:1,
    engine:{ label:'8.0 W16 quad-turbo', cyl:16, unev:.01, red:6900, turbo:true }, credit:['2023 Bugatti Chiron Profilee','DisneyCars','https://sketchfab.com/3d-models/6da5092ee455446cb050e4c6b4a3ac05'] },
  { id:'cadillac-escalade', brand:'Cadillac', name:'Escalade', cat:'suv', len:5.38, paint:['car_body'], over:{}, front:1,
    engine:{ label:'6.2 V8', cyl:8, unev:.3, red:6000, turbo:false }, credit:['2021 Cadillac Escalade Premium Luxury','rexrain studio','https://sketchfab.com/3d-models/d215f87bfd55479fa68683e545a0785b'] },
  { id:'ferrari-sf90-xx', brand:'Ferrari', name:'SF90 XX Stradale', cat:'super', len:4.85, paint:['Ferrari_SF90XXStradale_2024Paint_Material'], over:{}, front:1,
    engine:{ label:'4.0 V8 twin-turbo hybrid', cyl:8, unev:.04, red:8000, turbo:true }, credit:['2023 Ferrari SF90 XX Stradale','Ddiaz Design','https://sketchfab.com/3d-models/none-2c80c667232544649328cf3589921bcd'] },
  { id:'lamborghini-aventador-svj', brand:'Lamborghini', name:'Aventador SVJ', cat:'super', len:4.94, paint:['CARROSSERIE'], over:{}, front:1,
    engine:{ label:'6.5 V12', cyl:12, unev:.02, red:8700, turbo:false }, credit:['Lamborghini Aventador SVJ SDC','SDC PERFORMANCE','https://sketchfab.com/3d-models/none-784e4656aca649cca55d6b18740a19b2'] },
  { id:'land-rover-range-rover-sport', brand:'Land Rover', name:'Range Rover Sport SVR', cat:'suv', len:4.88, paint:['carPaint'], over:{}, front:1,
    engine:{ label:'5.0 V8 supercharged', cyl:8, unev:.25, red:6500, turbo:true }, credit:['Land Rover Range Rover Sport SVR','Mona x Supercars','https://sketchfab.com/3d-models/5462d65acb0e4dca8c20da82360261db'] },
  { id:'mclaren-720s', brand:'McLaren', name:'720S', cat:'super', len:4.54, paint:['body'], rotY:Math.PI / 2, over:{ 'rims':'rim','tyres':'tire' }, front:1,
    engine:{ label:'4.0 V8 twin-turbo', cyl:8, unev:.04, red:8500, turbo:true }, credit:['2017 Mclaren 720s','_shobh19','https://sketchfab.com/3d-models/f7bece69400f4640a4a3be746b44998b'] },
  { id:'mercedes-benz-mersedes-maybach', brand:'Mercedes-Maybach', name:'GLS 600', cat:'lux', len:5.21, paint:['/gls_paint/'], over:{}, front:1,
    engine:{ label:'4.0 V8 biturbo', cyl:8, unev:.1, red:6500, turbo:true }, credit:['Mercedes-Benz Maybach GLS 600','Black Snow','https://sketchfab.com/3d-models/none-34c4687ba8204efaa7551afea9f5689f'] },
  { id:'nissan-skyline-gtr', brand:'Nissan', name:'GT-R R35', cat:'sport', len:4.71, paint:['r35_paint'], over:{}, front:1,
    engine:{ label:'3.8 V6 twin-turbo', cyl:6, unev:.03, red:7100, turbo:true }, credit:['Nissan Skyline GTR r35','Black Snow','https://sketchfab.com/3d-models/none-7b142ea3376e4811a326256c59bbc7a2'] },
  { id:'porsche-911-carrera', brand:'Porsche', name:'911 Carrera 4S', cat:'sport', len:4.52, paint:['coat','paint'], over:{}, front:1,
    engine:{ label:'3.0 flat-six twin-turbo', cyl:6, unev:.06, red:7500, turbo:true }, credit:['Porsche 911 Carrera 4S','Lionsharp Studios','https://sketchfab.com/3d-models/none-d01b254483794de3819786d93e0e1ebf'], lic:'CC BY-SA 4.0' },
  { id:'porsche-gt3-rs', brand:'Porsche', name:'911 GT3 RS', cat:'sport', len:4.57, paint:['/carPaint/'], over:{}, front:1,
    engine:{ label:'4.0 flat-six', cyl:6, unev:.06, red:9000, turbo:false }, credit:['Porsche GT3 RS','Black Snow','https://sketchfab.com/3d-models/none-e738eae819c34d19a31dd066c45e0f3d'] },
  { id:'porsche-cayenne', brand:'Porsche', name:'Cayenne Turbo GT', cat:'suv', len:4.94, paint:['/Paint_Material/'], over:{}, front:1,
    engine:{ label:'4.0 V8 twin-turbo', cyl:8, unev:.2, red:6800, turbo:true }, credit:['2022 Porsche Cayenne Turbo GT','Ddiaz Design','https://sketchfab.com/3d-models/74fbea5a4dfc4197839fdd2bf654369a'] },
  { id:'rolls-royce-ghost', brand:'Rolls-Royce', name:'Ghost', cat:'lux', len:5.55, paint:['/rrghost_paint/'], over:{}, front:1,
    engine:{ label:'6.75 V12 twin-turbo', cyl:12, unev:.01, red:6000, turbo:true }, credit:['Rolls-Royce Ghost','Black Snow','https://sketchfab.com/3d-models/none-4a590f4afa094fa8b407a14db77a63a8'] },
];
const BRANDS = [...new Set(CARS.map(c => c.brand))];
const CAT = { sport:{ label:'Sports & sedan', mult:1 }, super:{ label:'Supercar', mult:1.15 }, suv:{ label:'SUV', mult:1.2 }, lux:{ label:'Ultra-luxury', mult:1.35 } };

const PALETTE = [
  ['Rosso Corsa','#B4141C'],['R one Red','#E4262C'],['Giallo Modena','#F2C21B'],['Arancio Borealis','#E2601C'],
  ['Verde Mantis','#7DBA2A'],['British Racing Green','#123E2B'],['Python Green','#3C8F55'],['Miami Blue','#1E9ED6'],
  ['Portimao Blue','#1D3F86'],['Midnight Blue','#121B33'],['Ultraviolet','#4B2A82'],['Ruby Star','#9D1B4E'],
  ['Nardo Grey','#7D8083'],['Frozen Grey','#55595C'],['Brooklyn Grey','#9EA2A1'],['Chalk','#D8D3C8'],
  ['Pure White','#F1F1EE'],['Pearl White','#E9E6DD'],['Silver','#B5B9BC'],['Champagne','#B8A07A'],
  ['Desert Sand','#B89A6B'],['Bronze','#7A5634'],['Obsidian','#121214'],['Jet Black','#050506'],
];
const FIN = {
  factory: { label:'Factory', sub:'As built' },
  gloss:   { label:'Gloss',    m:.05, r:.30, cc:1,   ccr:.03 },
  metallic:{ label:'Metallic', m:.78, r:.30, cc:1,   ccr:.02 },
  pearl:   { label:'Pearl',    m:.35, r:.26, cc:1,   ccr:.02, ir:.55, irIor:1.45, irT:[260,540] },
  satin:   { label:'Satin',    m:.45, r:.50, cc:.25, ccr:.45 },
  matte:   { label:'Matte',    m:.20, r:.82, cc:0,   ccr:.6 },
  chrome:  { label:'Chrome',   m:1,   r:.06, cc:.6,  ccr:.02 },
  shift:   { label:'Colour-shift', m:.6, r:.22, cc:1, ccr:.02, ir:1, irIor:2.0, irT:[180,820] },
};
const METHOD_FIN = { paint:['factory','gloss','metallic','pearl','satin','matte'], wrap:['gloss','metallic','satin','matte','chrome','shift'] };
const RIMS = [['Factory',null],['Gloss black','#0b0b0c',.3,.22],['Satin black','#111214',.4,.55],['Gunmetal','#3b3e42',.85,.32],['Bronze','#6d4c2a',.9,.3],['Silver','#c9ccd0',1,.25],['Chrome','#f2f2f2',1,.04],['Gold','#a8843b',1,.24],['Red','#b0141a',.4,.3]];
// R one Forged: finishes for the face and for the lip
const F_FINISH = [['Gloss black','#0b0b0c',.3,.16],['Satin black','#141517',.45,.5],['Gunmetal','#3a3d41',.9,.3],['Bronze','#6a4826',.9,.3],['Hyper silver','#b9bcc1',1,.2],['Brushed','#a6a9ae',1,.36],['Gold','#a8843b',1,.24],['Chrome','#f0f0f0',1,.04],['White','#e7e8ea',.1,.28]];
const F_LIP = [['Same as face',null],['Polished','#e8e9ec',1,.05],['Gloss black','#0b0b0c',.3,.14],['R one red','#c81e25',.45,.25],['Gold','#a8843b',1,.24]];
const CALIPERS = [['Factory',null],['Red','#c4161c'],['Yellow','#f2c21b'],['Blue','#1b4fb8'],['Lime','#9bd22a'],['Orange','#e2601c'],['Black','#0d0d0e']];
const TINT = [
  { k:'factory', label:'Factory', sub:'As delivered', op:null },
  { k:'t70', label:'70%', sub:'Light shade', op:.45 },
  { k:'t50', label:'50%', sub:'UAE road limit', op:.68 },
  { k:'t30', label:'30%', sub:'Preview only · above UAE limit', op:.84, preview:true },
  { k:'t15', label:'15%', sub:'Preview only · above UAE limit', op:.94, preview:true },
];
const STRIPES = { none:{ label:'None', sub:'Clean body' }, twin:{ label:'Twin stripes', sub:'Bonnet, roof, boot' }, single:{ label:'Centre stripe', sub:'One wide band' }, side:{ label:'Side stripe', sub:'Along the sills' } };
const STRIPE_COL = [['Gloss black','#0b0b0c'],['Pure white','#f1f1ee'],['R one red','#e4262c'],['Carbon grey','#3a3c40'],['Gold','#b8912e'],['Ice blue','#9fd4ff']];
const DROP = [['Stock',0,'Factory height'],['−20 mm',.02,'Lowering springs'],['−35 mm',.035,'Sport springs'],['−50 mm',.05,'Coilovers, adjustable']];
const DRL = [['White 6000K','white','#e8f0ff'],['Ice blue','ice','#9fd4ff'],['Amber','amber','#ffb347']];
// interior + engine departments
const SEAT_COL = [['Factory',null],['Nero','#141416'],['Rosso','#6c1316'],['Cognac','#7a4120'],['Crema','#d6c9b0'],['Blu notte','#1a2645'],['Grigio','#55585e']];
const STITCH_COL = [['Factory',null],['R one red','#e4262c'],['White','#efefe9'],['Yellow','#f2c230'],['Blue','#2f6fe0'],['Orange','#f07a1a']];
const ALC_COL = [['Factory',null],['Black','#19191b'],['Grey','#55575b'],['Red','#7a1518'],['Blue','#1e2c55']];
const BELT_COL = [['Factory',null],['Red','#c8202a'],['Yellow','#e9b81e'],['Blue','#2457c5'],['Orange','#e56a12']];
const TRIM = { factory:{ label:'Factory', sub:'As delivered' }, carbon:{ label:'Carbon fibre', sub:'Twill weave, gloss lacquer' }, piano:{ label:'Piano black', sub:'Deep gloss' }, alu:{ label:'Brushed aluminium', sub:'Satin metal' } };
const STAGES = [['Stock','Factory map'],['Stage 1','ECU remap only'],['Stage 2','Remap, intake, downpipes'],['Stage 3','Bigger turbos, fuel system, full build']];
const STAGE_GAIN = { turbo:[0, 18, 30, 55], na:[0, 6, 12, 40] };   // typical % gain, confirmed on our dyno
const BAY_COL = [['Factory',null,0,0],['Gloss black','#0d0d0e',.35,.22],['R one red','#c81e25',.25,.3],['Gold','#c9a24a',.95,.25],['Titanium','#8f949c',.95,.3]];

// Prices, VAT and the WhatsApp number live in js/prices.js

/* =====================================================================
   2. STATE
   ===================================================================== */
const DEFAULT = { car:'ferrari-f8', method:'paint', color:null, colorName:null, finish:'factory', ppf:'none', ceramic:'none',
  tint:'factory', headSmoke:false, drl:'white', lightsOn:false, tailSmoke:false, rim:0, caliper:0, chromeDelete:false, exhaust:'stock', env:'studio', stripe:'none', stripeCol:0, drop:0,
  seat:0, stitch:0, alc:0, belt:0, trim:'factory', stage:0, bay:0,
  wheel:'factory', fStyle:'monoblock', fSpokes:5, fDepth:2, fFinish:0, fTwo:true, fLip:1, fSize:0 };
const SHARED = location.hash.startsWith('#b=');
let S = { ...DEFAULT };
try { const h = location.hash.slice(1); if (h.startsWith('b=')) S = { ...DEFAULT, ...JSON.parse(decodeURIComponent(atob(h.slice(2)))) }; } catch (e) {}
if (!CARS.find(c => c.id === S.car)) S.car = DEFAULT.car;
// deep links from the website: /studio/?car=bmw-m3&color=CFE0FF&finish=satin&step=wheels
const Q = new URLSearchParams(location.search);
let DEEP = false, DEEP_STEP = null;
if (!SHARED){
  if (Q.get('car') && CARS.find(c => c.id === Q.get('car'))){ S.car = Q.get('car'); DEEP = true; }
  if (/^[0-9a-f]{6}$/i.test(Q.get('color') || '')){ S.color = '#' + Q.get('color').toUpperCase(); S.colorName = 'Custom · ' + S.color; S.method = 'paint'; if (S.finish === 'factory') S.finish = 'gloss'; DEEP = true; }
  if (Q.get('finish') && ['gloss','metallic','pearl','satin','matte'].includes(Q.get('finish'))){ S.finish = Q.get('finish'); DEEP = true; }
  if (Q.get('step')){ DEEP_STEP = Q.get('step'); DEEP = true; }
}
const carDef = () => CARS.find(c => c.id === S.car);
// the G 63 is shown as real photographs (/studio/real/), not the 3D model
const PHOTO_CAR = 'mercedes-benz-mersedes-g63';
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const $ = s => document.querySelector(s);
const fmt = n => 'AED ' + Math.round(n).toLocaleString('en-US');

/* =====================================================================
   3. RENDERER, SCENE, CAMERA
   ===================================================================== */
const canvas = $('#gl');
const renderer = new THREE.WebGLRenderer({ canvas, antialias:true, powerPreference:'high-performance' });
const LITE = new URLSearchParams(location.search).has('lite');   // ?lite = lighter render for slow devices
const SMALL = matchMedia('(max-width: 900px)').matches;
const PR_MOVE = LITE ? 1 : Math.min(devicePixelRatio, SMALL ? 1.25 : 1.35);   // while the car moves
const PR_REST = LITE ? 1 : Math.min(devicePixelRatio, 2);                      // sharp frame once it settles
renderer.setPixelRatio(PR_MOVE);
renderer.setSize(innerWidth, innerHeight);
renderer.toneMapping = THREE.AgXToneMapping;
renderer.toneMappingExposure = 0;
renderer.outputColorSpace = THREE.SRGBColorSpace;
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x050506);
const camera = new THREE.PerspectiveCamera(32, innerWidth / innerHeight, .1, 400);
camera.position.set(8, 2.2, 6);
const controls = new OrbitControls(camera, canvas);
controls.enabled = false; controls.enableDamping = true; controls.dampingFactor = .07;
controls.minDistance = 3.2; controls.maxDistance = 22; controls.maxPolarAngle = Math.PI * .485; controls.target.set(0, .6, 0);
controls.enablePan = false;
const pmrem = new THREE.PMREMGenerator(renderer);

/* ---------- studio environment: dark bay with strip lights ---------- */
function studioEnv(){
  const s = new THREE.Scene();
  const room = new THREE.Mesh(new THREE.BoxGeometry(40, 14, 40), new THREE.MeshBasicMaterial({ color:0x020203, side:THREE.BackSide }));
  room.position.y = 6; s.add(room);
  const lm = v => new THREE.MeshBasicMaterial({ color:new THREE.Color(v, v, v), side:THREE.DoubleSide });
  for (let i = -3; i <= 3; i++){ const st = new THREE.Mesh(new THREE.PlaneGeometry(.55, 26), lm(i === 0 ? 7 : 4.2)); st.rotation.x = Math.PI / 2; st.position.set(i * 2.1, 12.5, 0); s.add(st); }
  for (const x of [-15, 15]){ const b = new THREE.Mesh(new THREE.PlaneGeometry(20, 3.2), lm(1.6)); b.position.set(x, 4, 0); b.rotation.y = x > 0 ? -Math.PI / 2 : Math.PI / 2; s.add(b); }
  const back = new THREE.Mesh(new THREE.PlaneGeometry(18, 5), lm(1.1)); back.position.set(0, 5, -19); s.add(back);
  const front = new THREE.Mesh(new THREE.PlaneGeometry(10, 3), lm(.8)); front.position.set(0, 3, 19); front.rotation.y = Math.PI; s.add(front);
  // big overhead softbox: the soft gradient you see across bonnet and roof
  const sb = new THREE.Mesh(new THREE.PlaneGeometry(9, 4.2), lm(2.6)); sb.rotation.x = Math.PI / 2; sb.position.set(0, 11.8, 0); s.add(sb);
  // tall side strips: the crisp lines that run along the doors in studio car photos
  for (const z of [-7, -2.5, 2.5, 7]) for (const x of [-13, 13]){ const v = new THREE.Mesh(new THREE.PlaneGeometry(.45, 7), lm(3.4)); v.position.set(x, 4.5, z); v.rotation.y = x > 0 ? -Math.PI / 2 : Math.PI / 2; s.add(v); }
  // warm kicker low at the back, cool fill at the front
  const warm = new THREE.Mesh(new THREE.PlaneGeometry(14, 1.6), new THREE.MeshBasicMaterial({ color:new THREE.Color(1.5, 1.1, .8), side:THREE.DoubleSide })); warm.position.set(0, 1.2, -18.5); s.add(warm);
  const red = new THREE.Mesh(new THREE.PlaneGeometry(24, .25), new THREE.MeshBasicMaterial({ color:new THREE.Color(2.4, .16, .14), side:THREE.DoubleSide }));
  red.position.set(0, .9, -19.5); s.add(red);
  const t = pmrem.fromScene(s, .025).texture;
  s.traverse(o => { if (o.isMesh){ o.geometry.dispose(); o.material.dispose(); } });
  return t;
}
const studioTex = studioEnv();
scene.environment = studioTex;

const floorFade = (() => { const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d');
  const g = x.createRadialGradient(128, 128, 0, 128, 128, 128); g.addColorStop(0, '#fff'); g.addColorStop(.35, '#bbb'); g.addColorStop(.75, '#222'); g.addColorStop(1, '#000');
  x.fillStyle = g; x.fillRect(0, 0, 256, 256); return new THREE.CanvasTexture(c); })();
const floor = new THREE.Mesh(new THREE.CircleGeometry(16, 96), new THREE.MeshStandardMaterial({ color:0x09090b, roughness:.42, metalness:.1, envMapIntensity:.55, alphaMap:floorFade, transparent:true, depthWrite:false }));
floor.rotation.x = -Math.PI / 2; floor.position.y = -.002; scene.add(floor);
// polished floor: a faint, real reflection of the car under the satin floor layer (desktop only)
let mirror = null;
if (!LITE && !SMALL){
  mirror = new Reflector(new THREE.CircleGeometry(9, 64), { clipBias:.003, textureWidth:Math.round(innerWidth * .4), textureHeight:Math.round(innerHeight * .4), color:0x45464c });
  mirror.rotation.x = -Math.PI / 2; mirror.position.y = -.006; scene.add(mirror);
  floor.material.opacity = .9; floor.material.color.set(0x0b0b0d);
}

/* ---------- contact shadow (baked per car) ---------- */
const shadowGroup = new THREE.Group(); scene.add(shadowGroup);
const rtA = new THREE.WebGLRenderTarget(512, 512); rtA.texture.generateMipmaps = false;
const rtB = new THREE.WebGLRenderTarget(512, 512); rtB.texture.generateMipmaps = false;
let shadowPlane, blurPlane, shadowCam;
const depthMat = new THREE.MeshDepthMaterial();
depthMat.userData.darkness = { value:1.5 };
depthMat.onBeforeCompile = sh => {
  sh.uniforms.darkness = depthMat.userData.darkness;
  sh.fragmentShader = 'uniform float darkness;\n' + sh.fragmentShader.replace('gl_FragColor = vec4( vec3( 1.0 - fragCoordZ ), opacity );', 'gl_FragColor = vec4( vec3( 0.0 ), ( 1.0 - fragCoordZ ) * darkness );');
};
depthMat.depthTest = false; depthMat.depthWrite = false;
const hBlur = new THREE.ShaderMaterial(HorizontalBlurShader); hBlur.depthTest = false;
const vBlur = new THREE.ShaderMaterial(VerticalBlurShader); vBlur.depthTest = false;
function setupShadow(w, h){
  shadowGroup.clear();
  const g = new THREE.PlaneGeometry(w, h).rotateX(Math.PI / 2);
  shadowPlane = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map:rtA.texture, opacity:.95, transparent:true, depthWrite:false }));
  shadowPlane.renderOrder = 1; shadowPlane.scale.y = -1; shadowPlane.position.y = .004; shadowGroup.add(shadowPlane);
  blurPlane = new THREE.Mesh(g); blurPlane.visible = false; shadowGroup.add(blurPlane);
  shadowCam = new THREE.OrthographicCamera(-w / 2, w / 2, h / 2, -h / 2, 0, 1.6);
  shadowCam.rotation.x = Math.PI / 2; shadowGroup.add(shadowCam);
}
function blurShadow(a){
  blurPlane.visible = true;
  blurPlane.material = hBlur; hBlur.uniforms.tDiffuse.value = rtA.texture; hBlur.uniforms.h.value = a / 256;
  renderer.setRenderTarget(rtB); renderer.render(blurPlane, shadowCam);
  blurPlane.material = vBlur; vBlur.uniforms.tDiffuse.value = rtB.texture; vBlur.uniforms.v.value = a / 256;
  renderer.setRenderTarget(rtA); renderer.render(blurPlane, shadowCam);
  blurPlane.visible = false;
}
function bakeShadow(){
  if (!shadowCam) return;
  const mv = mirror ? mirror.visible : false; if (mirror) mirror.visible = false;
  const bg = scene.background, vis = [floor.visible, sky ? sky.visible : false, points ? points.visible : false, streaks ? streaks.visible : false];
  scene.background = null; floor.visible = false; if (sky) sky.visible = false; if (points) points.visible = false; if (streaks) streaks.visible = false;
  shadowPlane.visible = false;
  const cc = new THREE.Color(); renderer.getClearColor(cc); const ca = renderer.getClearAlpha();
  renderer.setClearColor(0x000000, 0);
  scene.overrideMaterial = depthMat;
  renderer.setRenderTarget(rtA); renderer.clear(); renderer.render(scene, shadowCam);
  scene.overrideMaterial = null;
  blurShadow(2.2); blurShadow(.9);
  renderer.setRenderTarget(null); renderer.setClearColor(cc, ca);
  shadowPlane.visible = true; scene.background = bg;
  if (mirror) mirror.visible = mv; floor.visible = vis[0]; if (sky) sky.visible = vis[1]; if (points) points.visible = vis[2]; if (streaks) streaks.visible = vis[3];
}

/* ---------- environments ---------- */
const ENVS = {
  studio:{ label:'R one bay', exp:1.0 },
  desert:{ label:'Desert', file:'quarry_01_1k.hdr', exp:.8, h:9, r:70 },
  sunset:{ label:'Sunset', file:'venice_sunset_1k.hdr', exp:.85, h:9, r:70 },
  night: { label:'Night', file:'moonless_golf_1k.hdr', exp:2.1, h:9, r:70 },
};
const hdrCache = {};
let sky = null, envExposure = 1;
async function setEnv(k){
  S.env = k; const e = ENVS[k];
  if (sky){ scene.remove(sky); sky.geometry.dispose(); sky.material.dispose(); sky = null; }
  if (k === 'studio'){
    scene.environment = studioTex; scene.background = new THREE.Color(0x050506); floor.visible = true; if (mirror) mirror.visible = true; scene.environmentIntensity = 1;
  } else {
    if (!hdrCache[k]){
      let tex, err;
      for (const base of HDR_BASES){ try { tex = await new RGBELoader().loadAsync(base + e.file); break; } catch (x){ err = x; } }
      if (!tex) throw err;
      tex.mapping = THREE.EquirectangularReflectionMapping;
      hdrCache[k] = { tex, env:pmrem.fromEquirectangular(tex).texture };
    }
    scene.environment = hdrCache[k].env; scene.environmentIntensity = 1;
    sky = new GroundedSkybox(hdrCache[k].tex, e.h, e.r); sky.position.y = e.h - .01; scene.add(sky);
    floor.visible = false; if (mirror) mirror.visible = false;
  }
  envExposure = e.exp; wake(1500);
  if (k === 'night' && !S.lightsOn){ S.lightsOn = true; applyBuild(); renderPane(); }
  renderTools();
}

/* =====================================================================
   4. CAR LOADING + PART DETECTION
   ===================================================================== */
const RX = {
  tire:    /(tire|tyre|tread|rubber|pneu|reifen|sidewall)/i,
  caliper: /(calip|callip|(^|[^a-z])cal_?\d|pinca|brake_?3|tkbrake|brakecal)/i,
  rim:     /(rim|wheel|felge|alloy|(^|[^a-z])aro([^a-z]|$)|roda|spoke)/i,
  rimNo:   /(steer|(^|_)sw(_|$)|wheellight|interior|tread|tire|tyre|rubber|disc|rotor|arch|badge|screw|vent|alpha)/i,
  glass:   /(window|glass|windscreen|windshield|vidro|cristal|tinted)/i,
  glassNo: /(light|lamp|head|tail|gauge|fara|faro|mirror|lens|signal|fog|red|saphir|frit|clear|int|rim)/i,
  light:   /(light|lamp|lens|headl|taill|(^|[^a-z])led([^a-z]|$)|lightled|faraglass|farol|signal|running|indicator|red_?glass|turning)/i,
  lightNo: /(interior|cockpit|ambil|plate_?light|platelight|wheellight|shift|license)/i,
  chrome:  /(chrome|cromo|silver|alu_ext|metal_?trim)/i,
  stitch:  /(stitch|stiching)/i,
  belt:    /(seat_?belt|(^|_)belt)/i,
  alc:     /alcant/i,
  seat:    /(leath|interior_?colou?r|colourzone|interiorcolour)/i,
  trim:    /(carbon_?int|int_?carbon|piano|wood_?tri|amdb11_trim|_int_chrome|interior_alu)/i,
  trimNo:  /carpaint/i,
  steer:   /steer/i,
  engine:  /(engine|turbo|intercool|intake|manifold|engbay|(^|_)motor)/i,
  engineNo:/(cofre|fender|flare|exhaust|bumper|door|muffler|head|light|lamp|grille|frame)/i,
  cab:     /(interior|cockpit|(^|_)dash|seat)/i,
  head:    /(head|front|frond|faraglass|lightled)/i,
  tail:    /(tail|red|rear|back|brake)/i,
};
function classify(root, def){
  const parts = { paint:[], glass:[], light:[], rim:[], caliper:[], tire:[], chrome:[], seat:[], stitch:[], alc:[], belt:[], trim:[], steer:[], engine:[], cab:[] };
  const paintSet = new Set(def.paint.filter(p => p[0] !== '/'));
  const paintRx = def.paint.filter(p => p[0] === '/').map(p => new RegExp(p.slice(1, -1), 'i'));
  const over = Object.entries(def.over || {}).map(([k, v]) => [new RegExp('^' + k + '$', 'i'), v]);
  root.traverse(o => {
    if (!o.isMesh) return;
    const mats = Array.isArray(o.material) ? o.material : [o.material];
    mats.forEach(m => {
      const n = m.name || ''; const e = { mesh:o, mat:m };
      const ov = over.find(([re]) => re.test(n));
      if (ov){ if (ov[1] !== 'none') parts[ov[1]].push(e); return; }
      if (paintSet.has(n) || paintRx.some(r => r.test(n))) return parts.paint.push(e);
      if ((RX.engine.test(n) || RX.engine.test(o.name)) && !RX.engineNo.test(o.name) && !RX.engineNo.test(n)) return parts.engine.push(e);
      if (RX.stitch.test(n)) return parts.stitch.push(e);
      if (RX.belt.test(n)) return parts.belt.push(e);
      if (RX.alc.test(n)) return parts.alc.push(e);
      if (RX.seat.test(n)) return parts.seat.push(e);
      if (RX.trim.test(n) && !RX.trimNo.test(n)) return parts.trim.push(e);
      if (RX.steer.test(n)) return parts.steer.push(e);
      if (RX.tire.test(n)) return parts.tire.push(e);
      if (RX.caliper.test(n)) return parts.caliper.push(e);
      if (RX.light.test(n) && !RX.lightNo.test(n)) return parts.light.push(e);
      if (RX.glass.test(n) && !RX.glassNo.test(n)) return parts.glass.push(e);
      if (RX.rim.test(n) && !RX.rimNo.test(n)) return parts.rim.push(e);
      if (RX.chrome.test(n)) return parts.chrome.push(e);
      if (RX.cab.test(n) && !/light|glass/i.test(n)) return parts.cab.push(e);
    });
  });
  return parts;
}

const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
async function fetchCar(id, onProgress){
  let lastErr;
  for (const base of MODEL_BASES){
    try { return await loader.loadAsync(base + id + '.glb', onProgress); } catch (e){ lastErr = e; }
  }
  throw lastErr;
}

const carRoot = new THREE.Group(); scene.add(carRoot);
let CAR = null;          // { def, model, parts, build:{...}, front, dims, swapList }
const U_LIGHT = { uFront:{ value:1 }, uSmokeF:{ value:0 }, uSmokeR:{ value:0 }, uGlow:{ value:new THREE.Color('#e8f0ff') }, uGlowAmt:{ value:0 }, uTailGlow:{ value:0 } };
const U_RIM = { uTint:{ value:new THREE.Color(1, 1, 1) }, uAmt:{ value:0 }, uMetal:{ value:1 }, uRough:{ value:.3 } };

function patchLight(m){
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, U_LIGHT);
    sh.vertexShader = 'varying vec3 vLW;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\nvLW = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = 'varying vec3 vLW;\nuniform float uFront,uSmokeF,uSmokeR,uGlowAmt,uTailGlow;\nuniform vec3 uGlow;\n' +
      sh.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        float isF = step(0.0, vLW.z * uFront);
        float lum = dot(diffuseColor.rgb, vec3(.299,.587,.114));
        float redness = clamp((diffuseColor.r - max(diffuseColor.g, diffuseColor.b)) * 3.0, 0.0, 1.0);
        diffuseColor.rgb *= 1.0 - mix(uSmokeR, uSmokeF, isF) * 0.86;
        totalEmissiveRadiance += uGlow * uGlowAmt * isF * (0.25 + smoothstep(0.25, 0.8, lum) * 3.2);
        totalEmissiveRadiance += vec3(1.0, 0.04, 0.02) * uTailGlow * (1.0 - isF) * redness * 2.4;`);
  };
  m.customProgramCacheKey = () => 'r1-light';
}
const tintU = () => ({ uTint:{ value:new THREE.Color(1, 1, 1) }, uAmt:{ value:0 } });
const U_SEAT = tintU(), U_STITCH = tintU(), U_ALC = tintU(), U_BELT = tintU(), U_BAY = { ...tintU(), uMetal:{ value:1 }, uRough:{ value:.3 } };
// re-colour a textured material but keep its grain: leather, alcantara, stitching, belts
function patchGrain(m, U, key){
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, U);
    sh.fragmentShader = 'uniform vec3 uTint;\nuniform float uAmt;\n' + sh.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
      float gl = dot(diffuseColor.rgb, vec3(.299,.587,.114));
      diffuseColor.rgb = mix(diffuseColor.rgb, uTint * (.5 + 1.25 * gl), uAmt);`);
  };
  m.customProgramCacheKey = () => 'r1-grain-' + key;
}
// engine bay: refinish the bright metal pieces, leave black plastics and hoses alone
function patchBay(m){
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, U_BAY);
    sh.fragmentShader = 'uniform vec3 uTint;\nuniform float uAmt,uMetal,uRough;\nfloat r1Mask = 0.0;\n' +
      sh.fragmentShader
        .replace('#include <map_fragment>', `#include <map_fragment>
          r1Mask = smoothstep(0.1, 0.24, dot(diffuseColor.rgb, vec3(.299,.587,.114))) * uAmt;
          diffuseColor.rgb = mix(diffuseColor.rgb, uTint * (.65 + .5 * dot(diffuseColor.rgb, vec3(.333))), r1Mask);`)
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, uRough, r1Mask);')
        .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor = mix(metalnessFactor, uMetal, r1Mask);');
  };
  m.customProgramCacheKey = () => 'r1-bay';
}
// X-ray: everything but the engine turns to a glass outline
const GHOST = new THREE.ShaderMaterial({ transparent:true, depthWrite:false, side:THREE.DoubleSide,
  uniforms:{ uCol:{ value:new THREE.Color('#bcd2f7') } },
  vertexShader:'varying vec3 vN; varying vec3 vV; void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }',
  fragmentShader:'uniform vec3 uCol; varying vec3 vN; varying vec3 vV; void main(){ float f = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), 2.4); gl_FragColor = vec4(uCol, .012 + f * .2); }' });
function patchRim(m){
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, U_RIM);
    sh.fragmentShader = 'uniform vec3 uTint;\nuniform float uAmt,uMetal,uRough;\nfloat r1Mask = 0.0;\n' +
      sh.fragmentShader
        .replace('#include <map_fragment>', `#include <map_fragment>
          r1Mask = smoothstep(0.08, 0.2, dot(diffuseColor.rgb, vec3(.299,.587,.114))) * uAmt;
          diffuseColor.rgb = mix(diffuseColor.rgb, uTint, r1Mask);`)
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, uRough, r1Mask);')
        .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor = mix(metalnessFactor, uMetal, r1Mask);');
  };
  m.customProgramCacheKey = () => 'r1-rim';
}

const U_STRIPE = { uStripe:{ value:0 }, uStripeCol:{ value:new THREE.Color('#0b0b0c') }, uLen:{ value:4.6 }, uW:{ value:2 } };
function patchPaint(m){
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, U_STRIPE);
    sh.vertexShader = 'varying vec3 vSW;\nvarying vec3 vSN;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\nvSW = (modelMatrix * vec4(transformed, 1.0)).xyz;\nvSN = normalize(mat3(modelMatrix) * objectNormal);');
    sh.fragmentShader = 'varying vec3 vSW;\nvarying vec3 vSN;\nuniform float uStripe,uLen,uW;\nuniform vec3 uStripeCol;\n' +
      sh.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
        float sMask = 0.0; float ax = abs(vSW.x); float aa = fwidth(ax) * 1.5 + 0.002;
        if (uStripe > 0.5 && uStripe < 1.5) sMask = (1.0 - smoothstep(0.10 - aa, 0.10 + aa, abs(ax - 0.16))) * step(0.25, vSN.y);
        else if (uStripe > 1.5 && uStripe < 2.5) sMask = (1.0 - smoothstep(0.17 - aa, 0.17 + aa, ax)) * step(0.25, vSN.y);
        else if (uStripe > 2.5){ float y = vSW.y; float ay = fwidth(y) * 1.5 + 0.002; sMask = (1.0 - smoothstep(0.035 - ay, 0.035 + ay, abs(y - 0.42))) * step(0.6, abs(vSN.x)) * step(abs(vSW.z), uLen * 0.36); }
        diffuseColor.rgb = mix(diffuseColor.rgb, uStripeCol, clamp(sMask, 0.0, 1.0));`);
  };
  m.customProgramCacheKey = () => 'r1-paint';
}

function toFloatGeometry(geo){
  const g = new THREE.BufferGeometry();
  const p = geo.attributes.position, n = geo.attributes.normal;
  const P = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++){ P[i * 3] = p.getX(i); P[i * 3 + 1] = p.getY(i); P[i * 3 + 2] = p.getZ(i); }
  g.setAttribute('position', new THREE.BufferAttribute(P, 3));
  if (n){ const N = new Float32Array(n.count * 3); for (let i = 0; i < n.count; i++){ N[i * 3] = n.getX(i); N[i * 3 + 1] = n.getY(i); N[i * 3 + 2] = n.getZ(i); } g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); }
  if (geo.index) g.setIndex(geo.index.clone());
  return g;
}

async function loadCar(id, { silent = false } = {}){
  const def = CARS.find(c => c.id === id);
  const prog = e => { if (e.total) { const v = e.loaded / e.total; $('#loadbar').style.width = (15 + v * 75) + '%'; if (silent) showToast(`Loading ${def.brand} ${def.name} · ${Math.round(v * 100)}%`, 1e5); } };
  $('#loadstate').textContent = `Measuring the ${def.brand} ${def.name}`;
  const gltf = await fetchCar(id, prog);
  let model = gltf.scene;
  if (def.rotX || def.rotY){ const w = new THREE.Group(); w.add(model); if (def.rotX) model.rotation.x = def.rotX; w.rotation.y = def.rotY || 0; model = w; }
  { const hx = new RegExp(def.hide || '^Scene_-_Root', 'i'); const drop = []; model.traverse(o => { if (o.isMesh && hx.test((Array.isArray(o.material) ? o.material[0] : o.material).name || '')) drop.push(o); }); drop.forEach(o => o.removeFromParent()); }
  model.updateMatrixWorld(true);
  // normalise: true length, centred, wheels on the floor
  let box = new THREE.Box3().setFromObject(model, true);
  const size = box.getSize(new THREE.Vector3());
  model.scale.multiplyScalar(def.len / Math.max(size.x, size.z));
  box = new THREE.Box3().setFromObject(model);
  const c = box.getCenter(new THREE.Vector3());
  model.position.sub(new THREE.Vector3(c.x, box.min.y, c.z));
  model.updateMatrixWorld(true);
  const dims = new THREE.Box3().setFromObject(model).getSize(new THREE.Vector3());

  // dispose previous
  if (CAR){ carRoot.remove(CAR.model); CAR.model.traverse(o => { if (o.isMesh){ o.geometry.dispose(); (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => m.dispose()); } }); CAR.buildMats.forEach(m => m.dispose()); }
  carRoot.add(model);

  const parts = classify(model, def);
  // front direction from light names (fallback: per-car value)
  const zc = list => { if (!list.length) return null; let s = 0; list.forEach(e => { const b = new THREE.Box3().setFromObject(e.mesh); s += b.getCenter(new THREE.Vector3()).z; }); return s / list.length; };
  const hz = zc(parts.light.filter(e => RX.head.test(e.mat.name) && !RX.tail.test(e.mat.name)));
  const tz = zc(parts.light.filter(e => RX.tail.test(e.mat.name)));
  let front = def.front;
  if (hz !== null && tz !== null && Math.abs(hz - tz) > .5) front = Math.sign(hz - tz);
  else if (tz !== null && Math.abs(tz) > .5) front = -Math.sign(tz);
  else if (hz !== null && Math.abs(hz) > .5) front = Math.sign(hz);
  U_LIGHT.uFront.value = front;

  // build materials: one clone per unique original material per category
  const map = new Map(); const build = { paint:[], glass:[], light:[], rim:[], rimTex:[], caliper:[], chrome:[], seat:[], stitch:[], alc:[], belt:[], trim:[], engine:[], tire:[] };
  const cloneFor = (cat, mat) => {
    if (map.has(mat.uuid)) return map.get(mat.uuid);
    let b;
    if (cat === 'paint'){
      b = new THREE.MeshPhysicalMaterial();
      for (const k of ['map','normalMap','aoMap','roughnessMap','metalnessMap','alphaMap']) if (mat[k]) b[k] = mat[k];
      b.color.copy(mat.color); b.metalness = mat.metalness; b.roughness = mat.roughness; b.side = mat.side;
      b.normalScale && mat.normalScale && b.normalScale.copy(mat.normalScale);
      b.userData.stock = { color:mat.color.clone(), m:mat.metalness, r:mat.roughness, cc:mat.clearcoat ?? .6, ccr:mat.clearcoatRoughness ?? .05 };
    } else {
      b = mat.clone();
      b.userData.stock = { color:mat.color ? mat.color.clone() : null, m:mat.metalness, r:mat.roughness, op:mat.opacity, tr:mat.transparent, map:mat.map || null, cc:mat.clearcoat || 0 };
    }
    b.name = mat.name + '·build';
    if (cat === 'light') patchLight(b);
    if (cat === 'paint') patchPaint(b);
    if (cat === 'rim' && mat.map) patchRim(b);
    if (cat === 'seat') patchGrain(b, U_SEAT, 'seat');
    if (cat === 'stitch') patchGrain(b, U_STITCH, 'stitch');
    if (cat === 'alc') patchGrain(b, U_ALC, 'alc');
    if (cat === 'belt') patchGrain(b, U_BELT, 'belt');
    if (cat === 'engine') patchBay(b);
    map.set(mat.uuid, b);
    (cat === 'rim' && mat.map ? build.rimTex : build[cat]).push(b);
    return b;
  };
  for (const cat of ['paint','glass','light','rim','caliper','chrome','seat','stitch','alc','belt','trim','engine','tire']) parts[cat].forEach(e => cloneFor(cat, e.mat));
  const swapList = [];
  model.traverse(o => {
    if (!o.isMesh) return;
    const arr = Array.isArray(o.material);
    const mats = arr ? o.material : [o.material];
    if (!mats.some(m => map.has(m.uuid))) return;
    o.userData.stock = o.material;
    o.userData.build = arr ? mats.map(m => map.get(m.uuid) || m) : map.get(mats[0].uuid);
    swapList.push(o);
  });
  // everything except wheels, tyres and brakes moves when the car is lowered
  const keep = new Set([...parts.tire, ...parts.rim, ...parts.caliper].map(e => e.mesh));
  const WHEELY = /(tire|tyre|rim|wheel|brake|disc|rotor|caliper|calliper|hub|nut|bolt|neumatico|pneu)/i;
  const body = [];
  model.traverse(o => { if (!o.isMesh || keep.has(o)) return; const n = (Array.isArray(o.material) ? o.material[0] : o.material).name || ''; if (WHEELY.test(n)) return; body.push({ o, y:o.position.y, s:new THREE.Vector3().setFromMatrixScale(o.parent.matrixWorld).y || 1 }); });
  // X-ray list: every mesh that is not part of the engine
  const engMeshes = new Set(parts.engine.map(e => e.mesh));
  const ghostList = []; if (engMeshes.size) model.traverse(o => { if (o.isMesh && !engMeshes.has(o)) ghostList.push(o); });
  CAR = { def, model, parts, build, front, dims, swapList, body, ghostList, buildMats:[...map.values()] };
  U_STRIPE.uLen.value = dims.z; U_STRIPE.uW.value = dims.x;
  setMaterials('build');
  setupShadow(dims.x + 2.2, dims.z + 2.4);
  hotSig = {}; computeAnchors();
  applyBuild();
  return CAR;
}
let CARBON_TEX = null;
function carbonTex(){ if (!CARBON_TEX) CARBON_TEX = canvasTex(64, 64, x => { x.fillStyle = '#0c0d0f'; x.fillRect(0, 0, 64, 64); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++){ x.fillStyle = (i + j) % 2 ? '#2a2c31' : '#17181b'; x.fillRect(i * 16, j * 16, 16, 16); x.fillStyle = 'rgba(255,255,255,.07)'; x.fillRect(i * 16, j * 16, (i + j) % 2 ? 16 : 4, (i + j) % 2 ? 4 : 16); } }, [8, 8]); return CARBON_TEX; }
function setMaterials(which){ if (CAR) for (const o of CAR.swapList) o.material = o.userData[which]; }

/* ---------- R one Forged: the generated wheel replaces the factory rim ---------- */
const forgedRoot = new THREE.Group(); scene.add(forgedRoot);
const capTex = canvasTex(256, 256, x => { x.fillStyle = '#0b0b0c'; x.beginPath(); x.arc(128, 128, 128, 0, 7); x.fill(); x.strokeStyle = '#c81e25'; x.lineWidth = 10; x.beginPath(); x.arc(128, 128, 112, 0, 7); x.stroke(); x.fillStyle = '#f2f2ef'; x.font = '800 108px Archivo, Arial Narrow, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('R1', 128, 136); });
const FM = {
  face:   new THREE.MeshPhysicalMaterial({ color:0x0b0b0c, metalness:.3, roughness:.16, clearcoat:.6, clearcoatRoughness:.1 }),
  side:   new THREE.MeshPhysicalMaterial({ color:0x0b0b0c, metalness:.3, roughness:.16, clearcoat:.6, clearcoatRoughness:.1 }),
  lip:    new THREE.MeshPhysicalMaterial({ color:0xe8e9ec, metalness:1, roughness:.05, clearcoat:1, clearcoatRoughness:.05 }),
  barrel: new THREE.MeshStandardMaterial({ color:0x1a1b1d, metalness:.6, roughness:.55, side:THREE.DoubleSide }),
  hub:    new THREE.MeshStandardMaterial({ color:0x8d9096, metalness:1, roughness:.25 }),
  cap:    new THREE.MeshStandardMaterial({ map:capTex, metalness:.2, roughness:.3 }),
  tyre:   new THREE.MeshStandardMaterial({ color:0x111112, metalness:0, roughness:.88 }),
};
FM.lip.side = THREE.DoubleSide;
const MACHINED = ['#d9dbdf', 1, .16];
const setM = (m, [c, mt, r]) => { m.color.set(c); m.metalness = mt; m.roughness = r; };
let forgedKey = '', forgedUnit = null, forgedSpin = [];
const forgedOn = () => S.wheel === 'forged' && !!CAR && !!wheelsOf();
function wheelsOf(){
  if (CAR.wheels === undefined){
    CAR.model.updateMatrixWorld(true); CAR.wheels = measureWheels(CAR.parts);
    // sanity: a tyre is about 1/7 of the car's length, a rim 55-90% of the tyre. Anything else is a bad read: no forged option
    const W0 = CAR.wheels && CAR.wheels[0], d = W0 ? 2 * W0.tireR / CAR.dims.z : 0;
    if (!W0 || d < .12 || d > .235 || W0.rimR / W0.tireR < .5 || W0.rimR / W0.tireR > .9) CAR.wheels = null;
    // whole wheel meshes (some models split a rim over several materials): hidden as one piece
    const NOT = /(tire|tyre|brake|disc|caliper|calliper|rotor|steer|interior)/i, tireMesh = new Set(CAR.parts.tire.map(e => e.mesh));
    CAR.rimMeshes = []; CAR.model.traverse(o => { if (o.isMesh && RX.rim.test(o.name) && !NOT.test(o.name) && !RX.rimNo.test(o.name)) CAR.rimMeshes.push(o); });
    // if one of those also carries the tyre, or no tyre was found, we draw our own tyre
    CAR.ownTyre = !!CAR.wheels && (CAR.rimMeshes.some(o => tireMesh.has(o)) || !CAR.wheels[0].tyreKnown);
  }
  return CAR.wheels;
}
// models aren't all at true scale, so read the rim size off the rim-to-tyre ratio (a sports tyre is about 28 in across)
const rimInches = () => { const w = wheelsOf(); return w ? Math.min(24, Math.max(17, Math.round(w[0].rimR / w[0].tireR * 28))) : 20; };
function updateForged(){
  const on = S.wheel === 'forged' && wheelsOf();
  const B = CAR.build;
  [...B.rim, ...B.rimTex].forEach(m => { m.visible = !on; });
  const ownTyre = on && (S.fSize > 0 || CAR.ownTyre);
  B.tire.forEach(m => { m.visible = !ownTyre; });
  (CAR.rimMeshes || []).forEach(o => { o.visible = !on; });
  forgedRoot.children.slice().forEach(o => { forgedRoot.remove(o); o.traverse(x => { if (x.userData.own) x.geometry.dispose(); }); });
  forgedSpin = [];
  if (!on) return;
  // materials
  const fin = F_FINISH[S.fFinish];
  setM(FM.side, fin.slice(1)); setM(FM.face, S.fTwo ? MACHINED : fin.slice(1));
  FM.face.clearcoat = FM.side.clearcoat = fin[3] > .4 ? 0 : .6;
  setM(FM.lip, F_LIP[S.fLip][1] ? F_LIP[S.fLip].slice(1) : (S.fTwo ? MACHINED : fin.slice(1)));
  // geometry: rebuild only when the shape changed
  const key = [S.fStyle, S.fSpokes, S.fDepth].join('|');
  if (key !== forgedKey){
    if (forgedUnit) forgedUnit.traverse(x => { if (x.isMesh) x.geometry.dispose(); });
    forgedUnit = buildWheel({ style:S.fStyle, spokes:S.fSpokes, depth:DEPTH[S.fDepth][1], width:.8 }, FM);
    forgedKey = key;
  }
  for (const w of CAR.wheels){
    const grow = S.fSize * w.tireR / 28;                           // one inch on the diameter, at the model's own scale
    const R = Math.min(w.rimR + grow, w.tireR - .045);
    const pivot = new THREE.Group();
    pivot.rotation.y = w.out > 0 ? Math.PI / 2 : -Math.PI / 2;     // +Z (the face) looks out of the car
    pivot.position.set(w.face - w.out * .012 * R, w.c.y, w.c.z);
    const spin = forgedUnit.clone(); spin.scale.setScalar(R); pivot.add(spin); forgedSpin.push(spin);
    if (ownTyre){
      const ty = buildTyre(R * .99, w.tireR, Math.max(w.tireW * .96, R * .6), FM.tyre); ty.userData.own = true;
      ty.position.z = -Math.abs(w.face - w.c.x);                     // centre of the tyre, measured in from the rim face
      pivot.add(ty);
    }
    forgedRoot.add(pivot);
  }
}

/* =====================================================================
   5. APPLY THE BUILD
   ===================================================================== */
function applyBuild(){
  if (!CAR) return;
  const B = CAR.build;
  // paint
  const fin = S.method === 'wrap' && S.finish === 'factory' ? 'gloss' : S.finish;
  for (const m of B.paint){
    const st = m.userData.stock;
    const f = FIN[fin];
    m.color.copy(S.color ? new THREE.Color(S.color) : st.color);
    if (fin === 'factory'){ m.metalness = st.m; m.roughness = st.r; m.clearcoat = Math.max(st.cc, .6); m.clearcoatRoughness = st.ccr; m.iridescence = 0; }
    else { m.metalness = f.m; m.roughness = f.r; m.clearcoat = f.cc; m.clearcoatRoughness = f.ccr; m.iridescence = f.ir || 0; if (f.ir){ m.iridescenceIOR = f.irIor; m.iridescenceThicknessRange = f.irT; } }
    // protection layers
    if (S.ppf === 'matte'){ m.roughness = Math.max(m.roughness, .5); m.clearcoat = .35; m.clearcoatRoughness = .55; }
    else if (S.ppf !== 'none'){ m.clearcoat = Math.max(m.clearcoat, .9); m.clearcoatRoughness = Math.min(m.clearcoatRoughness, .025); }
    if (S.ceramic !== 'none'){ m.clearcoat = Math.max(m.clearcoat, S.ppf === 'matte' ? .35 : 1); if (S.ppf !== 'matte') m.clearcoatRoughness = 0; m.envMapIntensity = 1.22; } else m.envMapIntensity = 1;
    m.needsUpdate = true;
  }
  // glass
  const t = TINT.find(x => x.k === S.tint);
  for (const m of B.glass){
    const st = m.userData.stock;
    if (!t.op){ m.opacity = st.op; m.transparent = st.tr; if (st.color) m.color.copy(st.color); if ('transmission' in m) m.transmission = CAR.parts.glass[0]?.mat.transmission ?? 0; }
    else { m.transparent = true; m.opacity = t.op; m.color.setRGB(.004, .005, .006); m.roughness = .03; m.metalness = .1; if ('transmission' in m) m.transmission = 0; m.depthWrite = false; }
    m.needsUpdate = true;
  }
  // lights
  U_LIGHT.uSmokeF.value = S.headSmoke ? 1 : 0;
  U_LIGHT.uSmokeR.value = S.tailSmoke ? 1 : 0;
  U_LIGHT.uGlow.value.set(DRL.find(d => d[1] === S.drl)[2]);
  U_LIGHT.uGlowAmt.value = S.lightsOn ? 1.6 : 0;
  U_LIGHT.uTailGlow.value = S.lightsOn ? 1.2 : 0;
  // rims
  const rim = RIMS[S.rim];
  for (const m of B.rim){
    const st = m.userData.stock;
    if (!rim[1]){ if (st.color) m.color.copy(st.color); m.metalness = st.m; m.roughness = st.r; }
    else { m.color.set(rim[1]); m.metalness = rim[2]; m.roughness = rim[3]; }
  }
  U_RIM.uAmt.value = rim[1] ? 1 : 0;
  if (rim[1]){ U_RIM.uTint.value.set(rim[1]); U_RIM.uMetal.value = rim[2]; U_RIM.uRough.value = rim[3]; }
  // calipers
  const cal = CALIPERS[S.caliper];
  for (const m of B.caliper){ const st = m.userData.stock; if (!cal[1]){ if (st.color) m.color.copy(st.color); m.roughness = st.r; } else { m.color.set(cal[1]); m.roughness = .28; m.metalness = .15; } }
  // chrome delete
  for (const m of B.chrome){ const st = m.userData.stock; if (S.chromeDelete){ m.color.set('#0b0b0c'); m.metalness = .55; m.roughness = .22; } else { if (st.color) m.color.copy(st.color); m.metalness = st.m; m.roughness = st.r; } }
  // stripes
  U_STRIPE.uStripe.value = { none:0, twin:1, single:2, side:3 }[S.stripe] || 0;
  U_STRIPE.uStripeCol.value.set(STRIPE_COL[S.stripeCol][1]);
  // interior
  const tint = (U, list, i) => { U.uAmt.value = list[i][1] ? 1 : 0; if (list[i][1]) U.uTint.value.set(list[i][1]); };
  tint(U_SEAT, SEAT_COL, S.seat); tint(U_STITCH, STITCH_COL, S.stitch); tint(U_ALC, ALC_COL, S.alc); tint(U_BELT, BELT_COL, S.belt);
  for (const m of B.trim){
    const st = m.userData.stock;
    if (S.trim === 'factory'){ m.map = st.map; if (st.color) m.color.copy(st.color); m.metalness = st.m; m.roughness = st.r; }
    else if (S.trim === 'carbon'){ m.map = carbonTex(); m.color.set('#ffffff'); m.metalness = .3; m.roughness = .22; }
    else if (S.trim === 'piano'){ m.map = null; m.color.set('#050506'); m.metalness = .1; m.roughness = .06; }
    else { m.map = null; m.color.set('#a3a6ab'); m.metalness = .92; m.roughness = .34; }
    m.needsUpdate = true;
  }
  // engine bay finish
  const bay = BAY_COL[S.bay]; U_BAY.uAmt.value = bay[1] ? 1 : 0;
  if (bay[1]){ U_BAY.uTint.value.set(bay[1]); U_BAY.uMetal.value = bay[2]; U_BAY.uRough.value = bay[3]; }
  updateForged();
  // ride height
  const d = DROP[S.drop][1];
  if (CAR.lastDrop !== d){ for (const b of CAR.body) b.o.position.y = b.y - d / b.s; CAR.model.updateMatrixWorld(true); CAR.lastDrop = d; if (window.__ready) bakeShadow(); }
  placeTips(); markChanges();
  updateTotals(); wake(900);
  saveHash();
}

/* =====================================================================
   6. INTRO: the car drawn in points and light (onformative BlackBox style)
   ===================================================================== */
let points = null, streaks = null;
const PU = { uTime:{ value:0 }, uReveal:{ value:0 }, uLen:{ value:4.6 }, uFront:{ value:1 }, uSize:{ value:22 }, uFade:{ value:1 }, uColor:{ value:new THREE.Color('#CFE0FF') }, uRed:{ value:new THREE.Color('#E4262C') } };
function buildParticles(){
  if (points){ carRoot.remove(points); points.geometry.dispose(); }
  if (streaks){ carRoot.remove(streaks); streaks.geometry.dispose(); }
  const list = []; let total = 0;
  CAR.model.updateMatrixWorld(true);
  CAR.model.traverse(o => {
    if (!o.isMesh || !o.geometry.attributes.position || o.geometry.attributes.position.count < 3) return;
    const g = toFloatGeometry(o.geometry); g.applyMatrix4(o.matrixWorld);
    if (!g.attributes.normal) g.computeVertexNormals();
    const s = new MeshSurfaceSampler(new THREE.Mesh(g)).build();
    const a = s.distribution[s.distribution.length - 1] || 0;
    if (a > 0){ list.push([s, a, g]); total += a; } else g.dispose();
  });
  const N = LITE ? 16000 : innerWidth < 760 ? 38000 : 72000, NS = LITE ? 1500 : 5200;
  const P = new Float32Array(N * 3), Nn = new Float32Array(N * 3), R = new Float32Array(N);
  const SP = new Float32Array(NS * 6), SE = new Float32Array(NS * 2), SR = new Float32Array(NS * 2);
  const v = new THREE.Vector3(), n = new THREE.Vector3();
  let k = 0;
  for (const [s, a] of list){
    const cnt = Math.round(N * a / total);
    for (let i = 0; i < cnt && k < N; i++, k++){ s.sample(v, n); P.set([v.x, v.y, v.z], k * 3); Nn.set([n.x, n.y, n.z], k * 3); R[k] = Math.random(); }
  }
  for (let i = 0; i < NS; i++){
    const j = Math.floor(Math.random() * k);
    SP.set([P[j * 3], P[j * 3 + 1], P[j * 3 + 2], P[j * 3], P[j * 3 + 1], P[j * 3 + 2]], i * 6);
    SE.set([0, 1], i * 2); const r = Math.random(); SR.set([r, r], i * 2);
  }
  list.forEach(l => l[2].dispose());
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(P.subarray(0, k * 3), 3));
  g.setAttribute('aNormal', new THREE.BufferAttribute(Nn.subarray(0, k * 3), 3));
  g.setAttribute('aRand', new THREE.BufferAttribute(R.subarray(0, k), 1));
  const flow = `
    float r = 1.0 - uReveal;
    float flow = fract(aRand * 7.13 + uTime * (0.05 + aRand * 0.09));
    p.z += uFront * r * (flow - 0.5) * uLen * 2.4;
    p.x *= 1.0 + r * 0.5 * (aRand - 0.5);
    p.y += r * sin(aRand * 40.0 + uTime * 0.8) * 0.18;`;
  points = new THREE.Points(g, new THREE.ShaderMaterial({
    uniforms:PU, transparent:true, depthWrite:false, blending:THREE.AdditiveBlending,
    vertexShader:`attribute vec3 aNormal; attribute float aRand; uniform float uTime,uReveal,uLen,uFront,uSize,uFade; varying float vA;
      void main(){ vec3 p = position; ${flow}
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        vec3 nn = normalize(normalMatrix * aNormal);
        float edge = pow(1.0 - abs(dot(nn, normalize(-mv.xyz))), 2.2);
        vA = (0.18 + 0.82 * edge) * mix(0.6, 1.0, uReveal) * uFade;
        gl_PointSize = uSize * (0.5 + aRand * 0.9) / -mv.z;
        gl_Position = projectionMatrix * mv; }`,
    fragmentShader:`uniform vec3 uColor; varying float vA;
      void main(){ float d = length(gl_PointCoord - 0.5); if (d > 0.5) discard; gl_FragColor = vec4(uColor, vA * (1.0 - d * 2.0)); }`
  }));
  const sg = new THREE.BufferGeometry();
  sg.setAttribute('position', new THREE.BufferAttribute(SP, 3));
  sg.setAttribute('aEnd', new THREE.BufferAttribute(SE, 1));
  sg.setAttribute('aRand', new THREE.BufferAttribute(SR, 1));
  streaks = new THREE.LineSegments(sg, new THREE.ShaderMaterial({
    uniforms:PU, transparent:true, depthWrite:false, blending:THREE.AdditiveBlending,
    vertexShader:`attribute float aEnd; attribute float aRand; uniform float uTime,uReveal,uLen,uFront,uFade; varying float vA; varying float vRed;
      void main(){ vec3 p = position; ${flow}
        p.z -= uFront * aEnd * (0.25 + aRand * 1.6) * (0.25 + (1.0 - uReveal) * 1.6);
        vA = (1.0 - aEnd) * (0.5 + aRand * 0.5) * uFade * (0.35 + (1.0 - uReveal) * 0.65);
        vRed = step(0.9, aRand);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }`,
    fragmentShader:`uniform vec3 uColor, uRed; varying float vA; varying float vRed;
      void main(){ gl_FragColor = vec4(mix(uColor, uRed, vRed), vA); }`
  }));
  points.frustumCulled = streaks.frustumCulled = false;
  carRoot.add(points, streaks);
  PU.uLen.value = CAR.dims.z; PU.uFront.value = CAR.front;
  $('#roSurf').textContent = list.length;
  window.__pointCount = k;
}

/* intro: the car waits in a dark bay, the headlights come on, then the ceiling strips one by one */
let introT = 0, inApp = false, introDone = false, introAng = 0, introHold = false;
window.__setIntro = t => { introT = t; introHold = true; };   // QA: freeze the intro clock
const ss = (a, b, x) => { const t = Math.min(Math.max((x - a) / (b - a), 0), 1); return t * t * (3 - 2 * t); };
const NSTRIP = 7, STRIP_T0 = 1.5, STRIP_DT = .32;
const bayRig = new THREE.Group(); scene.add(bayRig);
const stripMats = [];
for (let i = 0; i < NSTRIP; i++){
  const m = new THREE.MeshBasicMaterial({ color:0x000000 });
  const st = new THREE.Mesh(new THREE.BoxGeometry(.09, .05, 15), m);
  st.position.set((i - (NSTRIP - 1) / 2) * 1.05, 3.45, 0); bayRig.add(st); stripMats.push(m);
}
// strip i: dark, a stutter of the tube starting, then on
const stripLevel = (i, t) => { const x = t - (STRIP_T0 + i * STRIP_DT); if (x < 0) return 0; if (x < .05) return .8; if (x < .11) return .08; if (x < .16) return .6; if (x < .22) return .2; return 1; };
const lampLevel = t => { const x = t - .55; if (x < 0) return 0; if (x < .06) return .9; if (x < .12) return .1; return Math.min(1, .7 + x * .6); };
function introFrame(dt){
  if (!introHold) introT += reduce ? 10 : dt;
  if (camera.fov !== 40){ camera.fov = 40; camera.updateProjectionMatrix(); }
  const t = introT, L = CAR ? CAR.dims.z : 4.6;
  let on = 0, lit = 0;
  stripMats.forEach((m, i) => { const v = stripLevel(i, t); m.color.setScalar(v * 9); lit += v; if (v === 1) on++; });
  // the paint only shows what the bay lights show it: exposure follows the strips that are on
  const base = .012 + .05 * lampLevel(t);
  renderer.toneMappingExposure = envExposure * Math.min(1, base + (lit / NSTRIP) * (1 - base));
  U_LIGHT.uGlowAmt.value = 1.7 * lampLevel(t); U_LIGHT.uTailGlow.value = 1.2 * lampLevel(t);
  $('#ignOn').textContent = on;
  $('#ignState').textContent = t < .55 ? 'Ignition' : on < NSTRIP ? 'Lights coming up' : 'Ready';
  if (!introDone && t > STRIP_T0 + NSTRIP * STRIP_DT + .5){ introDone = true; $('#ign').classList.add('show'); document.body.classList.add('ign-done'); }
  // camera: low and close at the nose, then it rises and swings out to the hero angle, then a slow walk-around
  const k = ss(0, 5.6, t);
  introAng += reduce ? 0 : dt * .045 * ss(4.5, 7, t);
  const ang = .55 + k * .5 + introAng;
  const rad = THREE.MathUtils.lerp(L * 1.05, L * 1.38, k) * Math.min(fitFactor(), 1.9) * 1.3;   // ×1.3: the view offset crops the frame
  const h = THREE.MathUtils.lerp(.42, 1.05, k);
  camera.position.set(Math.sin(ang) * rad, h, Math.cos(ang) * rad * (CAR ? CAR.front : 1));
  camera.lookAt(0, THREE.MathUtils.lerp(.7, .62, k), 0);
}
function replayIntro(){ introT = 0; introAng = 0; introDone = false; $('#ign').classList.remove('show'); document.body.classList.remove('ign-done'); }
function enterApp(){
  inApp = true; document.body.classList.add('app');
  bayRig.visible = false; camera.fov = 32;
  renderer.toneMappingExposure = envExposure;
  applyBuild();
  controls.target.set(0, .55, 0); controls.enabled = true; controls.update();
  fitCamera(); goView('front');
  renderAll();
}
function exitApp(){
  closePop(); zoomed = false; document.body.classList.remove('zoomed');
  inApp = false; stopEngine(); document.body.classList.remove('app', 'compare'); compare = false;
  controls.enabled = false; bayRig.visible = true; camera.fov = 40;
  fitCamera(); replayIntro();
}
$('#startBtn').onclick = () => enterApp();
$('#ignSkip').onclick = () => { introT = Math.max(introT, STRIP_T0 + NSTRIP * STRIP_DT + .6); };
$('#ignCars').addEventListener('click', async e => {
  const b = e.target.closest('button[data-car]'); if (!b || b.dataset.car === S.car || switching) return;
  $('#ignCars').querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
  replayIntro(); introT = -.4; await switchCar(b.dataset.car); introT = 0;
});
$('#home').onclick = e => { e.preventDefault(); if (inApp) exitApp(); };

/* =====================================================================
   7. CAMERA VIEWS
   ===================================================================== */
const VIEWS = { front:'Front ¾', side:'Side', rear:'Rear ¾', wheel:'Wheel', top:'Top', cabin:'Cabin', engine:'Engine' };
let viewAnim = null, curView = 'front';
function hasCabin(){ return !!CAR && (CAR.parts.seat.length + CAR.parts.steer.length + CAR.parts.belt.length + CAR.parts.stitch.length + CAR.parts.alc.length + CAR.parts.cab.length) > 0; }
function hasEngine(){ return !!CAR && CAR.parts.engine.length > 0; }
function cabinPose(){
  const f = CAR.front, W = CAR.dims.x, H = CAR.dims.y;
  CAR.model.updateMatrixWorld(true);
  const swList = [...CAR.parts.steer, ...[...CAR.parts.alc, ...CAR.parts.seat].filter(e => /((^|_)sw_|steer|wheel)/i.test(e.mat.name))];
  const sw = swList.length ? boxOf(swList) : null;
  const seats = [...CAR.parts.seat, ...CAR.parts.belt, ...CAR.parts.stitch, ...CAR.parts.alc];
  const cab = boxOf(seats.length ? seats : CAR.parts.cab);
  let eye;
  if (sw && !sw.isEmpty()){
    const c = sw.getCenter(new THREE.Vector3());
    // driver on the left (UAE cars are left-hand drive): use the wheel's own side
    eye = new THREE.Vector3(c.x, c.y + .2, c.z - f * .62);
  } else {
    const P = CAR.parts, x = f * W * .165;
    const st = P.stitch.length ? boxOf(P.stitch) : P.seat.length ? boxOf(P.seat) : null;
    if (st){ const front = f > 0 ? st.max.z : st.min.z; eye = new THREE.Vector3(x, st.max.y - .12, front - f * 1.08); }
    else { const rear = f > 0 ? cab.min.z : cab.max.z; eye = new THREE.Vector3(x, cab.max.y - .25, rear + f * .55); }
  }
  eye.y = Math.min(eye.y, H - .12);
  return [eye, eye.clone().add(new THREE.Vector3(0, -.035, f * .1))];
}
function enginePose(){
  const f = CAR.front, L = CAR.dims.z;
  CAR.model.updateMatrixWorld(true);
  // ignore long pipes (intercooler runs) so the camera finds the engine itself
  const core = CAR.parts.engine.filter(e => new THREE.Box3().setFromObject(e.mesh).getSize(new THREE.Vector3()).z < L * .45);
  const b = boxOf(core.length ? core : CAR.parts.engine), c = b.getCenter(new THREE.Vector3());
  const out = Math.sign(c.z) || -f;            // look from the end of the car the engine sits in
  return [new THREE.Vector3(2.4, Math.max(b.max.y, 1) + 1.9, c.z + out * 3.4), c];
}
function viewPose(k){
  const f = CAR.front, L = CAR.dims.z, W = CAR.dims.x, H = CAR.dims.y;
  const s = L / 4.6;
  if (k === 'cabin') return cabinPose();
  if (k === 'engine') return enginePose();
  switch (k){
    case 'side':  return [new THREE.Vector3(9.6 * s, 1.1, 0), new THREE.Vector3(0, H * .42, 0)];
    case 'rear':  return [new THREE.Vector3(-4.4 * s, 1.55, -f * 6.3 * s), new THREE.Vector3(0, H * .45, 0)];
    case 'wheel': return [new THREE.Vector3(W / 2 + 1.75, .55, f * (L * .31 + 1.35)), new THREE.Vector3(W / 2 - .1, .36, f * L * .31)];
    case 'top':   return [new THREE.Vector3(.01, 9.5 * s, f * .01), new THREE.Vector3(0, 0, 0)];
    default:      return [new THREE.Vector3(5.1 * s, 1.45, f * 7.0 * s), new THREE.Vector3(0, H * .4, 0)];
  }
}
function fitFactor(){
  // how far to step back so the car fills the free area the same way on any screen (baseline: 1200×750 desktop)
  const desk = innerWidth > 900, P = desk ? 420 : Math.round(innerHeight * .52);
  const fullH = desk ? innerHeight : innerHeight + P, freeW = desk ? innerWidth - P : innerWidth, freeH = desk ? innerHeight : innerHeight - P;
  const focal = fullH / 2 / Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
  const f = Math.max((focal / freeW) / 1.677, (focal / freeH) / 1.744 * .9) * (desk ? 1 : 1.18);
  return Math.min(Math.max(f, .8), 4.5);
}
function setCabinCam(on){
  document.body.classList.toggle('incabin', on);
  controls.minDistance = on ? .01 : 3.2; controls.maxDistance = on ? .5 : 22;
  controls.maxPolarAngle = on ? Math.PI * .78 : Math.PI * .485; controls.minPolarAngle = on ? Math.PI * .28 : 0;
  controls.enableZoom = !on; controls.rotateSpeed = on ? -.35 : 1;
  camera.fov = on ? 64 : 32; camera.near = on ? .02 : .1; camera.updateProjectionMatrix();
}
function goView(k, instant = false){
  if (!CAR) return;
  if (k === 'cabin' && !hasCabin()) k = 'front';
  if (k === 'engine' && !hasEngine()) k = 'rear';
  curView = k; setCabinCam(k === 'cabin');
  const [p, t] = viewPose(k);
  // portrait screens see less width: step back so the whole car fits
  const back = k === 'cabin' ? 1 : k === 'engine' ? Math.min(fitFactor(), 1.6) : fitFactor();
  p.sub(t).multiplyScalar(back).add(t);
  if (instant || reduce){ camera.position.copy(p); controls.target.copy(t); controls.update(); viewAnim = null; }
  else viewAnim = { p0:camera.position.clone(), t0:controls.target.clone(), p, t, s:performance.now(), d:1100 };
  renderTools();
}

/* =====================================================================
   8. EXHAUST SOUND (synthesised in the browser)
   ===================================================================== */
const DSP_SRC = `class EngineDSP{
  constructor(){ Object.assign(this,{rpm:850,thr:0,cyl:8,unev:.05,electric:false,ph:0,k:0,env:0,t:0,f0:90,popArm:0,popEnv:0,popGain:1,z:0,eph:0,seed:7}); }
  set(d){ Object.assign(this, d); }
  rnd(){ this.seed = (this.seed * 16807) % 2147483647; return this.seed / 2147483647 * 2 - 1; }
  render(o, sr){
    for (let i = 0; i < o.length; i++){
      let s = 0;
      if (this.electric){
        const f = 38 + this.rpm * .052; this.eph += f / sr;
        s = Math.sin(6.2832 * this.eph) * (.05 + .14 * this.thr) + Math.sin(6.2832 * this.eph * 2.997) * .04 * this.thr + this.rnd() * .006;
      } else {
        this.ph += this.rpm / 120 * this.cyl / sr;
        if (this.ph >= 1){
          this.ph -= 1; this.k = (this.k + 1) % this.cyl;
          const pat = ((this.k % 2) ? 1 : -1) * this.unev * ((this.k % 4) < 2 ? 1 : .55);
          this.env = (.42 + .58 * this.thr) * (1 + pat + .07 * this.rnd()); this.t = 0;
          this.f0 = 62 + this.rpm * .011;
          if (this.popArm > 0 && Math.random() < .2) this.popEnv = (1 + Math.random()) * this.popGain;
        }
        this.t += 1 / sr;
        const tau = .0065 - Math.min(this.rpm, 9500) / 9500 * .0038;
        const e = this.env * Math.exp(-this.t / tau);
        s = e * (Math.sin(6.2832 * this.f0 * this.t) * .9 + this.rnd() * .32);
        if (this.popEnv > .001){ s += this.popEnv * this.rnd() * .85; this.popEnv *= .9962; }
      }
      this.z += (s - this.z) * .4; o[i] = this.z;
    }
    if (this.popArm > 0) this.popArm -= o.length / sr;
  }
}`;
const WORKLET = DSP_SRC + `
class R1Engine extends AudioWorkletProcessor{
  constructor(){ super(); this.d = new EngineDSP(); this.port.onmessage = e => this.d.set(e.data); }
  process(_, outs){ this.d.render(outs[0][0], sampleRate); return true; }
}
registerProcessor('r1-engine', R1Engine);`;
const AUD = { ctx:null, node:null, on:false, rpm:0, thr:0, last:0 };
const EXH = {
  stock:{ label:'Stock', sub:'Factory system', lp:850, pk:4, drive:1.2, gain:.6, pop:0 },
  sport:{ label:'Sport valves', sub:'Valved cat-back, louder on demand', lp:2100, pk:7, drive:2.2, gain:.85, pop:.5 },
  race: { label:'Race straight-pipe', sub:'Track use only', lp:5200, pk:9, drive:3.6, gain:1, pop:1.4 },
};
function makeCurve(k){ const n = 1024, c = new Float32Array(n); for (let i = 0; i < n; i++){ const x = i / (n - 1) * 2 - 1; c[i] = Math.tanh(k * x) / Math.tanh(k); } return c; }
async function startEngine(){
  const eng = carDef().engine;
  if (!AUD.ctx){
    AUD.ctx = new AudioContext();
    const c = AUD.ctx;
    try {
      await c.audioWorklet.addModule(URL.createObjectURL(new Blob([WORKLET], { type:'application/javascript' })));
      AUD.node = new AudioWorkletNode(c, 'r1-engine', { outputChannelCount:[1] });
    } catch (err){
      // sandboxed pages can't load worklets: run the same engine model on the main thread
      const DSP = new Function(DSP_SRC + '; return EngineDSP;')(); const dsp = new DSP();
      const sp = c.createScriptProcessor(1024, 0, 1);
      sp.onaudioprocess = ev => dsp.render(ev.outputBuffer.getChannelData(0), c.sampleRate);
      AUD.node = { port:{ postMessage:d => dsp.set(d) }, connect:n => sp.connect(n) };
    }
    AUD.shaper = c.createWaveShaper(); AUD.lp = c.createBiquadFilter(); AUD.lp.type = 'lowpass';
    AUD.pk = c.createBiquadFilter(); AUD.pk.type = 'peaking'; AUD.pk.frequency.value = 115; AUD.pk.Q.value = 1.1;
    AUD.comp = c.createDynamicsCompressor(); AUD.comp.threshold.value = -14; AUD.comp.ratio.value = 4;
    AUD.out = c.createGain(); AUD.out.gain.value = 0;
    AUD.node.connect(AUD.shaper).connect(AUD.pk).connect(AUD.lp).connect(AUD.comp).connect(AUD.out).connect(c.destination);
    AUD.whine = c.createOscillator(); AUD.whine.type = 'sine'; AUD.wg = c.createGain(); AUD.wg.gain.value = 0;
    AUD.whine.connect(AUD.wg).connect(AUD.comp); AUD.whine.start();
  }
  await AUD.ctx.resume();
  configureSound();
  AUD.rpm = eng.electric ? 0 : 2400; AUD.on = true; AUD.out.gain.setTargetAtTime(EXH[S.exhaust].gain * .9, AUD.ctx.currentTime, .08);
  renderPane();
}
function configureSound(){
  if (!AUD.ctx) return;
  const eng = carDef().engine, x = eng.electric || AUD.forceStock ? EXH.stock : EXH[S.exhaust];
  AUD.node.port.postMessage({ cyl:eng.cyl || 8, unev:eng.unev || 0, electric:!!eng.electric, popGain:x.pop });
  AUD.shaper.curve = makeCurve(eng.electric ? 1 : x.drive);
  AUD.lp.frequency.value = eng.electric ? 9000 : x.lp; AUD.pk.gain.value = eng.electric ? 0 : x.pk;
  if (AUD.on) AUD.out.gain.setTargetAtTime(x.gain * .9, AUD.ctx.currentTime, .1);
}
function stopEngine(){ if (!AUD.ctx || !AUD.on) return; AUD.on = false; AUD.thr = 0; AUD.out.gain.setTargetAtTime(0, AUD.ctx.currentTime, .15); if (inApp) renderPane(); }
function engineTick(dt){
  if (!AUD.ctx) return;
  const eng = carDef().engine, idle = eng.electric ? 0 : 850, red = eng.red;
  if (AUD.on){
    const prev = AUD.rpm;
    if (AUD.thr) AUD.rpm += (red * 1.02 - AUD.rpm) * Math.min(dt * (eng.electric ? 1.6 : 3.4), 1);
    else AUD.rpm += (idle - AUD.rpm) * Math.min(dt * 1.5, 1);
    if (!eng.electric && AUD.thr && AUD.rpm > red * .985) AUD.rpm = red * (.93 + Math.random() * .03);   // limiter
    if (!eng.electric && !AUD.thr && prev > red * .5 && AUD.lastThr) AUD.node.port.postMessage({ popArm: EXH[S.exhaust].pop ? .9 : 0 });
    AUD.lastThr = AUD.thr;
    AUD.node.port.postMessage({ rpm:AUD.rpm, thr:AUD.thr });
    const boost = eng.turbo ? Math.max(0, (AUD.rpm - 2500) / red) * AUD.thr : 0;
    AUD.whine.frequency.value = 900 + AUD.rpm * .55; AUD.wg.gain.value = boost * .018;
    // body shake on rev
    if (CAR) CAR.model.rotation.z = Math.sin(performance.now() * .09) * .0012 * (AUD.rpm / red) * (eng.electric ? 0 : 1);
  }
  const t = $('#tachVal'); if (t){ t.textContent = Math.round(AUD.on ? AUD.rpm : 0).toLocaleString('en-US'); const nd = $('#tachNeedle'); if (nd) nd.setAttribute('transform', `rotate(${-120 + 240 * Math.min((AUD.on ? AUD.rpm : 0) / red, 1)} 60 62)`); }
}
function holdRev(on){ if (!AUD.on) return; AUD.thr = on ? 1 : 0; const b = $('#revBtn'); if (b) b.classList.toggle('on', on); }
addEventListener('keydown', e => { if (inApp && e.code === 'Space' && AUD.on && step === 'exhaust' && !e.repeat){ e.preventDefault(); holdRev(true); } });
addEventListener('keyup', e => { if (e.code === 'Space') holdRev(false); });

/* =====================================================================
   9. PANEL UI
   ===================================================================== */
const DEPTS = [['ext','Exterior',['car','colour','protect','glass','lights','wheels']],['int','Interior',['seats','cabin']],['eng','Engine',['tune','bay','exhaust']]];
const STEP_LABEL = { car:'Car', colour:'Colour', protect:'Protect', glass:'Glass', lights:'Lights', wheels:'Wheels', seats:'Seats', cabin:'Cabin', tune:'Tune', bay:'Engine bay', exhaust:'Exhaust' };
const STEPS = DEPTS.flatMap(d => d[2].map(k => [k, STEP_LABEL[k]]));
const deptOf = k => (DEPTS.find(d => d[2].includes(k)) || DEPTS[0])[0];
const lastIn = { ext:'car', int:'seats', eng:'tune' };
let xray = true;
const xrayOn = () => inApp && xray && hasEngine() && deptOf(step) === 'eng' && step !== 'exhaust';
let step = 'car', brandFilter = null;
const visited = new Set(['car']);
const STEP_ICON = {
  car:'<path d="M3 14l2-5.2A3 3 0 0 1 7.8 7h8.4a3 3 0 0 1 2.8 1.8L21 14v3.5a.5.5 0 0 1-.5.5H19a2 2 0 0 1-4 0H9a2 2 0 0 1-4 0H3.5a.5.5 0 0 1-.5-.5Z"/><path d="M3.5 14h17"/>',
  colour:'<path d="M12 3.5s6 6.4 6 10.8a6 6 0 0 1-12 0C6 9.9 12 3.5 12 3.5Z"/><path d="M9.2 15.2a3 3 0 0 0 2.3 2.3"/>',
  protect:'<path d="M12 3l7 2.8v5.7c0 4.4-3 7.6-7 9.5-4-1.9-7-5.1-7-9.5V5.8Z"/><path d="m8.8 12 2.2 2.2 4.2-4.4"/>',
  glass:'<path d="M3.5 16 6.8 7.5h10.4L20.5 16Z"/><path d="M9 10.5 7.6 14M12.6 9.5l-1.8 4.6"/>',
  lights:'<path d="M14 7a5 5 0 0 1 0 10h-1.5V7Z"/><path d="M9.5 8.5H4M9.5 12H3.5M9.5 15.5H4"/>',
  wheels:'<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="2.6"/><path d="M12 3.5v6M12 14.6v5.9M3.5 12h6M14.6 12h5.9"/>',
  seats:'<path d="M8 3.5h3.2a2 2 0 0 1 2 2.2l-.8 7.3H8.6a2.6 2.6 0 0 1-2.6-2.7l.1-4.8A2 2 0 0 1 8 3.5Z"/><path d="M12.4 13h4.6a2 2 0 0 1 2 2v1.5H7.2M8 16.5 6.8 20.5M16.5 16.5l1 4"/>',
  cabin:'<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="2.2"/><path d="M3.7 10.6h6.1M14.2 10.6h6.1M12 14.2v6.3"/>',
  tune:'<path d="M3.8 16.5a8.2 8.2 0 1 1 16.4 0"/><path d="m12 16.5 4.2-5.2"/><path d="M6.2 11.2l1.2.9M12 6.9v1.5M17.8 11.2l-1.2.9"/>',
  bay:'<path d="M5 8.5h9.5l2 2h2.8v6.5h-2.8l-2 2H8.2L5 15.8Z"/><path d="M8.5 8.5V5.8h5v2.7M2.6 11.2v4"/>',
  exhaust:'<path d="M3 9.5h9.5a3.5 3.5 0 0 1 0 7H3Z"/><path d="M18.5 8.5c1.4-.8 1.4-2.6 0-3.5M21 10c2-1.8 2-4.8 0-6.6"/>',
};
function placeLens(instant){
  const box = $('#steps'), lens = box && box.querySelector('.lens'), cur = box && box.querySelector('[aria-selected="true"]');
  if (!lens || !cur) return;
  if (instant) lens.style.transition = 'none';
  lens.style.width = cur.offsetWidth + 'px'; lens.style.transform = `translateX(${cur.offsetLeft}px)`;
  if (instant) requestAnimationFrame(() => lens.style.transition = '');
}
function goStep(k){
  const d0 = deptOf(step); step = k; visited.add(step); lastIn[deptOf(k)] = k;
  renderDepts(); renderSteps(); renderPane(); onStepCamera(d0 !== deptOf(k)); document.body.classList.toggle('xray', xrayOn()); wake(1200);
}
function placeDLens(instant){
  const box = $('#depts'), lens = box && box.querySelector('.lens'), cur = box && box.querySelector('[aria-selected="true"]');
  if (!lens || !cur) return;
  if (instant) lens.style.transition = 'none';
  lens.style.width = cur.offsetWidth + 'px'; lens.style.transform = `translateX(${cur.offsetLeft}px)`;
  if (instant) requestAnimationFrame(() => lens.style.transition = '');
}
function renderDepts(){
  const box = $('#depts'); if (!box) return;
  const first = !box.querySelector('.lens'), d = deptOf(step);
  if (first) box.innerHTML = '<i class="lens" aria-hidden="true"></i>' + DEPTS.map(([k, l]) => `<button role="tab" type="button" data-dept="${k}">${l}</button>`).join('');
  box.querySelectorAll('button').forEach(b => { b.setAttribute('aria-selected', String(b.dataset.dept === d)); b.onclick = () => { if (b.dataset.dept !== deptOf(step)) goStep(lastIn[b.dataset.dept]); }; });
  placeDLens(first);
}
function renderSteps(){
  const box = $('#steps'), dept = deptOf(step), first = box.dataset.dept !== dept;
  const LIST = DEPTS.find(d => d[0] === dept)[2].map(k => [k, STEP_LABEL[k]]);
  box.dataset.dept = dept; box.style.setProperty('--n', LIST.length);
  if (first){ box.innerHTML = '<i class="lens" aria-hidden="true"></i>' + LIST.map(([k, l], i) => `<button role="tab" type="button" data-step="${k}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${STEP_ICON[k]}</svg><span>${String(i + 1).padStart(2, '0')}</span>${l}</button>`).join(''); box.classList.remove('swap'); void box.offsetWidth; box.classList.add('swap'); }
  box.querySelectorAll('button').forEach(b => { const k = b.dataset.step; b.setAttribute('aria-selected', String(k === step)); b.classList.toggle('done', visited.has(k));
    b.onclick = () => { if (step !== k) goStep(k); }; });
  placeLens(first);
  const cur = box.querySelector('[aria-selected="true"]'); if (cur && box.scrollWidth > box.clientWidth) cur.scrollIntoView({ block:'nearest', inline:'center', behavior:'smooth' });
}
addEventListener('resize', () => { placeLens(true); placeDLens(true); });
function onStepCamera(deptChanged){
  const map = { wheels:'wheel', lights:'front', glass:'side', exhaust:'rear', seats:'cabin', cabin:'cabin', tune:'engine', bay:'engine' };
  const v = map[step] || ((curView === 'cabin' || curView === 'engine' || deptChanged) ? 'front' : null);
  if (v) goView(v);
}
const opt = (k, v, label, sub = '', extra = '') => `<button class="opt ${extra}" type="button" data-k="${k}" data-v="${v}" aria-pressed="${String(S[k]) === String(v)}">${label}${sub ? ` <small>${sub}</small>` : ''}</button>`;
const wide = (k, v, label, sub, price, extra = '') => `<button class="opt wide ${extra}" type="button" data-k="${k}" data-v="${v}" aria-pressed="${String(S[k]) === String(v)}"><span class="t"><span>${label}</span><span>${sub}</span></span><span class="p">${price}</span></button>`;
// small line drawing of each wheel design for the picker
function wheelIcon(style, n){
  const P = [], c = 24, r0 = 6, r1 = 17, pt = (a, r) => `${(c + Math.cos(a) * r).toFixed(1)} ${(c + Math.sin(a) * r).toFixed(1)}`;
  const step = Math.PI * 2 / n;
  for (let i = 0; i < n; i++){
    const a = i * step - Math.PI / 2;
    if (style === 'star') P.push(`<path d="M${pt(a, r0)}L${pt(a, r1)}" stroke-width="${n > 6 ? 3 : 4.5}"/>`);
    if (style === 'split') P.push(`<path d="M${pt(a, r0)}L${pt(a - .13, r1)}M${pt(a, r0)}L${pt(a + .13, r1)}" stroke-width="1.8"/>`);
    if (style === 'y') P.push(`<path d="M${pt(a, r0)}L${pt(a, 11)}L${pt(a - .22, r1)}M${pt(a, 11)}L${pt(a + .22, r1)}" stroke-width="2"/>`);
    if (style === 'turbine') P.push(`<path d="M${pt(a, r0)}Q${pt(a + .18, 12)} ${pt(a + .55, r1)}" stroke-width="2.6"/>`);
    if (style === 'mesh') P.push(`<path d="M${pt(a, r0)}Q${pt(a + .2, 12)} ${pt(a + .5, r1)}M${pt(a, r0)}Q${pt(a - .2, 12)} ${pt(a - .5, r1)}" stroke-width="1.3"/>`);
    if (style === 'monoblock') P.push(`<path d="M${pt(a + step / 2 - step * .3, 9)}L${pt(a + step / 2 - step * .34, 15)}L${pt(a + step / 2 + step * .34, 15)}L${pt(a + step / 2 + step * .3, 9)}Z" fill="#0b0b0c" stroke="none"/>`);
  }
  const disc = style === 'monoblock' ? `<circle cx="24" cy="24" r="16.5" fill="currentColor" stroke="none"/>` : '';
  return `<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-linecap="round" aria-hidden="true"><circle cx="24" cy="24" r="21" stroke-width="2.4"/><circle cx="24" cy="24" r="18.5" stroke-width=".8" opacity=".5"/>${disc}${P.join('')}<circle cx="24" cy="24" r="${r0}" fill="currentColor" stroke="none"/><circle cx="24" cy="24" r="2" fill="#c81e25" stroke="none"/></svg>`;
}
const priceTag = v => v ? '+ ' + fmt(Math.round(v * CAT[carDef().cat].mult / 50) * 50) : 'Included';
function navRow(){
  const i = STEPS.findIndex(s => s[0] === step);
  const lab = j => deptOf(STEPS[j][0]) !== deptOf(step) ? DEPTS.find(d => d[0] === deptOf(STEPS[j][0]))[1] : STEPS[j][1];
  return `<div class="nextrow">${i > 0 ? `<button class="btn" type="button" data-go="${STEPS[i - 1][0]}">← ${lab(i - 1)}</button>` : '<span></span>'}${i < STEPS.length - 1 ? `<button class="btn solid" type="button" data-go="${STEPS[i + 1][0]}">${lab(i + 1)} →</button>` : `<button class="btn solid" type="button" data-calc>Calculate my cost →</button>`}</div>`;
}
function renderPane(){
  const c = carDef(), P = CAR ? CAR.parts : null, B = CAR ? CAR.build : null;
  let h = '';
  if (step === 'car'){
    const list = CARS.filter(x => !brandFilter || x.brand === brandFilter);
    h = `<h2>Your car</h2><p class="lede">Pick the make and model. The options that follow fit this exact car.</p>
      <div class="brands" role="group" aria-label="Brand"><button class="opt" type="button" data-brand="" aria-pressed="${!brandFilter}">All</button>${BRANDS.map(b => `<button class="opt" type="button" data-brand="${b}" aria-pressed="${brandFilter === b}">${b}</button>`).join('')}</div>
      <div class="models">${list.map(x => `<button class="model" type="button" data-car="${x.id}" aria-pressed="${S.car === x.id}"><div><b>${x.brand} ${x.name}</b><span>${x.id === PHOTO_CAR ? 'Real photos · colour and lights' : CAT[x.cat].label + ' · ' + x.engine.label}</span></div><span>${S.car === x.id ? 'Selected' : x.id === PHOTO_CAR ? 'Photo' : ''}</span></button>`).join('')}</div>
      <p class="credit">3D model: <a href="${c.credit[2]}" target="_blank" rel="noopener">${c.credit[0]}</a> by ${c.credit[1]}, ${c.lic || 'CC BY 4.0'}, via Sketchfab, optimised and de-badged by R one. Brand names identify the vehicle only; R one is not affiliated with the makers.</p>`;
  }
  if (step === 'colour'){
    const fins = METHOD_FIN[S.method];
    const nm = S.color ? (S.colorName || S.color.toUpperCase()) : 'Factory colour';
    h = `<h2>Colour</h2><p class="lede">Respray in our booth or wrap in cast vinyl. Pick a colour and a finish; the car changes as you choose.</p>
      <div class="grp"><div class="mono">Method</div><div class="opts">${opt('method','paint','Paint','Booth respray')}${opt('method','wrap','Wrap','Reversible')}</div></div>
      <div class="grp"><div class="mono">Colour <em>${nm}</em></div><div class="sw" role="group" aria-label="Colour">
        <button class="factory" type="button" data-color="" aria-pressed="${!S.color}" aria-label="Factory colour"><span>OEM</span></button>
        ${PALETTE.map(([n, hex]) => `<button type="button" style="--c:${hex}" data-color="${hex}" data-name="${n}" aria-pressed="${S.color === hex}" aria-label="${n}" title="${n}"></button>`).join('')}
        <label class="custom" title="Any colour"><span class="sr">Custom colour</span><input type="color" id="customColor" value="${S.color || '#888888'}"></label>
      </div></div>
      ${colourCodeHTML()}
      <div class="grp"><div class="mono">Finish <em>${FIN[S.method === 'wrap' && S.finish === 'factory' ? 'gloss' : S.finish].label}</em></div><div class="opts">${fins.map(f => opt('finish', f, FIN[f].label)).join('')}</div></div>
      ${P.paint.length ? `<div class="grp"><div class="mono">Stripes <em>${STRIPES[S.stripe].label}</em></div><div class="opts">${Object.entries(STRIPES).map(([k, x]) => opt('stripe', k, x.label, k === 'none' ? '' : priceTag(PRICES.stripes[k]))).join('')}</div></div>
      ${S.stripe !== 'none' ? `<div class="grp"><div class="mono">Stripe colour <em>${STRIPE_COL[S.stripeCol][0]}</em></div><div class="sw" role="group" aria-label="Stripe colour">${STRIPE_COL.map(([n, hex], i) => `<button type="button" style="--c:${hex}" data-k="stripeCol" data-v="${i}" aria-pressed="${S.stripeCol === i}" aria-label="${n}" title="${n}"></button>`).join('')}</div></div>` : ''}` : ''}
      ${!P.paint.length ? '<p class="na">Colour isn\'t mapped on this model yet.</p>' : ''}`;
  }
  if (step === 'protect'){
    h = `<h2>Protect</h2><p class="lede">Self-healing film against stone chips and sand, and a ceramic layer for gloss that lasts.</p>
      <div class="grp"><div class="mono">Paint protection film</div><div class="opts">
        ${wide('ppf','none','No film','Paint as it is', 'Included')}
        ${wide('ppf','front','Front end','Bumper, bonnet, wings, mirrors', priceTag(PRICES.ppf.front))}
        ${wide('ppf','full','Full body · gloss','Every painted panel', priceTag(PRICES.ppf.full))}
        ${wide('ppf','matte','Full body · matte','Turns any gloss colour satin-matte', priceTag(PRICES.ppf.matte))}
      </div></div>
      <div class="grp"><div class="mono">Ceramic coating</div><div class="opts">
        ${wide('ceramic','none','None','', 'Included')}
        ${wide('ceramic','two','2-year coating','Deeper gloss, water beads off', priceTag(PRICES.ceramic.two))}
        ${wide('ceramic','five','5-year coating','Multi-layer, our longest', priceTag(PRICES.ceramic.five))}
      </div></div>`;
  }
  if (step === 'glass'){
    h = `<h2>Window tint</h2><p class="lede">Heat-rejecting ceramic film. Darker shades are here to preview; we only fit what's legal on UAE roads.</p>
      ${P.glass.length ? `<div class="grp"><div class="opts">${TINT.map(t => wide('tint', t.k, t.label, t.sub, t.preview ? 'Preview' : priceTag(PRICES.tint[t.k]), t.preview ? 'warn' : '')).join('')}</div></div>` : '<p class="na">Glass isn\'t mapped on this model yet.</p>'}`;
  }
  if (step === 'lights'){
    h = `<h2>Lights</h2><p class="lede">Smoked lenses and daytime light colour. Switch the lights on to see them glow.</p>
      ${P.light.length ? `
      <div class="grp"><div class="mono">Lights</div><div class="opts">${opt('lightsOn', false, 'Off')}${opt('lightsOn', true, 'On')}</div></div>
      <div class="grp"><div class="mono">Headlights</div><div class="opts">${wide('headSmoke', false, 'Clear', 'Factory lenses', 'Included')}${wide('headSmoke', true, 'Smoked', 'Tinted lens film', priceTag(PRICES.headSmoke))}</div></div>
      <div class="grp"><div class="mono">Daytime light colour</div><div class="opts">${DRL.map(d => opt('drl', d[1], d[0], d[1] === 'white' ? '' : priceTag(PRICES.drl[d[1]]))).join('')}</div></div>
      <div class="grp"><div class="mono">Taillights</div><div class="opts">${wide('tailSmoke', false, 'Stock', 'Factory red', 'Included')}${wide('tailSmoke', true, 'Smoked', 'Dark tinted film', priceTag(PRICES.tailSmoke))}</div></div>`
      : '<p class="na">Lights aren\'t mapped on this model yet.</p>'}`;
  }
  if (step === 'wheels'){
    const rimOK = B.rim.length + B.rimTex.length > 0, calOK = B.caliper.length > 0, chrOK = B.chrome.length > 0;
    const canForge = rimOK && !!wheelsOf(), forged = S.wheel === 'forged' && canForge, inch = rimInches();
    const fp = PRICES.forged;
    const sw = (k, list) => `<div class="sw fsw" role="group">${list.map((f, i) => f[1] ? `<button type="button" style="--c:${f[1]}" class="${f[3] > .4 ? 'matte' : ''}" data-k="${k}" data-v="${i}" aria-pressed="${S[k] === i}" aria-label="${f[0]}" title="${f[0]}"></button>` : `<button class="factory" type="button" data-k="${k}" data-v="${i}" aria-pressed="${S[k] === i}" aria-label="${f[0]}"><span>=</span></button>`).join('')}</div>`;
    h = `<h2>Wheels</h2><p class="lede">${forged ? 'Your own forged wheel, drawn on the car as you design it. Made to order and fitted in the bay.' : 'Refinish the factory rims, or design a forged set of your own.'}</p>
      ${canForge ? `<div class="wpick" role="group" aria-label="Wheels">
        <button type="button" data-k="wheel" data-v="factory" aria-pressed="${!forged}"><b>Factory wheels</b><span>Refinish the rims you have</span></button>
        <button type="button" data-k="wheel" data-v="forged" aria-pressed="${forged}" class="forge"><i>New</i><b>R one Forged</b><span>Design your own set</span></button>
      </div>` : ''}
      ${forged ? `
      <button type="button" class="ffilm" id="filmBtn"><img src="media/forged-poster.webp" alt="" loading="lazy"><span><b>Watch the idea</b><em>10 sec · R one Forged</em></span><i aria-hidden="true">▶</i></button>
      <div class="grp"><div class="mono">Design <em>${STYLES[S.fStyle].label}</em></div><div class="fstyles">${Object.entries(STYLES).map(([k, st]) => `<button type="button" data-k="fStyle" data-v="${k}" aria-pressed="${S.fStyle === k}">${wheelIcon(k, STYLES[k].spokes ? S.fSpokes : 10)}<b>${st.label}</b><span>${st.sub}</span></button>`).join('')}</div></div>
      ${STYLES[S.fStyle].spokes ? `<div class="grp"><div class="mono">Spokes <em>${S.fSpokes}</em></div><div class="opts">${SPOKES.map(n => opt('fSpokes', n, n)).join('')}</div></div>` : ''}
      <div class="grp"><div class="mono">Face <em>${DEPTH[S.fDepth][0]}</em></div><div class="opts">${DEPTH.map((d, i) => opt('fDepth', i, d[0])).join('')}</div></div>
      <div class="grp"><div class="mono">Size <em>${inch + S.fSize} inch</em></div><div class="opts">${[0, 1, 2, 3].map(i => opt('fSize', i, (inch + i) + '"', i ? '+' + i : 'Factory size')).join('')}</div></div>
      <div class="grp"><div class="mono">Finish <em>${F_FINISH[S.fFinish][0]}</em></div>${sw('fFinish', F_FINISH)}</div>
      <div class="grp"><div class="mono">Face cut</div><div class="opts">${wide('fTwo', false, 'One colour', 'Face and spokes in the finish', 'Included')}${wide('fTwo', true, 'Two-tone', 'Diamond-cut face, painted sides', priceTag(fp.twoTone))}</div></div>
      <div class="grp"><div class="mono">Lip <em>${F_LIP[S.fLip][0]}</em></div>${sw('fLip', F_LIP)}</div>
      <p class="note">Set of 4 from ${priceTag(fp.base).replace('+ ', '')}. Fitment checked to your hub, brakes and offset before we cut.</p>`
      : (rimOK ? `<div class="grp"><div class="mono">Rim finish <em>${RIMS[S.rim][0]}</em></div><div class="opts">${RIMS.map((r, i) => opt('rim', i, r[0], i ? '' : 'OEM')).join('')}</div></div>` : '<p class="na">Rims aren\'t mapped on this model yet.</p>')}
      <div class="grp"><div class="mono">Ride height <em>${DROP[S.drop][0]}</em></div><div class="opts">${DROP.map((x, i) => wide('drop', i, x[0], x[2], i ? priceTag(PRICES.drop[i]) : 'Included')).join('')}</div></div>
      ${calOK ? `<div class="grp"><div class="mono">Calipers <em>${CALIPERS[S.caliper][0]}</em></div><div class="opts">${CALIPERS.map((r, i) => opt('caliper', i, r[0])).join('')}</div></div>` : ''}
      ${chrOK ? `<div class="grp"><div class="mono">Chrome delete</div><div class="opts">${wide('chromeDelete', false, 'Keep chrome', 'Factory trim', 'Included')}${wide('chromeDelete', true, 'Gloss black trim', 'Chrome wrapped in black', priceTag(PRICES.chromeDelete))}</div></div>` : ''}`;
  }
  const swatch = (k, list, i) => i === 0
    ? `<button class="factory" type="button" data-k="${k}" data-v="0" aria-pressed="${S[k] === 0}" aria-label="Factory"><span>OEM</span></button>`
    : `<button type="button" style="--c:${list[i][1]}" data-k="${k}" data-v="${i}" aria-pressed="${S[k] === i}" aria-label="${list[i][0]}" title="${list[i][0]}"></button>`;
  const swatches = (k, list, label) => `<div class="grp"><div class="mono">${label} <em>${list[S[k]][0]}</em></div><div class="sw" role="group" aria-label="${label}">${list.map((_, i) => swatch(k, list, i)).join('')}</div></div>`;
  const deptHead = (kick, title, lede) => `<div class="dhead"><span class="kick">${kick}</span><h2>${title}</h2></div><p class="lede">${lede}</p>`;
  if (step === 'seats'){
    const ok = P.seat.length || P.stitch.length || P.belt.length;
    h = deptHead('Interior · 01', 'Seats', 'Re-trimmed in Nappa leather with contrast stitching. The camera is in the driver\'s seat: drag to look around.') +
      (ok ? `${P.seat.length ? swatches('seat', SEAT_COL, 'Leather') : ''}
      ${P.stitch.length ? swatches('stitch', STITCH_COL, 'Stitching') : ''}
      ${P.belt.length ? swatches('belt', BELT_COL, 'Seat belts') : ''}
      <p class="note">${[P.seat.length && 'Leather ' + priceTag(PRICES.seat).toLowerCase(), P.stitch.length && 'stitching ' + priceTag(PRICES.stitch).toLowerCase(), P.belt.length && 'belts ' + priceTag(PRICES.belt).toLowerCase()].filter(Boolean).join(' · ')}</p>`
      : '<p class="na">This model\'s seats aren\'t mapped yet. We quote a re-trim at inspection.</p>');
  }
  if (step === 'cabin'){
    h = deptHead('Interior · 02', 'Cabin', 'Alcantara on the wheel and headlining, and the trim around the dash and doors.') +
      `${P.alc.length ? swatches('alc', ALC_COL, 'Alcantara') : ''}
      ${P.trim.length ? `<div class="grp"><div class="mono">Trim <em>${TRIM[S.trim].label}</em></div><div class="opts">${Object.entries(TRIM).map(([k, t]) => wide('trim', k, t.label, t.sub, k === 'factory' ? 'Included' : priceTag(PRICES.trim[k]))).join('')}</div></div>` : ''}
      ${!P.alc.length && !P.trim.length ? '<p class="na">Cabin trim isn\'t mapped on this model yet. We quote it at inspection.</p>' : ''}`;
  }
  if (step === 'tune'){
    const e = c.engine, g = STAGE_GAIN[e.turbo ? 'turbo' : 'na'];
    h = deptHead('Engine · 01', 'Tune', e.electric ? 'Electric drive has no ECU map we change. Ask us about software and cooling upgrades.' : `ECU calibration for the ${e.label}, written on our rolling road. Gains are typical; your dyno sheet confirms them.`) +
      (e.electric ? '' : `<div class="grp"><div class="mono">Stage <em>${STAGES[S.stage][0]}</em></div><div class="opts">${STAGES.map((s, i) => wide('stage', i, s[0] + (i ? ` <i class="gain">+${g[i]}%</i>` : ''), i === 3 && !e.turbo ? 'Forced induction conversion' : s[1], i ? priceTag(PRICES.stage[i]) : 'Included', i === 3 ? 'warn' : '')).join('')}</div></div>
      <div class="pbar" aria-hidden="true"><span class="mono">Power</span><div><i style="width:${Math.round(100 / (1 + g[3] / 100))}%"></i><b style="width:${Math.round(100 * (1 + g[S.stage] / 100) / (1 + g[3] / 100))}%"></b></div><span class="mono">${g[S.stage] ? '+' + g[S.stage] + '%' : 'Stock'}</span></div>`) +
      (hasEngine() ? `<div class="grp"><div class="mono">View</div><div class="opts"><button class="opt" type="button" data-xray="1" aria-pressed="${xray}">X-ray body</button><button class="opt" type="button" data-xray="0" aria-pressed="${!xray}">Solid body</button></div></div>` : (e.electric ? '' : '<p class="na">The engine isn\'t modelled on this car. Tuning still applies.</p>'));
  }
  if (step === 'bay'){
    h = deptHead('Engine · 02', 'Engine bay', 'Covers, turbo housings and intake pieces refinished in heat-proof ceramic coating.') +
      (hasEngine() ? swatches('bay', BAY_COL.map(b => [b[0], b[1]]), 'Finish') + `<div class="grp"><div class="mono">View</div><div class="opts"><button class="opt" type="button" data-xray="1" aria-pressed="${xray}">X-ray body</button><button class="opt" type="button" data-xray="0" aria-pressed="${!xray}">Solid body</button></div></div>`
        : '<p class="na">The engine isn\'t modelled on this car. We quote bay detailing at inspection.</p>');
  }
  if (step === 'exhaust'){
    const e = c.engine;
    h = `<h2>Exhaust</h2><p class="lede">${e.electric ? 'This car is electric, so there\'s no exhaust to change. You can still hear the motors.' : `Hear the ${e.label} on each system. Turn your sound up, start the engine and hold to rev.`}</p>
      ${e.electric ? '' : `<div class="grp"><div class="mono">Sound</div><div class="opts">${Object.entries(EXH).map(([k, x]) => wide('exhaust', k, x.label, x.sub, priceTag(PRICES.exhaust[k]), k === 'race' ? 'warn' : '')).join('')}</div></div>`}
      ${tipsHTML()}
      <div class="tach"><svg viewBox="0 0 120 72" aria-hidden="true"><path d="M14 62 A48 48 0 1 1 106 62" fill="none" stroke="#2c2f35" stroke-width="2"/><path d="M84 18 A48 48 0 0 1 106 62" fill="none" stroke="#E4262C" stroke-width="2"/><line id="tachNeedle" x1="60" y1="62" x2="60" y2="20" stroke="#F2F2EF" stroke-width="1.5" transform="rotate(-120 60 62)"/></svg>
        <div class="rpm"><span class="mono">${e.electric ? 'Motor rpm' : 'rpm'}</span><b id="tachVal">0</b><span class="mono">Redline ${e.red.toLocaleString('en-US')}</span></div></div>
      ${AUD.on ? `<button class="rev" id="revBtn" type="button">Hold to rev · or hold space</button><div class="nextrow"><button class="btn" type="button" id="stopBtn">Stop engine</button><span></span></div>`
               : `<button class="rev" id="startEng" type="button">Start engine</button>`}`;
  }
  const pane = $('#pane'), changed = pane.dataset.step !== step;
  pane.innerHTML = h + '<div style="height:20px"></div>' + navRow();
  if (changed){ pane.dataset.step = step; pane.scrollTop = 0; pane.classList.remove('enter'); void pane.offsetWidth; pane.classList.add('enter'); }
  bindPane();
}
// R one Forged explainer film: plays once the first time Forged is picked, replayable from the wheels pane
const FILM_KEY = 'r1_forged_film';
function seenFilm(){ try { return localStorage.getItem(FILM_KEY) === '1'; } catch (e){ return false; } }
function playFilm(){
  if (document.querySelector('.film')) return;
  try { localStorage.setItem(FILM_KEY, '1'); } catch (e){}
  const el = document.createElement('div');
  el.className = 'film'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'R one Forged film');
  const probe = document.createElement('video');
  const ext = probe.canPlayType('video/mp4; codecs="avc1.640028"') ? 'mp4' : 'webm';
  const src = `media/forged${SMALL ? '-m' : ''}.${ext}`;
  el.innerHTML = `<video muted playsinline preload="auto" poster="media/forged-poster.webp" src="${src}"></video>
    <div class="film-bar"><i></i></div>
    <button type="button" class="film-x">Skip · design your wheel</button>`;
  document.body.appendChild(el);
  const vid = el.querySelector('video'), bar = el.querySelector('.film-bar i');
  let done = false;
  const close = () => {
    if (done) return; done = true;
    el.classList.add('out'); document.removeEventListener('keydown', onKey);
    setTimeout(() => el.remove(), 600); wake(300);
  };
  const onKey = e => { if (e.key === 'Escape') close(); };
  document.addEventListener('keydown', onKey);
  el.querySelector('.film-x').onclick = close;
  vid.addEventListener('timeupdate', () => { if (vid.duration) bar.style.transform = `scaleX(${vid.currentTime / vid.duration})`; });
  vid.addEventListener('ended', close);
  vid.addEventListener('error', close);
  requestAnimationFrame(() => el.classList.add('in'));
  const p = vid.play(); if (p && p.catch) p.catch(() => {});
}
function bindPane(){
  const pane = $('#pane');
  pane.querySelectorAll('[data-k]').forEach(b => b.onclick = () => {
    const k = b.dataset.k; let v = b.dataset.v;
    if (v === 'true' || v === 'false') v = v === 'true'; else if (/^\d+$/.test(v)) v = +v;
    S[k] = v;
    if (k === 'method'){ if (!METHOD_FIN[v].includes(S.finish)) S.finish = v === 'wrap' ? 'gloss' : 'factory'; }
    if (k === 'exhaust') configureSound();
    applyBuild(); renderPane();
    if (k === 'wheel' && v === 'forged' && !seenFilm()) playFilm();
  });
  const fb = pane.querySelector('#filmBtn'); if (fb) fb.onclick = playFilm;
  pane.querySelectorAll('[data-color]').forEach(b => b.onclick = () => { S.color = b.dataset.color || null; S.colorName = b.dataset.name || null; if (S.color && S.finish === 'factory' && S.method === 'paint') S.finish = 'gloss'; applyBuild(); renderPane(); });
  const cc = $('#customColor'); if (cc) cc.oninput = e => { S.color = e.target.value; S.colorName = 'Custom ' + e.target.value.toUpperCase(); if (S.finish === 'factory') S.finish = 'gloss'; applyBuild(); const em = pane.querySelector('.grp:nth-of-type(2) .mono em'); if (em) em.textContent = S.colorName; };
  if (cc) cc.onchange = () => renderPane();
  pane.querySelectorAll('[data-brand]').forEach(b => b.onclick = () => { brandFilter = b.dataset.brand || null; renderPane(); });
  pane.querySelectorAll('[data-car]').forEach(b => b.onclick = () => b.dataset.car === PHOTO_CAR ? location.assign('/studio/real/') : switchCar(b.dataset.car));
  pane.querySelectorAll('[data-go]').forEach(b => b.onclick = () => { goStep(b.dataset.go); $('#pane').scrollTop = 0; });
  pane.querySelectorAll('[data-xray]').forEach(b => b.onclick = () => { xray = b.dataset.xray === '1'; document.body.classList.toggle('xray', xrayOn()); renderPane(); wake(800); });
  pane.querySelectorAll('[data-calc]').forEach(b => b.onclick = openEstimate);
  bindColourCode();
  const se = $('#startEng'); if (se) se.onclick = startEngine;
  const sb = $('#stopBtn'); if (sb) sb.onclick = stopEngine;
  const rv = $('#revBtn');
  if (rv){ rv.onpointerdown = e => { e.preventDefault(); rv.setPointerCapture(e.pointerId); holdRev(true); }; rv.onpointerup = rv.onpointercancel = rv.onlostpointercapture = () => holdRev(false); }
}
let switching = false;
async function switchCar(id){
  if (switching || id === S.car) return; switching = true;
  stopEngine(); S.car = id; renderPane();
  const fade = to => new Promise(r => { const from = renderer.toneMappingExposure, t0 = performance.now(); (function f(){ const k = Math.min((performance.now() - t0) / 260, 1); renderer.toneMappingExposure = from + (to - from) * k; k < 1 ? requestAnimationFrame(f) : r(); })(); });
  await fade(0);
  try { await loadCar(id, { silent:true }); hideToast(); } catch (e){ showToast('That model could not load. Check your connection and try again.'); }
  bakeShadow(); goView(curView, true); updateCarLabel(); renderPane();
  await fade(envExposure); switching = false;
}
function updateCarLabel(){ const c = carDef(); $('#clBrand').textContent = c.brand + ' · ' + CAT[c.cat].label; $('#clName').textContent = c.name; $('#ignBrand').textContent = c.brand; $('#ignName').textContent = c.name;
  $('#footCredit').innerHTML = `3D model <a href="${c.credit[2]}" target="_blank" rel="noopener">${c.credit[0]}</a> by ${c.credit[1]} (${c.lic || 'CC BY 4.0'}, modified). Locations: Poly Haven (CC0). Preview only; the finished car is confirmed at inspection.`; }

/* tools */
function renderTools(){
  $('#views').innerHTML = Object.entries(VIEWS).filter(([k]) => (k !== 'cabin' || hasCabin()) && (k !== 'engine' || hasEngine())).map(([k, l]) => `<button type="button" data-view="${k}" aria-pressed="${curView === k}">${l}</button>`).join('');
  $('#views').querySelectorAll('button').forEach(b => b.onclick = () => goView(b.dataset.view));
  $('#envs').innerHTML = Object.entries(ENVS).map(([k, e]) => `<button type="button" data-env="${k}" aria-pressed="${S.env === k}">${e.label}</button>`).join('');
  $('#envs').querySelectorAll('button').forEach(b => b.onclick = async () => { await setEnv(b.dataset.env); bakeShadow(); saveHash(); });
}
let compare = false, splitX = .5;
$('#cmpBtn').onclick = () => { compare = !compare; document.body.classList.toggle('compare', compare); $('#cmpBtn').setAttribute('aria-pressed', compare); placeSplit(); };
function placeSplit(){ $('#split').style.left = (splitX * 100) + '%'; }
(() => { const h = $('#splitHandle'); let drag = false;
  h.onpointerdown = e => { drag = true; h.setPointerCapture(e.pointerId); };
  h.onpointermove = e => { if (!drag) return; splitX = Math.min(Math.max(e.clientX / innerWidth, .05), .95); placeSplit(); };
  h.onpointerup = h.onpointercancel = () => drag = false;
  h.onkeydown = e => { if (e.key === 'ArrowLeft') splitX = Math.max(.05, splitX - .03); if (e.key === 'ArrowRight') splitX = Math.min(.95, splitX + .03); placeSplit(); };
})();
$('#photoBtn').onclick = () => {
  render(); const url = canvas.toDataURL('image/jpeg', .93);
  const a = document.createElement('a'); a.href = url; a.download = `R1-build-${S.car}.jpg`; a.click(); showToast('Photo saved');
};
$('#shareBtn').onclick = async () => { saveHash(); try { await navigator.clipboard.writeText(location.href); showToast('Link to this build copied'); } catch (e){ showToast('Copy this page\'s address to share your build'); } };
function saveHash(){ try { history.replaceState(null, '', '#b=' + btoa(encodeURIComponent(JSON.stringify(S)))); } catch (e){} }
let toastT;
function showToast(t, ms = 2600){ const el = $('#toast'); el.textContent = t; el.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(hideToast, ms); }
function hideToast(){ $('#toast').classList.remove('on'); }

/* =====================================================================
   10. ESTIMATE → BOOKING
   ===================================================================== */
function estimate(){
  const c = carDef(), mult = CAT[c.cat].mult, L = [];
  const fin = S.method === 'wrap' && S.finish === 'factory' ? 'gloss' : S.finish;
  if (S.color || S.finish !== 'factory' || S.method === 'wrap') L.push({ k:S.method === 'wrap' ? 'Full wrap' : 'Full respray', d:`${S.color ? (S.colorName || S.color) : 'Factory colour'} · ${FIN[fin].label}`, v:PRICES[S.method][fin] });
  if (S.ppf !== 'none') L.push({ k:'Paint protection film', d:{ front:'Front end', full:'Full body, gloss', matte:'Full body, matte' }[S.ppf], v:PRICES.ppf[S.ppf] });
  if (S.ceramic !== 'none') L.push({ k:'Ceramic coating', d:S.ceramic === 'two' ? '2-year' : '5-year', v:PRICES.ceramic[S.ceramic] });
  const t = TINT.find(x => x.k === S.tint);
  if (S.tint !== 'factory') L.push({ k:'Window tint', d:t.preview ? `${t.label} preview only, not fitted (above UAE limit)` : `${t.label} ceramic film`, v:PRICES.tint[S.tint] });
  if (S.headSmoke) L.push({ k:'Smoked headlights', d:'Lens film', v:PRICES.headSmoke });
  if (S.drl !== 'white') L.push({ k:'Daytime light colour', d:DRL.find(d => d[1] === S.drl)[0], v:PRICES.drl[S.drl] });
  if (S.tailSmoke) L.push({ k:'Smoked taillights', d:'Lens film', v:PRICES.tailSmoke });
  if (S.wheel === 'forged' && CAR && wheelsOf()){
    const fp = PRICES.forged;
    L.push({ k:'R one Forged wheels', d:`${STYLES[S.fStyle].label}${STYLES[S.fStyle].spokes ? ', ' + S.fSpokes + ' spokes' : ''}, ${DEPTH[S.fDepth][0].toLowerCase()}, ${rimInches() + S.fSize}", ${F_FINISH[S.fFinish][0].toLowerCase()}${S.fTwo ? ' two-tone' : ''}, set of 4`, v:fp.base + fp.size[S.fSize] + (S.fTwo ? fp.twoTone : 0) + (S.fLip ? fp.lip : 0) });
  } else if (S.rim) L.push({ k:'Rim refinish', d:`${RIMS[S.rim][0]}, set of 4`, v:PRICES.rim });
  if (S.caliper) L.push({ k:'Caliper paint', d:CALIPERS[S.caliper][0], v:PRICES.caliper });
  if (S.chromeDelete) L.push({ k:'Chrome delete', d:'Gloss black trim', v:PRICES.chromeDelete });
  if (S.stripe !== 'none') L.push({ k:'Stripes', d:`${STRIPES[S.stripe].label}, ${STRIPE_COL[S.stripeCol][0].toLowerCase()} vinyl`, v:PRICES.stripes[S.stripe] });
  if (S.drop) L.push({ k:'Lowering', d:`${DROP[S.drop][0]} · ${DROP[S.drop][2]}`, v:PRICES.drop[S.drop] });
  if (!c.engine.electric && S.exhaust !== 'stock') L.push({ k:'Exhaust', d:EXH[S.exhaust].label + (S.exhaust === 'race' ? ', track use only' : ''), v:PRICES.exhaust[S.exhaust] });
  if (!c.engine.electric && S.tip && S.tip !== 'stock') L.push({ k:'Exhaust tips', d:`${TIPS[S.tip].label}, ${TIP_FIN[S.tipFin].toLowerCase()}`, v:PRICES.tips[S.tip] + PRICES.tipFinish[S.tipFin] });
  if (S.seat) L.push({ k:'Leather re-trim', d:`${SEAT_COL[S.seat][0]} Nappa, front and rear seats`, v:PRICES.seat });
  if (S.stitch) L.push({ k:'Contrast stitching', d:STITCH_COL[S.stitch][0], v:PRICES.stitch });
  if (S.belt) L.push({ k:'Coloured seat belts', d:BELT_COL[S.belt][0], v:PRICES.belt });
  if (S.alc) L.push({ k:'Alcantara', d:`${ALC_COL[S.alc][0]}, wheel and headlining`, v:PRICES.alcantara });
  if (S.trim !== 'factory') L.push({ k:'Cabin trim', d:TRIM[S.trim].label, v:PRICES.trim[S.trim] });
  if (!c.engine.electric && S.stage) L.push({ k:'ECU tune', d:`${STAGES[S.stage][0]} · ${STAGES[S.stage][1]}`, v:PRICES.stage[S.stage] });
  if (S.bay) L.push({ k:'Engine bay finish', d:`${BAY_COL[S.bay][0]} ceramic`, v:PRICES.bay });
  L.forEach(l => l.v = Math.round(l.v * mult / 50) * 50);
  const sub = L.reduce((a, l) => a + l.v, 0), vat = Math.round(sub * VAT);
  return { L, sub, vat, total:sub + vat, mult, c };
}
function updateTotals(){ const e = estimate(); $('#sumVal').textContent = fmt(e.total); $('#chipVal').textContent = fmt(e.total); }
function summaryText(e){ return e.L.map(l => `• ${l.k}: ${l.d}`).join('\n') || '• Inspection only'; }
const sheet = $('#sheet'), card = $('#sheetCard');
function openSheet(html){ card.innerHTML = html; sheet.classList.add('on'); const f = card.querySelector('button, input'); f && f.focus(); }
function closeSheet(){ sheet.classList.remove('on'); }
sheet.onclick = e => { if (e.target === sheet) closeSheet(); };
addEventListener('keydown', e => { if (e.key === 'Escape' && sheet.classList.contains('on')) closeSheet(); });
function openEstimate(){
  const e = estimate();
  openSheet(`<span class="mono">Estimate · ${e.c.brand} ${e.c.name}</span>
    <h2 id="sheetTitle">Your build, priced.</h2>
    <p class="lede">${CAT[e.c.cat].label} pricing${e.mult !== 1 ? ` (×${e.mult} for size and panel work)` : ''}. Final price is confirmed after a free inspection at the workshop.</p>
    <div class="lines">${e.L.length ? e.L.map(l => `<div class="ln"><div><div class="k">${l.k}</div><div class="d">${l.d}</div></div><div class="v">${l.v ? fmt(l.v) : 'AED 0'}</div></div>`).join('') : `<div class="ln"><div><div class="k">Nothing added yet</div><div class="d">Go back and choose a colour, film, tint, wheels or exhaust.</div></div><div class="v">AED 0</div></div>`}
      <div class="ln sub"><div class="k">Subtotal</div><div class="v">${fmt(e.sub)}</div></div>
      <div class="ln sub"><div class="k">VAT 5%</div><div class="v">${fmt(e.vat)}</div></div>
      <div class="ln tot"><div class="k">Estimated total</div><div class="v">${fmt(e.total)}</div></div></div>
    <div class="acts"><button class="btn" type="button" id="keepBtn">Keep editing</button><button class="btn red" type="button" id="bookBtn" ${e.L.length ? '' : 'disabled'}>Book this build</button></div>`);
  $('#keepBtn').onclick = closeSheet; $('#bookBtn').onclick = openBooking;
}
$('#calcBtn').onclick = openEstimate; $('#chipTotal').onclick = openEstimate;
function openBooking(){
  const today = new Date().toISOString().slice(0, 10);
  openSheet(`<span class="mono">Book · ${carDef().brand} ${carDef().name}</span>
    <h2 id="sheetTitle">Reserve your bay.</h2>
    <p class="lede">Tell us when you can bring the car. We confirm the slot and the final price after inspection.</p>
    <form id="bookForm" novalidate>
      <div class="row"><div class="fld"><label for="fName">Full name</label><input id="fName" autocomplete="name" required><span class="err"></span></div>
      <div class="fld"><label for="fPhone">Mobile</label><input id="fPhone" type="tel" inputmode="tel" autocomplete="tel" placeholder="05X XXX XXXX" required><span class="err"></span></div></div>
      <div class="row"><div class="fld"><label for="fEmail">Email (optional)</label><input id="fEmail" type="email" autocomplete="email"><span class="err"></span></div>
      <div class="fld"><label for="fYear">Model year (optional)</label><input id="fYear" inputmode="numeric" maxlength="4" placeholder="2022"><span class="err"></span></div></div>
      <div class="row"><div class="fld"><label for="fDate">Preferred date</label><input id="fDate" type="date" min="${today}" required><span class="err"></span></div>
      <div class="fld"><label for="fSlot">Time</label><select id="fSlot"><option>Morning · 09:00–12:00</option><option>Afternoon · 12:00–16:00</option><option>Evening · 16:00–20:00</option></select><span class="err"></span></div></div>
      <label class="check"><input type="checkbox" id="fPickup"> Collect the car from me and deliver it back</label>
      <div class="fld"><label for="fNotes">Notes (optional)</label><textarea id="fNotes" placeholder="Anything we should know about the car"></textarea></div>
      <div class="acts"><button class="btn" type="button" id="backEst">Back to estimate</button><button class="btn red" type="submit">Confirm booking</button></div>
    </form>`);
  $('#backEst').onclick = openEstimate;
  const f = $('#bookForm');
  f.querySelectorAll('input').forEach(i => i.oninput = () => { i.closest('.fld')?.classList.remove('bad'); const er = i.closest('.fld')?.querySelector('.err'); if (er) er.textContent = ''; });
  f.onsubmit = ev => {
    ev.preventDefault();
    const bad = (id, msg) => { const fl = $(id).closest('.fld'); fl.classList.add('bad'); fl.querySelector('.err').textContent = msg; return 1; };
    let errs = 0;
    const name = $('#fName').value.trim(), phone = $('#fPhone').value.replace(/[\s-]/g, ''), email = $('#fEmail').value.trim(), date = $('#fDate').value, year = $('#fYear').value.trim();
    if (name.length < 2) errs += bad('#fName', 'Enter your name');
    if (!/^(\+?971|0)?5\d{8}$/.test(phone)) errs += bad('#fPhone', 'Enter a UAE mobile, e.g. 050 123 4567');
    if (email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) errs += bad('#fEmail', 'Check the email address');
    if (year && !/^(19|20)\d{2}$/.test(year)) errs += bad('#fYear', 'Use a 4-digit year');
    if (!date) errs += bad('#fDate', 'Choose a date');
    else if (date < today) errs += bad('#fDate', 'Choose today or a later date');
    if (errs){ f.querySelector('.bad input, .bad select')?.focus(); return; }
    const e = estimate(), ref = 'R1-' + Date.now().toString(36).slice(-5).toUpperCase();
    const slot = $('#fSlot').value, pickup = $('#fPickup').checked, notes = $('#fNotes').value.trim();
    const msg = `Hi R one, I'd like to book this build.\nRef: ${ref}\nCar: ${e.c.brand} ${e.c.name}${year ? ' (' + year + ')' : ''}\n${summaryText(e)}\nEstimate: ${fmt(e.total)} incl. VAT\nPreferred: ${date}, ${slot}${pickup ? '\nPickup & delivery: yes' : ''}\nName: ${name}\nMobile: ${phone}${notes ? '\nNotes: ' + notes : ''}\nBuild link: ${location.href}`;
    const wa = `https://wa.me/${WA}?text=${encodeURIComponent(msg)}`;
    // send the build to R one's CRM (Zoho) through the website; WhatsApp stays available as a second channel
    const crm = fetch('/api/lead/', { method:'POST', headers:{ 'content-type':'application/json' }, body:JSON.stringify({
      type:'Build Studio booking', name, phone, email, page:'/studio/', referrer:document.referrer || '',
      utm:(() => { try { return JSON.parse(sessionStorage.getItem('r1utm') || '{}'); } catch (e){ return {}; } })(),
      build:`Ref: ${ref}\n${summaryText(e)}`, estimate:fmt(e.total) + ' incl. VAT', buildUrl:location.href,
      fields:{ make:e.c.brand, model:e.c.name + (year ? ' ' + year : ''), service:'Build Studio', date, slot, pickup:pickup ? 'yes' : '', notes } }) })
      .then(r => r.json()).then(j => !!j.ok).catch(() => false);
    openSheet(`<span class="mono">Booking request ready</span>
      <h2 id="sheetTitle">Your job card.</h2>
      <div class="job"><div class="head"><span class="ref">${ref}</span><span class="mono">${date} · ${slot.split(' ·')[0]}</span></div>
        <div class="lines">${e.L.map(l => `<div class="ln"><div><div class="k">${l.k}</div><div class="d">${l.d}</div></div><div class="v">${fmt(l.v)}</div></div>`).join('')}
        <div class="ln tot"><div class="k">${e.c.brand} ${e.c.name} · estimate incl. VAT</div><div class="v">${fmt(e.total)}</div></div></div></div>
      <p class="note" id="crmNote">Sending your build to R one…</p>
      <div class="acts"><button class="btn" type="button" id="photoJob">Save build photo</button><a class="btn red" href="${wa}" target="_blank" rel="noopener">Send to R one on WhatsApp</a></div>`);
    $('#photoJob').onclick = () => $('#photoBtn').click();
    crm.then(ok => { const n = $('#crmNote'); if (!n) return;
      n.textContent = ok ? 'Sent. R one will call you to confirm the slot and the final price after inspection. You can also send it on WhatsApp.'
                         : 'Send it to R one on WhatsApp to lock the slot. The team replies to confirm the time and the final price after inspection.'; });
  };
}


/* =====================================================================
   10b. STUDIO v2 — exhaust tips, change hotspots, close-up popup, colour code
   ===================================================================== */
const TIPS = {
  stock:  { label:'Factory', sub:'Keep the original outlets' },
  dual:   { label:'Dual round', sub:'One large tip each side' },
  quad:   { label:'Quad round', sub:'Two tips each side' },
  oval:   { label:'Dual oval', sub:'Wide flat-oval tips' },
  center: { label:'Centre exit', sub:'Twin tips in the middle' },
};
const TIP_FIN = { chrome:'Polished chrome', black:'Gloss black', titanium:'Burnt titanium', carbon:'Carbon sleeve' };
// tip height above the ground and outward spread (fraction of half-width), per car; others use the category default
const TIP_POS = {
  'ferrari-f8':{ y:.48, x:.42 }, 'ferrari-roma':{ y:.34, x:.45 }, 'lamborghini-revuelto':{ y:.68, x:.12 },
  'mclaren-570s':{ y:.46, x:.22 }, 'audi-r8':{ y:.33, x:.55 }, 'mercedes-benz-mersedes-g63':{ y:.48, x:.6 },
  'bmw-x5':{ y:.42, x:.6 }, 'bmw-m3':{ y:.34, x:.55 }, 'nissan-gt-r':{ y:.36, x:.55 }, 'rolls-royce-phantom':{ y:.32, x:.5 },
};
if (!('tip' in S)) S.tip = 'stock';
if (!('tipFin' in S)) S.tipFin = 'chrome';

function canvasTex(w, h, draw, repeat){ const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; if (repeat){ t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); } return t; }
const TIP_MATS = {
  chrome:   new THREE.MeshPhysicalMaterial({ color:0xf4f4f4, metalness:1, roughness:.07, clearcoat:.5 }),
  black:    new THREE.MeshPhysicalMaterial({ color:0x0e0e10, metalness:.6, roughness:.28, clearcoat:1, clearcoatRoughness:.05 }),
  titanium: new THREE.MeshPhysicalMaterial({ metalness:.95, roughness:.22, map:canvasTex(16, 256, (x, w, h) => { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#c9b07a'); g.addColorStop(.35, '#a3678f'); g.addColorStop(.6, '#4b5fb4'); g.addColorStop(.85, '#2c3f86'); g.addColorStop(1, '#8c8f99'); x.fillStyle = g; x.fillRect(0, 0, w, h); }) }),
  carbon:   new THREE.MeshPhysicalMaterial({ metalness:.25, roughness:.35, clearcoat:1, clearcoatRoughness:.04, map:canvasTex(64, 64, (x) => { x.fillStyle = '#0c0d0f'; x.fillRect(0, 0, 64, 64); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++){ x.fillStyle = (i + j) % 2 ? '#2a2c31' : '#17181b'; x.fillRect(i * 16, j * 16, 16, 16); x.fillStyle = 'rgba(255,255,255,.06)'; x.fillRect(i * 16, j * 16, (i + j) % 2 ? 16 : 4, (i + j) % 2 ? 4 : 16); } }, [6, 2]) }),
};
const TIP_HOLE = new THREE.MeshBasicMaterial({ color:0x020203 });
const tipsGroup = new THREE.Group(); tipsGroup.name = 'tips'; carRoot.add(tipsGroup);
let TIP_ANCHOR = null;

function tipMesh(r, sx){
  const len = .13, wall = .006;
  const prof = [new THREE.Vector2(r - wall, -len), new THREE.Vector2(r, -len), new THREE.Vector2(r, 0), new THREE.Vector2(r + .004, .004), new THREE.Vector2(r - wall, .006), new THREE.Vector2(r - wall, -len)];
  const g = new THREE.LatheGeometry(prof, 40); g.rotateX(Math.PI / 2);
  const m = new THREE.Mesh(g, TIP_MATS[S.tipFin]);
  const hole = new THREE.Mesh(new THREE.CircleGeometry(r - wall, 32), TIP_HOLE); hole.position.z = -.03;
  const grp = new THREE.Group(); grp.add(m, hole); grp.scale.set(sx, 1, 1); grp.userData.tip = m;
  return grp;
}
const rc = new THREE.Raycaster();
function hitDist(origin, dir){ rc.set(origin, dir); rc.far = 20; const h = rc.intersectObject(CAR.model, true)[0]; return h ? h : null; }
function rearSurfaceZ(x, y){
  const f = CAR.front, L = CAR.dims.z;
  const back = -f * L / 2;
  for (const dy of [0, .03, -.03, .06, .1]){
    const h = hitDist(new THREE.Vector3(x, y + dy, -f * (L / 2 + 2)), new THREE.Vector3(0, 0, f));
    if (h && Math.abs(h.point.z - back) < .45) return h.point.z;
  }
  return back + f * .12;
}
function placeTips(){
  tipsGroup.clear(); TIP_ANCHOR = null;
  if (!CAR || carDef().engine.electric || S.tip === 'stock') return;
  const f = CAR.front, W = CAR.dims.x, pos = TIP_POS[S.car] || { y:.32, x:.6 };
  const cfg = {
    dual:   [[pos.x, .052, 1]],
    quad:   [[pos.x - .05 / (W / 2), .042, 1], [pos.x + .05 / (W / 2), .042, 1]],
    oval:   [[pos.x, .046, 1.6]],
    center: [[.06 / (W / 2), .05, 1]],
  }[S.tip];
  let zSum = 0, n = 0;
  for (const side of [1, -1]) for (const [fx, r, sx] of cfg){
    const x = side * fx * W / 2, y = pos.y + (S.tip === 'center' ? .04 : 0);
    const z = rearSurfaceZ(x, y);
    const t = tipMesh(r, sx); t.position.set(x, y, z - f * .015);
    if (f < 0) t.rotation.y = Math.PI;
    t.rotation.y += Math.PI; // open end faces the rear
    tipsGroup.add(t); zSum += z; n++;
  }
  TIP_ANCHOR = new THREE.Vector3(pos.x * W / 2, pos.y, zSum / n - f * .05);
  if (ANCHORS.exhaust) ANCHORS.exhaust.p.copy(TIP_ANCHOR);
}
function updateTipFinish(){ tipsGroup.traverse(o => { if (o.userData.tip) o.userData.tip.material = TIP_MATS[S.tipFin]; }); }

/* ---------- anchors for each part, found on the car's surface ---------- */
let ANCHORS = {};
function boxOf(list){ const b = new THREE.Box3(); list.forEach(e => b.expandByObject(e.mesh || e)); return b; }
function computeAnchors(){
  ANCHORS = {}; if (!CAR) return;
  const f = CAR.front, W = CAR.dims.x, H = CAR.dims.y, L = CAR.dims.z, P = CAR.parts;
  const ray = (o, d, fallback) => { const h = hitDist(o, d); return h ? h.point.clone() : fallback; };
  const side = new THREE.Vector3(1, 0, 0), front = new THREE.Vector3(0, 0, f), rear = new THREE.Vector3(0, 0, -f), up = new THREE.Vector3(0, 1, 0);
  ANCHORS.paint = { p:ray(new THREE.Vector3(W + 2, H * .42, -f * L * .06), new THREE.Vector3(-1, 0, 0), new THREE.Vector3(W / 2, H * .42, 0)), n:side };
  const hood = ray(new THREE.Vector3(W * .16, H + 2, f * L * .33), new THREE.Vector3(0, -1, 0), new THREE.Vector3(W * .16, H * .6, f * L * .33));
  ANCHORS.protect = { p:hood, n:up.clone().add(front).normalize() };
  ANCHORS.glass = { p:ray(new THREE.Vector3(W + 2, H * .8, -f * L * .02), new THREE.Vector3(-1, 0, 0), new THREE.Vector3(W / 2 - .1, H * .8, 0)), n:side };
  const lights = P.light.map(e => ({ e, c:new THREE.Box3().setFromObject(e.mesh).getCenter(new THREE.Vector3()) }));
  const fr = lights.filter(l => l.c.z * f > L * .25 && l.c.x > 0), bk = lights.filter(l => l.c.z * f < -L * .25 && l.c.x > 0);
  const avg = arr => arr.reduce((a, l) => a.add(l.c), new THREE.Vector3()).multiplyScalar(1 / arr.length);
  ANCHORS.head = { p:fr.length ? avg(fr) : ray(new THREE.Vector3(W * .33, H * .45, f * (L / 2 + 2)), rear, new THREE.Vector3(W * .33, H * .45, f * L / 2)), n:front.clone().add(side.clone().multiplyScalar(.4)).normalize() };
  ANCHORS.tail = { p:bk.length ? avg(bk) : ray(new THREE.Vector3(W * .33, H * .55, -f * (L / 2 + 2)), front, new THREE.Vector3(W * .33, H * .55, -f * L / 2)), n:rear.clone().add(side.clone().multiplyScalar(.4)).normalize() };
  const rims = [...P.rim, ...P.caliper].map(e => new THREE.Box3().setFromObject(e.mesh)).filter(b => b.getCenter(new THREE.Vector3()).x > 0 && b.getCenter(new THREE.Vector3()).z * f > 0);
  if (rims.length){ const b = new THREE.Box3(); rims.forEach(x => b.union(x)); const c = b.getCenter(new THREE.Vector3()); ANCHORS.wheels = { p:new THREE.Vector3(b.max.x, c.y, c.z), n:side }; }
  else ANCHORS.wheels = { p:new THREE.Vector3(W / 2, .36, f * L * .31), n:side };
  if (P.chrome.length){ const c = boxOf(P.chrome).getCenter(new THREE.Vector3()); ANCHORS.chrome = { p:ray(new THREE.Vector3(W + 2, c.y, c.z), new THREE.Vector3(-1, 0, 0), c), n:side }; }
  ANCHORS.exhaust = { p:ray(new THREE.Vector3(W * .3, (TIP_POS[S.car] || { y:.32 }).y, -f * (L / 2 + 2)), front, new THREE.Vector3(W * .3, .35, -f * L / 2)), n:rear.clone().add(side.clone().multiplyScalar(.25)).normalize() };
}

/* ---------- what changed, and where ---------- */
const HOT = [
  { k:'paint',   step:'colour',  title:'Colour', changed:() => !!(S.color || S.finish !== 'factory' || S.method === 'wrap'), mats:B => B.paint },
  { k:'protect', step:'protect', title:'Protection', changed:() => S.ppf !== 'none' || S.ceramic !== 'none', mats:B => B.paint },
  { k:'glass',   step:'glass',   title:'Window tint', changed:() => S.tint !== 'factory', mats:B => B.glass },
  { k:'head',    step:'lights',  title:'Headlights', changed:() => S.headSmoke || S.drl !== 'white', mats:B => B.light },
  { k:'tail',    step:'lights',  title:'Taillights', changed:() => S.tailSmoke, mats:B => B.light },
  { k:'wheels',  step:'wheels',  title:'Wheels & calipers', changed:() => !!(S.rim || S.caliper || S.drop), mats:B => [...B.rim, ...B.rimTex, ...B.caliper] },
  { k:'chrome',  step:'wheels',  title:'Chrome delete', changed:() => S.chromeDelete, mats:B => B.chrome },
  { k:'exhaust', step:'exhaust', title:'Exhaust', changed:() => !carDef().engine.electric && (S.exhaust !== 'stock' || S.tip !== 'stock'), mats:() => [] },
];
const ZOOM = { paint:3.2, protect:2.6, glass:2.4, head:1.7, tail:1.7, wheels:1.6, chrome:2.2, exhaust:1.5 };
function hotDetail(k){
  const t = TINT.find(x => x.k === S.tint), fin = S.method === 'wrap' && S.finish === 'factory' ? 'gloss' : S.finish;
  switch (k){
    case 'paint': return `${S.method === 'wrap' ? 'Wrap' : 'Respray'} · ${S.color ? (S.colorName || S.color) : 'Factory colour'} · ${FIN[fin].label}`;
    case 'protect': return [S.ppf !== 'none' && { front:'PPF front end', full:'PPF full body, gloss', matte:'PPF full body, matte' }[S.ppf], S.ceramic !== 'none' && (S.ceramic === 'two' ? '2-year ceramic' : '5-year ceramic')].filter(Boolean).join(' + ');
    case 'glass': return `${t.label} ceramic tint${t.preview ? ' · preview only, above UAE limit' : ''}`;
    case 'head': return [S.headSmoke && 'Smoked lenses', S.drl !== 'white' && DRL.find(d => d[1] === S.drl)[0] + ' daytime lights'].filter(Boolean).join(' + ');
    case 'tail': return 'Smoked taillights';
    case 'wheels': return [S.rim && RIMS[S.rim][0] + ' rims', S.caliper && CALIPERS[S.caliper][0] + ' calipers'].filter(Boolean).join(' + ');
    case 'chrome': return 'Chrome trim wrapped gloss black';
    case 'exhaust': return [S.exhaust !== 'stock' && EXH[S.exhaust].label, S.tip !== 'stock' && `${TIPS[S.tip].label} tips, ${TIP_FIN[S.tipFin].toLowerCase()}`].filter(Boolean).join(' + ');
  }
}
const hotWrap = document.createElement('div'); hotWrap.className = 'hots'; hotWrap.setAttribute('aria-label', 'Changes on the car'); document.body.appendChild(hotWrap);
const pop = document.createElement('div'); pop.className = 'hpop'; pop.setAttribute('role', 'dialog'); pop.setAttribute('aria-label', 'Change details'); document.body.appendChild(pop);
const backBtn = document.createElement('button'); backBtn.type = 'button'; backBtn.className = 'hback'; backBtn.textContent = '← Full view'; document.body.appendChild(backBtn);
let hotSig = {}, flashes = [], popK = null, zoomed = false;
const _v = new THREE.Vector3(), _c = new THREE.Vector3();

function renderHots(){
  const list = HOT.filter(h => ANCHORS[h.k] && h.changed());
  hotWrap.innerHTML = list.map((h, i) => `<button type="button" class="hot" data-k="${h.k}" aria-label="${h.title}: ${hotDetail(h.k)}"><span>${i + 1}</span></button>`).join('');
  hotWrap.querySelectorAll('.hot').forEach(b => b.onclick = e => { e.stopPropagation(); openPop(b.dataset.k); });
  if (popK && !list.some(h => h.k === popK)) closePop();
}
function markChanges(){
  if (!CAR) return;
  const next = {};
  for (const h of HOT) next[h.k] = h.changed() ? hotDetail(h.k) : '';
  for (const h of HOT) if (next[h.k] && next[h.k] !== hotSig[h.k] && Object.keys(hotSig).length) flash(h);
  const changedKeys = HOT.filter(h => next[h.k] !== (hotSig[h.k] || '')).map(h => h.k);
  hotSig = next; renderHots();
  changedKeys.filter(k => next[k]).forEach(k => { const b = hotWrap.querySelector(`[data-k="${k}"]`); if (b){ b.classList.add('new'); setTimeout(() => b.classList.remove('new'), 2600); } });
  if (popK && next[popK]) openPop(popK, true);
}
function flash(h){
  const mats = h.k === 'exhaust' ? Object.values(TIP_MATS) : h.mats(CAR.build).filter(m => m.emissive && h.k !== 'head' && h.k !== 'tail');
  mats.forEach(m => flashes.push({ m, t0:performance.now() }));
}
function flashTick(){
  if (!flashes.length) return;
  const now = performance.now();
  flashes = flashes.filter(f => { const k = (now - f.t0) / 1300; if (k >= 1){ f.m.emissive.setRGB(0, 0, 0); f.m.emissiveIntensity = 1; return false; } const a = Math.sin(Math.min(k * 2.2, 1) * Math.PI) * (1 - k); f.m.emissive.setRGB(.55, .68, .9); f.m.emissiveIntensity = a * .55; return true; });
}
function hotsTick(){
  const show = inApp && !compare && !sheet.classList.contains('on');
  hotWrap.style.display = show ? '' : 'none';
  if (!show) { if (pop.classList.contains('on')) closePop(); return; }
  const w = innerWidth, h = innerHeight;
  hotWrap.querySelectorAll('.hot').forEach(b => {
    const a = ANCHORS[b.dataset.k]; if (!a) return;
    _v.copy(a.p).project(camera);
    _c.copy(camera.position).sub(a.p).normalize();
    const facing = _c.dot(a.n), off = _v.z > 1 || Math.abs(_v.x) > 1.05 || Math.abs(_v.y) > 1.05;
    b.style.transform = `translate(${(_v.x * .5 + .5) * w}px, ${(-_v.y * .5 + .5) * h}px)`;
    b.classList.toggle('back', facing < .05); b.style.visibility = off ? 'hidden' : '';
    if (popK === b.dataset.k) placePop(b);
  });
  flashTick();
}
function placePop(b){
  const r = b.getBoundingClientRect(), pw = pop.offsetWidth, ph = pop.offsetHeight;
  const desk = innerWidth > 900, maxX = desk ? innerWidth - 420 - 12 : innerWidth - 12, maxY = desk ? innerHeight - 12 : innerHeight * .48 - 8;
  let x = r.left + 26, y = r.top - ph / 2;
  if (x + pw > maxX) x = r.left - pw - 14;
  x = Math.max(12, Math.min(x, maxX - pw)); y = Math.max(72, Math.min(y, maxY - ph));
  pop.style.transform = `translate(${x}px, ${y}px)`;
}
function partPrice(k){
  const e = estimate(), map = { paint:['Full respray', 'Full wrap'], protect:['Paint protection film', 'Ceramic coating'], glass:['Window tint'], head:['Smoked headlights', 'Daytime light colour'], tail:['Smoked taillights'], wheels:['Rim refinish', 'Caliper paint'], chrome:['Chrome delete'], exhaust:['Exhaust', 'Exhaust tips'] }[k];
  const v = e.L.filter(l => map.includes(l.k)).reduce((a, l) => a + l.v, 0);
  return v ? '+ ' + fmt(Math.round(v / 50) * 50) + ' ex. VAT' : 'Included';
}
function openPop(k, keep){
  const h = HOT.find(x => x.k === k); if (!h) return;
  popK = k; const n = [...hotWrap.querySelectorAll('.hot')].findIndex(b => b.dataset.k === k) + 1;
  pop.innerHTML = `<div class="hp-head"><span class="mono">${String(n).padStart(2, '0')} · ${h.title}</span><button type="button" class="hp-x" aria-label="Close">×</button></div>
    <p class="hp-d">${hotDetail(k)}</p>
    <div class="hp-p"><span class="mono">Estimate</span><b>${partPrice(k)}</b></div>
    <div class="hp-acts">
      <button type="button" class="hp-btn ice" data-a="zoom">${zoomed && popK === k ? 'Zoomed in' : 'Zoom in'}</button>
      <button type="button" class="hp-btn" data-a="hold">Hold: before</button>
      <button type="button" class="hp-btn ghost" data-a="edit">Edit</button>
    </div>`;
  pop.classList.add('on');
  pop.querySelector('.hp-x').onclick = closePop;
  pop.querySelector('[data-a=zoom]').onclick = () => zoomTo(k);
  pop.querySelector('[data-a=edit]').onclick = () => { goStep(h.step); zoomed = false; document.body.classList.remove('zoomed'); closePop(); };
  const hb = pop.querySelector('[data-a=hold]');
  const on = v => { partStock(k, v); hb.classList.toggle('down', v); hb.textContent = v ? 'Showing before' : 'Hold: before'; };
  hb.onpointerdown = e => { e.preventDefault(); hb.setPointerCapture(e.pointerId); on(true); };
  hb.onpointerup = hb.onpointercancel = hb.onlostpointercapture = () => on(false);
  hb.onkeydown = e => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat){ e.preventDefault(); on(true); } };
  hb.onkeyup = e => { if (e.key === ' ' || e.key === 'Enter') on(false); };
  hotWrap.querySelectorAll('.hot').forEach(b => b.classList.toggle('sel', b.dataset.k === k));
  if (!keep) setTimeout(() => pop.querySelector('[data-a=zoom]')?.focus({ preventScroll:true }), 30);
}
function closePop(){ popK = null; pop.classList.remove('on'); hotWrap.querySelectorAll('.hot').forEach(b => b.classList.remove('sel')); }
function partStock(k, on){
  if (k === 'exhaust'){ tipsGroup.visible = !on; if (S.exhaust !== 'stock' && AUD.on){ AUD.forceStock = on; configureSound(); } return; }
  const set = new Set(HOT.find(h => h.k === k).mats(CAR.build).map(m => m.uuid));
  for (const o of CAR.swapList){
    const mats = Array.isArray(o.userData.build) ? o.userData.build : [o.userData.build];
    if (mats.some(m => set.has(m.uuid))) o.material = on ? o.userData.stock : o.userData.build;
  }
}
function zoomTo(k){
  const a = ANCHORS[k]; if (!a) return;
  const d = ZOOM[k] || 2, p = a.p.clone().add(a.n.clone().multiplyScalar(d)).add(new THREE.Vector3(0, .28, 0));
  if (k === 'paint' || k === 'glass') p.z += CAR.front * d * .35;
  viewAnim = { p0:camera.position.clone(), t0:controls.target.clone(), p, t:a.p.clone(), s:performance.now(), d:1100 };
  zoomed = true; document.body.classList.add('zoomed'); curView = null; renderTools();
  const zb = pop.querySelector('[data-a=zoom]'); if (zb) zb.textContent = 'Zoomed in';
}
backBtn.onclick = () => { zoomed = false; document.body.classList.remove('zoomed'); closePop(); goView('front'); };
addEventListener('keydown', e => { if (e.key === 'Escape' && popK) closePop(); });
canvas.addEventListener('pointerdown', () => { if (popK) closePop(); });

/* ---------- colour code ---------- */
function parseColour(v){
  v = (v || '').trim();
  let m = v.match(/^#?([0-9a-f]{3}|[0-9a-f]{6})$/i);
  if (m){ let x = m[1]; if (x.length === 3) x = x.split('').map(c => c + c).join(''); return '#' + x.toUpperCase(); }
  m = v.match(/^(?:rgb\s*\()?\s*(\d{1,3})\s*[, ]\s*(\d{1,3})\s*[, ]\s*(\d{1,3})\s*\)?$/i);
  if (m && [m[1], m[2], m[3]].every(n => +n <= 255)) return '#' + [m[1], m[2], m[3]].map(n => (+n).toString(16).padStart(2, '0')).join('').toUpperCase();
  return null;
}
const rgbOf = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16)).join(', ');
function colourCodeHTML(){
  const cur = S.color || '#888888';
  return `<div class="grp"><div class="mono">Colour code <em>${S.color ? `${S.color} · RGB ${rgbOf(S.color)}` : 'Type any HEX or RGB'}</em></div>
    <form class="code" id="codeForm" novalidate><span class="cprev" id="codePrev" style="--c:${cur}"></span>
      <input id="codeIn" aria-label="Colour code, HEX or RGB" placeholder="#1D3F86  or  29, 63, 134" value="${S.color || ''}" autocomplete="off" spellcheck="false">
      <button class="btn solid" type="submit">Apply</button></form>
    <p class="hint" id="codeHint">Have a factory paint code (for example BMW 475 or Porsche M7Z)? Add it to your booking notes and we match it in the booth.</p></div>`;
}
function bindColourCode(){
  const f = $('#codeForm'); if (!f) return;
  const inp = $('#codeIn'), prev = $('#codePrev'), hint = $('#codeHint');
  inp.oninput = () => { const c = parseColour(inp.value); prev.style.setProperty('--c', c || 'transparent'); inp.classList.toggle('bad', !!inp.value && !c); };
  f.onsubmit = e => { e.preventDefault(); const c = parseColour(inp.value);
    if (!c){ inp.classList.add('bad'); hint.textContent = 'Use a HEX code like #1D3F86 or RGB like 29, 63, 134.'; inp.focus(); return; }
    S.color = c; S.colorName = 'Code ' + c; if (S.finish === 'factory' && S.method === 'paint') S.finish = 'gloss'; applyBuild(); renderPane(); };
}

/* ---------- exhaust tips pane ---------- */
const TIP_ICON = {
  stock:'<circle cx="20" cy="14" r="6" fill="none" stroke="currentColor" stroke-dasharray="2 2"/>',
  dual:'<circle cx="11" cy="14" r="5"/><circle cx="29" cy="14" r="5"/>',
  quad:'<circle cx="6" cy="14" r="3.6"/><circle cx="14" cy="14" r="3.6"/><circle cx="26" cy="14" r="3.6"/><circle cx="34" cy="14" r="3.6"/>',
  oval:'<ellipse cx="10" cy="14" rx="7" ry="4"/><ellipse cx="30" cy="14" rx="7" ry="4"/>',
  center:'<circle cx="16" cy="13" r="4"/><circle cx="24" cy="13" r="4"/>',
};
function tipsHTML(){
  if (carDef().engine.electric) return '';
  return `<div class="grp"><div class="mono">Tip shape <em>${TIPS[S.tip].label}</em></div><div class="tips">
      ${Object.entries(TIPS).map(([k, t]) => `<button class="tip" type="button" data-k="tip" data-v="${k}" aria-pressed="${S.tip === k}"><svg viewBox="0 0 40 28" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.5">${TIP_ICON[k]}</svg><b>${t.label}</b><small>${k === 'stock' ? 'Included' : priceTag(PRICES.tips[k])}</small></button>`).join('')}
    </div></div>
    ${S.tip !== 'stock' ? `<div class="grp"><div class="mono">Tip finish <em>${TIP_FIN[S.tipFin]}</em></div><div class="opts">${Object.entries(TIP_FIN).map(([k, l]) => opt('tipFin', k, l, PRICES.tipFinish[k] ? priceTag(PRICES.tipFinish[k]) : '')).join('')}</div></div>` : ''}`;
}

/* =====================================================================
   11. RENDER LOOP
   ===================================================================== */
function render(){
  const xr = CAR && xrayOn();
  if (xr) for (const o of CAR.ghostList){ o.userData.pre = o.material; o.material = GHOST; }
  renderInner();
  if (xr) for (const o of CAR.ghostList) o.material = o.userData.pre;
}
function renderInner(){
  if (inApp && compare && CAR){
    const w = innerWidth, h = innerHeight, x = Math.round(splitX * w);
    renderer.setScissorTest(true);
    setMaterials('stock'); forgedRoot.visible = false; const hid = (CAR.rimMeshes || []).filter(o => !o.visible); hid.forEach(o => { o.visible = true; }); renderer.setViewport(0, 0, w, h); renderer.setScissor(0, 0, x, h); renderer.render(scene, camera);
    setMaterials('build'); forgedRoot.visible = true; hid.forEach(o => { o.visible = false; }); renderer.setScissor(x, 0, w - x, h); renderer.render(scene, camera);
    renderer.setScissorTest(false);
  } else renderer.render(scene, camera);
}
const clock = new THREE.Clock();
// render on demand: draw while something moves, then one sharp frame at full resolution, then sleep
let awakeUntil = 0, sharp = false;
function wake(ms = 600){ awakeUntil = Math.max(awakeUntil, performance.now() + ms); if (sharp){ sharp = false; renderer.setPixelRatio(PR_MOVE); } }
for (const ev of ['pointerdown','pointermove','wheel','keydown','touchmove']) addEventListener(ev, e => { if (ev !== 'pointermove' || e.buttons || e.pointerType === 'touch') wake(ev === 'wheel' ? 900 : 700); }, { passive:true });
addEventListener('click', () => wake(1400), true);
document.addEventListener('visibilitychange', () => wake(400));
function frame(){
  const dt = Math.min(clock.getDelta(), .05);
  PU.uTime.value += reduce ? 0 : dt;
  if (!inApp) introFrame(dt);
  else {
    if (viewAnim){ const k = Math.min((performance.now() - viewAnim.s) / viewAnim.d, 1), e = 1 - Math.pow(1 - k, 3);
      camera.position.lerpVectors(viewAnim.p0, viewAnim.p, e); controls.target.lerpVectors(viewAnim.t0, viewAnim.t, e); if (k >= 1) viewAnim = null; }
    if (controls.update()) wake(250);
    if (viewAnim || flashes.length || compare || (AUD && AUD.on)) wake(200);
  }
  if (inApp && step === 'wheels' && S.wheel === 'forged' && forgedSpin.length && !reduce){ forgedSpin.forEach(o => o.rotation.z -= dt * .55); wake(120); }
  engineTick(dt);
  if (!inApp || performance.now() < awakeUntil){ if (inApp) hotsTick(); render(); }
  else if (!sharp){ sharp = true; renderer.setPixelRatio(PR_REST); render(); if (inApp) hotsTick(); }
  requestAnimationFrame(frame);
}
function renderAll(){ renderDepts(); renderSteps(); renderPane(); renderTools(); updateCarLabel(); updateTotals(); }
function fitCamera(){
  camera.aspect = innerWidth / innerHeight;
  if (inApp){
    // keep the car centred in the space the panel leaves free
    if (innerWidth > 900){ const P = 432; camera.setViewOffset(innerWidth + P, innerHeight, P, 0, innerWidth, innerHeight); }
    else { const P = Math.round(innerHeight * .54); camera.setViewOffset(innerWidth, innerHeight + P, 0, P, innerWidth, innerHeight); }
  } else {
    // intro: leave room for the title — the car sits up and to the right on desktop, high and centred on phones
    if (innerWidth > 900) camera.setViewOffset(innerWidth * 1.3, innerHeight * 1.3, 0, innerHeight * .34, innerWidth, innerHeight);
    else camera.setViewOffset(innerWidth, innerHeight * 1.36, 0, innerHeight * .36, innerWidth, innerHeight);
  }
  camera.updateProjectionMatrix();
}
addEventListener('resize', () => { renderer.setSize(innerWidth, innerHeight); fitCamera(); if (mirror) mirror.getRenderTarget().setSize(Math.round(innerWidth * .4), Math.round(innerHeight * .4)); wake(500); });

/* =====================================================================
   12. BOOT
   ===================================================================== */
(async () => {
  try {
    await loadCar(S.car);
  } catch (e){
    $('#loadstate').textContent = 'The 3D car could not load. Check your connection and reload.'; console.error(e); return;
  }
  await new Promise(r => setTimeout(r, 30));
  if (S.env !== 'studio'){ try { await setEnv(S.env); } catch (e){ S.env = 'studio'; } }
  bakeShadow();
  updateCarLabel(); updateTotals();
  $('#loadbar').style.width = '100%';
  camera.fov = 40; fitCamera();
  setTimeout(() => $('#loader').classList.add('done'), 250);
  window.__ready = true;
  frame();
  if (SHARED || DEEP){ /* shared builds and website deep links open straight in the studio */ enterApp();
    if (DEEP_STEP && STEPS.some(x => x[0] === DEEP_STEP)) goStep(DEEP_STEP);
    else if (S.color){ step = 'colour'; visited.add(step); renderSteps(); renderPane(); } }
})();
window.__dbg = { THREE, camera, controls, renderer, wake, probe:(fx) => { const f = CAR.front, W = CAR.dims.x, L = CAR.dims.z, out = []; for (let y = .14; y < .9; y += .04){ const h = hitDist(new THREE.Vector3(fx * W / 2, y, -f * (L / 2 + 2)), new THREE.Vector3(0, 0, f)); out.push(y.toFixed(2) + ':' + (h ? (f * (h.point.z + f * L / 2)).toFixed(2) : '-')); } return out.join(' '); }, get S(){ return S; }, get CAR(){ return CAR; }, enterApp:() => enterApp(), goView, setEnv, bakeShadow, setStep:s => goStep(s), applyBuild, estimate, switchCar, openEstimate, openBooking };
