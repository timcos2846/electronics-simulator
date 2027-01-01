// The free-build sandbox: a list of parts and wires that the learner places by
// hand. It produces the same { battery, parts, wires } description the lessons
// use, so the netlist comes from real strip connections in both places.
import { buildNetlist, stripOf, dipPins } from '../circuit/netlist.js';
import { COLS, hole } from '../scene/breadboard.js';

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

  // items: { ref, type: 'wire'|'R'|'C'|'LED'|'DIODE'|'NPN'|'555', pins?, col?, value?, color? }
  // pins: [+, −] for a part with polarity ([plain end, band] for a diode), [emitter, base, collector] for an NPN.
  get parts() { return this.items.filter((i) => i.type !== 'wire'); }
  get wires() { return this.items.filter((i) => i.type === 'wire'); }

  occupied() {
    const m = new Map();
    m.set(holeKey(...BATTERY.plus), 'battery +'); m.set(holeKey(...BATTERY.minus), 'battery −');
    for (const it of this.items) for (const h of leadsOf(it)) m.set(holeKey(...h), it.ref);
    return m;
  }

  nextRef(type) {
    const prefix = { wire: 'W', R: 'R', C: 'C', LED: 'D', DIODE: 'D', NPN: 'Q', '555': 'U' }[type];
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
    if (item.type === 'NPN') {
      const [e, b, c] = item.pins, d = b[1] - e[1];
      if (item.pins.length !== 3 || e[0] !== b[0] || b[0] !== c[0] || !MAIN_ROWS.includes(b[0]) || Math.abs(d) !== 1 || c[1] - b[1] !== d) return 'The three legs go in three neighboring holes of one row.';
    } else if (item.type !== '555') {
      const [a, b] = item.pins;
      if (a[0] === b[0] && a[1] === b[1]) return 'Pick a different hole for the second lead.';
      const span = hole(...a).distanceTo(hole(...b)); // in hole spacings, as on the real board
      const max = { R: 12, DIODE: 12, C: 5, LED: 3 }[item.type];
      if (max && span > max + 0.01) return `${{ R: 'A resistor', DIODE: 'A diode', C: 'A capacitor', LED: 'An LED' }[item.type]}'s legs only reach about ${max} holes. Use a wire to go further.`;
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

// Picks how long to simulate: long enough for the slowest R x C to settle or
// for a 555 to cycle a few times, capped so one edit never stalls the page.
export const MAX_RUN = 8; // seconds
export function analysisFor(def) {
  const Rs = def.parts.filter((p) => p.type === 'R').map((p) => p.value);
  const Cs = def.parts.filter((p) => p.type === 'C').map((p) => p.value);
  if (!Cs.length) return { step: 1e-4, tstop: 2e-3, capped: false };
  const tau = Math.max(...Cs) * Math.max(...Rs, 1e3);
  const want = 6 * tau;
  const tstop = Math.min(Math.max(want, 5e-3), MAX_RUN);
  return { step: tstop / 2000, tstop, capped: want > MAX_RUN };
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
    if (p.type === 'NPN') {
      const [e, b, c] = p.pins.map((h) => node(...h)), warn = (text) => out.push({ level: 'warn', ref: p.ref, text: `${p.ref}${text}` });
      const alone = (h) => !def.parts.some((q) => q !== p && leadsOf(q).some((x) => stripOf(...x) === stripOf(...h))) && !def.wires.some((w) => [stripOf(w[0], w[1]), stripOf(w[2], w[3])].includes(stripOf(...h)));
      if (b === e) warn(' has its base and emitter on the same net, so it can never turn on.');
      else if (b === c && b !== plus) warn(' has its base and collector on the same net, so it acts as a plain diode, not a switch.');
      else if (c === e) warn(' has its collector and emitter on the same net, so it is bypassed.');
      else if (b === plus) warn('\'s base goes straight to +. Put a resistor in series with the base, such as 10 kΩ, or the transistor burns out.');
      else for (const [i, n] of ['emitter', 'base', 'collector'].entries()) if (alone(p.pins[i])) warn(`'s ${n} is not connected to anything yet.`);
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
    if (p.type === 'DIODE' && !values[p.ref + '.burned']) {
      const vd = V(node(...p.pins[0])) - V(node(...p.pins[1]));
      if (vd < -1) out.push({ level: 'info', ref: p.ref, text: `${p.ref} is blocking: its band end is ${(-vd).toFixed(1)} V higher than its plain end. That is right for protection. If you want current here, select it and press Flip.` });
    }
    if (p.type === 'NPN' && !values[p.ref + '.burned']) {
      const [e, , c] = p.pins.map((h) => V(node(...h)));
      if (c - e < -0.5) out.push({ level: 'warn', ref: p.ref, text: `${p.ref} looks backwards: its emitter is ${(e - c).toFixed(1)} V higher than its collector. On an NPN the collector faces +. Select it and press Flip.` });
    }
    if (p.type === 'C') {
      const vd = V(node(...p.pins[0])) - V(node(...p.pins[1]));
      if (vd < -0.5) out.push({ level: 'warn', ref: p.ref, text: `${p.ref} is an electrolytic in backwards (${vd.toFixed(1)} V across it). In real life it would leak and could burst. The stripe marks the − leg.` });
    }
  }
  return out;
}

// Current in amps over time, from the sense sources. An LED or diode goes by its ref (D1), a transistor by Q1b or Q1c.
export function ledCurrent(result, ref) {
  return result.v[`i(vs${ref.toLowerCase()})`] || null;
}

// Parts that could not survive this run: [{ ref, text }]. A brief surge is forgiven, a lasting one is not.
export function overloads(def, node, result, values) {
  const out = [], t = result.time, need = Math.min(0.02, (t.at(-1) - t[0]) * 0.3);
  const lasts = (bad) => { let sum = 0; for (let i = 1; i < t.length; i++) if (bad(i)) { sum += t[i] - t[i - 1]; if (sum >= need) return true; } return false; };
  const v = (n, i) => (n === '0' ? 0 : result.v[n]?.[i] ?? 0);
  for (const p of def.parts) {
    if (values[p.ref + '.burned']) continue;
    const i = ledCurrent(result, p.ref);
    if (p.type === 'DIODE' && i && lasts((k) => i[k] > 3)) out.push({ ref: p.ref, text: `Pop! Over 3 A went through ${p.ref} and burned it out. A 1N4001 is rated for 1 A. A diode does not limit current, so put a resistor or another load in series, then select the diode and press Replace.` });
    if (p.type !== 'NPN') continue;
    const ib = ledCurrent(result, p.ref + 'b'), ic = ledCurrent(result, p.ref + 'c'), [e, , c] = p.pins.map((h) => node(...h));
    if (!ib || !ic) continue;
    if (lasts((k) => ib[k] > 0.1)) out.push({ ref: p.ref, text: `Pop! Nothing limited the current into ${p.ref}'s base, and it burned out. Put a resistor in series with the base, such as 10 kΩ, then select the transistor and press Replace.` });
    else if (lasts((k) => ic[k] > 0.3 || ic[k] * (v(c, k) - v(e, k)) > 1)) out.push({ ref: p.ref, text: `Pop! Too much current went through ${p.ref} from collector to emitter, and it overheated. A 2N3904 is rated for 200 mA. Put a resistor or another load in series with the collector, then select the transistor and press Replace.` });
  }
  return out;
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
