// Demos for the oscillator pages. Unlike the other pages in this track, these run on
// the real solver (ngspice), so "does it oscillate?" is worked out, not assumed.
import { slider, seg, bindSeg, readout, fit, plot, legend, fmt, ACC, BLUE } from '../basics/demos.js';
import { run } from '../sim/engine.js';
import * as O from '../sim/oscillators.js';
import { drawing } from './osc-figures.js';

const Om = (r) => fmt(r, 'Ω'), F = (c) => (c < 1e-9 ? `${+(c * 1e12).toPrecision(3)} pF` : fmt(c, 'F')), H = (l) => fmt(l, 'H'), HZ = (f) => fmt(f, 'Hz'), V = (v) => fmt(v, 'V');
const say = (cls, head, text) => `<b class="${cls}">${head}</b> ${text}`;
const RD = '<div class="brds"></div>', SAY = '<p class="csay" aria-live="polite"></p>';

// Squeeze a long trace into at most two points per screen column, keeping its highs and lows.
function squeeze(time, v, from = 0, to = time.at(-1), n = 700) {
  const lo = Array(n).fill(null), hi = Array(n).fill(null), out = [];
  for (let k = 0; k < v.length; k++) {
    if (time[k] < from || time[k] > to) continue;
    const i = Math.min(n - 1, Math.floor((time[k] - from) / (to - from) * n));
    if (!lo[i] || v[k] < lo[i][1]) lo[i] = [time[k], v[k]];
    if (!hi[i] || v[k] > hi[i][1]) hi[i] = [time[k], v[k]];
  }
  for (let i = 0; i < n; i++) if (lo[i]) out.push(...(lo[i][0] <= hi[i][0] ? [lo[i], hi[i]] : [hi[i], lo[i]]));
  return out;
}

// Solves a circuit whenever asked, keeps only the newest answer, and draws two views of
// it: the whole run from switch-on, and the last few cycles.
// show(result) gets { circuit, m, r }, where m is the swing and frequency at the end.
function bench(root, { circuit, show, traces, y, cycles = 4 }) {
  const $ = (q) => root.querySelector(q), s = { n: 0, res: null, dirty: true, w: 0, timer: 0 };
  const solve = async () => {
    const n = ++s.n, c = circuit();
    if (!s.res) $('.csay').textContent = 'Starting the circuit solver. The first run can take a few seconds…';
    try {
      const r = await run(c.netlist);
      if (n !== s.n || !root.isConnected) return;
      s.res = { circuit: c, r, m: O.measure(r.time, r.v[c.node]) };
      s.dirty = true; show(s.res);
    } catch {
      if (n !== s.n || !root.isConnected) return;
      s.res = null; $('.brds').innerHTML = ''; $('.csay').innerHTML = say('bad', 'The circuit solver could not run.', 'Move a slider or reload the page to try again. The rest of the page works without it.');
    }
  };
  return {
    solve() { clearTimeout(s.timer); s.timer = setTimeout(solve, s.res ? 60 : 0); },
    get res() { return s.res; },
    frame() {
      const cv = root.querySelectorAll('.osccv');
      if (!s.res || (!s.dirty && cv[0].clientWidth === s.w)) return;
      s.dirty = false; s.w = cv[0].clientWidth;
      const { r, circuit: c } = s.res, end = r.time.at(-1), yy = y(s.res), tr = traces ? traces(s.res) : [[c.node, ACC]];
      const view = (el, from, xl, width) => { const [g, w, h] = fit(el); g.lineJoin = 'round'; plot(g, w, h, { x: [from, end], y: yy, xl, yu: 'V', lines: tr.map(([k, color]) => ({ pts: squeeze(r.time, r.v[k], from), color, width })) }); };
      if (cv.length > 1) view(cv[0], 0, `from switch-on (${fmt(end, 's')} in all)`, 1.5);
      const span = Math.min(end, cycles / c.f); view(cv[cv.length - 1], end - span, span < end ? `the last ${fmt(span, 's')}, close up` : `from switch-on (${fmt(end, 's')} in all)`, 2.5);
    },
  };
}
const TWO = '<canvas class="bcv short osccv"></canvas><canvas class="bcv osccv"></canvas>';
const alive = (m) => m.swing > 0.05;

const mk = (html, setup) => ({ html, mount(root) { const d = setup(root, (q) => root.querySelector(q)); return { frame: () => d.frame(), state: d.state }; } });

export const OSC_DEMOS = {
  osc() {
    const G = slider('Push, as a share of what the loop loses', [0, 0.5, 0.8, 0.9, 1, 1.1, 1.2, 1.5, 2], 0, (g) => `${Math.round(g * 100)} %`), s = { flip: false };
    return mk(`${seg('fl', [['in', 'Push in step'], ['out', 'Push upside down']], 'in')}${TWO}${G.html}${RD}${SAY}`, (root, $) => {
      const b = bench(root, { circuit: () => O.loop({ gain: G.value, flip: s.flip }), y: ({ r }) => { const top = r.v.tank.reduce((a, v) => Math.max(a, Math.abs(v)), 0), k = [1.2, 3, 6, 10].find((x) => x >= top) || 10; return [-k, k]; }, show({ m }) {
        const g = G.value;
        const kind = s.flip && g > 0 ? 'fight' : g < 1 ? 'fade' : g === 1 ? 'edge' : 'grow';
        $('.brds').innerHTML = readout([['Swing at the end', m.swing < 0.01 ? 'none left' : V(m.swing), kind === 'grow' ? 'good' : 'warn'], ['Frequency set by L and C', HZ(1591.5)], ['The loop', { fight: 'fights itself', fade: 'fades out', edge: 'balances on the edge', grow: 'keeps itself going' }[kind], kind === 'grow' ? 'good' : 'warn']]);
        $('.csay').innerHTML = { fight: say('warn', 'Upside down.', 'Each push works against the swing, so it dies faster than with no push at all. This is negative feedback.'), fade: g ? say('warn', 'Not enough.', 'The push replaces only part of the loss, so each swing is a little smaller than the last.') : 'No push at all. The tank rings once, like a struck bell, and fades as its resistance turns the energy into heat.', edge: say('warn', 'Exactly even.', 'The push matches the loss, so the swing barely changes. No real circuit can hold this balance by luck: the smallest drift makes it fade or grow.'), grow: say('good', 'It runs.', 'Each trip around the loop adds a bit more than was lost. The swing grows until the amplifier runs out of room, and there it stays.') }[kind];
      } });
      G.bind(root, b.solve); bindSeg(root, 'fl', (v) => { s.flip = v === 'out'; b.solve(); }); b.solve();
      return { frame: b.frame, state: () => ({ pushPercent: G.value * 100, upsideDown: s.flip, swing: b.res?.m.swing }) };
    });
  },

  relax() {
    const Rs = slider('R', [1e3, 2.2e3, 4.7e3, 10e3, 22e3, 47e3, 100e3, 220e3, 470e3, 1e6], 6, Om), Cs = slider('C', [1e-9, 10e-9, 100e-9, 1e-6, 10e-6], 3, F);
    return mk(`<canvas class="bcv osccv"></canvas>${legend([[ACC, 'capacitor (the chip\'s input)'], [BLUE, 'output']])}${Rs.html}${Cs.html}${RD}${SAY}`, (root, $) => {
      const b = bench(root, { circuit: () => O.relax({ r: Rs.value, c: Cs.value }), cycles: 4, y: () => [0, 5.4], traces: () => [['in', ACC], ['out', BLUE]], show({ m, circuit: c }) {
        $('.brds').innerHTML = readout([['Frequency, from the solver', HZ(m.f), 'good'], ['From the formula, 1.2 ÷ (R × C)', HZ(1.2 / (Rs.value * Cs.value))], ['One full cycle', fmt(1 / c.f, 's')], ['Good for', m.f > 20000 ? 'a clock for a circuit' : m.f > 20 ? 'a tone you can hear' : m.f > 8 ? 'a flutter' : 'a flashing light']]);
        $('.csay').innerHTML = 'The capacitor climbs to 2.6 V, the output drops to 0 V, the capacitor falls to 1.6 V, and the output jumps back to 5 V. The first climb takes longer, because it starts from 0 V.';
      } });
      Rs.bind(root, b.solve); Cs.bind(root, b.solve); b.solve();
      return { frame: b.frame, state: () => ({ R: Rs.value, C: Cs.value, hertz: b.res?.m.f }) };
    });
  },

  rcsine() {
    const s = { k: 'phase', lim: false };
    const GP = slider('Rf, which sets the gain', [240e3, 270e3, 300e3, 330e3, 390e3, 470e3], 3, (r) => `${Om(r)}: gain of ${r / 10e3}`), GW = slider('Gain, set by Rf', [2.7, 2.9, 3, 3.1, 3.2, 3.5], 3, (g) => `${g}`);
    const Cs = slider('Every C', [1e-9, 2.2e-9, 4.7e-9, 10e-9, 22e-9, 47e-9, 100e-9], 3, F);
    return mk(`${seg('rk', [['phase', 'Phase shift'], ['wien', 'Wien bridge']], 'phase')}${TWO}<div class="ogp">${GP.html}</div><div class="ogw" hidden>${GW.html}<label class="check"><input type="checkbox" class="olim"> Add two diodes that ease the gain down as the wave grows</label></div>${Cs.html}${RD}${SAY}`, (root, $) => {
      const ph = () => s.k === 'phase', gain = () => (ph() ? GP.value / 10e3 : GW.value), need = () => (ph() ? 29 : 3);
      const b = bench(root, { circuit: () => (ph() ? O.phaseShift({ rf: GP.value, c: Cs.value }) : O.wien({ gain: GW.value, c: Cs.value, limiter: s.lim })), y: () => [-9, 9], show({ m, circuit: c }) {
        $('.ogp').hidden = !ph(); $('.ogw').hidden = ph();
        const g = gain(), n = need(), low = g < n, flat = m.swing > 14.5;
        $('.brds').innerHTML = readout([['Gain', `${g} (needs ${n})`, low ? 'bad' : 'good'], ['Swing at the end', m.swing < 0.05 ? 'none left' : V(m.swing)], ['Frequency, from the solver', low ? 'none' : HZ(m.f)], ['From the formula', HZ(c.f)], ['Shape', low ? 'fades away' : flat ? 'clipped at the top and bottom' : 'a clean sine wave', low ? 'bad' : flat ? 'warn' : 'good']]);
        $('.csay').innerHTML = low ? say('bad', 'Not enough gain.', `The network hands back 1 part in ${n}, so a gain of ${g} cannot make up the loss.`) : flat ? say('warn', 'Running, but clipped.', 'The wave grew until the op-amp ran out of room. The flat tops also make it run a little slower than the formula says.' + (ph() ? '' : ' Now add the diodes.')) : !ph() && s.lim && g > n ? say('good', 'A clean sine wave.', 'The diodes start to conduct as the wave grows and pull the gain back to exactly 3. The wave settles before it can clip.') : say('good', g === n ? 'Right on the edge.' : 'Growing slowly.', 'The gain only just covers the loss, so the wave takes a long time to build up.');
      } });
      [GP, GW, Cs].forEach((x) => x.bind(root, b.solve)); bindSeg(root, 'rk', (v) => { s.k = v; b.solve(); });
      $('.olim').addEventListener('change', (e) => { s.lim = e.target.checked; b.solve(); }); b.solve();
      return { frame: b.frame, state: () => ({ circuit: s.k, gain: gain(), needs: need(), C: Cs.value, diodes: s.lim, swing: b.res?.m.swing }) };
    });
  },

  lcosc() {
    const s = { k: 'col' };
    const L = slider('L', [4.7e-6, 10e-6, 22e-6, 47e-6], 1, H), C1 = slider('C1', [470e-12, 1e-9, 2.2e-9], 1, F), C2 = slider('C2', [2.2e-9, 4.7e-9, 10e-9], 1, F);
    const LT = slider('Whole coil, L1 + L2', [5e-6, 10e-6, 25e-6], 1, H), TP = slider('Tap: share of the coil that is L2', [0.1, 0.2, 0.3], 1, (t) => `${Math.round(t * 100)} %`), CH = slider('C', [470e-12, 1e-9, 2.2e-9], 1, F);
    return mk(`${seg('lk', [['col', 'Colpitts'], ['har', 'Hartley']], 'col')}${TWO}<div class="oco">${L.html}${C1.html}${C2.html}</div><div class="oha" hidden>${LT.html}${TP.html}${CH.html}</div>${RD}${SAY}`, (root, $) => {
      const col = () => s.k === 'col';
      const b = bench(root, { circuit: () => (col() ? O.colpitts({ l: L.value, c1: C1.value, c2: C2.value }) : O.hartley({ l1: LT.value * (1 - TP.value), l2: LT.value * TP.value, c: CH.value })), y: () => [0, 20], show({ m, circuit: c }) {
        $('.oco').hidden = !col(); $('.oha').hidden = col();
        const ct = C1.value * C2.value / (C1.value + C2.value);
        $('.brds').innerHTML = readout([['Frequency, from the solver', HZ(m.f), 'good'], ['From the formula', HZ(c.f)], col() ? ['C1 and C2 together', F(ct)] : ['L1 and L2 together', H(LT.value)], ['Collector swings', `${V(m.lo)} to ${V(m.hi)}`], ['Fed back to the emitter', col() ? `about 1 part in ${+((C1.value + C2.value) / C1.value).toPrecision(2)}` : `about 1 part in ${+(1 / TP.value).toPrecision(2)}`]]);
        $('.csay').innerHTML = say('good', 'It runs.', `The collector rises well above the 9 V supply. That is no mistake: the coil keeps pushing its current after the transistor lets go. ${m.f > 530e3 && m.f < 1.7e6 ? 'This frequency is inside the AM radio band.' : ''}`);
      } });
      [L, C1, C2, LT, TP, CH].forEach((x) => x.bind(root, b.solve)); bindSeg(root, 'lk', (v) => { s.k = v; b.solve(); }); b.solve();
      return { frame: b.frame, state: () => ({ circuit: col() ? 'Colpitts' : 'Hartley', hertz: b.res?.m.f }) };
    });
  },

  xosc() {
    const s = { amp: true }, CS = [8, 10, 12, 15, 18, 22, 27, 33];
    const Cs = slider('C1 and C2, each', CS, 4, (c) => `${c} pF`);
    // Watch crystal made for 12.5 pF: 3 fF motional, 1.3 pF across its leads, 3.5 pF of stray.
    const ppm = () => 3e-3 / 2 * (1 / (1.3 + Cs.value / 2 + 3.5) - 1 / (1.3 + 12.5)) * 1e6;
    return mk(`${seg('xa', [['on', 'With the amplifier'], ['off', 'Crystal and capacitors only']], 'on')}<canvas class="bcv osccv"></canvas><p class="muted">One wave is too fast to see here, so the 400 vibrations blend into a band. Its height is the strength.</p>${RD}${SAY}${Cs.html}<div class="brds oacc"></div>`, (root, $) => {
      const b = bench(root, { circuit: () => O.pierce({ fault: !s.amp }), cycles: 400, y: () => (s.amp ? [0, 5] : [-1, 1]), show({ m }) {
        $('.brds').innerHTML = readout([['Strength at the end', V(m.swing), s.amp ? 'good' : 'bad'], ['Is it a clock?', s.amp ? 'yes, it keeps going' : 'no, it dies away', s.amp ? 'good' : 'bad']]);
        $('.csay').innerHTML = (s.amp ? say('good', 'The inverter keeps it going.', 'It pushes the crystal once each vibration, and the vibration builds up until gain and loss balance.') : say('bad', 'It rings and stops.', 'This is the circuit on many charts: a crystal and two capacitors. Nothing puts energy back in.')) + ' We gave this crystal about 100 times more loss than a real one, so you can see it start and stop. A real watch crystal can take a second or so to build up.';
      } });
      const acc = () => { const p = ppm(), sec = p * 0.0864; $('.oacc').innerHTML = readout([['Load on a real watch crystal', `${Cs.value / 2 + 3.5} pF (made for 12.5 pF)`], ['Frequency error', Math.abs(p) < 0.5 ? 'none' : `${Math.abs(p).toFixed(0)} parts per million ${p > 0 ? 'fast' : 'slow'}`, Math.abs(p) < 5 ? 'good' : 'warn'], ['The watch', Math.abs(sec) < 0.05 ? 'keeps time' : `${p > 0 ? 'gains' : 'loses'} ${Math.abs(sec).toFixed(1)} seconds a day`]]); };
      Cs.bind(root, acc); bindSeg(root, 'xa', (v) => { s.amp = v === 'on'; b.solve(); }); acc(); b.solve();
      return { frame: b.frame, state: () => ({ amplifier: s.amp, loadCapsPicofarads: Cs.value, errorPpm: ppm() }) };
    });
  },

  tunnel() {
    const R1 = slider('R1, which sets the resting voltage', [27, 33, 47, 56, 68, 82, 100, 150, 220], 0, Om);
    // Where the diode rests if the coil and capacitor are ignored.
    const rest = () => { const vt = 15 / (R1.value + 10), rt = R1.value * 10 / (R1.value + 10); let lo = 0, hi = 0.6; for (let k = 0; k < 50; k++) { const v = (lo + hi) / 2; if (v + rt * O.tunnelI(v) > vt) hi = v; else lo = v; } return lo; };
    return mk(`<canvas class="bcv oiv"></canvas>${legend([[BLUE, 'the diode\'s current'], [ACC, 'where it rests']])}<canvas class="bcv osccv"></canvas>${R1.html}${RD}${SAY}`, (root, $) => {
      const b = bench(root, { circuit: () => O.tunnel({ r1: R1.value }), cycles: 5, y: () => [0, 0.5], show({ m }) {
        const v = rest(), on = alive(m); s.w = 0;
        $('.brds').innerHTML = readout([['Resting voltage', V(v)], ['On the curve it is', v < 0.065 ? 'on the way up, before the peak' : v < 0.33 ? 'on the downhill part' : 'past the valley', on ? 'good' : 'bad'], ['Swing', on ? V(m.swing) : 'none', on ? 'good' : 'bad'], ['Frequency', on ? HZ(m.f) : 'none']]);
        $('.csay').innerHTML = on ? say('good', 'It runs, with no transistor.', 'On the downhill part, more voltage means less current. That gives back what the coil loses. The formula says 5.03 MHz. The big swings spend time off the downhill part, so it runs a little slower.') : say('bad', 'Quiet.', v < 0.065 ? 'The voltage is too low. Before the peak the diode acts like an ordinary resistor and only adds loss.' : 'The voltage is too high. Past the valley the diode acts like an ordinary diode and only adds loss.');
      } });
      const s = { w: 0 };
      R1.bind(root, b.solve); b.solve();
      return {
        frame() {
          b.frame(); const cv = $('.oiv'); if (cv.clientWidth === s.w) return; s.w = cv.clientWidth;
          const [g, w, h] = fit(cv), v = rest(); plot(g, w, h, { x: [0, 0.5], y: [0, 0.006], xl: 'voltage across the diode', xt0: '0', xt1: '0.5 V', yu: 'A', marks: [{ x: 0.065, label: 'peak' }, { x: 0.33, label: 'valley' }], lines: [{ f: O.tunnelI, color: BLUE, width: 3 }], dots: [[v, O.tunnelI(v), ACC]] });
        },
        state: () => ({ R1: R1.value, restVolts: rest(), swing: b.res?.m.swing }),
      };
    });
  },

  oscfix() {
    const JOBS = [
      { k: 'relax', name: 'Relaxation', make: O.relax, y: [0, 5.4], q: 'What stops it?', opts: ['The capacitor is on the output, and the input is grounded', 'The resistor is too large', 'It needs a second capacitor on the supply'], why: 'With its input held at 0 V, the chip never sees anything change. Its output sits at 5 V forever. The capacitor belongs at the input, where the chip can watch it fill and empty.' },
      { k: 'phase', name: 'Phase shift', make: O.phaseShift, y: [-9, 9], q: 'What is missing?', opts: ['A resistor to ground after each capacitor', 'A fourth capacitor', 'A resistor in series with the output'], why: 'Three capacitors in a row act as one smaller capacitor. The delay comes from each C working against an R, so without the resistors the signal never turns around.' },
      { k: 'wien', name: 'Wien bridge', make: O.wien, y: [-9, 9], q: 'What stops it?', opts: ['The output never gets back to the + input', 'The two capacitors should be different', 'The gain should be exactly 1'], why: 'There is a gap in the feedback wire. The op-amp amplifies, but nothing it does comes back around. No loop, no oscillator.' },
      { k: 'crystal', name: 'Crystal', make: O.pierce, y: [-2.6, 5.2], q: 'What is missing?', opts: ['An amplifier, and the power to run it', 'A second crystal', 'A coil across the crystal'], why: 'A crystal is a bell, not a motor. Something has to strike it over and over.' },
      { k: 'colpitts', name: 'Colpitts', make: O.colpitts, y: [0, 20], q: 'What is wrong with the feedback?', opts: ['It goes to the base, so it comes back upside down', 'It is too strong', 'It needs a third capacitor'], why: 'From base to collector, a transistor turns the signal over. Feed a share of the collector back to the base and it opposes itself. Hold the base still and send that share to the emitter instead, and it arrives in step.' },
      { k: 'hartley', name: 'Hartley', make: O.hartley, y: [0, 20], q: 'What does this tank lack?', opts: ['A capacitor for the coils to trade energy with', 'A third coil', 'A larger transistor'], why: 'Coils alone cannot ring. It has a second problem too: the two coils run straight from the supply to ground, and to steady current a coil is just wire. That is a short circuit. The working version also moves the feedback to the emitter.' },
      { k: 'tunnel', name: 'Tunnel diode', make: O.tunnel, y: [0, 0.5], q: 'What is missing?', opts: ['A supply, and a coil and capacitor', 'A second tunnel diode', 'A larger resistor'], why: 'With no supply, the diode never reaches the downhill part of its curve. With no coil and capacitor, nothing picks a frequency.' },
    ];
    const ORDER = [[1, 0, 2], [0, 2, 1], [2, 1, 0], [1, 2, 0], [0, 1, 2], [2, 0, 1], [1, 0, 2]];
    const s = { i: 0, fixed: false, tries: 0, found: {}, clean: {} };
    return mk(`<div class="cstage">${JOBS.map((j, i) => `<button type="button" data-job="${i}" aria-pressed="${i === 0}">${j.name}</button>`).join('')}</div><div class="clive"></div><canvas class="bcv short osccv"></canvas>${RD}<p class="ofq" style="font-weight:600;margin:10px 0 6px"></p><div class="opts ofo"></div>${SAY}<div class="bbtns"><button type="button" class="btn ofn" hidden></button><button type="button" class="btn ghost ofs" hidden></button></div>`, (root, $) => {
      const J = () => JOBS[s.i];
      const b = bench(root, { circuit: () => J().make({ fault: !s.fixed }), cycles: 1e9, y: () => J().y, show({ m }) {
        const on = s.fixed && alive(m);
        $('.brds').innerHTML = readout([['Version running now', s.fixed ? 'corrected' : 'as drawn on the chart'], ['At the output', on ? `${J().k === 'crystal' ? 'a steady vibration' : `${HZ(m.f)}`}` : J().k === 'crystal' ? 'it rings, then dies away' : 'a flat line', on ? 'good' : 'bad']]);
        if (!$('.csay').dataset.k) $('.csay').textContent = 'The solver just ran the circuit above. Find out why it will not oscillate.';
      } });
      const draw = () => {
        const j = J(), done = s.found[s.i];
        root.querySelectorAll('[data-job]').forEach((x, i) => { x.setAttribute('aria-pressed', i === s.i); x.textContent = `${s.found[i] ? '✓ ' : ''}${JOBS[i].name}`; });
        $('.clive').innerHTML = drawing(j.k, !s.fixed); $('.ofq').textContent = j.q;
        $('.ofo').innerHTML = ORDER[s.i].map((o) => `<button type="button" class="opt ${done && o === 0 ? 'right' : ''}" data-o="${o}">${j.opts[o]}</button>`).join('');
        $('.csay').dataset.k = done ? '1' : ''; $('.csay').innerHTML = done ? say('good', 'Found it.', j.why) : 'Running it…';
        const next = JOBS.findIndex((_, i) => !s.found[i]);
        $('.ofn').hidden = !done; $('.ofn').textContent = next < 0 ? 'All seven found. Start again' : `Next: ${JOBS[next].name} →`;
        $('.ofs').hidden = !done; $('.ofs').textContent = s.fixed ? 'Show the chart\'s version' : 'Show the corrected version';
      };
      const go = (i) => { s.i = i; s.fixed = !!s.found[i]; s.tries = 0; draw(); b.solve(); };
      root.addEventListener('click', (e) => {
        const { job, o } = e.target.dataset;
        if (job !== undefined) go(+job);
        else if (o !== undefined && !s.found[s.i]) {
          if (o === '0') { s.found[s.i] = true; s.clean[s.i] = s.tries === 0; s.fixed = true; draw(); b.solve(); }
          else { s.tries++; e.target.classList.add('wrong'); $('.csay').dataset.k = '1'; $('.csay').innerHTML = say('bad', 'Not that.', 'Check in order: is there power? An amplifier? A timing part? A way back that arrives in step?'); }
        } else if (e.target.closest('.ofn')) { const n = JOBS.findIndex((_, i) => !s.found[i]); if (n < 0) { s.found = {}; go(0); } else go(n); }
        else if (e.target.closest('.ofs')) { s.fixed = !s.fixed; draw(); b.solve(); }
      });
      draw(); b.solve();
      return { frame: b.frame, state: () => ({ circuit: J().name, version: s.fixed ? 'corrected' : 'as drawn, with a mistake', found: Object.keys(s.found).length }) };
    });
  },
};
