// Home hero: a car drawn in points of light. It gathers on load, holds still, and every few seconds
// the points flow into the next marque. Calm by design: one slow light sweep, no streaks.
const hero = document.getElementById('hero');
if (hero) {
  const cv = hero.querySelector('.hero-cv'), ctx = cv.getContext('2d');
  const label = hero.querySelector('#heroCar'), dots = [...hero.querySelectorAll('.hero-cars i')];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const mobile = matchMedia('(max-width: 760px)').matches;
  const CARS = [
    ['revuelto', 'Lamborghini Revuelto'],
    ['g63', 'Mercedes-AMG G 63'],
    ['phantom', 'Rolls-Royce Phantom'],
    ['gtr', 'Nissan GT-R'],
  ];
  const STEP = mobile ? 2 : 1, BOX = 2.5; // box aspect (w/h) the point sets were fitted into
  let W = 0, H = 0, DPR = 1, box = { x: 0, y: 0, w: 1, h: 1 };
  function size() {
    DPR = Math.min(devicePixelRatio || 1, 2); W = cv.clientWidth; H = cv.clientHeight;
    cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR); ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    if (mobile) { const w = W * .96; box = { w, h: w / BOX, x: (W - w) / 2, y: H * .17 }; }
    else { const w = Math.min(W * .6, 1120); box = { w, h: w / BOX, x: W - w - W * .03, y: H * .46 - (w / BOX) * .62 }; }
  }
  size(); addEventListener('resize', size);

  // point sets: Uint16 x, Uint16 y, Uint8 brightness (250 = red light) per point
  const sets = [];
  let N = 0, px, py, sx, sy, delay;
  const load = (name) => fetch(`/img/hero/${name}.bin`).then(r => r.arrayBuffer()).then(buf => {
    const dv = new DataView(buf), n = Math.floor(buf.byteLength / 5 / STEP);
    const X = new Float32Array(n), Y = new Float32Array(n), B = new Uint8Array(n);
    for (let i = 0; i < n; i++) { const o = i * STEP * 5; X[i] = dv.getUint16(o, true) / 65535; Y[i] = dv.getUint16(o + 2, true) / 65535; B[i] = dv.getUint8(o + 4); }
    return { X, Y, B, n };
  });

  let cur = 0, from = 0, t0 = 0, phase = 'intro', morphT0 = 0, heroOut = 0;
  const INTRO = 2800, DWELL = 9000, MORPH = 2600;
  const mouse = { x: -1e4, y: -1e4 };
  let offX, offY;

  function start(first) {
    sets[0] = first; N = first.n;
    px = new Float32Array(N); py = new Float32Array(N); sx = new Float32Array(N); sy = new Float32Array(N); delay = new Float32Array(N);
    offX = new Float32Array(N); offY = new Float32Array(N);
    for (let i = 0; i < N; i++) {
      // start as a soft mist across the hero, then gather into the car from left to right
      sx[i] = Math.random(); sy[i] = .5 + (Math.random() + Math.random() + Math.random() - 1.5) * .35;
      delay[i] = first.X[i] * .55 + Math.random() * .12;
    }
    t0 = performance.now();
    if (reduce) phase = 'hold';
    hero.classList.add('fx-on');
    requestAnimationFrame(frame);
    // the other marques load in the background
    CARS.slice(1).forEach(([n], k) => load(n).then(s => { sets[k + 1] = s; }));
  }
  load(CARS[0][0]).then(start).catch(() => hero.classList.add('fx-off'));

  if (!mobile) {
    hero.addEventListener('pointermove', e => { const r = cv.getBoundingClientRect(); mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top; });
    hero.addEventListener('pointerleave', () => { mouse.x = mouse.y = -1e4; });
  }
  addEventListener('scroll', () => { const r = hero.getBoundingClientRect(); heroOut = Math.min(Math.max(-r.top / (r.height * .75), 0), 1); }, { passive: true });
  let visible = true;
  new IntersectionObserver(([e]) => { const was = visible; visible = e.isIntersecting; if (visible && !was) requestAnimationFrame(frame); }).observe(hero);

  const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  const LEVELS = 7, buckets = Array.from({ length: LEVELS + 1 }, () => []);
  function setLabel(k) {
    if (!label) return;
    label.classList.add('out');
    setTimeout(() => { label.textContent = CARS[k][1]; label.classList.remove('out'); }, 300);
    dots.forEach((d, i) => d.classList.toggle('on', i === k));
  }

  function frame(now) {
    if (!visible) return;
    requestAnimationFrame(frame);
    const A = sets[from], Bset = sets[cur];
    const el = now - t0;
    let k = 1, isMorph = false;
    if (phase === 'intro') { k = Math.min(el / INTRO, 1); if (k >= 1) { phase = 'hold'; morphT0 = now; } }
    else if (phase === 'hold' && !reduce && now - morphT0 > DWELL && heroOut < .05) {
      const next = (cur + 1) % CARS.length;
      if (sets[next]) { from = cur; cur = next; phase = 'morph'; morphT0 = now; setLabel(cur); }
    } else if (phase === 'morph') { k = Math.min((now - morphT0) / MORPH, 1); isMorph = true; if (k >= 1) { phase = 'hold'; from = cur; morphT0 = now; } }

    // a slow band of light passes over the car every 7 seconds
    const sweep = ((now % 7000) / 7000) * 1.6 - .3;
    for (const b of buckets) b.length = 0;
    const T = sets[cur], F = isMorph ? sets[from] : null;
    const bx = box.x, by = box.y, bw = box.w, bh = box.h, out = heroOut;
    for (let i = 0; i < N; i++) {
      let tx = bx + T.X[i] * bw, ty = by + T.Y[i] * bh;
      if (phase === 'intro') {
        const u = ease(Math.min(Math.max((k - delay[i] * .6) / .55, 0), 1));
        const sxp = sx[i] * W, syp = sy[i] * H;
        tx = sxp + (tx - sxp) * u; ty = syp + (ty - syp) * u;
      } else if (isMorph) {
        const u = ease(Math.min(Math.max((k - T.X[i] * .35) / .65, 0), 1));
        const fx = bx + F.X[i] * bw, fy = by + F.Y[i] * bh;
        tx = fx + (tx - fx) * u; ty = fy + (ty - fy) * u - Math.sin(u * Math.PI) * 14;
      }
      // gentle push away from the pointer
      const dx = tx - mouse.x, dy = ty - mouse.y, d2 = dx * dx + dy * dy;
      let ux = 0, uy = 0;
      if (d2 < 8100) { const d = Math.sqrt(d2) || 1, f = (1 - d / 90) * 16; ux = dx / d * f; uy = dy / d * f; }
      offX[i] += (ux - offX[i]) * .12; offY[i] += (uy - offY[i]) * .12;
      let x = tx + offX[i], y = ty + offY[i] - out * (40 + (i % 13) * 6);
      const b = T.B[i];
      let lv;
      if (b === 250) lv = LEVELS; else {
        let v = b / 200;
        const s = (T.X[i] - sweep); v *= 1 + Math.exp(-s * s * 90) * .8;
        lv = Math.min(LEVELS - 1, Math.floor(v * (LEVELS - 1)));
      }
      buckets[lv].push(x, y);
    }
    ctx.clearRect(0, 0, W, H);
    const fade = (phase === 'intro' ? Math.min(el / 700, 1) : 1) * (1 - out * .9);
    const s = mobile ? 1.15 : 1.35;
    for (let l = 0; l <= LEVELS; l++) {
      const b = buckets[l]; if (!b.length) continue;
      ctx.fillStyle = l === LEVELS ? `rgba(240,72,47,${.95 * fade})` : `rgba(214,228,255,${((.18 + l / (LEVELS - 1) * .82) * fade).toFixed(3)})`;
      ctx.beginPath();
      for (let j = 0; j < b.length; j += 2) ctx.rect(b[j], b[j + 1], s, s);
      ctx.fill();
    }
  }
}
