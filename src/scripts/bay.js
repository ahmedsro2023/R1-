// Scroll-driven film for "The Bay" section. Calm by design: the frame eases toward the scroll position,
// nothing moves on its own except the pulse on the part being discussed.
const bay = document.getElementById('bay');
if (bay && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const TOTAL = 151;
  const cv = document.getElementById('bayCanvas'), ctx = cv.getContext('2d');
  const line = document.getElementById('bayLine'), dot = document.getElementById('bayDot');
  const chapters = [...bay.querySelectorAll('.bay-ch')];
  const prog = [...bay.querySelectorAll('.bay-prog li')], bar = bay.querySelector('.bay-prog');
  const hudL = document.getElementById('hudLights'), hudC = document.getElementById('hudCam');
  let mobile = matchMedia('(max-width: 760px)').matches;
  let set = mobile ? 'm' : 'd', step = mobile ? 2 : 1, A = window.__BAY[set];
  let cur = 0, target = 0, need = true, lastDrawn = -1;
  const imgs = new Map();
  const src = f => `/img/bay/${set}/${String(f).padStart(3, '0')}.webp`;
  const frames = []; for (let f = 0; f < TOTAL; f += step) frames.push(f);
  // load the key frames first, then fill in, so scrolling is never blocked
  const order = [...new Set([0, 36, ...frames.filter((_, i) => i % 8 === 0), ...frames.filter((_, i) => i % 4 === 0), ...frames.filter((_, i) => i % 2 === 0), ...frames])];
  let qi = 0, inflight = 0;
  function pump() {
    while (inflight < 6 && qi < order.length) {
      const f = order[qi++], im = new Image(); inflight++;
      im.decoding = 'async'; im.src = src(f);
      im.onload = () => { imgs.set(f, im); inflight--; if (f === 0 || f === 36) document.documentElement.classList.add('bay-live'); need = true; pump(); };
      im.onerror = () => { inflight--; pump(); };
    }
  }
  pump();
  function nearest(f) {
    if (imgs.has(f)) return [f, imgs.get(f)];
    for (let d = 1; d < TOTAL; d++) { if (imgs.has(f - d)) return [f - d, imgs.get(f - d)]; if (imgs.has(f + d)) return [f + d, imgs.get(f + d)]; }
    return [null, null];
  }

  let W = 0, H = 0, DPR = 1, cover = { s: 1, x: 0, y: 0, iw: 1600, ih: 900 };
  function size() {
    DPR = Math.min(devicePixelRatio || 1, 2); W = cv.clientWidth; H = cv.clientHeight;
    cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR); ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    const iw = set === 'm' ? 720 : 1600, ih = set === 'm' ? 1280 : 900, s = Math.max(W / iw, H / ih);
    cover = { s, x: (W - iw * s) / 2, y: (H - ih * s) / 2, iw, ih }; need = true;
  }
  addEventListener('resize', () => { const m = matchMedia('(max-width: 760px)').matches; if (m !== mobile) location.reload(); size(); });
  size();

  // page-load moment: the bay lights come on by themselves (frames 0→36), then scroll takes over
  const LIT = 36; let intro = 0; const t0 = performance.now();
  function readScroll() {
    const r = bay.getBoundingClientRect(), max = r.height - innerHeight;
    const p = Math.min(Math.max(-r.top / max, 0), 1);
    target = p <= 0 ? Math.min(intro, LIT) : LIT + p * (TOTAL - 1 - LIT);
  }
  addEventListener('scroll', readScroll, { passive: true }); readScroll(); cur = target;

  function anchorAt(f, key) {
    // anchors exist for every rendered frame; mobile frames are every 2nd
    const a = A[Math.round(f / step) * step] || A[Math.floor(f / step) * step];
    if (!a || !a[key]) return null;
    return [cover.x + shiftAt(f) + a[key][0] * cover.iw * cover.s, cover.y + a[key][1] * cover.ih * cover.s];
  }
  const sstep = (a, b, x) => { const t = Math.min(Math.max((x - a) / (b - a), 0), 1); return t * t * (3 - 2 * t); };
  const shiftAt = f => mobile ? 0 : W * .13 * (1 - sstep(LIT, LIT + 22, f));
  function tick() {
    requestAnimationFrame(tick);
    if (intro < LIT) { const k = Math.min((performance.now() - t0 - 400) / 2600, 1); intro = Math.max(0, k) * LIT; readScroll(); }
    const now = performance.now(), dt = Math.min((now - (tick.l || now)) / 1000, .1); tick.l = now;
    const d = target - cur; cur += d * (1 - Math.exp(-dt * 8)); if (Math.abs(d) < .01) cur = target;
    const f = Math.round(cur / step) * step;
    if (f !== lastDrawn || need || (cur > LIT - 1 && cur < LIT + 24)) {
      const [nf, im] = nearest(Math.min(f, TOTAL - 1));
      if (im) { const sh = shiftAt(cur); ctx.fillStyle = '#050506'; ctx.fillRect(0, 0, W, H); ctx.drawImage(im, cover.x + sh, cover.y, cover.iw * cover.s, cover.ih * cover.s); lastDrawn = f; need = nf !== f; }
    }
    // chapters
    let active = null;
    for (const c of chapters) { const on = cur >= +c.dataset.from && cur <= +c.dataset.to; c.classList.toggle('on', on); if (on && c.dataset.anchor) active = c; }
    // leader line from the panel to the part
    if (active) {
      const pt = anchorAt(cur, active.dataset.anchor), pr = active.querySelector('.panel').getBoundingClientRect(), br = bay.querySelector('.bay-stick').getBoundingClientRect();
      if (pt && pt[0] > 0 && pt[0] < W && pt[1] > 0 && pt[1] < H) {
        const sx = mobile ? pr.left + pr.width * .5 - br.left : pr.right - br.left, sy = mobile ? pr.top - br.top : pr.top + pr.height * .5 - br.top;
        line.setAttribute('x1', sx); line.setAttribute('y1', sy); line.setAttribute('x2', pt[0]); line.setAttribute('y2', pt[1]);
        dot.style.transform = `translate(${pt[0]}px, ${pt[1]}px)`; bay.style.setProperty('--lo', 1);
      } else bay.style.setProperty('--lo', 0);
    } else bay.style.setProperty('--lo', 0);
    // HUD + progress
    const lights = Math.max(0, Math.min(7, Math.floor((cur - 4) / 3.4) + 1));
    hudL.textContent = `Lights ${lights}/7`;
    hudC.textContent = `Cam ${String(Math.round(54 + cur / (TOTAL - 1) * 135)).padStart(3, '0')}°`;
    let ci = 0; prog.forEach((li, i) => { if (cur >= +li.dataset.at) ci = i; }); prog.forEach((li, i) => li.classList.toggle('cur', i === ci));
    bar.style.setProperty('--bp', (cur / (TOTAL - 1)).toFixed(3));
  }
  tick();
}
