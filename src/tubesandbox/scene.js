// 3D chassis for the tube sandbox: a blank turret board with B+ and ground
// buses, a 12AX7 socket with its lugs, power supply parts and the jacks.
import * as THREE from 'three';
import { makeResistor } from '../scene/breadboard.js';
import { steel, brass, black, Y, label, wire, hop, radialCap, filmCap, make12AX7 } from '../scene/tubebench.js';
import { POINTS, COLS, TUBE_POS } from './model.js';

const top = (name) => (POINTS[name].kind === 'socket' ? 1.4 : Y + 2.4);
export const P = (name, y) => new THREE.Vector3(POINTS[name].x, y ?? top(name), POINTS[name].z);

function boardTexture() {
  const W = 1560, H = 640, s = 20; // 20 px per unit, board is 78 x 32 units
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const g = cv.getContext('2d');
  g.fillStyle = '#6b3f1f'; g.fillRect(0, 0, W, H);
  g.strokeStyle = 'rgba(0,0,0,.12)'; for (let y = 0; y < H; y += 9) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y + 4); g.stroke(); }
  const px = (x, z) => [(x + 35) * s, (z + 8) * s];
  g.font = 'bold 22px sans-serif'; g.textAlign = 'center'; g.fillStyle = '#f3dcb5';
  for (let i = 0; i < COLS; i++) { const [x] = px(POINTS[`A${i + 1}`].x, 0); g.fillText(String(i + 1), x, px(0, -7.2)[1]); }
  const rowLab = (txt, z, col = '#f3dcb5') => { g.fillStyle = col; const [x, y] = px(-31.5, z); g.fillText(txt, x, y + 8); };
  rowLab('B+', -4, '#ff8f7f'); rowLab('A', 4); rowLab('B', 12); rowLab('GND', 20, '#d6dbe0');
  g.fillStyle = '#f3dcb5'; g.font = 'bold 24px sans-serif';
  g.fillText('IN', ...px(-31, 12.6)); g.fillText('OUT', ...px(40, 12.6));
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; return tex;
}

// Builds the chassis plus the learner's items. values: { bplus }.
export function buildTubeSandbox(items, values) {
  const group = new THREE.Group();
  const parts = {}, turrets = [];
  const chassis = new THREE.Mesh(new THREE.BoxGeometry(98, 8, 50), steel);
  chassis.position.set(4, -4, 0); chassis.receiveShadow = true; group.add(chassis);
  const board = new THREE.Mesh(new THREE.BoxGeometry(78, 1.2, 32), [black, black, new THREE.MeshStandardMaterial({ map: boardTexture(), roughness: 0.75 }), black, black, black]);
  board.position.set(4, Y - 0.6, 8); board.receiveShadow = true; group.add(board);
  const tGeo = new THREE.CylinderGeometry(0.6, 0.75, 2.4, 14);
  for (const [name, p] of Object.entries(POINTS)) {
    let t;
    if (p.kind === 'socket') {
      t = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.2, 1.1), brass); t.position.set(p.x, 0.8, p.z);
    } else {
      t = new THREE.Mesh(tGeo, brass); t.position.set(p.x, Y + 1.2, p.z); t.castShadow = true;
    }
    t.userData.tp = name; turrets.push(t); group.add(t);
  }
  // name tags beside the socket lugs, so learners can tell plate from grid
  for (const [name, p] of Object.entries(POINTS)) {
    if (p.kind !== 'socket') continue;
    const dx = p.x - TUBE_POS.x, dz = p.z - TUBE_POS.z, d = Math.hypot(dx, dz);
    const tag = new THREE.Mesh(new THREE.PlaneGeometry(7.5, 2.2), new THREE.MeshBasicMaterial({ map: label(name.replace('cathode', 'cath.'), 300, 88, '#1d1f22', '#ffd23f', 'bold 34px sans-serif'), transparent: true }));
    tag.rotation.x = -Math.PI / 2; tag.position.set(p.x + (dx / d) * 5, 0.06, p.z + (dz / d) * 3.6);
    group.add(tag);
  }
  const bus = (prefix, color, r) => group.add(wire(Array.from({ length: COLS }, (_, i) => P(`${prefix}${i + 1}`, Y + 2.2)), color, r));
  bus('B+', 0xd8352a, 0.22); bus('GND', 0xd0d3d8, 0.16);

  // tube, heater leads, filter cap, transformer
  const tube = make12AX7(new THREE.Vector3(TUBE_POS.x, 0, TUBE_POS.z)); group.add(tube); parts.V1 = tube;
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.2, 12, 32), new THREE.MeshStandardMaterial({ map: label(`47µF\n450V`, 256, 128, '#3b3f46', '#f0f0f0', 'bold 40px sans-serif'), metalness: 0.5, roughness: 0.35 }));
  cap.position.set(-26, 6, -15); cap.castShadow = true; group.add(cap);
  group.add(wire(hop(new THREE.Vector3(-26, 12, -15), P('B+1', Y + 2.2), 2), 0xd8352a, 0.25));
  const xfmr = new THREE.Mesh(new THREE.BoxGeometry(14, 12, 12), black); xfmr.position.set(-38, 6, -12); xfmr.castShadow = true; group.add(xfmr);
  const bell = new THREE.Mesh(new THREE.BoxGeometry(15, 4, 13), steel); bell.position.set(-38, 12.5, -12); group.add(bell);
  group.add(wire([new THREE.Vector3(-32, 10, -12), new THREE.Vector3(-20, 6, -20), new THREE.Vector3(-8, 3, -20), tube.userData.pin(4)], 0x2fa04a, 0.18));
  const hv = new THREE.Mesh(new THREE.PlaneGeometry(10, 5), new THREE.MeshStandardMaterial({ map: label(`DANGER\n${values.bplus} V`, 256, 128, '#f2c200', '#111', 'bold 46px sans-serif') }));
  hv.rotation.x = -Math.PI / 2; hv.position.set(-14, 0.05, -20); group.add(hv);

  // front panel: input and output jacks, power switch, pilot light
  const jack = (x) => { const j = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.4, 1.5, 20), steel); j.rotation.x = Math.PI / 2; j.position.set(x, -2, 25.2); group.add(j); };
  jack(-31); jack(38);
  group.add(wire([new THREE.Vector3(-31, -1, 24), new THREE.Vector3(-31, 3, 18), P('IN', Y + 2.2)], 0x777777, 0.22));
  group.add(wire([P('OUT', Y + 2.2), new THREE.Vector3(39, 3, 18), new THREE.Vector3(38, -1, 24)], 0x777777, 0.22));
  const plate = new THREE.Mesh(new THREE.PlaneGeometry(98, 8), new THREE.MeshStandardMaterial({ map: label('INPUT                                                                    OUTPUT       POWER   ON', 1960, 160, '#1d1f22', '#e8d9b0', 'bold 40px sans-serif'), roughness: 0.5 }));
  plate.position.set(4, -4, 25.05); group.add(plate);
  const jewelMat = new THREE.MeshStandardMaterial({ color: 0x5a0a0a, emissive: 0xff2010, emissiveIntensity: 0, roughness: 0.2 });
  const jewel = new THREE.Mesh(new THREE.SphereGeometry(1.1, 20, 12), jewelMat); jewel.position.set(48, -1.5, 25.4); group.add(jewel);
  const sw = new THREE.Mesh(new THREE.BoxGeometry(0.6, 2.6, 1.4), steel); sw.position.set(44, -2.5, 25.6); group.add(sw);
  parts.setPower = (on) => { jewelMat.emissiveIntensity = on ? 3 : 0; sw.rotation.x = on ? -0.5 : 0.5; };
  parts.setVolume = () => {};

  // the learner's items
  for (const it of items) {
    const o = buildItem(it);
    o.userData.ref = it.ref; parts[it.ref] = o; group.add(o);
  }
  return { group, parts, turrets, tpPosition: (name) => P(name) };
}

export function buildItem(it) {
  const [a, b] = it.pins;
  if (it.type === 'wire') return wire(hop(P(a, top(a) - 0.2), P(b, top(b) - 0.2), 2.2), it.color ?? 0xe8b923, 0.2);
  if (it.type === 'R') {
    const o = makeResistor(P(a, 0), P(b, 0), it.value);
    o.position.y = Math.max(top(a), top(b)) - 0.5;
    return o;
  }
  if (it.type === 'film') return filmCap(P(a, 0), P(b, 0), fmtNF(it.value));
  // electrolytic: standing can beside the two points, + lead first
  const g = radialCap(P(a, 0), P(b, 0), new THREE.Vector3(0, 0, 2.6), '#2a4f9a', `${+(it.value * 1e6).toFixed(1)}µ+`);
  return g;
}

const fmtNF = (c) => (c >= 1e-8 ? '.' + String(Math.round(c * 1e9)).padStart(3, '0').replace(/0+$/, '') : `${+(c * 1e9).toFixed(1)}n`);

// Hover and first-lead markers that sit on a turret.
export function makeTurretMarkers(scene) {
  const geo = new THREE.RingGeometry(0.9, 1.4, 28).rotateX(-Math.PI / 2);
  const ring = (color) => { const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.95, depthTest: false })); m.renderOrder = 10; m.visible = false; scene.add(m); return m; };
  const hover = ring(0xffb347), anchor = ring(0x6fd39a);
  const put = (m, name) => { m.visible = !!name; if (name) m.position.copy(P(name)).setY(top(name) + 0.1); };
  return { hover: (n) => put(hover, n), anchor: (n) => put(anchor, n) };
}
