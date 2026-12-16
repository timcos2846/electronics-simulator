import * as THREE from 'three';
import { makeResistor } from './breadboard.js';

// Open-top guitar-amp chassis with a turret board, one 12AX7, filter cap,
// power transformer and front-panel controls. Units match the breadboard scene.
export const steel = new THREE.MeshStandardMaterial({ color: 0xb9bec4, metalness: 0.85, roughness: 0.35 });
export const brass = new THREE.MeshStandardMaterial({ color: 0xd2a24c, metalness: 0.9, roughness: 0.3 });
export const black = new THREE.MeshStandardMaterial({ color: 0x18181a, roughness: 0.6 });
export const Y = 1.2; // top of turret board

// Turret positions (x, z). Names that are test points match TEST_POINTS in circuit/tube.js.
export const TURRETS = {
  'B+': [-22, -2], 'B+ 2': [-6, -2], 'B+ 3': [16, -2],
  'V1a grid': [-14, 5], 'V1a plate': [-6, 5], 'C2 out': [3, 5], 'V1b grid': [9, 5], 'V1b plate': [16, 5], output: [28, 5],
  'V1a cathode': [-6, 12], 'V1b cathode': [16, 12],
  ground: [-22, 18], 'gnd a': [-14, 18], 'gnd b': [-6, 18], 'gnd c': [16, 18], 'gnd d': [28, 18],
};
export const TP_ALIAS = { 'B+ 2': 'B+', 'B+ 3': 'B+', 'gnd a': 'ground', 'gnd b': 'ground', 'gnd c': 'ground', 'gnd d': 'ground' };
const T = (name, y = Y + 2) => new THREE.Vector3(TURRETS[name][0], y, TURRETS[name][1]);

export function label(text, w, h, bg, fg, font) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  const g = cv.getContext('2d'); g.fillStyle = bg; g.fillRect(0, 0, w, h);
  g.fillStyle = fg; g.font = font; g.textAlign = 'center'; g.textBaseline = 'middle';
  text.split('\n').forEach((t, i, a) => g.fillText(t, w / 2, h / 2 + (i - (a.length - 1) / 2) * parseInt(font.match(/(\d+)px/)[1]) * 1.15));
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; return tex;
}

export function wire(points, color, r = 0.25) {
  const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), 48, r, 8), new THREE.MeshStandardMaterial({ color, roughness: 0.5 }));
  m.castShadow = true; return m;
}
export const hop = (a, b, h = 2.5) => [a.clone(), a.clone().setY(a.y + h), b.clone().setY(b.y + h), b.clone()];

// Radial cap standing beside two turrets.
export function radialCap(a, b, offset, color, text, r = 1.1, h = 3.2) {
  const g = new THREE.Group();
  const mid = a.clone().add(b).multiplyScalar(0.5).add(offset);
  const can = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 24), new THREE.MeshStandardMaterial({ map: label(text, 128, 64, color, '#eef', 'bold 20px sans-serif'), roughness: 0.4 }));
  can.position.copy(mid).setY(Y + h / 2 + 0.3); can.castShadow = true;
  g.add(can);
  const lead = new THREE.MeshStandardMaterial({ color: 0xc9ccd1, metalness: 0.9, roughness: 0.3 });
  for (const p of [a, b]) {
    const curve = new THREE.CatmullRomCurve3([mid.clone().setY(Y + 0.4), mid.clone().lerp(p, 0.5).setY(Y + 0.8), p.clone().setY(Y + 1.8)]);
    g.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 12, 0.09, 6), lead));
  }
  return g;
}

// Axial film cap ("orange drop" style) between two turrets.
export function filmCap(a, b, text) {
  const g = new THREE.Group();
  const mid = a.clone().add(b).multiplyScalar(0.5); mid.y = Y + 2.6;
  const dir = b.clone().sub(a); const len = dir.length(); dir.normalize();
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(1.0, Math.min(3, len * 0.5), 6, 16), new THREE.MeshStandardMaterial({ map: label(text, 128, 64, '#e8862a', '#2a1404', 'bold 22px sans-serif'), roughness: 0.5 }));
  body.rotation.z = Math.PI / 2;
  const holder = new THREE.Group(); holder.add(body); holder.position.copy(mid); holder.rotation.y = -Math.atan2(dir.z, dir.x);
  g.add(holder); body.castShadow = true;
  const lead = new THREE.MeshStandardMaterial({ color: 0xc9ccd1, metalness: 0.9, roughness: 0.3 });
  g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.LineCurve3(a.clone().setY(Y + 2), b.clone().setY(Y + 2)), 4, 0.09, 6), lead));
  return g;
}

export function make12AX7(pos) {
  const g = new THREE.Group();
  g.position.copy(pos);
  const socket = new THREE.Mesh(new THREE.CylinderGeometry(5, 5, 1.2, 32), black); socket.position.y = 0.6; g.add(socket);
  const base = new THREE.Mesh(new THREE.CylinderGeometry(4.3, 4.3, 1.5, 32), black); base.position.y = 1.9; g.add(base);
  const glass = new THREE.MeshPhysicalMaterial({ color: 0xffffff, transmission: 0.92, roughness: 0.04, thickness: 0.3, transparent: true, opacity: 0.35, metalness: 0 });
  const env = new THREE.Mesh(new THREE.CylinderGeometry(4.3, 4.3, 15, 40, 1, true), glass); env.position.y = 10.1; g.add(env);
  const dome = new THREE.Mesh(new THREE.SphereGeometry(4.3, 40, 16, 0, Math.PI * 2, 0, Math.PI / 2), glass); dome.position.y = 17.6; g.add(dome);
  const getter = new THREE.Mesh(new THREE.SphereGeometry(4.15, 32, 12, 0, Math.PI * 2, 0, Math.PI / 4), new THREE.MeshStandardMaterial({ color: 0x8a8f96, metalness: 1, roughness: 0.15 }));
  getter.position.y = 17.7; g.add(getter);
  const plateMat = new THREE.MeshStandardMaterial({ color: 0x4a4d52, metalness: 0.6, roughness: 0.5 });
  const heaterMat = new THREE.MeshStandardMaterial({ color: 0x331a0a, emissive: 0xff7a1a, emissiveIntensity: 0 });
  for (const sx of [-1.5, 1.5]) {
    for (const sz of [-0.9, 0.9]) {
      const plate = new THREE.Mesh(new THREE.BoxGeometry(2.2, 8, 0.25), plateMat);
      plate.position.set(sx, 9.5, sz); g.add(plate);
    }
    const heater = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 7, 8), heaterMat);
    heater.position.set(sx, 9.5, 0); g.add(heater);
    for (const sz of [-0.45, 0.45]) {
      const grid = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 7.5, 4), plateMat);
      grid.position.set(sx, 9.5, sz); g.add(grid);
    }
  }
  const mica = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.2, 0.12, 24), new THREE.MeshStandardMaterial({ color: 0x8c8679, roughness: 0.8, transparent: true, opacity: 0.6 }));
  mica.position.y = 13.8; g.add(mica);
  const glow = new THREE.PointLight(0xff8a2a, 0, 28, 1.8); glow.position.y = 9.5; g.add(glow);
  // soft orange halo so the warm-up is visible from any angle
  const haloMat = new THREE.MeshBasicMaterial({ color: 0xff7a1a, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
  for (const sx of [-1.5, 1.5]) { const halo = new THREE.Mesh(new THREE.SphereGeometry(1.6, 20, 12), haloMat); halo.scale.set(1, 2.6, 1); halo.position.set(sx, 9.5, 0); g.add(halo); }
  g.userData.setHeat = (h) => { heaterMat.emissiveIntensity = 4 * h; glow.intensity = 45 * h * h; haloMat.opacity = 0.5 * h * h; };
  g.userData.pin = (i) => new THREE.Vector3(pos.x + 5.2 * Math.cos((i / 9) * Math.PI * 2), 0.6, pos.z + 5.2 * Math.sin((i / 9) * Math.PI * 2));
  return g;
}

export function buildTubeBench(values) {
  const group = new THREE.Group();
  const parts = {}, turrets = [];
  // chassis
  const chassis = new THREE.Mesh(new THREE.BoxGeometry(92, 8, 44), steel);
  chassis.position.set(0, -4, 2); chassis.receiveShadow = true; group.add(chassis);
  const fcv = document.createElement('canvas'); fcv.width = 1840; fcv.height = 200;
  const fg = fcv.getContext('2d'); fg.fillStyle = '#1d1f22'; fg.fillRect(0, 0, 1840, 200);
  fg.fillStyle = '#e8d9b0'; fg.font = 'bold 34px sans-serif'; fg.textAlign = 'center';
  for (const [t, x] of [['INPUT', -30], ['VOLUME', 4], ['OUTPUT', 22], ['POWER', 32], ['ON', 38]]) fg.fillText(t, (x + 46) * 20, 175);
  const ftex = new THREE.CanvasTexture(fcv); ftex.colorSpace = THREE.SRGBColorSpace;
  const front = new THREE.Mesh(new THREE.BoxGeometry(92, 10, 0.6), new THREE.MeshStandardMaterial({ map: ftex, roughness: 0.5 }));
  front.position.set(0, -3, 24.3); group.add(front);
  // turret board
  const board = new THREE.Mesh(new THREE.BoxGeometry(62, 1.2, 26), new THREE.MeshStandardMaterial({ color: 0x6b3f1f, roughness: 0.7 }));
  board.position.set(3, Y - 0.6, 8); board.receiveShadow = true; group.add(board);
  for (const [name, [x, z]] of Object.entries(TURRETS)) {
    const t = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.75, 2.4, 14), brass);
    t.position.set(x, Y + 1.2, z); t.castShadow = true;
    const tp = name in TP_ALIAS ? TP_ALIAS[name] : name;
    t.userData.tp = tp; turrets.push(t); group.add(t);
  }
  // buses
  group.add(wire([T('B+'), T('B+ 2'), T('B+ 3')].map((p) => p.setY(Y + 2.2)), 0xd8352a, 0.22));
  group.add(wire([T('ground'), T('gnd a'), T('gnd b'), T('gnd c'), T('gnd d')].map((p) => p.setY(Y + 2.2)), 0xd0d3d8, 0.14));
  // parts
  const R = (a, b, ohms, ref) => { const o = makeResistor(T(a, 0), T(b, 0), ohms); o.position.y = Y + 1.9; group.add(o); if (ref) parts[ref] = o; return o; };
  R('B+ 2', 'V1a plate', 100e3, 'Rp1');
  R('B+ 3', 'V1b plate', 100e3, 'Rp2');
  R('V1a cathode', 'gnd b', values.rk1, 'Rk1');
  R('V1b cathode', 'gnd c', 1500, 'Rk2');
  R('V1a grid', 'gnd a', 1e6, 'Rg1');
  R('output', 'gnd d', 1e6, 'Rl');
  group.add(radialCap(T('V1a cathode'), T('gnd b'), new THREE.Vector3(3.2, 0, 0), '#2a4f9a', '22µ'));
  group.add(radialCap(T('V1b cathode'), T('gnd c'), new THREE.Vector3(3.2, 0, 0), '#2a4f9a', '22µ'));
  parts.C2 = filmCap(T('V1a plate'), T('C2 out'), '.022'); group.add(parts.C2);
  group.add(filmCap(T('V1b plate'), T('output'), '.022'));
  // tube and its flying leads
  const tube = make12AX7(new THREE.Vector3(-2, 0, -14)); group.add(tube); parts.V1 = tube;
  const leads = [[1, 'V1b plate', 0x2f6fd6], [2, 'V1b grid', 0xe8b923], [3, 'V1b cathode', 0x2fa04a], [6, 'V1a plate', 0x2f6fd6], [7, 'V1a grid', 0xe8b923], [8, 'V1a cathode', 0x2fa04a]];
  for (const [pin, to, col] of leads) group.add(wire(hop(tube.userData.pin(pin), T(to, Y + 2.2), 3), col, 0.2));
  // filter cap, bleeder, transformer, HV sticker
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.2, 12, 32), new THREE.MeshStandardMaterial({ map: label('47µF\n450V', 256, 128, '#3b3f46', '#f0f0f0', 'bold 40px sans-serif'), metalness: 0.5, roughness: 0.35 }));
  cap.position.set(-24, 6, -14); cap.castShadow = true; group.add(cap);
  group.add(wire(hop(new THREE.Vector3(-24, 12, -14), T('B+', Y + 2.2), 2), 0xd8352a, 0.25));
  const xfmr = new THREE.Mesh(new THREE.BoxGeometry(14, 12, 12), black); xfmr.position.set(-38, 6, -10); xfmr.castShadow = true; group.add(xfmr);
  const bell = new THREE.Mesh(new THREE.BoxGeometry(15, 4, 13), steel); bell.position.set(-38, 12.5, -10); group.add(bell);
  const hv = new THREE.Mesh(new THREE.PlaneGeometry(10, 5), new THREE.MeshStandardMaterial({ map: label('DANGER\n300 V', 256, 128, '#f2c200', '#111', 'bold 46px sans-serif') }));
  hv.rotation.x = -Math.PI / 2; hv.position.set(-24, 0.05, -4); group.add(hv);
  group.add(wire([new THREE.Vector3(-32, 10, -10), new THREE.Vector3(-20, 6, -18), new THREE.Vector3(-8, 3, -18), tube.userData.pin(4)], 0x2fa04a, 0.18));
  // front panel: input jack, volume pot, power switch, pilot light
  const jack = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.4, 1.5, 20), steel); jack.rotation.x = Math.PI / 2; jack.position.set(-30, -2, 25); group.add(jack);
  group.add(wire([new THREE.Vector3(-30, -1, 23), new THREE.Vector3(-28, 3, 18), new THREE.Vector3(-18, 4, 8), T('V1a grid', Y + 2.2)], 0x777777, 0.22));
  const knob = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.4, 2.2, 24), black); knob.rotation.x = Math.PI / 2; knob.position.set(4, -2.5, 25.6); group.add(knob);
  const pointer = new THREE.Mesh(new THREE.BoxGeometry(0.3, 1.8, 0.3), new THREE.MeshStandardMaterial({ color: 0xf0f0f0 })); pointer.position.set(0, 0.9, 1.15); knob.add(pointer);
  parts.knob = knob;
  group.add(wire(hop(T('C2 out', Y + 2.2), new THREE.Vector3(3, 1, 22), 2), 0x777777, 0.2));
  group.add(wire(hop(new THREE.Vector3(5, 1, 22), T('V1b grid', Y + 2.2), 2), 0xe8b923, 0.2));
  const jewelMat = new THREE.MeshStandardMaterial({ color: 0x5a0a0a, emissive: 0xff2010, emissiveIntensity: 0, roughness: 0.2 });
  const jewel = new THREE.Mesh(new THREE.SphereGeometry(1.1, 20, 12), jewelMat); jewel.position.set(38, -1.5, 24.8); group.add(jewel);
  const sw = new THREE.Mesh(new THREE.BoxGeometry(0.6, 2.6, 1.4), steel); sw.position.set(32, -2.5, 25.2); group.add(sw);
  parts.setPower = (on) => { jewelMat.emissiveIntensity = on ? 3 : 0; sw.rotation.x = on ? -0.5 : 0.5; };
  parts.setVolume = (v) => { knob.rotation.z = -(v - 0.5) * 4.6; };
  // output jack
  const ojack = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.4, 1.5, 20), steel); ojack.rotation.x = Math.PI / 2; ojack.position.set(22, -2, 25); group.add(ojack);
  group.add(wire([T('output', Y + 2.2), new THREE.Vector3(28, 4, 16), new THREE.Vector3(22, -1, 23)], 0x777777, 0.22));
  return { group, parts, turrets, tpPosition: (name) => { const e = Object.entries(TURRETS).find(([n]) => (n in TP_ALIAS ? TP_ALIAS[n] : n) === name); return T(e[0], Y + 2.4); } };
}
