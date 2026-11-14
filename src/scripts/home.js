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

/* ---------- hero parallax ---------- */
if (!reduce) {
  gsap.to('.hero-media picture', { yPercent: 14, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
  gsap.to('.hero-in', { y: -60, opacity: .2, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
}

/* ---------- disciplines: horizontal track pinned on desktop ---------- */
ScrollTrigger.matchMedia({
  '(min-width: 761px)': () => {
    if (reduce) return;
    const track = $('#discTrack');
    const dist = () => Math.max(0, track.scrollWidth - innerWidth);
    const tw = gsap.to(track, { x: () => -dist(), ease: 'none',
      scrollTrigger: { trigger: '.disc', start: 'top top', end: () => '+=' + dist(), pin: true, scrub: .6, invalidateOnRefresh: true, anticipatePin: 1 } });
    return () => tw.kill();
  },
});

/* ---------- process line ---------- */
const procList = $('#procList');
if (procList) ScrollTrigger.create({ trigger: procList, start: 'top 80%', end: 'bottom 55%', scrub: true,
  onUpdate: s => procList.style.setProperty('--p', s.progress.toFixed(3)) });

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
  function go(s, instant) {
    stage = s; const from = cur.slice(), to = pts(s), t0 = performance.now(), d = instant || reduce ? 1 : 900;
    $$('.dyno-tabs button', dyno).forEach(b => b.setAttribute('aria-selected', String(+b.dataset.stage === s)));
    $('#dynoGain').textContent = TXT[s][0]; $('#dynoTxt').textContent = TXT[s][1];
    (function f(t) {
      const k = Math.min((t - t0) / d, 1), e = 1 - Math.pow(1 - k, 3);
      cur = from.map((v, i) => v + (to[i] - v) * e);
      const p = toPath(cur); curve.setAttribute('d', p); area.setAttribute('d', p + ' L1000 390 L0 390 Z');
      if (k < 1) requestAnimationFrame(f);
    })(t0);
  }
  $$('.dyno-tabs button', dyno).forEach(b => b.addEventListener('click', () => go(+b.dataset.stage)));
  dyno.querySelector('.dyno-tabs').addEventListener('keydown', e => {
    if (!['ArrowRight', 'ArrowLeft'].includes(e.key)) return;
    const n = (stage + (e.key === 'ArrowRight' ? 1 : 3)) % 4; go(n); $$('.dyno-tabs button', dyno)[n].focus();
  });
  curve.setAttribute('d', toPath(cur));
  ScrollTrigger.create({ trigger: dyno, start: 'top 70%', once: true, onEnter: () => go(1) });
}

/* ---------- studio teaser: real 3D, loaded only when it is about to be seen ---------- */
const viewerEl = $('#viewer');
if (viewerEl) {
  let v = null, color = '#DC3A26', fin = 'gloss', car = 'ferrari-f8';
  const names = Object.fromEntries($$('.v-sw button').map(b => [b.dataset.color, b.getAttribute('aria-label')]));
  const label = () => { $('#vName').textContent = `${names[color]} · ${fin}`; $('#studioGo').href = `/studio/?car=${car}&color=${encodeURIComponent(color.slice(1))}&finish=${fin}`; };
  const setState = s => viewerEl.dataset.state = s;
  async function load(id) {
    setState('loading'); $('#vLoadTxt').textContent = 'Loading 3D';
    try {
      await v.load(id, p => { $('#vBar').style.width = (p * 100).toFixed(0) + '%'; $('#vLoadTxt').textContent = `Loading 3D · ${Math.round(p * 100)}%`; });
      v.paint(color, fin); setState('ready');
    } catch (e) { $('#vLoadTxt').textContent = '3D unavailable on this device'; }
  }
  async function init() {
    let webgl = false; try { webgl = !!document.createElement('canvas').getContext('webgl2'); } catch (e) {}
    if (!webgl) return; // the poster image stays
    const { createViewer } = await import('./viewer.js');
    v = createViewer($('#viewerCanvas'));
    v.setView(.95, .16, 9.2);
    load(car);
    // pause rendering when off screen
    new IntersectionObserver(([e]) => e.isIntersecting ? v.resume() : v.pause()).observe(viewerEl);
  }
  const lio = new IntersectionObserver(([e]) => { if (e.isIntersecting) { lio.disconnect(); init(); } }, { rootMargin: '400px 0px' });
  lio.observe(viewerEl);
  const press = (sel, el) => $$(sel).forEach(b => b.setAttribute('aria-pressed', String(b === el)));
  $$('.v-sw button').forEach(b => b.addEventListener('click', () => { color = b.dataset.color; press('.v-sw button', b); label(); v && v.paint(color, fin); }));
  $$('.v-fin button').forEach(b => b.addEventListener('click', () => { fin = b.dataset.fin; press('.v-fin button', b); label(); v && v.paint(color, fin); }));
  $$('.v-cars button').forEach(b => b.addEventListener('click', () => { if (b.dataset.car === car) return; car = b.dataset.car; press('.v-cars button', b); label(); v && load(car); }));
  label();
}

addEventListener('load', () => ScrollTrigger.refresh());
