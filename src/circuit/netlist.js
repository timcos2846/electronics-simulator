import { LED_MODEL, DIODE_MODEL, NPN_MODEL, ne555 } from '../sim/models.js';

// Breadboard connectivity. Each column has two 5-hole strips (a-e, f-j);
// each power rail is one long strip. Wires and part leads join strips into nets.
export function stripOf(row, col) {
  if (row.startsWith('top') || row.startsWith('bot')) return row;
  return `${col}${'abcde'.includes(row) ? 'L' : 'U'}`;
}

// 555 pins on the board: pin 1-4 on row e from firstCol, pin 8-5 on row f.
export function dipPins(col) {
  return { 1: ['e', col], 2: ['e', col + 1], 3: ['e', col + 2], 4: ['e', col + 3],
           8: ['f', col], 7: ['f', col + 1], 6: ['f', col + 2], 5: ['f', col + 3] };
}

// A lesson can have wires that are only plugged in for some settings: wireWhen: { wire number: [value name, wanted] }.
// Returns the numbers of the wires that are not on the board right now.
export const unplugged = (def, values = {}) => new Set(Object.entries(def.wireWhen || {}).filter(([, [k, want]]) => values[k] !== want).map(([i]) => +i));

// Is this part turned around? A lesson's knob can do it (value `<ref>.rev`), and so can a fault.
export const turned = (ref, values = {}, faults = []) => !!values[ref + '.rev'] !== faults.some((f) => f.ref === ref && f.kind === 'flip');

class Union {
  constructor() { this.p = new Map(); }
  find(a) { if (!this.p.has(a)) this.p.set(a, a); let r = a; while (this.p.get(r) !== r) r = this.p.get(r); this.p.set(a, r); return r; }
  join(a, b) { this.p.set(this.find(a), this.find(b)); }
}

// def: { battery, parts, wires }  faults: [{ kind, ref|wire, value }]
// Returns netlist text plus a function mapping any hole to its SPICE node name.
// Fault kinds: wire (broken), open, value, flip (a diode turned around), short (joined inside, first leg to last),
// bridge (a plain wire sits where the part belongs).
// Options for free building: sense adds a 0 V source in series with each LED and diode so its current is
// reported as i(vs<ref>), and with a transistor's base and collector, as i(vs<ref>b) and i(vs<ref>c).
// rint gives the battery internal resistance.
// leak ties every node to ground through 1 GΩ, or through that many ohms, so half-built circuits with floating
// nodes still solve (this ngspice build does not apply .options rshunt in transients).
// 10 MΩ is what a real meter puts on the point it measures, so a cut-off point reads what a learner would see.
export function buildNetlist(def, { faults = [], values = {}, analysis, sense = false, rint = 0, leak = false }) {
  const u = new Union();
  const broken = new Set([...unplugged(def, values), ...faults.filter((f) => f.kind === 'wire').map((f) => f.wire)]);
  def.wires.forEach((w, i) => { if (!broken.has(i)) u.join(stripOf(w[0], w[1]), stripOf(w[2], w[3])); });

  const ground = u.find(stripOf(...def.battery.minus));
  const names = new Map(); let n = 0;
  const node = (row, col) => {
    const r = u.find(stripOf(row, col));
    if (r === ground) return '0';
    if (!names.has(r)) names.set(r, 'n' + ++n);
    return names.get(r);
  };

  const fault = (ref, kind) => faults.find((f) => f.ref === ref && f.kind === kind);
  const lines = [`* ${def.title || 'circuit'}`, LED_MODEL, DIODE_MODEL, NPN_MODEL, '.options rshunt=1e9'];
  let has555 = false;
  const vb = values.vcc ?? def.battery.v;
  if (rint) lines.push(`Vbat nbat ${node(...def.battery.minus)} ${vb}`, `Rint nbat ${node(...def.battery.plus)} ${rint}`);
  else lines.push(`Vbat ${node(...def.battery.plus)} ${node(...def.battery.minus)} ${vb}`);
  for (const p of def.parts) {
    const val = values[p.ref] ?? p.value;
    const open = fault(p.ref, 'open');
    const wrong = fault(p.ref, 'value');
    const v = wrong ? wrong.value : val;
    // First leg to last leg: across a diode or resistor, and from emitter to collector of a transistor.
    if (fault(p.ref, 'short') || fault(p.ref, 'bridge')) {
      lines.push(`Rshort${p.ref} ${node(...p.pins[0])} ${node(...p.pins.at(-1))} 0.5`);
      if (p.type !== 'NPN') continue;
    }
    if (p.type === 'R') lines.push(`R${p.ref} ${node(...p.pins[0])} ${node(...p.pins[1])} ${open ? 1e12 : Math.max(v, 0.01)}`);
    else if (p.type === 'DIODE') {
      if (open || values[p.ref + '.burned']) continue;
      const [a, k] = (turned(p.ref, values, faults) ? [...p.pins].reverse() : p.pins).map((h) => node(...h));
      if (sense) lines.push(`Vs${p.ref} ${a} s${p.ref} 0`, `D${p.ref} s${p.ref} ${k} D1N4001`);
      else lines.push(`D${p.ref} ${a} ${k} D1N4001`);
    } else if (p.type === 'NPN') {
      if (open || values[p.ref + '.burned']) continue;
      const [e, b, c] = p.pins.map((h) => node(...h));
      if (sense) lines.push(`Vs${p.ref}b ${b} s${p.ref}b 0`, `Vs${p.ref}c ${c} s${p.ref}c 0`, `Q${p.ref} s${p.ref}c s${p.ref}b ${e} Q2N3904`);
      else lines.push(`Q${p.ref} ${c} ${b} ${e} Q2N3904`);
    }
    else if (p.type === 'C') lines.push(`C${p.ref} ${node(...p.pins[0])} ${node(...p.pins[1])} ${open ? 1e-15 : v} ic=0`);
    else if (p.type === 'LED') {
      if (open || values[p.ref + '.burned']) continue;
      if (sense) lines.push(`Vs${p.ref} ${node(...p.pins[0])} s${p.ref} 0`, `D${p.ref} s${p.ref} ${node(...p.pins[1])} LED_RED`);
      else lines.push(`D${p.ref} ${node(...p.pins[0])} ${node(...p.pins[1])} LED_RED`);
    } else if (p.type === '555') {
      has555 = true;
      const pin = dipPins(p.col);
      const nn = (k) => node(...pin[k]);
      lines.push(`X${p.ref} ${nn(1)} ${nn(2)} ${nn(3)} ${nn(4)} ${nn(5)} ${nn(6)} ${nn(7)} ${nn(8)} NE555`);
    }
  }
  if (has555) lines.splice(1, 0, ne555(values.vcc ?? def.battery.v));
  if (leak) for (const n of [...names.values(), ...(rint ? ['nbat'] : [])]) lines.push(`Rleak_${n} ${n} 0 ${leak === true ? 1e9 : leak}`);
  lines.push(`.tran ${analysis.step} ${analysis.tstop} uic`, '.end');
  return { netlist: lines.join('\n'), node };
}
