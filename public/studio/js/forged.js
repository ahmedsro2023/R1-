/* =====================================================================
   R one Forged — a wheel generated from a handful of choices.
   Built at unit size (lip radius 1, axle along +Z, face looking at +Z);
   app.js scales and places one copy on each hub.
   ===================================================================== */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export const STYLES = {
  monoblock:{ label:'Monoblock', sub:'Solid face, cut windows', spokes:true },
  star:     { label:'Star',      sub:'Wide straight spokes',   spokes:true },
  split:    { label:'Split',     sub:'Twin spokes',            spokes:true },
  y:        { label:'Y-spoke',   sub:'Each spoke forks',       spokes:true },
  turbine:  { label:'Turbine',   sub:'Swept, directional',     spokes:true },
  mesh:     { label:'Mesh',      sub:'Cross-laced, motorsport', spokes:false },
};
export const SPOKES = [5, 6, 7, 10];
export const DEPTH = [['Flat', 0], ['Concave', .55], ['Deep concave', 1]];

const TAU = Math.PI * 2;
const R0 = .25, R1 = .9;                       // spokes run from the hub to the inner edge of the lip

// one tapered, optionally swept spoke as a closed 2D outline
function spokeShape(a, wIn, wOut, r0, r1, sweep = 0){
  const s = new THREE.Shape(), steps = 10, L = [], R = [];
  for (let i = 0; i <= steps; i++){
    const t = i / steps, r = r0 + (r1 - r0) * t, w = wIn + (wOut - wIn) * t;
    const ang = a + sweep * t * t, half = w / 2 / r;
    L.push([Math.cos(ang - half) * r, Math.sin(ang - half) * r]);
    R.push([Math.cos(ang + half) * r, Math.sin(ang + half) * r]);
  }
  s.moveTo(...L[0]); L.slice(1).forEach(p => s.lineTo(...p)); R.reverse().forEach(p => s.lineTo(...p)); s.closePath();
  return s;
}
function ringShape(rOut, rIn, seg = 96){
  const s = new THREE.Shape(); s.absarc(0, 0, rOut, 0, TAU, false);
  const h = new THREE.Path(); h.absarc(0, 0, rIn, 0, TAU, true); s.holes.push(h); return s;
}
function faceShapes(style, n){
  const out = [], step = TAU / n;
  if (style === 'star') for (let i = 0; i < n; i++) out.push(spokeShape(i * step, .2, n > 6 ? .14 : .2, R0, R1));
  if (style === 'split') for (let i = 0; i < n; i++){ const g = step * .13; out.push(spokeShape(i * step - g, .08, .065, R0, R1, -g * .2), spokeShape(i * step + g, .08, .065, R0, R1, g * .2)); }
  if (style === 'y') for (let i = 0; i < n; i++){ const a = i * step, rm = .56, f = step * .2;
    out.push(spokeShape(a, .15, .12, R0, rm + .03), spokeShape(a - f * .15, .075, .06, rm, R1, -f), spokeShape(a + f * .15, .075, .06, rm, R1, f)); }
  if (style === 'turbine') for (let i = 0; i < n; i++) out.push(spokeShape(i * step, .13, .09, R0, R1, .55));
  if (style === 'mesh'){ const m = 10; for (let i = 0; i < m; i++){ out.push(spokeShape(i * TAU / m, .05, .04, R0, R1, .5), spokeShape(i * TAU / m, .05, .04, R0, R1, -.5)); } }
  if (style === 'monoblock'){
    // a solid disc with n windows cut between the spokes
    const s = new THREE.Shape(); s.absarc(0, 0, R1 + .01, 0, TAU, false);
    for (let i = 0; i < n; i++){
      const a = i * step + step / 2, ri = .42, ro = .84, spokeW = n > 6 ? .1 : .16;
      const hi = step / 2 - spokeW / 2 / ri, ho = step / 2 - spokeW / 2 / ro;
      const p = new THREE.Path();
      p.moveTo(Math.cos(a - hi) * ri, Math.sin(a - hi) * ri);
      p.absarc(0, 0, ro, a - ho, a + ho, false);
      p.lineTo(Math.cos(a + hi) * ri, Math.sin(a + hi) * ri);
      p.absarc(0, 0, ri, a + hi, a - hi, true);
      s.holes.push(p);
    }
    const h = new THREE.Path(); h.absarc(0, 0, R0 - .02, 0, TAU, true); s.holes.push(h);
    out.push(s);
  }
  out.push(ringShape(R1 + .03, R1 - .05));      // outer ring the spokes land on
  return out;
}
// push the middle of the wheel back into the barrel: that is what "concave" means
function bend(geo, depth){
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++){
    const r = Math.hypot(p.getX(i), p.getY(i));
    const k = 1 - THREE.MathUtils.smoothstep(r, R0, R1 + .02);
    p.setZ(i, p.getZ(i) - depth * .3 * k);
  }
  p.needsUpdate = true; geo.computeVertexNormals();
}

/** opts: { style, spokes, depth (0..1), width (barrel depth, in lip radii) } and mats: { face, side, lip, barrel, hub, cap } */
export function buildWheel(opts, mats){
  const g = new THREE.Group(); g.name = 'forged';
  const n = STYLES[opts.style].spokes ? opts.spokes : 10, w = opts.width || .75;
  // face: spokes and ring, extruded. ExtrudeGeometry keeps two groups, caps then sides:
  // caps get the face material (machined in two-tone), sides the paint. Tiny depth offsets stop overlaps flickering.
  faceShapes(opts.style, n).forEach((sh, i) => {
    const geo = new THREE.ExtrudeGeometry(sh, { depth:.07, bevelEnabled:true, bevelThickness:.012, bevelSize:.01, bevelSegments:2, curveSegments:28 });
    geo.translate(0, 0, -.09 + (i % 3) * .0025);
    bend(geo, opts.depth);
    g.add(new THREE.Mesh(geo, [mats.face, mats.side]));
  });
  // hub with five lug nuts and a centre cap
  const hub = new THREE.CylinderGeometry(R0 + .005, R0 + .02, .12, 48); hub.rotateX(Math.PI / 2); hub.translate(0, 0, -.13 - opts.depth * .3);
  g.add(new THREE.Mesh(hub, mats.side));
  const nuts = [];
  for (let i = 0; i < 5; i++){ const a = i * TAU / 5 + Math.PI / 2; const c = new THREE.CylinderGeometry(.03, .03, .05, 6); c.rotateX(Math.PI / 2); c.translate(Math.cos(a) * .15, Math.sin(a) * .15, -.05 - opts.depth * .3); nuts.push(c); }
  g.add(new THREE.Mesh(mergeGeometries(nuts), mats.hub));
  const cap = new THREE.CircleGeometry(.085, 40); cap.translate(0, 0, -.045 - opts.depth * .3 + .001);
  g.add(new THREE.Mesh(cap, mats.cap));
  // barrel and lip, turned on a lathe: profile is (radius, depth)
  const lip = [[.9, .02], [.985, .02], [1.012, .004], [1.012, -.02], [.99, -.04], [.955, -.06]];
  const lipGeo = new THREE.LatheGeometry(lip.map(([r, z]) => new THREE.Vector2(r, z)), 96); lipGeo.rotateX(Math.PI / 2);
  g.add(new THREE.Mesh(lipGeo, mats.lip));
  const barrel = [[.955, -.06], [.93, -.12], [.93, -w + .06], [.97, -w + .02], [.97, -w]];
  const barGeo = new THREE.LatheGeometry(barrel.map(([r, z]) => new THREE.Vector2(r, z)), 64); barGeo.rotateX(Math.PI / 2);
  g.add(new THREE.Mesh(barGeo, mats.barrel));
  return g;
}

/** a plain tyre for when the rim grows: inner radius ri, outer ro, width tw (all world units) */
export function buildTyre(ri, ro, tw, mat){
  const h = tw / 2, sh = (ro - ri);
  const prof = [[ri, -h * .92], [ri + sh * .18, -h], [ro - sh * .22, -h * .98], [ro - sh * .04, -h * .8], [ro, -h * .5], [ro, h * .5], [ro - sh * .04, h * .8], [ro - sh * .22, h * .98], [ri + sh * .18, h], [ri, h * .92]];
  const geo = new THREE.LatheGeometry(prof.map(([r, z]) => new THREE.Vector2(r, z)), 96); geo.rotateX(Math.PI / 2);
  return new THREE.Mesh(geo, mat);
}

/* ---------- where are the wheels? ----------
   Reads the rim and tyre vertices, splits them into four corners and returns, per wheel,
   its centre, the rim lip radius, the tyre's outer radius and width, and which way is out. */
export function measureWheels(parts){
  const v = new THREE.Vector3(), Q = {};
  const take = (e, kind) => {
    const mesh = e.mesh, g = mesh.geometry, pos = g.attributes.position; if (!pos) return;
    const stock = mesh.userData.stock || mesh.material, arr = Array.isArray(stock) ? stock : [stock];
    const mi = arr.indexOf(e.mat);
    let ids = null;
    if (Array.isArray(stock) && g.index && g.groups.length){ ids = []; g.groups.filter(gr => gr.materialIndex === mi).forEach(gr => { for (let i = gr.start; i < gr.start + gr.count; i++) ids.push(g.index.getX(i)); }); }
    const n = ids ? ids.length : pos.count, stepN = Math.max(1, Math.floor(n / 6000));
    mesh.updateWorldMatrix(true, false);
    for (let j = 0; j < n; j += stepN){
      v.fromBufferAttribute(pos, ids ? ids[j] : j).applyMatrix4(mesh.matrixWorld);
      const key = (v.x > 0 ? 'R' : 'L') + (v.z > 0 ? 'F' : 'B');
      (Q[key] ||= { rim:[], tire:[] })[kind].push(v.clone());
    }
  };
  parts.rim.forEach(e => take(e, 'rim'));
  parts.tire.forEach(e => take(e, 'tire'));
  const out = [];
  for (const [key, q] of Object.entries(Q)){
    if (q.rim.length < 30) continue;
    // anchor on what touches the floor (ignores a spare wheel on a tailgate); try the tyre first, then the rim alone,
    // because some models tag body rubber as "tyre"
    const bb = a => new THREE.Box3().setFromPoints(a);
    let got = null;
    for (const src of [q.tire, q.rim]){
      if (src.length < 30) continue;
      const minY = Math.min(...src.map(p => p.y)), low = src.filter(p => p.y < minY + .08);
      const z0 = low.reduce((s, p) => s + p.z, 0) / low.length;
      const near = p => Math.abs(p.z - z0) < .55 && p.y < minY + 1.1;
      const rim = q.rim.filter(near), tire = src === q.tire ? q.tire.filter(near) : [];
      if (rim.length < 20) continue;
      const rb = bb(rim), tb = tire.length > 30 ? bb(tire) : null;
      // a tyre box that isn't round (wider than tall) isn't a tyre
      if (tb && Math.abs((tb.max.y - tb.min.y) - (tb.max.z - tb.min.z)) > (tb.max.y - tb.min.y) * .25) continue;
      got = { rb, tb }; break;
    }
    if (!got) continue;
    const { rb, tb } = got;
    const c = (tb || rb).getCenter(new THREE.Vector3());
    const rimR = (rb.max.y - rb.min.y) / 2;
    const tireR = tb ? (tb.max.y - tb.min.y) / 2 : rimR * 1.38;
    const out_ = key[0] === 'R' ? 1 : -1;
    const face = out_ > 0 ? rb.max.x : rb.min.x;
    const tireW = tb ? (tb.max.x - tb.min.x) : (rb.max.x - rb.min.x) * 1.1;
    out.push({ key, c, rimR, tireR, tireW, out:out_, face, rimW:rb.max.x - rb.min.x, tyreKnown:!!tb });
  }
  // the four wheels of a car agree with each other: replace any odd one with the mirror of its partner on the same axle
  if (out.length >= 2){
    const med = f => { const a = out.map(f).sort((x, y) => x - y); return a[Math.floor(a.length / 2)]; };
    const mR = med(w => w.rimR), mT = med(w => w.tireR), mY = med(w => w.c.y), mF = med(w => Math.abs(w.face));
    const odd = w => Math.abs(w.rimR - mR) > mR * .12 || Math.abs(w.tireR - mT) > mT * .12 || Math.abs(w.c.y - mY) > mT * .2 || Math.abs(Math.abs(w.face) - mF) > mT * .3;
    out.forEach((w, i) => {
      if (!odd(w)) return;
      const mate = out.find(o => o !== w && !odd(o) && o.key[1] === w.key[1]) || out.find(o => o !== w && !odd(o));
      if (!mate) return;
      const sameAxle = mate.key[1] === w.key[1];
      out[i] = { ...mate, key:w.key, out:w.out, face:-mate.face * (mate.out === w.out ? -1 : 1),
        c:new THREE.Vector3(-mate.c.x * (mate.out === w.out ? -1 : 1), mate.c.y, sameAxle ? mate.c.z : w.c.z) };
    });
  }
  return out.length >= 2 ? out : null;
}
