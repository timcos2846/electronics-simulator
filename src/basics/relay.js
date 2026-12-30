// The relay demo: a 5 V coil circuit on one side, a 120 V lamp circuit on the
// other, and an armature that moves between them. Coil values are typical of a
// small 5 V hobby relay (70 Ω). Its datasheet promises pull-in by 3.75 V and
// release by 0.5 V. This one pulls in at 3.5 V and lets go below 1 V.
import { slider, range, seg, bindSeg, readout, fmt } from './demos.js';

const R_COIL = 70, PULL_IN = 3.5, LET_GO = 1, LAMP_A = 0.5;

// A short tick, like a small armature hitting its core. Call from a tap or after one.
let ac = null;
export function click() {
  try {
    ac ??= new AudioContext(); ac.resume?.();
    const n = Math.round(ac.sampleRate * 0.03), buf = ac.createBuffer(1, n, ac.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / (n * 0.12));
    const src = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
    f.type = 'bandpass'; f.frequency.value = 2400; f.Q.value = 1.2; g.gain.value = 0.5;
    src.buffer = buf; src.connect(f).connect(g).connect(ac.destination); src.start();
  } catch { /* no audio here */ }
}

const T = (x, y, s, a = 'middle', c = '') => `<text x="${x}" y="${y}" text-anchor="${a}" class="${c}">${s}</text>`;
const COIL_PATH = 'M168 226V252H40V160H112V178M112 190V226';
const lampPath = (use) => `M84 128V28H408V166H372M328 166H${use === 'no' ? '268' : '300V84H268'}`;

export function relayDemo() {
  const Vs = slider('Coil supply', range(0, 6, 0.25), 20, (v) => fmt(v, 'V'));
  const s = { on: false, use: 'no', pulled: false, pos: 0, tried: false };
  const volts = () => (s.on ? Vs.value : 0);
  const lit = () => s.pulled === (s.use === 'no');
  return {
    html: `${seg('rc', [['no', 'Lamp on NO'], ['nc', 'Lamp on NC']], 'no')}<div class="rly"></div><div class="bbtns"><button type="button" class="btn rgo"></button></div>${Vs.html}<label class="check"><input type="checkbox" class="rsnd" checked> Hear the click</label><div class="brds"></div><p class="rsay" aria-live="polite"></p>`,
    mount(root) {
      const $ = (q) => root.querySelector(q);
      const draw = () => {
        const v = volts(), i = v / R_COIL, hot = lit();
        $('.rly').innerHTML = `<svg viewBox="0 0 440 268" role="img" aria-label="Relay with its coil ${v ? 'powered' : 'off'}, arm ${s.pulled ? 'pulled down' : 'up'}, lamp ${hot ? 'lit' : 'dark'}">
          <path class="cw" d="${COIL_PATH}"/>${v ? `<path class="cw flow" d="${COIL_PATH}"/>` : ''}
          <path class="lw" d="${lampPath(s.use)}"/>${hot ? `<path class="lw flow" d="${lampPath(s.use)}"/>` : ''}
          <circle class="bg" cx="408" cy="98" r="17"/><path class="lw" d="M398 98q5 -11 10 0t10 0"/>${T(386, 94, '120 V', 'end')}${T(386, 110, 'AC', 'end')}
          <rect class="bg0" x="24" y="190" width="32" height="26"/><path class="cw" d="M26 194H54M33 206H47M40 206V216M40 190V194"/>${T(62, 207, `${Vs.value} V`, 'start')}
          <path class="gapbg" d="M52 160H84"/><circle class="cd" cx="54" cy="160" r="3"/><circle class="cd" cx="82" cy="160" r="3"/><path class="cw" d="${s.on ? 'M54 160H82' : 'M54 160L79 147'}"/>${T(47, 182, 'switch', 'start')}
          <rect x="132" y="150" width="16" height="86" class="core"/>${Array.from({ length: 7 }, (_, k) => `<rect x="108" y="${172 + k * 8}" width="64" height="6" rx="3" class="wind${v ? ' hot' : ''}"/>`).join('')}
          ${v >= PULL_IN || s.pulled ? '<path class="field" d="M126 152C92 140 84 236 126 240M154 152C188 140 196 236 154 240"/>' : ''}
          ${T(200, 206, 'coil', 'start')}
          <path class="spring" d="M100 134V122l-4 -6l10 -7l-10 -7l10 -7l-10 -7l5 -6"/>${T(112, 88, 'spring', 'start')}
          <g class="arm"><path class="armbar" d="M84 140H256"/><circle class="tip" cx="256" cy="140" r="6"/></g><circle class="pivot" cx="84" cy="140" r="6"/>
          <path class="fixed${s.use === 'nc' ? ' used' : ''}" d="M268 84H250V92"/><path class="fixed${s.use === 'no' ? ' used' : ''}" d="M268 166H254V150"/>
          ${T(238, 82, 'NC', 'end', 'nm')}${T(238, 172, 'NO', 'end', 'nm')}${T(74, 128, 'COM', 'end', 'nm')}
          ${hot ? '<circle cx="350" cy="166" r="42" class="halo"/>' : ''}<circle cx="350" cy="166" r="20" class="bulb${hot ? ' lit' : ''}"/><path class="lw" d="M336 152l28 28M364 152l-28 28"/>${T(350, 206, 'lamp')}</svg>`;
        place();
        $('.rgo').textContent = s.on ? 'Open the coil switch' : 'Close the coil switch';
        $('.brds').innerHTML = readout([['Coil current', v ? `${v} ÷ 70 = ${fmt(i, 'A')}` : '0 A'], ['Power used by the coil', fmt(v * i, 'W')], ['Lamp current', hot ? fmt(LAMP_A, 'A') : '0 A'], ['Power to the lamp', hot ? '120 × 0.5 = 60 W' : '0 W', hot ? 'good' : '']]);
        const weak = s.on && !s.pulled;
        $('.rsay').innerHTML = weak ? `<b class="bad">Not enough pull.</b> ${Vs.value ? `At ${Vs.value} V the magnet is` : 'With 0 V there is no magnet'}${Vs.value ? ' too weak to beat the spring' : ''}. This relay needs about 3.5 V to pull in.`
          : s.on && v < PULL_IN ? `<b class="good">Still holding at ${v} V.</b> The arm is already touching the core, and holding it takes far less than pulling it in. Keep going down to find where it lets go.`
          : s.on ? `The coil pulls the arm down. COM now touches NO and has left NC, so the lamp is ${hot ? 'on' : 'off'}.`
          : `The coil is off, and the spring holds the arm up. COM touches NC, so the lamp is ${hot ? 'on, with no power in the coil at all' : 'off'}.`;
      };
      const place = () => $('.arm')?.setAttribute('transform', `rotate(${(-13 + 13.6 * s.pos).toFixed(2)} 84 140)`);
      const update = () => {
        const v = volts(), was = s.pulled;
        if (v >= PULL_IN) s.pulled = true; else if (v < LET_GO) s.pulled = false;
        if (was !== s.pulled && $('.rsnd').checked) click();
        draw();
      };
      $('.rgo').addEventListener('click', () => { s.on = !s.on; update(); });
      bindSeg(root, 'rc', (v) => { s.use = v; draw(); });
      Vs.bind(root, update);
      draw();
      return {
        frame() { const to = s.pulled ? 1 : 0; if (s.pos !== to) { s.pos += Math.sign(to - s.pos) * 0.2; if (Math.abs(to - s.pos) < 0.1) s.pos = to; place(); } },
        state: () => ({ coilVolts: volts(), coilAmps: volts() / R_COIL, armPulledIn: s.pulled, lampWiredTo: s.use.toUpperCase(), lampLit: lit() }),
      };
    },
  };
}
