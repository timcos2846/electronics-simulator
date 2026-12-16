// An original schematic of a typical 1950s-60s European AM/FM table radio
// (ECC85, ECH81, EF89, EABC80, EL84, selenium bridge). Drawn from scratch for
// teaching: it is not copied from any service manual. Every block is its own
// <g> so the view can isolate it, and the "clutter" layers (c1 notes and
// voltages, c2 references and values, c3 band switch) can be hidden in stages.
import { W, dot, T, R, C, L, G, D, SW, FUSE, POT, ANT, triode, pentode, vdiode, XFMR, speaker, jack } from './draw.js';

export const VIEW = { w: 1800, h: 1000 };
const B2Y = 600, B1Y = 616; // B+2 (210 V) and B+1 (250 V) rails

export const BLOCKS = [
  { id: 'psu', name: 'Power supply', short: 'Power', box: [10, 640, 1780, 350], color: '#ff6b5e' },
  { id: 'fm', name: 'FM front end', short: 'FM front end', box: [10, 10, 460, 330], color: '#7fb2ff' },
  { id: 'am', name: 'AM front end', short: 'AM front end', box: [10, 350, 460, 240], color: '#b58cff' },
  { id: 'mix', name: 'Mixer and oscillator', short: 'Mixer', box: [480, 10, 330, 580], color: '#ffd23f' },
  { id: 'if', name: 'IF amplifier', short: 'IF amp', box: [820, 10, 270, 580], color: '#6fd39a' },
  { id: 'det', name: 'Detectors', short: 'Detector', box: [1100, 10, 250, 580], color: '#4fd1d9' },
  { id: 'audio', name: 'Audio preamp and tone', short: 'Audio', box: [1360, 10, 190, 580], color: '#ff9a3c' },
  { id: 'out', name: 'Power amp and speaker', short: 'Power amp', box: [1560, 10, 230, 580], color: '#ff7bd0' },
];

const bp = 'bp'; // class for high-voltage (B+) wiring
const part = (id, s) => `<g class="part" id="rp-${id}">${s}</g>`;

function fm() {
  let s = '';
  s += part('fmant', ANT(50, 100) + XFMR(50, 82, 100, 150, 4, 'none') + G(50, 150) + G(82, 150) + T(50, 46, 'FM dipole 240 Ω', 'c1', 'start') + T(66, 175, 'L1', 'c2'));
  const v1a = triode(180, 150, 'V1a', '½ ECC85');
  const v1b = triode(370, 150, 'V1b', '½ ECC85');
  s += part('ecc85', v1a.svg + v1b.svg);
  // input to cathode (grounded-grid RF amplifier)
  s += W(`M82 100H112V215H${v1a.pins.k[0]}`) + W(`M${v1a.pins.k[0]} ${v1a.pins.k[1]}V215`) + dot(v1a.pins.k[0], 215);
  s += R(168, 215, 168, 270, 'R1', '150 Ω') + W('M168 215H168') + W(`M${v1a.pins.k[0]} 215H168`) + G(168, 270);
  s += W(`M${v1a.pins.g[0]} 150H132`) + C(132, 150, 132, 190, 'C1', '1 nF') + G(132, 190);
  // RF amp plate tank, tuned by the FM gang section
  s += W(`M180 ${v1a.pins.p[1]}V64H285`) + dot(230, 64) + dot(265, 64);
  s += part('fmtank', L(230, 64, 230, 124, 4, -1, 'L2') + C(265, 64, 265, 124, 'C2a', '', 'v') + W('M230 124H265'));
  s += dot(230, 124) + W(`M230 124V140`, bp) + R(230, 140, 230, 200, 'R2', '1 kΩ', bp) + W('M230 200V215H280', bp) + C(280, 215, 280, 250, 'C3', '') + G(280, 250) + dot(230, 215);
  // coupling to the mixer triode
  s += C(285, 64, 325, 64, 'C4', '10 pF') + W(`M325 64V150H${v1b.pins.g[0]}`) + dot(325, 150) + R(325, 160, 325, 215, '', '') + W('M325 150V160') + G(325, 215);
  s += W(`M${v1b.pins.k[0]} ${v1b.pins.k[1]}V214`) + G(v1b.pins.k[0], 214);
  // oscillator tank (FM osc) and first IF transformer 10.7 MHz
  s += W(`M370 ${v1b.pins.p[1]}V100H410`);
  s += part('ift1', XFMR(410, 440, 58, 108, 4, 'can') + T(432, 190, 'IFT1', 'c2', 'end') + T(432, 204, '10.7 MHz', 'c1', 'end'));
  s += W('M410 58V40H370') + part('fmosc', L(370, 40, 310, 40, 4, -1, 'L3', '') + T(340, 22, 'FM oscillator coil', 'c1'));
  s += W('M310 40V30H300', bp) + W('M300 30V10H458V300', bp);
  // B+ feed for the FM tuner
  s += W(`M230 215V300H458V${B2Y}`, bp) + T(242, 316, '+185 V', 'c1', 'start');
  // IFT1 secondary goes on to the ECH81 heptode (as the first FM IF amp)
  s += W(`M440 108V300`) + W('M440 58V40H470');
  s += T(40, 300, 'UKW / FM tuner unit', 'c1', 'start');
  return s;
}

function am() {
  let s = '';
  // ferrite rod antenna and external antenna socket
  s += part('ferrite', `<rect class="w fillb" x="40" y="455" width="160" height="16" rx="8"/>` + L(70, 448, 150, 448, 6, 1, 'L4') + T(120, 495, 'Ferrite rod antenna', 'c1'));
  s += part('amext', jack(50, 390, 'A') + C(56, 390, 110, 390, 'C5', '100 pF') + W('M110 390H240'));
  s += W('M70 448V420H240') + W('M150 448V430H240') ;
  // AM tuning: gang section across the rod's coil
  s += part('amgang', C(240, 390, 240, 450, 'C2c', 'gang', 'v') + C(290, 390, 290, 450, 'C6', 'trim', 't'));
  s += W('M240 390H290') + W('M240 450H290') + dot(240, 450) + G(240, 450) + dot(240, 420) + dot(240, 430);
  s += W('M240 420V420') ;
  s += W('M290 390H360V360H470');
  s += T(40, 560, 'MW 520–1620 kHz   LW 150–350 kHz', 'c1', 'start') + T(40, 580, 'Wavechange switch S2 shown in the FM position', 'c3', 'start', 12);
  return s;
}

function mix() {
  let s = '';
  const h = pentode(600, 220, 'V2b', 'heptode ECH81', 36, 5);
  const t = triode(600, 450, 'V2a', 'triode ECH81');
  s += part('ech81', h.svg + t.svg);
  // signal grid: AM from the rod, FM IF from IFT1 (selected by the band switch)
  s += W(`M470 360H500V${h.pins.g1[1]}H${h.pins.g1[0]}`) + W(`M470 40H520V${h.pins.g1[1] - 30}`) + W(`M520 ${h.pins.g1[1] - 30}V${h.pins.g1[1]}`) + dot(520, h.pins.g1[1]);
  s += W(`M500 ${h.pins.g1[1]}H520`) ;
  s += R(500, 260, 500, 320, 'R5', '1 MΩ') + W(`M500 ${h.pins.g1[1]}V260`) + W('M500 320V330') + T(512, 342, 'AGC', 'c1', 'start');
  // oscillator injection grid to the triode's grid
  s += W(`M${h.pins.g3[0]} ${h.pins.g3[1]}H548V${t.pins.g[1]}H${t.pins.g[0]}`) + dot(548, t.pins.g[1]);
  s += R(548, t.pins.g[1], 548, 520, 'R6', '22 kΩ') + G(548, 520);
  s += part('amosc', L(520, 470, 520, 530, 4, -1, 'L5') + C(478, 470, 478, 530, '', '', 'v') + T(492, 504, 'C2d', 'c2', 'start'));
  s += W(`M548 ${t.pins.g[1]}V${t.pins.g[1]}`) + C(520, 450, 548, 450, '', '') + W('M520 450V470') + W('M478 470H520') + W('M478 530H520') + G(505, 530) + W('M490 530V530');
  s += W(`M${t.pins.k[0]} ${t.pins.k[1]}V540`) + G(t.pins.k[0], 540);
  s += W(`M${h.pins.k[0]} ${h.pins.k[1]}V290H620`) + R(620, 290, 620, 340, 'R7', '220 Ω') + G(620, 340);
  // osc triode plate to B+ via feedback coil
  s += W(`M600 ${t.pins.p[1]}V390H680`) + L(680, 390, 680, 450, 4, -1, 'L6') + R(680, 450, 680, 510, 'R8', '22 kΩ', bp) + W(`M680 510V${B2Y}`, bp);
  // heptode plate to IFT2
  s += W(`M600 ${h.pins.p[1]}V150H720V120`) + part('ift2', XFMR(720, 760, 60, 120, 4, 'can') + T(740, 180, 'IFT2 455 kHz / 10.7 MHz', 'c1'));
  s += W(`M720 60V40H650V60`) + R(650, 60, 650, 110, 'R9', '1 kΩ', bp) + W(`M650 110V130H${h.pins.g2[0] + 20}`, bp) + W(`M${h.pins.g2[0]} ${h.pins.g2[1]}H${h.pins.g2[0] + 20}V130`, bp);
  s += W(`M650 40V20H790V${B2Y}`, bp) + T(784, 340, '+210 V', 'c1', 'end');
  return s;
}

function ifamp() {
  let s = '';
  const p = pentode(920, 230, 'V3', 'EF89', 36);
  s += part('ef89', p.svg);
  s += W(`M760 60V44H840V${p.pins.g1[1]}H${p.pins.g1[0]}`) + W('M760 120V150H850V300');
  s += W(`M840 ${p.pins.g1[1]}V${p.pins.g1[1]}`) + T(852, 322, 'AGC', 'c1', 'start');
  s += W(`M${p.pins.k[0]} ${p.pins.k[1]}V310H940`) + R(940, 310, 940, 360, 'R10', '150 Ω') + C(980, 310, 980, 360, 'C9', '10 nF') + W('M940 310H980') + W('M940 360H980') + G(960, 360) + W('M940 360H960');
  s += W(`M920 ${p.pins.p[1]}V150H1040V120`);
  s += part('ift3', XFMR(1040, 1080, 60, 120, 4, 'can') + T(1060, 150, 'IFT3', 'c1'));
  s += W('M1040 60V40H1000') + R(1000, 40, 1000, 100, 'R11', '1 kΩ', bp) + W('M1000 100V180H${x}'.replace('${x}', p.pins.g2[0] + 12), bp) + W(`M${p.pins.g2[0]} ${p.pins.g2[1]}H${p.pins.g2[0] + 12}V180`, bp);
  s += W(`M1000 40V24H1070V${B2Y}`, bp);
  return s;
}

function det() {
  let s = '';
  const d1 = vdiode(1170, 110, 'D1'), d2 = vdiode(1170, 230, 'D2'), d3 = vdiode(1170, 380, 'D3');
  s += part('ratio', d1.svg + d2.svg + T(1230, 70, 'Ratio detector (FM)', 'c1'));
  s += part('amdet', d3.svg + T(1230, 340, 'AM diode', 'c1'));
  s += W('M1080 60V40H1120V93H1170') + W('M1080 120V150H1120V247H1170') + W(`M1170 127V140H1210V200H1170V213`) + dot(1210, 170);
  s += C(1210, 93, 1270, 93, 'C10', '5 µF', 'e') + W('M1170 93H1210') + W('M1270 93V247H1170') + dot(1170, 93) + dot(1170, 247);
  s += W('M1120 150V363H1170');
  s += W('M1170 397V420H1240') + R(1240, 420, 1240, 470, 'R12', '47 kΩ') + W('M1240 470V480H1290');
  s += W('M1210 170H1300V440H1290');
  // volume control with the mains switch on its back
  s += part('volume', POT(1290, 440, 1290, 540, 1320, 490, 'P1', '1 MΩ log') + G(1290, 540) + T(1290, 580, 'Volume (with on/off switch S1)', 'c1'));
  s += part('phono', jack(1130, 500, 'PU') + W('M1136 500H1200V470H1240'));
  return s;
}

function audio() {
  let s = '';
  const t = triode(1440, 320, 'V4', 'triode EABC80');
  s += part('eabc80', t.svg);
  s += W('M1320 490H1350') + C(1350, 490, 1380, 490, 'C12', '10 nF') + W(`M1380 490H1390V${t.pins.g[1]}H${t.pins.g[0]}`) + R(1390, 330, 1390, 400, 'R13', '10 MΩ') + W('M1390 400V420') + G(1390, 420);
  s += W(`M${t.pins.k[0]} ${t.pins.k[1]}V380`) + G(t.pins.k[0], 380);
  s += W(`M1440 ${t.pins.p[1]}V240`) + R(1440, 180, 1440, 240, 'R14', '220 kΩ', bp) + W(`M1440 180V40H1520V${B2Y}`, bp) + T(1432, 270, '+60 V', 'c1', 'end');
  s += dot(1440, 250) + W('M1440 250H1460') + C(1460, 250, 1500, 250, 'C13', '22 nF') + W('M1500 250H1540') + dot(1515, 250);
  s += part('tone', W('M1515 250V380') + C(1515, 380, 1515, 420, 'C14', '2.2 nF') + POT(1515, 420, 1515, 490, 1545, 455, 'P2', 'Tone') + G(1515, 490) + T(1470, 530, 'Tone control', 'c1'));
  return s;
}

function out() {
  let s = '';
  const p = pentode(1630, 320, 'V5', 'EL84', 38);
  s += part('el84', p.svg);
  s += W(`M1540 250H1560V${p.pins.g1[1]}H${p.pins.g1[0]}`) + R(1560, 340, 1560, 420, 'R15', '1 MΩ') + G(1560, 420) + W(`M1560 ${p.pins.g1[1]}V340`);
  s += W(`M${p.pins.k[0]} ${p.pins.k[1]}V420H1640`) + R(1620, 420, 1620, 480, 'R16', '150 Ω') + W('M1620 420H1680') + C(1680, 420, 1680, 480, 'C15', '50 µF', 'e') + W('M1620 480H1680') + G(1650, 480);
  // output transformer and speaker
  s += W(`M1630 ${p.pins.p[1]}V200`) ;
  s += part('ot', XFMR(1630, 1670, 140, 200, 4, 'iron') + T(1650, 230, 'Output transformer', 'c1') + T(1650, 120, 'T2', 'c2'));
  s += W('M1670 140V130H1730V160') + W('M1670 200V210H1730V184') + part('spk', speaker(1730, 172));
  s += W(`M1630 140V60H1690`, bp) + W(`M1690 60V${B1Y}`, bp) + T(1700, 80, '+245 V', 'c1', 'start');
  s += W(`M${p.pins.g2[0]} ${p.pins.g2[1]}H1700`, bp) + W(`M1700 ${p.pins.g2[1]}V${B2Y}`, bp) + dot(1700, B2Y) + T(1708, 350, '+210 V', 'c1', 'start');
  return s;
}

function psu() {
  let s = '';
  const y0 = 760;
  // mains plug, fuse, primary with voltage selector, switch on the volume control
  s += part('plug', `<path class="w fillb" d="M40 ${y0 - 30}h34v80h-34z"/><path class="w" d="M74 ${y0 - 14}h18M74 ${y0 + 34}h18"/>` + T(57, y0 + 72, 'Mains plug', 'c1'));
  s += W(`M92 ${y0 - 14}H130`) + part('fuse', FUSE(130, y0 - 14, 200, y0 - 14, 'F1', '0.4 A slow')) + W(`M200 ${y0 - 14}H300V${y0 - 40}H360`);
  s += part('selector', T(300, y0 + 4, '110', 'c1') + T(300, y0 + 24, '125', 'c1') + T(300, y0 + 44, '220', 'c1') + T(300, y0 + 64, '240', 'c1') + `<path class="w" d="M330 ${y0 + 40}l-20 -6"/><circle class="w fillb" cx="330" cy="${y0 + 40}" r="3"/>` + T(250, y0 + 90, 'Voltage selector', 'c1'));
  s += part('switch', SW(92, y0 + 34, 160, y0 + 34, false, 'S1') + W(`M160 ${y0 + 34}H230V${y0 + 40}H330`) + `<path class="c3 w dash" d="M126 ${y0 + 20}V${y0 - 70}H1290V580"/>` + T(126, y0 + 60, 'S1 on volume', 'c1'));
  s += W(`M360 ${y0 - 40}V${y0 - 30}`) + W(`M340 ${y0 + 40}H360`);
  s += part('ptrans', L(360, y0 - 30, 360, y0 + 70, 9, 1) + `<path class="w" d="M386 ${y0 - 34}V${y0 + 120}M392 ${y0 - 34}V${y0 + 120}"/>` + L(418, y0 - 30, 418, y0 + 30, 6, -1) + L(418, y0 + 60, 418, y0 + 110, 4, -1) + T(389, y0 - 48, 'T1 power transformer', 'c1') + T(432, y0 + 4, '200 V~', 'c1', 'start') + T(440, y0 + 92, '6.3 V~', 'c1', 'start'));
  // selenium bridge rectifier
  const bx = 540, by = y0;
  s += W(`M418 ${y0 - 30}V${y0 - 50}H${bx}V${by - 40}`) + W(`M418 ${y0 + 30}V${y0 + 50}H${bx}V${by + 40}`);
  s += part('rect', D(bx, by - 40, bx + 40, by, '', '') + D(bx - 40, by, bx, by - 40, '', '') + D(bx, by + 40, bx + 40, by, '', '') + D(bx - 40, by, bx, by + 40, '', '') + T(bx, by + 76, 'Selenium bridge', 'c1') + T(bx - 34, by - 34, 'Gl1', 'c2', 'end'));
  s += W(`M${bx - 40} ${by}V${by + 120}`) + G(bx - 40, by + 120);
  s += W(`M${bx + 40} ${by}H700`, bp);
  // dual filter capacitor and dropping resistor
  s += part('caps', C(700, by, 700, by + 70, 'C20a', '50 µF 350 V', 'e', bp) + C(880, by, 880, by + 70, 'C20b', '50 µF', 'e', bp) + T(790, by + 120, 'Dual filter capacitor', 'c1'));
  s += G(700, by + 70) + G(880, by + 70) + dot(700, by);
  s += part('rdrop', R(760, by, 830, by, 'R20', '1.5 kΩ 2 W', bp));
  s += W(`M700 ${by}H760`, bp) + W(`M830 ${by}H880`, bp) + dot(880, by);
  // where the high voltage goes
  s += W(`M700 ${by}V${B1Y}H1690`, bp) + W(`M880 ${by}V${by - 40}H900V${B2Y}`, bp) + W(`M458 ${B2Y}H1700`, bp);
  s += T(720, by - 12, '+250 V', 'c1', 'start') + T(900, by - 12, '+210 V', 'c1', 'start') + T(1720, B1Y + 4, 'B+1', 'c1', 'start') + T(1720, B2Y - 6, 'B+2', 'c1', 'start');
  // heaters in parallel off the 6.3 V winding, plus dial lamps
  s += W(`M418 ${y0 + 60}V${y0 + 140}H1610`) + W(`M418 ${y0 + 110}V${y0 + 200}H1610`) + G(418, y0 + 200);
  const hz = ['ECC85', 'ECH81', 'EF89', 'EABC80', 'EL84', 'Dial lamp', 'Dial lamp'];
  s += part('heaters', hz.map((n, i) => {
    const x = 980 + i * 105;
    return W(`M${x} ${y0 + 140}V${y0 + 155}`) + `<path class="w" d="M${x} ${y0 + 155}l-8 10l8 10l8 -10z"/>` + W(`M${x} ${y0 + 175}V${y0 + 200}`) + dot(x, y0 + 140) + dot(x, y0 + 200) + T(x, y0 + 222, n, 'c2');
  }).join('') + T(1340, y0 + 120, 'Heaters, 6.3 V in parallel', 'c1'));
  return s;
}

// The band switch: drawn as contact sets on top of the circuit. Hiding it is
// the third de-cluttering step, exactly like the restorer's video.
function bandSwitch() {
  const set = (x, y, lbl) => `<g class="c3">${['FM', 'AM', 'PU'].map((k, i) => `<circle class="w fillb" cx="${x + i * 18}" cy="${y}" r="4"/>${T(x + i * 18, y - 8, k, 'c3', 'middle', 10)}`).join('')}<path class="w dash" d="M${x - 8} ${y + 8}H${x + 44}"/>${T(x + 18, y + 22, lbl, 'c3', 'middle', 11)}</g>`;
  return set(482, 80, 'S2a') + set(482, 320, 'S2b') + set(1095, 440, 'S2c') + set(1180, 525, 'S2d') + set(690, 330, 'S2e') +
    `<path class="c3 w dash" d="M500 88V312M500 328V600H1118V452M1198 533V600"/>` ;
}

// Signal paths for the "follow the signal" step.
export const PATHS = {
  fm: { name: 'FM', color: '#7fb2ff', d: 'M50 60V100H112V215H168M180 120V64H330V150H370V100H410V108H440V40H520V250H600V150H720V60H760V44H840V230H920V150H1040V60H1080V60H1120V170H1300V440H1290V490H1390V320H1440V250H1540H1560V320H1630V140H1700V172H1730' },
  am: { name: 'AM', color: '#b58cff', d: 'M110 455H240V360H470V250H600V150H720V60H760V44H840V230H920V150H1040V120H1080V150H1120V363H1170V420H1240V480H1290V490H1390V320H1440V250H1560V320H1630V140H1700V172H1730' },
  pu: { name: 'Record player', color: '#ff9a3c', d: 'M1130 500H1200V470H1290V490H1390V320H1440V250H1560V320H1630V140H1700V172H1730' },
};

export function radioSVG() {
  const blocks = { psu: psu(), fm: fm(), am: am(), mix: mix(), if: ifamp(), det: det(), audio: audio(), out: out() };
  const g = BLOCKS.map((b) => `<g class="blk" data-b="${b.id}" style="--bc:${b.color}">
<rect class="bhit" x="${b.box[0]}" y="${b.box[1]}" width="${b.box[2]}" height="${b.box[3]}" rx="14"/>${blocks[b.id]}
<g class="blab"><rect x="${b.box[0] + 8}" y="${b.box[1] + 8}" width="${b.name.length * 11 + 24}" height="30" rx="15"/>${T(b.box[0] + 20, b.box[1] + 29, b.name, 'blt', 'start')}</g></g>`).join('');
  const title = `<g class="c1"><rect class="w" x="1440" y="660" width="340" height="86" rx="4"/>${T(1610, 688, 'Model "Bench 59" AM/FM', 'c1', 'middle', 16)}${T(1610, 710, 'Voltages measured to chassis, no signal', 'c1', 'middle', 12)}${T(1610, 732, 'Original teaching drawing, values typical', 'c1', 'middle', 12)}</g>`;
  const sig = Object.entries(PATHS).map(([k, p]) => `<path class="sig" data-p="${k}" d="${p.d}" style="--pc:${p.color}"/>`).join('');
  return `<svg class="rsch" viewBox="0 0 ${VIEW.w} ${VIEW.h}" role="img" aria-label="Schematic of a tube AM/FM radio, divided into blocks">${g}${bandSwitch()}${title}<g class="sigs">${sig}</g></svg>`;
}
