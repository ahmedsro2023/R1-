/* pictures: loaded once, decoded before use, forgotten when the car that asked for them leaves */
export const MOB = matchMedia('(max-width:820px)').matches || matchMedia('(max-height:500px)').matches;
export const M = MOB ? '-m' : '';
export class Pictures { constructor(base, version){ this.base = base; this.v = version ? '?v=' + version : ''; this.m = new Map(); }
  url(f){ return (f[0] === '/' ? f : this.base + f) + this.v; }
  get(f){ const u = this.url(f); let e = this.m.get(u); if (!e){ const im = new Image(); im.decoding = 'async'; e = { im, ok:false }; im.src = u;
      e.p = im.decode().then(() => { e.ok = true; return im; }, () => new Promise((res, rej) => { if (im.complete && im.naturalWidth){ e.ok = true; res(im); } else { this.m.delete(u); rej(new Error('missing picture ' + u)); } })); this.m.set(u, e); } return e.p; }
  drop(f){ const u = this.url(f), e = this.m.get(u); if (e){ e.im.removeAttribute('src'); this.m.delete(u); } }
  clear(){ this.m.forEach(e => e.im.removeAttribute('src')); this.m.clear(); } }
export const tpl = (t, o) => t.replace(/\{(\w+)\}/g, (_, k) => o[k] == null ? '' : o[k]);
export const nn = n => String(n).padStart(2, '0');
export const toLin = h => { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255].map(v => { v /= 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }); };
export function program(gl, fs){
  const vs = 'attribute vec2 p;varying vec2 uv;void main(){uv=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0.,1.);}';
  const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS) && !gl.isContextLost()) console.error(gl.getShaderInfoLog(o)); return o; };
  const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(pr); gl.useProgram(pr);
  const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1,1,-1,-1,1,1,1]), gl.STATIC_DRAW);
  const ap = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(ap); gl.vertexAttribPointer(ap, 2, gl.FLOAT, false, 0, 0); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE); return pr; }
export function texture(gl, img, fmt, old){ const t = old || gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
  if (!old) [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]].forEach(([a, b]) => gl.texParameteri(gl.TEXTURE_2D, a, b));
  const f = fmt || gl.RGB; if (img) gl.texImage2D(gl.TEXTURE_2D, 0, f, f, gl.UNSIGNED_BYTE, img); else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, 1, 1, 0, gl.RGB, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0])); return t; }
