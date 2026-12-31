// Schematics for "How circuits work", built from the drawing kit the radio
// track uses, plus the symbols it lacks (transistors, op-amps, logic gates).
// Text is sized for a 440-wide drawing so it stays readable on a phone.

import { W, dot, T as T0, R, C as C0, L, G, D, SW, XFMR } from '../radio/draw.js';

export { W, dot, R, L, G, D, SW };
export const T = (x, y, s, cls = 'c2', anchor = 'middle', size) => T0(x, y, s, cls + (size ? `" style="font-size:${size}px` : ''), anchor);
// Capacitor with its labels moved clear of the plates.
export function C(x1, y1, x2, y2, ref = '', val = '', kind = '', cls = '') {
  const mx = (x1 + x2) / 2, my = (y1 + y2) / 2;
  return C0(x1, y1, x2, y2, '', '', kind, cls) + (y1 === y2 ? T(mx, my - 19, ref) : (ref ? T(mx + 19, val ? my - 2 : my + 5, ref, 'c2', 'start') : '') + (val ? T(mx + 19, ref ? my + 14 : my + 5, val, 'c2', 'start') : ''));
}

// ---------- extra symbols ----------
// Battery between (x,y1) + and (x,y2) −.
export function BAT(x, y1, y2, label = '', cls = '') {
  const m = (y1 + y2) / 2;
  return `<path class="w ${cls}" d="M${x} ${y1}V${m - 5}M${x - 15} ${m - 5}H${x + 15}M${x} ${m + 5}V${y2}"/><path class="w ${cls} pl" d="M${x - 8} ${m + 5}H${x + 8}"/>` +
    T(x - 20, m - 7, '+', 'c2', 'middle', 15) + (label ? T(x + 21, m + 5, label, 'c2', 'start') : '');
}
export function LAMP(x, y, cls = '', r = 14) {
  const k = r * 0.7;
  return `<circle class="w fillb ${cls}" cx="${x}" cy="${y}" r="${r}"/><path class="w ${cls}" d="M${x - k} ${y - k}L${x + k} ${y + k}M${x + k} ${y - k}L${x - k} ${y + k}"/>`;
}
export function LED(x1, y1, x2, y2, ref, val, cls = '') {
  const mx = (x1 + x2) / 2, my = (y1 + y2) / 2;
  return D(x1, y1, x2, y2, ref, val, cls) + `<path class="w thin" d="M${mx - 13} ${my - 3}l-11 -8m0 5v-5h5M${mx - 13} ${my + 7}l-11 -8m0 5v-5h5"/>`;
}
export function ACS(x, y, label = '', r = 16) {
  return `<circle class="w fillb" cx="${x}" cy="${y}" r="${r}"/><path class="w" d="M${x - 9} ${y}q4.5 -10 9 0q4.5 10 9 0"/>` + (label ? T(x, y + r + 17, label, 'c1') : '');
}
// MOSFET. Gate on the left at (x-30,y), drain and source at (x,y∓32).
// type 'n' has its source at the bottom, 'p' at the top (as in CMOS stacks).
export function MOS(x, y, type = 'n', cls = '', ref = '', refx = 10) {
  const c = x - 12, src = type === 'n' ? 1 : -1;
  const ar = type === 'n' ? `M${c + 1} ${y}l8 -4v8z` : `M${x - 1} ${y}l-8 -4v8z`;
  return `<path class="w ${cls}" d="M${x - 30} ${y}H${c - 6}M${c - 6} ${y - 12}V${y + 12}M${x} ${y - 32}V${y - 11}H${c}M${x} ${y + 32}V${y + 11}H${c}M${c} ${y}H${x}V${y + 11 * src}"/>` +
    `<path class="w pl ${cls}" d="M${c} ${y - 15}V${y - 7}M${c} ${y - 4}V${y + 4}M${c} ${y + 7}V${y + 15}"/><path class="w fillw ${cls}" d="${ar}"/>` + (ref ? T(x + refx, y + 5, ref, 'c2', refx < 0 ? 'end' : 'start') : '');
}
// NPN transistor. Base at (x-30,y), collector (x,y-32), emitter (x,y+32).
export function NPN(x, y, cls = '', ref = '') {
  return `<path class="w ${cls}" d="M${x - 30} ${y}H${x - 14}M${x - 14} ${y - 6}L${x} ${y - 18}V${y - 32}M${x - 14} ${y + 6}L${x} ${y + 18}V${y + 32}"/><path class="w pl ${cls}" d="M${x - 14} ${y - 14}V${y + 14}"/>` +
    `<path class="w fillw ${cls}" d="M${x - 1} ${y + 17}l-9 -2l5 -6z"/>` + (ref ? T(x + 10, y + 5, ref, 'c2', 'start') : '');
}
// Op-amp or comparator: inputs at (x,y∓16), output at (x+58,y). top: sign of the upper input.
export function OPAMP(x, y, top = '−', label = '') {
  return `<path class="w fillb" d="M${x} ${y - 32}V${y + 32}L${x + 58} ${y}Z"/>` + T(x + 10, y - 11, top, 'c2', 'middle', 15) + T(x + 10, y + 21, top === '−' ? '+' : '−', 'c2', 'middle', 15) + (label ? T(x + 28, y + 5, label, 'c1', 'middle', 11) : '');
}
// Logic gates. Inputs at (x,y∓10) (or (x,y) for an inverter), output at (x+46,y).
export function GATE(kind, x, y, cls = '') {
  const inv = kind === 'NOT' || kind === 'NAND' || kind === 'NOR';
  const end = inv ? 38 : 46;
  let s = '';
  if (kind === 'NOT') s = `<path class="w fillb ${cls}" d="M${x + 6} ${y - 14}V${y + 14}L${x + 32} ${y}Z"/><path class="w ${cls}" d="M${x} ${y}h6"/>`;
  else {
    s += `<path class="w ${cls}" d="M${x} ${y - 10}h${kind === 'OR' || kind === 'NOR' || kind === 'XOR' ? 9 : 4}M${x} ${y + 10}h${kind === 'OR' || kind === 'NOR' || kind === 'XOR' ? 9 : 4}"/>`;
    if (kind === 'AND' || kind === 'NAND') s += `<path class="w fillb ${cls}" d="M${x + 4} ${y - 17}h12a16.5 17 0 0 1 0 34h-12z"/>`;
    else s += `<path class="w fillb ${cls}" d="M${x + 5} ${y - 17}q22 0 28 17q-6 17 -28 17q8 -17 0 -34z"/>`;
    if (kind === 'XOR') s += `<path class="w ${cls}" d="M${x} ${y - 17}q8 17 0 34"/>`;
  }
  if (inv) s += `<circle class="w fillb ${cls}" cx="${x + 36}" cy="${y}" r="3.6"/><path class="w ${cls}" d="M${x + 39.6} ${y}h${46 - 39.6}"/>`;
  else s += `<path class="w ${cls}" d="M${x + 33} ${y}h${end - 33}"/>`;
  return s;
}
export function BOX(x, y, w, h, label, sub = '', cls = '') {
  return `<rect class="w fillb ${cls}" x="${x}" y="${y}" width="${w}" height="${h}" rx="5"/>` + T(x + w / 2, y + h / 2 + (sub ? -2 : 5), label, 'c2') + (sub ? T(x + w / 2, y + h / 2 + 14, sub, 'c1', 'middle', 11) : '');
}
export const ARROW = (x1, y, x2, cls = '') => `<path class="w ${cls}" d="M${x1} ${y}H${x2}"/><path class="w fillw ${cls}" d="M${x2} ${y}l-8 -4v8z"/>`;
const MOTOR = (x, y, cls = '') => `<circle class="w fillb ${cls}" cx="${x}" cy="${y}" r="18"/>` + T(x, y + 6, 'M', 'c2', 'middle', 17);
export const XTAL = (x, y) => `<path class="w pl" d="M${x - 9} ${y - 12}V${y + 12}M${x + 9} ${y - 12}V${y + 12}"/><rect class="w fillb" x="${x - 5}" y="${y - 14}" width="10" height="28"/>`;
export const RAIL = (x, y, s) => `<path class="w" d="M${x - 12} ${y}h24"/>` + T(x, y - 7, s, 'c1');

export const svg = (h, body, label, w = 440) => `<svg viewBox="0 0 ${w} ${h}" class="ckt" role="img" aria-label="${label}">${body}</svg>`;

// The four-diode bridge, used by the figure and the live demo.
// pos / neg: classes for the pairs that conduct on each half of the wave.
// Current always runs anode to cathode: AC corner to +, and − back to AC.
export function bridge(cx, cy, s, pos = '', neg = '') {
  const t = [cx, cy - s], b = [cx, cy + s], minus = [cx - s, cy], plus = [cx + s, cy];
  return D(...t, ...plus, '', '', pos) + D(...minus, ...b, '', '', pos) +
    D(...b, ...plus, '', '', neg) + D(...minus, ...t, '', '', neg) +
    dot(...t) + dot(...b) + dot(...minus) + dot(...plus);
}

// ---------- one figure per page ----------
const FIG = {
  loop: [svg(190,
    BAT(40, 40, 150, '9 V') + W('M40 40H60') + SW(60, 40, 120, 40, true) + W('M120 40H160V80M160 108V150H40') + LAMP(160, 94) + T(100, 178, 'lamp: limits itself', 'c1') +
    BAT(262, 40, 150, '9 V') + W('M262 40H280') + R(280, 40, 370, 40, 'R', '350 Ω') + W('M370 40H400V65') + LED(400, 65, 400, 125) + W('M400 125V150H262') + T(330, 178, 'LED: needs a resistor', 'c1'),
    'Two loops: a battery, switch and lamp, and a battery, resistor and LED'), 'The lamp loop, and the LED loop with its current limiter'],
  divider: [svg(220,
    BAT(50, 30, 190, '9 V') + W('M50 30H180') + R(180, 30, 180, 110, 'R1', '10 kΩ') + R(180, 110, 180, 190, 'R2', '10 kΩ') + W('M50 190H350') + dot(180, 110) + dot(180, 190) +
    W('M180 110H350') + T(280, 100, 'Vout = 4.5 V', 'c1', 'start') + W('M350 110V120', 'dash') + R(350, 120, 350, 180, 'load', '', 'dash') + W('M350 180V190', 'dash') + G(180, 190),
    'Two resistors in series across a battery, with the output taken from the point between them'), 'Voltage divider. The dashed part is whatever you connect to it'],
  sensor: [svg(220,
    BAT(50, 30, 190, '5 V') + W('M50 30H180') + R(180, 30, 180, 110) + `<circle class="w" cx="180" cy="70" r="24"/><path class="w thin" d="M136 38l20 14m-7 1h7v-7M130 54l20 14m-7 1h7v-7"/>` + T(212, 66, 'LDR', 'c2', 'start') + T(212, 81, 'light sensor', 'c1', 'start') +
    R(180, 110, 180, 190, 'R2', '10 kΩ') + W('M50 190H180') + dot(180, 110) + G(180, 190) + ARROW(180, 110, 300) + T(310, 106, 'to a chip input', 'c1', 'start') + T(310, 122, 'or comparator', 'c1', 'start'),
    'A light dependent resistor and a fixed resistor forming a voltage divider'), 'A light sensor: a divider with one resistor that reacts'],
  rectifier: [svg(230,
    ACS(42, 110) + T(22, 115, 'AC', 'c1', 'end') + W('M42 94V26H165V40') +
    bridge(165, 110, 70) + W('M42 126V204H165V180') + W('M95 110H78V214H350V190') + W('M235 110H350V120') + R(350, 120, 350, 190, 'load') + T(300, 100, '+', 'c2', 'middle', 15) + T(300, 208, '−', 'c2', 'middle', 15),
    'An AC source feeding four diodes in a diamond, with a load across the other two corners'), 'Bridge rectifier: AC in at the top and bottom, DC out at the sides'],
  smoothing: [svg(190,
    BOX(20, 40, 90, 140, 'bridge', 'rectifier') + W('M110 60H360M110 160H360') + C(200, 60, 200, 160, 'C1', '2200 µF', 'e') + dot(200, 60) + dot(200, 160) + R(360, 60, 360, 160, 'load') + T(150, 52, 'bumps', 'c1') + T(300, 52, 'nearly steady', 'c1'),
    'A rectifier followed by a large capacitor across the load'), 'A filter capacitor sits across the output, next to the load'],
  regulator: [svg(200,
    ARROW(20, 60, 160) + T(60, 50, '12 V, bumpy', 'c1') + BOX(160, 36, 100, 50, '7805') + ARROW(260, 60, 420) + T(362, 50, 'steady 5 V', 'c1') + W('M210 86V160') + C(100, 60, 100, 160, '', '0.33 µF') + C(320, 60, 320, 160, '', '0.1 µF') + W('M100 160H320') + dot(100, 60) + dot(320, 60) + dot(210, 160) + G(210, 160) + T(150, 78, 'IN', 'c1', 'end', 11) + T(268, 78, 'OUT', 'c1', 'start', 11) + T(218, 102, 'GND', 'c1', 'start', 11),
    'A 7805 regulator with a small capacitor at its input and output'), 'Three pins: in, ground, out. The small capacitors keep it stable'],
  switch: [svg(240,
    RAIL(250, 24, '+12 V') + W('M250 24V50') + L(250, 50, 250, 120, 5, 1, 'relay coil') + W('M250 38H190V60') + D(190, 118, 190, 52, '', '') + W('M190 118V130H250M250 120V146') + dot(250, 38) + dot(250, 130) + T(178, 88, 'D1', 'c2', 'end') + T(178, 103, 'flyback', 'c1', 'end', 11) +
    MOS(250, 178, 'n', '', 'Q1') + W('M250 210V214') + G(250, 212) + R(90, 178, 170, 178, 'Rg', '220 Ω') + W('M170 178H220') + dot(185, 178) + T(20, 174, 'chip pin', 'c1', 'start') + T(20, 189, '0 or 5 V', 'c1', 'start') + W('M82 178H90') + W('M185 178') + R(185, 178, 185, 226, '', '') + T(197, 209, '10 kΩ', 'c2', 'start', 12) + G(185, 222),
    'A chip pin drives a MOSFET gate through a resistor. The MOSFET switches a relay coil, with a flyback diode across the coil'), 'A tiny signal at the gate switches a relay coil'],
  pwm: [svg(190,
    `<path class="w hot" d="M30 60V30H50V60H110V30H130V60H190V30H210V60"/>` + T(120, 82, '25 % on: dim', 'c1') + `<path class="w hot" d="M30 150V120H90V150H110V120H170V150H190V120H210"/>` + T(120, 172, '75 % on: bright', 'c1') +
    RAIL(350, 26, '+12 V') + W('M350 26V44') + LAMP(350, 58) + W('M350 72V96') + MOS(350, 128, 'n') + G(350, 160) + ARROW(236, 128, 318, 'hot') + T(268, 118, 'PWM', 'c1'),
    'Two pulse trains, one on a quarter of the time and one on three quarters, driving a MOSFET and lamp'), 'The pulses never change height, only how long they stay on'],
  hbridge: [svg(230,
    RAIL(220, 22, '+12 V') + W('M120 36H320M220 22V36') + W('M120 36V44M320 36V44M120 108V122M320 108V122M120 186V200H320V186M220 200V204') + MOS(120, 76, 'n', '', 'Q1', -46) + MOS(320, 76, 'n', '', 'Q2') + MOS(120, 154, 'n', '', 'Q3', -46) + MOS(320, 154, 'n', '', 'Q4') + W('M120 115H202M238 115H320') + dot(120, 115) + dot(320, 115) + MOTOR(220, 115) + G(220, 202) + dot(220, 36) + dot(220, 200),
    'Four transistors in the shape of a letter H with a motor as the crossbar'), 'Four switches and a motor in the shape of an H'],
  buck: [svg(200,
    T(20, 52, '12 V', 'c1', 'start') + W('M20 60H50') + SW(50, 60, 130, 60, false, 'Q1') + W('M130 60H170') + dot(150, 60) + L(170, 60, 270, 60, 6, 1, 'L') + W('M270 60H390') + D(150, 160, 150, 60, '', '') + T(138, 114, 'D1', 'c2', 'end') + C(300, 60, 300, 160, 'C', '', 'e') + R(390, 60, 390, 160) + T(376, 114, 'load', 'c2', 'end') + W('M20 160H390') + dot(300, 60) + dot(300, 160) + dot(150, 160) + G(220, 160) + T(345, 50, '5 V', 'c1'),
    'Buck converter: a fast switch, a diode to ground, an inductor in series and a capacitor across the load'), 'Buck converter. In a real one Q1 is a transistor'],
  charger: [svg(230,
    ACS(32, 60) + T(32, 96, 'wall', 'c1', 'middle', 11) + ARROW(48, 60, 68) + BOX(68, 36, 62, 48, 'rectify', '+ filter') + ARROW(130, 60, 148) + BOX(148, 36, 58, 48, 'switch', '70 kHz') + ARROW(206, 60, 226) + XF(244, 60) + ARROW(282, 60, 302) + BOX(302, 36, 62, 48, 'rectify', '+ filter') + ARROW(364, 60, 424) + T(402, 48, '5 V', 'c2') +
    `<path class="w dash" d="M254 12V28M254 94V120M254 172V200"/>` + W('M390 60V160H330') + dot(390, 60) + BOX(275, 140, 55, 40, 'check') + `<path class="w hot" d="M275 160H238M238 160l8 -4M238 160l8 4"/>` + BOX(178, 140, 60, 40, 'control') + W('M178 160H168V84') + T(256, 134, 'light', 'c1', 'middle', 11) + T(120, 216, 'line-voltage side: deadly', 'warn') + T(345, 216, 'safe side', 'c1'),
    'Block diagram of a phone charger: wall power is rectified, switched at 70 kilohertz, sent through a small transformer, rectified again, and a feedback signal crosses back as light'), 'A phone charger. Nothing but magnetism and light crosses the dashed line'],
  delay: [svg(190,
    BAT(50, 30, 160, '9 V') + W('M50 30H70') + SW(70, 30, 130, 30, false, '') + R(130, 30, 230, 30, 'R', '100 kΩ') + W('M230 30H270V60M270 130V160H50') + C(270, 60, 270, 130, 'C', '10 µF', 'e') + ARROW(270, 45, 360) + dot(270, 45) + T(368, 42, 'to whatever', 'c1', 'start', 12) + T(368, 57, 'is watching', 'c1', 'start', 12) + G(160, 160),
    'A battery charging a capacitor through a resistor'), 'The simplest timer: one resistor, one capacitor'],
  timer: [svg(270,
    RAIL(90, 24, '+9 V') + W('M90 24H290V50M90 24V30') + R(90, 30, 90, 90, 'Ra') + R(90, 90, 90, 160, 'Rb') + C(90, 180, 90, 240, 'C', '', 'e') + W('M90 160V180') + W('M90 240H330') + BOX(200, 50, 130, 140, '') + T(265, 116, '555', 'c2', 'middle', 18) +
    W('M90 90H200M90 170H200M170 170V130H200') + dot(90, 90) + dot(90, 170) + dot(170, 170) + T(206, 94, 'discharge', 'c1', 'start', 11) + T(206, 134, 'threshold', 'c1', 'start', 11) + T(206, 174, 'trigger', 'c1', 'start', 11) + W('M265 190V240') + dot(265, 240) + G(200, 240) + W('M330 120H350') + T(324, 124, 'out', 'c1', 'end', 11) + R(350, 120, 410, 120) + W('M410 120V150') + LED(410, 150, 410, 210) + W('M410 210V240H330'),
    'A 555 timer wired to flash an LED, with resistors Ra and Rb and capacitor C setting the speed'), 'The classic 555 flasher'],
  crystal: [svg(170,
    BOX(20, 60, 74, 60, '') + XTAL(57, 82) + T(57, 112, 'crystal', 'c1', 'middle', 11) + ARROW(94, 90, 122) + T(57, 48, '32,768 Hz', 'c2') + [0, 1, 2].map((i) => BOX(122 + i * 58, 68, 38, 44, '÷2') + (i < 2 ? ARROW(160 + i * 58, 90, 180 + i * 58) : '')).join('') + W('M276 90H296M320 90H336', 'dash') + T(308, 94, '…', 'c2') + BOX(336, 68, 38, 44, '÷2') + ARROW(374, 90, 420) + T(400, 80, '1 Hz', 'c2') + T(235, 136, '15 flip-flops in a chain', 'c1'),
    'A 32,768 hertz crystal feeding a chain of fifteen divide-by-two stages, giving one pulse per second'), 'Inside a quartz watch'],
  amp: [svg(260,
    RAIL(240, 24, '+9 V') + W('M150 24H240M240 24V34M150 24V40') + R(240, 34, 240, 96, 'Rc', '4.7 kΩ') + W('M240 96V108') + NPN(240, 140, '', 'Q1') + R(240, 172, 240, 232, 'Re', '1 kΩ') + R(150, 40, 150, 130, 'R1') + R(150, 140, 150, 232, 'R2') + W('M150 130V140M150 140H210') + dot(150, 140) + C(50, 140, 130, 140, 'C1') + W('M130 140H150') + T(16, 130, 'signal', 'c1', 'start') + W('M20 140H50M150 232H240') + G(195, 232) + dot(240, 100) + C(270, 100, 350, 100, 'C2') + W('M240 100H270') + ARROW(350, 100, 400) + T(385, 90, 'bigger', 'c1'),
    'A one-transistor amplifier with collector resistor, emitter resistor, bias divider and coupling capacitors'), 'A common-emitter amplifier: one transistor, six other parts'],
  feedback: [svg(190,
    T(20, 62, 'in', 'c2', 'start') + ARROW(40, 66, 84) + `<circle class="w fillb" cx="100" cy="66" r="16"/>` + T(100, 71, '−', 'c2', 'middle', 18) + ARROW(116, 66, 170) + BOX(170, 40, 110, 52, 'gain A', 'huge, wobbly') + ARROW(280, 66, 420) + T(400, 56, 'out', 'c2') + dot(340, 66) + W('M340 66V146H280') + BOX(170, 122, 110, 48, 'fraction B', 'two resistors') + W('M170 146H100V84') + `<path class="w fillw" d="M100 82l-4 8h8z"/>` + T(92, 122, 'feedback', 'c1', 'end'),
    'Block diagram: a fraction of the output is subtracted from the input of a high-gain amplifier'), 'Take a slice of the output and subtract it from the input'],
  opamp: [svg(210,
    T(20, 86, 'in', 'c2', 'start') + W('M20 94H60') + R(60, 94, 140, 94, 'Rin', '10 kΩ') + W('M140 94H210') + OPAMP(210, 110) + W('M170 94V36H190') + R(190, 36, 280, 36, '', '') + T(235, 22, 'Rf 100 kΩ', 'c2') + W('M280 36H310V110M268 110H400') + dot(170, 94) + dot(310, 110) + W('M210 126H190V150') + G(190, 150) + T(385, 100, 'out', 'c2') + T(166, 116, '≈ 0 V', 'c1', 'end', 12),
    'An inverting op-amp amplifier with an input resistor and a feedback resistor'), 'Inverting amplifier: gain = −Rf ÷ Rin = −10'],
  comparator: [svg(230,
    RAIL(90, 24, '+5 V') + W('M90 24V34M90 24H190V34') + R(90, 34, 90, 104) + R(90, 104, 90, 190) + `<path class="w thin" d="M70 168h8L104 126"/>` + T(64, 152, 'sensor', 'c1', 'end', 12) + W('M90 104H250M90 190H190') + dot(90, 104) + R(190, 34, 190, 78) + W('M190 78V136') + `<path class="w" d="M184 96a6 8 0 0 0 0 16" style="opacity:0"/>` + R(190, 136, 190, 190) + W('M190 136H250') + dot(190, 136) + G(140, 190) + OPAMP(250, 120, '+') + ARROW(308, 120, 372) + T(378, 117, 'heater', 'c2', 'start') + T(378, 133, 'on / off', 'c1', 'start', 12) + T(146, 166, 'set point', 'c1', 'middle', 12),
    'A comparator with a temperature sensor divider on one input and a fixed divider on the other'), 'The heart of a thermostat. The two dividers cross without touching'],
  inverter: [svg(230,
    RAIL(220, 24, '+5 V') + W('M220 24V38') + MOS(220, 70, 'p', '', 'P type') + W('M220 102V128') + MOS(220, 160, 'n', '', 'N type') + G(220, 192) + W('M190 70H150V160H190') + dot(150, 115) + W('M100 115H150') + T(92, 120, 'in', 'c2', 'end') + ARROW(220, 115, 330) + dot(220, 115) + T(340, 120, 'out', 'c2', 'start') + `<g transform="translate(350 170)">${GATE('NOT', 0, 0)}</g>` + T(374, 202, 'its symbol', 'c1', 'middle', 11),
    'A CMOS inverter: a P type MOSFET above an N type MOSFET with their gates joined'), 'CMOS inverter: two MOSFETs, gates joined'],
  gates: [svg(200,
    [['NOT', 24], ['AND', 24], ['OR', 24], ['NAND', 114], ['NOR', 114], ['XOR', 114]].map(([k, y], i) => { const x = 55 + (i % 3) * 140; return GATE(k, x, y + 18) + T(x + 23, y + 56, k, 'c2'); }).join(''),
    'Symbols for the NOT, AND, OR, NAND, NOR and XOR gates'), 'The six gates you will meet. A small circle means "opposite"'],
  adder: [svg(200,
    T(24, 55, 'A', 'c2') + T(24, 75, 'B', 'c2') + W('M36 50H180M36 70H180') + GATE('XOR', 180, 60) + ARROW(226, 60, 330) + T(340, 57, 'sum', 'c2', 'start') + T(340, 72, 'ones column', 'c1', 'start', 11) + W('M120 50V130H180M90 70V150H180') + dot(120, 50) + dot(90, 70) + GATE('AND', 180, 140) + ARROW(226, 140, 330) + T(340, 137, 'carry', 'c2', 'start') + T(340, 152, 'twos column', 'c1', 'start', 11),
    'A half adder: an XOR gate gives the sum and an AND gate gives the carry'), 'Half adder: two gates that can add 1 + 1'],
  loops: [svg(190,
    GATE('NOT', 40, 70) + GATE('NOT', 100, 70) + W('M86 70H100M146 70H170V130H26V70H40') + T(98, 162, 'two: remembers', 'c1') + GATE('NOT', 246, 70) + GATE('NOT', 300, 70) + GATE('NOT', 354, 70) + W('M292 70H300M346 70H354M400 70H420V130H232V70H246') + T(326, 162, 'three: flashes', 'c1'),
    'A loop of two inverters beside a loop of three inverters'), 'One extra inverter changes everything'],
  sram: [svg(210,
    `<g transform="translate(190 0)">${GATE('NOT', 0, 70)}</g><g transform="translate(236 130) scale(-1 1)">${GATE('NOT', 0, 0)}</g>` + W('M150 100H170V70H190M170 100V130H190M236 70H256V130H236M256 100H280') + dot(170, 100) + dot(256, 100) + turnMOS(130, 100) + turnMOS(300, 100) + W('M50 54V180M380 54V180') + W('M50 100H98M332 100H380') + dot(50, 100) + dot(380, 100) + W('M20 40H130V68M130 40H300V68') + dot(130, 40) + T(24, 32, 'word line', 'c1', 'start') + T(50, 198, 'bit line', 'c1') + T(380, 198, 'opposite bit line', 'c1'),
    'A six transistor memory cell: two inverters in a loop with an access transistor on each side'), 'SRAM cell: two inverters (four transistors) plus two doors'],
  flipflop: [svg(190,
    BOX(70, 40, 100, 90, 'latch 1', 'open when CLK = 0') + BOX(230, 40, 100, 90, 'latch 2', 'open when CLK = 1') + ARROW(20, 70, 70) + T(24, 60, 'D', 'c2', 'start') + ARROW(170, 70, 230) + ARROW(330, 70, 410) + T(400, 60, 'Q', 'c2') + W('M20 160H280V130M120 160V130') + dot(120, 160) + T(24, 152, 'clock', 'c2', 'start'),
    'A D flip-flop made from two latches that open on opposite halves of the clock'), 'A D flip-flop: two latches taking turns, like an airlock'],
  adc: [svg(200,
    T(16, 52, 'signal', 'c1', 'start') + ARROW(20, 60, 70) + BOX(70, 40, 70, 40, 'hold') + W('M140 60H190') + OPAMP(190, 76, '+') + ARROW(248, 76, 290) + BOX(290, 46, 120, 60, 'control logic', 'one bit at a time') + W('M350 106V150H270') + `<path class="w fillw" d="M268 150l8 -4v8z"/>` + BOX(168, 130, 100, 40, 'DAC', 'makes the guess') + W('M168 150H156V92H190') + ARROW(410, 76, 434) + T(434, 124, 'number', 'c1', 'end', 12),
    'A successive approximation converter: a sample and hold, a comparator, control logic and a DAC in a loop'), 'A successive-approximation converter plays "higher or lower"'],
  device: [svg(190,
    BOX(10, 20, 80, 40, 'mic') + ARROW(90, 40, 106) + BOX(106, 20, 80, 40, 'amplifier') + ARROW(186, 40, 202) + BOX(202, 20, 60, 40, 'ADC') + ARROW(262, 40, 278) + BOX(278, 20, 150, 40, 'logic + memory') + W('M353 60V130H262') + `<path class="w fillw" d="M262 130l8 -4v8z"/>` + BOX(202, 110, 60, 40, 'DAC') + W('M202 130H186') + `<path class="w fillw" d="M186 130l8 -4v8z"/>` + BOX(106, 110, 80, 40, 'amplifier') + W('M106 130H90') + `<path class="w fillw" d="M90 130l8 -4v8z"/>` + BOX(10, 110, 80, 40, 'speaker') + T(220, 180, 'power supply and clock feed every block', 'c1'),
    'Signal path in a phone: microphone, amplifier, converter, logic and memory, converter, amplifier, speaker'), 'Your voice, in and back out of a phone'],
};

// Small transformer for the charger block diagram.
function XF(x, y) { return XFMR(x, x + 20, y - 22, y + 22, 4, 'iron') + W(`M226 60M282 60`); }
// MOSFET lying on its side: channel along the wire, gate on top.
export function turnMOS(x, y, cls = '') {
  return `<path class="w ${cls}" d="M${x} ${y - 32}V${y - 18}M${x - 12} ${y - 18}H${x + 12}M${x - 32} ${y}H${x - 11}V${y - 12}M${x + 32} ${y}H${x + 11}V${y - 12}"/><path class="w pl ${cls}" d="M${x - 15} ${y - 12}H${x + 15}"/>`;
}

// extra: figures kept in another file, by page (osc-figures.js imports from here, so it can't be imported here).
export function schematicHTML(key, extra = {}) {
  const [drawing, caption] = FIG[key] || extra[key];
  return `<figure class="bfig bwide"><div>${drawing}</div><figcaption>${caption}</figcaption></figure>`;
}
