// Drawings of each real part next to its schematic symbol (US/ANSI style,
// the style used in Elenco and most American kit manuals).

const S = 'stroke="#e6efe9" stroke-width="2.5" fill="none" stroke-linecap="round" stroke-linejoin="round"';
const LEAD = 'stroke="#b9c0c4" stroke-width="3" stroke-linecap="round"';
const T = (x, y, s, a = 'middle', sz = 12) => `<text x="${x}" y="${y}" fill="#9db3aa" font-size="${sz}" text-anchor="${a}" font-family="Archivo,sans-serif">${s}</text>`;
const svg = (body, label) => `<svg viewBox="0 0 200 110" role="img" aria-label="${label}">${body}</svg>`;

const zigzag = (x0, x1, y) => {
  const n = 6, w = (x1 - x0) / n; let d = `M${x0} ${y}`;
  for (let i = 0; i < n; i++) d += ` L${x0 + w * (i + 0.25)} ${y - 9} L${x0 + w * (i + 0.75)} ${y + 9}`;
  return `<path d="${d} L${x1} ${y}" ${S}/>`;
};
const coil = (x0, x1, y, n = 4, up = true) => {
  const w = (x1 - x0) / n; let d = `M${x0} ${y}`;
  for (let i = 0; i < n; i++) d += ` a${w / 2} ${w / 2} 0 0 ${up ? 1 : 0} ${w} 0`;
  return `<path d="${d}" ${S}/>`;
};
const diodeSym = (cx, y) => `<path d="M20 ${y}H${cx - 12}M${cx + 12} ${y}H180" ${S}/><path d="M${cx - 12} ${y - 14}L${cx + 12} ${y}L${cx - 12} ${y + 14}Z" ${S}/><path d="M${cx + 12} ${y - 14}V${y + 14}" ${S}/>`;

export const BANDS = ['#111', '#7b4a24', '#d8352a', '#f0862a', '#f2d22e', '#3aa05a', '#2f6fd6', '#8a4fd1', '#8b8f93', '#f4f4f4'];
export function resistorBody(bands, tol = '#d4af37', x = 50, w = 100) {
  const bx = [x + 16, x + 30, x + 44, x + w - 18];
  return `<line x1="8" y1="55" x2="192" y2="55" ${LEAD}/><rect x="${x}" y="40" width="${w}" height="30" rx="13" fill="#d9c39a" stroke="#a8916a"/>` +
    bands.map((c, i) => `<rect x="${bx[i]}" y="40" width="8" height="30" fill="${c}"/>`).join('') +
    `<rect x="${bx[3]}" y="40" width="8" height="30" fill="${tol}"/>`;
}

function resistorMini(x, y, w = 40) { return `<rect x="${x}" y="${y - 7}" width="${w}" height="14" rx="6" fill="#d9c39a"/><rect x="${x + 8}" y="${y - 7}" width="4" height="14" fill="#7b4a24"/><rect x="${x + 15}" y="${y - 7}" width="4" height="14" fill="#111"/><rect x="${x + 22}" y="${y - 7}" width="4" height="14" fill="#d8352a"/>`; }
const PART = {
  acdc: svg(`<path d="M10 40 H190" stroke="#ffb347" stroke-width="3"/>${T(100, 28, 'DC: steady, one way')}<path d="M10 76 ${Array.from({ length: 41 }, (_, i) => `L${10 + i * 4.5} ${76 - 14 * Math.sin(i / 40 * 4 * Math.PI)}`).join(' ')}" stroke="#7fb2ff" stroke-width="3" fill="none"/>${T(100, 108, 'AC: back and forth')}`, 'A flat DC line and a wavy AC line'),
  series: svg(`<path d="M15 30 H185" ${LEAD}/>${resistorMini(55, 30)}${resistorMini(125, 30)}${T(100, 14, 'series: end to end')}<path d="M15 82 H55 M145 82 H185 M55 68 V96 M145 68 V96 M55 68 H75 M125 68 H145 M55 96 H75 M125 96 H145" ${LEAD}/>${resistorMini(75, 68, 50)}${resistorMini(75, 96, 50)}${T(100, 60, 'parallel: side by side')}`, 'Two resistors in series and two in parallel'),
  battery: svg(`<rect x="40" y="25" width="120" height="60" rx="6" fill="#222" stroke="#555"/><rect x="40" y="25" width="45" height="60" rx="6" fill="#c9a227"/><rect x="160" y="45" width="10" height="20" fill="#999"/>${T(122, 62, '1.5 V', 'middle', 16).replace('#9db3aa', '#e6efe9')}${T(176, 40, '+', 'middle', 16)}`, 'A 1.5 volt AA cell'),
  ammeter: svg(`<rect x="45" y="10" width="110" height="92" rx="10" fill="#1c1f1b" stroke="#e0a526" stroke-width="2"/><rect x="55" y="20" width="90" height="30" rx="4" fill="#a9b9a0"/><text x="140" y="42" font-size="18" text-anchor="end" fill="#1b2418" font-family="Archivo" font-weight="700">19.1 mA</text><circle cx="100" cy="76" r="14" fill="#333" stroke="#777"/><line x1="100" y1="76" x2="108" y2="66" stroke="#ddd" stroke-width="3"/>`, 'A multimeter reading milliamps'),
  ohm: svg(`<path d="M100 10 L175 100 L25 100 Z" fill="#13221e" stroke="#ffb347" stroke-width="2.5"/><line x1="50" y1="68" x2="150" y2="68" stroke="#ffb347" stroke-width="2"/><line x1="100" y1="68" x2="100" y2="100" stroke="#ffb347" stroke-width="2"/><text x="100" y="56" font-size="26" text-anchor="middle" fill="#e6efe9" font-family="Archivo" font-weight="800">E</text><text x="72" y="93" font-size="22" text-anchor="middle" fill="#e6efe9" font-family="Archivo" font-weight="800">I</text><text x="128" y="93" font-size="22" text-anchor="middle" fill="#e6efe9" font-family="Archivo" font-weight="800">R</text>`, 'The Ohm\'s law triangle: E on top, I and R below'),
  bulb: svg(`<circle cx="100" cy="45" r="32" fill="#ffd77a" opacity=".85"/><path d="M88 60 q12 -30 24 0" stroke="#7a4a00" stroke-width="2" fill="none"/><rect x="84" y="76" width="32" height="22" fill="#aaa"/><line x1="84" y1="83" x2="116" y2="83" stroke="#777"/><line x1="84" y1="90" x2="116" y2="90" stroke="#777"/>`, 'A light bulb'),
  resistor: svg(resistorBody([BANDS[1], BANDS[0], BANDS[2]]), 'A resistor with brown, black, red and gold bands'),
  capacitor: svg(`<line x1="40" y1="70" x2="40" y2="105" ${LEAD}/><line x1="60" y1="70" x2="60" y2="105" ${LEAD}/><ellipse cx="50" cy="50" rx="24" ry="26" fill="#e08a2c"/>${T(50, 55, '104')}
    <line x1="132" y1="88" x2="132" y2="105" ${LEAD}/><line x1="152" y1="88" x2="152" y2="102" ${LEAD}/><rect x="118" y="10" width="48" height="80" rx="6" fill="#2b4e8c"/><rect x="152" y="10" width="14" height="80" fill="#cfd8e6"/>${T(159, 30, '−', 'middle', 14).replace('#9db3aa', '#2b4e8c')}${T(159, 52, '−', 'middle', 14).replace('#9db3aa', '#2b4e8c')}`, 'A ceramic disc capacitor and an electrolytic capacitor with a stripe marking minus'),
  inductor: svg(`<line x1="8" y1="55" x2="192" y2="55" ${LEAD}/><rect x="45" y="44" width="110" height="22" rx="4" fill="#3b3b3b"/>${Array.from({ length: 11 }, (_, i) => `<ellipse cx="${52 + i * 9.6}" cy="55" rx="4" ry="15" fill="none" stroke="#c87533" stroke-width="3.5"/>`).join('')}`, 'An inductor: copper wire coiled around a ferrite rod'),
  transformer: svg(`<rect x="45" y="15" width="110" height="80" fill="#6b6f73" stroke="#4a4d50"/><rect x="65" y="35" width="70" height="40" fill="#14201d"/><rect x="52" y="28" width="22" height="54" rx="3" fill="#b8692d"/><rect x="126" y="28" width="22" height="54" rx="3" fill="#b8692d"/>${T(63, 106, 'primary')}${T(137, 106, 'secondary')}`, 'A transformer: two copper windings on a shared iron core'),
  diode: svg(`<line x1="8" y1="55" x2="192" y2="55" ${LEAD}/><rect x="65" y="42" width="70" height="26" rx="4" fill="#1c1c1c"/><rect x="118" y="42" width="9" height="26" fill="#cfcfcf"/>${T(78, 34, 'anode', 'middle', 11)}${T(124, 34, 'cathode', 'middle', 11)}`, 'A diode: black body with a silver band at the cathode end'),
  led: svg(`<line x1="88" y1="62" x2="88" y2="106" ${LEAD}/><line x1="112" y1="62" x2="112" y2="96" ${LEAD}/><path d="M76 62 V30 a24 24 0 0 1 48 0 V62 Z" fill="#e8403a" opacity=".9"/><rect x="72" y="58" width="56" height="7" rx="2" fill="#c0302b"/><line x1="128" y1="56" x2="128" y2="67" stroke="#14201d" stroke-width="5"/>${T(66, 100, 'anode +', 'end', 11)}${T(122, 92, '− cathode', 'start', 11)}`, 'An LED: long leg is the anode, flat side is the cathode'),
  bjt: svg(`<path d="M70 20 h60 v40 a30 10 0 0 1 -60 0 Z" fill="#1c1c1c"/>${T(100, 45, '2N3904', 'middle', 11).replace('#9db3aa', '#cfcfcf')}<line x1="82" y1="68" x2="82" y2="102" ${LEAD}/><line x1="100" y1="70" x2="100" y2="102" ${LEAD}/><line x1="118" y1="68" x2="118" y2="102" ${LEAD}/>${T(82, 14, 'E')}${T(100, 14, 'B')}${T(118, 14, 'C')}`, 'A TO-92 transistor with emitter, base and collector legs'),
  mosfet: svg(`<rect x="70" y="4" width="60" height="30" fill="#b9c0c4"/><circle cx="100" cy="18" r="7" fill="#14201d"/><rect x="70" y="30" width="60" height="44" fill="#1c1c1c"/>${T(100, 57, 'IRLZ44N', 'middle', 10).replace('#9db3aa', '#cfcfcf')}<line x1="82" y1="74" x2="82" y2="106" ${LEAD}/><line x1="100" y1="74" x2="100" y2="106" ${LEAD}/><line x1="118" y1="74" x2="118" y2="106" ${LEAD}/>${T(68, 98, 'G', 'end')}${T(108, 98, 'D', 'start')}${T(126, 98, 'S', 'start')}`, 'A TO-220 MOSFET with gate, drain and source legs'),
  ic: svg(`<rect x="50" y="28" width="100" height="54" rx="3" fill="#1c1c1c"/><path d="M50 47 a8 8 0 0 1 0 16" fill="#14201d"/><circle cx="62" cy="72" r="3" fill="#444"/>${T(100, 60, 'NE555', 'middle', 13).replace('#9db3aa', '#cfcfcf')}${[0, 1, 2, 3].map((i) => `<rect x="${64 + i * 22}" y="82" width="8" height="16" fill="#b9c0c4"/><rect x="${64 + i * 22}" y="12" width="8" height="16" fill="#b9c0c4"/>`).join('')}${T(68, 108, '1', 'middle', 11)}${T(68, 10, '8', 'middle', 11)}`, 'An 8-pin DIP chip with a notch marking pin 1'),
  tube: svg(`<path d="M72 100 V30 a28 24 0 0 1 56 0 V100 Z" fill="rgba(180,210,230,.18)" stroke="#9fb6c4" stroke-width="2"/><rect x="88" y="34" width="24" height="44" fill="#6c6f72" stroke="#888"/><rect x="97" y="40" width="6" height="34" fill="#ff8a2b"/><circle cx="100" cy="57" r="16" fill="#ff8a2b" opacity=".25"/><rect x="66" y="100" width="68" height="8" rx="2" fill="#2a2a2a"/>${T(150, 40, 'plate', 'start', 11)}${T(150, 62, 'heater', 'start', 11)}`, 'A 12AX7 tube with a glowing heater inside the plate'),
};

const SYM = {
  acdc: svg(`<path d="M20 55H76M124 55H180" ${S}/><circle cx="100" cy="55" r="24" ${S}/><path d="M86 55 q7 -16 14 0 q7 16 14 0" ${S}/>${T(100, 104, 'AC source')}`, 'AC source symbol: a sine wave in a circle'),
  series: svg(`<path d="M10 30H30" ${S}/>${zigzag(30, 80, 30)}<path d="M80 30H120" ${S}/>${zigzag(120, 170, 30)}<path d="M170 30H190" ${S}/><path d="M10 85H50M150 85H190M50 70V100M150 70V100M50 70H70M130 70H150M50 100H70M130 100H150" ${S}/>${zigzag(70, 130, 70).replace('stroke-width="2.5"', 'stroke-width="2"')}${zigzag(70, 130, 100).replace('stroke-width="2.5"', 'stroke-width="2"')}`, 'Series and parallel resistor symbols'),
  battery: svg(`<path d="M20 55H88M112 55H180" ${S}/><path d="M88 30V80M112 42V68" ${S}/><path d="M96 34V76" ${S} stroke-width="1"/>${T(80, 26, '+', 'middle', 16)}${T(122, 34, '−', 'middle', 16)}`, 'Battery symbol: long line is plus'),
  ammeter: svg(`<path d="M20 55H76M124 55H180" ${S}/><circle cx="100" cy="55" r="24" ${S}/><text x="100" y="63" font-size="22" text-anchor="middle" fill="#e6efe9" font-family="Archivo" font-weight="700">A</text>${T(100, 104, 'ammeter: in series')}`, 'Ammeter symbol: A in a circle'),
  ohm: svg(`<path d="M20 55H50" ${S}/>${zigzag(50, 150, 55)}<path d="M150 55H180" ${S}/>${T(100, 92, 'R in ohms (Ω)', 'middle', 13)}`, 'Resistor symbol'),
  bulb: svg(`<path d="M20 55H76M124 55H180" ${S}/><circle cx="100" cy="55" r="24" ${S}/><path d="M83 38L117 72M117 38L83 72" ${S}/>`, 'Lamp symbol'),
  resistor: svg(`<path d="M20 55H50" ${S}/>${zigzag(50, 150, 55)}<path d="M150 55H180" ${S}/>${T(100, 92, 'US style. IEC draws a plain box.', 'middle', 11)}`, 'Resistor symbol: a zigzag'),
  capacitor: svg(`<path d="M20 40H45M55 40H80" ${S}/><path d="M45 22V58M55 22V58" ${S}/>${T(50, 82, 'plain', 'middle', 11)}<path d="M110 40H145M155 40H180" ${S}/><path d="M145 22V58" ${S}/><path d="M160 22 q-8 18 0 36" ${S}/>${T(137, 24, '+', 'middle', 14)}${T(145, 82, 'polarized', 'middle', 11)}`, 'Capacitor symbols: two plates, and polarized with a curved plate'),
  inductor: svg(`<path d="M20 60H50" ${S}/>${coil(50, 150, 60, 4)}<path d="M150 60H180" ${S}/><path d="M50 78H150M50 84H150" ${S} stroke-width="1.5"/>${T(100, 104, 'lines = iron core', 'middle', 11)}`, 'Inductor symbol: loops of a coil'),
  transformer: svg(`<path d="M30 20H70V30" ${S}/>${'<path d="M70 30 a10 10 0 0 1 0 20 a10 10 0 0 1 0 20 a10 10 0 0 1 0 20" ' + S + '/>'}<path d="M70 90H30" ${S}/><path d="M95 25V95M105 25V95" ${S} stroke-width="1.5"/><path d="M170 20H130V30" ${S}/>${'<path d="M130 30 a10 10 0 0 0 0 20 a10 10 0 0 0 0 20 a10 10 0 0 0 0 20" ' + S + '/>'}<path d="M130 90H170" ${S}/>${T(40, 60, 'Np', 'middle', 12)}${T(160, 60, 'Ns', 'middle', 12)}`, 'Transformer symbol: two coils with core lines between'),
  diode: svg(`${diodeSym(100, 55)}${T(62, 92, 'anode', 'middle', 11)}${T(140, 92, 'cathode', 'middle', 11)}`, 'Diode symbol: triangle pointing at a bar'),
  led: svg(`${diodeSym(90, 60)}<path d="M100 38 L118 20M108 44 L126 26" ${S} stroke-width="2"/><path d="M118 20 l-8 1 l7 6Z M126 26 l-8 1 l7 6Z" fill="#e6efe9"/>`, 'LED symbol: a diode with arrows pointing out'),
  bjt: svg(`<circle cx="110" cy="55" r="30" ${S}/><path d="M40 55H98M98 35V75M98 45L125 28V12M98 65L125 82V98" ${S}/><path d="M125 82 l-11 -1 l5 -8Z" fill="#e6efe9"/>${T(50, 48, 'B')}${T(140, 18, 'C', 'start')}${T(140, 100, 'E', 'start')}`, 'NPN transistor symbol, arrow on the emitter pointing out'),
  mosfet: svg(`<path d="M40 75H86M86 40V75" ${S}/><path d="M96 36V48M96 52V64M96 68V80" ${S}/><path d="M96 42H125V12M96 74H125V98M96 58H125V74" ${S}/><path d="M98 58 l10 -5 v10Z" fill="#e6efe9"/>${T(50, 68, 'G')}${T(140, 18, 'D', 'start')}${T(140, 100, 'S', 'start')}`, 'N-channel MOSFET symbol'),
  ic: svg(`<rect x="65" y="15" width="70" height="82" ${S}/><path d="M40 30H65M40 50H65M40 70H65M40 88H65M135 30H160M135 50H160M135 70H160M135 88H160" ${S}/>${['GND', 'TRIG', 'OUT', 'RST'].map((s, i) => T(70, [33, 53, 73, 91][i], s, 'start', 9)).join('')}${['VCC', 'DIS', 'THR', 'CV'].map((s, i) => T(130, [33, 53, 73, 91][i], s, 'end', 9)).join('')}`, '555 timer drawn as a box with labelled pins'),
  tube: svg(`<circle cx="100" cy="55" r="44" ${S}/><path d="M80 20H120M100 20V4" ${S}/><path d="M76 52H124" ${S} stroke-dasharray="6 5"/><path d="M76 52H40" ${S}/><path d="M82 72H118M82 72V100" ${S}/><path d="M88 84 l6 -6 l6 6 l6 -6 l6 6" ${S} stroke-width="1.5"/>${T(140, 14, 'plate', 'start', 11)}${T(30, 46, 'grid', 'middle', 11)}${T(60, 104, 'cathode', 'end', 11)}${T(150, 92, 'heater', 'start', 11)}`, 'Triode symbol: plate, grid, cathode and heater in a circle'),
};

export function figureHTML(key) {
  return `<figure class="bfig"><div>${PART[key]}</div><figcaption>The real part</figcaption></figure>` +
    `<figure class="bfig"><div>${SYM[key]}</div><figcaption>Its schematic symbol</figcaption></figure>`;
}
