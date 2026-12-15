import { LED_MODEL, ne555 } from '../sim/models.js';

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

class Union {
  constructor() { this.p = new Map(); }
  find(a) { if (!this.p.has(a)) this.p.set(a, a); let r = a; while (this.p.get(r) !== r) r = this.p.get(r); this.p.set(a, r); return r; }
  join(a, b) { this.p.set(this.find(a), this.find(b)); }
}

// def: { battery, parts, wires }  faults: [{ kind, ref|wire, value }]
// Returns netlist text plus a function mapping any hole to its SPICE node name.
export function buildNetlist(def, { faults = [], values = {}, analysis }) {
  const u = new Union();
  const broken = new Set(faults.filter((f) => f.kind === 'wire').map((f) => f.wire));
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
  const lines = [`* ${def.title || 'circuit'}`, LED_MODEL, '.options rshunt=1e9'];
  let has555 = false;
  lines.push(`Vbat ${node(...def.battery.plus)} ${node(...def.battery.minus)} ${values.vcc ?? def.battery.v}`);
  for (const p of def.parts) {
    const val = values[p.ref] ?? p.value;
    const open = fault(p.ref, 'open');
    const wrong = fault(p.ref, 'value');
    const v = wrong ? wrong.value : val;
    if (p.type === 'R') lines.push(`R${p.ref} ${node(...p.pins[0])} ${node(...p.pins[1])} ${open ? 1e12 : v}`);
    else if (p.type === 'C') lines.push(`C${p.ref} ${node(...p.pins[0])} ${node(...p.pins[1])} ${open ? 1e-15 : v} ic=0`);
    else if (p.type === 'LED') {
      if (!open && !values[p.ref + '.burned']) lines.push(`D${p.ref} ${node(...p.pins[0])} ${node(...p.pins[1])} LED_RED`);
    } else if (p.type === '555') {
      has555 = true;
      const pin = dipPins(p.col);
      const nn = (k) => node(...pin[k]);
      lines.push(`X${p.ref} ${nn(1)} ${nn(2)} ${nn(3)} ${nn(4)} ${nn(5)} ${nn(6)} ${nn(7)} ${nn(8)} NE555`);
    }
  }
  if (has555) lines.splice(1, 0, ne555(values.vcc ?? def.battery.v));
  lines.push(`.tran ${analysis.step} ${analysis.tstop} uic`, '.end');
  return { netlist: lines.join('\n'), node };
}
