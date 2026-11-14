// Living background for the whole site: one field of light particles that changes shape as you scroll.
// Each section asks for a shape with data-fx="speed | car | strips | grid | curve | flow | tunnel | drift",
// and the particles travel from one shape to the next, so the page never sits still.
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const mobile = matchMedia('(max-width: 760px)').matches;
const lowPower = (navigator.hardwareConcurrency || 4) <= 4;

const cv = document.createElement('canvas');
cv.className = 'bgfx'; cv.setAttribute('aria-hidden', 'true');
document.body.prepend(cv);
const ctx = cv.getContext('2d', { alpha: false });
let W = 0, H = 0, DPR = 1;

const N = mobile ? 380 : lowPower ? 600 : 850;          // streak particles
const CN = mobile ? 4200 : lowPower ? 7000 : 10000;       // car points (home hero only)
const COLORS = ['rgba(207,224,255,A)', 'rgba(255,255,255,A)', 'rgba(220,58,38,A)', 'rgba(138,143,152,A)'];
const PAL_W = [.46, .2, .2, .14];

// streak particles
const px = new Float32Array(N), py = new Float32Array(N), su = new Float32Array(N), sv = new Float32Array(N), ss = new Float32Array(N), sc = new Uint8Array(N);
for (let i = 0; i < N; i++) {
  su[i] = Math.random(); sv[i] = Math.random(); ss[i] = .35 + Math.random() * .65;
  let r = Math.random(), k = 0; while (r > PAL_W[k] && k < 3) { r -= PAL_W[k]; k++; } sc[i] = k;
}

// car points (sampled from a render of the car)
const hasCar = !!document.querySelector('[data-fx="car"]');
let car = null; // { x, y, b(bucket), n }
const CAR_BUCKETS = ['rgba(240,72,47,A)', 'rgba(190,34,28,A)', 'rgba(120,20,18,A)', 'rgba(255,255,255,A)', 'rgba(170,176,188,A)', 'rgba(86,98,128,A)'];
if (hasCar) {
  const img = new Image(); img.src = '/img/car-points.webp'; img.decoding = 'async';
  img.onload = () => {
    const w = mobile ? 320 : 440, h = Math.round(img.height / img.width * w), c = document.createElement('canvas'); c.width = w; c.height = h;
    const g = c.getContext('2d'); g.drawImage(img, 0, 0, w, h); const d = g.getImageData(0, 0, w, h).data;
    const cand = [];
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4; if (d[i + 3] < 128) continue;
      const r = d[i], gg = d[i + 1], b = d[i + 2], l = (r * .3 + gg * .59 + b * .11) / 255, sat = (Math.max(r, gg, b) - Math.min(r, gg, b)) / 255;
      let bk; if (l > .62) bk = 3; else if (sat > .32) bk = l > .32 ? 0 : l > .17 ? 1 : 2; else bk = l > .28 ? 4 : 5;
      const keep = bk === 3 ? 1 : bk === 5 ? .32 : .8; // keep the dark parts sparse, the highlights dense
      if (Math.random() < keep) cand.push([(x + Math.random()) / w, (y + Math.random()) / h, bk]);
    }
    cand.sort(() => Math.random() - .5);
    const n = Math.min(CN, cand.length);
    car = { x: new Float32Array(n), y: new Float32Array(n), cx: new Float32Array(n), cy: new Float32Array(n), b: new Uint8Array(n), n, ar: h / w, t0: performance.now() };
    for (let i = 0; i < n; i++) { car.x[i] = cand[i][0]; car.y[i] = cand[i][1]; car.b[i] = cand[i][2]; car.cx[i] = W * (1 + Math.random() * .6); car.cy[i] = H * Math.random(); }
  };
}

function size() {
  DPR = Math.min(devicePixelRatio || 1, mobile ? 1.5 : 1.75);
  W = innerWidth; H = innerHeight;
  cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR);
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
}
size(); addEventListener('resize', size);

/* ---------- which shape is the page asking for ---------- */
const zones = [...document.querySelectorAll('[data-fx]')];
const MODES = ['speed', 'car', 'strips', 'grid', 'curve', 'flow', 'tunnel', 'drift'];
let mix = Object.fromEntries(MODES.map(m => [m, m === 'drift' ? 1 : 0]));
let target = 'drift', heroOut = 0, scrollV = 0, lastY = scrollY, intensity = 1;
function readZones() {
  const mid = H * .5; let best = null, bd = 1e9;
  for (const z of zones) { const r = z.getBoundingClientRect(); if (r.bottom < 0 || r.top > H) continue; const d = r.top <= mid && r.bottom >= mid ? 0 : Math.min(Math.abs(r.top - mid), Math.abs(r.bottom - mid)); if (d < bd) { bd = d; best = z; } }
  target = best ? best.dataset.fx : 'drift';
  intensity = best && best.dataset.fxI ? +best.dataset.fxI : 1;
  const hero = document.querySelector('[data-fx="car"]');
  if (hero) { const r = hero.getBoundingClientRect(); heroOut = Math.min(Math.max(-r.top / (r.height * .7), 0), 1); }
}

/* ---------- shape functions: where particle i wants to be ---------- */
const wrap = (v, m) => ((v % m) + m) % m;
const curveY = x => { const r = 1 - Math.pow(1 - x, 2.1); return r * (x > .82 ? 1 - Math.pow((x - .82) / .18, 2) * .1 : 1); };
function shape(m, i, t, out) {
  const u = su[i], v = sv[i], s = ss[i];
  switch (m) {
    case 'speed': case 'car': { // diagonal speed streaks, right to left (dimmer behind the hero car)
      const sp = (180 + s * 520) * (1 + Math.min(Math.abs(scrollV) * .02, 3));
      const x = wrap(u * (W + 400) - t * sp, W + 400) - 200;
      const band = (v - .5) * H * .9;
      out[0] = x; out[1] = H * .52 + band + (x - W * .5) * -.16; out[2] = -1; out[3] = .16; out[4] = 30 + s * 230; out[5] = (.18 + s * .5) * (m === 'car' ? (i % 3 ? 0 : .7) : 1); return;
    }
    case 'strips': { // studio ceiling: vertical light lines
      const col = Math.floor(u * 7), x = W * (col + .5) / 7 + (s - .5) * 6;
      out[0] = x; out[1] = wrap(v * (H + 200) + t * (40 + s * 90), H + 200) - 100; out[2] = 0; out[3] = 1; out[4] = 20 + s * 70; out[5] = .12 + s * .32; return;
    }
    case 'grid': { // perspective floor lines spreading from the centre
      const row = Math.floor(v * 9), k = (row + 1) / 9, y = H * (.56 + k * k * .46);
      const dir = u < .5 ? -1 : 1, x = W * .5 + dir * wrap(u * 2 * W + t * (60 + k * 260), W * .9);
      out[0] = x; out[1] = y; out[2] = dir; out[3] = 0; out[4] = 10 + k * 90 * s; out[5] = (.08 + s * .3) * k; return;
    }
    case 'curve': { // dyno curve, flowing right
      const p = wrap(u + t * (.03 + s * .05), 1), stage = Math.floor(v * 3);
      const lift = [.62, .78, 1][stage];
      out[0] = W * (.04 + p * .92); out[1] = H * (.84 - curveY(p) * .58 * lift) + (s - .5) * 10;
      out[2] = 1; out[3] = -(curveY(Math.min(p + .01, 1)) - curveY(p)) * 60 * lift; out[4] = 8 + s * 40; out[5] = .16 + s * .5; return;
    }
    case 'flow': { // timeline: calm horizontal lanes
      const lane = Math.floor(v * 5), y = H * (.3 + lane * .1) + (s - .5) * 14;
      out[0] = wrap(u * (W + 300) + t * (50 + s * 120), W + 300) - 150; out[1] = y; out[2] = 1; out[3] = 0; out[4] = 20 + s * 110; out[5] = .1 + s * .3; return;
    }
    case 'tunnel': { // converge to a vanishing point
      const a = u * Math.PI * 2, r = wrap(v - t * (.05 + s * .12), 1), rr = Math.pow(r, 1.6) * Math.max(W, H) * .8;
      out[0] = W * .5 + Math.cos(a) * rr; out[1] = H * .55 + Math.sin(a) * rr * .6; out[2] = -Math.cos(a); out[3] = -Math.sin(a) * .6; out[4] = 6 + r * 120 * s; out[5] = (.06 + s * .35) * r; return;
    }
    default: { // drift: slow dust
      out[0] = wrap(u * W + t * (6 + s * 14), W); out[1] = wrap(v * H - t * (4 + s * 10), H); out[2] = .8; out[3] = -.6; out[4] = 2 + s * 10; out[5] = .05 + s * .16; return;
    }
  }
}

/* ---------- draw ---------- */
const tmp = new Float32Array(6), acc = new Float32Array(6);
const buckets = COLORS.map(() => []);
let raf = 0, t0 = performance.now(), last = t0, visible = true;
function frame(now) {
  raf = requestAnimationFrame(frame);
  const dt = Math.min((now - last) / 1000, .05); last = now;
  const t = (now - t0) / 1000;
  const y = scrollY; scrollV += ((y - lastY) / Math.max(dt, .001) * .016 - scrollV) * .1; lastY = y;
  readZones();
  const k = Math.min(dt * 2.4, 1);
  for (const m of MODES) mix[m] += ((m === target ? 1 : 0) - mix[m]) * k;
  const tot = MODES.reduce((a, m) => a + mix[m], 0) || 1;

  ctx.globalCompositeOperation = 'source-over';
  ctx.fillStyle = '#050506'; ctx.fillRect(0, 0, W, H);
  ctx.globalCompositeOperation = 'lighter';

  // streaks
  for (const b of buckets) b.length = 0;
  for (let i = 0; i < N; i++) {
    acc.fill(0);
    for (const m of MODES) { const w = mix[m] / tot; if (w < .002) continue; shape(m, i, t, tmp); for (let j = 0; j < 6; j++) acc[j] += tmp[j] * w; }
    let x = acc[0], yy = acc[1];
    if (Math.abs(x - px[i]) > W * .4 || Math.abs(yy - py[i]) > H * .4) { px[i] = x; py[i] = yy; }
    else { px[i] += (x - px[i]) * Math.min(dt * 9, 1); py[i] += (yy - py[i]) * Math.min(dt * 9, 1); }
    const dl = Math.hypot(acc[2], acc[3]) || 1, len = acc[4];
    buckets[sc[i]].push(px[i], py[i], px[i] - acc[2] / dl * len, py[i] - acc[3] / dl * len, acc[5]);
  }
  ctx.lineWidth = mobile ? .9 : 1;
  for (let c = 0; c < buckets.length; c++) {
    const b = buckets[c]; if (!b.length) continue;
    // two alpha passes keep it cheap: faint and bright
    for (const [lo, hi, a] of [[0, .3, .35], [.3, 2, .8]]) {
      ctx.beginPath();
      for (let j = 0; j < b.length; j += 5) if (b[j + 4] >= lo && b[j + 4] < hi) { ctx.moveTo(b[j], b[j + 1]); ctx.lineTo(b[j + 2], b[j + 3]); }
      ctx.strokeStyle = COLORS[c].replace('A', (a * intensity * .72).toFixed(3)); ctx.stroke();
    }
  }

  // car made of light (home hero)
  if (car) {
    const as = Math.min((now - car.t0) / 2000, 1), assemble = 1 - Math.pow(1 - as, 3);
    const vis = mix.car / tot, out = heroOut;
    const cw = mobile ? W * .96 : Math.min(W * .62, 1080), chh = cw * car.ar;
    const ox = mobile ? (W - cw) / 2 : W - cw - W * .035, oy = mobile ? H * .2 : H * .5 - chh * .38;
    const dots = CAR_BUCKETS.map(() => []), trails = CAR_BUCKETS.map(() => []);
    const shimmer = t * 1.3;
    for (let i = 0; i < car.n; i++) {
      const tx = ox + car.x[i] * cw, ty = oy + car.y[i] * chh;
      const e = assemble * (1 - out);
      // before assembling and after leaving, the point rides the speed streaks
      const fx = car.cx[i] - (1 - e) * 0, fy = car.cy[i];
      const x = fx + (tx - fx) * e - out * out * (W * 1.4) * (.4 + car.x[i] * .9);
      const yv = fy + (ty - fy) * e + out * (car.x[i] - .5) * 60;
      const bk = car.b[i];
      if (e > .985 && out < .01) dots[bk].push(x, yv);
      else { if (i % 2) continue; trails[bk].push(x, yv, x + (30 + (1 - e) * 110 + out * 180) * (.4 + (i % 7) / 7), yv - (1 - e) * 8); }
      // tiny shimmer so the car feels alive
      if (e > .98 && (i + Math.floor(shimmer * 40)) % 97 === 0) dots[3].push(x, yv);
    }
    const ga = Math.max(vis, 1 - out) * (1 - out * .8);
    if (ga > .01) {
      for (let c = 0; c < CAR_BUCKETS.length; c++) {
        const d = dots[c]; if (d.length) { ctx.fillStyle = CAR_BUCKETS[c].replace('A', ([1, .95, .85, 1, .8, .55][c] * ga).toFixed(3)); ctx.beginPath(); const s = mobile ? 1.2 : 1.45; for (let j = 0; j < d.length; j += 2) ctx.rect(d[j], d[j + 1], s, s); ctx.fill(); }
        const tr = trails[c]; if (tr.length) { ctx.strokeStyle = CAR_BUCKETS[c].replace('A', (.32 * ga).toFixed(3)); ctx.beginPath(); for (let j = 0; j < tr.length; j += 4) { ctx.moveTo(tr[j], tr[j + 1]); ctx.lineTo(tr[j + 2], tr[j + 3]); } ctx.stroke(); }
      }
    }
  }
  if (reduce) cancelAnimationFrame(raf); // one still frame only
}
document.addEventListener('visibilitychange', () => { if (document.hidden) { cancelAnimationFrame(raf); visible = false; } else if (!visible) { visible = true; last = performance.now(); raf = requestAnimationFrame(frame); } });
for (let i = 0; i < N; i++) { shape('drift', i, 0, tmp); px[i] = tmp[0]; py[i] = tmp[1]; }
raf = requestAnimationFrame(frame);
if (reduce && hasCar) setTimeout(() => { if (car) { car.t0 = -1e9; requestAnimationFrame(frame); } }, 600);
