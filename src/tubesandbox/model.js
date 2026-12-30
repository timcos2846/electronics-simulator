// Tube sandbox: a turret board the learner wires by hand. Every connection
// point is a turret (or a tube-socket lug); leads and wires join points, and
// any number of leads can share a turret, as on a real point-to-point build.
import { TRIODE_12AX7 } from '../sim/models.js';

export const COLS = 10;
const colX = (i) => -24 + 6.5 * i;
const ROW_Z = { 'B+': -4, A: 4, B: 12, GND: 20 };

// name -> { x, z, net?: fixed SPICE node, kind }
export const POINTS = (() => {
  const p = {};
  for (let i = 0; i < COLS; i++) {
    p[`B+${i + 1}`] = { x: colX(i), z: ROW_Z['B+'], net: 'bplus', kind: 'bplus' };
    p[`A${i + 1}`] = { x: colX(i), z: ROW_Z.A, kind: 'free' };
    p[`B${i + 1}`] = { x: colX(i), z: ROW_Z.B, kind: 'free' };
    p[`GND${i + 1}`] = { x: colX(i), z: ROW_Z.GND, net: '0', kind: 'gnd' };
  }
  p.IN = { x: -31, z: 8, net: 'in', kind: 'jack' };
  p.OUT = { x: 40, z: 8, net: 'out', kind: 'jack' };
  return p;
})();

// The 12AX7 socket sits behind the board; its six signal lugs are points too.
// Pin numbers follow the real 9-pin socket (heaters on 4, 5 and 9 are prewired).
export const TUBE_POS = { x: -2, z: -15 };
export const SOCKET = { 'V1b plate': 1, 'V1b grid': 2, 'V1b cathode': 3, 'V1a plate': 6, 'V1a grid': 7, 'V1a cathode': 8 };
for (const [name, pin] of Object.entries(SOCKET)) {
  const a = (pin / 9) * Math.PI * 2;
  POINTS[name] = { x: TUBE_POS.x + 6.6 * Math.cos(a), z: TUBE_POS.z + 6.6 * Math.sin(a), net: 'v1' + name[2] + { plate: 'p', grid: 'g', cathode: 'k' }[name.split(' ')[1]], kind: 'socket', pin };
}

export function pointLabel(name) {
  const p = POINTS[name];
  if (!p) return name;
  if (p.kind === 'bplus') return `B+ bus (turret ${name.slice(2)})`;
  if (p.kind === 'gnd') return `ground bus (turret ${name.slice(3)})`;
  if (p.kind === 'socket') return `${name} (pin ${p.pin})`;
  if (p.kind === 'jack') return name === 'IN' ? 'input jack' : 'output jack';
  return `turret ${name}`;
}

export const R_VALUES = [1e3, 1.5e3, 2.2e3, 2.7e3, 4.7e3, 10e3, 22e3, 47e3, 68e3, 100e3, 150e3, 220e3, 470e3, 1e6];
export const FILM_VALUES = [1e-9, 4.7e-9, 10e-9, 22e-9, 47e-9, 100e-9];
export const ELYT_VALUES = [1e-6, 4.7e-6, 10e-6, 22e-6, 47e-6];
export const WIRE_COLORS = { red: 0xd8352a, yellow: 0xe8b923, blue: 0x2f6fd6, green: 0x2fa04a, white: 0xd0d3d8, black: 0x222222 };
const PREFIX = { wire: 'W', R: 'R', film: 'C', elyt: 'C' };
const NAME = { wire: 'wire', R: 'resistor', film: 'film capacitor', elyt: 'electrolytic capacitor' };
export const typeName = (t) => NAME[t];

export class TubeBoard {
  constructor() { this.items = []; this.undoStack = []; }
  get parts() { return this.items.filter((i) => i.type !== 'wire'); }
  get wires() { return this.items.filter((i) => i.type === 'wire'); }
  occupied() { return new Map(); } // turrets take many leads
  nextRef(type) {
    const used = new Set(this.items.map((i) => i.ref));
    let n = 1; while (used.has(PREFIX[type] + n)) n++;
    return PREFIX[type] + n;
  }
  check(item) {
    const [a, b] = item.pins;
    if (!POINTS[a] || !POINTS[b]) return 'Pick a turret or a socket lug.';
    if (a === b) return 'Pick a different turret for the other end.';
    const d = Math.hypot(POINTS[a].x - POINTS[b].x, POINTS[a].z - POINTS[b].z);
    if (item.type !== 'wire' && d > 20) return `A ${NAME[item.type]}'s leads only reach about three turrets. Run a wire to get further.`;
    if (this.items.some((i) => i.type === item.type && i.value === item.value && new Set([...i.pins, a, b]).size === 2)) return 'There is already an identical part between those two points.';
    return null;
  }
  add(item) {
    const err = this.check(item); if (err) return err;
    this.snapshot(); this.items.push({ ...item, ref: item.ref || this.nextRef(item.type) }); return null;
  }
  remove(ref) { this.snapshot(); this.items = this.items.filter((i) => i.ref !== ref); }
  update(ref, patch) { this.snapshot(); Object.assign(this.items.find((i) => i.ref === ref), patch); }
  clear() { this.snapshot(); this.items = []; }
  get(ref) { return this.items.find((i) => i.ref === ref); }
  snapshot() { this.undoStack.push(JSON.stringify(this.items)); if (this.undoStack.length > 60) this.undoStack.shift(); }
  undo() { if (!this.undoStack.length) return false; this.items = JSON.parse(this.undoStack.pop()); return true; }
  load(items) { this.snapshot(); this.items = []; for (const i of items) this.items.push({ ...i, ref: i.ref || this.nextRef(i.type) }); }
  toJSON() { return { v: 1, items: this.items }; }
  def() { return { items: this.items }; }
}

class Union {
  constructor() { this.p = new Map(); }
  find(a) { if (!this.p.has(a)) this.p.set(a, a); let r = a; while (this.p.get(r) !== r) r = this.p.get(r); this.p.set(a, r); return r; }
  join(a, b) { const ra = this.find(a), rb = this.find(b); if (ra === rb) return; if (rb === '0' || (rb === 'bplus' && ra !== '0')) this.p.set(ra, rb); else this.p.set(rb, ra); }
}

// Maps every point to a SPICE node, following wires. Fixed nets keep their names.
export function nodesOf(items) {
  const u = new Union();
  for (const [name, p] of Object.entries(POINTS)) u.find(p.net ?? name);
  for (const w of items.filter((i) => i.type === 'wire')) u.join(POINTS[w.pins[0]].net ?? w.pins[0], POINTS[w.pins[1]].net ?? w.pins[1]);
  const names = new Map(); let n = 0;
  const fixed = new Set(['0', 'bplus', 'in', 'out', 'v1ap', 'v1ag', 'v1ak', 'v1bp', 'v1bg', 'v1bk']);
  return (point) => {
    const r = u.find(POINTS[point].net ?? point);
    if (fixed.has(r)) return r;
    if (!names.has(r)) names.set(r, 't' + ++n);
    return names.get(r);
  };
}

// analysis: 'op' (hot), 'cold' (heaters off, no emission), 'tran' (6 V, 100 Hz sine in)
// or 'small' (10 mV, 1 kHz sine in, for the small-signal gain).
export function tubeSandboxNetlist(items, { bplus, analysis }) {
  const node = nodesOf(items);
  const lines = ['* tube sandbox', TRIODE_12AX7, '.options rshunt=1e9'];
  // Power supply: the bleeder and filter are modelled in JS for warm-up and discharge;
  // here the supply has a little internal resistance so a short is survivable.
  const N = (pt) => node(pt);
  lines.push(`VB bsrc 0 ${bplus}`, `Rps bsrc ${N('B+1')} 2k`);
  lines.push(`VIN insrc 0 ${analysis === 'tran' ? 'SIN(0 6 100)' : analysis === 'small' ? 'SIN(0 0.01 1000)' : 0}`, `Rin insrc ${N('IN')} 1k`, `Rout ${N('OUT')} 0 1Meg`);
  if (analysis !== 'cold') lines.push(`X1 ${N('V1a plate')} ${N('V1a grid')} ${N('V1a cathode')} 12AX7`, `X2 ${N('V1b plate')} ${N('V1b grid')} ${N('V1b cathode')} 12AX7`);
  for (const it of items) {
    const a = node(it.pins[0]), b = node(it.pins[1]);
    if (it.type === 'R') lines.push(`R${it.ref} ${a} ${b} ${it.value}`);
    if (it.type === 'film' || it.type === 'elyt') lines.push(`C${it.ref}_${it.type} ${a} ${b} ${it.value}`);
  }
  const all = new Set(Object.keys(POINTS).map(node));
  for (const n of all) if (n !== '0') lines.push(`Rleak_${n} ${n} 0 1e9`);
  lines.push(analysis === 'tran' ? '.tran 20u 40m' : analysis === 'small' ? '.tran 5u 8m' : '.op', '.end');
  return { netlist: lines.join('\n'), node };
}

// Overall transfer curve, input volts -> output volts, from the transient run.
export function transferCurve(r, node) {
  const start = r.time.findIndex((t) => t >= 0.03);
  const vin = r.v[node('IN')], vout = node('OUT') === '0' ? null : r.v[node('OUT')];
  if (!vin || !vout || start < 0) return null;
  const pts = [];
  for (let i = start; i < r.time.length; i++) pts.push([vin[i] * 1, vout[i]]);
  pts.sort((a, b) => a[0] - b[0]);
  return pts;
}

// Small-signal voltage gain IN -> OUT from the 'small' run (negative = inverted).
export function smallGain(r, node) {
  const vin = r.v[node('IN')], n = node('OUT'), vout = n === '0' ? null : r.v[n];
  if (!vin || !vout) return 0;
  const start = r.time.findIndex((t) => t >= 0.004);
  let mi = 0, mo = 0; for (let i = start; i < vin.length; i++) { mi += vin[i]; mo += vout[i]; }
  const k = vin.length - start; mi /= k; mo /= k;
  let sio = 0, sii = 0, soo = 0;
  for (let i = start; i < vin.length; i++) { const a = vin[i] - mi, b = vout[i] - mo; sio += a * b; sii += a * a; soo += b * b; }
  if (sii === 0) return 0;
  return Math.sign(sio) * Math.sqrt(soo / sii);
}

// Checks that teach: returns [{ level, ref?, text }].
export function tubeChecks(items, node, op, bplus) {
  const out = [];
  if (node('B+1') === '0') return [{ level: 'stop', text: 'Short circuit: a wire joins B+ straight to ground. In a real amp that blows the fuse, or worse. Remove it.' }];
  const V = (n) => (n === '0' ? 0 : op?.[n] ?? 0);
  // DC paths: resistors and wires only (capacitors block DC).
  const dcNeighbours = new Map();
  const link = (a, b) => { for (const [x, y] of [[a, b], [b, a]]) { if (!dcNeighbours.has(x)) dcNeighbours.set(x, new Set()); dcNeighbours.get(x).add(y); } };
  for (const it of items) if (it.type === 'R') link(node(it.pins[0]), node(it.pins[1]));
  const reachesGround = (start) => {
    const seen = new Set([start]), q = [start];
    while (q.length) { const n = q.pop(); if (n === '0') return true; for (const m of dcNeighbours.get(n) || []) if (!seen.has(m)) { seen.add(m); q.push(m); } }
    return false;
  };
  const used = (n) => items.some((it) => it.pins.some((p) => node(p) === n));
  for (const half of ['a', 'b']) {
    const p = node(`V1${half} plate`), g = node(`V1${half} grid`), k = node(`V1${half} cathode`);
    const name = `V1${half}`;
    if (!used(p) && !used(g) && !used(k)) continue;
    if (p === 'bplus') out.push({ level: 'warn', text: `${name}'s plate is wired straight to B+. With no plate resistor there is nothing to develop a signal across, so the stage gives no gain.` });
    else if (!reachesGround(p) && V(p) < 5) out.push({ level: 'warn', text: `${name}'s plate has no path to B+. Add a plate resistor (100 kΩ is classic) from the plate to the B+ bus.` });
    if (g !== '0' && g !== k && !reachesGround(g)) out.push({ level: 'warn', text: `${name}'s grid has no DC path to ground. A floating grid collects charge and the stage blocks up. Add a grid leak resistor (1 MΩ) from the grid to ground.` });
    if (k === '0' && g === '0') out.push({ level: 'info', text: `${name}'s grid and cathode are both grounded, so the stage has no input.` });
    else if (k === '0') out.push({ level: 'info', text: `${name}'s cathode goes straight to ground, so there is no bias. The grid will conduct on loud notes and distort. A 1.5 kΩ cathode resistor sets a classic bias.` });
  }
  for (const it of items) {
    const a = node(it.pins[0]), b = node(it.pins[1]);
    if (a === b && it.type !== 'wire') { out.push({ level: 'warn', ref: it.ref, text: `${it.ref} has both leads on the same connection, so it does nothing.` }); continue; }
    if (!op) continue;
    const v = V(a) - V(b);
    if (it.type === 'R') {
      const w = (v * v) / it.value;
      if (w > 1) out.push({ level: 'warn', ref: it.ref, text: `${it.ref} is dissipating ${w.toFixed(1)} W. A typical amp resistor is rated 1 W or less, so it would cook and could burn the board. Use a bigger value.` });
    }
    if (it.type === 'elyt' && v < -0.5) out.push({ level: 'warn', ref: it.ref, text: `${it.ref} is an electrolytic in backwards (${v.toFixed(1)} V across it). The stripe marks the − lead. Select it and press Flip.` });
    if (it.type === 'elyt' && Math.abs(v) > 50) out.push({ level: 'warn', ref: it.ref, text: `${it.ref} has ${Math.abs(v).toFixed(0)} V across it. Small cathode-bypass electrolytics are rated 25 to 50 V. Put film caps where high voltage sits.` });
  }
  return out;
}

// The lesson preamp, as an example to load and modify.
export const EXAMPLES = {
  one: { title: 'One gain stage', items: [
    { type: 'wire', pins: ['IN', 'A2'], color: WIRE_COLORS.white },
    { type: 'wire', pins: ['A2', 'V1a grid'], color: WIRE_COLORS.yellow },
    { type: 'R', pins: ['A2', 'GND2'], value: 1e6 },
    { type: 'wire', pins: ['V1a cathode', 'B3'], color: WIRE_COLORS.green },
    { type: 'R', pins: ['B3', 'GND3'], value: 1.5e3 },
    { type: 'elyt', pins: ['B3', 'GND4'], value: 22e-6 },
    { type: 'wire', pins: ['V1a plate', 'A4'], color: WIRE_COLORS.blue },
    { type: 'R', pins: ['B+4', 'A4'], value: 100e3 },
    { type: 'film', pins: ['A4', 'A6'], value: 22e-9 },
    { type: 'R', pins: ['A6', 'GND6'], value: 1e6 },
    { type: 'wire', pins: ['A6', 'OUT'], color: WIRE_COLORS.white },
  ] },
  two: { title: 'Two-stage preamp', items: [
    { type: 'wire', pins: ['IN', 'A1'], color: WIRE_COLORS.white },
    { type: 'wire', pins: ['A1', 'V1a grid'], color: WIRE_COLORS.yellow },
    { type: 'R', pins: ['A1', 'GND1'], value: 1e6 },
    { type: 'wire', pins: ['V1a cathode', 'B2'], color: WIRE_COLORS.green },
    { type: 'R', pins: ['B2', 'GND2'], value: 1.5e3 },
    { type: 'elyt', pins: ['B2', 'GND3'], value: 22e-6 },
    { type: 'wire', pins: ['V1a plate', 'A3'], color: WIRE_COLORS.blue },
    { type: 'R', pins: ['B+3', 'A3'], value: 100e3 },
    { type: 'film', pins: ['A3', 'A5'], value: 22e-9 },
    { type: 'R', pins: ['A5', 'GND5'], value: 1e6 },
    { type: 'wire', pins: ['A5', 'V1b grid'], color: WIRE_COLORS.yellow },
    { type: 'wire', pins: ['V1b cathode', 'B6'], color: WIRE_COLORS.green },
    { type: 'R', pins: ['B6', 'GND6'], value: 1.5e3 },
    { type: 'elyt', pins: ['B6', 'GND7'], value: 22e-6 },
    { type: 'wire', pins: ['V1b plate', 'A7'], color: WIRE_COLORS.blue },
    { type: 'R', pins: ['B+7', 'A7'], value: 100e3 },
    { type: 'film', pins: ['A7', 'A9'], value: 22e-9 },
    { type: 'R', pins: ['A9', 'GND9'], value: 1e6 },
    { type: 'wire', pins: ['A9', 'OUT'], color: WIRE_COLORS.white },
  ] },
};
