// How a starter project is checked. No page code here, so scripts/projects.mjs
// can walk every project through the real solver.
//
// A project is a list of steps. Building steps say what should be on the board:
//   place  { key, item }          put this part in
//   change { key, value: [..] }   give a part one of these values
//   remove { key }                take a part out
// so the board that a step expects is the sum of the steps up to it. A part
// counts wherever its leads reach the right strips, not only the exact holes named.
import { stripOf } from '../circuit/netlist.js';
import { RAILS, holeLabel, boardChecks, ledCurrent, periodOf } from '../sandbox/board.js';
import { dipPins } from '../circuit/netlist.js';
import { fmtR } from '../circuit/lessons.js';

const POLAR = ['LED', 'C'];
const list = (v) => (Array.isArray(v) ? v : [v]);
export const fmtVal = (type, v) => (type === 'R' ? fmtR(v) : +(v * 1e6).toFixed(2) + ' µF');
export const PART = { wire: 'wire', R: 'resistor', C: 'capacitor', LED: 'LED', 555: '555 chip' };

// "j10", or "the top + rail at column 10".
export const spot = ([row, col]) => (RAILS.includes(row) ? `the ${holeLabel([row, col])} at column ${col}` : `${row}${col}`);

// What the board should hold once step i is done (i = -1: before the first step).
export function expected(project, i) {
  const m = new Map(Object.entries(project.start || {}));
  for (const st of project.steps.slice(0, i + 1)) {
    if (st.kind === 'place') m.set(st.key, st.item);
    if (st.kind === 'change') m.set(st.key, { ...m.get(st.key), value: st.value });
    if (st.kind === 'remove') m.delete(st.key);
  }
  return m;
}
export const toItem = (key, it) => ({ ...it, ref: key, ...(it.value !== undefined ? { value: list(it.value)[0] } : {}) });
export const boardFor = (project, i) => [...expected(project, i)].map(([k, it]) => toItem(k, it));

// 'yes', or what is different: 'flipped', 'value' or 'place'.
export function compare(want, have) {
  if (want.type !== have.type) return 'place';
  if (want.type === '555') return want.col === have.col ? 'yes' : 'place';
  const [a, b] = want.pins.map((h) => stripOf(...h)), [c, d] = have.pins.map((h) => stripOf(...h));
  const straight = a === c && b === d, turned = a === d && b === c;
  if (!straight && !turned) return 'place';
  if (!straight && POLAR.includes(want.type)) return 'flipped';
  if (want.value !== undefined && !list(want.value).includes(have.value)) return 'value';
  return 'yes';
}

// Pairs up expected parts with parts on the board.
export function survey(project, i, items) {
  const left = [...items], found = new Map(), missing = [];
  for (const [key, want] of expected(project, i)) {
    const at = left.findIndex((it) => compare(want, it) === 'yes');
    if (at < 0) missing.push(key); else found.set(key, left.splice(at, 1)[0]);
  }
  return { found, missing, extra: left };
}

const where = (it) => (it.type === '555' ? `with pin 1 in column ${it.col}` : `from ${spot(it.pins[0])} to ${spot(it.pins[1])}`);

// Is this building step done? Returns { ok, msg } where msg says what is off, if anything.
export function checkBuild(project, i, items) {
  const st = project.steps[i], { found, missing, extra } = survey(project, i, items);
  if (st.kind === 'remove') {
    const gone = expected(project, i - 1).get(st.key);
    return { ok: !extra.some((it) => compare(gone, it) === 'yes'), msg: '' };
  }
  if (found.has(st.key)) return { ok: true, msg: '' };
  const want = expected(project, i).get(st.key), name = PART[want.type];
  const near = extra.filter((it) => it.type === want.type);
  const flipped = near.find((it) => compare(want, it) === 'flipped');
  if (flipped) return { ok: false, msg: `Right columns, but the ${name} is turned around. Pick Select, tap it, then press Flip.` };
  const value = near.find((it) => compare(want, it) === 'value');
  if (value && st.kind !== 'change') return { ok: false, msg: `Right place, but this ${name} is ${fmtVal(want.type, value.value)}. Pick Select, tap it, and change its value to ${fmtVal(want.type, list(want.value)[0])}.` };
  if (st.kind === 'change') return { ok: false, msg: '' };
  if (near.length) return { ok: false, msg: `Your ${name} goes ${where(near.at(-1))}. This step needs it ${where(want)}. Press Undo and try again.` };
  return { ok: false, msg: missing.length > 1 ? 'A part from an earlier step is missing. Reset the board to this step to get it back.' : '' };
}

// Earlier parts that have gone missing, for the measuring steps.
export const intact = (project, i, items) => !survey(project, i, items).missing.length;

// The instruction for a building step, written from the same data that checks it.
export function todo(project, i) {
  const st = project.steps[i];
  if (st.todo) return st.todo;
  const it = expected(project, st.kind === 'remove' ? i - 1 : i).get(st.key);
  if (st.kind === 'change') return `Pick Select and tap the ${PART[it.type]} marked with the ring. Change its value to ${list(st.value).map((v) => fmtVal(it.type, v)).join(' or ')}.`;
  if (st.kind === 'remove') return `Pick Select, tap the ${PART[it.type]} marked with the ring, then press Remove.`;
  if (it.type === '555') return `Pick 555 chip. Tap any hole in column ${it.col}, because that is where pin 1 goes.`;
  const [a, b] = it.pins.map(spot);
  if (it.type === 'wire') return `Pick Wire. Tap ${a}, then ${b}.`;
  if (it.type === 'R') return `Pick Resistor and set the value to ${fmtVal('R', list(it.value)[0])}. Tap ${a}, then ${b}.`;
  if (it.type === 'C') return `Pick Capacitor and set the value to ${fmtVal('C', list(it.value)[0])}. Tap ${a} for the + leg, then ${b} for the − leg.`;
  return `Pick LED. Tap ${a} for the long leg (+), then ${b} for the short leg (−).`;
}

// Which holes to ring for a step: [{ at, tag }].
export function targets(project, i) {
  const st = project.steps[i];
  if (st.kind === 'measure') return [{ at: st.at, tag: 'Red probe' }];
  if (!['place', 'change', 'remove'].includes(st.kind)) return [];
  const it = expected(project, st.kind === 'remove' ? i - 1 : i).get(st.key);
  if (it.type === '555') return [{ at: ['e', it.col], tag: 'Pin 1' }];
  if (st.kind !== 'place') return [{ at: it.pins[0], tag: 'This one' }];
  const [a, b] = POLAR.includes(it.type) ? ['+ leg', '− leg'] : ['1', '2'];
  return [{ at: it.pins[0], tag: a }, { at: it.pins[1], tag: b }];
}

// What the finished circuit is doing, for the repair step: LED currents in mA, blink period, warnings.
export function vitals(def, node, result, values = {}) {
  const leds = {};
  for (const p of def.parts.filter((x) => x.type === 'LED')) {
    const i = values[p.ref + '.burned'] ? null : ledCurrent(result, p.ref);
    let peak = 0, low = Infinity, rise = null;
    const end = i ? i.at(-1) * 1000 : 0;
    if (i) i.forEach((x, k) => { peak = Math.max(peak, x * 1000); if (result.time[k] > result.time.at(-1) / 2) low = Math.min(low, x * 1000); if (rise === null && end > 0.5 && x * 1000 > end * 0.63) rise = result.time[k]; });
    leds[p.ref] = { peak, low: i ? low : 0, end, rise };
  }
  const u = def.parts.find((p) => p.type === '555');
  const per = u && periodOf(result.time, result.v[node(...dipPins(u.col)[3])]);
  return { leds: Object.values(leds), period: per?.period ?? null, warnings: boardChecks(def, node, result, values).filter((c) => c.level !== 'info').length };
}
