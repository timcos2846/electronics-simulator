// Lesson content. Every lesson follows the same arc:
// predict -> build/try -> measure -> work it out -> explain -> fix a broken one -> practice.
// An 'explain' step asks for the learner's own words, then shows `points` to compare with.
// The practice questions live in src/practice/bench.js, by lesson id.
// Circuits are described as parts placed in breadboard holes; the netlist is
// generated from that wiring, so faults are real changes to the circuit.

import { unplugged } from './netlist.js';

const R = 0xd8352a, K = 0x222222, Y = 0xe8b923, O = 0xe87a23;
const fmtR = (r) => (r >= 1e6 ? r / 1e6 + ' MΩ' : r >= 1e3 ? +(r / 1e3).toFixed(1) + ' kΩ' : r + ' Ω');
const fmtC = (c) => +(c * 1e6).toFixed(2) + ' µF';
export { fmtR, fmtC };

// Battery leads go to the top rails at columns 1 and 2.
const battery = (v = 9) => ({ v, plus: ['top+', 1], minus: ['top-', 2] });

// ---------- shared circuits ----------
const ledCircuit = {
  title: 'LED and resistor',
  battery: battery(),
  wires: [['top+', 10, 'j', 10, R], ['j', 17, 'top-', 17, K]],
  parts: [
    { ref: 'R1', type: 'R', value: 47000, pins: [['i', 10], ['i', 16]] },
    { ref: 'D1', type: 'LED', pins: [['h', 16], ['h', 17]] },
  ],
  labels: { supply: ['top+', 6], 'LED +': ['g', 16] },
};

const rcCircuit = {
  title: 'Charging a capacitor',
  battery: battery(),
  wires: [['top+', 10, 'j', 10, R], ['j', 17, 'top-', 17, K]],
  parts: [
    { ref: 'R1', type: 'R', value: 47e3, pins: [['i', 10], ['i', 16]] },
    { ref: 'C1', type: 'C', value: 10e-6, pins: [['h', 16], ['h', 17]] },
  ],
  labels: { supply: ['top+', 6], capacitor: ['g', 16] },
};

// The 555 blinker from step 1, now described as parts in holes.
const blinkCircuit = {
  title: '555 blinker',
  battery: battery(),
  wires: [
    ['j', 20, 'top+', 20, R],   // 0 pin 8 VCC
    ['a', 20, 'bot-', 20, K],   // 1 pin 1 GND
    ['a', 23, 'bot+', 23, R],   // 2 pin 4 RESET high
    ['j', 15, 'top+', 15, R],   // 3 feed for Ra
    ['g', 22, 'g', 28, Y],      // 4 pin 6 THR to timing node
    ['c', 21, 'h', 28, O, 6],   // 5 pin 2 TRIG to timing node
    ['a', 31, 'bot-', 31, K],   // 6 LED cathode to ground
    ['top+', 4, 'bot+', 4, R, 3], // 7
    ['top-', 5, 'bot-', 5, K, 3], // 8
  ],
  parts: [
    { ref: 'U1', type: '555', col: 20 },
    { ref: 'Ra', type: 'R', value: 1e3, pins: [['h', 15], ['h', 21]] },
    { ref: 'Rb', type: 'R', value: 47e3, pins: [['i', 21], ['i', 28]] },
    { ref: 'C1', type: 'C', value: 10e-6, pins: [['j', 28], ['top-', 29]] },
    { ref: 'R3', type: 'R', value: 470, pins: [['b', 22], ['b', 30]] },
    { ref: 'D1', type: 'LED', pins: [['c', 30], ['c', 31]] },
  ],
  labels: { supply: ['top+', 10], capacitor: ['j', 28], output: ['d', 22] },
};

// Shared by both semiconductor lessons: what a real meter would put on a cut-off point.
const METER = 10e6;

const diodeCircuit = {
  title: 'Diode protecting an LED circuit',
  battery: battery(),
  wires: [['top+', 10, 'j', 10, R], ['j', 22, 'top-', 22, K]],
  parts: [
    { ref: 'D1', type: 'DIODE', pins: [['i', 10], ['i', 15]] },
    { ref: 'R1', type: 'R', value: 470, pins: [['h', 15], ['h', 21]] },
    { ref: 'D2', type: 'LED', pins: [['g', 21], ['g', 22]] },
  ],
  labels: { supply: ['top+', 6], 'after D1': ['g', 15], 'LED +': ['f', 21] },
  labelAt: { 'after D1': ['d', 14], 'LED +': ['b', 21] }, // where the tags float, clear of the parts
};

// Q1 sits flat face toward the learner: emitter 19, base 20, collector 21.
const switchCircuit = {
  title: 'Transistor switch',
  battery: battery(),
  wires: [
    ['top+', 29, 'j', 29, R],   // 0 feed for R1 and the LED
    ['j', 19, 'top-', 19, K],   // 1 emitter to ground
    ['top+', 14, 'j', 14, Y],   // 2 control wire, on
    ['top-', 14, 'j', 14, Y],   // 3 control wire, off
  ],
  wireWhen: { 2: ['ctl', 1], 3: ['ctl', 0] },
  parts: [
    { ref: 'R1', type: 'R', value: 470, pins: [['h', 29], ['h', 23]] },
    { ref: 'D1', type: 'LED', pins: [['i', 23], ['i', 21]] },
    { ref: 'Q1', type: 'NPN', pins: [['g', 19], ['g', 20], ['g', 21]] },
    { ref: 'R2', type: 'R', value: 10e3, pins: [['i', 14], ['i', 20]] },
  ],
  labels: { control: ['g', 14], base: ['f', 20], collector: ['f', 21] },
  labelAt: { control: ['e', 13], base: ['b', 19], collector: ['e', 26] },
};

// A lesson's circuit as sandbox items. Wires that are unplugged at these settings are left out.
export function boardItems(c, values = { ctl: 1 }) {
  const out = unplugged(c, values);
  return [
    ...c.wires.flatMap((w, i) => (out.has(i) ? [] : [{ ref: 'W' + (i + 1), type: 'wire', pins: [[w[0], w[1]], [w[2], w[3]]], color: w[4] }])),
    ...c.parts.map((p) => ({ ...p })),
  ];
}

// ---------- stats the checks use ----------
const endV = (r, n) => (n === '0' ? 0 : r.v[n]?.at(-1) ?? 0);

function ledStats(r, node, def, values) {
  // LED current = voltage across its series resistor / that resistor's value.
  const d = def.parts.find((p) => p.type === 'LED');
  const an = node(...d.pins[0]);
  const rser = def.parts.find((p) => p.type === 'R' && p.pins.some(([row, col]) => node(row, col) === an));
  const at = (n) => (n === '0' ? null : r.v[n]);
  let peak = 0;
  if (rser) {
    const other = rser.pins.map(([row, col]) => node(row, col)).find((nn) => nn !== an);
    const va = at(an), vo = at(other), R = r.actual[rser.ref];
    for (let i = 0; i < r.time.length; i++) peak = Math.max(peak, ((vo ? vo[i] : 0) - (va ? va[i] : 0)) / R * 1000);
  }
  return { ledPeak_mA: peak };
}

function periodOf(r, n) {
  const v = r.v[n]; if (!v) return NaN;
  const mx = Math.max(...v), mn = Math.min(...v), mid = (mx + mn) / 2;
  if (mx - mn < 1) return NaN;
  const rises = [];
  for (let i = 1; i < v.length; i++) if (v[i - 1] < mid && v[i] >= mid) rises.push(r.time[i]);
  return rises.length >= 3 ? (rises.at(-1) - rises[1]) / (rises.length - 2) : NaN;
}

// ---------- lessons ----------
export const LESSONS = [
  {
    id: 'led',
    title: 'Light an LED safely',
    intro: 'Light an LED from a 9 V battery without burning it out. You will choose the right resistor, measure the LED with a meter, and then track down a fault someone else left in the circuit.',
    circuit: ledCircuit,
    analysis: () => ({ step: 1e-4, tstop: 2e-3 }),
    loop: false,
    knob: { ref: 'R1', label: 'Resistor R1', options: [47, 100, 220, 470, 1000, 4700, 47000], fmt: fmtR },
    scope: null,
    stats: ledStats,
    steps: [
      { kind: 'choice', lv: 'understand', title: 'Predict',
        text: 'An LED on its own across a 9 V battery would draw far too much current. R1 limits it. Which resistor do you think lights the LED brightly but safely?',
        options: ['47 Ω', '470 Ω', '47 kΩ'], answer: 1,
        explain: 'About 470 Ω. A red LED drops about 2 V, leaving 7 V across the resistor: 7 V ÷ 470 Ω ≈ 15 mA. 47 Ω would push about 150 mA and burn it out. 47 kΩ gives 0.15 mA, which is barely a glow.' },
      { kind: 'goal', lv: 'apply', title: 'Try it',
        todo: 'Change Resistor R1 in the Parts bin below until the LED current shows 10 to 20 mA. Then tap Next.',
      text: 'Pick resistors from the parts bin and watch the LED. Get the LED current between 10 and 20 mA. Too little resistance will burn the LED out, so you may need to replace it.',
        check: (s) => s.ledPeak_mA >= 10 && s.ledPeak_mA <= 20 ? { ok: true, msg: `LED current ${s.ledPeak_mA.toFixed(1)} mA. Bright and safe.` } : { ok: false, msg: `LED current is ${s.ledPeak_mA.toFixed(1)} mA right now.` } },
      { kind: 'measure', lv: 'apply', title: 'Measure',
        text: 'Use the meter. The black probe is already on the − rail. Tap the hole where the LED\'s long leg (+) sits, in column 16, and read the voltage across the LED.',
        want: { label: 'LED +', min: 1.6, max: 2.4 },
        explain: 'About 2 V. That is the LED\'s forward voltage. It stays nearly the same whatever resistor you use, which is why the resistor takes up the rest of the 9 V.' },
      { kind: 'number', lv: 'apply', title: 'Work it out',
        text: 'Ohm\'s law: current = voltage ÷ resistance. With a 9 V battery, a 2 V LED and a 1 kΩ resistor, how many milliamps flow?',
        answer: 7, tol: 0.1, unit: 'mA',
        explain: '(9 − 2) V ÷ 1000 Ω = 0.007 A = 7 mA.' },
      { kind: 'explain', lv: 'understand', title: 'Explain',
        text: 'The LED is the part that lights up, but the resistor decides how much current flows. In your own words, why?',
        points: ['The LED keeps about 2 V across itself, whatever current flows.', 'The resistor takes the rest of the 9 V, about 7 V.', 'A smaller resistor with the same 7 V across it lets more current through.'] },
      { kind: 'fault', lv: 'analyze', title: 'Fix it',
        text: 'Someone else built this circuit and the LED will not light. Use the meter to follow the voltage from the + rail through the circuit. Where does it disappear? Then pick the faulty part.',
        faults: [
          { id: 'w0', apply: { kind: 'wire', wire: 0 }, part: 'red wire', explain: 'The red wire was broken inside its insulation. The + rail read 9 V, but column 10 read 0 V even though they are joined by that wire.' },
          { id: 'w1', apply: { kind: 'wire', wire: 1 }, part: 'black wire', explain: 'The black wire was broken. Every point up to the LED sat at 9 V because no current could flow back to the battery.' },
          { id: 'd', apply: { kind: 'open', ref: 'D1' }, part: 'LED', explain: 'The LED was dead. 9 V reached its + leg, but nothing flowed through it, so there was no drop across R1 either.' },
        ],
        suspects: ['red wire', 'R1', 'LED', 'black wire'] },
    ],
  },
  {
    id: 'rc',
    title: 'Charge a capacitor',
    intro: 'Watch a capacitor fill up through a resistor, and learn the time constant, R × C, that sets how fast it happens. The scope below the board draws the voltage as it rises.',
    circuit: rcCircuit,
    analysis: (v) => ({ step: (v.R1 * 10e-6) / 200, tstop: Math.max(5 * v.R1 * 10e-6, 0.5) }),
    loop: false,
    knob: { ref: 'R1', label: 'Resistor R1', options: [10e3, 47e3, 100e3, 220e3], fmt: fmtR },
    scope: { traces: [['capacitor', '#ffd23f'], ['supply', '#ff6b5e']], vmax: 10 },
    stats: (r, node, def, values) => {
      const v = r.v[node('h', 16)];
      const target = 0.632 * (values.vcc ?? 9);
      let tau = NaN;
      if (v) for (let i = 0; i < v.length; i++) if (v[i] >= target) { tau = r.time[i]; break; }
      return { tau };
    },
    steps: [
      { kind: 'choice', lv: 'understand', title: 'Predict',
        text: 'A capacitor stores charge. When it charges through a resistor, what will its voltage do?',
        options: ['Jump straight to 9 V', 'Rise in a straight line', 'Rise fast, then slow down as it fills'], answer: 2,
        explain: 'It rises fast and then slows. The fuller the capacitor, the less voltage is left across the resistor, so less current flows to keep charging it.' },
      { kind: 'goal', lv: 'apply', title: 'Try it',
        todo: 'Change Resistor R1 in the Parts bin below and watch the scope. When the time constant reads about 1 s, tap Next.',
        text: 'The time for the capacitor to reach 63% of the battery voltage is called one time constant, R × C. Choose R1 so the time constant is about 1 second. C1 is 10 µF.',
        check: (s) => s.tau > 0.8 && s.tau < 1.2 ? { ok: true, msg: `Time constant ${s.tau.toFixed(2)} s.` } : { ok: false, msg: `Time constant is ${Number.isFinite(s.tau) ? s.tau.toFixed(2) + ' s' : 'not reached yet'}.` } },
      { kind: 'number', lv: 'apply', title: 'Work it out',
        text: 'Time constant = R × C. What is it, in seconds, for 220 kΩ and 10 µF?',
        answer: 2.2, tol: 0.05, unit: 's',
        explain: '220,000 Ω × 0.00001 F = 2.2 s. After five time constants (11 s) the capacitor is about 99% full.' },
      { kind: 'explain', lv: 'understand', title: 'Explain',
        text: 'A larger resistor makes the capacitor charge more slowly, but it still ends up at the full 9 V. In your own words, why are both of those true?',
        points: ['The resistor limits the current, so a larger one lets less charge in each second.', 'As the capacitor fills, the current shrinks toward zero.', 'With no current, the resistor drops no voltage, so the capacitor gets all 9 V.'] },
      { kind: 'fault', lv: 'analyze', title: 'Fix it',
        text: 'This board uses R1 = 100 kΩ and a capacitor marked 10 µF, so the capacitor should take about 1 s to reach 63% of 9 V. Press Replay and watch the scope, then use the meter. Something is not behaving like the labels say.',
        setValues: { R1: 100e3 },
        faults: [
          { id: 'dry', apply: { kind: 'value', ref: 'C1', value: 1e-6 }, part: 'C1', explain: 'The capacitor had dried out and lost most of its capacitance. It charged ten times faster than the label promised. Old electrolytics fail this way, which is why restorers replace them.' },
          { id: 'w0', apply: { kind: 'wire', wire: 0 }, part: 'red wire', explain: 'The red wire was broken. The + rail read 9 V but column 10 read 0 V, so no charge ever reached R1 and the capacitor stayed empty.' },
          { id: 'w1', apply: { kind: 'wire', wire: 1 }, part: 'black wire', explain: 'The black wire was broken. With no path back to the battery, no current flowed, so there was no drop across R1 and both legs of the capacitor sat at 9 V. A capacitor only charges if current can flow through it.' },
        ],
        suspects: ['R1', 'C1', 'red wire', 'black wire'] },
    ],
  },
  {
    id: '555',
    title: 'Make a 555 blink',
    intro: 'The 555 timer is one of the most-used chips ever made. Here it blinks an LED. You will change the timing parts to set the blink speed, watch the capacitor on the meter, and fix a blinker that has stopped.',
    circuit: blinkCircuit,
    analysis: (v) => { const p = 0.693 * (1e3 + 2 * v.Rb) * v.C1; return { step: p / 300, tstop: 1.2 * (1e3 + v.Rb) * v.C1 + 6 * p }; },
    loop: true,
    knob: { ref: 'Rb', label: 'Timing resistor Rb', options: [4.7e3, 10e3, 22e3, 47e3, 68e3, 100e3, 150e3, 220e3], fmt: fmtR },
    knob2: { ref: 'C1', label: 'Capacitor C1', options: [1e-6, 4.7e-6, 10e-6, 22e-6, 47e-6], fmt: fmtC },
    scope: { traces: [['capacitor', '#ffd23f'], ['output', '#5aa8ff']], vmax: 10 },
    stats: (r, node, def, values) => ({ period: periodOf(r, node('d', 22)), ...ledStats(r, node, def, values) }),
    steps: [
      { kind: 'choice', lv: 'understand', title: 'Predict',
        text: 'The 555 charges C1 through Ra and Rb, then empties it through Rb. If you make C1 twice as big, what happens to the blinking?',
        options: ['Twice as fast', 'Half as fast', 'No change'], answer: 1,
        explain: 'Half as fast. A bigger capacitor takes twice as long to fill and empty between 1/3 and 2/3 of the supply.' },
      { kind: 'goal', lv: 'apply', title: 'Try it',
        todo: 'Change Rb and C1 in the Parts bin below until the period is 0.9 to 1.1 s. Then tap Next.',
        text: 'Choose Rb and C1 so the LED blinks about once a second: a period between 0.9 and 1.1 s.',
        check: (s) => s.period > 0.9 && s.period < 1.1 ? { ok: true, msg: `Period ${s.period.toFixed(2)} s.` } : { ok: false, msg: Number.isFinite(s.period) ? `Period is ${s.period.toFixed(2)} s.` : 'Not blinking.' } },
      { kind: 'measure', lv: 'apply', title: 'Measure',
        text: 'Put the red probe on the capacitor\'s + leg, column 28, and watch the reading swing. Wait until you have seen both its lowest and highest values.',
        want: { label: 'capacitor', swingMin: 2.6, swingMax: 6.4 },
        explain: 'It swings between 3 V and 6 V, one third and two thirds of 9 V. Those are the 555\'s two switching points.' },
      { kind: 'number', lv: 'apply', title: 'Work it out',
        text: 'Period ≈ 0.693 × (Ra + 2·Rb) × C. With Ra = 1 kΩ, Rb = 68 kΩ and C = 10 µF, what is the period in seconds?',
        answer: 0.95, tol: 0.06, unit: 's',
        explain: '0.693 × (1,000 + 136,000) × 0.00001 ≈ 0.95 s.' },
      { kind: 'explain', lv: 'understand', title: 'Explain',
        text: 'Nobody presses a button, yet the LED keeps blinking. In your own words, what keeps the cycle going?',
        points: ['C1 charges through Ra and Rb until it reaches two thirds of the supply.', 'The chip notices, switches its output, and drains C1 through Rb.', 'At one third it switches back, so the end of each half starts the next one.'] },
      { kind: 'fault', lv: 'analyze', title: 'Fix it',
        text: 'This blinker has stopped blinking. Use the meter on the chip\'s pins and the parts around it. Pin 1 is at the bottom left of the chip, beside the notch.',
        faults: [
          { id: 'rb', apply: { kind: 'open', ref: 'Rb' }, part: 'Rb', explain: 'Rb was cracked open. The capacitor could never charge, so pins 2 and 6 sat at 0 V and the output stayed high: the LED stayed on.' },
          { id: 'rst', apply: { kind: 'wire', wire: 2 }, part: 'reset wire', explain: 'The reset wire to pin 4 was broken. On this bench a loose reset pin reads near 0 V and stops the chip. On a real 555 it can do anything: run, stop, or reset at random when your hand comes near. So always tie pin 4 to +.' },
          { id: 'led', apply: { kind: 'wire', wire: 6 }, part: 'LED ground wire', explain: 'The LED\'s ground wire was broken. Pin 3 was switching fine, but the LED had no path back to the battery.' },
          { id: 'vcc', apply: { kind: 'wire', wire: 0 }, part: 'pin 8 power wire', explain: 'The power wire to pin 8 was broken, so the chip had no supply even though the rail read 9 V.' },
        ],
        suspects: ['Ra', 'Rb', 'C1', 'reset wire', 'pin 8 power wire', 'LED ground wire', 'LED'] },
    ],
  },
  {
    id: 'diode',
    title: 'Diodes and polarity',
    intro: 'Some parts care which way around they go. That is called polarity. A diode is the plainest example: a one-way valve for current. You will turn one around, clip the battery on backward and see how one cheap diode saves a circuit, then find out what is wrong with a board someone else built.',
    circuit: diodeCircuit,
    frame: [-15, 25], // columns to show, so small marks such as the band can be seen
    leak: METER,
    defaults: { vcc: 9, R1: 470, 'D1.rev': 0 },
    analysis: () => ({ step: 1e-4, tstop: 2e-3 }),
    loop: false,
    knob: { ref: 'D1.rev', label: 'Diode D1', options: [0, 1], fmt: (v) => (v ? 'Band to battery' : 'Band to R1'), redraw: true, secret: true },
    knob2: { ref: 'vcc', label: '9 V battery', options: [9, -9], fmt: (v) => (v > 0 ? 'On correctly' : 'On backward'), redraw: true },
    scope: null,
    stats: (r, node, def, values) => ({ ...ledStats(r, node, def, values), led_mA: Math.max(0, endV(r, node('h', 15)) - endV(r, node('h', 21))) / (r.actual?.R1 ?? 470) * 1000, afterD1_V: endV(r, node('h', 15)) }),
    steps: [
      { kind: 'choice', lv: 'understand', title: 'Predict',
        text: 'Find D1, the black part with a silver band. It is a diode. Current can go in at the plain end, the anode, and out at the band, the cathode. Right now the band points toward R1 and the LED is lit. What happens if you turn D1 around?',
        options: ['The LED gets brighter', 'The LED goes dark', 'Nothing changes'], answer: 1,
        explain: 'It goes dark. Current would have to enter at the band, and a diode blocks that way. This circuit has only one path, so when D1 stops the current, it stops everywhere. A resistor would work either way around. A diode does not.' },
      { kind: 'goal', lv: 'apply', title: 'Try it',
        todo: 'In the Parts bin below: turn D1 around and look at the LED, then turn it back. Next clip the battery on backward and read the message here. Then clip it on correctly again.',
        text: 'Test D1 both ways, then make the classic mistake: a battery clipped on backward. D1 is there to protect everything after it.',
        check: (s, S) => {
          const seen = S.stepState.diode ??= {}, rev = !!S.values['D1.rev'], back = S.values.vcc < 0;
          if (rev && !back) seen.blocked = true;
          if (!rev && back) seen.saved = true;
          const now = back ? (rev ? `Both are backward, so D1 lets the wrong polarity through: ${s.afterD1_V.toFixed(1)} V after D1. A chip there could be destroyed.` : 'The battery is backward, but D1 blocks it. The circuit after D1 gets almost 0 V, not −9 V. The LED is dark and nothing is harmed.')
            : rev ? 'D1 is in backwards. It blocks, and the LED is dark.' : `The LED is lit, with ${s.led_mA.toFixed(1)} mA.`;
          if (seen.blocked && seen.saved && !rev && !back) return { ok: true, msg: `${now} You have seen D1 pass current one way, and block it the other way.` };
          const left = !seen.blocked ? 'Next: with the battery on correctly, turn D1 around.' : !seen.saved ? 'Next: with the band toward R1, clip the battery on backward.' : 'Next: put both back the right way.';
          return { ok: false, msg: `${now} ${left}` };
        } },
      { kind: 'measure', lv: 'apply', title: 'Measure', reset: true,
        text: 'D1 is the right way around again. Put the red probe just after D1, in column 15. The battery gives 9 V. How much gets through?',
        want: { label: 'after D1', min: 8.1, max: 8.6 },
        explain: 'The other 0.7 V is across D1. A silicon diode takes about 0.7 V for itself whenever it conducts. That is its forward voltage, and it is the small price of the protection.' },
      { kind: 'number', lv: 'apply', title: 'Work it out',
        text: 'Two parts now take a fixed share of the 9 V: the diode 0.7 V and the LED 2 V. R1, 470 Ω, gets what is left. How many milliamps flow?',
        answer: 13.4, tol: 0.03, unit: 'mA',
        explain: '9 − 0.7 − 2 = 6.3 V across R1, and 6.3 V ÷ 470 Ω = 0.0134 A = 13.4 mA. Without D1 it would be 14.9 mA, so you can hardly see the difference.' },
      { kind: 'explain', lv: 'understand', title: 'Explain',
        text: 'Guitar pedals often have a diode like D1 right after the battery. In your own words, how does it protect the pedal, and what does the pedal give up for it?',
        points: ['With the battery on correctly, current enters D1 at the anode, so it conducts and the pedal runs.', 'With the battery backward, D1 blocks, so no current is pushed the wrong way through the other parts.', 'The price is about 0.7 V, so the pedal gets a little less than the battery gives.'] },
      { kind: 'fault', lv: 'analyze', title: 'Fix it',
        text: 'Someone else built this one, and something is wrong, even if the LED lights. On a healthy board you read 9 V at the + rail, 8.3 V after D1 (column 15), about 2 V at the LED\'s + leg (column 21) and 0 V in column 22. Look closely at the parts first, then measure.',
        setValues: { vcc: 9, 'D1.rev': 0 },
        nudge: 'Not that one. Look at which way the parts point, then compare each reading with the healthy ones. Where is the first one that differs?',
        faults: [
          { id: 'flip', apply: { ref: 'D1', kind: 'flip' }, part: 'D1, in backwards', explain: 'D1 was in backwards, with its band toward the battery. 9 V arrived at column 10, but column 15 read almost 0 V. A diode that has burned open gives the same readings, so always check the band before you blame the part.' },
          { id: 'short', apply: { ref: 'D1', kind: 'short' }, part: 'D1, shorted', explain: 'D1 was shorted. The LED lit, but column 15 read the full 9 V, so the usual 0.7 V drop was missing. A shorted diode passes current both ways. The next backward battery would have reached the whole circuit.' },
          { id: 'r', apply: { ref: 'R1', kind: 'open' }, part: 'R1', explain: 'R1 was broken open. Nearly the full 9 V reached column 15 and none of it reached column 21. With no current, D1 dropped only about 0.2 V, less than its usual 0.7 V.' },
          { id: 'led', apply: { ref: 'D2', kind: 'open' }, part: 'LED', explain: 'The LED was dead. Columns 15 and 21 both read about 8.7 V, because no current flowed and R1 dropped nothing. Column 22 read 0 V, so the black wire was good.' },
          { id: 'w1', apply: { kind: 'wire', wire: 1 }, part: 'black wire', explain: 'The black wire was broken. With no way back to the battery, no current flowed, and even column 22 was not at 0 V. That is what clears the LED.' },
        ],
        suspects: ['D1, in backwards', 'D1, shorted', 'R1', 'LED', 'red wire', 'black wire'] },
    ],
  },
  {
    id: 'transistor',
    title: 'Transistor as a switch',
    intro: 'A chip or a sensor can often push only a trickle of current. A transistor lets that trickle switch something much bigger. You will switch an LED with a thin control current, choose the base resistor, see what happens without one, and repair a switch that has stopped working.',
    circuit: switchCircuit,
    frame: [9, 33],
    leak: METER,
    defaults: { vcc: 9, R1: 470, R2: 470e3, ctl: 1 },
    analysis: () => ({ step: 1e-4, tstop: 2e-3 }),
    loop: false,
    knob: { ref: 'R2', label: 'Base resistor R2', options: [0, 1e3, 4.7e3, 10e3, 47e3, 100e3, 470e3, 1e6], fmt: (v) => (v ? fmtR(v) : 'None (plain wire)'), redraw: true },
    knob2: { ref: 'ctl', label: 'Control wire', options: [1, 0], fmt: (v) => (v ? 'To the + rail (on)' : 'To the − rail (off)'), redraw: true, live: true },
    scope: null,
    stats: (r, node, def, values) => {
      const b = endV(r, node('g', 20));
      return { ...ledStats(r, node, def, values), led_mA: Math.max(0, endV(r, node('h', 29)) - endV(r, node('h', 23))) / (r.actual?.R1 ?? 470) * 1000,
        base_mA: Math.max(0, endV(r, node('g', 14)) - b) / Math.max(values.R2, 0.01) * 1000, base_V: b, collector_V: endV(r, node('g', 21)) };
    },
    // No base resistor: the base takes all the current the battery can give, and the transistor is gone.
    wreck: (s, v) => (v.R2 === 0 && v.ctl ? { ref: 'Q1', msg: 'Pop! With no base resistor, nothing limited the current into the base, and Q1 burned out in an instant. The base is a diode inside, so like an LED it always needs a resistor in series. Choose one, then replace the transistor.' } : null),
    steps: [
      { kind: 'choice', lv: 'understand', title: 'Predict',
        text: 'Q1 is a transistor. It has three legs: emitter, base and collector. The LED\'s current can only get back to the battery in at the collector and out at the emitter. The yellow control wire reaches the base through R2, and R2 lets through less than 1 mA. A bright LED needs about 15 mA. With a 10 kΩ R2, what does the LED do when the control wire goes to the + rail?',
        options: ['It stays dark, because 1 mA is too little', 'It lights fully', 'It glows faintly, with 1 mA'], answer: 1,
        explain: 'It lights fully. The control current does not go through the LED. It only tells Q1 to turn on the other path, from collector to emitter, and the LED\'s 15 mA comes straight from the battery through there.' },
      { kind: 'goal', lv: 'apply', title: 'Try it',
        todo: 'In the Parts bin below, change R2 until the collector is below 0.3 V with no more than 1 mA into the base. Also move the control wire to the − rail once to see the LED go out, then back to +.',
        text: 'The LED is dim because R2 lets too little current into the base, so Q1 is only partly on. A switch should be fully on or fully off. Fully on, called saturated, leaves almost no voltage between collector and emitter. Get there with a small base current.',
        check: (s, S) => {
          const seen = S.stepState.transistor ??= {};
          if (S.values['Q1.burned']) return { ok: false, msg: 'Q1 is burned out. Choose a base resistor, then replace the transistor.' };
          if (!S.values.ctl) { seen.off = true; return { ok: false, msg: 'Control at 0 V: no base current, so Q1 is off and the LED is dark. Move the control wire back to +.' }; }
          const now = `Base current ${s.base_mA < 0.1 ? s.base_mA.toFixed(3) : s.base_mA.toFixed(2)} mA switches ${s.led_mA.toFixed(1)} mA through the LED. Collector at ${s.collector_V.toFixed(2)} V.`;
          if (s.collector_V >= 0.3) return { ok: false, msg: `${now} Q1 is only partly on. It needs more base current.` };
          if (s.base_mA > 1) return { ok: false, msg: `${now} Fully on, but the base takes more than it needs. Use a bigger R2.` };
          return seen.off ? { ok: true, msg: `${now} A small current controls a big one.` } : { ok: false, msg: `${now} Fully on. Now move the control wire to the − rail and back.` };
        } },
      { kind: 'measure', lv: 'apply', title: 'Measure the base', reset: true, setValues: { R2: 10e3 },
        text: 'R2 is now 10 kΩ and the control wire is on the + rail, at 9 V. Put the red probe on Q1\'s base, in column 20.',
        want: { label: 'base', min: 0.6, max: 0.85 },
        explain: 'Inside Q1, base to emitter is a silicon diode, so it holds the base near 0.7 V. R2 takes the other 8.3 V. That is why the base can never sit at 9 V in a healthy circuit.' },
      { kind: 'measure', lv: 'apply', title: 'Measure the collector', reset: true, setValues: { R2: 10e3 },
        text: 'The LED is lit. Now put the red probe on the collector, in column 21, where the LED\'s − leg joins Q1.',
        want: { label: 'collector', min: 0, max: 0.3 },
        explain: 'Almost 0 V. Fully on, Q1 acts like a closed switch between the LED and the − rail. When it is off, no current flows and the collector floats up, to about 7.5 V here.' },
      { kind: 'number', lv: 'apply', title: 'Work it out',
        text: 'The control wire is at 9 V and the base sits at 0.7 V. R2 is 10 kΩ. How many milliamps flow into the base?',
        answer: 0.83, tol: 0.03, unit: 'mA',
        explain: '(9 − 0.7) V ÷ 10,000 Ω = 0.00083 A = 0.83 mA. The LED gets about 15 mA, 18 times as much. This transistor can pass about 150 times its base current, so 0.83 mA turns it fully on with plenty to spare.' },
      { kind: 'explain', lv: 'understand', title: 'Explain',
        text: 'The control wire carries less than 1 mA, yet it turns a 15 mA LED on and off. In your own words, where does the LED\'s current come from, and what does the base current do?',
        points: ['The LED\'s current comes from the battery, through R1 and the LED, into the collector and out of the emitter.', 'The base current does not feed the LED. It only turns on the path from collector to emitter.', 'With no base current that path is off, so the LED goes dark.'] },
      { kind: 'fault', lv: 'analyze', title: 'Fix it',
        text: 'This switch does not work as it should. Move the control wire between + and − in the Parts bin to test it. A healthy one, with control at +, reads about 0.7 V at the base (column 20), almost 0 V at the collector (21) and 0 V at the emitter (19). With control at −, the LED is dark. Look closely at the parts, too.',
        todo: 'Test it with the control wire at + and at −. Tap holes to measure, and compare with a healthy circuit. When you know what is wrong, tap it in the Suspects list.',
        setValues: { R1: 470, R2: 10e3, ctl: 1 },
        nudge: 'Not that one. Compare the base, the collector and the emitter with the healthy readings, with the control wire at + and at −. Which one is the first to look wrong?',
        faults: [
          { id: 'nores', apply: [{ ref: 'R2', kind: 'bridge' }, { ref: 'Q1', kind: 'open' }], part: 'R2 (base resistor)',
            near: { 'Q1 (transistor)': 'Q1 is dead, but something killed it. Put in a new one now and it would burn out as well. What should be between the control wire and the base?' },
            explain: 'The base resistor was missing. Someone had run a plain wire to the base, so it read 9 V instead of 0.7 V. Nothing limited the current, and Q1 burned out. Put R2 in first, then replace Q1.' },
          { id: 'short', apply: { ref: 'Q1', kind: 'short' }, part: 'Q1 (transistor)', explain: 'Q1 was shorted from collector to emitter. The base behaved normally, but the LED stayed lit with the control wire at −. A switch that will not turn off is a common way for a transistor to fail.' },
          { id: 'emitter', apply: { kind: 'wire', wire: 1 }, part: 'emitter wire', explain: 'The emitter wire was broken. The emitter should read 0 V, but with control at + it floated up to more than 8 V and took the base with it. With no way back to the battery, neither current could flow.' },
          { id: 'r2', apply: { ref: 'R2', kind: 'open' }, part: 'R2 (base resistor)', explain: 'R2 was broken open. The control wire was at 9 V, but the base read 0 V, so no current reached it and Q1 never turned on.' },
          { id: 'led', apply: { ref: 'D1', kind: 'open' }, part: 'LED', explain: 'The LED was dead. Q1 did its job: 0.7 V at the base and 0 V at the collector. Column 23, before the LED, sat at 9 V, so the supply and R1 were good too.' },
        ],
        suspects: ['R1', 'LED', 'Q1 (transistor)', 'R2 (base resistor)', 'emitter wire'] },
    ],
  },
];

// Every lesson ends with its practice set.
const PRACTICE_STEP = { kind: 'practice', title: 'Practice', text: 'You have built it, measured it and fixed it. These questions come at the same ideas from other directions.' };

export function defaults(lesson) {
  if (lesson.defaults) return { ...lesson.defaults };
  const v = { vcc: lesson.circuit.battery.v };
  for (const p of lesson.circuit.parts) if (p.value !== undefined) v[p.ref] = p.value;
  return v;
}

// ---------- tube bench ----------
LESSONS.push({
  id: 'tube',
  title: 'Tube amp bench',
  intro: 'This is a two-stage 12AX7 guitar preamp, built on a turret board and running at 300 V. Voltages like this can kill in a real amp. You will learn the safety habits first, then power it up and hear a guitar through it, take measurements, and find a fault a customer brought in.',
  bench: 'tube',
  circuit: { parts: [], labels: { 'B+': ['B+'], 'V1a plate': ['V1a plate'], 'V1b plate': ['V1b plate'] } },
  defaults: { rk1: 1500, bplus: 300, vol: 0.5 },
  knob: { ref: 'rk1', label: 'V1a cathode resistor', options: [820, 1500, 2700, 10000], fmt: fmtR },
  knob2: { ref: 'bplus', label: 'B+ supply', options: [250, 300, 350], fmt: (v) => v + ' V' },
  scope: { audio: true },
  steps: [
    { kind: 'choice', lv: 'understand', title: 'Predict',
      text: 'Tube amps run at hundreds of volts. You switch this amp off and pull the plug. Is it now safe to touch the B+ turret?',
      options: ['Yes, it is unplugged', 'Not until the filter capacitor has drained and you have measured it', 'Only once the tubes have cooled down'], answer: 1,
      explain: 'The big filter capacitor stores B+ and can hold a lethal charge for minutes after the plug is pulled. A bleeder resistor drains it slowly. Real technicians always measure B+ before touching anything, every time.' },
    { kind: 'goal', lv: 'apply', title: 'Power up',
      todo: 'Tap Plug in and switch on in Amp controls, just below. When the tube glows, tap Play guitar (turn your sound on). Then tap Next.',
      text: 'Plug the amp in, switch it on and watch the heaters glow as the tube warms up. When it is warm, press Play to hear a guitar through the amp. Try the Volume knob and the pickup choices.',
      check: (s, S) => S.amp.played ? { ok: true, msg: 'You are hearing the guitar through two simulated 12AX7 stages.' } : { ok: false, msg: S.amp.power ? (S.amp.heat < 0.9 ? 'Warming up…' : 'Warm. Press Play.') : 'The amp is off.' } },
    { kind: 'measure', lv: 'apply', title: 'Measure',
      todo: 'Check the amp is on (Amp controls, below). Then tap the turret with the yellow \'Tap here\' ring (V1a plate), or pick V1a plate from the list on the meter.',
      text: 'With the amp on, measure V1a\'s plate turret, marked "V1a plate". The black probe is on the ground lug. On a live amp, keep one hand in your pocket so current can never cross your chest.',
      want: { label: 'V1a plate', min: 165, max: 240 },
      explain: 'Around 203 V. The plate resistor drops the rest of the B+. That drop tells you how much current the tube is drawing.' },
    { kind: 'number', lv: 'apply', title: 'Work it out',
      text: 'B+ is 300 V and V1a\'s plate sits at 203 V. How many milliamps flow through the 100 kΩ plate resistor?',
      answer: 0.97, tol: 0.08, unit: 'mA',
      explain: '(300 − 203) V ÷ 100,000 Ω = 0.00097 A = 0.97 mA. Preamp tubes run on about a milliamp.' },
    { kind: 'explain', lv: 'understand', title: 'Explain',
      text: 'B+ is 300 V, but the plate reads only 203 V. In your own words, why is it lower, and which way would it move if the tube drew more current?',
      points: ['The plate gets its voltage through the plate resistor.', 'The tube’s current flows through that resistor, which drops 97 V on the way.', 'More current would mean a bigger drop, so the plate voltage would fall.'] },
    { kind: 'goal', lv: 'apply', title: 'Work safely',
      todo: 'In Amp controls, tap Switch off and unplug, then Clip on discharge tool. When B+ reads 0 V, set V1a cathode resistor to 820 Ω in the Parts bin.',
      text: 'Change V1a\'s cathode resistor to 820 Ω to bias it hotter. The parts bin stays locked while the chassis is live. Switch off, pull the plug, clip on the discharge tool, and wait until the meter shows B+ near 0 V. Then swap the part. Switching off alone is not enough: inside an amp that is still plugged in, the wiring up to the switch stays live.',
      check: (s, S) => S.values.rk1 === 820 ? { ok: true, msg: 'Part changed safely. Plug in, switch back on and listen: the first stage now draws more current and runs a little cleaner.' } : { ok: false, msg: `B+ is ${S.amp.bnow.toFixed(0)} V.` } },
    { kind: 'fault', lv: 'analyze', title: 'Fix it',
      todo: 'Plug in and switch on, then tap Play guitar. Tap turrets to measure them. When you know what is wrong, tap your suspect below.',
      text: 'A customer says this amp sounds wrong. Switch it on, listen, look at the tube, and measure the turrets. Compare with a healthy amp: plates near 203 V, cathodes near 1.5 V, V1b grid at 0 V.',
      setValues: { rk1: 1500, bplus: 300 },
      faults: [
        { id: 'weak', apply: { id: 'weak' }, part: 'V1 (the 12AX7)', explain: 'The 12AX7 was worn out. Low emission meant less current: plates sat near 240 V instead of 203 V, cathodes near 0.9 V, and the gain fell from about 59 to 33. Tube testers measure exactly this.' },
        { id: 'leaky', apply: { id: 'leaky' }, part: 'C2 coupling cap', explain: 'The coupling capacitor was leaking DC. V1b\'s grid should sit at 0 V but read about +3.6 V, which pulled V1b\'s plate down to about 88 V and made it distort. Leaky coupling caps are a classic vintage-amp fault.' },
        { id: 'rp1', apply: { id: 'rp1' }, part: 'Rp1 plate resistor', explain: 'V1a\'s plate resistor had gone open. Its plate read 0 V, so the first stage passed no signal at all. Old carbon-composition resistors often drift or open up.' },
        { id: 'heater', apply: { id: 'heater' }, part: 'heater wiring', explain: 'The heater wiring was broken, so the tube never glowed. With a cold cathode no current flows: both plates sat at the full 300 V and the cathodes at 0 V. Always look for the glow first.' },
      ],
      suspects: ['V1 (the 12AX7)', 'C2 coupling cap', 'Rp1 plate resistor', 'Rk1 cathode resistor', 'heater wiring'] },
  ],
});

for (const l of LESSONS) l.steps.push(PRACTICE_STEP);
