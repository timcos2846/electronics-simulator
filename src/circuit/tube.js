import { TRIODE_12AX7 } from '../sim/models.js';

// Two-stage 12AX7 guitar preamp, the classic first two stages of most amps.
// Test points are the turrets on the board; their SPICE node names match.
export const TEST_POINTS = {
  'B+': 'bplus', 'V1a grid': 'g1', 'V1a plate': 'p1', 'V1a cathode': 'k1',
  'C2 out': 'c2o', 'V1b grid': 'g2', 'V1b plate': 'p2', 'V1b cathode': 'k2', output: 'out', ground: '0',
};

export function tubeNetlist(v, faults, analysis) {
  const has = (id) => faults.some((f) => f.id === id);
  const weak = TRIODE_12AX7.replace('.subckt 12AX7', '.subckt 12AX7W').replaceAll('/1060', '/6000');
  const tube = has('weak') ? '12AX7W' : '12AX7';
  const vol = Math.min(Math.max(v.vol, 0.01), 0.99);
  const lines = [
    '* two-stage 12AX7 preamp', TRIODE_12AX7, weak,
    `VB bplus 0 ${v.bplus}`,
    `VIN in 0 ${analysis === 'op' ? 0 : 'SIN(0 6 100)'}`,
    'Cin in g1 22n', 'Rg1 g1 0 1Meg',
    has('heater') ? 'Rx1 p1 k1 1e12' : `X1 p1 g1 k1 ${tube}`,
    has('rp1') ? 'Rp1 bplus p1 1e12' : 'Rp1 bplus p1 100k',
    `Rk1 k1 0 ${v.rk1}`, 'Ck1 k1 0 22u',
    'C2 p1 c2o 22n', has('leaky') ? 'Rleak p1 c2o 1.5Meg' : '',
    `Rpa c2o g2 ${(1 - vol) * 1e6}`, `Rpb g2 0 ${vol * 1e6}`,
    has('heater') ? 'Rx2 p2 k2 1e12' : `X2 p2 g2 k2 ${tube}`,
    'Rp2 bplus p2 100k', 'Rk2 k2 0 1.5k', 'Ck2 k2 0 22u',
    'C3 p2 out 22n', 'Rl out 0 1Meg',
    analysis === 'op' ? '.op' : '.tran 20u 40m',
    '.end',
  ];
  return lines.filter(Boolean).join('\n');
}

// From a large slow sine through the amp, build each stage's transfer curve
// (grid voltage in, plate voltage out) for the audio waveshapers.
export function curvesFrom(r) {
  const n = r.time.length, start = r.time.findIndex((t) => t >= 0.03);
  const curve = (gx, py) => {
    const pts = [];
    for (let i = start; i < n; i++) pts.push([r.v[gx][i], r.v[py][i]]);
    pts.sort((a, b) => a[0] - b[0]);
    return pts;
  };
  return { s1: curve('g1', 'p1'), s2: curve('g2', 'p2') };
}

// Sample a sorted [x, y] curve at x, linear interpolation, clamped.
export function at(curve, x) {
  if (x <= curve[0][0]) return curve[0][1];
  if (x >= curve.at(-1)[0]) return curve.at(-1)[1];
  let lo = 0, hi = curve.length - 1;
  while (hi - lo > 1) { const m = (lo + hi) >> 1; if (curve[m][0] <= x) lo = m; else hi = m; }
  const [x0, y0] = curve[lo], [x1, y1] = curve[hi];
  return x1 === x0 ? y0 : y0 + ((x - x0) / (x1 - x0)) * (y1 - y0);
}
