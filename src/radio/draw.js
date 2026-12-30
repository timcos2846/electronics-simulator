// Tiny schematic drawing kit: every helper returns an SVG string.
// Conventions: wires are class "w"; reference designators and values are
// "c2" (second layer of clutter); notes and voltage marks are "c1".

export const r1 = (n) => Math.round(n * 10) / 10;

export function W(d, cls = '') { return `<path class="w ${cls}" d="${d}"/>`; }
export function dot(x, y) { return `<circle class="jd" cx="${x}" cy="${y}" r="3.2"/>`; }
export function T(x, y, s, cls = 'c2', anchor = 'middle', size) {
  return `<text class="${cls}" x="${x}" y="${y}" text-anchor="${anchor}"${size ? ` font-size="${size}"` : ''}>${s}</text>`;
}
const lab = (x1, y1, x2, y2, ref, val) => {
  const h = y1 === y2, mx = (x1 + x2) / 2, my = (y1 + y2) / 2;
  if (!ref && !val) return '';
  return h ? `${ref ? T(mx, my - 13, ref) : ''}${val ? T(mx, my + 22, val) : ''}`
    : `${ref ? T(mx + 13, my - 3, ref, 'c2', 'start') : ''}${val ? T(mx + 13, my + 12, val, 'c2', 'start') : ''}`;
};
// unit vector helpers for straight two-terminal parts
function seg(x1, y1, x2, y2, body) {
  const L = Math.hypot(x2 - x1, y2 - y1), ux = (x2 - x1) / L, uy = (y2 - y1) / L;
  const a = (L - body) / 2;
  return { L, ux, uy, ax: x1 + ux * a, ay: y1 + uy * a, bx: x2 - ux * a, by: y2 - uy * a, nx: -uy, ny: ux };
}

export function R(x1, y1, x2, y2, ref, val, cls = '') {
  const s = seg(x1, y1, x2, y2, 30);
  let d = `M${x1} ${y1}L${r1(s.ax)} ${r1(s.ay)}`;
  for (let i = 0; i < 6; i++) {
    const t = (i + 0.5) / 6 * 30, side = i % 2 ? -7 : 7;
    d += `L${r1(s.ax + s.ux * t + s.nx * side)} ${r1(s.ay + s.uy * t + s.ny * side)}`;
  }
  d += `L${r1(s.bx)} ${r1(s.by)}L${x2} ${y2}`;
  return `<path class="w ${cls}" d="${d}"/>` + lab(x1, y1, x2, y2, ref, val);
}
// capacitor; kind: '' plain, 'e' electrolytic, 'v' variable (tuning gang), 't' trimmer
export function C(x1, y1, x2, y2, ref, val, kind = '', cls = '') {
  const s = seg(x1, y1, x2, y2, 8), w = 11;
  let out = `<path class="w ${cls}" d="M${x1} ${y1}L${r1(s.ax)} ${r1(s.ay)}M${r1(s.bx)} ${r1(s.by)}L${x2} ${y2}"/>`;
  out += `<path class="w ${cls} pl" d="M${r1(s.ax + s.nx * w)} ${r1(s.ay + s.ny * w)}L${r1(s.ax - s.nx * w)} ${r1(s.ay - s.ny * w)}"/>`;
  if (kind === 'e') out += `<path class="w ${cls} pl" d="M${r1(s.bx + s.nx * w)} ${r1(s.by + s.ny * w)}Q${r1(s.bx - s.ux * 5)} ${r1(s.by - s.uy * 5)} ${r1(s.bx - s.nx * w)} ${r1(s.by - s.ny * w)}"/>` + T(r1(s.ax - s.ux * 6 + s.nx * 14), r1(s.ay - s.uy * 6 + s.ny * 14 + 4), '+', 'c2', 'middle', 13);
  else out += `<path class="w ${cls} pl" d="M${r1(s.bx + s.nx * w)} ${r1(s.by + s.ny * w)}L${r1(s.bx - s.nx * w)} ${r1(s.by - s.ny * w)}"/>`;
  if (kind === 'v' || kind === 't') {
    const mx = (s.ax + s.bx) / 2, my = (s.ay + s.by) / 2;
    const p1x = mx - s.ux * 14 - s.nx * 14, p1y = my - s.uy * 14 - s.ny * 14, p2x = mx + s.ux * 14 + s.nx * 14, p2y = my + s.uy * 14 + s.ny * 14;
    out += kind === 'v' ? `<path class="w ${cls}" d="M${r1(p1x)} ${r1(p1y)}L${r1(p2x)} ${r1(p2y)}M${r1(p2x)} ${r1(p2y)}l${r1(-s.ux * 7 - s.nx * 2)} ${r1(-s.uy * 7 - s.ny * 2)}M${r1(p2x)} ${r1(p2y)}l${r1(-s.nx * 7 - s.ux * 2)} ${r1(-s.ny * 7 - s.uy * 2)}"/>`
      : `<path class="w ${cls}" d="M${r1(p1x)} ${r1(p1y)}L${r1(p2x)} ${r1(p2y)}M${r1(p2x - s.ux * 4)} ${r1(p2y - s.uy * 4)}L${r1(p2x + s.ux * 4)} ${r1(p2y + s.uy * 4)}"/>`;
  }
  return out + lab(x1, y1, x2, y2, ref, val);
}
// coil between two points; bumps on the "side" (+1 / -1) of the line
export function L(x1, y1, x2, y2, n = 4, side = 1, ref, val, cls = '') {
  const s = seg(x1, y1, x2, y2, n * 10), w = 10;
  let d = `M${x1} ${y1}L${r1(s.ax)} ${r1(s.ay)}`;
  for (let i = 0; i < n; i++) {
    const ex = s.ax + s.ux * w * (i + 1), ey = s.ay + s.uy * w * (i + 1);
    d += `A5 5 0 0 ${side > 0 ? (s.ux + s.uy > 0 ? 1 : 0) : (s.ux + s.uy > 0 ? 0 : 1)} ${r1(ex)} ${r1(ey)}`;
  }
  d += `L${x2} ${y2}`;
  return `<path class="w ${cls}" d="${d}"/>` + lab(x1, y1, x2, y2, ref, val);
}
export function G(x, y, cls = '') { return `<path class="w ${cls}" d="M${x} ${y}v6M${x - 10} ${y + 6}h20M${x - 6} ${y + 10}h12M${x - 2} ${y + 14}h4"/>`; }
// chassis / earth (same symbol, small)
export function D(x1, y1, x2, y2, ref, val, cls = '') {
  const s = seg(x1, y1, x2, y2, 16), w = 8;
  const tip = [s.bx, s.by], base1 = [s.ax + s.nx * w, s.ay + s.ny * w], base2 = [s.ax - s.nx * w, s.ay - s.ny * w];
  return `<path class="w ${cls}" d="M${x1} ${y1}L${r1(s.ax)} ${r1(s.ay)}M${r1(s.bx)} ${r1(s.by)}L${x2} ${y2}"/>` +
    `<path class="w ${cls} fillw" d="M${r1(base1[0])} ${r1(base1[1])}L${r1(tip[0])} ${r1(tip[1])}L${r1(base2[0])} ${r1(base2[1])}Z"/>` +
    `<path class="w ${cls}" d="M${r1(tip[0] + s.nx * w)} ${r1(tip[1] + s.ny * w)}L${r1(tip[0] - s.nx * w)} ${r1(tip[1] - s.ny * w)}"/>` + lab(x1, y1, x2, y2, ref, val);
}
// switch: open blade drawn from (x1,y1) towards (x2,y2)
export function SW(x1, y1, x2, y2, closed = false, ref, cls = '') {
  const s = seg(x1, y1, x2, y2, 30);
  const bx = closed ? s.bx : s.bx + s.nx * 12, by = closed ? s.by : s.by + s.ny * 12;
  return `<path class="w ${cls}" d="M${x1} ${y1}L${r1(s.ax)} ${r1(s.ay)}L${r1(bx)} ${r1(by)}M${r1(s.bx)} ${r1(s.by)}L${x2} ${y2}"/><circle class="w ${cls} fillb" cx="${r1(s.ax)}" cy="${r1(s.ay)}" r="2.6"/><circle class="w ${cls} fillb" cx="${r1(s.bx)}" cy="${r1(s.by)}" r="2.6"/>` + lab(x1, y1, x2, y2, ref);
}
export function FUSE(x1, y1, x2, y2, ref, val, cls = '') {
  const s = seg(x1, y1, x2, y2, 30);
  return `<path class="w ${cls}" d="M${x1} ${y1}L${x2} ${y2}"/><rect class="w ${cls} fillb" x="${r1(Math.min(s.ax, s.bx) - (y1 === y2 ? 0 : 7))}" y="${r1(Math.min(s.ay, s.by) - (y1 === y2 ? 7 : 0))}" width="${y1 === y2 ? 30 : 14}" height="${y1 === y2 ? 14 : 30}" rx="3"/><path class="w ${cls}" d="M${r1(s.ax)} ${r1(s.ay)}L${r1(s.bx)} ${r1(s.by)}"/>` + lab(x1, y1, x2, y2, ref, val);
}
// potentiometer: resistor with a wiper arrow coming from the side at (wx,wy)
export function POT(x1, y1, x2, y2, wx, wy, ref, val, cls = '') {
  const mx = (x1 + x2) / 2, my = (y1 + y2) / 2;
  const ang = Math.atan2(my - wy, mx - wx), tx = mx - Math.cos(ang) * 9, ty = my - Math.sin(ang) * 9;
  return R(x1, y1, x2, y2, ref, val, cls) + `<path class="w ${cls}" d="M${wx} ${wy}L${r1(tx)} ${r1(ty)}"/><path class="w ${cls} fillw" d="M${r1(tx)} ${r1(ty)}l${r1(-Math.cos(ang - 0.45) * 9)} ${r1(-Math.sin(ang - 0.45) * 9)}l${r1(Math.cos(ang - 0.45) * 9 - Math.cos(ang + 0.45) * 9)} ${r1(Math.sin(ang - 0.45) * 9 - Math.sin(ang + 0.45) * 9)}Z"/>`;
}
export function ANT(x, y, cls = '') { return `<path class="w ${cls}" d="M${x} ${y}v-34M${x - 12} ${y - 46}L${x} ${y - 34}L${x + 12} ${y - 46}M${x} ${y - 34}v-12"/>`; }

// Tubes. Return {svg, pins}. Envelope circle; electrodes drawn inside.
export function triode(cx, cy, ref, type, r = 30, cls = '') {
  const kx = cx - 12, ky = cy + r1(Math.sqrt(r * r - 144));
  const svg = `<circle class="w env ${cls}" cx="${cx}" cy="${cy}" r="${r}"/>
<path class="w ${cls}" d="M${cx - 14} ${cy - 14}H${cx + 14}M${cx} ${cy - 14}V${cy - r}M${cx - r} ${cy}H${cx - 16}"/>
<path class="w ${cls} grid" d="M${cx - 16} ${cy}H${cx + 14}"/>
<path class="w ${cls}" d="M${cx - 12} ${cy + 14}H${cx + 12}M${kx} ${cy + 14}V${ky}"/>` +
    T(cx + r + 4, cy - r + 6, ref, 'c2 tref', 'start') + T(cx + r + 4, cy - r + 20, type, 'tname', 'start');
  return { svg, pins: { p: [cx, cy - r], g: [cx - r, cy], k: [kx, ky] } };
}
export function pentode(cx, cy, ref, type, r = 34, grids = 3, cls = '') {
  const gy = grids === 3 ? [cy - 6, cy + 3, cy + 12] : [cy - 9, cy - 3, cy + 3, cy + 9, cy + 14];
  const kx = cx - 10, ky = cy + r1(Math.sqrt(r * r - 100));
  const g1y = gy.at(-1), g2y = gy.at(-2);
  let s = `<circle class="w env ${cls}" cx="${cx}" cy="${cy}" r="${r}"/>
<path class="w ${cls}" d="M${cx - 14} ${cy - 18}H${cx + 14}M${cx} ${cy - 18}V${cy - r}M${cx - 12} ${cy + 22}H${cx + 12}M${kx} ${cy + 22}V${ky}"/>`;
  gy.forEach((y) => { s += `<path class="w ${cls} grid" d="M${cx - 16} ${y}H${cx + 16}"/>`; });
  const g1x = cx - r1(Math.sqrt(r * r - (g1y - cy) ** 2)), g2x = cx + r1(Math.sqrt(r * r - (g2y - cy) ** 2));
  s += `<path class="w ${cls}" d="M${g1x} ${g1y}H${cx - 16}M${cx + 16} ${g2y}H${g2x}"/>`;
  // suppressor tied to cathode inside
  s += `<path class="w ${cls} thin" d="M${cx + 16} ${gy[0]}h4V${cy + 22}h-8"/>`;
  const pins = { p: [cx, cy - r], g1: [g1x, g1y], g2: [g2x, g2y], k: [kx, ky] };
  if (grids === 5) { // heptode: oscillator injection grid (g3) exits left above g1
    const gx = cx - r1(Math.sqrt(r * r - (gy[1] - cy) ** 2));
    s += `<path class="w ${cls}" d="M${gx} ${gy[1]}H${cx - 16}"/>`; pins.g3 = [gx, gy[1]];
  }
  s += T(cx + r + 4, cy - r + 6, ref, 'c2 tref', 'start') + T(cx + r + 4, cy - r + 20, type, 'tname', 'start');
  return { svg: s, pins };
}
// vacuum diode: plate on top (anode), cathode below; returns pins a (top), k (bottom)
export function vdiode(cx, cy, ref, cls = '') {
  const r = 17;
  return {
    svg: `<circle class="w env ${cls}" cx="${cx}" cy="${cy}" r="${r}"/><path class="w ${cls}" d="M${cx - 9} ${cy - 6}H${cx + 9}M${cx} ${cy - 6}V${cy - r}M${cx - 9} ${cy + 6}H${cx + 9}M${cx} ${cy + 6}V${cy + r}"/>` + (ref ? T(cx + r + 3, cy + 4, ref, 'c2 tref', 'start') : ''),
    pins: { a: [cx, cy - r], k: [cx, cy + r] },
  };
}
// two coils side by side (transformer). Vertical windings from y1 to y2 at xa and xb.
export function XFMR(xa, xb, y1, y2, n = 4, core = 'iron', cls = '') {
  const mx = (xa + xb) / 2;
  let s = L(xa, y1, xa, y2, n, 1, null, null, cls) + L(xb, y1, xb, y2, n, -1, null, null, cls);
  if (core === 'iron') s += `<path class="w ${cls}" d="M${mx - 3} ${y1 + 4}V${y2 - 4}M${mx + 3} ${y1 + 4}V${y2 - 4}"/>`;
  if (core === 'can') s += `<rect class="w can ${cls}" x="${xa - 18}" y="${y1 - 8}" width="${xb - xa + 36}" height="${y2 - y1 + 16}" rx="4"/>`;
  return s;
}
export function speaker(x, y, cls = '') {
  return `<path class="w ${cls} fillb" d="M${x} ${y - 12}h10v24h-10z"/><path class="w ${cls}" d="M${x + 10} ${y - 12}l16 -14v52l-16 -14"/>`;
}
export function jack(x, y, label, cls = '') {
  return `<circle class="w ${cls} fillb" cx="${x}" cy="${y}" r="6"/><circle class="w ${cls}" cx="${x}" cy="${y}" r="2"/>${T(x, y - 12, label, 'c1')}`;
}
