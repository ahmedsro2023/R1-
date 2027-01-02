/* The last step, the same for every car and paint method: cut the painted photograph out, grade it into the scene's light, and open one picture over the next.
   Pictures lie in a stack. The lowest is whole; each one above it is opening: everywhere at once (a dissolve), or as a soft circle (new paint from the middle of the car, a new wheel from its hub).
   A change that comes while another is still opening simply lies on top, so nothing ever jumps. All of it is one drawing: the car is never see-through during a change. Output has premultiplied alpha and nothing but the car on it. */
import { program, texture } from './loader.js';
const FS = `precision highp float;varying vec2 uv;uniform sampler2D P,A,G,S;uniform vec4 r,k,c1,c2,sr;uniform vec3 sh;uniform vec2 zone;uniform float whole;uniform vec2 px,sd,ring;uniform vec3 mul,lc;uniform float dark,bias,kind,t,hole,flat_;
vec4 cut(){vec2 u=(uv-r.xy)/r.zw;if(r.z<=0.||u.x<0.||u.x>1.||u.y<0.||u.y>1.)return vec4(0.);
 vec3 c=texture2D(P,u,bias).rgb;c=mix(c,vec3(.02),texture2D(G,u).a*k.x);c=min(c,vec3(k.y));c*=mul*(1.+sd.x*(u.x-.5)*2.);c=mix(c,lc,k.z);
 vec2 d=px*k.w;float a=texture2D(A,u).a*texture2D(A,u+vec2(d.x,0.)).a*texture2D(A,u-vec2(d.x,0.)).a*texture2D(A,u+vec2(0.,d.y)).a*texture2D(A,u-vec2(0.,d.y)).a;return vec4(clamp(c,0.,1.)*a,a+(1.-a)*texture2D(G,u).a*min(1.,dark*1.1));}
/* a photographed scene: the photograph with everything in it, laid with a soft edge over its own wider surroundings (where even those end, it falls dark), and the ground falling into shade */
vec4 car(){if(flat_>.5)return texture2D(P,vec2(uv.x,1.-uv.y));if(whole<.5)return cut();vec2 u=(uv-r.xy)/r.zw,s=(uv-sr.xy)/sr.zw,e=smoothstep(0.,.05,u)*smoothstep(0.,.05,1.-u);e.x=smoothstep(zone.x-.05,zone.x-.015,u.x)*smoothstep(zone.y+.05,zone.y+.015,u.x);vec2 o=max(vec2(0.),abs(s-.5)-.5)*sr.zw;vec3 c=mix(texture2D(S,clamp(s,.001,.999)).rgb,texture2D(P,u,bias).rgb,e.x*e.y);return vec4(mix(vec3(.05,.04,.045),c,exp(-max(o.x,o.y)*14.))*(1.-sh.z*smoothstep(sh.x,sh.y,u.y)),1.);}
float circle(vec4 c){if(c.z<=0.)return 0.;return 1.-smoothstep(ring.x-ring.y,ring.x,length((uv-c.xy)/c.zw));}
void main(){float m=kind<.5?1.:kind<1.5?t:kind<2.5?max(t,max(circle(c1),circle(c2))):step(t,uv.x);gl_FragColor=hole>.5?vec4(0.,0.,0.,m):car()*m;}`;
const NAMES = ['P','A','G','r','k','c1','c2','px','sd','ring','mul','lc','bias','dark','kind','t','hole','flat_','S','sr','sh','whole','zone'];
export class Finisher {
  constructor(canvas){ this.cv = canvas; const o = { premultipliedAlpha:true, alpha:true, antialias:false, preserveDrawingBuffer:true }; this.gl2 = canvas.getContext('webgl2', o); this.gl = this.gl2 || canvas.getContext('webgl', o); this.ok = !!this.gl; this.stack = []; this.ref = null; this.split = -1; if (!this.ok) return; this.init();
    canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); this.lost = true; }); canvas.addEventListener('webglcontextrestored', () => { this.lost = false; this.stack = []; this.ref = null; this.init(); this.onrestore && this.onrestore(); }); }
  init(){ const gl = this.gl, pr = program(gl, FS); this.U = {}; NAMES.forEach(n => this.U[n] = gl.getUniformLocation(pr, n)); ['P','A','G','S'].forEach((n, i) => gl.uniform1i(this.U[n], i));
    gl.activeTexture(gl.TEXTURE7); this.blank = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, this.blank); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4)); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); }
  get top(){ return this.stack[this.stack.length - 1] || null; }
  get pics(){ return this.ref ? [this.ref, ...this.stack] : this.stack; }
  /* a picture: the painted photo, its cut-out, its see-through glass */
  make(photo, cut, dark = 0, round){ const gl = this.gl; gl.activeTexture(gl.TEXTURE7); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); const mip = () => { if (this.gl2){ gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); } };
    const p = texture(gl, photo); mip(); const a = texture(gl, cut.alpha, gl.RGBA); mip(); const g = cut.glass ? texture(gl, cut.glass, gl.RGBA) : null; const s = round ? texture(gl, round.im) : null; if (s) mip(); return { p, a, g, s, sr:[0, 0, 1, 1], round, px:[1 / 1920, 1 / 1080], rect:[0, 0, 0, 0], t:1, dark }; }
  free(x){ if (!x) return; [x.p, x.a, x.g, x.s].forEach(t => t && this.gl.deleteTexture(t)); }
  /* lay a picture on top. fx: null = dissolve, or { c:[[x, y, rx, ry], …] } in canvas units = circles. More than three open at once: what is on the canvas becomes the ground for the next */
  push(pic, fx, G){ if (this.stack.length > 3) this.flatten(G); pic.fx = fx || null; pic.t = this.stack.length ? 0 : 1; pic.end = 0; this.stack.push(pic); }
  flatten(G){ const gl = this.gl; this.draw(G); gl.activeTexture(gl.TEXTURE7); const p = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, p); [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]].forEach(([a, b]) => gl.texParameteri(gl.TEXTURE_2D, a, b)); gl.copyTexImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 0, 0, this.cv.width, this.cv.height, 0); this.stack.forEach(x => this.free(x)); this.stack = [{ p, a:null, g:null, px:[0, 0], rect:[0, 0, 0, 0], t:1, flat:true }]; }
  /* this picture is fully open: what lies under it can go. Without a picture: the top one, at once */
  settle(pic = this.top){ const i = this.stack.indexOf(pic); if (i < 0) return; this.stack.splice(0, i).forEach(x => this.free(x)); pic.t = 1; pic.fx = null; }
  size(w, h){ if (this.cv.width !== w || this.cv.height !== h){ this.cv.width = w; this.cv.height = h; } }
  draw(G){ if (!this.ok || this.lost || !G) return; const gl = this.gl, U = this.U; gl.viewport(0, 0, this.cv.width, this.cv.height); gl.disable(gl.BLEND); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform3fv(U.mul, G.mul); gl.uniform3fv(U.lc, G.liftColour); gl.uniform4f(U.k, G.glass, G.cap, G.lift, G.choke); gl.uniform2f(U.sd, G.side, 0); gl.uniform1f(U.bias, -.6);
    this.pics.forEach((x, i) => { const split = this.ref && i === 1, ring = x.fx && x.fx.c; if (i && !split && x.t <= 0) return; [x.p, x.a, x.g, x.s].forEach((t, j) => { gl.activeTexture(gl.TEXTURE0 + j); gl.bindTexture(gl.TEXTURE_2D, t || this.blank); }); gl.uniform4fv(U.r, x.rect); gl.uniform1f(U.whole, x.s ? 1 : 0); if (x.s){ gl.uniform4fv(U.sr, x.sr); gl.uniform3fv(U.sh, x.round.shade); gl.uniform2fv(U.zone, x.round.zone); } gl.uniform2fv(U.px, x.px); gl.uniform1f(U.dark, x.dark || 0); gl.uniform1f(U.flat_, x.flat ? 1 : 0); gl.uniform1f(U.hole, 0);
      if (!i || (!split && x.t >= 1)){ gl.disable(gl.BLEND); gl.uniform1f(U.kind, 0); return gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
      gl.uniform1f(U.kind, split ? 3 : ring ? 2 : 1); gl.uniform1f(U.t, split ? this.split : ring ? x.end : x.t); if (ring){ gl.uniform4fv(U.c1, ring[0]); gl.uniform4fv(U.c2, ring[1] || [0, 0, 0, 0]); const s = x.fx.soft; gl.uniform2f(U.ring, x.t * (1 + s), s); }
      /* first make room for exactly as much as comes in, then add it: the sum stays whole */
      gl.enable(gl.BLEND); gl.uniform1f(U.hole, 1); gl.blendFunc(gl.ZERO, gl.ONE_MINUS_SRC_ALPHA); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.uniform1f(U.hole, 0); gl.blendFunc(gl.ONE, gl.ONE); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }); gl.disable(gl.BLEND); }
  release(){ if (!this.ok) return; this.pics.forEach(x => this.free(x)); this.stack = []; this.ref = null; const x = this.gl.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); this.cv.width = this.cv.height = 1; }
}
