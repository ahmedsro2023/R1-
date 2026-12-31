/* R one studios — v3 shell shared by both studio pages: the Cards / Half circle switch, the view pill, the tools capsule, the half-circle dial and the geometry
   the pages size their car from (qa/creative/BRIEF.md §3–4). Each page hands over an adapter (V3.use) that speaks for its own data; nothing here knows prices or cars. */
(function(){
  const D = document, H = D.documentElement, $ = s => D.querySelector(s), LS = k => { try { return localStorage.getItem(k); } catch (_) { return null; } };
  const I = p => `<svg viewBox="0 0 24 24" aria-hidden="true">${p}</svg>`;
  const ICON = {
    prev:I('<path d="m14.5 6-6 6 6 6"/>'), next:I('<path d="m9.5 6 6 6-6 6"/>'), arrow:'<svg class="arr" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h13.5M13 6.5l5.5 5.5-5.5 5.5"/></svg>',
    spin:I('<path d="M3.5 12c0-2.2 3.8-4 8.5-4s8.5 1.8 8.5 4-3.8 4-8.5 4c-1.1 0-2.2-.1-3.2-.3"/><path d="m10.8 13.3-2 2.4 2.6 1.6"/>'),
    cards:I('<rect x="3.5" y="6" width="7.5" height="12" rx="2"/><rect x="13" y="6" width="7.5" height="12" rx="2"/>'), arc:I('<path d="M3.5 8a8.5 8.5 0 0 0 17 0"/><path d="M7.5 8a4.5 4.5 0 0 0 9 0"/>'), x:I('<path d="M6 6l12 12M18 6 6 18"/>'),
    perf:I('<path d="M4.5 16.5a8 8 0 1 1 15 0"/><path d="m12 13.5 3.6-4.2"/><circle cx="12" cy="14" r="1.3"/>'),
    paint:I('<path d="M12 3.8c3 3.6 5.2 6.3 5.2 9a5.2 5.2 0 0 1-10.4 0c0-2.7 2.2-5.4 5.2-9Z"/><path d="M9.3 13.3a2.7 2.7 0 0 0 2.2 2.6"/>'),
    wheels:I('<circle cx="12" cy="12" r="8.2"/><circle cx="12" cy="12" r="2.1"/><path d="M12 3.8v6.1M12 14.1v6.1M4.9 7.9l5.3 3M13.8 13.1l5.3 3M4.9 16.1l5.3-3M13.8 10.9l5.3-3"/>'),
    trim:I('<rect x="3.8" y="7" width="16.4" height="10" rx="3"/><path d="M8 7v10M12 7v10M16 7v10"/>'),
    calipers:I('<circle cx="12" cy="12" r="8.2"/><circle cx="12" cy="12" r="3"/><path d="M17.8 6.2a8.2 8.2 0 0 1 2.3 7.3l-3.7-.8a4.5 4.5 0 0 0-1.2-3.9Z" fill="currentColor" stroke="none" opacity=".9"/>'),
    exhaust:I('<circle cx="8" cy="13" r="3.6"/><circle cx="16.5" cy="13" r="3.6"/><path d="M8 9.4h8.5M3.500 6.500h3M3.500 19.500h3"/>'),
    protect:I('<path d="M12 3.5 5 6.200v5.300c0 4.300 2.900 7.300 7 9 4.100-1.700 7-4.700 7-9V6.200Z"/><path d="m9 12 2.200 2.200L15.200 10"/>'),
    interior:I('<path d="M8.5 3.8c-1.100 0-1.800.9-1.600 2l1.400 7.700h6.900"/><path d="M8.300 13.500 9 18.200h8.200c1.100 0 1.900-1 1.700-2-.3-1.600-1.600-2.700-3.200-2.700"/><path d="M10 18.200v2M16 18.200v2"/>'),
    service:I('<path d="M14.500 6.200a4 4 0 0 0-5.300 5.300L4.300 16.400a1.600 1.600 0 0 0 2.300 2.300l4.900-4.900a4 4 0 0 0 5.300-5.300l-2.500 2.500-2.200-.6-.6-2.200Z"/>'),
    fluids:I('<path d="M12 4c2.800 3.400 4.800 5.900 4.800 8.400a4.800 4.800 0 0 1-9.600 0C7.200 9.900 9.200 7.400 12 4Z"/><path d="M5 20h14"/>'),
    build:I('<path d="M7 4.500h10a1.500 1.500 0 0 1 1.500 1.500v12a1.500 1.500 0 0 1-1.500 1.500H7A1.500 1.500 0 0 1 5.500 18V6A1.500 1.500 0 0 1 7 4.500Z"/><path d="M8.500 9h7M8.500 12.500h7M8.500 16h4"/>'),
    method:I('<path d="m12 4 8 4-8 4-8-4Z"/><path d="m4 12 8 4 8-4M4 16l8 4 8-4"/>'),
    specs:I('<circle cx="12" cy="12" r="8.200"/><path d="M12 11v5.500M12 7.800v.2"/>') };
  const V3 = window.V3 = { ICON, menu:LS('r1menu') === 'arc' ? 'arc' : 'cards', A:null, sheet:null, _g:{}, listeners:[] };
  H.classList.add('v3'); H.dataset.menu = V3.menu;
  if (new URLSearchParams(location.search).get('safe')) H.dataset.safe = '1';
  const phone = () => innerWidth <= 820;
  /* the geometry every page sizes its car from: canvas width (sw), the tyre line (ground) and the centre, in CSS px */
  V3.geom = function(frac){
    const vw = innerWidth, vh = innerHeight, ph = phone(), arc = V3.menu === 'arc';
    const ground = ph ? vh * (arc ? .485 : .385) : vh <= 640 ? vh * .54 : vh - (arc ? 352 : 340), top = ph ? (arc ? 60 : 104) : vh <= 640 ? 64 : 90, side = ph ? 0 : 300;
    let sw = Math.min((vw - side) / 1.02, (ground - top) / .447);
    if (ph) sw = Math.min(.92 * vw / Math.max(frac || 1.02, 1.02 / 1.55), (ground - top) / .447);
    H.style.setProperty('--ground', ground.toFixed(1) + 'px'); H.style.setProperty('--ds', Math.min(1, vh / 760).toFixed(3)); return { sw:Math.max(180, sw), ground, cx:vw / 2, phone:ph };
  };
  V3.setMenu = function(m){ m = m === 'arc' ? 'arc' : 'cards'; if (V3.menu === m) return; V3.menu = m; H.dataset.menu = m; try { localStorage.setItem('r1menu', m); } catch (_) {}
    closeSheet(); syncSwitch(); V3.listeners.forEach(f => f(m)); V3.refresh(); dispatchEvent(new Event('resize')); H.classList.remove('v3swap'); void H.offsetWidth; H.classList.add('v3swap'); };
  V3.onMenu = f => V3.listeners.push(f);

  /* ---- top bar: menu switch, one theme button, modes beside the logo ---- */
  const right = $('.gright'), sw = D.createElement('div'); sw.className = 'mswitch g-glass'; sw.setAttribute('role', 'group'); sw.setAttribute('aria-label', 'Menu');
  sw.innerHTML = `<button type="button" data-m="cards" aria-label="Cards menu">${ICON.cards}<span>Cards</span></button><button type="button" data-m="arc" aria-label="Half circle menu">${ICON.arc}<span>Half circle</span></button>`;
  right.insertBefore(sw, right.firstChild); sw.onclick = e => { const b = e.target.closest('button'); if (b) V3.setMenu(b.dataset.m); };
  function syncSwitch(){ sw.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.m === V3.menu))); } syncSwitch();
  { const th = right.querySelector('.gseg.ic'), bk = right.querySelector('.gpill'); if (th && bk) right.appendChild(th);
    const modes = $('.ghead .modes'); if (modes) $('.gleft').appendChild(modes); }
  { const names = { light:'Switch to the light studio', dark:'Switch to the dark studio' }; D.querySelectorAll('[data-theme-set]').forEach(b => { const n = names[b.dataset.themeSet]; b.setAttribute('aria-label', n); b.title = n; }); }
  /* ---- name, total, send ---- */
  { const h1 = $('.gname h1'); if (h1) { const t = h1.textContent.trim(), m = t.match(/^(.*?)\s+(G 63|Cullinan)$/); if (m) h1.innerHTML = `<span>${m[1]}</span><b>${m[2]}</b>`; } const sm = $('.gname small'); if (sm) sm.textContent = 'Customisation';
    const send = $('#send'); if (send) send.insertAdjacentHTML('beforeend', ICON.arrow);
    const tot = $('.gtot b'); if (tot) { const fix = () => { const t = tot.textContent; if (tot.querySelector('.cur') || !/^AED\s/.test(t)) return; tot.innerHTML = `<span class="cur">AED</span> ${t.replace(/^AED\s*/, '')}`; }; new MutationObserver(fix).observe(tot, { childList:true, characterData:true, subtree:true }); fix(); } }
  /* ---- stage dressing ---- */
  D.body.insertAdjacentHTML('afterbegin', '<div class="v3veil"></div><div class="v3grain"></div>');
  /* ---- view pill: ‹ angle + ticks › | 360°, driven by the page's own view buttons ---- */
  const dots = $('.gdots'), dock = D.createElement('div'); dock.className = 'vdock';
  dock.innerHTML = `<button type="button" class="ic" data-d="-1" aria-label="Previous view">${ICON.prev}</button><div class="lbl"><strong></strong><span class="ticks"></span></div><button type="button" class="ic" data-d="1" aria-label="Next view">${ICON.next}</button><i class="sep"></i><button type="button" class="pill" data-spin aria-label="Turn the car all the way round">${ICON.spin}<span>360°</span></button>`;
  { const head = $('.ghead'), tot = head.querySelector('.gtot'); head.insertBefore(dock, tot); }
  const vbtns = () => [...dots.querySelectorAll('button')], vOn = b => b.classList.contains('on') || b.getAttribute('aria-pressed') === 'true';
  function syncDock(){ const bs = vbtns(), lab = dots.querySelector('.glab'), i = bs.findIndex(vOn); dock.querySelector('strong').textContent = lab ? lab.textContent : '';
    const tk = dock.querySelector('.ticks'); if (tk.children.length !== bs.length) tk.innerHTML = bs.map(() => '<i></i>').join(''); [...tk.children].forEach((t, j) => t.classList.toggle('on', j === i)); }
  new MutationObserver(syncDock).observe(dots, { subtree:true, childList:true, attributes:true, characterData:true, attributeFilter:['class', 'aria-pressed'] }); syncDock();
  dock.onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.spin !== undefined) { V3.A && V3.A.spin && V3.A.spin(); return; }
    if (V3.A && V3.A.step) { V3.A.step(+b.dataset.d); return; } const bs = vbtns(); let i = bs.findIndex(vOn); if (i < 0) i = b.dataset.d > 0 ? -1 : 0; bs[(i + +b.dataset.d + bs.length) % bs.length].click(); };
  /* ---- cards: icon beads, a close button for the sheet, the phone's page count ---- */
  const cards = $('#cards'), count = D.createElement('div'); count.className = 'v3count'; $('.gcw').appendChild(count);
  /* a card shows one group of its controls at a time (its small labels become tabs), so nothing is ever cut at the card's foot; opened as a sheet it shows them all */
  V3.tabs = {};
  V3.tabify = function(body, d){ if (!body || body.querySelector(':scope > .gtabs')) return; let host = body; if (!body.querySelector(':scope > .glbl')) { const w = [...body.children].find(k => k.querySelectorAll(':scope > .glbl').length > 1); if (!w) return; host = w; }
    const labs = [...host.querySelectorAll(':scope > .glbl')], first = host.firstElementChild, hasLead = first && !first.classList.contains('glbl') && !first.classList.contains('gnote'); if (labs.length + (hasLead ? 1 : 0) < 2) return;
    const kids = [...host.children], secs = []; let cur = null; const lead = [];
    if (hasLead){ const l = D.createElement('div'); l.className = 'glbl'; l.textContent = ({ wheels:'Design', exhaust:'Tips' })[d] || 'Main'; host.insertBefore(l, first); kids.unshift(l); }
    kids.forEach(k => { if (k.classList.contains('glbl')) { cur = { lab:k, el:D.createElement('div') }; cur.el.className = 'gsec'; secs.push(cur); } else if (cur) cur.items = (cur.items || []).concat(k); else lead.push(k); });
    const bar = D.createElement('div'); bar.className = 'gtabs'; bar.setAttribute('role', 'tablist'); const on = Math.min(V3.tabs[d] || 0, secs.length - 1);
    secs.forEach((s, i) => { const name = (s.lab.childNodes[0] ? s.lab.childNodes[0].textContent : s.lab.textContent).trim(); bar.insertAdjacentHTML('beforeend', `<button type="button" role="tab" data-tab="${i}" aria-selected="${i === on}">${esc0(name)}</button>`);
      host.insertBefore(s.el, s.lab); s.el.appendChild(s.lab); (s.items || []).forEach(k => s.el.appendChild(k)); s.el.dataset.on = String(i === on); });
    body.insertBefore(bar, body.firstChild); };
  const esc0 = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
  D.addEventListener('click', e => { const t = e.target.closest('.gtabs [data-tab]'); if (!t) return; const body = t.closest('.gbody'), c = t.closest('.gcard'), i = +t.dataset.tab; V3.tabs[c.dataset.d] = i;
    body.querySelectorAll(':scope > .gtabs [data-tab]').forEach(b => b.setAttribute('aria-selected', String(+b.dataset.tab === i))); body.querySelectorAll('.gsec').forEach((s, j) => s.dataset.on = String(j === i)); });
  function dress(){ cards.querySelectorAll('.gcard').forEach(c => { V3.tabify(c.querySelector('.gbody'), c.dataset.d); const h = c.querySelector('header'); if (!h || h.querySelector('.bub')) return;
      h.insertAdjacentHTML('afterbegin', `<span class="bub">${ICON[c.dataset.d] || ICON.build}</span>`); h.insertAdjacentHTML('beforeend', `<button type="button" class="shx" aria-label="Close">${ICON.x}</button>`); }); pageCount(); }
  function pageCount(){ const cs = [...cards.querySelectorAll('.gcard')]; if (!cs.length) return; const mid = cards.scrollLeft + cards.clientWidth / 2; let best = 0, bd = 1e9; cs.forEach((c, i) => { const d = Math.abs(c.offsetLeft + c.offsetWidth / 2 - mid); if (d < bd) { bd = d; best = i; } });
    if (cards.scrollLeft <= 8) best = 0; count.textContent = `${best + 1} / ${cs.length}`; }
  new MutationObserver(dress).observe(cards, { childList:true }); dress(); cards.addEventListener('scroll', pageCount, { passive:true });
  cards.addEventListener('click', e => { if (e.target.closest('.shx')) { e.stopPropagation(); closeSheet(); } }, true);
  function closeSheet(){ cards.querySelectorAll('.gcard.sheet').forEach(c => c.classList.remove('sheet')); V3.sheet = null; }
  function openSheet(k){ closeSheet(); const c = cards.querySelector(`.gcard[data-d="${k}"]`); if (c) { c.classList.add('sheet'); V3.sheet = k; } }
  V3.openSheet = openSheet; V3.closeSheet = closeSheet;
  D.addEventListener('keydown', e => { if (e.key === 'Escape') closeSheet(); });
  D.addEventListener('pointerdown', e => { if (V3.sheet && !e.target.closest('.gcard.sheet, .dial, .gtoast')) closeSheet(); });

  /* ---- the half circle ---- */
  const dial = D.createElement('div'); dial.className = 'dial'; dial.innerHTML = '<div class="disc"></div><div class="ring rc"></div><div class="ring o1"></div><div class="mid"></div>'; $('.ui').appendChild(dial);
  const esc = s => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
  const arcPos = (i, n, a0, a1, r) => { const a = (n === 1 ? 90 : a0 + (a1 - a0) * i / (n - 1)) * Math.PI / 180; return [-r * Math.cos(a), r * Math.sin(a)]; };
  let lastKey = '', lastSig = '';
  V3.refresh = function(){
    const A = V3.A; if (!A || V3.menu !== 'arc') return; const cs = getComputedStyle(dial), rc = parseFloat(cs.getPropertyValue('--rc')), r1 = parseFloat(cs.getPropertyValue('--r1'));
    const cats = A.cats(), act = A.active(), ring = dial.querySelector('.rc');
    const csig = cats.map(c => c.k).join() + '|' + rc; if (ring.dataset.sig !== csig){ ring.dataset.sig = csig; ring.innerHTML = cats.map((c, i) => { const [x, y] = arcPos(i, cats.length, 9, 171, rc), side = x < -70 ? 'l' : x > 70 ? 'r' : 'b';
      return `<button type="button" class="cat${c.k === act ? ' on' : ''}" data-k="${c.k}" data-side="${side}" style="left:${x.toFixed(1)}px;top:${y.toFixed(1)}px" aria-label="${esc(c.name)}" aria-pressed="${c.k === act}"><span class="bub">${ICON[c.k] || ICON.build}</span><span>${esc(c.name)}</span></button>`; }).join(''); }
    else ring.querySelectorAll('.cat').forEach(b => { const on = b.dataset.k === act; b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); });
    const d = A.detail(act) || {}, opts = d.opts || [], o1 = dial.querySelector('.o1'), text = opts.some(o => !o.hex && !o.img || o.text);
    const sig = act + '|' + (d.group || 0) + '|' + opts.map(o => o.k + (o.on ? '*' : '')).join(',');
    const draw = () => { const n = opts.length, span = text ? Math.min(72, 18 * n) : n < 4 ? 10 * (n - 1) : Math.max(60, Math.min(74, 7.5 * n)), a0 = 90 - span, a1 = 90 + span;
      o1.innerHTML = opts.map((o, i) => { const [x, y] = arcPos(i, n, a0, a1, text ? r1 - (i % 2 && n > 6 ? 34 : 0) : r1), st = `left:${x.toFixed(1)}px;top:${y.toFixed(1)}px`, on = o.on ? ' on' : '', al = `aria-label="${esc(o.label)}" aria-pressed="${!!o.on}" title="${esc(o.label)}" data-o="${esc(o.k)}"`;
        if (o.img && !o.text) return `<button type="button" class="ph${on}" style="${st};background-image:url(${o.img})" ${al}></button>`;
        if (o.hex && !o.text) return `<button type="button" class="sw${o.metal ? ' m' : ''}${on}" style="${st};--c:${o.hex}" ${al}></button>`;
        return `<button type="button" class="tp${on}" style="${st}" ${al}>${o.hex ? `<i style="--c:${o.hex}"></i>` : ''}${esc(o.short || o.label)}</button>`; }).join(''); };
    if (lastKey && lastKey !== act + '|' + (d.group || 0) && !matchMedia('(prefers-reduced-motion:reduce)').matches) { o1.classList.add('out'); setTimeout(() => { draw(); o1.classList.remove('out'); }, 200); } else if (sig !== lastSig) draw();
    lastKey = act + '|' + (d.group || 0); lastSig = sig;
    dial.querySelector('.mid').innerHTML = `<small>${esc(d.eyebrow || '')}</small><strong class="cname">${esc(d.title || '')}</strong><span>${esc(d.sub || '')}</span>` +
      `<div class="mrow">` + (d.groups ? `<div class="seg">${d.groups.map((g, i) => `<button type="button" data-g="${i}" class="${i === (d.group || 0) ? 'on' : ''}">${esc(g)}</button>`).join('')}</div>` : '') +
      (d.more !== false ? `<button type="button" class="morebtn${d.groups ? ' ic' : ''}" data-more aria-label="All options for ${esc(d.eyebrow || '')}" title="All options">${d.groups ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 12h.01M12 12h.01M18 12h.01"/></svg>' : (opts.length ? 'All options' : 'Open')}</button>` : '') + `</div>`;
  };
  dial.addEventListener('click', e => { const A = V3.A; if (!A) return; const c = e.target.closest('.cat'), o = e.target.closest('[data-o]'), g = e.target.closest('[data-g]'), m = e.target.closest('[data-more]');
    if (c) { closeSheet(); A.activate(c.dataset.k); V3.refresh(); const d = A.detail(c.dataset.k); if (!d || !(d.opts || []).length) openSheet(c.dataset.k); }      // a section with no short list (your build, service…) opens as its card over the dial
    else if (o) { A.pick(A.active(), o.dataset.o); V3.refresh(); }
    else if (g) { A.setGroup(A.active(), +g.dataset.g); V3.refresh(); }
    else if (m) openSheet(A.active()); });
  dial.addEventListener('pointerover', e => { const o = e.target.closest('[data-o]'); if (o && o.title) { const n = dial.querySelector('.cname'); if (n) { n.dataset.keep = n.dataset.keep || n.textContent; n.textContent = o.title; } } });
  dial.addEventListener('pointerout', e => { if (e.target.closest('[data-o]')) { const n = dial.querySelector('.cname'); if (n && n.dataset.keep) { n.textContent = n.dataset.keep; delete n.dataset.keep; } } });
  V3.use = function(A){ V3.A = A; V3.refresh(); };
  addEventListener('resize', () => { lastSig = ''; V3.refresh(); });
  V3.onMenu(() => { const r = dial.querySelector('.rc'); r.dataset.sig = ''; lastSig = ''; });
})();
