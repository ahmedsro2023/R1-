// Home v3 — logo opening, hero slit, scroll-scrubbed power film, wing-cut reveals, studio colour teaser, lap bar.
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
gsap.registerPlugin(ScrollTrigger);

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const html = document.documentElement;
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const small = matchMedia('(max-width: 760px)').matches;
if (window.__lenis) window.__lenis.on('scroll', ScrollTrigger.update);

/* ---------- hero film: portrait cut on phones ---------- */
const hv = $('#heroVid');
function startHero() {
  if (!hv || reduce) return;
  hv.play().catch(() => {});
}
if (hv) {
  if (small && hv.dataset.posterM) hv.poster = hv.dataset.posterM;
  if (!reduce) { hv.src = small ? hv.dataset.srcM : hv.dataset.srcD; hv.load(); }
}

/* ---------- opening (first visit of the session only): the mark lights up, then we go through it into the film. A tap or a key skips it ---------- */
const ignite = $('#ignite');
if (ignite && html.classList.contains('run-lights')) {
  window.__igOn = true;
  window.__lenis && window.__lenis.stop();
  let gone = false;
  const go = e => {
    if (e && e.type === 'keydown' && (e.code === 'Space' || e.key.startsWith('Page') || e.key.startsWith('Arrow'))) e.preventDefault();
    if (gone) return; gone = true; clearTimeout(timer); removeEventListener('keydown', go);
    startHero(); ignite.classList.add('go'); html.classList.add('run-open');
    setTimeout(() => { revealHero(); window.__lenis && window.__lenis.start(); }, 430);
    setTimeout(() => { html.classList.remove('run-lights', 'run-open'); ignite.remove(); }, 1000);
  };
  const timer = setTimeout(go, Math.max(0, 2250 - (performance.now() - (window.__ig || 0))));
  ignite.addEventListener('pointerdown', go); addEventListener('keydown', go);
} else {
  ignite && ignite.remove();
  startHero(); requestAnimationFrame(revealHero);
}
function revealHero() { $('.hero-t')?.classList.add('in'); }

/* ---------- hero: on scroll the film closes into the logo's slant, leaving a red blade ---------- */
const film = $('#heroFilm'), blade = $('#heroBlade');
if (film && !reduce) {
  ScrollTrigger.create({ trigger: '#hero', start: 'top top', end: 'bottom bottom', scrub: true,
    onUpdate: st => {
      const p = st.progress, e = p * p * (3 - 2 * p);
      // band centred at 50%, slanted (left edge lower than right, like the R1 wing)
      const half = 50 * (1 - e) + .6 * e, slant = 9 * e;
      const t1 = 50 - half + slant, t2 = 50 - half - slant, b1 = 50 + half + slant, b2 = 50 + half - slant;
      film.style.clipPath = `polygon(0 ${t1}%,100% ${t2}%,100% ${b2}%,0 ${b1}%)`;
      if (hv) hv.style.transform = `scale(${1 + .15 * e})`;
      const g = 1.1 * e;   // the red blade is the same band, a little thicker, so the film is edged in red as it closes
      blade.style.clipPath = `polygon(0 ${t1 - g}%,100% ${t2 - g}%,100% ${b2 + g}%,0 ${b1 + g}%)`;
      blade.style.opacity = Math.min(1, e * 3).toFixed(3);
    } });
  gsap.to('#heroIn', { y: -140, opacity: 0, ease: 'none', scrollTrigger: { trigger: '#hero', start: 'top top', end: '45% top', scrub: true } });
  gsap.to('.timing', { opacity: 0, ease: 'none', scrollTrigger: { trigger: '#hero', start: '10% top', end: '35% top', scrub: true } });
}

/* ---------- S1 power: scroll scrubs the film ---------- */
const power = $('#power'), pv = $('#powerVid');
if (power && pv) {
  const steps = $$('#powerSteps li'), bar = $('#powerBar');
  let ready = false, want = 0, busy = false;
  new IntersectionObserver(([e], o) => {
    if (!e.isIntersecting) return; o.disconnect();
    if (reduce) return;
    pv.src = small ? pv.dataset.srcM : pv.dataset.srcD; pv.load();
    pv.addEventListener('loadedmetadata', () => { ready = true; seek(); }, { once: true });
  }, { rootMargin: '120% 0px' }).observe(power);
  function seek() {
    if (!ready || busy || !pv.duration) return;
    const t = want * (pv.duration - .05);
    if (Math.abs(pv.currentTime - t) < .02) return;
    busy = true; pv.currentTime = t;
  }
  pv.addEventListener('seeked', () => { busy = false; seek(); });
  ScrollTrigger.create({ trigger: power, start: 'top top', end: 'bottom bottom', scrub: true,
    onUpdate: st => {
      want = st.progress; seek();
      if (bar) bar.style.transform = `scaleX(${st.progress.toFixed(3)})`;
      const s = Math.min(steps.length - 1, Math.floor(st.progress * steps.length * .999));
      steps.forEach((li, i) => li.classList.toggle('on', i === s));
    } });
}

/* ---------- big titles and wing-cut blades reveal when they enter ---------- */
const tio = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add(e.target.classList.contains('cut') ? 'in-view' : 'in'); tio.unobserve(e.target); } }), { threshold: .12 });
$$('.mega:not(.hero-t), .cut').forEach(el => tio.observe(el));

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
  const TXT = [['Stock', 'Factory calibration.'], ['Stage 1', 'Software only, on standard hardware.'], ['Stage 2', 'Software plus intake, downpipe and cooling.'], ['Stage 3', 'Turbo and fuel upgrades, built to order.']];
  const shape = (x, s) => { const r = 1 - Math.pow(1 - x, 2.1 - TORQ[s]); const fall = x > .82 ? 1 - Math.pow((x - .82) / .18, 2) * .1 : 1; return r * fall * MULT[s] / MULT[3]; };
  const pts = s => Array.from({ length: N + 1 }, (_, i) => shape(i / N, s));
  const toPath = a => a.map((v, i) => `${i ? 'L' : 'M'}${(i / N * 1000).toFixed(1)} ${(390 - v * 340).toFixed(1)}`).join(' ');
  const svg = $('svg', dyno), curve = $('.curve', svg), ghost = $('.ghost', svg), area = $('.area', svg);
  ghost.setAttribute('d', toPath(pts(0)));
  let cur = pts(0), stage = 1;
  const peakEl = $('#dynoPeak'), peakL = $('.peak-l', svg);
  function placePeak(a) { let m = 0; a.forEach((v, i) => { if (v > a[m]) m = i; });
    const x = m / N, y = (390 - a[m] * 340) / 420; peakEl.style.left = (x * 100) + '%'; peakEl.style.top = (y * 100) + '%';
    peakL.setAttribute('x1', x * 1000); peakL.setAttribute('x2', x * 1000); peakL.setAttribute('y1', 390 - a[m] * 340); }
  function go(s) {
    stage = s; const from = cur.slice(), to = pts(s), t0 = performance.now(), d = reduce ? 1 : 900;
    $$('.dyno-tabs button', dyno).forEach(b => { b.setAttribute('aria-selected', String(+b.dataset.stage === s)); b.tabIndex = +b.dataset.stage === s ? 0 : -1; });
    $('#dynoGain').textContent = TXT[s][0]; $('#dynoTxt').textContent = TXT[s][1]; $('#dynoLeg').textContent = TXT[s][0];
    (function f(t) { const k = Math.min((t - t0) / d, 1), e = 1 - Math.pow(1 - k, 3);
      cur = from.map((v, i) => v + (to[i] - v) * e); const p = toPath(cur); curve.setAttribute('d', p); area.setAttribute('d', p + ' L1000 390 L0 390 Z'); placePeak(cur);
      if (k < 1) requestAnimationFrame(f); })(t0);
  }
  $$('.dyno-tabs button', dyno).forEach(b => b.addEventListener('click', () => go(+b.dataset.stage)));
  $('.dyno-tabs', dyno).addEventListener('keydown', e => {
    if (!['ArrowRight', 'ArrowLeft', 'ArrowDown', 'ArrowUp'].includes(e.key)) return; e.preventDefault();
    const n = (stage + (e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : 3)) % 4; go(n); $$('.dyno-tabs button', dyno)[n].focus();
  });
  curve.setAttribute('d', toPath(cur)); area.setAttribute('d', toPath(cur) + ' L1000 390 L0 390 Z'); placePeak(cur);
  ScrollTrigger.create({ trigger: dyno, start: 'top 70%', once: true, onEnter: () => go(1) });
}

/* ---------- section films and loops: load and play only while on screen ---------- */
const vio = new IntersectionObserver(es => es.forEach(e => {
  const v = e.target;
  if (e.isIntersecting) { if (!v.src) v.src = (small && v.dataset.srcM) || v.dataset.src; if (!reduce) v.play().catch(() => {}); }
  else if (!v.paused) v.pause();
}), { rootMargin: '250px 0px', threshold: .01 });
$$('video[data-src]').forEach(v => vio.observe(v));

/* ---------- S3 studio: the window opens as it scrolls in; swatches recolour the car ---------- */
const win = $('#studioWin');
if (win) {
  const frame = $('.studio-frame', win);
  if (!reduce) ScrollTrigger.create({ trigger: win, start: 'top bottom', end: 'center center', scrub: true,
    onUpdate: st => frame.style.setProperty('--s', (.86 + .14 * st.progress).toFixed(3)) });
  const imgs = $$('.st-img', win), btns = $$('.swatches button', win), name = $('#swName');
  let auto = null, idx = 0;
  const set = (i, user) => {
    idx = i; const c = btns[i].dataset.c;
    imgs.forEach(im => im.classList.toggle('on', im.dataset.c === c));
    btns.forEach((b, j) => b.setAttribute('aria-checked', String(j === i)));
    name.textContent = btns[i].title;
    if (user && auto) { clearInterval(auto); auto = null; }
  };
  btns.forEach((b, i) => b.addEventListener('click', () => set(i, true)));
  // cycle colours on its own until someone picks one
  new IntersectionObserver(([e]) => {
    if (e.isIntersecting && !auto && !reduce && !win.dataset.touched) auto = setInterval(() => set((idx + 1) % btns.length), 2600);
    else if (!e.isIntersecting && auto) { clearInterval(auto); auto = null; }
  }, { threshold: .4 }).observe(win);
  win.addEventListener('click', () => { win.dataset.touched = '1'; });
}

/* ---------- lap bar ---------- */
const lap = $('#lapBar');
if (lap) {
  const upd = () => { const h = document.documentElement.scrollHeight - innerHeight; lap.parentElement.style.setProperty('--p', h > 0 ? (scrollY / h).toFixed(4) : 0); };
  addEventListener('scroll', upd, { passive: true }); upd();
}

addEventListener('load', () => ScrollTrigger.refresh());
