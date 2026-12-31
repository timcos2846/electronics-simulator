// Live demos for "How circuits work". Like the basics demos, each solves the
// textbook equations for its circuit in the page, so controls respond at once.

import { slider, range, decades, seg, bindSeg, readout, fit, plot, legend, fmt, INK, MUTE, LINE, ACC, GOOD, BAD, BLUE } from '../basics/demos.js';
import { W, dot, T, R, L, D, SW, C, G, BAT, MOS, GATE, BOX, ARROW, ACS, svg, bridge, turnMOS } from './schematics.js';
import { OSC_DEMOS } from './osc-demos.js';

const V = (v, d = 3) => fmt(v, 'V', d), A = (i) => fmt(i, 'A'), O = (r) => fmt(r, 'Ω'), HZ = (f) => (f >= 1e9 ? `${+(f / 1e9).toPrecision(2)} GHz` : fmt(f, 'Hz'));
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const E12 = (lo, hi) => decades(10, hi).filter((r) => r >= lo && r <= hi);
const pct = (x) => `${+(x * 100).toPrecision(3)} %`;
const pts = (n, a, b, f) => Array.from({ length: n + 1 }, (_, i) => { const x = a + (b - a) * i / n; return [x, f(x)]; });
const lvl = (v) => (v ? 'one' : 'zero');
const CV = '<canvas class="bcv tall"></canvas>', RD = '<div class="brds"></div>', LIVE = '<div class="clive"></div>', SAY = '<p class="csay" aria-live="polite"></p>';

// A demo from its markup, a setup function and an optional per-frame draw.
// setup(root, $) binds the controls and returns { draw?, frame?, state }.
const demo = (html, setup) => ({
  html,
  mount(root) {
    const d = setup(root, (q) => root.querySelector(q));
    d.draw?.();
    return { frame: d.frame || (() => { if (d.canvas) d.canvas(); }), state: d.state };
  },
});
const bitBtn = (k, v, label = '') => `<button type="button" class="cbit" data-bit="${k}" aria-pressed="${!!v}" aria-label="${label || k}">${+v}</button>`;
const say = (cls, head, text) => `<b class="${cls}">${head}</b> ${text}`;

const DEMOS = {
  // ---- first circuits ----
  loop() {
    const s = { load: 'ledr' };
    const Vs = slider('Battery voltage', range(0, 12, 0.5), 18, (v) => V(v)), Rs = slider('Resistor', E12(47, 4700), E12(47, 4700).indexOf(330), O);
    // LED: diode with a few ohms of its own resistance. The battery adds 2 Ω.
    const led = (v, r) => { let lo = 0, hi = 12; for (let k = 0; k < 60; k++) { const i = (lo + hi) / 2; if (0.0491 * Math.log(i / 1e-19 + 1) + i * (8 + r) > v) hi = i; else lo = i; } return lo; };
    const cur = (v) => (s.load === 'lamp' ? v / 90 : led(v, s.load === 'led' ? 0 : Rs.value));
    return demo(`${seg('ld', [['lamp', 'Lamp alone'], ['led', 'LED alone'], ['ledr', 'LED + resistor']], 'ledr')}${CV}${Vs.html}<div class="brow">${Rs.html}</div>${RD}`, (root, $) => {
      const draw = () => {
        $('.brow').hidden = s.load !== 'ledr';
        const i = cur(Vs.value), p = s.load !== 'lamp';
        const verdict = !p ? ['The lamp', 'Limits its own current', 'good'] : i > 0.03 ? ['The LED', i > 0.1 ? 'Destroyed in a flash' : 'Overloaded, will burn out', 'bad'] : i > 0.001 ? ['The LED', 'Safe', 'good'] : ['The LED', 'Dark: not enough push', 'warn'];
        $('.brds').innerHTML = readout([['Current', A(i), verdict[2]], verdict, ...(s.load === 'ledr' ? [['Resistor takes', V(i * Rs.value)], ['LED takes', V(Math.max(0, Vs.value - i * Rs.value))]] : [])]);
      };
      bindSeg(root, 'ld', (v) => { s.load = v; draw(); }); Vs.bind(root, draw); Rs.bind(root, draw);
      return {
        draw,
        frame() { const [g, w, h] = fit($('.bcv')); const i = cur(Vs.value); plot(g, w, h, { x: [0, 12], y: [0, 0.1], xl: 'battery voltage', xt0: '0', xt1: '12 V', yu: 'A', marks: [{ y: 0.02, label: '20 mA: LED limit' }], lines: [{ f: cur, color: s.load === 'led' ? BAD : ACC, width: 3 }], dots: [[Vs.value, Math.min(i, 0.099), INK]] }); },
        state: () => ({ load: s.load, volts: Vs.value, resistor: s.load === 'ledr' ? Rs.value : null, amps: cur(Vs.value) }),
      };
    });
  },

  divider() {
    const list = E12(100, 1e6), loads = [Infinity, ...E12(100, 1e6).reverse()];
    const Vi = slider('Supply', range(1, 24, 0.5), 16, (v) => V(v)), R1 = slider('R1 (top)', list, list.indexOf(10000), O), R2 = slider('R2 (bottom)', list, list.indexOf(10000), O), RL = slider('Load on the output', loads, 0, (r) => (r === Infinity ? 'nothing connected' : O(r)));
    const calc = () => { const lo = RL.value === Infinity ? R2.value : R2.value * RL.value / (R2.value + RL.value); const i = Vi.value / (R1.value + lo); return { i, out: i * lo, free: Vi.value * R2.value / (R1.value + R2.value) }; };
    return demo(`${LIVE}${Vi.html}${R1.html}${R2.html}${RL.html}${RD}`, (root, $) => {
      const draw = () => {
        const { i, out, free } = calc(), sag = 1 - out / free, on = RL.value !== Infinity;
        $('.clive').innerHTML = svg(200, BAT(50, 24, 176, V(Vi.value)) + W('M50 24H190') + R(190, 24, 190, 100, 'R1', O(R1.value)) + R(190, 100, 190, 176, 'R2', O(R2.value)) + W('M50 176H190') + dot(190, 100) +
          W(`M190 100H350${on ? 'V110' : ''}`) + (on ? R(350, 110, 350, 166, 'load', O(RL.value)) + W('M350 166V176H190') : '') + T(262, 88, V(out), 'v', 'middle', 18) + T(300, 62, `R1 takes ${V(Vi.value - out)}`, 'c1'), 'Voltage divider with live voltages');
        $('.brds').innerHTML = readout([['Output, nothing connected', V(free)], ['Output now', V(out), !on ? 'good' : sag > 0.2 ? 'bad' : sag > 0.05 ? 'warn' : 'good'], ['Lost to the load', on ? pct(sag) : 'none'], ['Current through R1', A(i)], ['Wasted as heat', fmt(i * i * R1.value + out * out / R2.value, 'W')]]);
      };
      [Vi, R1, R2, RL].forEach((x) => x.bind(root, draw));
      return { draw, state: () => ({ supply: Vi.value, R1: R1.value, R2: R2.value, load: RL.value === Infinity ? 'none' : RL.value, out: calc().out }) };
    });
  },

  sensor() {
    const s = { kind: 'ldr', top: true }, list = E12(1000, 100000);
    const lux = slider('Light', Array.from({ length: 41 }, (_, i) => +(10 ** (i / 10)).toPrecision(3)), 25, (x) => `${x < 5 ? 'dark room' : x < 50 ? 'hallway' : x < 500 ? 'living room' : x < 2500 ? 'bright office' : 'overcast day'}, ${fmt(x, 'lux', 2)}`);
    const temp = slider('Temperature', range(-10, 60, 1), 31, (t) => `${Math.round(t * 9 / 5 + 32)} °F (${t} °C)`), Rf = slider('Fixed resistor', list, list.indexOf(10000), O);
    // LDR: 10 kΩ at 10 lux, gamma 0.7 (GL5528 style). Thermistor: 10 kΩ at 25 °C, B = 3950.
    const Rx = (x) => (s.kind === 'ldr' ? 10000 * (10 / x) ** 0.7 : 10000 * Math.exp(3950 * (1 / (x + 273.15) - 1 / 298.15)));
    const out = (x) => { const r = Rx(x); return 5 * (s.top ? Rf.value : r) / (r + Rf.value); };
    return demo(`${seg('sk', [['ldr', 'Light sensor (LDR)'], ['ntc', 'Temperature (thermistor)']], 'ldr')}${seg('sp', [['t', 'Sensor on top'], ['b', 'Sensor on the bottom']], 't')}${CV}<div class="blx">${lux.html}</div><div class="btp" hidden>${temp.html}</div>${Rf.html}${RD}`, (root, $) => {
      const src = () => (s.kind === 'ldr' ? lux : temp);
      const draw = () => {
        $('.blx').hidden = s.kind !== 'ldr'; $('.btp').hidden = s.kind === 'ldr';
        const l = src().list, a = out(l[0]), b = out(l.at(-1));
        $('.brds').innerHTML = readout([['Sensor resistance now', O(Rx(src().value))], ['Output voltage', V(out(src().value))], [s.kind === 'ldr' ? 'More light makes it' : 'More heat makes it', b > a ? 'rise' : 'fall'], ['Swing, end to end', V(Math.abs(b - a)), Math.abs(b - a) > 3.5 ? 'good' : 'warn']]);
      };
      bindSeg(root, 'sk', (v) => { s.kind = v; draw(); }); bindSeg(root, 'sp', (v) => { s.top = v === 't'; draw(); });
      [lux, temp, Rf].forEach((x) => x.bind(root, draw));
      return {
        draw,
        frame() { const l = src().list, [g, w, h] = fit($('.bcv')); plot(g, w, h, { x: [0, l.length - 1], y: [0, 5], xl: s.kind === 'ldr' ? 'light' : 'temperature', xt0: s.kind === 'ldr' ? 'dark' : 'cold', xt1: s.kind === 'ldr' ? 'bright' : 'hot', yu: 'V', lines: [{ pts: l.map((x, i) => [i, out(x)]), color: ACC, width: 3 }], dots: [[src().idx, out(src().value), INK]] }); },
        state: () => ({ sensor: s.kind, onTop: s.top, reading: src().value, fixed: Rf.value, volts: out(src().value) }),
      };
    });
  },

  // ---- AC to DC ----
  rectifier() {
    const s = { m: 'bridge' }, pk = 17;
    const out = (v) => (s.m === 'none' ? v : s.m === 'half' ? Math.max(0, v - 0.7) : Math.max(0, Math.abs(v) - 1.4));
    return demo(`${seg('rm', [['none', 'No diodes'], ['half', 'One diode'], ['bridge', 'Bridge of four']], 'bridge')}${LIVE}${CV}${legend([[BLUE, 'AC in: 12 V RMS, 17 V peak'], [ACC, 'across the load']])}${RD}`, (root, $) => {
      let last = '';
      const draw = () => {
        last = '';
        const info = { none: [['What the load gets', 'AC: it reverses 120 times a second', 'bad'], ['Average voltage', '0 V'], ['Bumps per second', 'none']], half: [['What the load gets', 'Bumps with long gaps', 'warn'], ['Average voltage', V(pts(2000, 0, 1, (x) => out(pk * Math.sin(2 * Math.PI * x))).reduce((a, p) => a + p[1], 0) / 2001)], ['Bumps per second', '60 (60 Hz wall power)'], ['Lost in the diode', '0.7 V']], bridge: [['What the load gets', 'Bumps with no gaps', 'good'], ['Average voltage', V(pts(2000, 0, 1, (x) => out(pk * Math.sin(2 * Math.PI * x))).reduce((a, p) => a + p[1], 0) / 2001)], ['Bumps per second', '120 (60 Hz wall power)'], ['Lost in the diodes', '1.4 V (two at a time)']] }[s.m];
        $('.brds').innerHTML = readout(info);
      };
      bindSeg(root, 'rm', (v) => { s.m = v; draw(); });
      return {
        draw,
        frame(t) {
          const ph = (t / 6000) % 1, vin = pk * Math.sin(2 * Math.PI * ph * 2), pos = vin > 1.4, neg = vin < -1.4, key = `${s.m}${pos}${neg}`;
          if (key !== last) {
            last = key;
            const P = pos ? 'hot' : 'dim', N = neg ? 'hot' : 'dim', on = pos || neg;
            const src = () => ACS(50, 100, '') + T(300, 30, pos ? 'top of the source is +' : neg ? 'bottom of the source is +' : 'source near zero', 'c1');
            if (s.m === 'bridge') {
              $('.clive').innerHTML = svg(210, W('M50 84V24H190V36M50 116V196H190V176') + src() + bridge(190, 106, 70, P, N) + W('M260 106H360M120 106H104V206H360V176') + R(360, 106, 360, 176, 'load') +
                (pos ? W('M50 84V24H190V36L260 106H360V206H104V106H120L190 176V196H50V116', 'flow') : neg ? W('M50 116V196H190V176L260 106H360V206H104V106H120L190 36V24H50V84', 'flow') : '') + T(376, 104, on ? '+' : '', 'v'), 'Bridge rectifier with the conducting pair lit');
            } else {
              const c = s.m === 'none' || pos, wire = W('M50 84V40H130M190 40H360V70M360 150V176H50V116', c && on ? 'hot' : '');
              $('.clive').innerHTML = svg(200, wire + src() + (s.m === 'half' ? D(130, 40, 190, 40, '', '', pos ? 'hot' : 'dim') : W('M130 40H190', on ? 'hot' : '')) + R(360, 70, 360, 150, 'load') + (pos ? W('M50 84V40H360V176H50V116', 'flow') : neg && s.m === 'none' ? W('M50 116V176H360V40H50V84', 'flow') : '') + T(260, 112, s.m === 'half' ? (pos ? 'diode conducts' : 'diode blocks') : neg ? 'current runs backward' : on ? 'current runs forward' : '', 'c1'), 'Rectifier circuit showing where current flows now');
            }
          }
          const [g, w, h] = fit($('.bcv')), f = (x) => pk * Math.sin(2 * Math.PI * 2 * x);
          plot(g, w, h, { x: [0, 1], y: [-19, 19], xl: 'time, slowed about 180 times', yt: '19 V', yb: '−19 V', lines: [{ f, color: BLUE, dash: [4, 4] }, { f: (x) => out(f(x)), color: ACC, width: 3 }], dots: [[ph, vin, BLUE], [ph, out(vin), ACC]] });
        },
        state: () => ({ rectifier: s.m }),
      };
    });
  },

  smoothing() {
    const s = { m: 'bridge', pts: [] };
    const caps = [0, 100e-6, 220e-6, 470e-6, 1000e-6, 2200e-6, 4700e-6, 10000e-6], Cs = slider('Capacitor', caps, 5, (c) => (c ? `${Math.round(c * 1e6).toLocaleString('en-US')} µF` : 'none')), Il = slider('Load current', [0.05, 0.1, 0.2, 0.5, 1, 2], 3, A);
    return demo(`${seg('sm', [['bridge', 'After a bridge'], ['half', 'After one diode']], 'bridge')}${CV}${legend([[MUTE, 'the bumps'], [ACC, 'across the load']])}${Cs.html}${Il.html}${RD}`, (root, $) => {
      const src = (t) => { const v = 17 * Math.sin(2 * Math.PI * 60 * t); return s.m === 'half' ? Math.max(0, v - 0.7) : Math.max(0, Math.abs(v) - 1.4); };
      const draw = () => {
        const c = Cs.value, i = Il.value, n = 3000, T0 = 5 / 60, dt = T0 / n, a = []; let v = c ? 15 : 0;
        for (let k = 0; k <= n; k++) { const t = k * dt; v = c ? Math.max(src(t), v - i * dt / c, 0) : src(t); if (t >= 2 / 60) a.push([(t - 2 / 60) * 1000, v]); }
        s.pts = a; const vs = a.map((p) => p[1]), hi = Math.max(...vs), lo = Math.min(...vs), rip = hi - lo, avg = vs.reduce((x, y) => x + y, 0) / vs.length;
        s.rip = rip; s.avg = avg;
        const est = c ? i / ((s.m === 'half' ? 60 : 120) * c) : null;
        $('.brds').innerHTML = readout([['Ripple, top to bottom', V(rip), rip < 1 ? 'good' : rip < 4 ? 'warn' : 'bad'], ['Rule of thumb: I ÷ (f × C)', est === null ? 'needs a capacitor' : est > 15 ? 'drained between bumps' : V(est)], ['Average voltage', V(avg)], ['Lowest dip', V(lo), lo < 7 ? 'bad' : 'good']]);
      };
      bindSeg(root, 'sm', (v) => { s.m = v; draw(); }); Cs.bind(root, draw); Il.bind(root, draw);
      return { draw, frame() { const [g, w, h] = fit($('.bcv')); plot(g, w, h, { x: [0, 50], y: [0, 18], xl: 'time', xt0: '0', xt1: '50 ms', yu: 'V', marks: [{ y: 7, label: 'a 7805 needs at least 7 V' }], lines: [{ pts: pts(600, 0, 50, (x) => src(x / 1000 + 2 / 60)), color: MUTE, width: 1.5 }, { pts: s.pts, color: ACC, width: 3 }] }); }, state: () => ({ rectifier: s.m, farads: Cs.value, loadAmps: Il.value, rippleVolts: +s.rip.toFixed(2) }) };
    });
  },

  regulator() {
    const Vi = slider('Input voltage', range(4, 24, 0.5), 16, (v) => V(v)), Il = slider('Load current', range(0, 1, 0.05), 6, A), s = { sink: false };
    const calc = () => { const out = clamp(Vi.value - 2, 0, 5), p = (Vi.value - out) * Il.value, temp = 25 + p * (s.sink ? 10 : 50); return { out, p, temp, shut: temp > 150, eff: Il.value ? out / Vi.value : 0 }; };
    return demo(`${CV}${legend([[BLUE, 'in, with ripple'], [ACC, 'out']])}${Vi.html}${Il.html}<label class="check"><input type="checkbox" class="bsink"> Bolt on a heat sink</label>${RD}`, (root, $) => {
      const draw = () => { const c = calc(); $('.brds').innerHTML = readout([['Output', c.shut ? 'shut down: too hot' : V(c.out), c.shut || c.out < 4.9 ? 'bad' : 'good'], ['Power to the load', fmt(c.out * Il.value, 'W')], ['Burned as heat', fmt(c.p, 'W'), c.p > 2 ? 'bad' : c.p > 1 ? 'warn' : 'good'], ['Efficiency', Il.value ? pct(c.eff) : 'no load'], ['Chip temperature, about', c.temp > 200 ? 'far past its limit' : `${Math.round(c.temp * 9 / 5 + 32)} °F (${Math.round(c.temp)} °C)`, c.temp > 125 ? 'bad' : c.temp > 70 ? 'warn' : 'good']]); };
      Vi.bind(root, draw); Il.bind(root, draw); $('.bsink').addEventListener('change', (e) => { s.sink = e.target.checked; draw(); });
      const rip = (x) => Vi.value - 1.2 * ((x * 6) % 1) * (0.2 + Il.value);
      return { draw, frame() { const [g, w, h] = fit($('.bcv')), c = calc(); plot(g, w, h, { x: [0, 1], y: [0, 25], xl: 'time', yu: 'V', marks: [{ y: 7, label: 'needs 2 V of headroom: 7 V in' }], lines: [{ f: rip, color: BLUE }, { f: (x) => (c.shut ? 0 : clamp(rip(x) - 2, 0, 5)), color: ACC, width: 3 }] }); }, state: () => ({ volts_in: Vi.value, loadAmps: Il.value, heatWatts: calc().p, heatsink: s.sink, shutDown: calc().shut }) };
    });
  },

  // ---- switching ----
  switch() {
    const s = { on: false, diode: true, t: -9, dead: false };
    const V0 = 12, Rc = 120, Lc = 0.2, I0 = V0 / Rc;
    return demo(`${LIVE}<div class="bbtns"><button type="button" class="btn bgo">Send 5 V to the gate</button><button type="button" class="btn ghost brep" hidden>Put in a new MOSFET</button></div><label class="check"><input type="checkbox" class="bdio" checked> Flyback diode in place</label>${CV}${legend([[ACC, 'voltage at the MOSFET drain after switch-off']])}${RD}${SAY}`, (root, $) => {
      const draw = () => {
        const h = s.on ? 'hot' : 'dim';
        $('.clive').innerHTML = svg(220, T(250, 18, '+12 V', 'c1') + W('M238 26h24M250 26V44', h) + L(250, 44, 250, 110, 5, 1, 'relay coil', s.on ? 'pulled in' : 'released', h) + W('M250 110V138', h) + (s.diode ? W('M250 34H190V46M190 106V122H250') + D(190, 106, 190, 46) + T(172, 82, 'diode', 'c1', 'end') : '') + MOS(250, 170, 'n', s.dead ? 'danger' : h) + G(250, 202) + W('M120 170H220', s.on ? 'hot' : '') + T(110, 166, s.on ? '5 V' : '0 V', s.on ? 'v' : 'c1', 'end') + T(110, 184, 'chip pin', 'c1', 'end') + (s.on ? W('M250 26V200', 'flow') : '') + (s.dead ? T(264, 176, 'punctured', 'warn', 'start') : ''), 'MOSFET switching a relay coil');
        $('.bgo').textContent = s.on ? 'Take the gate back to 0 V' : 'Send 5 V to the gate'; $('.bgo').disabled = s.dead; $('.brep').hidden = !s.dead;
        $('.brds').innerHTML = readout([['Steady current from the chip pin', s.on ? 'about 0.5 mA, into the 10 kΩ resistor' : '0 A'], ['Current through the coil', A(s.on ? I0 : 0)], ['Peak at the drain at switch-off', s.diode ? '12.7 V' : '60 V or more', s.diode ? 'good' : 'bad'], ['Heat in the MOSFET when on', fmt(I0 * I0 * 0.03, 'W') + ' (30 mΩ)']]);
        $('.csay').innerHTML = s.dead ? say('bad', 'That spike hit the MOSFET.', 'With no diode, the coil pushed the drain past its 55 V rating. A tough part may survive a few hits, but this is how driver transistors die. Add the diode, then a new MOSFET.') : s.on ? 'The gate is charged and the channel is open. Current flows through the coil and builds a magnetic field that pulls the relay contacts together. Now switch it off and watch the plot.' : s.t > 0 ? (s.diode ? say('good', 'Clean switch-off.', 'The coil\'s current circled through the diode and faded away. The drain only rose to 12.7 V: the supply plus one diode drop.') : '') : 'Switch it on, then off. Then remove the diode and try again.';
      };
      $('.bgo').addEventListener('click', () => { s.on = !s.on; if (!s.on) { s.t = performance.now(); if (!s.diode) s.dead = true; } draw(); });
      $('.brep').addEventListener('click', () => { s.dead = false; s.t = -9; draw(); });
      $('.bdio').addEventListener('change', (e) => { s.diode = e.target.checked; s.t = -9; draw(); });
      return {
        draw,
        frame(t) {
          const [g, w, h] = fit($('.bcv')), el = s.t > 0 && !s.on ? clamp((t - s.t) / 1500, 0, 1) : 0, tau = Lc / Rc * 1000;
          const wave = (x) => (x < 1 ? 0 : s.diode ? (I0 * Math.exp(-(x - 1) / tau) > 0.002 ? 12.7 : 12) : x < 1.45 ? 60 : 12 + 14 * Math.exp(-(x - 1.45) * 2.5) * Math.cos((x - 1.45) * 14));
          plot(g, w, h, { x: [0, 10], y: [0, 70], xl: 'milliseconds', xt0: '0', xt1: '10', yu: 'V', marks: [{ y: 55, label: 'MOSFET rating, 55 V' }], lines: el ? [{ pts: pts(400, 0, el * 10, wave), color: s.diode ? ACC : BAD, width: 3 }] : [{ f: () => (s.on ? 0.3 : 12), color: LINE, dash: [4, 4] }] });
        },
        state: () => ({ gateOn: s.on, flybackDiode: s.diode, mosfetDead: s.dead }),
      };
    });
  },

  pwm() {
    const Du = slider('Duty cycle (share of the time on)', range(0, 100, 5), 10, (d) => `${d} %`), F = slider('Switching speed', [1, 2, 200, 500, 1000, 5000, 20000], 4, HZ);
    return demo(`${CV}${legend([[ACC, 'to the LED'], [GOOD, 'average']])}${Du.html}${F.html}${RD}`, (root, $) => {
      const draw = () => { const d = Du.value / 100, f = F.value; $('.brds').innerHTML = readout([['Average power', pct(d)], ['On time each cycle', fmt(d / f, 's')], ['What you see', f < 60 ? 'separate flashes' : d === 0 ? 'dark' : d === 1 ? 'full brightness' : 'steady and dimmed', f < 60 ? 'warn' : 'good'], ['Switch heat vs. a dimming resistor', d === 0 || d === 1 ? 'the same: none' : 'almost none', 'good']]); };
      Du.bind(root, draw); F.bind(root, draw);
      return {
        draw,
        frame(t) {
          const d = Du.value / 100, f = F.value, slow = f < 60, n = slow ? 3 : 4, ph = slow ? (t / 1000 * f) % 1 : (t / 4000) % 1;
          const [g, w, h] = fit($('.bcv')), on = (x) => ((((x + ph) % 1) + 1) % 1 < d ? 1 : 0);
          const pw = w - 110; plot(g, pw, h, { x: [0, n], y: [-0.1, 1.2], xl: `time (${fmt(n / f, 's')} shown)`, yt: 'on', yb: 'off', lines: [{ pts: pts(1200, 0, n, on), color: ACC, width: 2.5 }, { f: () => d, color: GOOD, dash: [6, 4] }] });
          const b = slow ? on(0) : d, x = w - 52, y = h / 2 - 10;
          if (b > 0.01) { const gr = g.createRadialGradient(x, y, 3, x, y, 44); gr.addColorStop(0, `rgba(255,80,60,${0.85 * b ** 0.6})`); gr.addColorStop(1, 'rgba(255,80,60,0)'); g.fillStyle = gr; g.beginPath(); g.arc(x, y, 44, 0, 7); g.fill(); }
          g.fillStyle = `rgb(${90 + 165 * b},${29 + 40 * b},${26 + 30 * b})`; g.strokeStyle = '#a5534c'; g.lineWidth = 2; g.beginPath(); g.arc(x, y, 14, 0, 7); g.fill(); g.stroke();
          g.fillStyle = MUTE; g.font = '12px Archivo, sans-serif'; g.textAlign = 'center'; g.fillText('LED', x, y + 62);
        },
        state: () => ({ dutyPercent: Du.value, hertz: F.value }),
      };
    });
  },

  hbridge() {
    const s = { q: [1, 0, 0, 1], a: 0, sp: 0 };
    const PRE = { fwd: [1, 0, 0, 1], rev: [0, 1, 1, 0], brake: [0, 0, 1, 1], coast: [0, 0, 0, 0] };
    const mode = () => { const [a, b, c, d] = s.q; return (a && c) || (b && d) ? 'short' : a && d ? 'fwd' : b && c ? 'rev' : (c && d) || (a && b) ? 'brake' : 'coast'; };
    const TXT = { short: say('bad', 'Shoot-through!', 'Both switches on one side are on, so the supply is shorted straight to ground. Real transistors would burn out in an instant.'), fwd: say('good', 'Forward.', 'Q1 connects the left side of the motor to +, Q4 connects the right side to ground. Current crosses left to right.'), rev: say('good', 'Reverse.', 'The other diagonal: Q2 and Q3. Current crosses right to left, so the motor turns the other way.'), brake: say('warn', 'Brake.', 'Both ends of the motor are tied to the same rail. A spinning motor acts as a generator, and shorting it to itself makes it stop quickly.'), coast: 'Coast. No complete path, so the motor spins down on its own.' };
    return demo(`${LIVE}<div class="bbtns">${[['fwd', 'Forward'], ['rev', 'Reverse'], ['brake', 'Brake'], ['coast', 'Coast']].map(([k, l]) => `<button type="button" class="btn ghost" data-pre="${k}">${l}</button>`).join('')}</div><div class="cbits"><span>Or by hand</span>${[0, 1, 2, 3].map((i) => `<button type="button" class="btn ghost" data-q="${i}" aria-pressed="false"></button>`).join('')}</div>${SAY}`, (root, $) => {
      const draw = () => {
        const [a, b, c, d] = s.q, m = mode(), k = (q) => (m === 'short' && q ? 'danger' : q ? 'hot' : 'dim');
        const sw = (x, y1, q, n, side) => SW(x, y1, x, y1 + 60, !!q, '', k(q)) + T(x + side * 22, y1 + 35, `Q${n}`, q ? 'v' : 'c1', side < 0 ? 'end' : 'start');
        const F = { fwd: 'M220 20V34H110V112H330V190H220V206', rev: 'M220 20V34H330V112H110V190H220V206', short: a && c ? 'M220 20V34H110V190H220V206' : 'M220 20V34H330V190H220V206' }[m];
        $('.clive').innerHTML = svg(225, T(220, 14, '+12 V', 'c1') + W('M220 20V34M110 34H330M110 94V130M330 94V130M110 190H330M220 190V206M110 112H202M238 112H330') + sw(110, 34, a, 1, -1) + sw(330, 34, b, 2, 1) + sw(110, 130, c, 3, -1) + sw(330, 130, d, 4, 1) + (F ? W(F, m === 'short' ? 'flow danger' : 'flow') : '') + '<circle class="w fillb" cx="220" cy="112" r="24"/><path class="w hot mot" d="M204 112h32M220 96v32"/>' + G(220, 204), 'H-bridge with four switches');
        $('.csay').innerHTML = TXT[m];
        root.querySelectorAll('[data-q]').forEach((x, i) => { x.textContent = `Q${i + 1} ${s.q[i] ? 'on' : 'off'}`; x.setAttribute('aria-pressed', !!s.q[i]); });
      };
      root.addEventListener('click', (e) => { const { q, pre } = e.target.dataset; if (q !== undefined) s.q[+q] ^= 1; else if (pre) s.q = [...PRE[pre]]; else return; draw(); });
      return { draw, frame() { const m = mode(), goal = m === 'fwd' ? 5 : m === 'rev' ? -5 : 0; s.sp += (goal - s.sp) * (m === 'brake' ? 0.2 : m === 'coast' ? 0.012 : 0.05); s.a = (s.a + s.sp) % 360; $('.mot')?.setAttribute('transform', `rotate(${s.a.toFixed(1)} 220 112)`); }, state: () => ({ on: s.q.map((q, i) => (q ? `Q${i + 1}` : null)).filter(Boolean), mode: mode() }) };
    });
  },

  buck() {
    const Vi = slider('Input voltage', range(6, 24, 1), 6, (v) => V(v)), Du = slider('Duty cycle', range(5, 95, 1), 37, (d) => `${d} %`), Ls = slider('Inductor', [10e-6, 22e-6, 47e-6, 100e-6, 220e-6], 2, (l) => fmt(l, 'H')), Fs = slider('Switching speed', [50e3, 100e3, 150e3, 300e3, 500e3], 2, HZ), Il = slider('Load current', [0.05, 0.1, 0.25, 0.5, 1, 2], 4, A);
    // Ideal switch and diode. Light loads run the coil empty (discontinuous mode).
    const calc = () => {
      const vi = Vi.value, d = Du.value / 100, l = Ls.value, f = Fs.value, io = Il.value; let vo = d * vi, rip = (vi - vo) * d / (l * f), dcm = rip / 2 > io, d2 = 1 - d;
      if (dcm) { vo = vi * d * d / (d * d + 2 * l * f * io / vi); rip = (vi - vo) * d / (l * f); d2 = Math.min(1 - d, d * (vi - vo) / vo); }
      return { vi, d, d2, vo, rip, dcm, io, bot: dcm ? 0 : io - rip / 2, top: dcm ? rip : io + rip / 2 };
    };
    return demo(`<canvas class="bcv short"></canvas><canvas class="bcv"></canvas>${legend([[BLUE, 'after the switch'], [ACC, 'output'], [GOOD, 'coil current']])}${Vi.html}${Du.html}${Il.html}${Ls.html}${Fs.html}${RD}`, (root, $) => {
      const draw = () => { const c = calc(), lin = c.vo / c.vi, P = c.vo * c.io; $('.brds').innerHTML = readout([['Output voltage', V(c.vo), Math.abs(c.vo - 5) < 0.25 ? 'good' : ''], ['Duty × input', V(c.d * c.vi)], ['Coil current ripple', A(c.rip)], ['The coil', c.dcm ? 'runs empty each cycle' : 'never runs empty', c.dcm ? 'warn' : 'good'], ['Heat here, at 90 % efficiency', fmt(P / 0.9 - P, 'W'), 'good'], ['Heat in a linear regulator', fmt(P / lin - P, 'W'), 'bad']]); };
      [Vi, Du, Ls, Fs, Il].forEach((x) => x.bind(root, draw));
      return {
        draw,
        frame() {
          const c = calc(), [cv1, cv2] = root.querySelectorAll('.bcv');
          let [g, w, h] = fit(cv1);
          const ph = (x) => ((x % 1) + 1) % 1, sw = (x) => { const p = ph(x); return p < c.d ? c.vi : p < c.d + c.d2 ? 0 : c.vo; }, il = (x) => { const p = ph(x); return p < c.d ? c.bot + c.rip * p / c.d : p < c.d + c.d2 ? c.top - c.rip * (p - c.d) / c.d2 : c.bot; };
          plot(g, w, h, { x: [0, 4], y: [0, 25], xl: '', yu: 'V', lines: [{ pts: pts(1200, 0, 4, sw), color: BLUE }, { f: () => c.vo, color: ACC, width: 3 }] }, [44, 8, w - 12, h - 10]);
          [g, w, h] = fit(cv2);
          plot(g, w, h, { x: [0, 4], y: [0, Math.max(0.2, c.top * 1.25)], xl: `four switching cycles (${fmt(4 / Fs.value, 's')})`, yu: 'A', marks: [{ y: c.io, label: 'load current' }], lines: [{ pts: pts(1200, 0, 4, il), color: GOOD, width: 3 }] });
        },
        state: () => { const c = calc(); return { vin: c.vi, dutyPercent: Du.value, vout: +c.vo.toFixed(2), loadAmps: c.io, coilRunsEmpty: c.dcm }; },
      };
    });
  },

  charger() {
    const sin = (x) => 170 * Math.sin(2 * Math.PI * x);
    const ST = [
      ['Wall power', 'time (two cycles at 60 Hz)', [-180, 180], sin, '120 V AC from the outlet. It swings from +170 V to −170 V, sixty times a second.'],
      ['Rectify', 'time (two cycles at 60 Hz)', [-180, 180], (x) => Math.abs(sin(x)), 'A bridge of four diodes flips the negative halves up. This is the rectifier page, at line voltage.'],
      ['Filter', 'time (two cycles at 60 Hz)', [-180, 180], (x) => { const p = (x * 2 + 0.5) % 1; return Math.max(Math.abs(sin(x)), 170 - 34 * p); }, 'A high-voltage capacitor fills the gaps. Now there is roughly 170 V DC inside the charger, and it can stay there after you unplug it. That is why you never open one.'],
      ['Chop', 'time (two cycles at 70 kHz)', [-180, 360], (x) => ((x % 1) < 0.35 ? 0 : (x % 1) < 0.8 ? 270 : 170), 'A MOSFET switches that DC on and off about 70,000 times a second. The plot shows the voltage at the MOSFET: near zero while it is on, then a jump as the transformer pushes back when it turns off.'],
      ['Transform', 'time (two cycles at 70 kHz)', [-14, 14], (x) => ((x % 1) < 0.35 ? -8.5 : (x % 1) < 0.8 ? 5.6 : 0), 'The small transformer steps the pulses down to a few volts. There is no wire between its two sides, only a magnetic field. That gap is what makes the USB plug safe to touch.'],
      ['Smooth', 'time (two cycles at 70 kHz)', [-1, 7], (x) => 5 + 0.05 * Math.sin(2 * Math.PI * x), 'One fast diode and a capacitor turn the pulses into 5 V DC. The ripple is small because 70,000 refills a second leave almost no time to sag.'],
      ['Check', 'time: a load is plugged in', [4.4, 5.4], (x) => (x < 0.5 ? 5 : 5 - 0.35 * Math.exp(-(x - 0.5) * 6) * (1 - Math.exp(-(x - 0.5) * 60))), 'A reference chip compares the output with a fixed voltage. If it sags, an LED inside an optocoupler sends that news back across the gap as light, and the controller delivers more energy per second. This is negative feedback.'],
    ];
    const s = { i: 0 };
    return demo(`<div class="cstage">${ST.map(([l], i) => `<button type="button" data-st="${i}" aria-pressed="${i === 0}">${i + 1}. ${l}</button>`).join('')}</div>${CV}${SAY}<div class="bbtns"><button type="button" class="btn bnx">Next stage</button></div>`, (root, $) => {
      const draw = () => { $('.csay').innerHTML = `<b>${ST[s.i][0]}.</b> ${ST[s.i][4]}`; root.querySelectorAll('[data-st]').forEach((b, i) => b.setAttribute('aria-pressed', i === s.i)); $('.bnx').textContent = s.i === ST.length - 1 ? 'Back to the wall' : 'Next stage'; };
      root.addEventListener('click', (e) => { const k = e.target.dataset.st; if (k !== undefined) s.i = +k; else if (e.target.closest('.bnx')) s.i = (s.i + 1) % ST.length; else return; draw(); });
      return { draw, frame() { const [, xl, y, f] = ST[s.i], [g, w, h] = fit($('.bcv')); plot(g, w, h, { x: [0, 2], y, xl, yt: V(y[1]), yb: V(y[0]).replace('-', '−'), lines: [{ pts: pts(1200, 0, 2, f), color: ACC, width: 3 }] }); }, state: () => ({ stage: ST[s.i][0] }) };
    });
  },

  // ---- keeping time ----
  delay() {
    const Rl = E12(1000, 1e6), Rs = slider('Resistor', Rl, Rl.indexOf(100000), O), Cl = [0.1e-6, 1e-6, 4.7e-6, 10e-6, 22e-6, 47e-6, 100e-6, 470e-6], Cs = slider('Capacitor', Cl, 3, (c) => fmt(c, 'F')), Th = slider('Trip point (share of the supply)', range(10, 95, 1), 53, (x) => `${x} %, ${V(x * 0.09)}`);
    const s = { t: null }, tau = () => Rs.value * Cs.value, trip = () => -tau() * Math.log(1 - Th.value / 100);
    return demo(`${CV}${legend([[ACC, 'capacitor voltage']])}<div class="bbtns"><button type="button" class="btn bst">Start the timer</button></div>${Rs.html}${Cs.html}${Th.html}${RD}`, (root, $) => {
      let done = null;
      const draw = () => { $('.brds').innerHTML = readout([['τ = R × C', fmt(tau(), 's')], ['Trips after', fmt(trip(), 's'), 'good'], ['That is', `${+(trip() / tau()).toPrecision(3)} × τ`], ['Output', done ? 'ON' : 'off, waiting', done ? 'good' : 'warn']]); };
      const reset = () => { s.t = null; done = false; draw(); };
      [Rs, Cs, Th].forEach((x) => x.bind(root, reset)); $('.bst').addEventListener('click', () => { s.t = performance.now(); done = false; draw(); });
      return { draw, frame(t) { const k = tau(), x = s.t === null ? 0 : clamp((t - s.t) / 5000, 0, 1) * 5; if (s.t !== null && !done && x * k >= trip()) { done = true; draw(); } const f = (u) => 9 * (1 - Math.exp(-u)), [g, w, h] = fit($('.bcv')); plot(g, w, h, { x: [0, 5], y: [0, 10], xl: `time (${fmt(5 * k, 's')} shown in 5 s)`, xt0: '0', xt1: '5τ', yu: 'V', marks: [{ y: Th.value * 0.09, label: 'trip point' }, { x: trip() / k, label: fmt(trip(), 's') }], lines: [{ f, color: LINE, dash: [4, 4] }, { pts: pts(300, 0, x, f), color: ACC, width: 3 }], dots: s.t === null ? [] : [[x, f(x), done ? GOOD : ACC]] }); }, state: () => ({ ohms: Rs.value, farads: Cs.value, tripPercent: Th.value, seconds: trip() }) };
    });
  },

  timer() {
    const Rl = E12(1000, 1e6), Ra = slider('Ra', Rl, Rl.indexOf(1000), O), Rb = slider('Rb', Rl, Rl.indexOf(68000), O), Cs = slider('C', [1e-9, 10e-9, 100e-9, 1e-6, 4.7e-6, 10e-6, 47e-6, 100e-6], 5, (c) => fmt(c, 'F'));
    const s = { v: 0, dis: false, last: 0, tr: [], x: 0 };
    const calc = () => { const hi = Math.LN2 * (Ra.value + Rb.value) * Cs.value, lo = Math.LN2 * Rb.value * Cs.value; return { hi, lo, T: hi + lo }; };
    return demo(`${CV}${legend([[ACC, 'capacitor'], [BLUE, 'output, pin 3']])}${Ra.html}${Rb.html}${Cs.html}${RD}${SAY}`, (root, $) => {
      const draw = () => { const c = calc(), f = 1 / c.T; $('.brds').innerHTML = readout([['Frequency', HZ(f)], ['One full cycle', fmt(c.T, 's')], ['On / off', `${fmt(c.hi, 's')} / ${fmt(c.lo, 's')}`], ['Good for', f > 20000 ? 'a clock for a circuit' : f > 20 ? 'a tone you can hear' : f > 8 ? 'a flutter' : 'a flashing light']]); s.tr = []; s.x = 0; s.v = 3; s.dis = false; };
      [Ra, Rb, Cs].forEach((x) => x.bind(root, draw));
      let msg = '';
      return {
        draw,
        frame(t) {
          const c = calc(), dt = Math.min(0.05, (t - (s.last || t)) / 1000); s.last = t;
          // On screen one cycle takes 4 s, whatever the real speed.
          const step = dt * c.T / 4, n = 20;
          for (let k = 0; k < n; k++) { const h = step / n, goal = s.dis ? 0 : 9, tau = (s.dis ? Rb.value : Ra.value + Rb.value) * Cs.value; s.v = goal + (s.v - goal) * Math.exp(-h / tau); if (s.v >= 6) s.dis = true; if (s.v <= 3) s.dis = false; }
          s.x += dt / 4; s.tr.push([s.x, s.v, s.dis ? 0 : 1]); while (s.tr.length && s.tr[0][0] < s.x - 3) s.tr.shift();
          const x0 = Math.max(0, s.x - 3), [g, w, h] = fit($('.bcv'));
          plot(g, w, h, { x: [x0, x0 + 3], y: [0, 12.5], xl: `three cycles (${fmt(3 * c.T, 's')} in real life)`, yt: '', yb: '0 V', marks: [{ y: 6, label: 'two thirds: 6 V' }, { y: 3, label: 'one third: 3 V' }], lines: [{ pts: s.tr.map((p) => [p[0], p[1]]), color: ACC, width: 3 }, { pts: s.tr.map((p) => [p[0], 10 + p[2] * 1.8]), color: BLUE, width: 2.5 }], dots: [[s.x, s.v, ACC]] });
          const m = s.dis ? say('zero', 'Emptying.', 'The capacitor hit 6 V, so the 555 opened its discharge pin to ground. C drains through Rb only. The output is low.') : say('one', 'Filling.', 'The discharge pin is closed off. C fills through Ra and Rb together. The output is high.');
          if (m !== msg) { msg = m; $('.csay').innerHTML = m; }
        },
        state: () => ({ Ra: Ra.value, Rb: Rb.value, C: Cs.value, hertz: 1 / calc().T }),
      };
    });
  },

  crystal() {
    const N = slider('Tap the chain after stage', range(0, 15, 1), 15, (n) => (n ? `${n}` : 'none: the crystal itself')), s = { t0: performance.now(), key: '' };
    const DR = { rc: ['Resistor and capacitor', 1e-2], cer: ['Ceramic resonator', 5e-3], xt: ['Watch crystal', 2e-5], tc: ['Temperature-corrected crystal', 2e-6] }; s.d = 'xt';
    return demo(`${LIVE}${N.html}${seg('dr', Object.entries(DR).map(([k, [l]]) => [k, l]), 'xt')}${RD}`, (root, $) => {
      const draw = () => { const f = 32768 / 2 ** N.value, e = DR[s.d][1] * 86400; s.key = ''; $('.brds').innerHTML = readout([['32,768 divided in half', `${N.value} times`], ['Frequency here', `${f.toLocaleString('en-US')} Hz`, f === 1 ? 'good' : ''], ['Ticks per second', f === 1 ? 'one: drive the second hand' : f.toLocaleString('en-US')], [`Clock error with: ${DR[s.d][0].toLowerCase()}`, `up to ${e >= 60 ? `${+(e / 60).toPrecision(2)} minutes` : `${+e.toPrecision(2)} seconds`} a day`, e > 60 ? 'bad' : 'good']]); };
      N.bind(root, draw); bindSeg(root, 'dr', (v) => { s.d = v; draw(); });
      return { draw, frame(t) { const q = Math.floor((t - s.t0) / 1000 * 2), key = `${N.value}.${q % 4}`; if (key === s.key) return; s.key = key; let b = '';
        for (let i = 1; i <= 15; i++) { const col = (i - 1) % 5, row = Math.floor((i - 1) / 5), x = 14 + col * 84, y = 14 + row * 62, f = 32768 / 2 ** i, on = i === 15 ? q % 2 === 0 : i === 14 ? true : null, tap = i === N.value; b += `<rect class="w fillb ${tap ? 'hot' : ''}" x="${x}" y="${y}" width="74" height="46" rx="6"/>` + T(x + 37, y + 19, `÷2 #${i}`, tap ? 'v' : 'c1', 'middle', 12) + T(x + 37, y + 37, f.toLocaleString('en-US'), tap ? 'v' : 'c2', 'middle', 14); if (i === 15) b += `<circle cx="${x + 64}" cy="${y + 11}" r="5" fill="${on ? ACC : LINE}"/>`; if (col < 4) b += W(`M${x + 74} ${y + 23}h10`, i < N.value ? 'hot' : ''); }
        $('.clive').innerHTML = svg(196, b, 'Fifteen divide-by-two stages, from 16,384 down to 1 hertz'); }, state: () => ({ stage: N.value, hertz: 32768 / 2 ** N.value, timekeeper: DR[s.d][0] }) };
    });
  },

  // ---- amplifying and comparing ----
  amp() {
    const s = { fb: true }, Vin = slider('Input signal (peak)', [1, 2, 5, 10, 20, 50, 100, 200, 500], 7, (m) => `${m} mV`), Be = slider('Transistor gain β', range(50, 400, 10), 15, (b) => `${b}`), VT = 0.02585, IS = 1e-14;
    // Without Re: biased by one 1.6 MΩ resistor from 9 V. With Re: 82k / 18k divider and a 1 kΩ emitter resistor.
    const point = () => {
      const b = Be.value;
      if (!s.fb) { const ib = (9 - 0.65) / 1.6e6, ic = b * ib; return { ic, f: (v) => clamp(9 - 4700 * ic * Math.exp(Math.min(v, 0.5) / VT), 0.1, 9) }; }
      const rth = 82e3 * 18e3 / 1e5, vth = 9 * 0.18, sol = (vb, rb) => { let lo = 0, hi = 0.01; for (let k = 0; k < 60; k++) { const ie = (lo + hi) / 2; if (rb * ie / (b + 1) + VT * Math.log(ie / IS + 1) + ie * 1000 > vb) hi = ie; else lo = ie; } return lo; };
      const ie = sol(vth, rth), vb = vth - rth * ie / (b + 1), al = b / (b + 1);
      return { ic: al * ie, f: (v) => { const e = sol(vb + v, 0); return clamp(9 - 4700 * al * e, e * 1000 + 0.1, 9); } };
    };
    return demo(`${seg('fb', [['n', 'No emitter resistor'], ['y', 'With emitter resistor Re']], 'y')}${CV}${legend([[BLUE, 'input (drawn larger)'], [ACC, 'output at the collector']])}${Vin.html}${Be.html}${RD}`, (root, $) => {
      let P, curve;
      const draw = () => { P = point(); const a = Vin.value / 1000; curve = pts(240, 0, 2, (x) => P.f(a * Math.sin(2 * Math.PI * x))); const ys = curve.map((p) => p[1]), mid = P.f(0), up = Math.max(...ys) - mid, dn = mid - Math.min(...ys), gain = (P.f(-0.0005) - P.f(0.0005)) / 0.001, ug = Math.abs(up - dn) / Math.max(up, dn, 1e-6); s.gain = gain; $('.brds').innerHTML = readout([['Gain', `× ${+gain.toPrecision(2)}`], ['Output resting voltage', V(mid), mid > 2.5 && mid < 6.5 ? 'good' : 'bad'], ['Idle current', A(P.ic)], ['Shape', mid < 0.5 ? 'stuck near ground' : ug > 0.25 ? 'badly distorted' : ug > 0.06 ? 'bent' : 'clean', mid < 0.5 || ug > 0.25 ? 'bad' : ug > 0.06 ? 'warn' : 'good']]); };
      // The two versions differ about 35 times in gain, so start each with an input that suits it.
      bindSeg(root, 'fb', (v) => { s.fb = v === 'y'; const el = $(`#${Vin.id}`); el.value = s.fb ? 7 : 2; el.dispatchEvent(new Event('input')); }); Vin.bind(root, draw); Be.bind(root, draw);
      return { draw, frame() { const [g, w, h] = fit($('.bcv')); plot(g, w, h, { x: [0, 2], y: [0, 9.5], xl: 'time', yu: 'V', lines: [{ f: (x) => 1.2 + 0.6 * Math.sin(2 * Math.PI * x), color: BLUE }, { pts: curve, color: ACC, width: 3 }] }); }, state: () => ({ emitterResistor: s.fb, inputMillivolts: Vin.value, beta: Be.value, gain: +s.gain.toPrecision(3) }) };
    });
  },

  feedback() {
    const Al = Array.from({ length: 51 }, (_, i) => +(10 ** (1 + i / 10)).toPrecision(2)), As = slider('Raw gain of the amplifier, A', Al, 40, (a) => a.toLocaleString('en-US')), Bs = slider('Fraction fed back, B', [1, 0.5, 0.2, 0.1, 0.05, 0.02, 0.01], 3, (b) => `1/${Math.round(1 / b)}`), cl = (a) => a / (1 + a * Bs.value);
    return demo(`${CV}${legend([[MUTE, 'without feedback'], [ACC, 'with feedback']])}${As.html}${Bs.html}${RD}`, (root, $) => {
      const draw = () => { const a = As.value, g = cl(a), half = cl(a / 2), ideal = 1 / Bs.value; $('.brds').innerHTML = readout([['Gain with feedback', `× ${+g.toPrecision(5)}`], ['Promised by the resistors: 1 ÷ B', `× ${Math.round(ideal)}`], ['If A drops by half, raw gain falls', '50 %', 'bad'], ['Gain with feedback falls', pct(1 - half / g), 1 - half / g < 0.01 ? 'good' : 'warn']]); };
      As.bind(root, draw); Bs.bind(root, draw);
      return { draw, frame() { const [g, w, h] = fit($('.bcv')); plot(g, w, h, { x: [1, 6], y: [0, 1.25 / Bs.value], xl: 'raw gain A, each step is × 10', xt0: '10', xt1: '1,000,000', yt: `× ${+(1.25 / Bs.value).toPrecision(3)}`, yb: '0', marks: [{ y: 1 / Bs.value, label: '1 ÷ B' }], lines: [{ f: (x) => 10 ** x, color: MUTE, dash: [4, 4] }, { f: (x) => cl(10 ** x), color: ACC, width: 3 }], dots: [[Math.log10(As.value), cl(As.value), INK]] }); }, state: () => ({ rawGain: As.value, B: Bs.value, closedLoopGain: cl(As.value) }) };
    });
  },

  opamp() {
    const s = { m: 'inv' }, l1 = E12(1000, 100000), l2 = E12(1000, 1e6), Ri = slider('Rin', l1, l1.indexOf(10000), O), Rf = slider('Rf', l2, l2.indexOf(100000), O), Vi = slider('Input signal (peak)', [0.01, 0.05, 0.1, 0.2, 0.3, 0.5, 1, 2], 3, (v) => V(v));
    const gain = () => (s.m === 'inv' ? -Rf.value / Ri.value : 1 + Rf.value / Ri.value), SW9 = 7.5;
    return demo(`${seg('om', [['inv', 'Inverting'], ['non', 'Non-inverting']], 'inv')}${CV}${legend([[BLUE, 'in'], [ACC, 'out']])}${Ri.html}${Rf.html}${Vi.html}${RD}`, (root, $) => {
      const draw = () => { const k = gain(), pk = Math.abs(k) * Vi.value; $('.brds').innerHTML = readout([[s.m === 'inv' ? 'Gain = −Rf ÷ Rin' : 'Gain = 1 + Rf ÷ Rin', `× ${+k.toPrecision(4)}`.replace('-', '−')], ['Output wants to reach', V(pk), pk > SW9 ? 'bad' : 'good'], ['Output', pk > SW9 ? 'clipped: out of supply' : 'clean', pk > SW9 ? 'bad' : 'good'], ['The signal source feels', s.m === 'inv' ? `${O(Ri.value)}, set by Rin` : 'millions of ohms']]); };
      bindSeg(root, 'om', (v) => { s.m = v; draw(); }); [Ri, Rf, Vi].forEach((x) => x.bind(root, draw));
      return { draw, frame() { const [g, w, h] = fit($('.bcv')), f = (x) => Vi.value * Math.sin(2 * Math.PI * x); plot(g, w, h, { x: [0, 2], y: [-10, 10], xl: 'time (±9 V supply)', yt: '+10 V', yb: '−10 V', marks: [{ y: SW9, label: 'as far as the chip can swing' }], lines: [{ f, color: BLUE, width: 2.5 }, { f: (x) => clamp(gain() * f(x), -SW9, SW9), color: ACC, width: 3 }] }); }, state: () => ({ mode: s.m, Rin: Ri.value, Rf: Rf.value, inputPeak: Vi.value, gain: gain(), clipping: Math.abs(gain()) * Vi.value > SW9 }) };
    });
  },

  comparator() {
    const Sp = slider('Set point', range(60, 76, 1), 8, (t) => `${t} °F`), Hy = slider('Hysteresis (gap between on and off)', range(0, 4, 0.5), 0, (h) => (h ? `${h} °F` : 'none')), s = {};
    // One evening: the room swings slowly, with a little electrical noise on the sensor.
    const noise = (i) => 0.35 * Math.sin(i * 12.9898) * Math.cos(i * 4.1414) + 0.3 * Math.sin(i * 7.233 + 1.3), temp = Array.from({ length: 601 }, (_, i) => 68 + 5 * Math.sin(i / 600 * 4 * Math.PI) + noise(i));
    return demo(`${CV}${legend([[BLUE, 'sensor, with noise'], [ACC, 'heater']])}${Sp.html}${Hy.html}${RD}${SAY}`, (root, $) => {
      const draw = () => { let on = temp[0] < Sp.value, n = 0; s.on = temp.map((t) => { const was = on; if (t > Sp.value + Hy.value / 2) on = false; else if (t < Sp.value - Hy.value / 2) on = true; if (on !== was) n++; return on; }); s.n = n; $('.brds').innerHTML = readout([['Heater turns on below', `${Sp.value - Hy.value / 2} °F`], ['Heater turns off above', `${Sp.value + Hy.value / 2} °F`], ['Times it switched', `${n}`, n > 8 ? 'bad' : 'good']]); $('.csay').innerHTML = n > 8 ? say('bad', 'Chatter.', 'Near the set point, noise pushes the sensor back and forth across the line and the heater clicks on and off with it. Add some hysteresis.') : n === 0 ? 'The room never crosses the set point, so nothing switches. Try a set point near 68 °F.' : say('good', 'Clean switching.', Hy.value ? 'The gap is wider than the noise, so each crossing makes one decision.' : ''); };
      Sp.bind(root, draw); Hy.bind(root, draw);
      return { draw, frame() { const [g, w, h] = fit($('.bcv')), H = Hy.value / 2; plot(g, w, h, { x: [0, 600], y: [56, 78], xl: 'one evening', yt: '78 °F', yb: '', marks: H ? [{ y: Sp.value + H, label: 'off above' }, { y: Sp.value - H, label: 'on below' }] : [{ y: Sp.value, label: 'set point' }], lines: [{ pts: temp.map((t, i) => [i, t]), color: BLUE, width: 1.5 }, { pts: s.on.map((o, i) => [i, 57 + o * 2]), color: ACC, width: 2.5 }] }); }, state: () => ({ setPointF: Sp.value, hysteresisF: Hy.value, switches: s.n }) };
    });
  },

  // ---- digital logic ----
  inverter() {
    const Vi = slider('Input voltage', range(0, 5, 0.05), 0, (v) => V(v));
    // Matched square-law MOSFETs, 1 V thresholds, 1 mA/V².
    const K = 1e-3, fet = (vg, vd) => { const o = vg - 1; return o <= 0 ? 0 : vd < o ? K * (o * vd - vd * vd / 2) : K * o * o / 2 * (1 + 0.02 * (vd - o)); };
    const sol = (vi) => { let lo = 0, hi = 5; for (let k = 0; k < 50; k++) { const m = (lo + hi) / 2; if (fet(vi, m) > fet(5 - vi, 5 - m)) hi = m; else lo = m; } const v = (lo + hi) / 2; return [v, fet(vi, v)]; };
    const cur = pts(200, 0, 5, sol);
    return demo(`${LIVE}<div class="bbtns"><button type="button" class="btn ghost" data-set="0">Input 0 (0 V)</button><button type="button" class="btn ghost" data-set="100">Input 1 (5 V)</button></div>${Vi.html}${CV}${legend([[ACC, 'output voltage'], [BAD, 'current wasted from + to ground (1 mA is about 1.25 V high)']])}${RD}`, (root, $) => {
      const draw = () => {
        const v = Vi.value, [o, i] = sol(v), pOn = v < 4, nOn = v > 1, st = (x, full) => (full ? 'hot' : x ? 'danger' : 'dim');
        $('.clive').innerHTML = svg(212, T(230, 16, '+5 V', 'c1') + W('M218 22h24M230 22V34') + MOS(230, 66, 'p', st(pOn, pOn && !nOn), pOn ? (nOn ? 'P: partly on' : 'P: on') : 'P: off') + W('M230 98V120') + MOS(230, 152, 'n', st(nOn, nOn && !pOn), nOn ? (pOn ? 'N: partly on' : 'N: on') : 'N: off') + G(230, 184) + W('M200 66H160V152H200M110 109H160') + dot(160, 109) + T(100, 114, V(v), 'v', 'end') + W('M230 109H350') + dot(230, 109) + T(360, 114, V(o), 'v', 'start'), 'CMOS inverter with live states');
        $('.brds').innerHTML = readout([['Input reads as', v < 1.5 ? '0' : v > 3.5 ? '1' : 'neither: undefined', v < 1.5 || v > 3.5 ? 'good' : 'bad'], ['Output', o > 3.5 ? '1' : o < 1.5 ? '0' : 'in between', o > 3.5 || o < 1.5 ? 'good' : 'bad'], ['Wasted current', i < 1e-7 ? 'almost none' : A(i), i < 1e-5 ? 'good' : 'bad']]);
      };
      Vi.bind(root, draw); root.querySelectorAll('[data-set]').forEach((b) => b.addEventListener('click', () => { const el = root.querySelector(`#${Vi.id}`); el.value = b.dataset.set; el.dispatchEvent(new Event('input')); }));
      return { draw, frame() { const [g, w, h] = fit($('.bcv')), [o] = sol(Vi.value); plot(g, w, h, { x: [0, 5], y: [0, 5.3], xl: 'input voltage', xt0: '0', xt1: '5 V', yt: '5 V', yb: '0 V', lines: [{ pts: cur.map(([x, y]) => [x, y[1] * 1250]), color: BAD }, { pts: cur.map(([x, y]) => [x, y[0]]), color: ACC, width: 3 }], dots: [[Vi.value, o, INK]] }); }, state: () => ({ inputVolts: Vi.value, outputVolts: +sol(Vi.value)[0].toFixed(2) }) };
    });
  },

  gates() {
    const s = { g: 'NAND', a: 0, b: 1 }, F = { NAND: (a, b) => +!(a && b), NOT: (a) => +!a, AND: (a, b) => a & b, OR: (a, b) => a | b, NOR: (a, b) => +!(a | b), XOR: (a, b) => a ^ b }, n = F.NAND;
    // The same function built only from NAND gates. Each wire is colored by its level.
    const net = () => {
      const { a, b } = s, w = (d, v) => W(d, lvl(v)), g = (x, y) => GATE('NAND', x, y), A0 = T(14, 46, 'A', lvl(a)) + T(14, 146, 'B', lvl(b));
      const out = (x, y, v) => w(`M${x} ${y}H400`, v) + T(412, y + 5, `${v}`, lvl(v), 'start', 17);
      if (s.g === 'NAND') return A0 + w('M26 41H120V81H190', a) + w('M26 141H120V101H190', b) + g(190, 91) + out(236, 91, n(a, b));
      if (s.g === 'NOT') return T(14, 96, 'A', lvl(a)) + w('M26 91H150M150 81V101M150 81H190M150 101H190', a) + dot(150, 91) + g(190, 91) + out(236, 91, n(a, a));
      if (s.g === 'AND') { const x = n(a, b); return A0 + w('M26 41H80V81H110', a) + w('M26 141H80V101H110', b) + g(110, 91) + w('M156 91H230M230 81V101M230 81H260M230 101H260', x) + dot(230, 91) + g(260, 91) + out(306, 91, n(x, x)); }
      if (s.g === 'OR' || s.g === 'NOR') { const x = n(a, a), y = n(b, b), z = n(x, y); return A0 + w('M26 41H70M70 31V51M70 31H90M70 51H90', a) + w('M26 141H70M70 131V151M70 131H90M70 151H90', b) + dot(70, 41) + dot(70, 141) + g(90, 41) + g(90, 141) + w('M136 41H170V81H200', x) + w('M136 141H170V101H200', y) + g(200, 91) + (s.g === 'OR' ? out(246, 91, z) : w('M246 91H290M290 81V101M290 81H310M290 101H310', z) + dot(290, 91) + g(310, 91) + out(356, 91, n(z, z))); }
      const m = n(a, b), p = n(a, m), q = n(m, b); return A0 + w('M26 41H60M60 31V81H90M60 31H210', a) + w('M26 141H60M60 151V101H90M60 151H210', b) + dot(60, 41) + dot(60, 141) + g(90, 91) + w('M136 91H180M180 51V131M180 51H210M180 131H210', m) + dot(180, 91) + g(210, 41) + g(210, 141) + w('M256 41H280V81H310', p) + w('M256 141H280V101H310', q) + g(310, 91) + out(356, 91, n(p, q));
    };
    const COUNT = { NOT: 1, NAND: 1, AND: 2, OR: 3, NOR: 4, XOR: 4 };
    return demo(`${seg('gt', Object.keys(F).map((k) => [k, k]), 'NAND')}<div class="cbits"><span>Inputs</span>A ${bitBtn('a', 0, 'Input A')}<i class="bB">B ${bitBtn('b', 1, 'Input B')}</i></div><p class="bq bcount"></p>${LIVE}${legend([[ACC, '1 (high)'], [BLUE, '0 (low)']])}<table class="ctt"></table>`, (root, $) => {
      const draw = () => {
        const one = s.g === 'NOT', rows = one ? [[0], [1]] : [[0, 0], [0, 1], [1, 0], [1, 1]];
        $('.bB').hidden = one; $('.clive').innerHTML = svg(180, net(), `${s.g} built from NAND gates`); $('.bcount').textContent = s.g === 'NAND' ? 'The NAND gate itself:' : `${s.g} built from ${COUNT[s.g]} NAND gate${COUNT[s.g] > 1 ? 's' : ''} and nothing else:`;
        root.querySelectorAll('[data-bit]').forEach((x) => { x.textContent = s[x.dataset.bit]; x.setAttribute('aria-pressed', !!s[x.dataset.bit]); });
        $('.ctt').innerHTML = `<thead><tr><th>A</th>${one ? '' : '<th>B</th>'}<th>${s.g}</th></tr></thead><tbody>${rows.map((r) => `<tr class="${r[0] === s.a && (one || r[1] === s.b) ? 'now' : ''}">${r.map((x) => `<td>${x}</td>`).join('')}<td>${F[s.g](...r)}</td></tr>`).join('')}</tbody>`;
      };
      bindSeg(root, 'gt', (v) => { s.g = v; draw(); }); root.addEventListener('click', (e) => { const k = e.target.dataset.bit; if (k) { s[k] ^= 1; draw(); } });
      return { draw, state: () => ({ gate: s.g, A: s.a, B: s.b, out: F[s.g](s.a, s.b) }) };
    });
  },

  adder() {
    const s = { a: [0, 1, 1, 0], b: [0, 0, 1, 1] }, val = (x) => x.reduce((n, b) => n * 2 + b, 0), row = (k, l) => `<div class="cbits"><span>${l}</span>${s[k].map((v, i) => bitBtn(`${k}${i}`, v, `${l}, ${8 >> i}s bit`)).join('')}<i class="v${k}"></i></div>`;
    return demo(`<div class="cbits"><span>Worth</span>${[8, 4, 2, 1].map((n) => `<i style="width:44px;text-align:center">${n}</i>`).join('')}</div>${row('a', 'Number A')}${row('b', 'Number B')}<div class="cbits"><span>Carry in</span><b class="bcar" style="display:flex;gap:6px"></b></div><div class="cbits"><span>Sum</span><b class="bsum" style="display:flex;gap:6px"></b><i class="vs"></i></div>${SAY}`, (root, $) => {
      const calc = () => { let c = 0; const sum = [], car = []; for (let i = 3; i >= 0; i--) { const t = s.a[i] + s.b[i] + c; car[i] = c; sum[i] = t & 1; c = t >> 1; } return { sum, car, c }; };
      const draw = () => {
        const r = calc(), box = (v) => `<span class="cbox ${v ? 'on' : ''}">${v}</span>`;
        root.querySelectorAll('[data-bit]').forEach((x) => { const v = s[x.dataset.bit[0]][+x.dataset.bit[1]]; x.textContent = v; x.setAttribute('aria-pressed', !!v); });
        $('.va').textContent = `= ${val(s.a)}`; $('.vb').textContent = `= ${val(s.b)}`; $('.bcar').innerHTML = r.car.map(box).join(''); $('.bsum').innerHTML = r.sum.map(box).join(''); $('.vs').textContent = `= ${val(r.sum)}${r.c ? ' and a carry of 16' : ''}`;
        const n = r.car.filter(Boolean).length + r.c; $('.csay').innerHTML = r.c ? say('warn', 'Overflow.', `${val(s.a)} + ${val(s.b)} = ${val(s.a) + val(s.b)} needs a fifth bit. The last carry has nowhere to go unless you add another stage.`) : `${val(s.a)} + ${val(s.b)} = ${val(r.sum)}. ${n ? `${n} column${n > 1 ? 's' : ''} passed a carry to the left.` : 'No carries this time.'} Read it from right to left, the way you add on paper.`;
      };
      root.addEventListener('click', (e) => { const k = e.target.dataset.bit; if (k) { s[k[0]][+k[1]] ^= 1; draw(); } });
      return { draw, state: () => ({ A: val(s.a), B: val(s.b), sum: val(s.a) + val(s.b) }) };
    });
  },

  // ---- memory ----
  loops() {
    const s = { n: 3, v: [], at: 0, last: 0, hist: [], flips: 0, dirty: true };
    // One inverter updates per tick, following the change around the ring.
    const reset = (bit = 1) => { s.v = [bit]; for (let i = 1; i < s.n; i++) s.v[i] = +!s.v[i - 1]; s.at = 0; s.hist = []; s.flips = 0; s.dirty = true; };
    reset();
    return demo(`${seg('ln', [[2, '2 inverters'], [3, '3 inverters'], [4, '4'], [5, '5']], 3)}${LIVE}<canvas class="bcv short"></canvas>${legend([[ACC, 'the wire going into inverter 1']])}<div class="bbtns"><button type="button" class="btn ghost" data-force="1">Force in a 1</button><button type="button" class="btn ghost" data-force="0">Force in a 0</button></div>${SAY}`, (root, $) => {
      const draw = () => {
        const n = s.n, gap = 400 / n; let b = '';
        for (let i = 0; i < n; i++) { const x = 20 + i * gap + (gap - 46) / 2; b += GATE('NOT', x, 50, i === s.at && n % 2 ? 'hot' : '') + (i < n - 1 ? W(`M${x + 46} 50H${x + gap}`, lvl(s.v[(i + 1) % n])) + T(x + 23 + gap / 2, 38, `${s.v[i + 1]}`, lvl(s.v[i + 1]), 'middle', 17) : ''); }
        const x0 = 20 + (gap - 46) / 2, x1 = x0 + (n - 1) * gap + 46; b += W(`M${x1} 50H430V112H10V50H${x0}`, lvl(s.v[0])) + T(220, 104, `${s.v[0]}`, lvl(s.v[0]), 'middle', 17);
        $('.clive').innerHTML = svg(130, b, `Ring of ${n} inverters`);
        $('.csay').innerHTML = n % 2 ? say('warn', 'It can never settle.', `A ${s.v[0]} goes all the way around ${n} inverters and comes back as its opposite, so it flips again. Flips so far: ${s.flips}. In a real chip, with about 20 picoseconds per inverter, this ring runs near ${HZ(1 / (2 * n * 20e-12))}.`) : say('good', 'It agrees with itself.', `The ${s.v[0]} comes back around as a ${s.v[0]}, so nothing changes. It will hold that bit for as long as the power stays on. Force in the other value and it holds that instead.`);
      };
      bindSeg(root, 'ln', (v) => { s.n = +v; reset(); draw(); }); root.querySelectorAll('[data-force]').forEach((b) => b.addEventListener('click', () => { reset(+b.dataset.force); draw(); }));
      return { draw, frame(t) {
        if (t - s.last > 550) { s.last = t; if (s.n % 2) { const j = (s.at + 1) % s.n; const nv = +!s.v[s.at]; if (s.v[j] !== nv) { s.v[j] = nv; if (j === 0) s.flips++; } s.at = j; draw(); } s.hist.push(s.v[0]); if (s.hist.length > 40) s.hist.shift(); }
        const [g, w, h] = fit($('.bcv')); plot(g, w, h, { x: [0, 39], y: [-0.2, 1.3], xl: 'time, slowed enormously', yt: '1', yb: '0', lines: [{ pts: s.hist.flatMap((y, i) => [[i, y], [i + 1, y]]), color: ACC, width: 3 }] });
      }, state: () => ({ inverters: s.n, oscillates: s.n % 2 === 1, bit: s.v[0] }) };
    });
  },

  sram() {
    const s = { q: 1, bl: 0, wl: 0, on: 1, msg: '' };
    return demo(`${LIVE}<div class="cbits"><span>Word line</span>${bitBtn('wl', 0, 'Word line')}<i>opens both doors</i></div><div class="cbits"><span>Bit line</span>${bitBtn('bl', 0, 'Bit line')}<i>the new value to store</i></div><div class="bbtns"><button type="button" class="btn ghost bpow">Cut the power</button></div>${SAY}`, (root, $) => {
      const draw = () => {
        const q = s.on ? s.q : null, nq = q === null ? null : +!q, lv = (v) => (v === null ? 'dim' : lvl(v)), d = s.wl ? 'hot' : 'dim', w = (p, v) => W(p, lv(v));
        $('.clive').innerHTML = svg(220, w('M148 100H168V66H190M168 100V134H190', q) + `<g>${GATE('NOT', 190, 66, s.on ? '' : 'dim')}</g>` + w('M236 66H258V134H236M258 100H280', nq) + `<g transform="translate(236 134) scale(-1 1)">${GATE('NOT', 0, 0, s.on ? '' : 'dim')}</g>` + turnMOS(130, 100, d) + turnMOS(300, 100, d) + W('M20 36H130V68M130 36H300V68', d) + w('M50 50V190M50 100H98', s.bl) + w('M380 50V190M332 100H380', +!s.bl) + dot(50, 100) + dot(380, 100) + dot(168, 100) + dot(258, 100) +
          T(22, 26, `word line = ${s.wl}`, s.wl ? 'v' : 'c1', 'start') + T(50, 210, `bit line = ${s.bl}`, lvl(s.bl)) + T(370, 210, `opposite = ${+!s.bl}`, lvl(!s.bl)) + T(213, 106, q === null ? 'no power' : `stored: ${q}`, q === null ? 'warn' : lvl(q), 'middle', 15), 'Six transistor memory cell');
        root.querySelectorAll('[data-bit]').forEach((x) => { x.textContent = s[x.dataset.bit]; x.setAttribute('aria-pressed', !!s[x.dataset.bit]); });
        $('.bpow').textContent = s.on ? 'Cut the power' : 'Power back on'; $('.csay').innerHTML = s.msg || 'The cell is holding a 1. Set the bit line to 0, then raise the word line to write it in.';
      };
      root.addEventListener('click', (e) => {
        const k = e.target.dataset.bit;
        if (k) { s[k] ^= 1; if (s.wl && s.on) { const ch = s.q !== s.bl; s.q = s.bl; s.msg = ch ? say('good', `Wrote a ${s.q}.`, 'The doors are open and the bit lines are stronger than the small inverters, so they overpowered the loop. Now lower the word line to close the doors.') : `The doors are open and the bit line already matches: still ${s.q}.`; } else if (!s.on) s.msg = say('bad', 'No power.', 'Without power the inverters cannot hold anything.'); else s.msg = k === 'bl' ? `The bit line changed to ${s.bl}, but the doors are closed. The cell still holds its ${s.q}.` : say('good', `Doors closed. Still ${s.q}.`, 'The two inverters hold each other in place.'); } else if (e.target.closest('.bpow')) { s.on ^= 1; if (s.on) s.q = Math.random() < 0.5 ? 1 : 0; s.msg = s.on ? say('warn', `It woke up holding a ${s.q}.`, 'That is pure chance. The old bit is gone. SRAM forgets when the power goes, which is why your files live in flash memory instead.') : say('bad', 'The bit is gone.', 'Both inverters are dead, so nothing holds the loop. Turn the power back on and see what it wakes up as.'); if (s.on && s.wl) s.q = s.bl; } else return;
        draw();
      });
      return { draw, state: () => ({ powered: !!s.on, stored: s.on ? s.q : null, wordLine: s.wl, bitLine: s.bl }) };
    });
  },

  flipflop() {
    const s = { m: 'store', d: 1, q: 0, clk: 0, h: [], auto: false, last: 0 };
    const push = () => { s.h.push([s.clk, s.m === 'half' ? +!s.q : s.d, s.q]); if (s.h.length > 24) s.h.shift(); };
    return demo(`${seg('ff', [['store', 'Store a bit'], ['half', 'Divide by two']], 'store')}<div class="cbits bD"><span>Data (D)</span>${bitBtn('d', 1, 'Data input')}</div><div class="bbtns"><button type="button" class="btn bclk"></button><button type="button" class="btn ghost baut">Run the clock</button></div>${CV}${legend([[MUTE, 'clock'], [BLUE, 'D'], [ACC, 'Q']])}${SAY}`, (root, $) => {
      let msg = 'Change D as often as you like. Q ignores it until the clock rises.';
      const draw = () => { $('.bD').hidden = s.m === 'half'; $('.bclk').textContent = s.clk ? 'Clock down to 0' : 'Clock up to 1'; $('.baut').textContent = s.auto ? 'Stop the clock' : 'Run the clock'; $('[data-bit]').textContent = s.d; $('[data-bit]').setAttribute('aria-pressed', !!s.d); $('.csay').innerHTML = `<b>Q = ${s.q}.</b> ${msg}`; };
      const tick = () => { s.clk ^= 1; if (s.clk) { const was = s.q; s.q = s.m === 'half' ? +!s.q : s.d; msg = s.m === 'half' ? 'Rising edge: Q flipped, because D is wired to the opposite of Q. Q changes once for every two clock changes, so it runs at half the speed. This is one stage of the quartz watch.' : was === s.q ? `Rising edge: it looked at D, saw ${s.d}, and Q was already ${s.q}.` : `Rising edge: Q copied D and is now ${s.q}.`; } else msg = 'Falling edge: nothing happens. Q holds.'; push(); draw(); };
      bindSeg(root, 'ff', (v) => { s.m = v; s.h = []; push(); msg = v === 'half' ? 'D is now wired to the opposite of Q. Tick the clock and count.' : 'Change D as often as you like. Q ignores it until the clock rises.'; draw(); });
      $('.bclk').addEventListener('click', tick); $('.baut').addEventListener('click', () => { s.auto = !s.auto; draw(); }); $('[data-bit]').addEventListener('click', () => { s.d ^= 1; msg = s.clk ? 'D changed while the clock is already high. Too late for this tick: Q holds.' : 'D changed, but the clock has not risen yet. Q holds.'; push(); draw(); });
      push();
      return { draw, frame(t) { if (s.auto && t - s.last > 700) { s.last = t; tick(); } const [g, w, h] = fit($('.bcv')), step = (k, off) => s.h.flatMap((r, i) => [[i, r[k] * 0.7 + off], [i + 1, r[k] * 0.7 + off]]); plot(g, w, h, { x: [0, 24], y: [-0.2, 3.1], xl: 'each step is one change you made', yt: '', yb: '', lines: [{ pts: step(0, 2.1), color: MUTE, width: 2.5 }, { pts: step(1, 1.1), color: BLUE, width: 2.5 }, { pts: step(2, 0.1), color: ACC, width: 3 }] }); g.fillStyle = MUTE; g.font = '12px Archivo, sans-serif'; g.textAlign = 'right'; [['clock', 2.4], ['D', 1.4], ['Q', 0.4]].forEach(([l, y]) => g.fillText(l, 40, h - 30 - (y + 0.2) / 3.3 * (h - 40))); }, state: () => ({ mode: s.m, D: s.d, Q: s.q, clock: s.clk }) };
    });
  },

  // ---- everything together ----
  adc() {
    const Vi = slider('Signal voltage', range(0, 4.95, 0.05), 66, (v) => V(v)), N = slider('Bits', [3, 4, 6, 8, 10, 12], 1, (n) => `${n}`);
    const run = () => { const n = N.value, st = []; let code = 0; for (let k = n - 1; k >= 0; k--) { const g = (code + 2 ** k) * 5 / 2 ** n, keep = Vi.value >= g; if (keep) code += 2 ** k; st.push([g, keep]); } return { st, code, back: code * 5 / 2 ** n, lsb: 5 / 2 ** n }; };
    return demo(`${CV}${legend([[BLUE, 'the signal'], [ACC, 'the guess']])}${Vi.html}${N.html}${RD}<table class="ctt"></table>`, (root, $) => {
      let r;
      const draw = () => { r = run(); $('.brds').innerHTML = readout([['Result in binary', r.st.map((x) => +x[1]).join('')], ['As a number', `${r.code} of ${2 ** N.value - 1}`], ['Smallest step', V(r.lsb)], ['Rounding error', V(Vi.value - r.back)]]); $('.ctt').innerHTML = `<thead><tr><th>Guess</th><th>Is the signal at or above it?</th><th>Bit</th></tr></thead><tbody>${r.st.slice(0, 6).map(([g, k]) => `<tr><td>${V(g, 4)}</td><td>${k ? 'yes, keep it' : 'no, drop it'}</td><td>${+k}</td></tr>`).join('')}</tbody>${r.st.length > 6 ? `<tfoot><tr><td colspan="3">and ${r.st.length - 6} finer guesses</td></tr></tfoot>` : ''}`; };
      Vi.bind(root, draw); N.bind(root, draw);
      return { draw, frame() { const n = r.st.length, [g, w, h] = fit($('.bcv')); plot(g, w, h, { x: [0, n], y: [0, 5], xl: 'one guess per clock tick', xt0: 'first guess', xt1: 'last', yu: 'V', lines: [{ f: () => Vi.value, color: BLUE, dash: [6, 4] }, { pts: r.st.flatMap(([v], i) => [[i, v], [i + 1, v]]), color: ACC, width: 3 }] }); }, state: () => ({ volts: Vi.value, bits: N.value, code: run().code }) };
    });
  },

  device() {
    const Q = [
      ['The charger brick turns 120 V AC into bumps that never go negative.', 'Bridge rectifier', ['Voltage divider', 'Comparator']],
      ['The battery sits near 4 V. The processor wants about 1 V, with little heat.', 'Buck converter', ['Linear regulator', 'Bridge rectifier']],
      ['Something has to give the whole phone a steady beat.', 'Crystal oscillator', ['H-bridge', 'Flyback diode']],
      ['The microphone gives a few thousandths of a volt. It must be made bigger, without distortion.', 'Amplifier with negative feedback', ['Comparator', 'Half adder']],
      ['The amplified voice has to become numbers.', 'Analog-to-digital converter', ['PWM', 'Voltage divider']],
      ['Two numbers must be added together, billions of times a second.', 'Adders made of logic gates', ['Op-amps', 'Ring oscillators']],
      ['The processor needs a bit back in under a billionth of a second.', 'SRAM cell', ['555 timer', 'Flash memory']],
      ['The screen must dim at night without wasting battery.', 'PWM', ['A big series resistor', 'Flip-flop']],
      ['The phone buzzes: a motor must be pushed one way, then the other.', 'H-bridge', ['Bridge rectifier', 'Half adder']],
    ];
    const s = { i: 0, ok: 0, pick: null }; const order = Q.map(([, a, w], i) => { const o = [a, ...w]; return i % 3 === 0 ? [o[1], o[0], o[2]] : i % 3 === 1 ? o : [o[2], o[1], o[0]]; });
    return demo(`<p class="bq bnum"></p><p class="bjob" style="font-weight:600;margin:0 0 8px"></p><div class="opts bopts"></div>${SAY}<div class="bbtns"><button type="button" class="btn bnj" hidden>Next job</button></div>`, (root, $) => {
      const draw = () => {
        if (s.i >= Q.length) { $('.bnum').textContent = ''; $('.bjob').textContent = 'That is a whole phone.'; $('.bopts').innerHTML = ''; $('.csay').innerHTML = say('good', `${s.ok} of ${Q.length} right on the first try.`, 'Every one of those jobs is done by a circuit you have now seen working.'); $('.bnj').textContent = 'Go again'; $('.bnj').hidden = false; return; }
        const [job, ans] = Q[s.i]; $('.bnum').textContent = `Job ${s.i + 1} of ${Q.length}: which circuit does it?`; $('.bjob').textContent = job; $('.bopts').innerHTML = order[s.i].map((o) => `<button type="button" class="opt ${s.pick === null ? '' : o === ans && s.done ? 'right' : o === s.pick ? 'wrong' : ''}" data-o="${o}">${o}</button>`).join('');
        $('.csay').innerHTML = s.pick === null ? 'Pick one.' : s.done ? say('good', 'Right.', `${ans}.`) : 'Not that one. What does the job need: to steer, to smooth, to time, to enlarge, to decide or to remember?'; $('.bnj').hidden = !s.done; $('.bnj').textContent = s.i === Q.length - 1 ? 'Finish' : 'Next job';
      };
      root.addEventListener('click', (e) => { const o = e.target.dataset.o; if (o && !s.done) { if (o === Q[s.i][1]) { s.done = true; if (s.pick === null) s.ok++; } s.pick = o; } else if (e.target.closest('.bnj')) { if (s.i >= Q.length) { s.i = 0; s.ok = 0; } else s.i++; s.pick = null; s.done = false; } else return; draw(); });
      return { draw, state: () => ({ job: Q[s.i]?.[0], firstTryScore: s.ok }) };
    });
  },
};

export const makeDemo = (kind) => (DEMOS[kind] || OSC_DEMOS[kind])();
