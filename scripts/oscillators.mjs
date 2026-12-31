// Runs every circuit on the oscillator pages on the real solver. Run with `npm run oscillators`.
// It fails when a circuit that should run is quiet or far from its formula, or when a
// drawing with a mistake (or too little push) keeps going.
import * as O from '../src/sim/oscillators.js';
import { run } from '../src/sim/engine.js';

const runs = [], quiet = [];
const each = (list, f) => list.forEach(f);
// [name, circuit, smallest swing in volts, allowed distance from the formula]
each([1.1, 1.2, 1.5, 2], (gain) => runs.push([`loop, push ${gain}`, O.loop({ gain }), 2, 0.05]));
each([0, 0.5, 0.8, 0.9], (gain) => quiet.push([`loop, push ${gain}`, O.loop({ gain })]));
each([0.5, 1.5, 2], (gain) => quiet.push([`loop upside down, push ${gain}`, O.loop({ gain, flip: true })]));
each([1e3, 100e3, 1e6], (r) => each([1e-9, 1e-6, 10e-6], (c) => runs.push([`relaxation ${r} Ω ${c} F`, O.relax({ r, c }), 4.5, 0.06])));
each([300e3, 330e3, 390e3, 470e3], (rf) => runs.push([`phase shift, Rf ${rf}`, O.phaseShift({ rf }), 1, 0.2]));
each([240e3, 270e3], (rf) => quiet.push([`phase shift, Rf ${rf}`, O.phaseShift({ rf })]));
each([3.1, 3.2, 3.5], (gain) => each([false, true], (limiter) => runs.push([`Wien, gain ${gain}${limiter ? ', diodes' : ''}`, O.wien({ gain, limiter }), 1, 0.08])));
each([2.7, 2.9], (gain) => quiet.push([`Wien, gain ${gain}`, O.wien({ gain })]));
each([1e-9, 100e-9], (c) => runs.push([`phase shift, C ${c}`, O.phaseShift({ c }), 1, 0.1], [`Wien, C ${c}`, O.wien({ c }), 1, 0.05]));
each([4.7e-6, 10e-6, 22e-6, 47e-6], (l) => each([470e-12, 1e-9, 2.2e-9], (c1) => each([2.2e-9, 4.7e-9, 10e-9], (c2) => runs.push([`Colpitts ${l} H ${c1} F ${c2} F`, O.colpitts({ l, c1, c2 }), 8, 0.05]))));
each([5e-6, 10e-6, 25e-6], (l) => each([0.1, 0.2, 0.3], (t) => each([470e-12, 1e-9, 2.2e-9], (c) => runs.push([`Hartley ${l} H, tap ${t}, ${c} F`, O.hartley({ l1: l * (1 - t), l2: l * t, c }), 8, 0.05]))));
runs.push(['crystal', O.pierce(), 1, 0.05]);
each([47, 56, 68, 82, 100], (r1) => runs.push([`tunnel diode, R1 ${r1}`, O.tunnel({ r1 }), 0.1, 0.15]));
each([27, 33, 150, 220], (r1) => quiet.push([`tunnel diode, R1 ${r1}`, O.tunnel({ r1 })]));
for (const k of ['relax', 'phaseShift', 'wien', 'colpitts', 'hartley', 'pierce', 'tunnel']) quiet.push([`${k}, as drawn on the chart`, O[k]({ fault: true })]);

const errors = [];
const solve = async (c) => { const r = await run(c.netlist), v = r.v[c.node]; return { ...O.measure(r.time, v), done: r.time.at(-1) > c.tstop * 0.99, first: Math.max(...v.slice(0, v.length / 10 | 0)) - Math.min(...v.slice(0, v.length / 10 | 0)) }; };
for (const [name, c, swing, tol] of runs) {
  const m = await solve(c), off = m.f / c.f - 1;
  console.log(`runs   ${name}: ${m.swing.toPrecision(3)} V, ${m.f.toPrecision(4)} Hz (${(off * 100).toFixed(1)} % from the formula)`);
  if (!m.done || m.swing < swing || Math.abs(off) > tol) errors.push(`${name} should run near its formula`);
}
for (const [name, c] of quiet) {
  const m = await solve(c);
  console.log(`quiet  ${name}: ${m.swing.toPrecision(3)} V left`);
  if (!m.done || (m.swing > 0.05 && m.swing > m.first * 0.6)) errors.push(`${name} should die away`);
}
if (errors.length) { console.error(`\n${errors.length} problem(s):\n- ${errors.join('\n- ')}`); process.exit(1); }
console.log('\nEvery oscillator runs, and every mistake stops one.');
process.exit(0);
