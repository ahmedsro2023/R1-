const DSP_SRC = `class EngineDSP{
  constructor(){ Object.assign(this,{rpm:850,thr:0,cyl:8,unev:.05,electric:false,ph:0,k:0,env:0,t:0,f0:90,popArm:0,popEnv:0,popGain:1,z:0,eph:0,seed:7}); }
  set(d){ Object.assign(this, d); }
  rnd(){ this.seed = (this.seed * 16807) % 2147483647; return this.seed / 2147483647 * 2 - 1; }
  render(o, sr){
    for (let i = 0; i < o.length; i++){
      let s = 0;
      if (this.electric){
        const f = 38 + this.rpm * .052; this.eph += f / sr;
        s = Math.sin(6.2832 * this.eph) * (.05 + .14 * this.thr) + Math.sin(6.2832 * this.eph * 2.997) * .04 * this.thr + this.rnd() * .006;
      } else {
        this.ph += this.rpm / 120 * this.cyl / sr;
        if (this.ph >= 1){
          this.ph -= 1; this.k = (this.k + 1) % this.cyl;
          const pat = ((this.k % 2) ? 1 : -1) * this.unev * ((this.k % 4) < 2 ? 1 : .55);
          this.env = (.42 + .58 * this.thr) * (1 + pat + .07 * this.rnd()); this.t = 0;
          this.f0 = 62 + this.rpm * .011;
          if (this.popArm > 0 && Math.random() < .2) this.popEnv = (1 + Math.random()) * this.popGain;
        }
        this.t += 1 / sr;
        const tau = .0065 - Math.min(this.rpm, 9500) / 9500 * .0038;
        const e = this.env * Math.exp(-this.t / tau);
        s = e * (Math.sin(6.2832 * this.f0 * this.t) * .9 + this.rnd() * .32);
        if (this.popEnv > .001){ s += this.popEnv * this.rnd() * .85; this.popEnv *= .9962; }
      }
      this.z += (s - this.z) * .4; o[i] = this.z;
    }
    if (this.popArm > 0) this.popArm -= o.length / sr;
  }
}`;
const WORKLET = DSP_SRC + `
class R1Engine extends AudioWorkletProcessor{
  constructor(){ super(); this.d = new EngineDSP(); this.port.onmessage = e => this.d.set(e.data); }
  process(_, outs){ this.d.render(outs[0][0], sampleRate); return true; }
}
registerProcessor('r1-engine', R1Engine);`;
const AUD = { ctx:null, node:null, on:false, rpm:0, thr:0, last:0 };
const EXH = {
  stock:{ label:'Stock', sub:'Factory system', lp:850, pk:4, drive:1.2, gain:.6, pop:0 },
  sport:{ label:'Sport valves', sub:'Valved cat-back, louder on demand', lp:2100, pk:7, drive:2.2, gain:.85, pop:.5 },
  race: { label:'Race straight-pipe', sub:'Track use only', lp:5200, pk:9, drive:3.6, gain:1, pop:1.4 },
};
function makeCurve(k){ const n = 1024, c = new Float32Array(n); for (let i = 0; i < n; i++){ const x = i / (n - 1) * 2 - 1; c[i] = Math.tanh(k * x) / Math.tanh(k); } return c; }
const ENG = { cyl:8, unev:0, red:6500, turbo:true };
let tickT = 0;
export async function engineStart(kind = 'stock'){
  if (!AUD.ctx){
    AUD.ctx = new AudioContext(); const c = AUD.ctx;
    try { await c.audioWorklet.addModule(URL.createObjectURL(new Blob([WORKLET], { type:'application/javascript' }))); AUD.node = new AudioWorkletNode(c, 'r1-engine', { outputChannelCount:[1] }); }
    catch (err){ const DSP = new Function(DSP_SRC + '; return EngineDSP;')(); const dsp = new DSP(); const sp = c.createScriptProcessor(1024, 0, 1);
      sp.onaudioprocess = ev => dsp.render(ev.outputBuffer.getChannelData(0), c.sampleRate); AUD.node = { port:{ postMessage:d => dsp.set(d) }, connect:n => sp.connect(n) }; }
    AUD.shaper = c.createWaveShaper(); AUD.lp = c.createBiquadFilter(); AUD.lp.type = 'lowpass';
    AUD.pk = c.createBiquadFilter(); AUD.pk.type = 'peaking'; AUD.pk.frequency.value = 115; AUD.pk.Q.value = 1.1;
    AUD.comp = c.createDynamicsCompressor(); AUD.comp.threshold.value = -14; AUD.comp.ratio.value = 4;
    AUD.out = c.createGain(); AUD.out.gain.value = 0;
    AUD.node.connect(AUD.shaper).connect(AUD.pk).connect(AUD.lp).connect(AUD.comp).connect(AUD.out).connect(c.destination);
    AUD.whine = c.createOscillator(); AUD.whine.type = 'sine'; AUD.wg = c.createGain(); AUD.wg.gain.value = 0; AUD.whine.connect(AUD.wg).connect(AUD.comp); AUD.whine.start();
  }
  await AUD.ctx.resume(); AUD.kind = kind; engineSound(kind);
  AUD.rpm = 2400; AUD.on = true; AUD.out.gain.setTargetAtTime(EXH[kind].gain * .9, AUD.ctx.currentTime, .08);
  let last = performance.now(); clearInterval(tickT);
  tickT = setInterval(() => { const now = performance.now(), dt = (now - last) / 1000; last = now; tick(dt); }, 30);
}
export function engineSound(kind){
  if (!AUD.ctx) return; AUD.kind = kind; const x = EXH[kind] || EXH.stock;
  AUD.node.port.postMessage({ cyl:ENG.cyl, unev:0, electric:false, popGain:x.pop });
  AUD.shaper.curve = makeCurve(x.drive); AUD.lp.frequency.value = x.lp; AUD.pk.gain.value = x.pk;
  if (AUD.on) AUD.out.gain.setTargetAtTime(x.gain * .9, AUD.ctx.currentTime, .1);
}
export function engineThrottle(on){ AUD.thr = on ? 1 : 0; }
export function engineStop(){ if (!AUD.ctx || !AUD.on) return; AUD.on = false; AUD.thr = 0; AUD.out.gain.setTargetAtTime(0, AUD.ctx.currentTime, .15); setTimeout(() => clearInterval(tickT), 600); }
export const engineOn = () => !!AUD.on;
export const engineRpm = () => AUD.on ? AUD.rpm : 0;
function tick(dt){
  if (!AUD.on) return;
  const idle = 850, red = ENG.red, prev = AUD.rpm;
  if (AUD.thr) AUD.rpm += (red * 1.02 - AUD.rpm) * Math.min(dt * 3.4, 1); else AUD.rpm += (idle - AUD.rpm) * Math.min(dt * 1.5, 1);
  if (AUD.thr && AUD.rpm > red * .985) AUD.rpm = red * (.93 + Math.random() * .03);
  if (!AUD.thr && prev > red * .5 && AUD.lastThr) AUD.node.port.postMessage({ popArm: EXH[AUD.kind].pop ? .9 : 0 });
  AUD.lastThr = AUD.thr; AUD.node.port.postMessage({ rpm:AUD.rpm, thr:AUD.thr });
  const boost = Math.max(0, (AUD.rpm - 2500) / red) * AUD.thr; AUD.whine.frequency.value = 900 + AUD.rpm * .55; AUD.wg.gain.value = boost * .018;
}
