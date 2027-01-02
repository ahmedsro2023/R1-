/* The size of the menu, like a volume: a track that comes out of the right edge when it is called. Up is larger, down is smaller; the menu and the car follow at once.
   s runs from 0 (a slim bar or arc) over .5 (compact) to 1 (today's menu). Let go, and it settles softly on the nearest of the three. Remembered on this device, for phone and computer apart.
   In the slim state a tap on a section opens the menu for that choice; it goes back by itself. */
export const STOPS = [0, .5, 1], NAMES = ['Slim', 'Compact', 'Full'];
export function sizer(A){
  const e = A.el, track = e.querySelector('i'); let s = 1, v = 0, goal = null, raf = 0, last = 0, hold = 0, base = null, drag = null, want = null, kind = '';
  const clamp = x => Math.max(0, Math.min(1, x)), near = x => STOPS.reduce((a, b) => Math.abs(b - x) < Math.abs(a - x) ? b : a), store = () => 'r1size:' + kind;
  const say = () => { const k = STOPS.indexOf(near(goal ?? s)); e.setAttribute('aria-valuenow', Math.round(s * 100)); e.setAttribute('aria-valuetext', NAMES[k]); e.style.setProperty('--v', s.toFixed(4)); };
  const put = (x, done) => { s = clamp(x); say(); A.apply(s, done); };
  /* one frame for everything: the finger's last place, or a spring towards the nearest size */
  function tick(t){ raf = 0; const dt = Math.min(.032, (t - (last || t - 16)) / 1000); last = t; if (drag){ if (want != null){ put(want); want = null; } return; } if (goal == null) return;
    for (let i = 0; i < 4; i++){ const h = dt / 4; v += ((goal - s) * 190 - v * 26) * h; s += v * h; } if (Math.abs(goal - s) < .0025 && Math.abs(v) < .03){ const g = goal; goal = null; v = 0; last = 0; put(g, true); return; } put(s); wake(); }
  const wake = () => { raf = raf || requestAnimationFrame(tick); };
  function to(x, { keep = true, speed = 0 } = {}){ goal = x; v = speed; if (keep){ base = null; stop(); try { localStorage.setItem(store(), x); } catch (_) {} } if (A.REDUCE){ goal = null; put(x, true); return; } last = 0; wake(); }
  const stop = () => { clearTimeout(hold); hold = 0; };
  /* the grip at the right edge: a tap or a pull brings the track out; it goes by itself, by a tap elsewhere or when it is pushed back */
  let out = false, bye = 0, tip = null; const later = () => { clearTimeout(bye); bye = setTimeout(() => drag ? later() : shut(), 2500); };
  const open = () => { if (!out){ out = true; A.place(e); e.classList.add('on'); } later(); }, shut = () => { if (!out) return; out = false; clearTimeout(bye); e.classList.remove('on'); };
  addEventListener('pointerdown', p => { if (out && !e.contains(p.target)) shut(); }, true); addEventListener('resize', shut);
  const begin = (p, el, edge) => { el.setPointerCapture(p.pointerId); stop(); base = null; A.start(); goal = null; v = 0; drag = { x:p.clientX, y:p.clientY, s, r:track.getBoundingClientRect(), E:A.extent(), t:performance.now(), sp:0, axis:'', edge }; B(true); };
  e.addEventListener('pointerdown', p => { if (p.button) return; if (!out){ p.preventDefault(); e.setPointerCapture(p.pointerId); tip = { x:p.clientX }; return; } p.preventDefault(); later(); begin(p, e, false); });
  const move = p => { if (tip){ if (tip.x - p.clientX > 8){ tip = null; open(); } return; } const d = drag; if (!d) return; later(); const dx = p.clientX - d.x, dy = p.clientY - d.y; if (!d.axis){ if (Math.hypot(dx, dy) < 4) return; d.axis = Math.abs(dy) >= Math.abs(dx) ? 'y' : 'x'; }
    if (d.axis === 'x'){ if (!d.edge && dx > 22){ drag = null; B(false); shut(); } return; }
    let n; if (!d.edge) n = d.s - dy / d.r.height; else { const [a, b, c] = d.E, at = x => x < .5 ? a + (b - a) * x * 2 : b + (c - b) * (x - .5) * 2, h = at(d.s) - dy; n = h < b ? (h - a) / (b - a) / 2 : .5 + (h - b) / Math.max(1, c - b) / 2; }
    n = clamp(n); const t = performance.now(), dt = Math.max(1, t - d.t); d.sp = d.sp * .6 + (n - (d.n ?? d.s)) / dt * 1000 * .4; d.t = t; d.n = n; want = n; wake(); };
  const end = p => { if (tip){ tip = null; if (p.type === 'pointerup') open(); return; } const d = drag; if (!d) return; drag = null; B(false); if (!d.edge) later(); if (want != null){ put(want); want = null; } if (!d.axis){ if (p.type === 'pointerup' && !d.edge) to(near(clamp((d.r.bottom - p.clientY) / d.r.height))); return; } if (d.axis === 'x') return; const idle = performance.now() - d.t > 90, sp = idle ? 0 : d.sp; to(near(clamp(s + sp * .12)), { speed:Math.max(-4, Math.min(4, sp)) }); };
  [e, A.lip].forEach(el => { el.addEventListener('pointermove', move); el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end); });
  /* on a phone the upper edge of the menu can be pulled as well; nothing is shown there */
  A.lip.addEventListener('pointerdown', p => { if (p.button) return; p.preventDefault(); begin(p, A.lip, true); });
  e.addEventListener('focus', () => { if (e.matches(':focus-visible')) open(); }); e.addEventListener('blur', shut);
  const B = on => document.body.classList.toggle('sizing', on);
  e.addEventListener('keydown', k => { if (k.key === 'Escape' && out){ k.preventDefault(); k.stopPropagation(); return shut(); } if (k.key === 'Enter' || k.key === ' '){ k.preventDefault(); return open(); } const i = STOPS.indexOf(near(goal ?? s)), n = { ArrowUp:i + 1, ArrowRight:i + 1, '+':i + 1, ArrowDown:i - 1, ArrowLeft:i - 1, '-':i - 1, Home:0, End:2 }[k.key]; if (n == null) return; k.preventDefault(); k.stopPropagation(); open(); A.start(); to(STOPS[Math.max(0, Math.min(2, n))]); });
  return { get s(){ return s; }, get slim(){ return near(goal ?? s) === 0; }, get peeking(){ return base != null; },
    /* which device this is: phone or computer */
    use(k){ if (k === kind) return; kind = k; stop(); base = null; goal = null; drag = null; let x = 1; try { const q = localStorage.getItem(store()); if (q != null && STOPS.includes(+q)) x = +q; } catch (_) {} s = x; say(); },
    /* open for one choice, and back */
    peek(){ if (base == null) base = s < .25 ? 0 : near(s); to(1, { keep:false }); this.stay(7000); },
    stay(ms){ if (base == null) return; stop(); hold = setTimeout(() => A.busy() ? this.stay(1500) : this.back(), ms); },
    back(){ if (base == null) return; const b = base; stop(); to(b, { keep:false }); base = null; } };
}
