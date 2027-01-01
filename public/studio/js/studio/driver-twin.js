/* Paint method "twin": the same car photographed in white and in black, in the same light. What differs between the two is paint, so any colour = black photo + (white - black) x colour.
   Colours that were photographed themselves ("film") are shown as they are. */
import { Pictures, MOB, M, tpl, nn, program, texture } from './loader.js';
const FS = `precision highp float;varying vec2 uv;uniform sampler2D tW,tB,tM;uniform vec3 k;uniform float hm,nu;vec3 L(vec3 c){return pow(c,vec3(2.2));}
void main(){vec3 W=L(texture2D(tW,uv).rgb),B=L(texture2D(tB,uv).rgb);float m=mix(1.,texture2D(tM,uv).r,hm);const vec3 Y=vec3(.2126,.7152,.0722);vec3 b=mix(B,vec3(dot(B,Y)),nu*m),o=b+max(W-B,0.)*mix(vec3(dot(k,Y)),k,m);gl_FragColor=vec4(pow(clamp(o,0.,1.),vec3(1./2.2)),1.);}`;
export function createDriver(cfg){
  const P = cfg.paint, pics = new Pictures(cfg.assets, cfg.version), cv = document.createElement('canvas'); let gl = null, U, dead = false;
  const start = () => { if (gl) return gl; gl = cv.getContext('webgl', { premultipliedAlpha:false, antialias:false, preserveDrawingBuffer:true }); if (!gl) return null; init(); cv.addEventListener('webglcontextlost', e => e.preventDefault()); cv.addEventListener('webglcontextrestored', () => { init(); if (!dead) driver.onrestore && driver.onrestore(); }); return gl; };
  let tW, tB, tM; const init = () => { const pr = program(gl, FS); U = {}; ['k', 'hm', 'nu'].forEach(n => U[n] = gl.getUniformLocation(pr, n)); gl.uniform1i(gl.getUniformLocation(pr, 'tM'), 2); gl.uniform1i(gl.getUniformLocation(pr, 'tW'), 0); gl.uniform1i(gl.getUniformLocation(pr, 'tB'), 1); tW = tB = tM = null; };
  const frame = (film, v) => tpl(P.frames, { m:MOB ? 'm' : '', film, nn:nn(v.frame) }), cutf = v => tpl(v.cut || P.cut, { nn:nn(v.frame), m:M }), maskf = v => v.paintMask && tpl(v.paintMask, { m:M }), im = f => (pics.m.get(pics.url(f)) || {}).im;
  const lin = h => { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255].map(v => Math.pow(v / 255, 2.2)); };
  const driver = { kind:'twin', canvas:cv,
    load(v, K){ return Promise.all([pics.get(cutf(v)), ...(K.film ? [pics.get(frame(K.film, v))] : [pics.get(frame(P.light, v)), pics.get(frame(P.dark, v)), maskf(v) && pics.get(maskf(v))])]).then(() => {}); },
    paint(v, K){ if (K.film) return im(frame(K.film, v)) || null; if (!start()) return im(frame(P.light, v)); const w = im(frame(P.light, v)), b = im(frame(P.dark, v)); if (!w || !b) return null; if (cv.width !== w.naturalWidth){ cv.width = w.naturalWidth; cv.height = w.naturalHeight; }
      gl.viewport(0, 0, cv.width, cv.height); gl.activeTexture(gl.TEXTURE0); tW = texture(gl, w, 0, tW); gl.activeTexture(gl.TEXTURE1); tB = texture(gl, b, 0, tB); const mk = maskf(v) && im(maskf(v)); gl.activeTexture(gl.TEXTURE2); if (mk) tM = texture(gl, mk, 0, tM); gl.uniform1f(U.hm, mk ? 1 : 0); gl.uniform1f(U.nu, K.neutral || 0); gl.uniform3fv(U.k, lin(K.colour).map((c, j) => Math.min(1.25, (K.depth || 1) * c / P.lightLevel / P.whiteBalance[j]))); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); return cv; },
    cut(v){ return { alpha:im(cutf(v)), glass:null }; }, pick:null,
    release(){ dead = true; pics.clear(); if (gl){ const x = gl.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); } cv.width = cv.height = 1; } };
  return driver; }
