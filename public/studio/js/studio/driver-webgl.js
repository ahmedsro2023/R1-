/* Paint method "webgl": one black car, photographed gloss and matte, recoloured in a shader; wheels, trim and tips are photographs of the same car laid over that part only.
   maps: R = gloss shading (square root), G = paint mask, B = matte shading. flop: how far a place turns towards the light. All made by scripts/paint-maps.py.
   Solid colour = reflections + colour x shading, in linear light. Metallic: the same colour goes deep where the body turns away from the light and bright where it faces it, with a fine flake in the bright part only. */
import { Pictures, M, tpl, nn, toLin, program, texture } from './loader.js';
const UNITS = ['tG','tM','tMap','tW','tWM','tCr','tTM','tSt','tGl','tE','tEM','tFl'], NONE = [-1, -1, -1, 0];
const FS = `precision highp float;varying vec2 uv;uniform sampler2D ${UNITS.join(',')};uniform vec3 col,cal,la,lb;uniform vec4 wt,ex;uniform float own,met,fin,dmax,tn,glOn,trOn,stOn,pick;
const vec3 LW=vec3(.2126,.7152,.0722);vec3 L(vec3 c){return pow(c,vec3(2.2));}
vec3 tint(vec3 W,vec4 t){return mix(W*t.rgb,W,smoothstep(.3,.95,dot(W,LW))*t.a);}
/* the caliper was photographed in red: exactly the red in a pixel is taken out and the same amount of the new colour put in, so no red edge can stay. Its red glow on the rim beside it (k = 0) only goes neutral */
vec3 caliper(vec3 W,float k){if(cal.r<0.)return W;float e=max(0.,W.r-max(W.g,W.b)),q=e/(W.r+.003),s=mix(smoothstep(.06,.3,q)*(own>.45?0.:1.),own>.5?smoothstep(.5,.72,q):smoothstep(.2,.45,q),k);return W-vec3(e*s,0.,0.)+(cal+.012)*min(1.2,pow(e*s/.13,.75))*k;}
float grain(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*7.13);}
vec3 body(float D){if(met<.5)return col*D;float f0=texture2D(tFl,uv).r,f=mix(f0,.14,step(.1,own)*fin*.65)*mix(1.,.72,fin),l=dot(col,LW),n=grain(floor(uv*vec2(1920.,1080.))+7.)-.5;
 vec3 c=col*D*mix(.60,2.05,f)+mix(col,vec3(1.),.4)*D*f*f*(.03+.16*l);return c*(1.+n*(.03+.15*f));}
vec3 roll(vec3 c){return mix(c,1.-.28*exp(-(c-.72)/.28),step(.72,c));}
void main(){vec3 G=L(texture2D(tG,uv).rgb),M=L(texture2D(tM,uv).rgb),mp=texture2D(tMap,uv).rgb;float Dg=mp.r*mp.r*dmax,Dm=mp.b*mp.b*dmax,m=mp.g;
 vec4 wm=texture2D(tWM,uv);vec3 W=caliper(L(texture2D(tW,uv).rgb),smoothstep(.15,.5,wm.g));float a=wm.r,cm=0.;
 if(wt.r>=0.){float rim=min(1.,wm.b/max(a,.001)),rf=clamp(1.-rim-wm.g/max(a,.001),0.,1.);W=mix(W,tint(W,wt),rim);W*=mix(1.,.35+.65*min(1.,dot(wt.rgb,LW)*1.6),rf);}
 G=mix(G,W,a);M=mix(M,W,a*(1.-m));cm=wm.g*a;
 vec3 C=L(texture2D(tCr,uv).rgb),Cs=L(texture2D(tSt,uv).rgb),tm=texture2D(tTM,uv).rgb;float kt=tm.r*trOn,ks=tm.g*stOn;
 G=mix(G,C,kt);M=mix(M,C,kt);G=mix(G,Cs,ks);M=mix(M,Cs,ks);m*=1.-clamp(kt+ks,0.,1.);
 vec4 em=texture2D(tEM,uv);vec3 E=L(texture2D(tE,uv).rgb);E=mix(E,tint(E,ex),em.g*step(0.,ex.r));G=mix(G,E,em.r);M=mix(M,E,em.r*(1.-m));
 float D=mix(Dg,Dm,fin);vec3 b=mix(G,M,fin*m),o=b+body(D)*mix(la,lb,smoothstep(.15,.9,uv.y))*m;o=mix(o,roll(o),m);
 float wn=smoothstep(.08,.45,tm.b)*(1.-a),ws=1.-smoothstep(.6,.9,tm.b),t2=tn*(1.-ws);
 vec3 Cg=mix(o,L(texture2D(tGl,uv).rgb),glOn);float t3=min(1.,t2/.8);Cg=mix(Cg,min(Cg,o*1.15+.002),t3);float cl=dot(Cg,LW);vec3 gt=Cg*mix(1.,.07+.75*smoothstep(.3,.8,cl),t3);o=mix(o,gt,wn);
 if(pick>.5){float id=cm>.5?1.:a>.5?2.:em.r>.5?3.:(tm.r+tm.g)>.5?4.:wn>.5?5.:m>.4?6.:0.;gl_FragColor=vec4(id/255.,0.,0.,1.);return;}
 gl_FragColor=vec4(pow(clamp(o,0.,1.),vec3(1./2.2)),1.);}`;
export function createDriver(cfg){
  const pics = new Pictures(cfg.assets, cfg.version), cv = document.createElement('canvas'), gl = cv.getContext('webgl', { premultipliedAlpha:false, antialias:false, preserveDrawingBuffer:true }); if (!gl) return null;
  const U = {}, tex = new Map(); let dead = false, lost = false, blank;
  const init = () => { const pr = program(gl, FS); [...UNITS, 'col','cal','la','lb','wt','ex','own','fin','met','dmax','tn','glOn','trOn','stOn','pick'].forEach(n => U[n] = gl.getUniformLocation(pr, n)); UNITS.forEach((n, i) => gl.uniform1i(U[n], i)); blank = texture(gl, null); tex.clear(); }; init();
  cv.addEventListener('webglcontextlost', e => { e.preventDefault(); lost = true; tex.clear(); }); cv.addEventListener('webglcontextrestored', () => { lost = false; init(); if (!dead) driver.onrestore && driver.onrestore(); });
  const sets = new Map();      // what each view needs for the last look it was loaded with
  const list = (v, K) => { const f = v.files, o = { m:v.hi ? '' : M, nn:v.nn }, n = {}; const put = (k, t, x) => { if (t) n[k] = tpl(t, { ...o, ...x }); };
    put('base', f.base); put('maps', f.maps); if (K.metal) put('flop', f.flop); if (K.finish > 0) put('matte', f.matte); if (f.glass) put('glass', f.glass); put('trimMask', f.trimMask);
    if (K.wheel){ put('wheel', f.wheel, { n:K.wheel }); put('wheelMask', f.wheelMask, { n:K.wheel }); } else if (K.caliper) put('wheelMask', f.factoryMask);
    if (K.trim) put('trim', f.trim, { src:K.trim }); if (K.step) put('step', f.trim, { src:K.step }); if (K.tips && f.tips){ put('tips', f.tips, { n:K.tips }); put('tipsMask', f.tipsMask, { n:K.tips }); } else if (K.tipFinish && f.tipsFactoryMask) put('tipsMask', f.tipsFactoryMask); return n; };
  const driver = { kind:'webgl', canvas:cv,
    async load(v, K){ const n = list(v, K), cut = { cut:v.files.cut && tpl(v.files.cut, { m:v.hi ? '' : M, nn:v.nn }), glass:v.files.cutGlass && tpl(v.files.cutGlass, { m:v.hi ? '' : M, nn:v.nn }) }, imgs = {};
      await Promise.all([...Object.entries(n).map(([k, f]) => pics.get(f).then(i => { imgs[k] = i; })), cut.cut && pics.get(cut.cut), cut.glass && pics.get(cut.glass)]); if (dead) return; const key = JSON.stringify([v.k, n]); sets.delete(key); sets.set(key, { n, imgs, cut }); if (sets.size > 14) sets.delete(sets.keys().next().value); },
    paint(v, K){ const s = sets.get(JSON.stringify([v.k, list(v, K)])); if (!s || lost) return null; const { n, imgs } = s, T = k => { if (!n[k]) return null; let t = tex.get(n[k]); if (!t){ gl.activeTexture(gl.TEXTURE0); t = texture(gl, imgs[k]); tex.set(n[k], t); } else { tex.delete(n[k]); tex.set(n[k], t); } return t; };
      const t = {}; Object.keys(n).forEach(k => t[k] = T(k)); const bind = (u, x) => { gl.activeTexture(gl.TEXTURE0 + UNITS.indexOf(u)); gl.bindTexture(gl.TEXTURE_2D, x || blank); };
      const w = imgs.base.naturalWidth, h = imgs.base.naturalHeight; if (cv.width !== w || cv.height !== h){ cv.width = w; cv.height = h; } gl.viewport(0, 0, w, h);
      bind('tG', t.base); bind('tM', t.matte || t.base); bind('tMap', t.maps); bind('tFl', t.flop); bind('tW', t.wheel || t.base); bind('tWM', t.wheelMask); bind('tCr', t.trim || t.base); bind('tSt', t.step || t.base); bind('tTM', t.trimMask); bind('tGl', t.glass || t.base); bind('tE', t.tips || t.base); bind('tEM', t.tipsMask);
      const metal = o => { if (!o || !o.t) return NONE; if (!v.light) return [...o.t, o.g]; const l = Math.max(...o.t), c = o.t.map(x => l * (x / l) ** 1.35); return [...c, o.g]; };      // against orange sand a bronze wheel looks grey: its colour is a little deeper there
      gl.uniform3fv(U.col, K.colour ? toLin(K.colour) : [0, 0, 0]); gl.uniform3fv(U.cal, K.caliper ? toLin(K.caliper) : [-1, -1, -1]); gl.uniform4fv(U.wt, metal(K.wheelFinish)); gl.uniform4fv(U.ex, metal(K.tipFinish));
      const lt = v.light || [[1, 1, 1], [1, 1, 1]]; gl.uniform3fv(U.la, lt[0]); gl.uniform3fv(U.lb, lt[1]); gl.uniform1f(U.own, v.light ? t.wheel ? .4 : 1 : 0);      // .4: a new wheel in a photographed scene, its caliper is the studio's
       gl.uniform1f(U.fin, K.finish || 0); gl.uniform1f(U.met, K.metal && t.flop ? 1 : 0); gl.uniform1f(U.dmax, v.dmax || 1); gl.uniform1f(U.tn, v.nn ? (K.tint ? .6 + .4 * K.tint : 0) : K.tint || 0); gl.uniform1f(U.glOn, t.glass ? 1 : 0); gl.uniform1f(U.trOn, t.trim && t.trimMask ? 1 : 0); gl.uniform1f(U.stOn, t.step && t.trimMask ? 1 : 0); gl.uniform1f(U.pick, 0);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); while (tex.size > 18){ const [k, x] = tex.entries().next().value; gl.deleteTexture(x); tex.delete(k); } return cv; },
    cut(v){ const im = f => f && (pics.m.get(pics.url(tpl(f, { m:v.hi ? '' : M, nn:v.nn }))) || {}).im; return { alpha:im(v.files.cut), glass:im(v.files.cutGlass) }; },
    pick(v, K, x, y){ if (!driver.paint(v, K)) return 0; gl.uniform1f(U.pick, 1); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); const px = new Uint8Array(4); gl.readPixels(Math.round(x * (cv.width - 1)), Math.round((1 - y) * (cv.height - 1)), 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); return px[0]; },
    release(){ dead = true; pics.clear(); sets.clear(); tex.clear(); const x = gl.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); cv.width = cv.height = 1; } };
  return driver; }
