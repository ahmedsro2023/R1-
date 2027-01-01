/* The stage: one fixed scene that fills the window, and cars that stand on its ground line.
   A car is an "actor": its grounding picture(s) and, over them, its own cut-out drawing. Cars stand on a track along the ground; changing car moves along the track.
   Nothing here draws a shadow: what joins a car to the floor is always a picture (the scene's own grounding layer, or the car's plain contact layer until the scene has one). */
import { Pictures, MOB, M, tpl, nn } from './loader.js';
import { Finisher } from './finisher.js';
import { Reflection } from './reflection.js';
export const REDUCE = matchMedia('(prefers-reduced-motion:reduce)').matches;
const EASE = { io:t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2, out:t => 1 - Math.pow(1 - t, 3), lin:t => t,
  soft:t => t < .5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2 };
/* the drive: pulls away gently, then a long settle (cubic-bezier .55,.02,.1,1) */
const bez = (x1, y1, x2, y2) => x => { let t = x; for (let i = 0; i < 6; i++){ const a = 3 * x1 * (1 - t) ** 2 * t + 3 * x2 * (1 - t) * t * t + t ** 3 - x, d = 3 * x1 * (1 - t) * (1 - 3 * t) + 3 * x2 * t * (2 - 3 * t) + 3 * t * t; if (Math.abs(d) < 1e-5) break; t = Math.max(0, Math.min(1, t - a / d)); } return 3 * y1 * (1 - t) ** 2 * t + 3 * y2 * (1 - t) * t * t + t ** 3; };
EASE.drive = bez(.55, .02, .1, 1); EASE.soft = bez(.5, 0, .14, 1); EASE.cam = bez(.46, 0, .2, 1); EASE.iris = bez(.6, 0, .35, 1); EASE.open = t => 1 - Math.pow(1 - t, 1.75);
const DRIVERS = { webgl:() => import('./driver-webgl.js'), twin:() => import('./driver-twin.js') };
const aspect = v => (v.box[1] - v.box[0]) * 16 / ((v.box[3] - v.box[2]) * 9);
const PLAIN = { mirror:{ k:0, fall:.2 }, mul:[1, 1, 1], lift:0, liftColour:[.7, .7, .7], cap:1, glass:.6, choke:1, side:0 };

export class Stage {
  constructor(root){ this.root = root; this.el = root.querySelector('#scene'); this.road = root.querySelector('#road'); this.pics = new Pictures('', ''); this.actors = []; this.cam = 0; this.camTo = 0; this.grade = { ...PLAIN }; this.tweens = new Map(); this.zoom = { s:1, x:0, y:0 }; this.eye = { s:1, x:0, y:0, S:1, X:0, Y:0 }; this.eyeGoal = null; this.boost = 1; this.geo = null; this.look = null; this.plates = []; this.times = {}; this.pool = new Map(); this.token = 0; this.sceneToken = 0; this.onerror = () => {}; }

  /* ---------- time ---------- */
  tween(key, ms, ease, step, done){ if (REDUCE && ms > 200) ms = 200; this.tweens.set(key, { t0:0, ms, ease:EASE[ease], step, done }); this.kick(); }
  kick(){ if (this.raf) return; this.raf = requestAnimationFrame(now => { this.raf = 0; this.tweens.forEach((w, k) => { w.t0 = w.t0 || now - 8; const t = Math.max(0, Math.min(1, (now - w.t0) / w.ms)); w.step(w.ease(t), t); if (t >= 1 && this.tweens.get(k) === w){ this.tweens.delete(k); w.done && w.done(); } });
      this.actors.forEach(a => { if (a.dirty){ a.dirty = false; a.fin.draw(this.grade); } }); if (this.tweens.size || this.actors.some(a => a.dirty)) this.kick(); }); }
  paint(a){ a.dirty = true; this.kick(); }

  /* ---------- where things stand ---------- */
  setGeometry(g){ this.geo = g; this.plates.forEach(p => this.placePlate(p)); this.actors.forEach(a => this.placeActor(a)); this.applyCam(); this.applyZoom(); }
  /* how tall this view stands on screen, css px. The standard height is the same for every car; a view too wide for its room is stepped back from */
  heightOf(v, g = this.geo){ const w = aspect(v) * v.height; let h = Math.min(g.H, g.maxW / w); if (g.title && v.tr && g.cx - h * w / 2 < v.tr){ const beside = (g.cx - v.tr) * 2 / w, under = g.ground - g.title.bottom; h = Math.min(h, Math.max(beside, Math.min(under, under / v.height))); } return h * v.height; }
  frame(v, g = this.geo){ const h = this.heightOf(v, g), ph = h / (v.box[3] - v.box[2]), pw = ph * 16 / 9; return { x:-(v.box[0] + v.box[1]) / 2 * pw, y:-v.box[3] * ph, w:pw, h:ph, car:h }; }      // the photo's frame, from the spot the car stands on
  placeActor(a){ const g = this.geo; if (!g || !a.cfg) return; const fr = a.cfg.views.concat(a.view ? [a.view] : []).map(v => { const f = this.frame(v, g); return [(v.box[1] - v.box[0]) * f.w, f.car]; });
    const W = Math.ceil(Math.max(...fr.map(f => f[0])) + 16), Hh = Math.ceil(Math.max(...fr.map(f => f[1])) + 10), dpr = Math.min(devicePixelRatio || 1, 2) * (this.zoom.to > 1 ? 1.7 : 1) * this.boost, k = Math.min(dpr, 3000 / W);
    if (a.box && (a.box.W !== W || a.box.H !== Hh)) a.fin.stack.some(x => x.flat) && a.fin.settle(); a.box = { W, H:Hh }; a.el.style.left = g.cx + 'px'; a.el.style.top = g.ground + 'px'; Object.assign(a.cv.style, { left:-W / 2 + 'px', top:-Hh + 4 + 'px', width:W + 'px', height:Hh + 'px' }); a.fin.size(Math.round(W * k), Math.round(Hh * k));
    a.fin.pics.forEach(p => p.view && this.rect(a, p)); a.grounds.forEach(gr => this.placeGround(gr)); a.fin.draw(this.grade); }
  rect(a, p){ const f = this.frame(p.view); p.rect = [(f.x + a.box.W / 2) / a.box.W, (f.y + a.box.H - 4) / a.box.H, f.w / a.box.W, f.h / a.box.H]; }
  placeGround(gr){ const f = this.frame(gr.view), p = gr.pad; Object.assign(gr.im.style, { left:f.x - p * f.w + 'px', top:f.y - p * f.h + 'px', width:f.w * (1 + 2 * p) + 'px', height:f.h * (1 + 2 * p) + 'px' }); }
  static fitPlate(pl, g, vw, vh){ let h = g.H / pl.car, w = h * pl.w / pl.h; const k = Math.max(1, g.cx / (pl.x * w), (vw - g.cx) / ((1 - pl.x) * w), g.ground / (pl.ground * h), (vh - g.ground) / ((1 - pl.ground) * h)) * 1.002; w *= k; h *= k; return { x:g.cx - pl.x * w, y:g.ground - pl.ground * h, w, h }; }
  placePlate(p){ const g = this.geo, pl = this.platePic(p.look); if (p.src !== pl.src){ p.src = pl.src; this.pics.get(pl.src).then(() => { if (p.src === pl.src) p.im.src = this.pics.url(pl.src); }); } const f = Stage.fitPlate(pl, g, g.vw, g.vh); Object.assign(p.im.style, { left:f.x + 'px', top:f.y + 'px', width:f.w + 'px', height:f.h + 'px' }); }
  platePic(look, tall = this.geo.vh > this.geo.vw){ const p = look.plates; return tall && p.phone ? p.phone : p.desktop; }

  /* ---------- scenes ---------- */
  static resolve(scene, dark){ const L = scene.looks, base = (dark ? L.dark : L.light) || L.light || L.dark, dim = dark && !L.dark; return { ...base, key:scene.slug + (dark ? '/dark' : '/light'), slug:scene.slug, scene, dim:dim ? .52 : 0, ink:dim ? 'light' : base.ink || (dark ? 'light' : 'dark') }; }
  gradeOf(look){ const c = { ...PLAIN, ...look.car }, d = look.dim ? 1 - look.dim : 1; return { ...c, cap:c.cap > 1 ? c.cap / 255 : c.cap, mul:c.mul.map(v => v * d), liftColour:c.liftColour.map(v => v * d), mirror:{ k:0, fall:.2, ...look.reflect }, side:((look.light || {}).side || 0) * ((look.light || {}).from === 'right' ? 1 : -1) }; }
  /* the scene, the grounding under every car on the track and the light on the cars change together; the cars do not move */
  async setScene(look, ms = 700){ const tk = ++this.sceneToken, t0 = performance.now(), prev = this.look; await this.pics.get(this.platePic(look).src); if (tk !== this.sceneToken) return false; const gs = await Promise.all(this.actors.map(a => a.view ? this.loadGround(a, a.view, look) : null)); if (tk !== this.sceneToken) return false;
    this.times.sceneReady = performance.now() - t0; this.look = look; const p = { look, im:new Image(), el:document.createElement('div'), o:0 }; p.el.className = prev ? 'plate' : 'plate first'; p.el.style.background = look.background || '#888'; p.im.alt = ''; p.im.decoding = 'sync'; p.el.appendChild(p.im); if (look.dim) p.el.insertAdjacentHTML('beforeend', `<i style="background:rgba(9,10,12,${look.dim})"></i>`); p.im.src = this.pics.url(this.platePic(look).src); p.src = this.platePic(look).src; p.el.style.opacity = prev ? 0 : 1; this.plates.push(p); this.placePlate(p); this.el.appendChild(p.el); await p.im.decode().catch(() => {}); if (tk !== this.sceneToken && this.look !== look){ /* a newer scene is already over it */ }
    const from = structuredClone(this.grade), to = this.gradeOf(look), mix = (a, b, t) => a && a.k !== undefined ? { k:a.k + (b.k - a.k) * t, fall:a.fall + (b.fall - a.fall) * t } : Array.isArray(a) ? a.map((v, i) => v + (b[i] - v) * t) : a + (b - a) * t; const setG = t => { for (const k in to) this.grade[k] = mix(from[k], to[k], t); this.actors.forEach(a => this.paint(a)); };
    this.actors.forEach((a, i) => { if (gs[i] && a.view) this.swapGround(a, a.view, gs[i], prev ? ms : 1); });
    if (!prev){ setG(1); return true; }
    this.tween('plate' + p.look.key + tk, ms, 'io', t => { p.el.style.opacity = t; }, () => { const i = this.plates.indexOf(p); if (i < 0) return; this.plates.splice(0, i).forEach(x => x.el.remove()); }); this.tween('grade', ms, 'io', setG); return true; }

  /* ---------- grounding: never a car without it ---------- */
  groundSrc(a, v, look){ const s = look.grounding; if (s && (!s.cars || s.cars.includes(a.slug)) && !v.nn) return { src:`/studio/scenes/${look.slug}/` + tpl(s.src, { car:a.slug, view:v.shadow || v.k, m:M }), pad:s.pad || 0, o:1 }; return this.contactSrc(a, v, look); }
  contactSrc(a, v, look){ const c = a.cfg.contact, k = v.nn ? v.near : v.shadow || v.k; return { src:`/studio/cars/${a.slug}/` + tpl(c.src, { view:k, m:M }), pad:c.pad || 0, o:look.contact == null ? 1 : look.contact }; }
  async loadGround(a, v, look = this.look){ const g = this.groundSrc(a, v, look); try { await this.pics.get(g.src); return g; } catch (e) { const c = this.contactSrc(a, v, look); if (c.src === g.src) throw e; console.warn('no grounding layer', g.src); await this.pics.get(c.src); return c; } }
  swapGround(a, v, g, ms){ const top = a.grounds[a.grounds.length - 1]; if (top && top.src === g.src && top.view.k === v.k && top.max === g.o) return; const n = { src:g.src, view:v, pad:g.pad, max:g.o, o:0, im:new Image() }; n.im.alt = ''; n.im.className = 'ground'; n.im.decoding = 'sync'; n.im.src = this.pics.url(g.src); n.im.style.opacity = 0; this.placeGround(n); a.el.insertBefore(n.im, a.cv); const old = a.grounds.map(x => [x, x.o]); a.grounds.push(n);
    this.tween('ground' + a.id, ms, 'io', t => { n.o = n.max * t; n.im.style.opacity = n.o; old.forEach(([x, o]) => { x.o = o * (1 - t); x.im.style.opacity = x.o; }); }, () => { old.forEach(([x]) => x.im.remove()); a.grounds = [n]; }); }

  /* the polished floor: what it mirrors changes strength with the scene, in the same move as the light */
  reflect(a){ if (!a.view || !a.box || !this.geo) return; const f = this.frame(a.view), { W, H } = a.box; a.mirror.draw([-W / 2, 4 - H, W, H], this.standing(a.view, f, 0, 0), a.cmp ? 0 : f.car, this.grade.mirror); }
  standing(v, f, x, y){ return v.stand && v.stand.map(([u, w]) => [x + f.x + u * f.w, y + f.y + w * f.h]); }

  /* ---------- cars ---------- */
  async driverFor(car){ let d = this.pool.get(car.slug); if (!d){ const cfg = car.turn && car.cfg.paint.turn ? { ...car.cfg, paint:{ ...car.cfg.paint.turn, look:car.cfg.paint.look } } : car.cfg, mod = await DRIVERS[cfg.paint.driver](); d = this.pool.get(car.slug); if (!d){ d = mod.createDriver(cfg); if (!d) throw new Error('no-webgl'); this.pool.set(car.slug, d); } } return d; }
  current(){ return this.actors.find(a => a.slot === this.camTo); }
  make(car){ const el = document.createElement('div'), cv = document.createElement('canvas'); el.className = 'actor'; cv.className = 'car'; el.appendChild(cv); const a = { id:++this.token + car.slug, slug:car.slug, cfg:car.cfg, el, cv, fin:new Finisher(cv), grounds:[], slot:0, n:0 }; if (!a.fin.ok) throw new Error('no-webgl'); a.mirror = new Reflection(cv); const draw = a.fin.draw.bind(a.fin); a.fin.draw = g => { draw(g); this.reflect(a); }; a.fin.onrestore = () => { a.view && this.show(a, a.view, a.K, 1); }; return a; }
  /* put a view or a changed build on a car that is already on the track. Everything it needs is loaded first, then it opens over what is there.
     fx: nothing = car and grounding dissolve together; { ring:'body' } = a soft circle from the middle of the car; { ring:[[u, v, ru, rv], …] } = circles at these places of the photograph. wait: ms before it starts */
  async show(a, v, K, ms = 260, fx){ const n = ++a.n, d = a.driver || (a.driver = await this.driverFor(a)); d.onrestore = () => a.view && this.show(a, a.view, a.K, 1); const t0 = performance.now(); const [, g] = await Promise.all([d.load(v, K), this.loadGround(a, v)]); if (n !== a.n || a.gone) return false; const tl = performance.now();
    const ph = d.paint(v, K); if (!ph) return false; const pic = a.fin.make(ph, d.cut(v), K.tint); pic.view = v; const first = !a.fin.top; a.view = v; a.K = K; this.placeActor(a); this.rect(a, pic);
    if (a.cmp){ this.still(a); a.fin.stack.forEach(x => a.fin.free(x)); a.fin.stack = [pic]; this.paint(a); return true; }
    const ring = fx && fx.ring && !REDUCE && !first && ms > 1, key = 'look' + a.id + '/' + n; a.fin.push(pic, ring ? this.circles(a, v, fx.ring) : null, this.grade); this.times.show = { load:tl - t0, paint:performance.now() - tl }; const gl = this.look; this.swapGround(a, v, g, first ? 1 : Math.min(ms, 420));
    if (gl !== this.look) this.loadGround(a, v).then(g2 => this.swapGround(a, v, g2, 200)); if (first || ms <= 1){ this.still(a); a.fin.settle(); a.fin.draw(this.grade); return true; }
    const w = ring && fx.wait || 0, T = ms + w, e = EASE[ring ? 'open' : 'lin']; this.tween(key, T, 'lin', t => { const k = Math.max(0, (t * T - w) / ms); pic.t = k > 0 ? Math.max(.001, e(Math.min(1, k))) : 0; if (ring && fx.ring !== 'body') pic.end = Math.max(0, (k - .7) / .3) ** 2; this.paint(a); }, () => { a.fin.settle(pic); this.paint(a); }); return true; }
  still(a){ [...this.tweens.keys()].forEach(k => { if (k.startsWith('look' + a.id)) this.tweens.delete(k); }); }
  circles(a, v, ring){ const f = this.frame(v), { W, H } = a.box, at = (u, w) => [(f.x + u * f.w + W / 2) / W, (f.y + w * f.h + H - 4) / H]; if (ring !== 'body') return { soft:.16, c:ring.slice(0, 2).map(([x, y, rx, ry]) => [...at(x, y), rx * f.w / W, ry * f.h / H]) };
    const b = v.box, w = (b[1] - b[0]) * f.w, h = (b[3] - b[2]) * f.h, R = Math.hypot(w * .5, h * .55); return { soft:.3, c:[[...at((b[0] + b[1]) / 2, b[2] + (b[3] - b[2]) * .5), R / W, R / H]] }; }
  /* change car: it is made ready out of sight, then the track moves. A new request at any moment simply sets a new place to stop */
  async drive(car, v, K, dir, { first = false, onmove } = {}){ const tk = this.carToken = (this.carToken || 0) + 1, here = this.actors.find(a => a.slug === car.slug && !a.gone); let a = here;
    if (!a){ a = this.make(car); const t0 = performance.now(); if (!await this.show(a, v, K, 1)){ a.fin.release(); return false; } this.times.carReady = performance.now() - t0; if (tk !== this.carToken){ a.fin.release(); return false; } const used = this.actors.map(x => x.slot); a.slot = !used.length ? 0 : dir > 0 ? Math.max(...used) + 1 : Math.min(...used) - 1; this.actors.push(a); this.applyCam(); this.road.appendChild(a.el); }
    else await this.show(a, v, K, 1); if (tk !== this.carToken) return false;
    this.camTo = a.slot; onmove && onmove(); const sweep = () => { this.actors = this.actors.filter(x => { if (x === a) return true; x.gone = true; this.tweens.delete('ground' + x.id); this.still(x); x.el.remove(); x.fin.release(); return false; }); this.applyCam(); };
    if (first){ this.cam = a.slot; sweep(); return true; }
    if (REDUCE){ const olds = this.actors.filter(x => x !== a), c0 = this.cam; a.el.style.opacity = 0; a.still = true; olds.forEach(x => { x.still = true; }); this.applyCam(); this.tween('cam', 200, 'lin', t => { a.el.style.opacity = t; olds.forEach(x => { x.el.style.opacity = 1 - t; }); }, () => { a.still = false; this.cam = a.slot; sweep(); }); return true; }
    const c0 = this.cam; return new Promise(res => this.tween('cam', 900, 'drive', t => { this.cam = c0 + (a.slot - c0) * t; this.applyCam(); }, () => { this.cam = a.slot; sweep(); res(true); })); }
  applyCam(){ const g = this.geo; if (!g) return; this.actors.forEach(a => { const D = g.vw * .5 + (a.box ? a.box.W * .62 : 600) + 40, far = Math.max(g.vw * .5 + 560 * g.H / 420, D), x = a.still ? 0 : (a.slot - this.cam) * far; a.el.style.transform = `translate3d(${x.toFixed(1)}px,0,0)`; a.el.style.visibility = Math.abs(x) > g.vw * .5 + (a.box ? a.box.W : 0) * .75 ? 'hidden' : ''; }); }
  /* idle work */
  async ready(car, views, K, paint){ const d = await this.driverFor(car); for (const v of views){ await Promise.all([d.load(v, K), this.loadGround(car, v)]); if (paint && this.pool.get(car.slug) === d) d.paint(v, K); } }
  keep(slugs){ this.pool.forEach((d, s) => { if (!slugs.includes(s) && !this.actors.some(a => a.slug === s)){ d.release(); this.pool.delete(s); } }); }

  /* ---------- before / after ---------- */
  async compare(on, K0, x){ const a = this.current(); if (!a) return; if (!on){ if (!a.cmp) return; a.cmp = false; a.fin.split = -1; a.fin.free(a.fin.ref); a.fin.ref = null; this.paint(a); return; }
    if (a.cmp) return this.split(x); const d = a.driver, v = a.view, n = a.n; await d.load(v, K0); if (a.n !== n) return; this.still(a); a.fin.settle(); const p = a.fin.make(d.paint(v, K0), d.cut(v), K0.tint); p.view = v; this.rect(a, p); a.fin.ref = p; a.cmp = true; this.split(x); }
  split(x){ const a = this.current(), g = this.geo; if (!a || !a.cmp) return; a.fin.split = Math.max(0, Math.min(1, (x - g.cx + a.box.W / 2) / a.box.W)); this.paint(a); }

  /* ---------- zoom: the camera comes closer, scene and car together ---------- */
  zoomTo(s, fx, fy){ const g = this.geo, z = this.zoom, f = { ...z }, X = g.vw / 2, Y = g.vh * .5, lim = (v, lo, hi) => Math.max(lo, Math.min(hi, v)); const to = s > 1 ? { s, x:lim(X - fx * s, g.vw - g.vw * s, 0), y:lim(Y - fy * s, g.vh - g.vh * s, 0) } : { s:1, x:0, y:0 }; z.to = to.s; if (s > 1) this.actors.forEach(a => this.placeActor(a));
    this.tween('zoom', 600, 'io', t => { z.s = f.s + (to.s - f.s) * t; z.x = f.x + (to.x - f.x) * t; z.y = f.y + (to.y - f.y) * t; this.applyZoom(); }, () => { if (to.s === 1) this.actors.forEach(a => this.placeActor(a)); }); }
  pan(dx, dy){ const g = this.geo, z = this.zoom; z.x = Math.max(g.vw - g.vw * z.s, Math.min(0, z.x + dx)); z.y = Math.max(g.vh - g.vh * z.s, Math.min(0, z.y + dy)); this.applyZoom(); }
  applyZoom(){ const z = this.zoom; this.root.style.transform = z.s === 1 ? '' : `translate(${z.x.toFixed(1)}px,${z.y.toFixed(1)}px) scale(${z.s.toFixed(4)})`; }
  toPhoto(x, y){ const a = this.current(), g = this.geo; if (!a || !a.view) return null; const f = this.frame(a.view); return [(x - g.cx - f.x) / f.w, (y - g.ground - f.y) / f.h]; }
  toScreen(u, v){ const a = this.current(), g = this.geo, f = this.frame(a.view); return [g.cx + f.x + u * f.w, g.ground + f.y + v * f.h]; }

  /* ---------- the eye: a small move of the camera. Car and scene move by different amounts, so the room has depth ----------
     at: a point on the screen as things stand at rest, x/y: where it should come to, s: how much closer the car gets, S: the scene, drift: how much of the sideways move the scene follows. null = back to rest */
  eyeTo(o, ms, ease, done){ const g = this.geo, e = this.eye, f = { ...e }, lim = (v, lo, hi) => Math.max(lo, Math.min(hi, v)); let t = { s:1, x:0, y:0, S:1, X:0, Y:0 }; if (o){ const S = o.S || 1 + (o.s - 1) * .8, d = o.drift == null ? 1 : o.drift, [ax, ay] = o.at; t = { s:o.s, x:o.x - ax * o.s, y:o.y - ay * o.s, S, X:lim(ax + (o.x - ax) * d - ax * S, g.vw - g.vw * S, 0), Y:lim(ay + (o.y - ay) * d - ay * S, g.vh - g.vh * S, 0) }; }
    this.eyeGoal = o ? t : null; const step = k => { for (const n in t) e[n] = f[n] + (t[n] - f[n]) * k; this.applyEye(); }; const end = () => { this.setBoost(o && o.boost || 1); done && done(); }; if (!ms){ this.tweens.delete('eye'); step(1); end(); return; } this.tween('eye', ms, ease || 'io', step, end); }
  /* draw the car with more pixels while the eye is close to it */
  get phone(){ return MOB; }
  setBoost(k){ if (this.boost === k) return; this.boost = k; this.actors.forEach(a => this.placeActor(a)); }
  applyEye(){ const e = this.eye, m = (s, x, y) => s === 1 && !x && !y ? '' : `translate3d(${x.toFixed(2)}px,${y.toFixed(2)}px,0) scale(${s.toFixed(5)})`; this.road.style.transform = m(e.s, e.x, e.y); this.el.style.transform = m(e.S, e.X, e.Y); }

  /* ---------- a still of scene + car, for the picture card and the PDF: the same pictures, the same light ---------- */
  async snapshot(car, v, K, w, h, { ground = .86, size = .66 } = {}){ const look = this.look, d = await this.driverFor(car), pl = this.platePic(look, h > w * 1.1), [plate, , g] = await Promise.all([this.pics.get(pl.src), d.load(v, K), this.loadGround(car, v)]);
    const geo = { vw:w, vh:h, cx:w / 2, ground:h * ground, H:Math.min(h * size, w * .9 / (aspect(v) * v.height)), maxW:1e9 }, f = this.frame(v, geo), c = document.createElement('canvas'), x = c.getContext('2d'); c.width = w; c.height = h; x.imageSmoothingQuality = 'high'; const p = Stage.fitPlate(pl, { ...geo, H:h * size }, w, h); x.drawImage(plate, p.x, p.y, p.w, p.h); if (look.dim){ x.fillStyle = `rgba(9,10,12,${look.dim})`; x.fillRect(0, 0, w, h); }
    const fr = [geo.cx + f.x, geo.ground + f.y, f.w, f.h], gi = await this.pics.get(g.src); x.globalAlpha = g.o; x.drawImage(gi, fr[0] - g.pad * f.w, fr[1] - g.pad * f.h, f.w * (1 + 2 * g.pad), f.h * (1 + 2 * g.pad)); x.globalAlpha = 1;
    const oc = document.createElement('canvas'), fin = new Finisher(oc); fin.size(w, h); const pic = fin.make(d.paint(v, K), d.cut(v), K.tint); pic.rect = [fr[0] / w, fr[1] / h, fr[2] / w, fr[3] / h]; fin.push(pic); fin.settle(); fin.draw(this.gradeOf(look)); Reflection.onto(x, oc, [0, 0, w, h], this.standing(v, f, geo.cx, geo.ground), f.car, this.gradeOf(look).mirror); x.drawImage(oc, 0, 0); fin.release(); return { canvas:c, frame:fr }; }
}
export { aspect };
