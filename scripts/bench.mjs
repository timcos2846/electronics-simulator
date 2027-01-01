// Checks the diode and transistor bench lessons on the real solver. Run with `npm run bench`. It fails when
//   - a reading is not what the lesson says, on the healthy circuit or with a fault in it
//   - two faults with different answers look the same, both to the meter and to the eye
//   - the goal step can't be reached the way its instructions say, or is done before it is done
//   - the same parts, built by hand in the sandbox, don't behave, or the sandbox can't place them
import { LESSONS, defaults, boardItems } from '../src/circuit/lessons.js';
import { buildNetlist } from '../src/circuit/netlist.js';
import { Board, sandboxNetlist, boardChecks, ledCurrent, overloads } from '../src/sandbox/board.js';
import { run } from '../src/sim/engine.js';

const errors = [], bad = (m) => errors.push(m);
const near = (name, got, want, tol = 0.15) => { if (!(Math.abs(got - want) <= tol)) bad(`${name}: ${got?.toFixed?.(2)}, and the lesson says ${want}`); };
const lesson = (id) => LESSONS.find((l) => l.id === id);

async function solve(L, values, faults = []) {
  const { netlist, node } = buildNetlist(L.circuit, { faults, values, analysis: L.analysis(values), leak: L.leak });
  const r = await run(netlist);
  r.actual = { ...values }; for (const f of faults) if (f.kind === 'open') r.actual[f.ref] = 1e12;
  const at = (col) => { const n = node('f', col); return n === '0' ? 0 : r.v[n]?.at(-1) ?? 0; };
  return { at, stats: L.stats(r, node, L.circuit, values) };
}

// The goal, walked as the learner would. moves: [changed values, should it be done now?].
async function walk(L, moves) {
  const goal = L.steps.find((s) => s.kind === 'goal'), S = { stepState: {}, values: defaults(L) };
  for (const [change, done] of [[{}, false], ...moves]) {
    Object.assign(S.values, change);
    const s = (await solve(L, S.values)).stats, res = goal.check(s, S);
    console.log(`  ${JSON.stringify(change)}: ${res.msg}`);
    if (res.ok !== done) bad(`${L.id}: the goal is ${res.ok ? '' : 'not '}done after ${JSON.stringify(change)}`);
    if (s.ledPeak_mA > 60) bad(`${L.id}: the LED burns out after ${JSON.stringify(change)}`);
  }
}
// Every fault's readings, and that no two different answers share them all. `seen` is what a look at the board shows.
async function faults(L, cols, states, lit) {
  const st = L.steps.find((s) => s.kind === 'fault'), sigs = [];
  for (const f of [{ id: 'healthy', part: 'none', apply: [] }, ...st.faults]) {
    const list = [f.apply].flat(), sig = [list.some((x) => ['flip', 'bridge'].includes(x.kind)) ? 'visible' : ''];
    const out = {};
    for (const [name, v] of Object.entries(states)) {
      const s = await solve(L, { ...defaults(L), ...st.setValues, ...v }, list);
      out[name] = Object.fromEntries(cols.map((c) => [c, s.at(c)])); out[name].led = s.stats.led_mA;
      sig.push(...cols.map((c) => Math.round(s.at(c) / 0.35)), s.stats.led_mA > 1);
      console.log(`  ${f.id.padEnd(8)} ${name.padEnd(4)} ${cols.map((c) => `${c}: ${s.at(c).toFixed(2)} V`).join('  ')}  LED ${s.stats.led_mA.toFixed(1)} mA`);
    }
    if (!st.suspects.includes(f.part) && f.part !== 'none') bad(`${L.id}: ${f.part} is not a suspect`);
    for (const k of Object.keys(f.near || {})) if (!st.suspects.includes(k)) bad(`${L.id}: ${k} is not a suspect`);
    const twin = sigs.find(([p, s]) => p !== f.part && s === String(sig));
    if (twin) bad(`${L.id}: ${f.id} looks the same as ${twin[0]}`);
    sigs.push([f.part, String(sig)]);
    lit[f.id]?.(out);
  }
}

const D = lesson('diode'), Q = lesson('transistor');
console.log('Diodes and polarity');
const d = await solve(D, defaults(D));
near('after D1', d.at(15), 8.3, 0.06); near('LED +', d.at(21), 2, 0.1); near('LED current', d.stats.led_mA, 13.4, 0.2);
await walk(D, [[{ 'D1.rev': 1 }, false], [{ 'D1.rev': 0 }, false], [{ vcc: -9 }, false], [{ vcc: 9 }, true]]);
await faults(D, [10, 15, 21, 22], { on: {} }, {
  flip: (o) => near('D1 backwards, column 15', o.on[15], 0, 0.1),
  short: (o) => { near('D1 shorted, column 15', o.on[15], 9, 0.05); if (o.on.led < 10) bad('D1 shorted: the LED should light'); },
  r: (o) => { near('R1 open, column 15', o.on[15], 8.8); near('R1 open, column 21', o.on[21], 0, 0.1); },
  led: (o) => { near('LED dead, column 15', o.on[15], 8.7); near('LED dead, column 21', o.on[21], 8.7); near('LED dead, column 22', o.on[22], 0, 0.05); },
  w1: (o) => { if (o.on[22] < 5) bad('black wire broken: column 22 should float up'); },
});

console.log('Transistor as a switch');
const on = { vcc: 9, R1: 470, R2: 10e3, ctl: 1 }, q = await solve(Q, on), off = await solve(Q, { ...on, ctl: 0 });
near('base', q.at(20), 0.7, 0.08); near('collector on', q.at(21), 0, 0.15); near('collector off', off.at(21), 7.5, 0.3);
near('base current', q.stats.base_mA, 0.83, 0.02); near('LED current', q.stats.led_mA, 15, 0.8); near('LED current off', off.stats.led_mA, 0, 0.01);
near('gain', await solve(Q, { ...on, R2: 470e3 }).then((s) => s.stats.led_mA / s.stats.base_mA), 150, 15);
await walk(Q, [[{ R2: 1e6 }, false], [{ R2: 1e3 }, false], [{ R2: 10e3 }, false], [{ ctl: 0 }, false], [{ ctl: 1 }, true], [{ R2: 47e3 }, true], [{ R2: 100e3 }, false]]);
const bare = { ...on, R2: 0 };
if (!Q.wreck((await solve(Q, bare)).stats, bare) || Q.wreck({}, { ...bare, ctl: 0 }) || Q.wreck({}, on)) bad('Q1 should burn out with no base resistor and the control wire at +, and only then');
await faults(Q, [14, 19, 20, 21, 23], { on: {}, off: { ctl: 0 } }, {
  nores: (o) => near('no R2, base', o.on[20], 9, 0.05),
  short: (o) => { if (o.off.led < 10) bad('Q1 shorted: the LED should stay lit'); near('Q1 shorted, base', o.on[20], 0.7, 0.1); },
  emitter: (o) => { if (o.on[19] < 8 || o.on[20] < 8) bad('emitter wire broken: emitter and base should float above 8 V'); },
  r2: (o) => near('R2 open, base', o.on[20], 0, 0.05),
  led: (o) => { near('LED dead, base', o.on[20], 0.7, 0.1); near('LED dead, collector', o.on[21], 0, 0.05); near('LED dead, column 23', o.on[23], 9, 0.05); },
});

// ---------- the sandbox ----------
console.log('Sandbox');
async function build(items, values = {}) {
  const b = new Board(); for (const it of items) { const err = b.add(it); if (err) bad(`sandbox: ${it.ref ?? it.type}: ${err}`); }
  const def = b.def(), { netlist, node } = sandboxNetlist(def, values), r = await run(netlist);
  return { b, over: overloads(def, node, r, values).map((o) => o.ref), checks: boardChecks(def, node, r, values), i: (ref) => (ledCurrent(r, ref)?.at(-1) ?? 0) * 1000 };
}
const swap = (items, ref, f) => items.map((it) => (it.ref === ref ? f(it) : it)), flip = (it) => ({ ...it, pins: [...it.pins].reverse() });
const di = boardItems(D.circuit), tr = boardItems(Q.circuit);
for (const [name, items, test] of [
  ['diode', di, (s) => near('sandbox diode, mA', s.i('D1'), 13.4, 0.3)],
  ['diode backwards', swap(di, 'D1', flip), (s) => { near('sandbox diode backwards, mA', s.i('D1'), 0, 0.01); if (!s.checks.some((c) => c.ref === 'D1' && c.level === 'info')) bad('sandbox: nothing says that the diode blocks'); }],
  ['transistor', tr, (s) => { near('sandbox base, mA', s.i('Q1b'), 0.83, 0.03); near('sandbox collector, mA', s.i('Q1c'), 14.7, 0.5); if (s.checks.length) bad(`sandbox: a good switch gets a warning: ${s.checks[0].text}`); }],
  ['transistor backwards', swap(tr, 'Q1', flip), (s) => { if (s.checks.some((c) => c.level === 'ok')) bad('?'); }],
  ['no base resistor', swap(tr, 'R2', (it) => ({ type: 'wire', ref: 'R2', pins: it.pins, color: 0 })), (s) => { if (!s.over.includes('Q1')) bad('sandbox: Q1 survives without a base resistor'); if (!s.checks.some((c) => /base goes straight to \+/.test(c.text))) bad('sandbox: no warning about the missing base resistor'); }],
  ['diode across the battery', [{ type: 'DIODE', ref: 'D1', pins: [['top+', 10], ['top-', 10]] }], (s) => { if (!s.over.includes('D1')) bad('sandbox: a diode straight across the battery survives'); }],
  ['collector straight to +', [{ type: 'NPN', ref: 'Q1', pins: [['f', 9], ['f', 10], ['f', 11]] }, { type: 'wire', pins: [['top+', 11], ['j', 11]] }, { type: 'wire', pins: [['top-', 9], ['j', 9]] }, { type: 'R', value: 1000, pins: [['top+', 10], ['j', 10]] }], (s) => { if (!s.over.includes('Q1')) bad('sandbox: a transistor straight across the battery survives'); }],
  ['lone transistor', [{ type: 'NPN', pins: [['f', 9], ['f', 10], ['f', 11]] }], (s) => { if (s.checks.length !== 3) bad('sandbox: a lone transistor should have three loose legs'); }],
  ['lone diode', [{ type: 'DIODE', pins: [['f', 9], ['f', 12]] }], () => {}],
]) { const s = await build(items); console.log(`  ${name.padEnd(25)} ${s.over.length ? `burns ${s.over}` : 'survives'}${s.checks.map((c) => `\n      ${c.level}: ${c.text}`).join('')}`); test(s); }
for (const pins of [[['f', 1], ['f', 0], ['f', -1]], [['f', 5], ['f', 7], ['f', 9]], [['f', 5], ['g', 6], ['f', 7]], [['f', 5], ['f', 6]].concat([['f', 5]]), [['top+', 3], ['top+', 4], ['top+', 5]]]) if (!new Board().check({ type: 'NPN', pins })) bad(`sandbox: a transistor fits at ${JSON.stringify(pins)}`);

if (errors.length) { console.error('\n' + errors.map((m) => `✗ ${m}`).join('\n')); process.exit(1); }
console.log('\n✓ Both lessons and the new sandbox parts behave as the text says.');
process.exit(0);
