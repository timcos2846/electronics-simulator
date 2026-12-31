// Live "try it" demos for the basics pages. Each uses the textbook equation
// for its part (Ohm's law, RC and RL exponentials, the Shockley diode
// equation, the Koren 12AX7 model the tube bench uses), solved instantly in
// the page so the sliders respond as you drag.

import { BANDS, resistorBody } from './figures.js';
import { breadboardDemo } from './breadboard.js';
import { relayDemo } from './relay.js';
import { meterDemo, solderDemo } from './real.js';

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const E12 = [1, 1.2, 1.5, 1.8, 2.2, 2.7, 3.3, 3.9, 4.7, 5.6, 6.8, 8.2];
const decades = (lo, hi) => { const out = []; for (let d = lo; d <= hi; d *= 10) for (const m of E12) out.push(+(m * d).toPrecision(3)); return out; };
const R_LIST = decades(10, 100000).filter((r) => r <= 100000);

export const fmt = (v, unit, digits = 3) => {
  if (!isFinite(v)) return '∞ ' + unit;
  const a = Math.abs(v);
  const [k, p] = a === 0 ? [1, ''] : a >= 1e6 ? [1e-6, 'M'] : a >= 1e3 ? [1e-3, 'k'] : a >= 1 ? [1, ''] : a >= 1e-3 ? [1e3, 'm'] : a >= 1e-6 ? [1e6, 'µ'] : [1e9, 'n'];
  return `${+(v * k).toPrecision(digits)} ${p}${unit}`;
};
const fR = (r) => fmt(r, 'Ω'), fC = (c) => fmt(c, 'F'), fL = (l) => fmt(l, 'H');

// ---------- small UI builders ----------
let uid = 0;
function slider(label, list, idx, show) {
  const id = 'bs' + uid++;
  return {
    id, list, idx, show,
    html: `<div class="bsl"><label for="${id}"><span>${label}</span> <b id="${id}v">${esc(show(list[idx]))}</b></label><input id="${id}" type="range" min="0" max="${list.length - 1}" step="1" value="${idx}"></div>`,
    get value() { return list[this.idx]; },
    bind(root, on) { const el = root.querySelector('#' + id); el.addEventListener('input', () => { this.idx = +el.value; root.querySelector('#' + id + 'v').textContent = show(this.value); on(); }); },
  };
}
const range = (a, b, step) => { const o = []; for (let v = a; v <= b + 1e-9; v += step) o.push(+v.toFixed(6)); return o; };
function seg(name, opts, sel) {
  return `<div class="bseg" role="radiogroup" aria-label="${esc(name)}">${opts.map(([v, l]) => `<button type="button" role="radio" data-${name}="${v}" aria-checked="${v === sel}">${esc(l)}</button>`).join('')}</div>`;
}
function bindSeg(root, name, on) {
  root.querySelectorAll(`[data-${name}]`).forEach((b) => b.addEventListener('click', () => {
    root.querySelectorAll(`[data-${name}]`).forEach((x) => x.setAttribute('aria-checked', x === b));
    on(b.dataset[name]);
  }));
}
const readout = (pairs) => pairs.map(([k, v, cls = '']) => `<div class="brd ${cls}"><span>${k}</span><b>${v}</b></div>`).join('');

// ---------- canvas helpers ----------
function fit(cv) {
  const dpr = Math.min(devicePixelRatio || 1, 2), w = cv.clientWidth, h = cv.clientHeight;
  if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
  const g = cv.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, w, h);
  return [g, w, h];
}
const INK = '#e6efe9', MUTE = '#9db3aa', LINE = '#28403a', ACC = '#ffb347', GOOD = '#6fd39a', BAD = '#ff7b6b', BLUE = '#7fb2ff';

// Draw axes and lines. o: {x:[a,b], y:[a,b], xl, yl, lines:[{f(x)|pts, color, dash}], dots:[[x,y,color]], marks:[{x|y, label}]}
function plot(g, W, H, o, box = [44, 10, W - 12, H - 30]) {
  const [L, T, R, B] = box;
  const X = (x) => L + (x - o.x[0]) / (o.x[1] - o.x[0]) * (R - L);
  const Y = (y) => B - (y - o.y[0]) / (o.y[1] - o.y[0]) * (B - T);
  g.strokeStyle = LINE; g.lineWidth = 1; g.strokeRect(L, T, R - L, B - T);
  g.fillStyle = MUTE; g.font = '11px Archivo, sans-serif';
  g.textAlign = 'center'; g.fillText(o.xl, (L + R) / 2, H - 6);
  g.textAlign = 'right'; g.fillText(o.yt ?? fmt(o.y[1], o.yu || ''), L - 4, T + 9); g.fillText(o.yb ?? fmt(o.y[0], o.yu || ''), L - 4, B);
  g.textAlign = 'left'; g.fillText(o.xt0 ?? '', L, B + 13); g.textAlign = 'right'; g.fillText(o.xt1 ?? '', R, B + 13);
  if (o.y[0] < 0 && o.y[1] > 0) { g.strokeStyle = LINE; g.beginPath(); g.moveTo(L, Y(0)); g.lineTo(R, Y(0)); g.stroke(); }
  if (o.x[0] < 0 && o.x[1] > 0) { g.strokeStyle = LINE; g.beginPath(); g.moveTo(X(0), T); g.lineTo(X(0), B); g.stroke(); }
  for (const m of o.marks || []) {
    g.setLineDash([4, 4]); g.strokeStyle = MUTE; g.beginPath();
    if (m.y !== undefined) { g.moveTo(L, Y(m.y)); g.lineTo(R, Y(m.y)); } else { g.moveTo(X(m.x), T); g.lineTo(X(m.x), B); }
    g.stroke(); g.setLineDash([]); g.fillStyle = MUTE; g.textAlign = 'left';
    if (m.y !== undefined) g.fillText(m.label, L + 4, Y(m.y) - 4); else g.fillText(m.label, X(m.x) + 4, T + 12);
  }
  g.save(); g.beginPath(); g.rect(L, T - 2, R - L, B - T + 4); g.clip();
  for (const ln of o.lines || []) {
    g.strokeStyle = ln.color; g.lineWidth = ln.width || 2; g.setLineDash(ln.dash || []); g.beginPath();
    const pts = ln.pts || Array.from({ length: 241 }, (_, i) => { const x = o.x[0] + (o.x[1] - o.x[0]) * i / 240; return [x, ln.f(x)]; });
    pts.forEach(([x, y], i) => (i ? g.lineTo(X(x), Y(y)) : g.moveTo(X(x), Y(y))));
    g.stroke(); g.setLineDash([]);
  }
  for (const [x, y, c] of o.dots || []) { g.fillStyle = c; g.beginPath(); g.arc(X(x), Y(y), 6, 0, 7); g.fill(); g.strokeStyle = '#0f1916'; g.lineWidth = 2; g.stroke(); }
  g.restore();
  return { X, Y };
}
function legend(items) { return `<p class="blg">${items.map(([c, l]) => `<i style="background:${c}"></i>${esc(l)}`).join('')}</p>`; }

// Animated current loop: battery on the left, load on top, meters below.
function drawLoop(g, W, H, t, s) {
  const L = 50, R = W - 40, T = 34, B = H - 34;
  const path = [[L, B], [L, T], [R, T], [R, B], [L, B]];
  g.strokeStyle = s.closed ? '#c87533' : '#5b4a3a'; g.lineWidth = 4; g.beginPath();
  path.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke();
  // charge dots: speed follows current
  const per = 2 * (R - L) + 2 * (B - T);
  s.phase = (s.phase + Math.min(3, Math.sqrt(s.I / 0.05)) * 0.9) % 30;
  if (s.I > 1e-6) {
    g.fillStyle = ACC;
    for (let d = s.phase; d < per; d += 30) {
      // conventional current: + (top of battery) -> load -> back to -
      let p = d, x, y;
      if (p < B - T) { x = L; y = B - p; } else if ((p -= B - T) < R - L) { x = L + p; y = T; } else if ((p -= R - L) < B - T) { x = R; y = T + p; } else { p -= B - T; x = R - p; y = B; }
      g.beginPath(); g.arc(x, y, 3, 0, 7); g.fill();
    }
  }
  // battery
  const by = (T + B) / 2;
  g.fillStyle = '#14201d'; g.fillRect(L - 18, by - 22, 36, 44);
  g.strokeStyle = INK; g.lineWidth = 3; g.beginPath(); g.moveTo(L - 16, by - 8); g.lineTo(L + 16, by - 8); g.stroke();
  g.lineWidth = 5; g.beginPath(); g.moveTo(L - 9, by + 6); g.lineTo(L + 9, by + 6); g.stroke();
  g.fillStyle = INK; g.font = '600 13px Archivo, sans-serif'; g.textAlign = 'left'; g.fillText(fmt(s.V, 'V'), L + 22, by + 4);
  g.fillStyle = MUTE; g.font = '11px Archivo'; g.fillText('+', L + 22, by - 10);
  // load on top
  const cx = (L + R) / 2;
  g.fillStyle = '#14201d'; g.fillRect(cx - 50, T - 18, 100, 36);
  if (s.load === 'bulb') {
    const b = Math.min(1, s.P / 3);
    if (b > 0.01) { const gr = g.createRadialGradient(cx, T, 2, cx, T, 60); gr.addColorStop(0, `rgba(255,220,120,${0.9 * b})`); gr.addColorStop(1, 'rgba(255,200,80,0)'); g.fillStyle = gr; g.beginPath(); g.arc(cx, T, 60, 0, 7); g.fill(); }
    g.strokeStyle = INK; g.lineWidth = 2.5; g.beginPath(); g.arc(cx, T, 16, 0, 7); g.stroke();
    g.beginPath(); g.moveTo(cx - 11, T - 11); g.lineTo(cx + 11, T + 11); g.moveTo(cx + 11, T - 11); g.lineTo(cx - 11, T + 11); g.stroke();
    g.fillStyle = MUTE; g.textAlign = 'center'; g.font = '11px Archivo'; g.fillText(`bulb ${fR(s.R)}`, cx, T + 34);
  } else {
    const heat = Math.min(1.6, s.P / 0.25);
    const col = heat < 0.5 ? '#d9c39a' : heat < 1 ? '#d89a5a' : heat < 1.6 ? '#d8552a' : '#ff3a1a';
    if (heat > 0.6) { const gr = g.createRadialGradient(cx, T, 4, cx, T, 70); gr.addColorStop(0, `rgba(255,80,30,${Math.min(0.7, (heat - 0.6) * 0.7)})`); gr.addColorStop(1, 'rgba(255,80,30,0)'); g.fillStyle = gr; g.beginPath(); g.arc(cx, T, 70, 0, 7); g.fill(); }
    g.fillStyle = col; g.beginPath(); g.roundRect(cx - 34, T - 11, 68, 22, 9); g.fill();
    if (s.P > 0.5) for (let i = 0; i < 4; i++) { const k = ((t / 1400 + i / 4) % 1); g.fillStyle = `rgba(200,200,200,${0.5 * (1 - k)})`; g.beginPath(); g.arc(cx - 20 + i * 13 + Math.sin(t / 300 + i) * 5, T - 16 - k * 40, 6 + k * 8, 0, 7); g.fill(); }
    g.fillStyle = MUTE; g.textAlign = 'center'; g.font = '11px Archivo'; g.fillText(`${fR(s.R)}, ¼ W`, cx, T + 30);
  }
  // switch on the right
  if (s.hasSwitch) {
    const sy = (T + B) / 2; g.fillStyle = '#14201d'; g.fillRect(R - 8, sy - 22, 16, 44);
    g.strokeStyle = INK; g.lineWidth = 3; g.beginPath(); g.moveTo(R, sy + 16); g.lineTo(s.closed ? R : R + 18, sy - 16); g.stroke();
    g.fillStyle = INK; g.beginPath(); g.arc(R, sy + 16, 3, 0, 7); g.arc(R, sy - 16, 3, 0, 7); g.fill();
    g.fillStyle = MUTE; g.textAlign = 'right'; g.font = '11px Archivo'; g.fillText(s.closed ? 'switch closed' : 'switch open', R - 12, sy + 4);
  }
  // meters
  const meter = (x, y, txt) => { g.fillStyle = '#1c1f1b'; g.strokeStyle = '#e0a526'; g.lineWidth = 2; g.beginPath(); g.roundRect(x - 44, y - 14, 88, 28, 6); g.fill(); g.stroke(); g.fillStyle = '#e6efe9'; g.textAlign = 'center'; g.font = '700 13px Archivo'; g.fillText(txt, x, y + 5); };
  meter(L + (R - L) * 0.33, B, fmt(s.meterI ?? s.I, 'A'));
  if (s.two) meter(L + (R - L) * 0.72, B, fmt(s.I, 'A'));

}

// ---------- the demos ----------
const DEMOS = {
  breadboard: breadboardDemo,
  loop(cfg) {
    const s = { V: 6, R: 30, load: cfg.load, closed: true, hasSwitch: cfg.vary.includes('switch'), two: cfg.show.includes('I2'), phase: 0, I: 0, P: 0 };
    const cells = cfg.vary.includes('cells') ? slider('Cells in series', range(1, 8, 1), 3, (n) => `${n} × 1.5 V = ${n * 1.5} V`) : null;
    const vs = cfg.vary.includes('V') ? slider('Battery voltage', range(0, 12, 0.5), cfg.load === 'resistor' ? 10 : 12, (v) => fmt(v, 'V')) : null;
    const rs = cfg.vary.includes('R') ? slider('Resistance', R_LIST, R_LIST.indexOf(470), fR) : null;
    const sl = [cells, vs, rs].filter(Boolean);
    return {
      html: `<canvas class="bcv"></canvas>${sl.map((x) => x.html).join('')}${s.hasSwitch ? `<button type="button" class="btn ghost bsw">Open the switch</button>` : ''}<div class="brds"></div>`,
      mount(root) {
        const cv = root.querySelector('.bcv'), out = root.querySelector('.brds');
        const calc = () => {
          s.V = cells ? cells.value * 1.5 : vs ? vs.value : 9; if (rs) s.R = rs.value;
          s.I = s.closed && s.V > 0 ? s.V / s.R : 0; s.P = s.I * s.I * s.R;
          const rows = [['Voltage (E)', fmt(s.V, 'V')], ['Current (I)', fmt(s.I, 'A')]];
          if (cfg.show.includes('P')) rows.push(['Power (P = E × I)', fmt(s.P, 'W'), s.P > 0.25 ? 'bad' : s.P > 0.125 ? 'warn' : 'good']);
          if (cfg.load === 'resistor') rows.push(['Rating', s.P > 0.5 ? 'Smoking! Way over ¼ W' : s.P > 0.25 ? 'Over ¼ W: too hot' : s.P > 0.125 ? 'Warm: under half the rating is safer' : 'Cool and safe', s.P > 0.25 ? 'bad' : s.P > 0.125 ? 'warn' : 'good']);
          else rows.push(['Bulb power', fmt(s.P, 'W')]);
          out.innerHTML = readout(rows);
        };
        sl.forEach((x) => x.bind(root, calc));
        root.querySelector('.bsw')?.addEventListener('click', (e) => { s.closed = !s.closed; e.target.textContent = s.closed ? 'Open the switch' : 'Close the switch'; calc(); });
        calc();
        return { frame: (t) => { const [g, W, H] = fit(cv); drawLoop(g, W, H, t, s); }, state: () => ({ volts: s.V, ohms: s.R, amps: s.I, watts: s.P, switchClosed: s.closed }) };
      },
    };
  },

  acdc() {
    const s = { mode: 'dc9', V: 9, R: 30, I: 0, P: 0, load: 'bulb', closed: true, phase: 0 };
    const F = slider('Frequency (slowed down to watch)', [0.25, 0.5, 1, 2], 1, (f) => `${f} Hz on screen`);
    const PK = 120 * Math.SQRT2;
    return {
      html: `${seg('src', [['dc9', '9 V battery (DC)'], ['dc120', '120 V DC'], ['ac', '120 V AC outlet']], 'dc9')}<canvas class="bcv"></canvas><canvas class="bcv"></canvas><div class="blgw"></div><div class="bac" hidden>${F.html}</div><div class="brds"></div>`,
      mount(root) {
        const [cv, cv2] = root.querySelectorAll('.bcv'), out = root.querySelector('.brds');
        const calc = () => {
          const ac = s.mode === 'ac';
          root.querySelector('.bac').hidden = !ac;
          root.querySelector('.blgw').innerHTML = s.mode === 'dc9' ? legend([[ACC, 'voltage over time']]) : legend([[ac ? BLUE : ACC, 'voltage over time'], [MUTE, 'dashed: peak ±170 V and RMS 120 V']]);
          out.innerHTML = ac ? readout([['RMS (the label)', '120 V'], ['Peak', '120 × 1.414 ≈ 170 V'], ['Peak-to-peak', '≈ 339 V'], ['Real frequency', '60 Hz, period 16.7 ms'], ['Bulb (400 Ω)', '36 W, same as 120 V DC', 'good'], ['Direction', 'Reverses every half cycle', 'warn']])
            : s.mode === 'dc120' ? readout([['Voltage', '120 V, steady'], ['Bulb (400 Ω)', '120² ÷ 400 = 36 W', 'good'], ['Compare', 'Switch to AC: same brightness']])
            : readout([['Voltage', '9 V, steady'], ['Frequency', '0 Hz: it never reverses'], ['Direction', 'One way, + to −', 'good']]);
        };
        bindSeg(root, 'src', (v) => { s.mode = v; calc(); });
        F.bind(root, calc); calc();
        return {
          frame(t) {
            const ts = t / 1000, ac = s.mode === 'ac';
            const vNow = (x) => (ac ? PK * Math.sin(2 * Math.PI * F.value * x) : s.mode === 'dc120' ? 120 : 9);
            const v = vNow(ts);
            s.R = s.mode === 'dc9' ? 30 : 400;
            const vEff = s.mode === 'dc9' ? 9 : 120; // a filament's heat follows RMS
            s.I = Math.abs(v) / s.R; s.P = (vEff * vEff / s.R) * (s.mode === 'dc9' ? 1 : 3 / 36);
            const before = s.phase;
            let [g, W, H] = fit(cv);
            drawLoop(g, W, H, t, { ...s, V: v, meterI: v / s.R, phase: before });
            s.phase = (before + (ac ? Math.sign(v) * Math.min(3, Math.abs(v) / 60) * 1.2 : 1.6) + 30) % 30;
            [g, W, H] = fit(cv2);
            const ym = s.mode === 'dc9' ? 12 : 190;
            const marks = s.mode === 'dc9' ? [] : [{ y: PK, label: 'peak 170 V' }, { y: 120, label: 'RMS 120 V' }, { y: -PK, label: '−170 V' }];
            plot(g, W, H, { x: [ts - 4, ts], y: [-ym, ym], xl: 'time (last 4 s)', yt: `+${ym} V`, yb: `−${ym} V`, marks, lines: [{ f: vNow, color: ac ? BLUE : ACC, width: 3 }], dots: [[ts, v, INK]] }, [52, 8, W - 12, H - 24]);
          },
          state: () => ({ source: s.mode === 'ac' ? '120 V RMS AC, 170 V peak, 60 Hz' : s.mode === 'dc120' ? '120 V DC' : '9 V DC' }),
        };
      },
    };
  },

  series() {
    const R1 = slider('R<sub>1</sub>', R_LIST.filter((r) => r >= 100 && r <= 10000), 12, fR);
    const R2 = slider('R<sub>2</sub>', R_LIST.filter((r) => r >= 100 && r <= 10000), 12, fR);
    const s = { par: false }, V = 9;
    return {
      html: `${seg('how', [['s', 'Series'], ['p', 'Parallel']], 's')}<canvas class="bcv"></canvas>${R1.html}${R2.html}<div class="brds"></div>`,
      mount(root) {
        const cv = root.querySelector('.bcv'), out = root.querySelector('.brds');
        const vals = () => {
          const a = R1.value, b = R2.value;
          if (!s.par) { const rt = a + b, i = V / rt; return { rt, i, v1: i * a, v2: i * b, i1: i, i2: i }; }
          const rt = a * b / (a + b); return { rt, i: V / rt, v1: V, v2: V, i1: V / a, i2: V / b };
        };
        const calc = () => {
          const o = vals();
          out.innerHTML = readout([['Total resistance', `${s.par ? `(${fR(R1.value)} × ${fR(R2.value)}) ÷ (${fR(R1.value)} + ${fR(R2.value)})` : `${fR(R1.value)} + ${fR(R2.value)}`} = ${fR(o.rt)}`], ['Total current', fmt(o.i, 'A')], ['R1', `${fmt(o.v1, 'V')}, ${fmt(o.i1, 'A')}`], ['R2', `${fmt(o.v2, 'V')}, ${fmt(o.i2, 'A')}`], ['Rule', s.par ? 'Same voltage, currents add' : 'Same current, voltages add to 9 V', 'good']]);
        };
        bindSeg(root, 'how', (v) => { s.par = v === 'p'; calc(); });
        R1.bind(root, calc); R2.bind(root, calc); calc();
        return {
          frame(t) {
            const [g, W, H] = fit(cv), o = vals(), L = 50, R = W - 40, T = 30, B = H - 24, cx = (L + R) / 2;
            g.strokeStyle = '#c87533'; g.lineWidth = 4; g.lineCap = 'round';
            const line = (pts) => { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); };
            const res = (x, y, label, v, i) => { g.fillStyle = '#d9c39a'; g.beginPath(); g.roundRect(x - 26, y - 9, 52, 18, 8); g.fill(); g.fillStyle = INK; g.font = '600 12px Archivo'; g.textAlign = 'center'; g.fillText(label, x, y - 14); g.fillStyle = MUTE; g.font = '11px Archivo'; g.fillText(`${fmt(v, 'V')} · ${fmt(i, 'A')}`, x, y + 24); };
            const dots = (pts, i) => { const len = pts.slice(1).reduce((a, p, k) => a + Math.hypot(p[0] - pts[k][0], p[1] - pts[k][1]), 0); const off = ((t / 1000) * Math.min(120, 6000 * i)) % 24; g.fillStyle = ACC; for (let d = off; d < len; d += 24) { let rem = d; for (let k = 1; k < pts.length; k++) { const sl = Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1]); if (rem <= sl) { const f = rem / sl; g.beginPath(); g.arc(pts[k - 1][0] + (pts[k][0] - pts[k - 1][0]) * f, pts[k - 1][1] + (pts[k][1] - pts[k - 1][1]) * f, 3, 0, 7); g.fill(); break; } rem -= sl; } } };
            if (!s.par) {
              const p = [[L, B], [L, T], [R, T], [R, B], [L, B]]; line(p); dots(p, o.i);
              res(L + (R - L) * 0.33, T, 'R1', o.v1, o.i1); res(L + (R - L) * 0.67, T, 'R2', o.v2, o.i2);
            } else {
              const y1 = T, y2 = (T + B) / 2 + 4, xa = cx - 70, xb = cx + 70;
              const p0 = [[L, B], [L, y1], [xa, y1]], pa = [[xa, y1], [xb, y1]], pb = [[xa, y1], [xa, y2], [xb, y2], [xb, y1]], p1 = [[xb, y1], [R, y1], [R, B], [L, B]];
              [p0, pa, pb, p1].forEach(line); dots(p0, o.i); dots(pa, o.i1); dots(pb, o.i2); dots(p1, o.i);
              res(cx, y1, 'R1', o.v1, o.i1); res(cx, y2, 'R2', o.v2, o.i2);
            }
            const by = (T + B) / 2; g.fillStyle = '#0f1916'; g.fillRect(L - 18, by - 18, 36, 36); g.strokeStyle = INK; g.lineWidth = 3; g.beginPath(); g.moveTo(L - 16, by - 6); g.lineTo(L + 16, by - 6); g.stroke(); g.lineWidth = 5; g.beginPath(); g.moveTo(L - 9, by + 6); g.lineTo(L + 9, by + 6); g.stroke();
            g.fillStyle = INK; g.font = '600 12px Archivo'; g.textAlign = 'left'; g.fillText('9 V', L + 22, by + 4);
          },
          state: () => ({ arrangement: s.par ? 'parallel' : 'series', R1: R1.value, R2: R2.value, ...vals() }),
        };
      },
    };
  },

  ohm() {
    let solve = 'I';
    const E = slider('Voltage E', range(0.5, 24, 0.5), 17, (v) => fmt(v, 'V'));
    const R = slider('Resistance R', R_LIST, R_LIST.indexOf(470), fR);
    const I = slider('Current I', [0.001, 0.002, 0.005, 0.01, 0.015, 0.02, 0.03, 0.05, 0.1, 0.2, 0.5, 1], 3, (i) => fmt(i, 'A'));
    const s = { V: 9, R: 470, I: 0, P: 0, load: 'resistor', closed: true, phase: 0 };
    return {
      html: `<p class="bq">Solve for:</p>${seg('solve', [['I', 'Current I'], ['R', 'Resistance R'], ['E', 'Voltage E']], 'I')}<div class="bwork" aria-live="polite"></div><canvas class="bcv"></canvas><div class="bsls">${E.html}${R.html}${I.html}</div>`,
      mount(root) {
        const cv = root.querySelector('.bcv'), work = root.querySelector('.bwork');
        const show = (sl, on) => { root.querySelector('#' + sl.id).closest('.bsl').hidden = !on; };
        const calc = () => {
          show(E, solve !== 'E'); show(R, solve !== 'R'); show(I, solve !== 'I');
          let line;
          if (solve === 'I') { s.V = E.value; s.R = R.value; s.I = s.V / s.R; line = `I = E ÷ R = ${fmt(s.V, 'V')} ÷ ${s.R} Ω = <b>${fmt(s.I, 'A')}</b>`; }
          if (solve === 'R') { s.V = E.value; s.I = I.value; s.R = s.V / s.I; line = `R = E ÷ I = ${fmt(s.V, 'V')} ÷ ${+s.I.toPrecision(3)} A = <b>${fR(s.R)}</b>`; }
          if (solve === 'E') { s.I = I.value; s.R = R.value; s.V = s.I * s.R; line = `E = I × R = ${+s.I.toPrecision(3)} A × ${s.R} Ω = <b>${fmt(s.V, 'V')}</b>`; }
          s.P = s.I * s.I * s.R;
          work.innerHTML = line;
        };
        [E, R, I].forEach((x) => x.bind(root, calc));
        bindSeg(root, 'solve', (v) => { solve = v; calc(); });
        calc();
        return { frame: (t) => { const [g, W, H] = fit(cv); drawLoop(g, W, H, t, s); }, state: () => ({ solvingFor: solve, volts: s.V, ohms: s.R, amps: s.I }) };
      },
    };
  },

  colors() {
    const names = ['Black', 'Brown', 'Red', 'Orange', 'Yellow', 'Green', 'Blue', 'Violet', 'Gray', 'White'];
    const mult = [[1, 'Black ×1'], [10, 'Brown ×10'], [100, 'Red ×100'], [1e3, 'Orange ×1k'], [1e4, 'Yellow ×10k'], [1e5, 'Green ×100k'], [1e6, 'Blue ×1M'], [0.1, 'Gold ×0.1']];
    const st = { a: 1, b: 0, m: 2, tol: 'gold' };
    const sel = (k, opts) => `<label>${k === 'a' ? 'Band 1 (first digit)' : k === 'b' ? 'Band 2 (second digit)' : k === 'm' ? 'Band 3 (multiplier)' : 'Band 4 (tolerance)'}<select data-k="${k}">${opts}</select></label>`;
    return {
      html: `<div class="bres"></div><div class="bgrid">${sel('a', names.map((n, i) => `<option value="${i}" ${i === 1 ? 'selected' : ''} ${i === 0 ? 'disabled' : ''}>${n} ${i}</option>`).join(''))}${sel('b', names.map((n, i) => `<option value="${i}" ${i === 0 ? 'selected' : ''}>${n} ${i}</option>`).join(''))}${sel('m', mult.map(([v, l], i) => `<option value="${i}" ${i === 2 ? 'selected' : ''}>${l}</option>`).join(''))}${sel('t', '<option value="gold">Gold ±5 %</option><option value="silver">Silver ±10 %</option>')}</div><div class="brds"></div><label>Or pick a value<select data-k="pick"><option value="">Choose…</option>${R_LIST.filter((r) => r >= 10).map((r) => `<option value="${r}">${fR(r)}</option>`).join('')}</select></label>`,
      mount(root) {
        const draw = () => {
          const v = (st.a * 10 + st.b) * mult[st.m][0];
          const mc = st.m === 7 ? '#d4af37' : BANDS[st.m];
          root.querySelector('.bres').innerHTML = `<svg viewBox="0 0 200 110" role="img" aria-label="Resistor bands">${resistorBody([BANDS[st.a], BANDS[st.b], mc], st.tol === 'gold' ? '#d4af37' : '#c0c0c0')}</svg>`;
          const tol = st.tol === 'gold' ? 0.05 : 0.1;
          root.querySelector('.brds').innerHTML = readout([['Value', fR(v)], ['Working', `${st.a}${st.b} × ${mult[st.m][0]} = ${+v.toPrecision(3)} Ω`], ['Could measure', `${fR(v * (1 - tol))} to ${fR(v * (1 + tol))}`]]);
          root.querySelectorAll('select[data-k]').forEach((s) => { const k = s.dataset.k; if (k === 'a') s.value = st.a; if (k === 'b') s.value = st.b; if (k === 'm') s.value = st.m; if (k === 't') s.value = st.tol; });
          st.v = v;
        };
        root.addEventListener('change', (e) => {
          const k = e.target.dataset.k; if (!k) return;
          if (k === 'pick') { const r = +e.target.value; if (!r) return; const exp = Math.floor(Math.log10(r)) - 1; const two = Math.round(r / 10 ** exp); st.a = Math.floor(two / 10); st.b = two % 10; st.m = exp < 0 ? 7 : exp; e.target.value = ''; }
          else if (k === 't') st.tol = e.target.value; else st[k] = +e.target.value;
          draw();
        });
        draw();
        return { frame() {}, state: () => ({ bands: [names[st.a], names[st.b], mult[st.m][1], st.tol], ohms: st.v }) };
      },
    };
  },

  rc() {
    const Rs = slider('Resistor R', decades(1000, 100000).filter((r) => r <= 100000), 12, fR);
    const Cs = slider('Capacitor C', [1e-6, 2.2e-6, 4.7e-6, 10e-6, 22e-6, 47e-6, 100e-6, 220e-6, 470e-6, 1000e-6], 6, fC);
    // run: τ of the charge on screen. ref: τ of the run before it, kept for comparison.
    const s = { mode: 'charge', t0: null, v0: 0, v: 0, run: null, ref: null };
    return {
      html: `<canvas class="bcv tall"></canvas>${legend([[ACC, 'this run'], [MUTE, 'last run']])}<div class="bbtns"><button type="button" class="btn" data-a="charge">Charge</button><button type="button" class="btn ghost" data-a="discharge">Discharge</button></div>${Rs.html}${Cs.html}<div class="brds"></div>`,
      mount(root) {
        const cv = root.querySelector('.bcv'), out = root.querySelector('.brds'), V = 9;
        const tau = () => Rs.value * Cs.value;
        const start = (mode) => { if (mode === 'charge' && s.v > 8.9) s.v = 0; s.v0 = s.v; s.mode = mode; s.t0 = performance.now(); s.run = tau(); };
        root.querySelectorAll('[data-a]').forEach((b) => b.addEventListener('click', () => start(b.dataset.a)));
        const reset = () => { if (s.run !== null) { s.ref = s.run; s.run = null; } s.v = 0; s.v0 = 0; s.t0 = null; s.mode = 'charge'; };
        Rs.bind(root, reset); Cs.bind(root, reset);
        // The slower of the two runs takes 5 s on screen, whatever the real τ.
        return {
          frame(t) {
            const T = tau(), ref = s.ref !== null && Math.abs(s.ref / T - 1) > 0.001 ? s.ref : null;
            const span = 5 * Math.max(T, ref || 0), speed = span / 5;
            const el = s.t0 === null ? 0 : Math.max(0, (t - s.t0) / 1000 * speed);
            const target = s.mode === 'charge' ? V : 0;
            if (s.t0 !== null) s.v = target + (s.v0 - target) * Math.exp(-el / T);
            const [g, W, H] = fit(cv);
            const curve = (x) => target + (s.v0 - target) * Math.exp(-x / T);
            const pts = (f, to) => Array.from({ length: 801 }, (_, i) => { const x = to * i / 800; return [x, f(x)]; });
            plot(g, W, H, {
              x: [0, span], y: [0, 10], xl: `time (5τ = ${fmt(5 * T, 's')})`, yu: 'V', xt0: '0', xt1: fmt(span, 's'),
              marks: [{ y: V * 0.632, label: '63 %' }, { x: T, label: 'τ' }],
              lines: [
                ...(ref && s.mode === 'charge' ? [{ pts: pts((x) => V * (1 - Math.exp(-x / ref)), span), color: MUTE, width: 2 }] : []),
                { pts: pts(curve, span), color: s.t0 === null ? ACC : LINE, dash: [3, 4] },
                { pts: pts(curve, Math.min(el, span)), color: ACC, width: 3 },
              ],
              dots: s.t0 !== null ? [[Math.min(el, span), s.v, ACC]] : [],
            });
            out.innerHTML = readout([['τ = R × C', `${fR(Rs.value)} × ${fC(Cs.value)} = ${fmt(T, 's')}`], ['Capacitor voltage', fmt(s.v, 'V')], ['Time', s.t0 === null ? 'press Charge' : fmt(Math.min(el, span), 's') + (el > 5 * T ? ' (done)' : '')],
              ref ? ['Compared with last run', T > ref ? `${+(T / ref).toPrecision(2)}× slower` : `${+(ref / T).toPrecision(2)}× faster`] : ['Speed', speed > 1 ? `shown ${+speed.toPrecision(2)}× faster` : speed < 1 ? `slowed ${+(1 / speed).toPrecision(2)}× so you can see it` : 'real time']]);
          },
          state: () => ({ ohms: Rs.value, farads: Cs.value, tauSeconds: tau(), capVolts: +s.v.toFixed(2), mode: s.mode }),
        };
      },
    };
  },

  rl() {
    const Ls = slider('Inductor L', [0.01, 0.047, 0.1, 0.47, 1], 2, fL);
    const Rs = slider('Resistance R', [10, 22, 47, 100, 220, 470, 1000], 3, fR);
    const s = { diode: false, t0: performance.now() };
    const V = 9, ROFF = 10000; // ROFF stands in for the air gap the spike arcs across
    return {
      html: `<canvas class="bcv tall"></canvas>${legend([[ACC, 'current through the coil'], [BAD, 'voltage across the switch']])}<div class="bbtns"><button type="button" class="btn" data-a="run">Close, then open the switch</button></div><label class="check"><input type="checkbox" class="bdio"> Add a flyback diode across the coil</label>${Ls.html}${Rs.html}<div class="brds"></div>`,
      mount(root) {
        const cv = root.querySelector('.bcv'), out = root.querySelector('.brds');
        const restart = () => { s.t0 = performance.now(); };
        root.querySelector('[data-a=run]').addEventListener('click', restart);
        root.querySelector('.bdio').addEventListener('change', (e) => { s.diode = e.target.checked; restart(); });
        Ls.bind(root, restart); Rs.bind(root, restart);
        return {
          frame(t) {
            const L = Ls.value, R = Rs.value, T = L / R, Imax = V / R, tOff = 4 * T, tEnd = 8 * T;
            const iAt = (x) => {
              if (x < 0) return 0;
              if (x < tOff) return Imax * (1 - Math.exp(-x / T));
              const i0 = Imax * (1 - Math.exp(-tOff / T)), Td = s.diode ? L / R : L / (R + ROFF);
              return i0 * Math.exp(-(x - tOff) / Td);
            };
            const vSw = (x) => (x < tOff ? 0 : s.diode ? V + 0.7 * (iAt(x) > 1e-4) : V + iAt(x) * ROFF);
            const peak = vSw(tOff + 1e-12);
            const el = Math.min(tEnd, ((t - s.t0) / 1000) * (tEnd / 4)); // whole run plays in 4 s
            const [g, W, H] = fit(cv);
            const half = (H - 40) / 2;
            plot(g, W, half + 20, { x: [0, tEnd], y: [0, Imax * 1.15], xl: '', yu: 'A', marks: [{ x: tOff, label: 'switch opens' }], lines: [{ pts: Array.from({ length: 200 }, (_, i) => { const x = el * i / 199; return [x, iAt(x)]; }), color: ACC, width: 3 }] }, [56, 8, W - 12, half]);
            g.save(); g.translate(0, half + 8);
            const ymax = Math.max(15, peak * 1.1);
            plot(g, W, half + 30, { x: [0, tEnd], y: [0, ymax], xl: `time (${fmt(tEnd, 's')} shown over 4 s)`, yu: 'V', lines: [{ pts: Array.from({ length: 400 }, (_, i) => { const x = el * i / 399; return [x, vSw(x)]; }).concat(el > tOff ? [] : []), color: BAD, width: 2.5 }] }, [56, 8, W - 12, half]);
            g.restore();
            out.innerHTML = readout([['τ = L ÷ R', `${fL(L)} ÷ ${fR(R)} = ${fmt(T, 's')}`], ['Steady current', fmt(Imax, 'A')], ['Spike across switch', s.diode ? `${fmt(V + 0.7, 'V')}: the diode catches it` : `about ${fmt(peak, 'V')}: it would spark`, s.diode ? 'good' : 'bad']]);
          },
          state: () => ({ henries: Ls.value, ohms: Rs.value, flybackDiode: s.diode }),
        };
      },
    };
  },

  xfmr() {
    const Np = slider('Primary turns Np', range(100, 2000, 50), 18, (n) => n + ' turns');
    const Ns = slider('Secondary turns Ns', [25, 50, 100, 250, 500, 1000, 2000, 2500, 4000], 1, (n) => n + ' turns');
    const s = { ac: true, dcAt: 0 };
    return {
      html: `${seg('src', [['ac', '120 V AC wall'], ['dc', '9 V DC battery']], 'ac')}<canvas class="bcv tall"></canvas>${legend([[BLUE, 'primary (input)'], [ACC, 'secondary (output)']])}${Np.html}${Ns.html}<div class="brds"></div>`,
      mount(root) {
        const cv = root.querySelector('.bcv'), out = root.querySelector('.brds');
        const calc = () => {
          const r = Ns.value / Np.value, vin = s.ac ? 120 : 9, vout = s.ac ? vin * r : 0;
          out.innerHTML = readout([['Turns ratio Ns ÷ Np', `${Ns.value} ÷ ${Np.value} = ${+r.toPrecision(3)}`], ['Output', s.ac ? `${fmt(vout, 'V')} AC (RMS)` : '0 V after the first instant'], ['Type', !s.ac ? 'No change in the field, so no output' : r > 1.01 ? 'Step up: more volts, less current' : r < 0.99 ? 'Step down: fewer volts, more current' : 'One to one: isolation only', !s.ac ? 'warn' : '']]);
        };
        Np.bind(root, calc); Ns.bind(root, calc);
        bindSeg(root, 'src', (v) => { s.ac = v === 'ac'; s.dcAt = performance.now(); calc(); });
        calc();
        return {
          frame(t) {
            const r = Ns.value / Np.value, [g, W, H] = fit(cv);
            const pk = s.ac ? 170 : 9, outPk = s.ac ? pk * r : 0, ymax = Math.max(pk, outPk) * 1.15;
            const ph = (t / 1000) * 2 * Math.PI * 0.5; // slowed from 60 Hz so you can watch
            const since = (performance.now() - s.dcAt) / 1000;
            plot(g, W, H, {
              x: [0, 2], y: [-ymax, ymax], xl: s.ac ? 'two cycles of 60 Hz (slowed down)' : 'time', yt: fmt(ymax, 'V'), yb: fmt(-ymax, 'V'),
              lines: s.ac ? [{ f: (x) => pk * Math.sin(2 * Math.PI * x - ph), color: BLUE }, { f: (x) => outPk * Math.sin(2 * Math.PI * x - ph), color: ACC, width: 3 }]
                : [{ f: () => 9, color: BLUE }, { f: (x) => (x < 0.15 ? 9 * r * Math.exp(-x / 0.03) * Math.exp(-since) : 0), color: ACC, width: 3 }],
            });
          },
          state: () => ({ primaryTurns: Np.value, secondaryTurns: Ns.value, input: s.ac ? '120 V AC' : '9 V DC' }),
        };
      },
    };
  },

  diode() {
    const IS = 5e-9, NVT = 1.8 * 0.02585, RS = 100;
    const id = (v) => IS * (Math.exp(Math.min(v, 1.2) / NVT) - 1);
    const solve = (vs) => { let lo = Math.min(vs, 0) - 1, hi = Math.max(vs, 0) + 1e-9; hi = Math.min(hi, 1.2); for (let k = 0; k < 80; k++) { const m = (lo + hi) / 2; if (m + RS * id(m) > vs) hi = m; else lo = m; } const vd = (lo + hi) / 2; return [vd, id(vd)]; };
    const Vs = slider('Supply voltage', range(-10, 10, 0.25), 56, (v) => fmt(v, 'V'));
    const s = { ac: false };
    return {
      html: `${seg('dm', [['dc', 'DC: I–V curve'], ['ac', 'AC: rectifier']], 'dc')}<canvas class="bcv tall"></canvas><div class="blgw"></div><div class="bdc">${Vs.html}</div><div class="brds"></div>`,
      mount(root) {
        const cv = root.querySelector('.bcv'), out = root.querySelector('.brds');
        const calc = () => {
          root.querySelector('.bdc').hidden = s.ac;
          root.querySelector('.blgw').innerHTML = s.ac ? legend([[BLUE, 'AC in, 10 V peak'], [ACC, 'across the 100 Ω load']]) : legend([[ACC, 'diode current vs. voltage across it']]);
          if (s.ac) { out.innerHTML = readout([['What happens', 'Only the positive half gets through'], ['Peak out', fmt(10 - solve(10)[0], 'V') + ' (0.7 V lost in the diode)']]); return; }
          const [vd, i] = solve(Vs.value);
          out.innerHTML = readout([['Supply', fmt(Vs.value, 'V') + ' through 100 Ω'], ['Across the diode', fmt(vd, 'V')], ['Current', fmt(i, 'A')], ['State', i > 1e-4 ? 'Conducting (forward biased)' : Vs.value < 0 ? 'Blocking (reverse biased)' : 'Not enough push yet', i > 1e-4 ? 'good' : 'warn']]);
        };
        Vs.bind(root, calc);
        bindSeg(root, 'dm', (v) => { s.ac = v === 'ac'; calc(); });
        calc();
        return {
          frame(t) {
            const [g, W, H] = fit(cv);
            if (!s.ac) {
              const [vd, i] = solve(Vs.value);
              plot(g, W, H, { x: [-1, 1], y: [-0.01, 0.1], xl: 'voltage across the diode', xt0: '−1 V', xt1: '+1 V', yu: 'A', marks: [{ x: 0.7, label: '0.7 V' }], lines: [{ f: id, color: ACC, width: 3 }], dots: [[Math.max(-1, vd), i, INK]] });
            } else {
              const ph = t / 1000;
              const vin = (x) => 10 * Math.sin(2 * Math.PI * (x - ph * 0.5));
              plot(g, W, H, { x: [0, 2], y: [-11, 11], xl: 'time', yt: '10 V', yb: '−10 V', lines: [{ f: vin, color: BLUE }, { f: (x) => { const v = vin(x); return v > 0 ? v - solve(v)[0] : 0; }, color: ACC, width: 3 }] });
            }
          },
          state: () => ({ mode: s.ac ? 'rectifier' : 'dc', supplyVolts: Vs.value, diodeVolts: +solve(Vs.value)[0].toFixed(3), amps: solve(Vs.value)[1] }),
        };
      },
    };
  },

  led() {
    const COL = { red: [2.0, '#ff3b30'], yellow: [2.1, '#ffd23f'], green: [2.2, '#3ddc68'], blue: [3.0, '#3d8bff'], white: [3.0, '#f4f7ff'] };
    const RL = [0, ...R_LIST.filter((r) => r >= 22 && r <= 10000)];
    const Rsl = slider('Series resistor', RL, RL.indexOf(680), (r) => (r ? fR(r) : 'none (0 Ω)'));
    const Vsl = slider('Supply', range(3, 12, 0.5), 12, (v) => fmt(v, 'V'));
    const s = { c: 'red', burned: false, I: 0 };
    return {
      html: `${seg('col', Object.keys(COL).map((k) => [k, k[0].toUpperCase() + k.slice(1)]), 'red')}<canvas class="bcv"></canvas>${Vsl.html}${Rsl.html}<button type="button" class="btn ghost bnew" hidden>Put in a new LED</button><div class="brds"></div>`,
      mount(root) {
        const cv = root.querySelector('.bcv'), out = root.querySelector('.brds'), nw = root.querySelector('.bnew');
        const calc = () => {
          const [vf] = COL[s.c], R = Rsl.value, V = Vsl.value;
          s.I = V <= vf ? 0 : (V - vf) / (R + 2); // ~2 Ω LED bulk resistance
          if (s.I > 0.03) s.burned = true;
          nw.hidden = !s.burned;
          const st = s.burned ? ['Burned out! Over 30 mA', 'bad'] : s.I > 0.02 ? ['Over the 20 mA rating: short life', 'warn'] : s.I >= 0.005 ? ['Good: bright and safe', 'good'] : s.I > 0.0005 ? ['Dim but working', 'warn'] : ['Off: not enough voltage', 'warn'];
          out.innerHTML = readout([['LED forward voltage', fmt(vf, 'V')], ['Working', R ? `(${V} − ${vf}) ÷ ${R} Ω = ${fmt(Math.max(0, (V - vf) / R), 'A')}` : 'nothing limits the current!'], ['LED current', s.burned ? '0 A (dead)' : fmt(s.I, 'A')], ['Status', ...st]]);
        };
        bindSeg(root, 'col', (v) => { s.c = v; s.burned = false; calc(); });
        Vsl.bind(root, calc); Rsl.bind(root, calc);
        nw.addEventListener('click', () => { s.burned = false; calc(); });
        calc();
        return {
          frame(t) {
            const [g, W, H] = fit(cv), cx = W / 2, cy = H / 2 - 4, col = COL[s.c][1];
            const b = s.burned ? 0 : Math.min(1.3, s.I / 0.015);
            if (b > 0.02) { const gr = g.createRadialGradient(cx, cy, 4, cx, cy, 90); gr.addColorStop(0, col + 'cc'); gr.addColorStop(1, col + '00'); g.globalAlpha = Math.min(1, b); g.fillStyle = gr; g.beginPath(); g.arc(cx, cy, 90, 0, 7); g.fill(); g.globalAlpha = 1; }
            g.fillStyle = s.burned ? '#3a2b28' : col; g.globalAlpha = s.burned ? 1 : 0.35 + 0.65 * Math.min(1, b);
            g.beginPath(); g.moveTo(cx - 22, cy + 26); g.lineTo(cx - 22, cy - 4); g.arc(cx, cy - 4, 22, Math.PI, 0); g.lineTo(cx + 22, cy + 26); g.fill(); g.globalAlpha = 1;
            g.strokeStyle = '#b9c0c4'; g.lineWidth = 3; g.beginPath(); g.moveTo(cx - 8, cy + 26); g.lineTo(cx - 8, cy + 56); g.moveTo(cx + 8, cy + 26); g.lineTo(cx + 8, cy + 48); g.stroke();
            if (s.burned) { g.fillStyle = 'rgba(160,160,160,.5)'; for (let i = 0; i < 3; i++) { const k = (t / 1500 + i / 3) % 1; g.beginPath(); g.arc(cx + Math.sin(t / 400 + i) * 8, cy - 30 - k * 40, 5 + k * 8, 0, 7); g.fill(); } }
          },
          state: () => ({ color: s.c, supplyVolts: Vsl.value, resistorOhms: Rsl.value, ledAmps: s.I, burned: s.burned }),
        };
      },
    };
  },

  bjt() {
    const BETA = 150, VCC = 9, RC = 100;
    const Ib = slider('Base current I<sub>B</sub>', range(0, 1000, 10).map((x) => x * 1e-6), 0, (i) => fmt(i, 'A'));
    const icOf = (ib) => Math.min(BETA * ib, (VCC - 0.15) / RC);
    return {
      html: `<canvas class="bcv"></canvas><canvas class="bcv"></canvas>${Ib.html}<div class="brds"></div>`,
      mount(root) {
        const [cv, cv2] = root.querySelectorAll('.bcv'), out = root.querySelector('.brds');
        const region = (ib) => (ib === 0 ? ['Off: switch open', 'warn'] : BETA * ib < (VCC - 0.15) / RC ? ['Active: amplifying', 'good'] : ['Saturated: switch fully on', 'good']);
        const calc = () => { const ib = Ib.value, ic = icOf(ib); out.innerHTML = readout([['Base current', fmt(ib, 'A')], ['Collector current', fmt(ic, 'A')], ['β × I<sub>B</sub>', `150 × ${fmt(ib, 'A')} = ${fmt(BETA * ib, 'A')}`], ['V<sub>CE</sub>', fmt(VCC - ic * RC, 'V')], ['Mode', ...region(ib)]]); };
        Ib.bind(root, calc); calc();
        return {
          frame(t) {
            const ib = Ib.value, ic = icOf(ib);
            let [g, W, H] = fit(cv);
            const cx = W / 2;
            const b = Math.min(1, ic / 0.088);
            if (b > 0.02) { const gr = g.createRadialGradient(cx, 40, 2, cx, 40, 70); gr.addColorStop(0, `rgba(255,220,120,${0.9 * b})`); gr.addColorStop(1, 'rgba(255,200,80,0)'); g.fillStyle = gr; g.beginPath(); g.arc(cx, 40, 70, 0, 7); g.fill(); }
            g.strokeStyle = INK; g.lineWidth = 2.5; g.beginPath(); g.arc(cx, 40, 16, 0, 7); g.moveTo(cx - 11, 29); g.lineTo(cx + 11, 51); g.moveTo(cx + 11, 29); g.lineTo(cx - 11, 51); g.stroke();
            g.beginPath(); g.moveTo(cx, 8); g.lineTo(cx, 24); g.moveTo(cx, 56); g.lineTo(cx, 80); g.lineTo(cx + 0, 80); g.stroke();
            g.beginPath(); g.arc(cx, 100, 22, 0, 7); g.stroke();
            g.beginPath(); g.moveTo(cx - 6, 88); g.lineTo(cx - 6, 112); g.moveTo(cx - 6, 94); g.lineTo(cx, 80); g.moveTo(cx - 6, 106); g.lineTo(cx, 120); g.lineTo(cx, H - 6); g.moveTo(cx - 60, 100); g.lineTo(cx - 6, 100); g.stroke();
            g.fillStyle = MUTE; g.font = '11px Archivo'; g.textAlign = 'left'; g.fillText('+9 V', cx + 6, 14); g.fillText('lamp 100 Ω', cx + 22, 44); g.fillText('ground', cx + 6, H - 8);
            g.textAlign = 'right'; g.fillText('base', cx - 62, 104);
            const dot = (x0, y0, x1, y1, n, sp) => { g.fillStyle = ACC; for (let k = 0; k < n; k++) { const f = ((t / 1000) * sp + k / n) % 1; g.beginPath(); g.arc(x0 + (x1 - x0) * f, y0 + (y1 - y0) * f, 2.5, 0, 7); g.fill(); } };
            if (ib > 0) dot(cx - 60, 100, cx - 8, 100, 2, 0.5);
            if (ic > 0) dot(cx, 24 - 16, cx, H - 6, Math.round(2 + 10 * b), 0.6);
            [g, W, H] = fit(cv2);
            plot(g, W, H, { x: [0, 1e-3], y: [0, 0.1], xl: 'base current (0 to 1 mA)', xt0: '0', xt1: '1 mA', yu: 'A', marks: [{ y: (VCC - 0.15) / RC, label: 'load limit: saturated' }], lines: [{ f: icOf, color: ACC, width: 3 }], dots: [[ib, ic, INK]] });
          },
          state: () => ({ baseAmps: Ib.value, collectorAmps: icOf(Ib.value), beta: BETA }),
        };
      },
    };
  },

  mosfet() {
    const VTH = 2, K = 0.5, VDD = 12, RL = 4;
    const Vg = slider('Gate voltage V<sub>GS</sub>', range(0, 10, 0.1), 0, (v) => fmt(v, 'V'));
    const op = (vg) => { if (vg <= VTH) return [0, VDD]; const isat = K * (vg - VTH) ** 2; if (isat < VDD / RL - 0.05) return [isat, VDD - isat * RL]; const ron = 0.02 + 0.5 / (vg - VTH) ** 3; const i = VDD / (RL + ron); return [i, i * ron]; };
    return {
      html: `<canvas class="bcv"></canvas>${legend([[BAD, 'heat in the MOSFET (P = V × I)'], [ACC, 'lamp current']])}${Vg.html}<div class="brds"></div>`,
      mount(root) {
        const cv = root.querySelector('.bcv'), out = root.querySelector('.brds');
        const calc = () => { const [i, vds] = op(Vg.value), p = i * vds; out.innerHTML = readout([['Gate current', '0 A (insulated gate)', 'good'], ['Lamp current', fmt(i, 'A')], ['Voltage across MOSFET', fmt(vds, 'V')], ['Heat in MOSFET', fmt(p, 'W'), p > 3 ? 'bad' : p > 0.5 ? 'warn' : 'good'], ['State', Vg.value <= VTH ? 'Off: below 2 V threshold' : p > 0.5 ? 'Half on: getting hot' : 'Fully on: cool', Vg.value <= VTH ? 'warn' : p > 0.5 ? 'bad' : 'good']]); };
        Vg.bind(root, calc); calc();
        return {
          frame() {
            const [g, W, H] = fit(cv), [i, vds] = op(Vg.value);
            plot(g, W, H, { x: [0, 10], y: [0, 10], xl: 'gate voltage', xt0: '0 V', xt1: '10 V', yt: '10 W', yb: '0', marks: [{ x: VTH, label: 'V_th' }],
              lines: [{ f: (v) => { const [a, b] = op(v); return a * b; }, color: BAD, width: 2.5 }, { f: (v) => op(v)[0] * 10 / 3, color: ACC, width: 2, dash: [5, 4] }],
              dots: [[Vg.value, i * vds, BAD], [Vg.value, i * 10 / 3, ACC]] });
          },
          state: () => ({ gateVolts: Vg.value, drainAmps: op(Vg.value)[0], mosfetWatts: op(Vg.value)[0] * op(Vg.value)[1] }),
        };
      },
    };
  },

  ic() {
    const PINS = [
      [1, 'GND', 'Ground: connect to the − rail.'],
      [2, 'TRIG', 'Trigger: when this falls below ⅓ of the supply, the output goes high and the timing starts.'],
      [3, 'OUT', 'Output: switches between about 0 V and nearly the supply. Can drive an LED through a resistor.'],
      [4, 'RESET', 'Reset: hold low to stop the chip. Tie it to + for normal running.'],
      [5, 'CV', 'Control voltage: usually left alone or given a 10 nF capacitor to ground for stability.'],
      [6, 'THR', 'Threshold: when this rises above ⅔ of the supply, the output goes low.'],
      [7, 'DIS', 'Discharge: shorted to ground while the output is low, which empties the timing capacitor.'],
      [8, 'VCC', 'Supply: connect to + (4.5 to 15 V).'],
    ];
    const Ra = slider('R<sub>a</sub>', R_LIST.filter((r) => r >= 1000 && r <= 100000), 0, fR);
    const Rb = slider('R<sub>b</sub>', R_LIST.filter((r) => r >= 1000 && r <= 100000), 20, fR);
    const Cs = slider('C', [1e-6, 2.2e-6, 4.7e-6, 10e-6, 22e-6, 47e-6, 100e-6], 3, fC);
    const s = { pin: 3 };
    const chip = PINS.map(([n, nm]) => { const left = n <= 4, row = left ? n - 1 : 8 - n; return `<button type="button" class="bpin ${left ? 'l' : 'r'}" style="top:${8 + row * 34}px" data-pin="${n}"><b>${n}</b> ${nm}</button>`; }).join('');
    return {
      html: `<div class="bchipw"><div class="bchip">${chip}<div class="bbody"><span class="bnotch"></span>NE555</div></div><p class="bpinfo" aria-live="polite"></p></div><h4 class="bsub">Make it blink</h4><div class="bblink"><canvas class="bcv short"></canvas></div>${Ra.html}${Rb.html}${Cs.html}<div class="brds"></div>`,
      mount(root) {
        const cv = root.querySelector('.bcv'), out = root.querySelector('.brds'), info = root.querySelector('.bpinfo');
        const showPin = () => { const p = PINS[s.pin - 1]; info.innerHTML = `<b>Pin ${p[0]}, ${p[1]}.</b> ${p[2]}`; root.querySelectorAll('.bpin').forEach((b) => b.setAttribute('aria-pressed', +b.dataset.pin === s.pin)); };
        root.querySelectorAll('.bpin').forEach((b) => b.addEventListener('click', () => { s.pin = +b.dataset.pin; showPin(); }));
        const f = () => 1.44 / ((Ra.value + 2 * Rb.value) * Cs.value), duty = () => (Ra.value + Rb.value) / (Ra.value + 2 * Rb.value);
        const calc = () => out.innerHTML = readout([['Frequency', `1.44 ÷ ((${fR(Ra.value)} + 2 × ${fR(Rb.value)}) × ${fC(Cs.value)}) = ${fmt(f(), 'Hz')}`], ['Blinks per minute', Math.round(f() * 60)], ['Time on', fmt(0.693 * (Ra.value + Rb.value) * Cs.value, 's')], ['Time off', fmt(0.693 * Rb.value * Cs.value, 's')]]);
        [Ra, Rb, Cs].forEach((x) => x.bind(root, calc)); showPin(); calc();
        return {
          frame(t) {
            const [g, W, H] = fit(cv), fr = f(), on = fr > 25 ? 0.6 : ((t / 1000) * fr) % 1 < duty();
            const cx = W / 2, cy = H / 2, a = on === true ? 1 : on || 0.08;
            const gr = g.createRadialGradient(cx, cy, 3, cx, cy, 60); gr.addColorStop(0, `rgba(255,59,48,${0.85 * a})`); gr.addColorStop(1, 'rgba(255,59,48,0)'); g.fillStyle = gr; g.beginPath(); g.arc(cx, cy, 60, 0, 7); g.fill();
            g.fillStyle = `rgba(255,59,48,${0.3 + 0.7 * a})`; g.beginPath(); g.arc(cx, cy, 16, 0, 7); g.fill();
            g.fillStyle = MUTE; g.font = '11px Archivo'; g.textAlign = 'center'; g.fillText(fr > 25 ? 'too fast to see: looks steady' : 'LED on pin 3', cx, H - 8);
          },
          state: () => ({ selectedPin: s.pin, Ra: Ra.value, Rb: Rb.value, farads: Cs.value, hz: f() }),
        };
      },
    };
  },

  relay: () => relayDemo(),
  meter: () => meterDemo(),
  solder: () => solderDemo(),

  tube() {
    // Koren 12AX7: mu 100, ex 1.4, kg1 1060, kp 600, kvb 300 (same as src/sim/models.js)
    const koren = (ep, eg) => { if (ep <= 0) return 0; const e1 = (ep / 600) * Math.log1p(Math.exp(600 * (1 / 100 + eg / Math.sqrt(300 + ep * ep)))); return e1 > 0 ? 2 * e1 ** 1.4 / 1060 : 0; };
    const Va = slider('Plate voltage', range(100, 300, 10), 15, (v) => fmt(v, 'V'));
    const Vg = slider('Grid voltage', range(-4, 0, 0.1), 25, (v) => fmt(v, 'V'));
    const s = { on: false, warm: 0, last: 0 };
    return {
      html: `<div class="bbtns"><button type="button" class="btn bheat">Switch the heater on</button></div><canvas class="bcv tall"></canvas><canvas class="bcv"></canvas>${Va.html}${Vg.html}<div class="brds"></div>`,
      mount(root) {
        const [cv, cv2] = root.querySelectorAll('.bcv'), out = root.querySelector('.brds'), hb = root.querySelector('.bheat');
        hb.addEventListener('click', () => { s.on = !s.on; hb.textContent = s.on ? 'Switch the heater off' : 'Switch the heater on'; hb.className = s.on ? 'btn ghost bheat' : 'btn bheat'; });
        const ip = (eg = Vg.value) => koren(Va.value, eg) * s.warm;
        let lastTxt = '';
        return {
          frame(t) {
            const dt = Math.min(0.1, (t - (s.last || t)) / 1000); s.last = t;
            s.warm = Math.max(0, Math.min(1, s.warm + (s.on ? dt / 6 : -dt / 4))); // real tubes take 15-30 s
            const i = ip(), p = i * Va.value, red = Math.max(0, Math.min(1, (p - 1) / 1.2));
            let [g, W, H] = fit(cv);
            const cx = W / 2, top = 4, bot = H - 10;
            g.fillStyle = 'rgba(180,210,230,.10)'; g.strokeStyle = '#9fb6c4'; g.lineWidth = 2; g.beginPath(); g.moveTo(cx - 70, bot); g.lineTo(cx - 70, top + 70); g.arc(cx, top + 70, 70, Math.PI, 0); g.lineTo(cx + 70, bot); g.closePath(); g.fill(); g.stroke();
            // plate
            g.fillStyle = red > 0 ? `rgb(${108 + 140 * red},${111 - 40 * red},${114 - 80 * red})` : '#6c6f72'; g.fillRect(cx - 52, top + 28, 14, bot - top - 44); g.fillRect(cx + 38, top + 28, 14, bot - top - 44);
            // grid
            g.strokeStyle = '#b9c0c4'; g.lineWidth = 1; for (let y = top + 34; y < bot - 20; y += 7) { g.beginPath(); g.moveTo(cx - 22, y); g.lineTo(cx - 18, y); g.moveTo(cx + 18, y); g.lineTo(cx + 22, y); g.stroke(); }
            // cathode + heater glow
            const w = s.warm; if (w > 0.02) { const gr = g.createRadialGradient(cx, H / 2, 2, cx, H / 2, 46); gr.addColorStop(0, `rgba(255,138,43,${0.8 * w})`); gr.addColorStop(1, 'rgba(255,138,43,0)'); g.fillStyle = gr; g.fillRect(cx - 50, top, 100, bot - top); }
            g.fillStyle = w > 0.05 ? `rgb(${120 + 135 * w},${100 + 38 * w},${90 - 50 * w})` : '#777'; g.fillRect(cx - 5, top + 34, 10, bot - top - 56);
            // electrons
            const n = Math.round(Math.min(40, i * 4000)); g.fillStyle = BLUE;
            for (let k = 0; k < n; k++) { const f = ((t / 900) + k * 0.6180339) % 1, side = k % 2 ? 1 : -1, y = top + 40 + ((k * 37) % (bot - top - 70)); g.beginPath(); g.arc(cx + side * (6 + f * 30), y, 2, 0, 7); g.fill(); }
            g.fillStyle = MUTE; g.font = '11px Archivo'; g.textAlign = 'left'; g.fillText('plate', cx + 76, top + 44); g.fillText('grid', cx + 76, top + 64); g.fillText('cathode', cx + 76, top + 84);
            if (red > 0) { g.fillStyle = BAD; g.fillText('red-plating!', cx + 76, top + 110); }
            [g, W, H] = fit(cv2);
            const ymax = Math.max(1e-3, koren(Va.value, 0) * 1.1);
            plot(g, W, H, { x: [-4, 0], y: [0, ymax], xl: 'grid voltage', xt0: '−4 V', xt1: '0 V', yu: 'A', lines: [{ f: (x) => ip(x), color: ACC, width: 3 }, { f: (x) => koren(Va.value, x), color: LINE, dash: [3, 3] }], dots: [[Vg.value, i, INK]] });
            const gm = (ip(Vg.value + 0.05) - ip(Vg.value - 0.05)) / 0.1;
            const txt = readout([['Heater', s.warm < 0.02 ? 'cold: no electrons, no current' : s.warm < 0.98 ? `warming up ${Math.round(s.warm * 100)} %` : 'hot', s.warm >= 0.98 ? 'good' : 'warn'], ['Plate current', fmt(i, 'A')], ['Grid control', `1 V on the grid changes it by ${fmt(gm, 'A')}`], ['Plate dissipation', `${fmt(p, 'W')} of 1 W max`, p > 1 ? 'bad' : p > 0.7 ? 'warn' : 'good']]);
            if (txt !== lastTxt) { out.innerHTML = txt; lastTxt = txt; }
          },
          state: () => ({ heaterOn: s.on, warm: +s.warm.toFixed(2), plateVolts: Va.value, gridVolts: Vg.value, plateAmps: ip() }),
        };
      },
    };
  },
};

// Shared with the "How circuits work" demos.
export { slider, range, decades, seg, bindSeg, readout, fit, plot, legend, INK, MUTE, LINE, ACC, GOOD, BAD, BLUE };
export function makeDemo(cfg) { return DEMOS[cfg.kind](cfg); }
