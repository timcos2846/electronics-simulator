import { at } from '../circuit/tube.js';

// Live audio: a synthesized guitar riff runs through two waveshapers whose
// curves are the transfer curves ngspice computed for each 12AX7 stage.
const GMAX = 6;     // grid volts represented by a full-scale waveshaper input
const PNORM = 150;  // plate volts represented by full-scale waveshaper output

function pluck(ctx, freqs, dur = 0.42, bpm = 112) {
  // Karplus-Strong plucked strings: a short riff, looped.
  const sr = ctx.sampleRate, step = (60 / bpm) / 2, len = Math.ceil(step * freqs.length * sr);
  const buf = ctx.createBuffer(1, len, sr), out = buf.getChannelData(0);
  let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647) * 2 - 1;
  freqs.forEach((chord, n) => {
    for (const f of [].concat(chord)) {
      if (!f) continue;
      const period = Math.round(sr / f), ring = new Float32Array(period);
      for (let i = 0; i < period; i++) ring[i] = rnd() * 0.5;
      const start = Math.round(n * step * sr), stop = Math.min(len, start + Math.round(dur * 2.2 * sr));
      let idx = 0, prev = 0;
      for (let i = start; i < stop; i++) {
        const cur = ring[idx]; const next = 0.4985 * (cur + prev); prev = cur;
        ring[idx] = next; idx = (idx + 1) % period;
        out[i] += cur * Math.exp(-(i - start) / (sr * dur));
      }
    }
  });
  let pk = 0; for (const v of out) pk = Math.max(pk, Math.abs(v));
  for (let i = 0; i < len; i++) out[i] /= pk;
  return buf;
}

// E5 power chords and a single-note fill, in the low register.
const E2 = 82.41, A2 = 110, B2 = 123.47, D3 = 146.83, G2 = 98, E3 = 164.81;
const RIFF = [[E2, B2, E3], 0, [E2, B2, E3], [G2, D3], 0, [A2, E3], [E2, B2, E3], 0,
  [E2, B2, E3], 0, [D3], [E3], [G2, D3], 0, [A2, E3], [B2]];

function shaperCurve(curve, pnorm = PNORM, n = 2048) {
  const c = new Float32Array(n), mid = at(curve, 0);
  for (let i = 0; i < n; i++) { const x = (i / (n - 1)) * 2 - 1; c[i] = (at(curve, x * GMAX) - mid) / pnorm; }
  return c;
}

const LINEAR = new Float32Array([-1, 1]);

export class TubeAmpAudio {
  constructor() { this.ctx = null; this.playing = false; }
  async start() {
    if (!this.ctx) {
      const C = window.AudioContext || window.webkitAudioContext;
      this.ctx = new C();
      const c = this.ctx;
      this.buf = pluck(c, RIFF);
      this.pre = c.createGain();
      this.s1 = c.createWaveShaper(); this.s1.oversample = '4x';
      this.pot = c.createGain();
      this.s2 = c.createWaveShaper(); this.s2.oversample = '4x';
      this.hp = c.createBiquadFilter(); this.hp.type = 'highpass'; this.hp.frequency.value = 85;
      this.cab = c.createBiquadFilter(); this.cab.type = 'lowpass'; this.cab.frequency.value = 4200; this.cab.Q.value = 0.9;
      this.power = c.createGain();
      this.dry = c.createGain();
      this.master = c.createGain(); this.master.gain.value = 0.5;
      this.limit = c.createDynamicsCompressor(); this.limit.threshold.value = -10; this.limit.ratio.value = 12;
      this.analyser = c.createAnalyser(); this.analyser.fftSize = 2048;
      this.pre.connect(this.s1).connect(this.pot).connect(this.s2).connect(this.hp).connect(this.cab).connect(this.power).connect(this.master);
      this.dry.connect(this.master);
      this.master.connect(this.limit).connect(this.analyser).connect(c.destination);
    }
    await this.ctx.resume();
    if (!this.playing) {
      this.src = this.ctx.createBufferSource(); this.src.buffer = this.buf; this.src.loop = true;
      this.src.connect(this.pre); this.src.connect(this.dryTap ??= this.ctx.createGain()); this.dryTap.connect(this.dry);
      this.src.start(); this.playing = true;
    }
  }
  stop() { if (this.playing) { this.src.stop(); this.src.disconnect(); this.playing = false; } }
  // curves from ngspice; pickup = guitar peak volts; vol = pot 0..1; live = 0..1 (power x warmth)
  set({ curves, pickup, vol, live, bypass }) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    // A free-built amp gives one overall curve (input volts -> output volts);
    // the second shaper then passes it straight through.
    const single = curves?.single;
    if (single) { this.s1.curve = shaperCurve(single, 40); this.s2.curve = LINEAR; }
    else if (curves) { this.s1.curve = shaperCurve(curves.s1); this.s2.curve = shaperCurve(curves.s2); }
    if (curves) this.single = !!single;
    this.pre.gain.setTargetAtTime(pickup / GMAX, t, 0.02);
    this.pot.gain.setTargetAtTime(this.single ? 1 : vol * PNORM / GMAX, t, 0.02);
    // output level: stage 2 swings up to ~150 V; scale so a clean signal is comfortable
    this.power.gain.setTargetAtTime(bypass ? 0 : live * 1.2, t, 0.05);
    this.dry.gain.setTargetAtTime(bypass ? 0.6 : 0, t, 0.05);
  }
}
