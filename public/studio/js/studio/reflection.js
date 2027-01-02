/* What the polished floor mirrors: the car as it is drawn right now, turned over along the line its tyres stand on.
   Two layers: a clear one close to the tyres and a soft one further out. It follows paint, wheels, view and car change by itself, because its source is the car's own canvas.
   `stand` = the tyre contact points of a view, in parts of the photograph, left to right. Scene: "reflect": { "k": strength, "fall": how far it reaches, parts of the car's height } */
const LAYERS = [{ px:640, blur:.0035, stop:(t, k, f) => k * Math.exp(-t / f) * (1 - Math.min(1, Math.max(0, (t - .05) / .09))) }, { px:220, blur:.016, stop:(t, k, f) => k * Math.exp(-t / f) * Math.min(1, Math.max(0, (t - .03) / .09)) }];
const DEPTH = .5;
const mk = () => { const c = document.createElement('canvas'); c.width = c.height = 2; return c; };
/* src covers [x0, y0, w, h]; pts = contact points, all in the same px. Gives back where the mirror picture belongs */
export function mirror(src, [sx, sy, sw, sh], pts, car, out, mini, { k, fall }){
  const line = pts.length > 1 ? pts : [[sx, pts[0][1]], [sx + sw, pts[0][1]]], m = line.slice(1).map((p, i) => (p[1] - line[i][1]) / (p[0] - line[i][0])), at = x => { let i = 0; while (i < m.length - 1 && x > line[i + 1][0]) i++; return line[i][1] + m[i] * (x - line[i][0]); };
  const top = Math.min(at(sx), at(sx + sw), ...line.map(p => p[1])) - 2, deep = car * DEPTH, bot = Math.max(...line.map(p => p[1])) + deep, H = bot - top;
  const mw = Math.min(960, Math.round(sw)), mh = Math.max(1, Math.round(mw * sh / sw)); if (mini.width !== mw || mini.height !== mh){ mini.width = mw; mini.height = mh; } const q = mini.getContext('2d'); q.clearRect(0, 0, mw, mh); q.imageSmoothingQuality = 'medium'; q.drawImage(src, 0, 0, mw, mh);
  LAYERS.forEach((L, n) => { const c = out[n], z = Math.min(L.px, sw) / sw, W = Math.round(sw * z), Hh = Math.ceil(H * z), x = c.getContext('2d'); if (c.width !== W || c.height !== Hh){ c.width = W; c.height = Hh; } else { x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, W, Hh); } x.imageSmoothingQuality = 'medium';
    m.forEach((s, i) => { const a = i ? line[i][0] : sx, b = i < m.length - 1 ? line[i + 1][0] : sx + sw, c0 = line[i][1] - s * line[i][0]; x.save(); x.setTransform(1, 0, 0, 1, 0, 0); x.beginPath(); x.rect((a - sx) * z, 0, (b - a) * z, Hh); x.clip();
      x.setTransform(z, 2 * s * z, 0, -z, -sx * z, (2 * c0 - top) * z); x.drawImage(mini, sx, sy, sw, sh);
      x.setTransform(z, s * z, 0, z, -sx * z, (c0 - top) * z); const g = x.createLinearGradient(0, 0, 0, deep); for (let j = 0; j <= 16; j++){ const t = j / 16; g.addColorStop(t, `rgba(0,0,0,${(L.stop(t * DEPTH, k, fall) * (1 - t ** 4)).toFixed(4)})`); } x.globalCompositeOperation = 'destination-in'; x.fillStyle = g; x.fillRect(a - 1, 0, b - a + 2, deep); x.restore(); }); });
  return { x:sx, y:top, w:sw, h:H }; }
export class Reflection {
  constructor(car){ this.car = car; this.mini = mk(); this.out = LAYERS.map(() => { const c = mk(); c.className = 'mirror'; c.setAttribute('aria-hidden', 'true'); car.before(c); return c; }); this.on = false; }
  /* box: the car canvas in px from the spot it stands on */
  draw(box, pts, h, look){ const on = !!(look && look.k && pts && h); if (on !== this.on){ this.on = on; this.out.forEach(c => { c.style.opacity = on ? 1 : 0; }); } if (!on) return; const r = mirror(this.car, box, pts, h, this.out, this.mini, look); this.out.forEach((c, i) => Object.assign(c.style, { left:r.x + 'px', top:r.y + 'px', width:r.w + 'px', height:r.h + 'px', filter:`blur(${(LAYERS[i].blur * h).toFixed(1)}px)` })); }
  /* the same for a still */
  static onto(x, src, box, pts, h, look){ if (!look || !look.k || !pts) return; const out = LAYERS.map(mk), r = mirror(src, box, pts, h, out, mk(), look); out.forEach((c, i) => { x.save(); if ('filter' in x) x.filter = `blur(${(LAYERS[i].blur * h).toFixed(1)}px)`; x.drawImage(c, r.x, r.y, r.w, r.h); x.restore(); }); }
}
