import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
gsap.registerPlugin(ScrollTrigger);

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
if (window.__lenis) window.__lenis.on('scroll', ScrollTrigger.update);

/* ---------- count-up ---------- */
const cio = new IntersectionObserver(es => es.forEach(e => {
  if (!e.isIntersecting) return; cio.unobserve(e.target);
  const el = e.target, to = +el.dataset.count, suf = el.dataset.suffix || '';
  if (reduce) return;
  const t0 = performance.now(), d = 1600;
  (function f(t) { const k = Math.min((t - t0) / d, 1), v = Math.round(to * (1 - Math.pow(1 - k, 4))); el.textContent = v.toLocaleString('en-US') + suf; if (k < 1) requestAnimationFrame(f); })(t0);
}), { threshold: .4 });
$$('[data-count]').forEach(el => cio.observe(el));

/* ---------- dyno ---------- */
const dyno = $('#dyno');
if (dyno) {
  const N = 60, MULT = [1, 1.2, 1.36, 1.56], TORQ = [0, .1, .18, .26];
  const TXT = [['Stock', 'Factory calibration.'], ['+ Stage 1', 'Software only, on standard hardware.'], ['+ Stage 2', 'Software plus intake, downpipe and cooling.'], ['+ Stage 3', 'Turbo and fuel upgrades, built to order.']];
  const shape = (x, s) => { // normalised power curve: rises, plateaus, falls off near redline
    const r = 1 - Math.pow(1 - x, 2.1 - TORQ[s]);
    const fall = x > .82 ? 1 - Math.pow((x - .82) / .18, 2) * .1 : 1;
    return r * fall * MULT[s] / MULT[3];
  };
  const pts = s => Array.from({ length: N + 1 }, (_, i) => shape(i / N, s));
  const toPath = a => a.map((v, i) => `${i ? 'L' : 'M'}${(i / N * 1000).toFixed(1)} ${(390 - v * 340).toFixed(1)}`).join(' ');
  const svg = $('svg', dyno), curve = $('.curve', svg), ghost = $('.ghost', svg), area = $('.area', svg);
  ghost.setAttribute('d', toPath(pts(0)));
  let cur = pts(0), stage = 1;
  const peakEl = $('#dynoPeak'), peakL = $('.peak-l', svg), plot = $('.dyno-plot', dyno);
  function placePeak(a){ if (!peakEl) return; let m = 0; a.forEach((v, i) => { if (v > a[m]) m = i; });
    const x = m / N, y = (390 - a[m] * 340) / 420; peakEl.style.left = (x * 100) + '%'; peakEl.style.top = (y * 100) + '%';
    peakL.setAttribute('x1', x * 1000); peakL.setAttribute('x2', x * 1000); peakL.setAttribute('y1', 390 - a[m] * 340); }
  function go(s, instant) {
    stage = s; const from = cur.slice(), to = pts(s), t0 = performance.now(), d = instant || reduce ? 1 : 900;
    $$('.dyno-tabs button', dyno).forEach(b => b.setAttribute('aria-selected', String(+b.dataset.stage === s)));
    $$('.dyno-tabs button', dyno).forEach(b => b.tabIndex = +b.dataset.stage === s ? 0 : -1);
    $('#dynoGain').textContent = TXT[s][0].replace('+ ', ''); $('#dynoTxt').textContent = TXT[s][1]; const lg = $('#dynoLeg'); if (lg) lg.textContent = TXT[s][0].replace('+ ', '');
    (function f(t) {
      const k = Math.min((t - t0) / d, 1), e = 1 - Math.pow(1 - k, 3);
      cur = from.map((v, i) => v + (to[i] - v) * e);
      const p = toPath(cur); curve.setAttribute('d', p); area.setAttribute('d', p + ' L1000 390 L0 390 Z');
      placePeak(cur);
      if (k < 1) requestAnimationFrame(f);
    })(t0);
  }
  $$('.dyno-tabs button', dyno).forEach(b => b.addEventListener('click', () => go(+b.dataset.stage)));
  dyno.querySelector('.dyno-tabs').addEventListener('keydown', e => {
    if (!['ArrowRight', 'ArrowLeft', 'ArrowDown', 'ArrowUp'].includes(e.key)) return; e.preventDefault();
    const n = (stage + (e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : 3)) % 4; go(n); $$('.dyno-tabs button', dyno)[n].focus();
  });
  curve.setAttribute('d', toPath(cur)); area.setAttribute('d', toPath(cur) + ' L1000 390 L0 390 Z'); placePeak(cur);
  ScrollTrigger.create({ trigger: dyno, start: 'top 70%', once: true, onEnter: () => go(1) });
}

/* ---------- hero: phone gets the portrait cut, desktop the wide one ---------- */
const small = matchMedia('(max-width: 760px)').matches;
const hv = $('.hero-vid');
if (hv) {
  if (small) hv.poster = hv.dataset.posterM;
  if (!reduce) { hv.src = small ? hv.dataset.srcM : hv.dataset.srcD; hv.play().catch(() => {}); }
  // the footage drifts slower than the page; the headline lifts away faster
  gsap.to(hv, { yPercent: 12, scale: 1.12, ease: 'none', scrollTrigger: { trigger: '#hero', start: 'top top', end: 'bottom top', scrub: true } });
  gsap.to('.hero-in', { y: -120, opacity: 0, ease: 'none', scrollTrigger: { trigger: '#hero', start: '35% top', end: 'bottom top', scrub: true } });
}

/* ---------- panels: the one underneath sinks back as the next slides over it ---------- */
$$('.stack > .pnl').forEach((p, i, all) => {
  const next = all[i + 1]; const inner = p.querySelector('.pnl-in, .bay-stick');
  if (!next || !inner || reduce) return;
  gsap.to(inner, { scale: .93, opacity: .35, ease: 'none', transformOrigin: '50% 100%',
    scrollTrigger: { trigger: next, start: 'top bottom', end: 'top 15%', scrub: true } });
});

/* ---------- into the bay: scroll drives 107 frames of real footage on a canvas ---------- */
const bay = $('#bay'), cv = $('#bayCv');
if (bay && cv) {
  const N = 107, dir = small ? '/media/bay-m/' : '/media/bay/';
  const ctx = cv.getContext('2d'), frames = new Array(N); let cur = -1, want = 0, loaded = 0;
  const steps = $$('#baySteps li'), bar = $('#bayBar');
  const src = i => dir + String(i + 1).padStart(3, '0') + '.webp';
  function size() { const d = Math.min(devicePixelRatio || 1, 2); cv.width = cv.clientWidth * d; cv.height = cv.clientHeight * d; cur = -1; draw(want); }
  function draw(i) {
    let k = i; while (k > 0 && !(frames[k] && frames[k].complete)) k--;   // nearest frame already loaded
    const im = frames[k]; if (!im || !im.complete || k === cur) return; cur = k;
    const W = cv.width, H = cv.height, s = Math.max(W / im.naturalWidth, H / im.naturalHeight);
    const w = im.naturalWidth * s, h = im.naturalHeight * s;
    ctx.drawImage(im, (W - w) / 2, (H - h) / 2, w, h);
  }
  function load(i) { if (frames[i]) return; const im = new Image(); im.decoding = 'async'; im.src = src(i); im.onload = () => { loaded++; if (Math.abs(i - want) < 3 || cur < 0) draw(want); }; frames[i] = im; }
  load(0); frames[0].onload = () => { size(); };
  // load every 8th frame first so scrubbing works at once, then fill in
  const order = [...Array(N).keys()].sort((a, b) => (a % 8 === 0 ? 0 : 1) - (b % 8 === 0 ? 0 : 1));
  new IntersectionObserver(([e], o) => { if (e.isIntersecting) { o.disconnect(); order.forEach((i, n) => setTimeout(() => load(i), n * 12)); } }, { rootMargin: '150% 0px' }).observe(bay);
  addEventListener('resize', size);
  ScrollTrigger.create({ trigger: bay, start: 'top top', end: 'bottom bottom', scrub: true,
    onUpdate: st => {
      want = Math.round(st.progress * (N - 1)); draw(want);
      if (bar) bar.style.transform = `scaleX(${st.progress.toFixed(3)})`;
      const s = Math.min(steps.length - 1, Math.floor(st.progress * steps.length * .999));
      steps.forEach((li, i) => li.classList.toggle('on', i === s));
    } });
}

/* ---------- loops: play only while on screen ---------- */
const vio = new IntersectionObserver(es => es.forEach(e => {
  const v = e.target;
  if (e.isIntersecting) { if (!v.src && v.dataset.src) v.src = v.dataset.src; if (!reduce) v.play().catch(() => {}); }
  else v.pause();
}), { rootMargin: '200px 0px', threshold: .01 });
$$('video[data-src]').forEach(v => vio.observe(v));

addEventListener('load', () => ScrollTrigger.refresh());

/* ---------- every system: scroll walks round the car ---------- */
const sys = $('#systems');
if (sys) {
  const pts = $$('.sys-pt', sys), items = $$('.sys-item', sys), frame = $('#sysFrame'), bar = $('#sysBar');
  const n = pts.length; let cur = -1;
  const set = i => {
    if (i === cur) return; cur = i;
    pts.forEach((p, j) => { p.classList.toggle('on', j === i); p.setAttribute('aria-pressed', String(j === i)); });
    items.forEach((p, j) => p.classList.toggle('on', j === i));
    if (!reduce && pts[i]) { frame.style.transformOrigin = `${pts[i].style.left} ${pts[i].style.top}`; frame.classList.add('zoom'); }
  };
  set(0);
  ScrollTrigger.create({
    trigger: sys, start: 'top top', end: 'bottom bottom',
    onUpdate: st => { set(Math.min(n - 1, Math.floor(st.progress * n))); if (bar) bar.style.transform = `scaleX(${st.progress})`; },
  });
  // tapping a point jumps the scroll to that system
  pts.forEach((p, i) => p.addEventListener('click', () => {
    const top = sys.getBoundingClientRect().top + scrollY, span = sys.offsetHeight - innerHeight;
    const y = top + span * (i + .5) / n;
    if (window.__lenis) window.__lenis.scrollTo(y, { duration: 1.1 }); else scrollTo({ top: y, behavior: reduce ? 'auto' : 'smooth' });
  }));
}
