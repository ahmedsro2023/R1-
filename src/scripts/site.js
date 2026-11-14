// Site-wide behaviour: header state, menu, reveals, smooth scroll, page curtain, open status, lead forms.
import Lenis from 'lenis';
import { SITE } from '../data/site';

const html = document.documentElement;
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

/* ---------- smooth scroll ---------- */
let lenis = null;
if (!reduce) {
  lenis = new Lenis({ lerp: .1, smoothWheel: true });
  const raf = t => { lenis.raf(t); requestAnimationFrame(raf); };
  requestAnimationFrame(raf);
  window.__lenis = lenis;
}

/* ---------- pointer light ---------- */
if (matchMedia('(hover:hover) and (pointer:fine)').matches) addEventListener('pointermove', e => { document.body.style.setProperty('--mx', e.clientX + 'px'); document.body.style.setProperty('--my', e.clientY + 'px'); }, { passive: true });

/* ---------- header: scrolled / hide on scroll down ---------- */
let lastY = scrollY;
function onScroll() {
  const y = scrollY;
  html.classList.toggle('scrolled', y > 24);
  if (y > 320 && y > lastY + 4) html.classList.add('hide-hdr');
  else if (y < lastY - 4 || y < 320) html.classList.remove('hide-hdr');
  lastY = y;
}
addEventListener('scroll', onScroll, { passive: true }); onScroll();

/* ---------- open / closed now (Dubai time) ---------- */
function dubaiNow() { const d = new Date(); return new Date(d.getTime() + (d.getTimezoneOffset() + 240) * 60000); }
function updateStatus() {
  const d = dubaiNow(), mins = d.getHours() * 60 + d.getMinutes();
  const [oh, om] = SITE.hours.open.split(':').map(Number), [ch, cm] = SITE.hours.close.split(':').map(Number);
  const open = mins >= oh * 60 + om && mins < ch * 60 + cm;
  $$('#openStatus').forEach(el => {
    el.classList.toggle('open', open);
    el.querySelector('span').textContent = open ? `Open now · until ${SITE.hours.close}` : `Closed · opens ${SITE.hours.open}`;
  });
  $$('.open-line').forEach(el => el.textContent = open ? `Open now · until ${SITE.hours.close}` : `Closed now · opens ${SITE.hours.open}`);
}
updateStatus(); setInterval(updateStatus, 60000);

/* ---------- menu ---------- */
const menu = $('#menu'), btn = $('#menuBtn'), main = $('#main'), foot = $('footer');
let lastFocus = null;
function setMenu(open) {
  if (!menu) return;
  if (open) { lastFocus = document.activeElement; menu.hidden = false; requestAnimationFrame(() => html.classList.add('menu-open')); lenis && lenis.stop(); }
  else { html.classList.remove('menu-open'); lenis && lenis.start(); setTimeout(() => { if (!html.classList.contains('menu-open')) menu.hidden = true; }, 800); }
  btn.setAttribute('aria-expanded', String(open));
  [main, foot].forEach(el => el && (el.inert = open));
  document.body.style.overflow = open ? 'hidden' : '';
  if (open) setTimeout(() => menu.focus({ preventScroll: true }), 350);
  else lastFocus && lastFocus.focus && lastFocus.focus({ preventScroll: true });
}
btn && btn.addEventListener('click', () => setMenu(!html.classList.contains('menu-open')));
addEventListener('keydown', e => {
  if (!html.classList.contains('menu-open')) return;
  if (e.key === 'Escape') setMenu(false);
  if (e.key === 'Tab') { // keep focus inside menu + header button
    const f = [btn, ...$$('a,button', menu)].filter(el => el.offsetParent !== null);
    const i = f.indexOf(document.activeElement);
    if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); }
    else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); }
  }
});
// live preview panel follows the hovered item
$$('.m-nav li > a', menu).forEach(a => {
  const show = () => {
    $$('.m-nav li > a', menu).forEach(x => x.classList.toggle('cur', x === a));
    $$('.pv', menu).forEach(p => p.classList.toggle('on', p.dataset.pv === a.dataset.k));
  };
  a.addEventListener('mouseenter', show); a.addEventListener('focus', show);
});
// mark the current section
const path = location.pathname;
$$('.m-nav li > a', menu).forEach(a => {
  const h = a.getAttribute('href');
  if (h !== '/' && path.startsWith(h)) a.setAttribute('aria-current', 'page');
});

/* ---------- reveals ---------- */
const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px', threshold: .08 });
$$('.rv, .lines').forEach(el => io.observe(el));

/* ---------- page curtain between internal pages ---------- */
document.addEventListener('click', e => {
  const a = e.target.closest('a');
  if (!a || reduce || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
  const url = new URL(a.href, location.href);
  if (a.target === '_blank' || url.origin !== location.origin || a.hasAttribute('download')) return;
  if (url.pathname === location.pathname && url.hash) { // same-page anchor
    if (html.classList.contains('menu-open')) setMenu(false);
    if (lenis) { e.preventDefault(); lenis.scrollTo(url.hash, { offset: -80 }); }
    return;
  }
  e.preventDefault();
  $('.curtain').classList.add('out');
  setTimeout(() => { location.href = url.href; }, 560);
});
addEventListener('pageshow', ev => { if (ev.persisted) $('.curtain')?.classList.remove('out'); });

/* ---------- lead forms (contact, tuning, service enquiries) → /api/lead → Zoho CRM ---------- */
const UAE_MOBILE = /^(\+?971|0)?5\d{8}$/;
function utm() { const q = new URLSearchParams(location.search), o = {}; ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content', 'gclid', 'fbclid'].forEach(k => q.get(k) && (o[k] = q.get(k))); try { const s = JSON.parse(sessionStorage.getItem('r1utm') || '{}'); Object.assign(s, o); sessionStorage.setItem('r1utm', JSON.stringify(s)); return s; } catch (e) { return o; } }
utm();
export async function sendLead(payload) {
  const body = { ...payload, page: location.pathname, referrer: document.referrer || '', utm: utm() };
  const r = await fetch('/api/lead/', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || !j.ok) throw Object.assign(new Error(j.error || 'send failed'), { status: r.status });
  return j;
}
window.R1 = { sendLead, UAE_MOBILE, wa: SITE.whatsapp };

$$('form[data-lead]').forEach(form => {
  const done = form.parentElement.querySelector('.form-done');
  const bad = (name, msg) => { const f = form.elements[name]?.closest('.fld'); if (f) { f.classList.add('bad'); f.querySelector('.err').textContent = msg; } return 1; };
  form.addEventListener('input', e => { const f = e.target.closest('.fld'); if (f) { f.classList.remove('bad'); const er = f.querySelector('.err'); if (er) er.textContent = ''; } });
  form.addEventListener('submit', async e => {
    e.preventDefault();
    const d = Object.fromEntries(new FormData(form).entries());
    if (d.company_website) return; // honeypot
    let errs = 0;
    const phone = (d.phone || '').replace(/[\s-]/g, '');
    if ((d.name || '').trim().length < 2) errs += bad('name', 'Enter your name');
    if (!UAE_MOBILE.test(phone)) errs += bad('phone', 'Enter a UAE mobile, e.g. 050 123 4567');
    if (d.email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(d.email)) errs += bad('email', 'Check the email address');
    if (errs) { form.querySelector('.bad input, .bad select')?.focus(); return; }
    const submit = form.querySelector('[type=submit]'); const label = submit.textContent;
    submit.disabled = true; submit.textContent = 'Sending…';
    const summary = Object.entries(d).filter(([k, v]) => v && !['name', 'phone', 'email', 'company_website'].includes(k)).map(([k, v]) => `${k}: ${v}`).join('\n');
    const waText = `Hi R one, ${form.dataset.lead}.\nName: ${d.name}\nMobile: ${phone}${summary ? '\n' + summary : ''}`;
    const waUrl = `https://wa.me/${SITE.whatsapp}?text=${encodeURIComponent(waText)}`;
    try {
      await sendLead({ type: form.dataset.lead, name: d.name, phone, email: d.email || '', fields: d });
      form.hidden = true; if (done) { done.classList.add('on'); done.querySelector('[data-wa]')?.setAttribute('href', waUrl); done.focus?.(); }
    } catch (err) {
      // CRM not reachable: hand the same request to WhatsApp so it is never lost
      submit.disabled = false; submit.textContent = label;
      const note = form.querySelector('.fine.status') || Object.assign(document.createElement('p'), { className: 'fine status' });
      note.innerHTML = `We couldn't send that just now. <a href="${waUrl}" target="_blank" rel="noopener">Send it on WhatsApp instead</a> or call <a href="tel:${SITE.phone}">${SITE.phoneLabel}</a>.`;
      form.appendChild(note);
    }
  });
});
