// Schematics for the oscillator pages. `fault` draws the version on the "Types of
// Oscillator" chart, cut down to its main mistake, which the learner has to find.
import { W, dot, T, R, L, D, C, G, BAT, NPN, OPAMP, BOX, RAIL, XTAL, ARROW, svg } from './schematics.js';

// Schmitt-trigger inverter: input at (x,y), output at (x+62,y).
const SCHMITT = (x, y) => `<path class="w fillb" d="M${x} ${y - 28}V${y + 28}L${x + 50} ${y}Z"/><circle class="w fillb" cx="${x + 54}" cy="${y}" r="4"/><path class="w" d="M${x + 58} ${y}h4"/><path class="w thin" d="M${x + 7} ${y + 6}h12v-12h8M${x + 11} ${y + 6}v-12h12"/>`;
const INV = (x, y) => `<path class="w fillb" d="M${x} ${y - 24}V${y + 24}L${x + 44} ${y}Z"/><circle class="w fillb" cx="${x + 48}" cy="${y}" r="4"/><path class="w" d="M${x + 52} ${y}h6"/>`;
const XT = (x, y) => W(`M${x - 25} ${y}H${x - 9}M${x + 9} ${y}H${x + 25}`) + XTAL(x, y);
const HEAD = (x, y, d) => `<path class="w fillw" d="M${x} ${y}l${d === 'l' ? '8 -4v8z' : d === 'u' ? '-4 8h8z' : '-4 -8h8z'}"/>`;

const DRAW = {
  relax: (f) => svg(220,
    W('M90 110H180M90 110V40H140M260 40H320V110M242 110H320') + R(140, 40, 260, 40, 'R', '100 kΩ') + SCHMITT(180, 110) + dot(90, 110) + dot(320, 110) + ARROW(320, 110, 400) + T(385, 100, 'out', 'c2') +
    (f ? W('M90 110V180') + G(90, 180) + C(320, 110, 320, 180, 'C', '1 µF') + G(320, 180) : C(90, 110, 90, 180, 'C', '1 µF') + G(90, 180)),
    f ? 'Schmitt trigger inverter with a resistor from output to input, the input joined to ground and a capacitor at the output' : 'Schmitt trigger inverter with a resistor from output to input and a capacitor from input to ground'),
  phase: (f) => svg(240,
    W('M20 94H30') + C(30, 94, 75, 94, 'C') + W('M75 94H80') + C(80, 94, 125, 94, 'C') + W('M125 94H130') + C(130, 94, 175, 94, 'C') +
    (f ? W('M175 94H280') : R(180, 94, 235, 94, 'R') + W('M175 94H180M235 94H280') + dot(76, 94) + dot(127, 94) + R(76, 94, 76, 164, '') + R(127, 94, 127, 164, '') + T(87, 134, 'R', 'c2', 'start') + T(138, 134, 'R', 'c2', 'start') + G(76, 164) + G(127, 164)) +
    OPAMP(280, 110) + W('M250 94V34H262M340 34H370V110M338 110H410') + dot(250, 94) + R(262, 34, 340, 34) + T(301, 18, 'Rf 330 kΩ', 'c2') + dot(370, 110) + W('M280 126H262V150') + G(262, 150) + W('M370 110V214H20V94') + HEAD(200, 214, 'l') + T(400, 100, 'out', 'c2') + T(226, 205, f ? 'each C = 10 nF' : 'each R = 10 kΩ, each C = 10 nF', 'c1', 'middle', 12),
    f ? 'Op-amp with three capacitors in a row from output to input' : 'Inverting op-amp with three capacitor and resistor steps from its output back to its input'),
  wien: (f) => svg(250,
    OPAMP(250, 100, '+') + W('M308 100H400') + dot(340, 100) + T(385, 90, 'out', 'c2') +
    (f ? W('M340 100V64M340 30H300') + T(352, 52, 'gap', 'c1', 'start', 12) : W('M340 100V30H300')) + R(240, 30, 300, 30, 'R') + C(180, 30, 240, 30, 'C') + W('M180 30H150V84H250') + dot(150, 84) + W('M90 84H150') +
    R(150, 84, 150, 160, 'R') + C(90, 84, 90, 160, 'C') + G(150, 160) + G(90, 160) +
    W('M250 116H225V176M340 100V176H320') + dot(225, 176) + R(235, 176, 320, 176) + W('M225 176H235') + T(278, 198, 'Rf 21 kΩ', 'c2') + R(225, 176, 225, 226) + T(211, 206, 'Rg 10 kΩ', 'c2', 'end') + G(225, 226),
    f ? 'Wien bridge oscillator with the wire from the output back to the R and C network broken' : 'Wien bridge oscillator: an op-amp with two resistors setting its gain, and a series and a parallel R and C from output to plus input'),
  colpitts: (f) => (f ? svg(230,
    RAIL(270, 24, '+9 V') + W('M270 24H90V34') + R(90, 34, 90, 130, 'Rb', '1 MΩ') + L(270, 24, 270, 90, 4, 1, 'L', '10 µH') + W('M270 90V108') + NPN(270, 140) + W('M270 100H190') + dot(270, 100) + C(190, 100, 190, 140) + C(190, 140, 190, 190) + T(176, 124, 'C1', 'c2', 'end') + T(176, 170, 'C2', 'c2', 'end') + W('M90 130V140H240') + dot(190, 140) + W('M270 172V190H190') + dot(270, 190) + G(270, 190) + W('M270 100H290') + ARROW(290, 100, 370) + T(355, 90, 'out', 'c2'),
    'Transistor with a coil to the supply and two capacitors from collector to ground, whose midpoint goes to the base. The emitter is grounded')
    : svg(260,
      RAIL(270, 24, '+9 V') + W('M270 24H170V34') + R(170, 34, 170, 130, '22 kΩ') + W('M170 130V140') + R(170, 140, 170, 236, '10 kΩ') + L(270, 24, 270, 90, 4, 1, 'L', '10 µH') + W('M270 90V108') + NPN(270, 140) + W('M100 140H240') + dot(170, 140) + C(100, 140, 100, 236, 'Cb') + R(270, 176, 270, 236, 'Re', '1 kΩ') + W('M270 172V176') +
      dot(270, 100) + W('M270 100H360') + dot(360, 100) + C(360, 100, 360, 176, 'C1', '1 nF') + W('M360 176H270') + dot(270, 176) + dot(360, 176) + C(360, 176, 360, 236, 'C2', '4.7 nF') + W('M100 236H360') + G(220, 236) + ARROW(360, 100, 420) + T(405, 90, 'out', 'c2'),
      'Colpitts oscillator: transistor with its base held steady, a coil from supply to collector, and two capacitors whose midpoint goes to the emitter')),
  hartley: (f) => (f ? svg(230,
    RAIL(270, 24, '+9 V') + W('M270 24V108M270 50H170') + dot(270, 50) + NPN(270, 140) + L(170, 50, 170, 140, 4, 1, 'L1') + L(170, 140, 170, 196, 4, 1, 'L2') + W('M170 140H240M170 196H270M270 172V196') + dot(170, 140) + dot(270, 196) + G(270, 196) + dot(270, 90) + ARROW(270, 90, 370) + T(355, 80, 'out', 'c2'),
    'Transistor with its collector on the supply and its emitter on ground. Two coils in a row join the supply to ground, with their midpoint on the base')
    : svg(260,
      RAIL(270, 24, '+9 V') + W('M270 24H140V34M270 24H400') + R(140, 34, 140, 130, '22 kΩ') + W('M140 130V140') + R(140, 140, 140, 236, '10 kΩ') + W('M70 140H190') + dot(140, 140) + C(70, 140, 70, 236, 'Cb') + NPN(220, 140) + W('M220 108V104H400') + R(220, 176, 220, 236, 'Re', '1 kΩ') + W('M220 172V176') +
      L(330, 24, 330, 62, 3, 1, '', '') + L(330, 62, 330, 104, 3, 1, '', '') + T(343, 47, 'L2', 'c2', 'start') + T(343, 88, 'L1', 'c2', 'start') + dot(330, 24) + dot(330, 62) + dot(330, 104) + C(400, 24, 400, 104) + T(418, 69, 'C', 'c2', 'start') +
      W('M330 62H290V120') + C(290, 120, 290, 176, 'Cc', '100 nF') + W('M290 176H220') + dot(220, 176) + W('M70 236H220') + G(180, 236) + W('M400 104V130') + dot(400, 104) + T(400, 146, 'out', 'c2'),
      'Hartley oscillator: transistor with its base held steady, a tapped coil and a capacitor from supply to collector, and the tap joined to the emitter through a capacitor')),
  crystal: (f) => (f ? svg(130,
    W('M50 60H90') + C(90, 60, 160, 60, 'C') + W('M160 60H195') + XT(220, 60) + W('M245 60H280') + C(280, 60, 350, 60, 'C') + W('M350 60H390') + T(220, 100, 'crystal', 'c2'),
    'A crystal with a capacitor on each side, and nothing else')
    : svg(250,
      INV(190, 100) + W('M110 100H190M110 100V34H165M265 34H350V100M248 100H262M332 100H350') + R(165, 34, 265, 34, '', '') + T(215, 18, 'Rf 10 MΩ', 'c2') + R(262, 100, 332, 100, 'Rs') + dot(110, 100) + dot(350, 100) + W('M110 100V165H195M245 165H350V100') + XT(220, 165) + T(220, 202, 'crystal', 'c2') + dot(110, 165) + dot(350, 165) + C(110, 165, 110, 226, 'C1') + C(350, 165, 350, 226, 'C2') + G(110, 226) + G(350, 226) + dot(255, 100) + W('M255 100V70') + T(255, 64, 'to the dividers', 'c1', 'middle', 11),
      'Pierce oscillator: an inverter with a crystal and a large resistor from output to input, and a capacitor from each side of the crystal to ground')),
  tunnel: (f) => (f ? svg(170,
    W('M100 110V40H160M260 40H320V110') + R(160, 40, 260, 40, 'R') + D(100, 110, 320, 110) + T(210, 146, 'tunnel diode', 'c2') + dot(100, 110) + dot(320, 110) + ARROW(320, 110, 390) + T(378, 100, 'out', 'c2'),
    'A tunnel diode and a resistor joined side by side, and nothing else')
    : svg(220,
      BAT(40, 40, 180, '1.5 V') + W('M40 40H70') + R(70, 40, 160, 40, 'R1', '68 Ω') + W('M160 40H190') + dot(180, 40) + R(180, 40, 180, 180, 'R2', '10 Ω') + L(190, 40, 280, 40, 5, 1) + T(235, 24, 'L 1 µH', 'c2') + W('M280 40H360') + dot(285, 40) + D(285, 40, 285, 180) + T(272, 100, 'tunnel', 'c1', 'end', 11) + T(272, 114, 'diode', 'c1', 'end', 11) + dot(360, 40) + C(360, 40, 360, 180, 'C', '1 nF') + W('M40 180H360') + G(180, 180) + ARROW(360, 40, 425) + T(410, 30, 'out', 'c2'),
      'Tunnel diode oscillator: a small battery and two resistors set about 0.17 volts, which reaches the diode through a coil, with a capacitor across the diode')),
};
export const drawing = (key, fault = false) => DRAW[key](fault);

export const OSC_FIG = {
  osc: [svg(230,
    BOX(150, 30, 140, 50, 'amplifier', 'adds energy') + BOX(150, 140, 140, 50, 'timing part', 'picks the frequency') + W('M290 55H350V165H290') + HEAD(290, 165, 'l') + W('M150 165H90V55H150') + `<path class="w fillw" d="M150 55l-8 -4v8z"/>` + dot(350, 55) + ARROW(350, 55, 420) + T(405, 44, 'out', 'c2') + W('M220 6V30') + HEAD(220, 30, 'd') + T(232, 20, 'power', 'c1', 'start') + T(220, 115, 'around and around', 'c1'),
    'A loop: an amplifier feeds a timing part, which feeds the amplifier again. A power supply feeds the amplifier'), 'Every oscillator is a loop that feeds itself'],
  relax: [drawing('relax'), 'Relaxation oscillator: one chip, one resistor, one capacitor'],
  rcsine: [drawing('phase') + drawing('wien'), 'Top: RC phase shift oscillator. Bottom: Wien bridge oscillator'],
  lcosc: [drawing('colpitts') + drawing('hartley'), 'Top: Colpitts, with a tap between two capacitors. Bottom: Hartley, with a tap on the coil. Lines that cross without a dot do not touch'],
  xosc: [drawing('crystal'), 'The Pierce oscillator, found in nearly every digital device'],
  tunnel: [drawing('tunnel'), 'Tunnel diode oscillator: the diode itself is the amplifier'],
  oscfix: [svg(230,
    BOX(155, 60, 130, 50, '2. amplifier', 'puts energy in') + BOX(155, 150, 130, 50, '3. timing part', 'picks the speed') + W('M285 85H360V175H285') + HEAD(285, 175, 'l') + W('M155 175H80V85H155') + `<path class="w fillw" d="M155 85l-8 -4v8z"/>` + BOX(170, 6, 100, 32, '1. power') + W('M220 38V60') + HEAD(220, 60, 'd') + T(74, 126, '4. a way back,', 'c2', 'end', 12) + T(74, 142, 'in step', 'c2', 'end', 12),
    'The four things to look for: power, an amplifier, a timing part, and a path back that arrives in step'), 'Four things to look for, in this order'],
};
