// The power supply of the "Bench 59" radio, drawn large for the restoration
// module, plus a small circuit model behind the virtual multimeter:
//   - ohms: a resistor network solved exactly (unplugged only)
//   - volts: an analytic model of mains -> transformer -> rectifier -> filter
// Faults change the model, never the drawing, so the learner has to measure.
import { W, dot, T, R, C, L, G, D, SW } from './draw.js';

export const PVIEW = { w: 1000, h: 560 };
export const MAINS = 220; // the bench runs at the radio's home-country mains
export const HT_RATIO = 200 / 220, HEATER_RATIO = 6.3 / 220;
export const LOAD_mA = 60, B1_SPEC = 250, B2_SPEC = 210;

export const TPS = {
  PL: { x: 90, y: 120, name: 'Plug pin 1' }, PN: { x: 90, y: 440, name: 'Plug pin 2' },
  FH1: { x: 168, y: 120, name: 'Fuse holder lug (cord side)' }, FC1: { x: 200, y: 120, name: 'Fuse end cap 1' },
  FC2: { x: 280, y: 120, name: 'Fuse end cap 2' }, FH2: { x: 312, y: 120, name: 'Fuse holder lug (transformer side)' },
  T0: { x: 470, y: 120, name: 'Primary start (0 V)' }, T110: { x: 430, y: 259, name: '110 V tap' }, T125: { x: 430, y: 280, name: '125 V tap' },
  T220: { x: 430, y: 375, name: '220 V tap' }, T240: { x: 430, y: 400, name: '240 V tap' }, SEL: { x: 340, y: 375, name: 'Selector arm' },
  SW1: { x: 250, y: 440, name: 'Switch lug 1' }, SW2: { x: 160, y: 440, name: 'Switch lug 2' },
  HT1: { x: 590, y: 120, name: 'High-voltage winding end 1' }, HT2: { x: 590, y: 330, name: 'High-voltage winding end 2' },
  H1: { x: 600, y: 360, name: 'Heater winding (6.3 V)' }, GND: { x: 700, y: 500, name: 'Chassis' },
  RP: { x: 712, y: 190, name: 'Rectifier + output' }, C1: { x: 790, y: 190, name: 'C20a + (B+1)' }, C2: { x: 890, y: 190, name: 'C20b + (B+2)' },
};

// Mains loop in order; each link names the drawing segment it paints.
export const CHAIN = ['PL', 'FH1', 'FC1', 'FC2', 'FH2', 'T0', 'T220', 'SEL', 'SW1', 'SW2', 'PN'];
export const LINKS = [
  { id: 'cord1', a: 'PL', b: 'FH1', name: 'power cord to fuse holder' },
  { id: 'clip1', a: 'FH1', b: 'FC1', name: 'fuse clip 1' },
  { id: 'fuse', a: 'FC1', b: 'FC2', name: 'fuse' },
  { id: 'clip2', a: 'FC2', b: 'FH2', name: 'fuse clip 2' },
  { id: 'lead', a: 'FH2', b: 'T0', name: 'wire to the transformer' },
  { id: 'prim', a: 'T0', b: 'T220', name: 'primary winding (0 to 220)' },
  { id: 'sel', a: 'T220', b: 'SEL', name: 'voltage selector' },
  { id: 'selw', a: 'SEL', b: 'SW1', name: 'wire to the switch' },
  { id: 'sw', a: 'SW1', b: 'SW2', name: 'on/off switch' },
  { id: 'cord2', a: 'SW2', b: 'PN', name: 'switch to plug pin 2' },
];
export const EXTRA_LINKS = [
  { id: 'ht', a: 'HT1', b: 'HT2', name: 'high-voltage winding' }, { id: 'heat', a: 'H1', b: 'GND', name: 'heater winding' },
  { id: 'rf', a: 'C1', b: 'C2', name: 'dropping resistor R20' },
];

export const FAULTS = [
  { id: 'switch', name: 'Dirty on/off switch contacts', complaint: 'Sometimes it will not come on. Wiggling the volume knob makes it crackle, then it comes back.', fix: 'Spray contact cleaner into the switch on the back of the volume control and work it twenty times. If it still reads high, replace the volume control.', clue: 'Across the closed switch the meter wandered between tens of ohms instead of reading almost zero.' },
  { id: 'clip', name: 'Corroded fuse clip', complaint: 'It cuts out now and then. Tapping the back panel brings it back.', fix: 'Clean the clip and the fuse caps with a fiberglass pen, then bend the clip for a firm grip. Replace the holder if the clip is loose.', clue: 'The fuse itself read almost zero, but from the holder lug to the fuse cap there were tens of ohms.' },
  { id: 'fuse', name: 'Blown fuse', complaint: 'Completely dead. No dial lights at all.', fix: 'A fuse blows for a reason. Before you put in a new one of the same rating, check for a short (filter capacitor, rectifier). Never use a bigger fuse.', clue: 'Cap to cap across the fuse read OL (open).' },
  { id: 'primary', name: 'Open primary winding', complaint: 'Dead. No dial lights, and the fuse looks fine.', fix: 'The transformer needs rewinding or a replacement with the same voltages. On some transformers the break is only a small thermal fuse (a one-time heat cutout) under the outer wrapping. It opened because the winding overheated, so find out why. Replace it with one of the same temperature and current rating, or replace the transformer. Never bridge it: it is what stops a fire.', clue: 'The fuse and switch read fine, but across the primary (0 to 220 tap) it read OL.' },
  { id: 'shortcap', name: 'Shorted filter capacitor', complaint: 'It blew a fuse the first time I tried it.', fix: 'Replace the dual filter capacitor (new 47 µF 450 V parts, mounted under the chassis, can left in place for looks). Check the rectifier too: it may have been damaged.', clue: 'The dim bulb lit up bright, B+ was near zero, and C20a read only a few ohms to chassis.' },
  { id: 'turns', name: 'Shorted turns in the power transformer', complaint: 'Plays very quietly. The transformer hums and gets too hot to touch.', fix: 'Replace or rewind the transformer. A shorted turn acts like a heavy load, so it overheats even with nothing connected.', clue: 'The windings read almost normal on the ohmmeter, but the generator test gave far too little voltage on the high-voltage winding.' },
  { id: 'selenium', name: 'Sagging selenium rectifier', complaint: 'It works but sounds weak and distorts when turned up.', fix: 'Install four 1N4007 silicon diodes (or a bridge) and add a dropping resistor so B+ comes back to the schematic voltage.', clue: 'The transformer gave its normal AC, but B+ at C20a came out well below 250 V.' },
  { id: 'drycap', name: 'Dried-out filter capacitor', complaint: 'Loud hum in the background, even with the volume at zero.', fix: 'Replace the filter capacitors. Electrolytics this old have usually dried out.', clue: 'There was far too much AC ripple on C20a, measured on the AC volts range.' },
  { id: 'rdrop', name: 'Dropping resistor gone high in value', complaint: 'Plays, but quiet and weak on FM. The output stage seems fine.', fix: 'Replace R20 with a new 1.5 kΩ resistor of at least 2 W. Old carbon resistors drift up in value with age and heat.', clue: 'B+1 was fine but B+2 was far too low, and R20 measured much more than 1.5 kΩ.' },
];

export function newRadio(fault = null) {
  return { fault, switchOn: false, power: 'off', orient: 1, gen: false, discharged: false, residual: fault === 'shortcap' ? 0 : 38, rect: 'se', rnew: 0, bulbOK: false, powerAt: 0, sagSelenium: fault === 'selenium' };
}

// ---------- resistance ----------
function edges(r) {
  const f = r.fault, sw = !r.switchOn ? Infinity : f === 'switch' ? 18 + Math.random() * 70 : 0.02;
  const E = [
    ['PL', 'FH1', 0.05], ['FH1', 'FC1', f === 'clip' ? 30 + Math.random() * 25 : 0.01], ['FC1', 'FC2', f === 'fuse' ? Infinity : 0.15], ['FC2', 'FH2', 0.01], ['FH2', 'T0', 0.02],
    ['T0', 'T110', f === 'primary' ? Infinity : 16.0], ['T110', 'T125', 2.2], ['T125', 'T220', 14.6], ['T220', 'T240', 3.1],
    ['T220', 'SEL', 0.02], ['SEL', 'SW1', 0.02], ['SW1', 'SW2', sw], ['SW2', 'PN', 0.05],
    ['HT1', 'HT2', f === 'turns' ? 131 : 148], ['H1', 'GND', 0.18],
    ['RP', 'C1', r.rect === 'si' && r.rnew ? r.rnew : 0.01], ['C1', 'C2', f === 'rdrop' ? 3300 : 1500],
  ];
  if (f === 'shortcap') E.push(['C1', 'GND', 3.5]);
  return E.filter((e) => Number.isFinite(e[2]));
}
export function ohms(r, a, b) {
  if (a === b) return 0;
  const E = edges(r), adj = {};
  E.forEach(([x, y]) => { (adj[x] ||= []).push(y); (adj[y] ||= []).push(x); });
  const seen = new Set([b]), q = [b];
  while (q.length) { const n = q.shift(); (adj[n] || []).forEach((m) => { if (!seen.has(m)) { seen.add(m); q.push(m); } }); }
  if (!seen.has(a)) return Infinity;
  const nodes = [...seen].filter((n) => n !== b), idx = Object.fromEntries(nodes.map((n, i) => [n, i])), N = nodes.length;
  const M = Array.from({ length: N }, () => new Float64Array(N + 1));
  E.forEach(([x, y, R]) => {
    if (!seen.has(x)) return;
    const g = 1 / Math.max(R, 1e-4), i = idx[x], j = idx[y];
    if (i !== undefined) M[i][i] += g; if (j !== undefined) M[j][j] += g;
    if (i !== undefined && j !== undefined) { M[i][j] -= g; M[j][i] -= g; }
  });
  M[idx[a]][N] = 1;
  for (let c = 0; c < N; c++) {
    let p = c; for (let k = c + 1; k < N; k++) if (Math.abs(M[k][c]) > Math.abs(M[p][c])) p = k;
    [M[c], M[p]] = [M[p], M[c]];
    for (let k = 0; k < N; k++) if (k !== c) { const m = M[k][c] / M[c][c]; if (m) for (let j = c; j <= N; j++) M[k][j] -= m * M[c][j]; }
  }
  return M[idx[a]][N] / M[idx[a]][idx[a]];
}
export function healthyOhms(a, b) { return ohms({ ...newRadio(), switchOn: true }, a, b); }

// ---------- powered model ----------
// Returns node voltages (dc, and ac as a signed in-phase amplitude, RMS),
// plus what you would see and hear on the bench.
export function live(r, t = 0) {
  const f = r.fault, V = Object.fromEntries(Object.keys(TPS).map((k) => [k, { dc: 0, ac: 0 }]));
  const out = { V, bulb: 0, notes: [], current: 0, hum: 0, sound: '' };
  const chainOpen = (link) => {
    if (link === 'fuse') return f === 'fuse';
    if (link === 'prim') return f === 'primary';
    if (link === 'sw') return !r.switchOn;
    return false;
  };
  const clipR = f === 'clip' ? 42 : 0.01, swR = f === 'switch' && r.switchOn ? 18 + Math.random() * 70 : 0.02, seriesR = clipR + swR;
  let vp = 0; // volts across the 220-turn section of the primary
  if (r.gen) {
    vp = f === 'primary' ? 0 : 10;
    const sec = f === 'turns' ? 0.42 : 1;
    V.T0.ac = vp; ['T110', 'T125', 'T220', 'T240'].forEach((k) => { V[k].ac = vp * (1 - ({ T110: 110, T125: 125, T220: 220, T240: 240 }[k]) / 220); });
    ['FH2', 'FC2'].forEach((k) => { V[k].ac = vp; }); if (f !== 'fuse') ['FC1', 'FH1', 'PL'].forEach((k) => { V[k].ac = vp; });
    if (r.switchOn) ['SW2', 'PN'].forEach((k) => { V[k].ac = 0; });
    const ht = vp * HT_RATIO * sec;
    V.HT1.ac = ht / 2; V.HT2.ac = -ht / 2; V.H1.ac = vp * HEATER_RATIO * (f === 'turns' ? 0.7 : 1);
    if (f === 'turns' && vp) out.notes.push('The generator\'s output sags and the transformer buzzes faintly.');
    return out;
  }
  if (r.power === 'off') {
    if (!r.discharged && r.residual > 0) V.C1.dc = r.residual, V.RP.dc = r.residual, V.C2.dc = r.residual * 0.96;
    return out;
  }
  // plugged in: live on one pin, neutral on the other
  const open = LINKS.find((l) => chainOpen(l.id));
  let Rradio = f === 'shortcap' ? 55 : f === 'turns' ? 330 : 1000;
  const age = Math.min(1, (t - r.powerAt) / 2500); // warm-up, 0..1
  if (age < 1) Rradio *= 0.35 + 0.65 * age; // cold heaters and charging caps draw a surge
  let I = 0, vr = MAINS;
  if (!open) {
    if (r.power === 'bulb') {
      let Rb = 300;
      for (let k = 0; k < 6; k++) { I = MAINS / (Rradio + seriesR + Rb); Rb = 90 + 720 * Math.min(1, I / 0.27); }
      vr = MAINS - I * Rb; out.bulb = Math.min(1, (I * I * Rb) / 60);
    } else I = MAINS / (Rradio + seriesR);
    vp = I * Rradio; out.current = I;
  }
  // walk the chain from the live pin: drop across each link
  const order = r.orient > 0 ? CHAIN : [...CHAIN].reverse();
  let v = vr;
  if (open) {
    const breakAt = order.indexOf(r.orient > 0 ? open.b : open.a);
    order.forEach((n, i) => { V[n].ac = i < breakAt ? vr : 0; });
  } else {
    order.forEach((n, i) => {
      if (i > 0) {
        const a = order[i - 1], link = LINKS.find((l) => (l.a === a && l.b === n) || (l.b === a && l.a === n));
        v -= link.id === 'prim' ? vp : I * (link.id === 'sw' ? swR : link.id === 'clip1' ? clipR : 0.05);
      }
      V[n].ac = Math.max(0, v);
    });
  }
  const s = (k, frac) => { V[k].ac = V.T0.ac - (V.T0.ac - V.T220.ac) * frac; };
  if (!open || open.id === 'sw' || open.id === 'fuse') { s('T110', 110 / 220); s('T125', 125 / 220); s('T240', 240 / 220); }
  if (open && open.id === 'prim') { V.T110.ac = V.T125.ac = V.T240.ac = V.T220.ac; }
  if (!vp) { out.notes.push(open ? 'Nothing happens. No dial lights, no warmth.' : ''); out.notes = out.notes.filter(Boolean); return out; }
  // secondaries
  const ht = vp * HT_RATIO * (f === 'turns' ? 0.55 : 1), heater = vp * HEATER_RATIO;
  V.H1.ac = heater;
  const drop = r.rect === 'si' ? 1.6 : (f === 'selenium' || r.sagSelenium) ? 40 : 14;
  let rp = f === 'shortcap' ? 0.6 : Math.max(0, 0.93 * 1.414 * ht - drop);
  if (f === 'drycap') rp -= 14;
  const warm = Math.min(1, (t - r.powerAt) / 9000); // tubes take ~10 s to draw full current
  const iload = (LOAD_mA / 1000) * warm * Math.min(1.1, rp / B1_SPEC);
  if (warm < 1 && f !== 'shortcap') rp += (1 - warm) * 18; // B+ overshoots a little until the tubes warm up
  const c1 = Math.max(0, rp - iload * (r.rect === 'si' ? r.rnew : 0));
  const i2 = 0.027 * warm * Math.min(1.1, c1 / B1_SPEC);
  const c2 = Math.max(0, c1 - i2 * (f === 'rdrop' ? 3300 : 1500));
  V.RP.dc = rp; V.C1.dc = c1; V.C2.dc = c2;
  V.HT1.dc = V.HT2.dc = rp / 2; V.HT1.ac = ht / 2; V.HT2.ac = -ht / 2;
  const ripple = f === 'shortcap' ? 0 : (f === 'drycap' ? 31 : 3.2) * warm * (c1 / B1_SPEC);
  V.C1.ac = ripple; V.RP.ac = ripple; V.C2.ac = ripple * (f === 'drycap' ? 0.25 : 0.08);
  out.hum = f === 'drycap' ? 1 : 0;
  if (r.power === 'bulb') out.notes.push(age < 1 ? 'The bulb flashes bright for a moment…' : out.bulb > 0.4 ? 'The dim bulb glows bright and stays bright. Something is drawing far too much current. Switch off and find out why.' : 'The bulb has settled to a dim glow. Good: nothing is drawing too much current.');
  else if (f === 'shortcap') out.notes.push('A crackle, a puff of acrid smoke from the rectifier. Switch off now!');
  out.settledDim = r.power === 'bulb' && age >= 1 && out.bulb <= 0.4;
  if (f === 'turns') out.notes.push('The transformer hums loudly and is getting hot.');
  if (warm >= 1 && f !== 'shortcap') {
    out.sound = f === 'drycap' ? 'Loud 100 Hz hum from the speaker under the music.' : f === 'turns' || (f === 'selenium' && c1 < 230) ? 'Weak, distorted sound.' : f === 'rdrop' ? 'Quiet, thin sound. FM keeps dropping out.' : 'Music plays from the speaker.';
  } else if (f !== 'shortcap') out.sound = 'Warming up: the dial lamps are lit, the tubes glow orange.';
  return out;
}

// ---------- drawing ----------
const seg = (id, s) => `<g class="seg" data-seg="${id}">${s}</g>`;
const part = (id, s, box) => `<g class="ppart" data-part="${id}">${box ? `<rect class="phit" x="${box[0]}" y="${box[1]}" width="${box[2]}" height="${box[3]}" rx="8"/>` : ''}${s}</g>`;

export function psuSVG(r) {
  const si = r.rect === 'si';
  let s = '';
  // plug and cord
  s += part('plug', `<rect class="w fillb" x="16" y="250" width="40" height="60" rx="6"/><path class="w" d="M16 266h-10M16 294h-10"/>` + T(36, 335, 'Power plug', 'c1'), [0, 240, 70, 110]);
  s += seg('cord1', W('M56 266H70V120H168'));
  // fuse holder: clips, caps, glass body
  s += part('fuse', seg('clip1', W('M168 120H200') + `<path class="w" d="M176 108v-6h18v6M176 132v6h18v-6"/>`) +
    seg('fuse', `<rect class="w fillb" x="200" y="108" width="80" height="24" rx="5"/><path class="w thin" d="M208 120Q240 108 240 120T272 120"/>`) +
    seg('clip2', W('M280 120H312') + `<path class="w" d="M286 108v-6h18v6M286 132v6h18v-6"/>`) + T(240, 95, 'F1 0.4 A slow-blow, in clip holder', 'c1'), [160, 85, 160, 60]);
  s += seg('lead', W('M312 120H470V140'));
  // primary with taps and the selector
  const ty = { T0: 140, T110: 259, T125: 280, T220: 375, T240: 400 };
  s += part('ptrans', seg('prim', L(470, 140, 470, 259, 11, 1) + L(470, 259, 470, 280, 1, 1) + L(470, 280, 470, 375, 9, 1)) + L(470, 375, 470, 400, 2, 1) +
    `<path class="w" d="M496 130V420M502 130V420"/>` + L(528, 140, 528, 300, 15, -1) + L(528, 350, 528, 410, 5, -1) +
    T(456, 470, 'T1 power transformer', 'c1') + T(458, 200, 'primary', 'c1', 'end', 11) + T(538, 225, '200 V~', 'c1', 'start', 11) + T(540, 395, '6.3 V~', 'c1', 'start', 11), [440, 125, 110, 330]);
  s += part('selector', ['T110', 'T125', 'T220', 'T240'].map((k) => W(`M470 ${ty[k]}H430`) + `<circle class="w fillb" cx="430" cy="${ty[k]}" r="3.5"/>` + T(424, ty[k] - 6, k.slice(1), 'c1', 'end', 11)).join('') +
    seg('sel', W('M470 375H430') + `<path class="w" d="M430 375L340 375"/>`) + `<circle class="w fillb" cx="340" cy="375" r="4"/>` + T(372, 230, 'Voltage selector', 'c1', 'middle', 12), [330, 240, 110, 170]);
  s += seg('selw', W('M340 375V440H250'));
  s += part('switch', seg('sw', r.switchOn ? W('M250 440H160') + `<circle class="w fillb" cx="236" cy="440" r="3"/><circle class="w fillb" cx="174" cy="440" r="3"/>` : SW(250, 440, 160, 440, false)) + T(205, 478, 'S1 on/off', 'c1') + T(205, 494, '(back of the volume control)', 'c1', 'middle', 11), [140, 415, 130, 90]);
  s += seg('cord2', W('M160 440H70V294H56'));
  // secondaries
  s += seg('ht', W('M528 140V120H650V150') + W('M528 300V330H650V230'));
  s += seg('heat', W('M528 350V360H640') + W('M528 410V500'));
  s += T(648, 352, '→ heaters', 'c1', 'start', 11);
  // rectifier bridge
  const bx = 650, by = 190;
  const rect = D(bx, by - 40, bx + 40, by) + D(bx - 40, by, bx, by - 40) + D(bx, by + 40, bx + 40, by) + D(bx - 40, by, bx, by + 40);
  s += part('rect', rect + T(bx + 8, by + 66, si ? '4 × 1N4007 silicon' : 'Selenium bridge', 'c1', 'start', 12) + (si ? '' : T(bx + 8, by + 82, '(stack of plates)', 'c1', 'start', 11)), [600, 140, 100, 150]);
  s += W(`M${bx - 40} ${by}V500`);
  s += W(`M${bx + 40} ${by}H712`, 'bp');
  s += part('rnew', si && r.rnew ? R(712, 190, 790, 190, 'R new', `${r.rnew} Ω ${r.rnewW || 2} W`, 'bp') : W('M712 190H790', 'bp'), null);
  s += part('caps', C(790, 190, 790, 270, 'C20a', '50 µF', 'e', 'bp') + C(890, 190, 890, 270, 'C20b', '50 µF', 'e', 'bp') + W('M790 270V500') + W('M890 270V500') + T(840, 300, 'Dual filter cap', 'c1', 'middle', 12), [770, 170, 150, 140]);
  s += part('rdrop', seg('rf', R(790, 190, 890, 190, 'R20', '1.5 kΩ 2 W', 'bp')), [810, 160, 60, 50]);
  s += dot(790, 190) + dot(890, 190);
  s += W('M790 190V140', 'bp') + W('M890 190V150H960', 'bp') + T(790, 130, 'B+1 → output stage (250 V)', 'c1', 'middle', 12) + T(958, 142, 'B+2 → rest (210 V)', 'c1', 'end', 12);
  s += W('M560 500H960') + G(760, 500) + T(940, 520, 'Chassis', 'c1', 'end', 12);
  // test equipment overlays
  s += `<g class="bulbt" ${r.power === 'bulb' ? '' : 'hidden'}><path class="w dash" d="M6 294V528H44"/><circle class="bulbg" cx="62" cy="528" r="16"/><circle class="w" cx="62" cy="528" r="16"/><path class="w thin" d="M54 530q8 -12 16 0"/>${T(86, 524, 'Dim-bulb tester', 'c1', 'start', 12)}${T(86, 540, '60 W bulb in series', 'c1', 'start', 11)}</g>`;
  s += `<g class="gent" ${r.gen ? '' : 'hidden'}><rect class="w fillb" x="250" y="170" width="130" height="50" rx="6"/>${T(315, 192, 'Signal generator', 'c1', 'middle', 12)}${T(315, 209, '10 V~ 50 Hz', 'c1', 'middle', 12)}<path class="w dash gl" d="M380 182H460V140M380 208H410V370"/></g>`;
  // test points
  s += Object.entries(TPS).map(([k, p]) => `<g class="tp" data-tp="${k}" tabindex="-1"><circle class="tphit" cx="${p.x}" cy="${p.y}" r="16"/><circle class="tpd" cx="${p.x}" cy="${p.y}" r="6"/></g>`).join('');
  s += '<g class="probes"></g><g class="livew"></g>';
  return `<svg class="psch" viewBox="0 0 ${PVIEW.w} ${PVIEW.h}" role="img" aria-label="Schematic of the radio's power supply with test points">${s}</svg>`;
}
