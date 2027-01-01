/* The last step, the same for every car and paint method: cut the painted photograph out, grade it into the scene's light, and dissolve from one picture to the next.
   Everything is one drawing, so the car is never see-through during a change. Output has premultiplied alpha and nothing but the car on it. */
import { program, texture } from './loader.js';
const FS = `precision highp float;varying vec2 uv;uniform sampler2D pA,aA,gA,pB,aB,gB;uniform vec4 rA,rB;uniform vec2 pxA,pxB;uniform vec3 mul,lc;uniform vec4 k;uniform vec2 sd;uniform float t,sp,bias;
vec4 car(sampler2D P,sampler2D A,sampler2D G,vec4 r,vec2 px){vec2 u=(uv-r.xy)/r.zw;if(r.z<=0.||u.x<0.||u.x>1.||u.y<0.||u.y>1.)return vec4(0.);
 vec3 c=texture2D(P,u,bias).rgb;c=mix(c,vec3(.02),texture2D(G,u).a*k.x);c=min(c,vec3(k.y));c*=mul*(1.+sd.x*(u.x-.5)*2.);c=mix(c,lc,k.z);
 vec2 d=px*k.w;float a=texture2D(A,u).a*texture2D(A,u+vec2(d.x,0.)).a*texture2D(A,u-vec2(d.x,0.)).a*texture2D(A,u+vec2(0.,d.y)).a*texture2D(A,u-vec2(0.,d.y)).a;return vec4(clamp(c,0.,1.)*a,a);}
void main(){vec4 a=car(pA,aA,gA,rA,pxA),b=car(pB,aB,gB,rB,pxB);gl_FragColor=mix(a,b,sp>=0.?step(sp,uv.x):t);}`;
export class Finisher {
  constructor(canvas){ this.cv = canvas; const o = { premultipliedAlpha:true, alpha:true, antialias:false, preserveDrawingBuffer:true }; this.gl2 = canvas.getContext('webgl2', o); this.gl = this.gl2 || canvas.getContext('webgl', o); this.ok = !!this.gl; this.A = null; this.B = null; this.t = 1; this.split = -1; if (!this.ok) return; this.init();
    canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); this.lost = true; }); canvas.addEventListener('webglcontextrestored', () => { this.lost = false; this.A = this.B = null; this.init(); this.onrestore && this.onrestore(); }); }
  init(){ const gl = this.gl, pr = program(gl, FS); this.U = {}; ['pA','aA','gA','pB','aB','gB','rA','rB','pxA','pxB','mul','lc','k','sd','t','sp','bias'].forEach(n => this.U[n] = gl.getUniformLocation(pr, n)); ['pA','aA','gA','pB','aB','gB'].forEach((n, i) => gl.uniform1i(this.U[n], i));
    gl.activeTexture(gl.TEXTURE7); this.blank = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, this.blank); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4)); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); }
  /* a picture: the painted photo, its cut-out, its see-through glass */
  make(photo, cut){ const gl = this.gl; gl.activeTexture(gl.TEXTURE7); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); const mip = () => { if (this.gl2){ gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); } };
    const p = texture(gl, photo); mip(); const a = texture(gl, cut.alpha, gl.RGBA); mip(); const g = cut.glass ? texture(gl, cut.glass, gl.RGBA) : null; return { p, a, g, px:[1 / 1920, 1 / 1080], rect:[0, 0, 0, 0] }; }
  free(x){ if (!x) return; [x.p, x.a, x.g].forEach(t => t && this.gl.deleteTexture(t)); }
  push(pic){ this.free(this.A); this.A = this.B; this.B = pic; this.t = this.A ? 0 : 1; }
  settle(){ this.t = 1; if (this.A){ this.free(this.A); this.A = null; } }
  size(w, h){ if (this.cv.width !== w || this.cv.height !== h){ this.cv.width = w; this.cv.height = h; } }
  draw(G){ if (!this.ok || this.lost) return; const gl = this.gl, U = this.U, E = { rect:[0, 0, 0, 0], px:[0, 0] }, A = this.A || E, B = this.B || E; gl.viewport(0, 0, this.cv.width, this.cv.height);
    [A.p, A.a, A.g, B.p, B.a, B.g].forEach((t, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t || this.blank); });
    gl.uniform4fv(U.rA, A.rect); gl.uniform4fv(U.rB, B.rect); gl.uniform2fv(U.pxA, A.px); gl.uniform2fv(U.pxB, B.px); gl.uniform3fv(U.mul, G.mul); gl.uniform3fv(U.lc, G.liftColour); gl.uniform4f(U.k, G.glass, G.cap, G.lift, G.choke); gl.uniform2f(U.sd, G.side, 0); gl.uniform1f(U.t, this.t); gl.uniform1f(U.sp, this.split); gl.uniform1f(U.bias, -.6);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
  release(){ if (!this.ok) return; this.free(this.A); this.free(this.B); this.A = this.B = null; const x = this.gl.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); this.cv.width = this.cv.height = 1; }
}
