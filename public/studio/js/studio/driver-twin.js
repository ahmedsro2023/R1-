/* Paint method "twin": the same car photographed in white and in black, in the same light. What differs between the two is paint, so any colour = black photo + (white - black) x colour.
   The two must lie exactly on each other, and everything that is not paint must be the same pixels in all of them: scripts/twin.py prepares them that way.
   Colours that were photographed themselves ("film") are shown as they are. */
import { Pictures, MOB, M, tpl, nn, program, texture } from './loader.js';
const FS = `precision highp float;varying vec2 uv;uniform sampler2D tW,tB;uniform vec3 k;vec3 L(vec3 c){return pow(c,vec3(2.2));}
void main(){vec3 W=L(texture2D(tW,uv).rgb),B=L(texture2D(tB,uv).rgb);gl_FragColor=vec4(pow(clamp(B+max(W-B,0.)*k,0.,1.),vec3(1./2.2)),1.);}`;
export function createDriver(cfg){
  const P = cfg.paint, pics = new Pictures(cfg.assets, cfg.version), cv = document.createElement('canvas'); let gl = null, U, dead = false;
  const start = () => { if (gl) return gl; gl = cv.getContext('webgl', { premultipliedAlpha:false, antialias:false, preserveDrawingBuffer:true }); if (!gl) return null; init(); cv.addEventListener('webglcontextlost', e => e.preventDefault()); cv.addEventListener('webglcontextrestored', () => { init(); if (!dead) driver.onrestore && driver.onrestore(); }); return gl; };
  let tW, tB; const init = () => { const pr = program(gl, FS); U = { k:gl.getUniformLocation(pr, 'k') }; gl.uniform1i(gl.getUniformLocation(pr, 'tW'), 0); gl.uniform1i(gl.getUniformLocation(pr, 'tB'), 1); tW = tB = null; };
  const frame = (film, v) => v.nn ? tpl(P.spinFrames, { m:MOB ? 'm' : '', film, nn:nn(v.frame) }) : tpl(P.frames, { m:M, film, view:v.k }), cutf = v => tpl(v.cut || P.cut, { nn:nn(v.frame), m:M }), im = f => (pics.m.get(pics.url(f)) || {}).im;
  const lin = h => { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255].map(v => Math.pow(v / 255, 2.2)); };
  const driver = { kind:'twin', canvas:cv,
    load(v, K){ return Promise.all([pics.get(cutf(v)), ...(K.film ? [pics.get(frame(K.film, v))] : [pics.get(frame(P.light, v)), pics.get(frame(P.dark, v))])]).then(() => {}); },
    paint(v, K){ if (K.film) return im(frame(K.film, v)) || null; if (!start()) return im(frame(P.light, v)); const w = im(frame(P.light, v)), b = im(frame(P.dark, v)); if (!w || !b) return null; if (cv.width !== w.naturalWidth){ cv.width = w.naturalWidth; cv.height = w.naturalHeight; }
      gl.viewport(0, 0, cv.width, cv.height); gl.activeTexture(gl.TEXTURE0); tW = texture(gl, w, 0, tW); gl.activeTexture(gl.TEXTURE1); tB = texture(gl, b, 0, tB); gl.uniform3fv(U.k, lin(K.colour).map((c, j) => Math.min(1.25, (K.depth || 1) * c / P.lightLevel / P.whiteBalance[j]))); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); return cv; },
    cut(v){ return { alpha:im(cutf(v)), glass:null }; }, pick:null,
    release(){ dead = true; pics.clear(); if (gl){ const x = gl.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); } cv.width = cv.height = 1; } };
  return driver; }
