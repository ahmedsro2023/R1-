/* R one Studio: the small rule language car.json is written in. No car names in here.
   Paths      {key} = the chosen value, {key.attr} = a field of the chosen option, {it.attr} = inside "each", |lower = lower case
   Values     a string with paths, a number, "@key" (the whole chosen option), or a list of { when, v } where the first match wins
   Conditions { key: value } | { key: [a, b] } | { key: { not: value } } | { key: { some: true } } | { any: [ …conditions ] }; keys may be paths (colour.metal) */
import { PRICES, WA, VAT } from '/studio/js/prices.js';
export { WA };
export const AED = v => 'AED ' + Math.round(v).toLocaleString('en-US');
const clone = o => JSON.parse(JSON.stringify(o));

export function rules(cfg){
  const pick = (S, k) => { const l = cfg.lists[k]; return l && !Array.isArray(S[k]) ? l.find(o => o.k === S[k]) : undefined; };
  const get = (S, path, it) => { const [a, b] = path.split('.'); if (a === 'it') return b ? it && it[b] : it; if (!b) return S[a]; const o = pick(S, a); return o ? o[b] : undefined; };
  const same = (v, w) => Array.isArray(w) ? w.includes(v) : v === w;
  const test = (S, c, it) => !c || Object.entries(c).every(([k, w]) => { if (k === 'any') return w.some(x => test(S, x, it)); const v = get(S, k, it);
    if (w && typeof w === 'object' && !Array.isArray(w)) return 'not' in w ? !same(v, w.not) : 'some' in w ? !!(v && v.length) === w.some : false; return same(v, w); });
  const fill = (S, t, it) => t.replace(/\{([\w.]+)(\|lower)?\}/g, (_, p, l) => { const v = get(S, p, it); return v == null ? '' : l ? String(v).toLowerCase() : String(v); });
  const value = (S, x, it) => { if (x && typeof x === 'object'){ if (Array.isArray(x)){ const r = x.find(r => test(S, r.when, it)); return r ? value(S, r.v, it) : null; }
      if (x.join) return x.join.filter(r => test(S, r.when, it)).map(r => value(S, r.v, it)).join(', ') || x.empty || ''; return x; }
    if (typeof x !== 'string') return x; if (x[0] === '@') return pick(S, x.slice(1)) || null; const m = x.match(/^\{([\w.]+)\}$/); if (m){ const v = get(S, m[1], it); return v === undefined ? null : v; } return fill(S, x, it); };
  /* an amount: a number, or a path into prices.js ("ppf.full") when the car uses the workshop list */
  const P = cfg.prices, scale = v => Math.round(v * P.multiply / P.roundTo) * P.roundTo;
  const amount = (S, x, it) => { let v = value(S, x, it); if (v == null || v === '') return null; if (typeof v === 'string') v = v.split('.').reduce((o, k) => o == null ? o : o[k], PRICES); return typeof v === 'number' ? scale(v) : null; };
  const optionPrice = o => o && o.price != null ? amount({}, o.price) : null;
  const each = (S, l) => l.each ? (S[l.each] || []).map(k => cfg.lists[l.each].find(o => o.k === k)).filter(o => o && !(l.skip && o[l.skip])) : [undefined];

  function quote(S){
    const svc = cfg.service && S.mode !== 'mods' ? cfg.service.filter(s => test(S, s.when)).map(s => fill(S, s.text)) : [];
    const L = S.mode === 'service' ? [] : cfg.lines.flatMap(l => test(S, l.when) ? each(S, l).map(it => ({ text:fill(S, l.text, it), price:amount(S, l.price, it), opt:l.opt, cat:l.cat || l.opt, ask:l.ask })) : []);
    const sub = L.reduce((a, l) => a + (l.price || 0), 0), vat = P.vat ? Math.round(sub * VAT) : 0;
    return { L, svc, sub, vat, total:sub + vat, tbc:L.filter(l => l.price == null).length + svc.length };
  }
  function totals(S){ const Q = quote(S);
    if (!P.vat) return { Q, label:'Guide total', value:AED(Q.total), send:'Send to R one' };
    return { Q, label:S.mode === 'service' ? 'Service' : (S.mode === 'both' ? 'Upgrades · service on booking' : 'Estimated total incl. VAT') + (Q.tbc ? ` · ${Q.tbc} to confirm` : ''),
      value:S.mode === 'service' ? 'On booking' : !Q.sub && Q.tbc ? 'To confirm' : AED(Q.total), send:S.mode === 'service' ? 'Book service' : 'Send to R one' }; }
  function message(S){ const { L, svc, sub, vat, total } = quote(S), M = cfg.message;
    if (M.style === 'guide') return `${M.hello}\n` + (L.length ? L.map(l => `- ${l.text}${l.price ? ' (' + AED(l.price) + ')' : ''}`).join('\n') : '- ' + M.none) + `\nGuide total ${AED(total)}`;
    return [M.hello, ...(cfg.visit ? [`Visit: ${cfg.visit[S.mode]}`] : []), ...svc.map(s => `• ${s} (to confirm)`), ...L.map(l => `• ${l.text} (${l.price == null ? (l.ask || 'To confirm').toLowerCase() : 'from ' + AED(l.price)})`),
      ...(L.some(l => l.price != null) ? [`Estimate: ${AED(sub)} + VAT ${AED(vat)} = ${AED(total)}`] : []), ...(svc.length || L.some(l => l.price == null && !l.ask) ? ['Items marked "to confirm" are priced after R one checks the car.'] : [])].join('\n'); }
  const whatsapp = t => `https://wa.me/${WA}?text=${encodeURIComponent(t)}`;
  const look = (S, m) => { const o = {}; for (const k in m) o[k] = value(S, m[k]); return o; };

  /* the choice itself, with everything that follows from it. Picking what is already picked goes back to the factory choice */
  function choose(S, group, o){
    const N = clone(S), k = group.key, def = cfg.state[k];
    if (group.type === 'multi'){ N[k] = S[k].includes(o.k) ? S[k].filter(x => x !== o.k) : [...S[k], o.k]; return N; }
    if (group.type === 'look'){ if (lookOn(S, o)) Object.keys(o.set).forEach(x => { N[x] = clone(cfg.state[x]); }); else Object.assign(N, clone(o.set)); return N; }
    if (S[k] === o.k && !(group.set && Object.entries(group.set).some(([x, r]) => S[x] === r.from))){ if (o.k === def || def === undefined || ['method', 'm', 'iview', 'cfin', 'wjob'].includes(k)) return S; o = cfg.lists[k].find(x => x.k === def) || o; }
    N[k] = o.k; Object.assign(N, clone(o.set || {})); for (const x in group.set || {}) if (N[x] === group.set[x].from) N[x] = group.set[x].to; return N; }
  const lookOn = (S, o) => Object.entries(o.set).every(([a, b]) => S[a] === b);

  /* the build in the address: old and new links carry the same base64 block; cars that had plain keys (?c=red) keep reading them */
  const pack = S => { const o = {}; cfg.share.forEach(k => o[k] = S[k]); return btoa(unescape(encodeURIComponent(JSON.stringify(o)))).replace(/=+$/, ''); };
  const known = (k, v) => { const l = cfg.lists[k]; if (Array.isArray(cfg.state[k])) return Array.isArray(v) && v.every(x => l.some(o => o.k === x)); return !l || l.some(o => o.k === v); };
  function unpack(q){ let o = {}, any = false; const S = clone(cfg.state);
    if (q.get('b')) { try { o = JSON.parse(decodeURIComponent(escape(atob(q.get('b').replace(/ /g, '+'))))); } catch (_) {} } else cfg.share.forEach(k => { if (q.get(k) != null) o[k] = q.get(k); });
    cfg.share.forEach(k => { if (o[k] === undefined) return; let v = o[k]; if (!known(k, v)) v = ((cfg.aliases || {})[k] || {})[v]; if (v === undefined || !known(k, v)) return; S[k] = v; any = true; });
    const m = o.mode || q.get('mode'); S.mode = cfg.service && ['service', 'mods', 'both'].includes(m) ? m : cfg.state.mode; return { S, any }; }
  return { pick, get, test, fill, value, amount, optionPrice, each, quote, totals, message, whatsapp, look, choose, lookOn, pack, unpack, fresh:() => clone(cfg.state) };
}
