// The free-build sandbox: a list of parts and wires that the learner places by
// hand. It produces the same { battery, parts, wires } description the lessons
// use, so the netlist comes from real strip connections in both places.
import { buildNetlist, stripOf, dipPins } from '../circuit/netlist.js';
import { COLS } from '../scene/breadboard.js';

export const MAIN_ROWS = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i', 'j'];
export const RAILS = ['top+', 'top-', 'bot-', 'bot+'];
export const BATTERY = { v: 9, plus: ['top+', 1], minus: ['top-', 2] };

export const R_VALUES = [10, 47, 100, 220, 330, 470, 1e3, 2.2e3, 4.7e3, 10e3, 22e3, 47e3, 100e3, 220e3, 470e3, 1e6];
export const C_VALUES = [0.1e-6, 1e-6, 4.7e-6, 10e-6, 47e-6, 100e-6, 470e-6];
export const WIRE_COLORS = { red: 0xd8352a, black: 0x222222, yellow: 0xe8b923, orange: 0xe87a23, green: 0x2f9e4f, blue: 0x2f6fd0 };

// Rails have gaps every sixth hole and none at the very ends (matches the printed board).
export function isHole(row, col) {
  if (col < 1 || col > COLS) return false;
  if (MAIN_ROWS.includes(row)) return true;
  if (RAILS.includes(row)) return col % 6 !== 0 && col > 2 && col < COLS - 1;
  return false;
}

export const holeKey = (row, col) => `${row}${col}`;
export function holeLabel([row, col]) {
  if (RAILS.includes(row)) return `${row.startsWith('top') ? 'top' : 'bottom'} ${row.endsWith('+') ? '+' : '−'} rail`;
  return `${row}${col}`;
}

// Every hole a placed item puts a lead into.
export function leadsOf(item) {
  if (item.type === '555') return Object.values(dipPins(item.col));
  return item.pins;
}

export class Board {
  constructor() { this.items = []; this.undoStack = []; }

  // items: { ref, type: 'wire'|'R'|'C'|'LED'|'555', pins?, col?, value?, color? }
  get parts() { return this.items.filter((i) => i.type !== 'wire'); }
  get wires() { return this.items.filter((i) => i.type === 'wire'); }

  occupied() {
    const m = new Map();
    m.set(holeKey(...BATTERY.plus), 'battery +'); m.set(holeKey(...BATTERY.minus), 'battery −');
    for (const it of this.items) for (const h of leadsOf(it)) m.set(holeKey(...h), it.ref);
    return m;
  }

  nextRef(type) {
    const prefix = { wire: 'W', R: 'R', C: 'C', LED: 'D', '555': 'U' }[type];
    let n = 1;
    const used = new Set(this.items.map((i) => i.ref));
    while (used.has(prefix + n)) n++;
    return prefix + n;
  }

  // Returns an error message, or null if the item can go there.
  check(item) {
    const occ = this.occupied();
    const leads = leadsOf(item);
    for (const h of leads) {
      if (!isHole(...h)) return item.type === '555' ? 'The chip would hang off the end of the board.' : `There is no hole at ${holeLabel(h)}.`;
      if (occ.has(holeKey(...h))) return `${holeLabel(h)} already holds a lead of ${occ.get(holeKey(...h))}. Each hole takes one lead.`;
    }
    if (item.type !== '555') {
      const [a, b] = item.pins;
      if (a[0] === b[0] && a[1] === b[1]) return 'Pick a different hole for the second lead.';
      const span = Math.hypot(a[1] - b[1], rowIndex(a[0]) - rowIndex(b[0]));
      const max = { R: 10, C: 4, LED: 3 }[item.type];
      if (max && span > max) return `${{ R: 'A resistor', C: 'A capacitor', LED: 'An LED' }[item.type]}'s legs only reach about ${max} holes. Use a wire to go further.`;
    }
    return null;
  }

  add(item) {
    const err = this.check(item);
    if (err) return err;
    this.snapshot();
    this.items.push({ ...item, ref: item.ref || this.nextRef(item.type) });
    return null;
  }
  remove(ref) { this.snapshot(); this.items = this.items.filter((i) => i.ref !== ref); }
  update(ref, patch) { this.snapshot(); Object.assign(this.items.find((i) => i.ref === ref), patch); }
  clear() { this.snapshot(); this.items = []; }
  get(ref) { return this.items.find((i) => i.ref === ref); }

  snapshot() { this.undoStack.push(JSON.stringify(this.items)); if (this.undoStack.length > 60) this.undoStack.shift(); }
  undo() { if (!this.undoStack.length) return false; this.items = JSON.parse(this.undoStack.pop()); return true; }

  load(items) { this.snapshot(); this.items = items.map((i) => ({ ...i })); }
  toJSON() { return { v: 1, items: this.items }; }

  // Same shape the lessons use.
  def() {
    const wireRefs = this.wires.map((w) => w.ref);
    const wires = this.wires.map((w) => [...w.pins[0], ...w.pins[1], w.color]);
    const parts = this.parts.map((p) => (p.type === '555' ? { ref: p.ref, type: '555', col: p.col } : { ref: p.ref, type: p.type, value: p.value, pins: p.pins }));
    return { title: 'Sandbox circuit', battery: BATTERY, wires, wireRefs, parts, labels: {} };
  }
}

const rowIndex = (r) => (MAIN_ROWS.includes(r) ? MAIN_ROWS.indexOf(r) : r.startsWith('top') ? -2 : 11);

// Picks how long to simulate: long enough for the slowest R x C to settle or
// for a 555 to cycle a few times, capped so one edit never stalls the page.
export function analysisFor(def) {
  const Rs = def.parts.filter((p) => p.type === 'R').map((p) => p.value);
  const Cs = def.parts.filter((p) => p.type === 'C').map((p) => p.value);
  if (!Cs.length) return { step: 1e-4, tstop: 2e-3, capped: false };
  const tau = Math.max(...Cs) * Math.max(...Rs, 1e3);
  const want = 6 * tau;
  const tstop = Math.min(Math.max(want, 5e-3), 4);
  return { step: tstop / 2000, tstop, capped: want > 4 };
}

// Builds the netlist, or explains why the circuit can't be simulated.
export function sandboxNetlist(def, values) {
  const analysis = analysisFor(def);
  const built = buildNetlist(def, { values, analysis, sense: true, rint: 1.5, leak: true });
  return { ...built, analysis };
}

// Checks a learner would want flagged before or after solving. Returns
// [{ level: 'stop'|'warn'|'info', ref?, text }].
export function boardChecks(def, node, result, values) {
  const out = [];
  const plus = node(...def.battery.plus), minus = node(...def.battery.minus);
  if (plus === minus) {
    out.push({ level: 'stop', text: 'Short circuit: wires join the + rail straight to the − rail. A real battery would get hot and drain in minutes. Remove the wire that makes the short.' });
    return out;
  }
  for (const p of def.parts) {
    if (p.type === '555') {
      const pin = dipPins(p.col), n = (k) => node(...pin[k]);
      if (n(8) !== plus) out.push({ level: 'warn', ref: p.ref, text: `${p.ref} pin 8 (VCC) is not connected to +. The chip has no power.` });
      if (n(1) !== minus) out.push({ level: 'warn', ref: p.ref, text: `${p.ref} pin 1 (GND) is not connected to −. The chip has no return path.` });
      if (n(4) !== plus) out.push({ level: 'warn', ref: p.ref, text: `${p.ref} pin 4 (RESET) is not tied to +. Low, it holds the chip off. Loose, a real chip may stop or reset at random.` });
      if (n(2) !== n(6) && n(8) === plus) out.push({ level: 'info', ref: p.ref, text: `${p.ref} pins 2 and 6 are on different nets. For a blinker, join them to the timing capacitor.` });
      continue;
    }
    const a = node(...p.pins[0]), b = node(...p.pins[1]);
    if (stripOf(...p.pins[0]) === stripOf(...p.pins[1])) out.push({ level: 'warn', ref: p.ref, text: `${p.ref} has both legs in the same connected strip, so it is bypassed. Move one leg to another column.` });
    else if (a === b) out.push({ level: 'warn', ref: p.ref, text: `${p.ref} has both legs on the same net (a wire joins them), so no current flows through it.` });
  }
  if (!result) return out;
  const V = (n) => (n === '0' ? 0 : result.v[n]?.at(-1) ?? 0);
  for (const p of def.parts) {
    if (p.type === 'LED' && !values[p.ref + '.burned']) {
      const vd = V(node(...p.pins[0])) - V(node(...p.pins[1]));
      if (vd < -1) out.push({ level: 'warn', ref: p.ref, text: `${p.ref} is in backwards: its long leg (+) is ${(-vd).toFixed(1)} V lower than its short leg. LEDs only conduct one way. Select it and press Flip.` });
    }
    if (p.type === 'C') {
      const vd = V(node(...p.pins[0])) - V(node(...p.pins[1]));
      if (vd < -0.5) out.push({ level: 'warn', ref: p.ref, text: `${p.ref} is an electrolytic in backwards (${vd.toFixed(1)} V across it). In real life it would leak and could burst. The stripe marks the − leg.` });
    }
  }
  return out;
}

// LED current in mA over time, from the sense sources.
export function ledCurrent(result, ref) {
  return result.v[`i(vs${ref.toLowerCase()})`] || null;
}

// Period of a periodic trace and its rising edges, or null.
export function periodOf(time, v) {
  if (!v) return null;
  let mx = -Infinity, mn = Infinity;
  for (const x of v) { if (x > mx) mx = x; if (x < mn) mn = x; }
  if (mx - mn < 1) return null;
  const mid = (mx + mn) / 2, rises = [];
  for (let i = 1; i < v.length; i++) if (v[i - 1] < mid && v[i] >= mid) rises.push(time[i]);
  return rises.length >= 3 ? { period: (rises.at(-1) - rises[1]) / (rises.length - 2), rises } : null;
}
