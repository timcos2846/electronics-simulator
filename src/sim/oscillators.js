// Netlists for the oscillator pages. Each builder returns { netlist, tstop, node, f }:
// node is the trace to plot and f the frequency the page's formula predicts.
// `fault` builds the version drawn on the "Types of Oscillator" chart, with its mistake.
// scripts/oscillators.mjs checks that each circuit runs and each fault does not.

const par = (a, b) => a * b / (a + b);
const lcf = (l, c) => 1 / (2 * Math.PI * Math.sqrt(l * c));
const tran = (step, stop) => `.options reltol=1e-4\n.tran ${step} ${stop} 0 ${step} uic\n.end`;
const NPN = '.model QN NPN(is=1e-14 bf=200 vaf=100 cje=8p cjc=3p tf=0.4n rb=10)';
// Op-amp on ±9 V: gain 100,000, output limited to about ±7.5 V, one pole.
const OPAMP = (p, n, out) => `Bop oa 0 V=7.5*tanh(1e5*(V(${p})-V(${n}))/7.5)\nRop oa ${out} 100\nCop ${out} 0 100p`;

// A tank and an amplifier that puts back `gain` times what the tank loses.
// flip = true sends it back upside down.
export function loop({ gain = 1.1, flip = false } = {}) {
  const l = 10e-3, c = 1e-6, r = 1000, f = lcf(l, c), T = 1 / f;
  return { f, tstop: 60 * T, node: 'tank', netlist: `Tank with a push
C1 tank 0 ${c} ic=1
L1 tank 0 ${l} ic=0
R1 tank 0 ${r}
B1 0 tank I=${flip ? -1 : 1}*${gain / r}*4*tanh(V(tank)/4)
${tran(T / 50, 60 * T)}` };
}

// Schmitt-trigger inverter on 5 V, tripping at 2.6 V and 1.6 V (typical 74HC14).
export const VTP = 2.6, VTM = 1.6;
export function relax({ r = 100e3, c = 1e-6, fault = false } = {}) {
  const T = r * c * Math.log((5 - VTM) / (5 - VTP) * VTP / VTM);
  return { f: 1 / T, tstop: 6 * T, node: 'out', cap: 'in', netlist: `Schmitt trigger relaxation oscillator
Vcc vcc 0 5
S1 vcc out 0 in SWH
S2 out 0 in 0 SWL
.model SWH SW(vt=${-(VTP + VTM) / 2} vh=${(VTP - VTM) / 2} ron=50 roff=100Meg)
.model SWL SW(vt=${(VTP + VTM) / 2} vh=${(VTP - VTM) / 2} ron=50 roff=100Meg)
Cp out 0 1p
${fault ? `Vshort in 0 0\nR1 out in ${r}\nC1 out 0 ${c} ic=0` : `R1 out in ${r}\nC1 in 0 ${c} ic=0`}
${tran(T / 300, 6 * T)}` };
}

// Three C-R steps and an inverting op-amp. The third R is also the op-amp's input resistor.
export function phaseShift({ r = 10e3, c = 10e-9, rf = 330e3, fault = false } = {}) {
  const f = 1 / (2 * Math.PI * Math.sqrt(6) * r * c), n = 50;
  return { f, tstop: n / f, node: 'out', gain: rf / r, netlist: `RC phase shift oscillator
${OPAMP('0', 'inv', 'out')}
C1 out a ${c} ic=0.2
C2 a b ${c} ic=0
C3 b ${fault ? 'inv' : 'd'} ${c} ic=0
${fault ? '' : `R1 a 0 ${r}\nR2 b 0 ${r}\nR3 d inv ${r}`}
Rl a 0 1G
Rm b 0 1G
Rf inv out ${rf}
${tran(1 / f / 60, n / f)}` };
}

// Wien bridge. limiter: two diodes that ease the gain down as the output grows.
export function wien({ r = 10e3, c = 10e-9, gain = 3.1, limiter = false, fault = false } = {}) {
  const f = 1 / (2 * Math.PI * r * c), rg = 10e3, rf = (gain - 1) * rg, n = 50;
  return { f, tstop: n / f, node: 'out', gain, netlist: `Wien bridge oscillator
${OPAMP('p', 'inv', 'out')}
R1 ${fault ? 'open' : 'out'} s ${r}
${fault ? 'Ropen open 0 1G' : ''}
C1 s p ${c} ic=0
R2 p 0 ${r}
C2 p 0 ${c} ic=0.1
Rg inv 0 ${rg}
${limiter ? `Rf1 out m ${rf - 10e3}\nRf2 m inv 10k\nD1 m inv DS\nD2 inv m DS\n.model DS D(is=2.5n n=1.75 rs=0.6)` : `Rf out inv ${rf}`}
${tran(1 / f / 60, n / f)}` };
}

// Colpitts and Hartley share one transistor stage with its base held steady (common base).
const STAGE = `${NPN}
Vcc vcc 0 9
Rb1 vcc b 22k
Rb2 b 0 10k
Cb b 0 100n ic=2.7
Re e 0 1k`;
export function colpitts({ l = 10e-6, c1 = 1e-9, c2 = 4.7e-9, fault = false } = {}) {
  const f = lcf(l, par(c1, c2)), n = 60;
  // The chart ties the capacitors' midpoint to the base and grounds the emitter.
  const body = fault ? `${NPN}\nVcc vcc 0 9\nRb1 vcc b 1Meg\nQ1 c b 0 QN\nC1 c b ${c1} ic=8.3\nC2 b 0 ${c2} ic=0.6`
    : `${STAGE}\nQ1 c b e QN\nC1 c e ${c1} ic=7\nC2 e 0 ${c2} ic=2`;
  return { f, tstop: n / f, node: 'c', netlist: `Colpitts oscillator
${body}
L1 vcc lx ${l} ic=0
Rl lx c 1
${tran(1 / f / 60, n / f)}` };
}
export function hartley({ l1 = 8e-6, l2 = 2e-6, c = 1e-9, fault = false } = {}) {
  const f = lcf(l1 + l2, c), n = 60;
  // The chart puts both coils straight across the supply, with no capacitor anywhere.
  const body = fault ? `${NPN}\nVcc vcc 0 9\nQ1 vcc b 0 QN\nL1 vcc x1 ${l1} ic=0\nR1 x1 b 0.7\nL2 b x2 ${l2} ic=0\nR2 x2 0 0.3`
    : `${STAGE}\nQ1 c b e QN\nL2 vcc tx ${l2} ic=0\nR2 tx tap 0.3\nL1 tap cx ${l1} ic=0\nR1 cx c 0.7\nC1 vcc c ${c} ic=0\nCc tap e 100n ic=7`;
  return { f, tstop: n / f, node: fault ? 'vcc' : 'c', netlist: `Hartley oscillator
${body}
${tran(1 / f / 60, n / f)}` };
}

// Pierce oscillator. The model crystal loses energy about 100 times faster than a real
// one, so that it builds up (or dies away) within a few hundred cycles.
export function pierce({ c1 = 22e-12, c2 = 22e-12, fault = false } = {}) {
  const f = 32768, lm = 78.6, cm = 1 / ((2 * Math.PI * f) ** 2 * lm), n = 400;
  return { f, tstop: n / f, node: 'in', netlist: `Pierce crystal oscillator
${fault ? '' : `Binv x 0 V=2.5-2.5*tanh(8*(V(in)-2.5)/2.5)
Ro x out 100k
Rf out in 10Meg`}
Lm in m1 ${lm} ic=2u
Cm m1 m2 ${cm} ic=0
Rm m2 out 35k
C0 in out 1.3p
C1 in 0 ${c1} ic=${fault ? 0 : 2.5}
C2 out 0 ${c2} ic=${fault ? 0 : 2.5}
${fault ? 'Rx in 0 1G\nRy out 0 1G' : ''}
${tran(1 / f / 40, n / f)}` };
}

// Germanium tunnel diode, about a 1N3716: 4.7 mA peak at 65 mV, valley near 350 mV.
export const tunnelI = (v) => 4.7e-3 * (v / 0.065) * Math.exp(1 - v / 0.065) + 1.2e-9 * (Math.exp(v / 0.0285) - 1);
export function tunnel({ r1 = 68, r2 = 10, l = 1e-6, c = 1e-9, fault = false } = {}) {
  const f = lcf(l, c), n = 40;
  return { f, tstop: n / f, node: 'd', netlist: `Tunnel diode oscillator
Btd d 0 I=4.7m*(V(d)/0.065)*exp(1-V(d)/0.065)+1.2n*(exp(min(V(d),0.6)/0.0285)-1)
${fault ? `R1 d 0 ${r1}\nCj d 0 25p ic=0.01` : `V1 bat 0 1.5\nR1 bat a ${r1}\nR2 a 0 ${r2}\nL1 a d ${l} ic=0\nC1 d 0 ${c} ic=0`}
${tran(1 / f / 80, n / f)}` };
}

// What the end of a trace is doing: swing, and frequency from its rising crossings.
export function measure(time, v) {
  const T = time.at(-1), k0 = time.findIndex((t) => t > T * 0.7);
  let hi = -Infinity, lo = Infinity;
  for (let k = k0; k < v.length; k++) { hi = Math.max(hi, v[k]); lo = Math.min(lo, v[k]); }
  const mid = (hi + lo) / 2, x = [];
  for (let k = k0 + 1; k < v.length; k++) if (v[k - 1] < mid && v[k] >= mid) x.push(time[k - 1] + (time[k] - time[k - 1]) * (mid - v[k - 1]) / (v[k] - v[k - 1]));
  return { hi, lo, swing: hi - lo, f: x.length > 1 ? (x.length - 1) / (x.at(-1) - x[0]) : 0 };
}
