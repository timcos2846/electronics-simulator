import * as THREE from 'three';

// 1 world unit = one 0.1" (2.54 mm) hole pitch.
export const COLS = 63;
const ROW_Z = { a: 5.5, b: 4.5, c: 3.5, d: 2.5, e: 1.5, f: -1.5, g: -2.5, h: -3.5, i: -4.5, j: -5.5 };
const RAIL_Z = { 'top+': -9.6, 'top-': -8.6, 'bot-': 8.6, 'bot+': 9.6 };
const TOP = 0; // board surface height

export function hole(row, col) {
  const z = ROW_Z[row] ?? RAIL_Z[row];
  if (z === undefined) throw new Error('Unknown row ' + row);
  return new THREE.Vector3(col - (COLS + 1) / 2, TOP, z);
}

// Nearest hole to a point on the board surface, or null.
export function holeAt(p) {
  const col = Math.round(p.x + (COLS + 1) / 2);
  if (col < 1 || col > COLS) return null;
  let best = null, bd = 0.6;
  for (const [row, z] of [...Object.entries(ROW_Z), ...Object.entries(RAIL_Z)]) {
    const d = Math.abs(p.z - z);
    if (d < bd) { bd = d; best = row; }
  }
  return best && Math.abs(p.x - (col - (COLS + 1) / 2)) < 0.6 ? { row: best, col } : null;
}

function boardTexture() {
  const s = 32, W = (COLS + 3) * s, H = 23 * s;
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const g = cv.getContext('2d');
  g.fillStyle = '#f1efe8'; g.fillRect(0, 0, W, H);
  const toPx = (x, z) => [(x + (COLS + 3) / 2) * s, (z + 11.5) * s];
  // centre channel
  let [, y0] = toPx(0, -0.6); let [, y1] = toPx(0, 0.6);
  g.fillStyle = '#d9d6cc'; g.fillRect(0, y0, W, y1 - y0);
  // rail stripes
  const stripe = (z, c) => { const [, y] = toPx(0, z); g.fillStyle = c; g.fillRect(s * 1.5, y - 2, W - s * 3, 4); };
  stripe(-10.4, '#d23b2f'); stripe(-7.8, '#2a5fb0'); stripe(7.8, '#2a5fb0'); stripe(10.4, '#d23b2f');
  const sq = (x, z) => { const [px, py] = toPx(x, z); g.fillStyle = '#2b2a27'; g.fillRect(px - 6, py - 6, 12, 12); };
  for (let c = 1; c <= COLS; c++) {
    const x = c - (COLS + 1) / 2;
    for (const z of Object.values(ROW_Z)) sq(x, z);
    if (c % 6 !== 0 && c > 2 && c < COLS - 1) for (const z of Object.values(RAIL_Z)) sq(x, z);
    if (c % 5 === 0 || c === 1) {
      g.fillStyle = '#8b877c'; g.font = `${s * 0.55}px sans-serif`; g.textAlign = 'center';
      g.fillText(String(c), toPx(x, 0)[0], toPx(x, -6.6)[1]);
      g.fillText(String(c), toPx(x, 0)[0], toPx(x, 7.1)[1]);
    }
  }
  g.font = `${s * 0.55}px sans-serif`; g.fillStyle = '#8b877c';
  for (const [r, z] of Object.entries(ROW_Z)) { const [px, py] = toPx(-(COLS + 1) / 2 - 0.2, z); g.fillText(r, px, py + 6); }
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  return tex;
}

export function makeBreadboard() {
  const w = COLS + 3, d = 23, h = 3.4;
  const side = new THREE.MeshStandardMaterial({ color: 0xe9e6dc, roughness: 0.8 });
  const top = new THREE.MeshStandardMaterial({ map: boardTexture(), roughness: 0.75 });
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), [side, side, top, side, side, side]);
  mesh.position.y = TOP - h / 2;
  mesh.receiveShadow = true;
  return mesh;
}

// --- component builders -------------------------------------------------

const metal = new THREE.MeshStandardMaterial({ color: 0xc9ccd1, metalness: 0.9, roughness: 0.3 });
const LEAD_R = 0.09;

function leadPath(points) {
  const curve = new THREE.CatmullRomCurve3(points, false, 'catmullrom', 0.05);
  return new THREE.Mesh(new THREE.TubeGeometry(curve, 24, LEAD_R, 6), metal);
}

const BAND = ['#111', '#7a4a20', '#d22', '#f80', '#ee0', '#1a1', '#25d', '#a3c', '#888', '#fff'];
export function resistorBands(ohms) {
  const exp = Math.floor(Math.log10(ohms)) - 1;
  const digits = Math.round(ohms / 10 ** exp);
  const d1 = Math.floor(digits / 10) % 10, d2 = digits % 10;
  return [BAND[d1], BAND[d2], BAND[Math.max(0, exp)], '#c9a227'];
}

function bandTexture(ohms) {
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 16;
  const g = cv.getContext('2d');
  g.fillStyle = '#d9c39a'; g.fillRect(0, 0, 256, 16);
  resistorBands(ohms).forEach((c, i) => { g.fillStyle = c; g.fillRect(i === 3 ? 180 : 52 + i * 34, 0, 16, 16); });
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.center.set(0.5, 0.5); t.rotation = Math.PI / 2; // the capsule's own length runs up the texture, so turn the bands to go around it
  return t;
}

// Axial resistor lying flat between two holes.
export function makeResistor(a, b, ohms) {
  const g = new THREE.Group();
  const mid = a.clone().add(b).multiplyScalar(0.5); mid.y = 0.9;
  const dir = b.clone().sub(a); dir.y = 0; const len = dir.length(); dir.normalize();
  const bodyLen = Math.min(2.6, len * 0.6);
  const mat = new THREE.MeshStandardMaterial({ map: bandTexture(ohms), roughness: 0.6 });
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.42, bodyLen - 0.84, 6, 16), mat);
  body.rotation.z = Math.PI / 2;
  const holder = new THREE.Group(); holder.add(body);
  holder.position.copy(mid); holder.rotation.y = -Math.atan2(dir.z, dir.x);
  g.add(holder);
  const ea = mid.clone().addScaledVector(dir, -bodyLen / 2), eb = mid.clone().addScaledVector(dir, bodyLen / 2);
  g.add(leadPath([ea, new THREE.Vector3(a.x, 0.9, a.z), a.clone().setY(0.2), a.clone().setY(-0.8)]));
  g.add(leadPath([eb, new THREE.Vector3(b.x, 0.9, b.z), b.clone().setY(0.2), b.clone().setY(-0.8)]));
  g.userData.setOhms = (o) => { mat.map.dispose(); mat.map = bandTexture(o); mat.needsUpdate = true; };
  body.castShadow = true;
  return g;
}

// Radial electrolytic capacitor standing up; a = + lead, b = - lead.
export function makeElectrolytic(a, b, label = '10µF') {
  const g = new THREE.Group();
  const mid = a.clone().add(b).multiplyScalar(0.5);
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 128;
  const x = cv.getContext('2d');
  x.fillStyle = '#1f4fa8'; x.fillRect(0, 0, 256, 128);
  x.fillStyle = '#c8d4ea'; x.fillRect(150, 0, 40, 128);
  x.fillStyle = '#1f4fa8'; x.font = 'bold 26px sans-serif'; x.fillText('−', 162, 40); x.fillText('−', 162, 100);
  x.fillStyle = '#e8eef8'; x.font = 'bold 30px sans-serif'; x.fillText(label, 20, 74);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.MeshStandardMaterial({ map: t, roughness: 0.4, metalness: 0.2 });
  const can = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.0, 3.2, 32), [mat, metal, metal]);
  can.position.set(mid.x, 2.4, mid.z); can.rotation.y = Math.PI * 0.35; can.castShadow = true;
  g.add(can);
  g.add(leadPath([new THREE.Vector3(a.x * 0.6 + mid.x * 0.4, 0.8, a.z * 0.6 + mid.z * 0.4), a.clone().setY(0.1), a.clone().setY(-0.8)]));
  g.add(leadPath([new THREE.Vector3(b.x * 0.6 + mid.x * 0.4, 0.8, b.z * 0.6 + mid.z * 0.4), b.clone().setY(0.1), b.clone().setY(-0.8)]));
  g.userData.setLabel = (s) => { x.fillStyle = '#1f4fa8'; x.fillRect(0, 0, 148, 128); x.fillStyle = '#e8eef8'; x.fillText(s, 20, 74); t.needsUpdate = true; };
  return g;
}

// 5 mm LED; a = anode (long leg), b = cathode. Returns group with setBrightness(0..1).
export function makeLED(a, b, color = 0xff2a1a) {
  const g = new THREE.Group();
  const mid = a.clone().add(b).multiplyScalar(0.5);
  const mat = new THREE.MeshPhysicalMaterial({ color, emissive: color, emissiveIntensity: 0.02, transmission: 0.3, roughness: 0.25, transparent: true, opacity: 0.85 });
  const dome = new THREE.Mesh(new THREE.CapsuleGeometry(0.98, 1.4, 8, 24), mat);
  dome.position.set(mid.x, 2.5, mid.z);
  const rim = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.15, 0.3, 24), mat);
  rim.position.set(mid.x, 1.35, mid.z);
  g.add(dome, rim);
  g.add(leadPath([new THREE.Vector3(a.x * 0.5 + mid.x * 0.5, 1.2, mid.z), a.clone().setY(0.1), a.clone().setY(-0.8)]));
  g.add(leadPath([new THREE.Vector3(b.x * 0.5 + mid.x * 0.5, 1.2, mid.z), b.clone().setY(0.1), b.clone().setY(-0.8)]));
  const light = new THREE.PointLight(color, 0, 30, 1.6);
  light.position.set(mid.x, 3.2, mid.z);
  g.add(light);
  g.userData.setBurned = (b) => {
    mat.color.set(b ? 0x3a2a26 : color); mat.emissive.set(b ? 0x000000 : color); mat.opacity = b ? 1 : 0.85;
  };
  g.userData.setBrightness = (k) => {
    mat.emissiveIntensity = 0.02 + 3.5 * k;
    light.intensity = 60 * k;
  };
  return g;
}

// Makes a part look scorched, and back.
const scorch = (mats) => { const was = mats.map((m) => m.color.getHex()); return (b) => mats.forEach((m, i) => m.color.set(b ? 0x4a2c1c : was[i])); };

// Power diode such as the 1N4001, lying flat; a = anode, b = cathode. The silver band marks the cathode end.
export function makeDiode(a, b) {
  const g = new THREE.Group();
  const mid = a.clone().add(b).multiplyScalar(0.5); mid.y = 0.9;
  const dir = b.clone().sub(a); dir.y = 0; const len = dir.length(); dir.normalize();
  const bodyLen = Math.min(2.1, len * 0.6);
  const black = new THREE.MeshStandardMaterial({ color: 0x232326, roughness: 0.5 });
  const silver = new THREE.MeshStandardMaterial({ color: 0xe4e7ea, roughness: 0.45 });
  const holder = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, bodyLen, 24), black);
  const band = new THREE.Mesh(new THREE.CylinderGeometry(0.565, 0.565, bodyLen * 0.2, 24), silver);
  body.rotation.z = band.rotation.z = Math.PI / 2; band.position.x = bodyLen * 0.3; body.castShadow = true;
  holder.add(body, band); holder.position.copy(mid); holder.rotation.y = -Math.atan2(dir.z, dir.x);
  g.add(holder);
  for (const [p, s] of [[a, -1], [b, 1]]) g.add(leadPath([mid.clone().addScaledVector(dir, s * bodyLen / 2), new THREE.Vector3(p.x, 0.9, p.z), p.clone().setY(0.2), p.clone().setY(-0.8)]));
  g.userData.setBurned = scorch([black]);
  return g;
}

// Small transistor in a TO-92 case (2N3904). Seen from the flat face, with the legs down, they are emitter, base,
// collector from left to right, so swapping e and c turns the whole part around.
export function makeTransistor(e, b, c, text = '2N3904') {
  const g = new THREE.Group(), R = 0.95, FLAT = 0.55;
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 256;
  const x = cv.getContext('2d');
  x.fillStyle = '#1b1b1d'; x.fillRect(0, 0, 256, 256);
  x.fillStyle = '#d5d5da'; x.font = 'bold 54px sans-serif'; x.textAlign = 'center'; x.fillText(text.slice(0, 2), 128, 92); x.fillText(text.slice(2), 128, 152);
  x.font = 'bold 52px sans-serif'; ['E', 'B', 'C'].forEach((s, i) => x.fillText(s, 48 + i * 80, 232));
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace;
  const black = new THREE.MeshStandardMaterial({ color: 0x1b1b1d, roughness: 0.55 }), face = new THREE.MeshStandardMaterial({ map: t, roughness: 0.55 });
  const half = Math.sqrt(R * R - FLAT * FLAT), at = Math.asin(FLAT / R);
  const shape = new THREE.Shape(); shape.absarc(0, 0, R, -at, Math.PI + at, false); shape.closePath(); // flat edge at y = -FLAT
  const body = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth: 1.9, bevelEnabled: false, curveSegments: 24 }), black);
  body.rotation.x = -Math.PI / 2; body.castShadow = true; // now the flat edge looks toward +z
  const label = new THREE.Mesh(new THREE.PlaneGeometry(half * 2, 1.9), face);
  label.position.set(0, 0.95, FLAT + 0.01);
  const holder = new THREE.Group(); holder.add(body, label);
  const dir = c.clone().sub(e);
  holder.position.set(b.x, 1.5, b.z); holder.rotation.y = -Math.atan2(dir.z, dir.x);
  g.add(holder);
  const u = dir.clone().setY(0).normalize();
  [e, b, c].forEach((p, i) => g.add(leadPath([new THREE.Vector3(b.x, 1.55, b.z).addScaledVector(u, (i - 1) * 0.5), new THREE.Vector3(p.x, 0.9, p.z), p.clone().setY(0.1), p.clone().setY(-0.8)])));
  g.userData.setBurned = scorch([black, face]);
  return g;
}

function chipLabel(text) {
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 128;
  const g = cv.getContext('2d');
  g.fillStyle = '#1b1b1d'; g.fillRect(0, 0, 256, 128);
  g.fillStyle = '#9a9aa0'; g.font = 'bold 40px sans-serif'; g.textAlign = 'center';
  g.fillText(text, 128, 78);
  g.beginPath(); g.arc(26, 102, 9, 0, Math.PI * 2); g.fillStyle = '#111'; g.fill();
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
}

// DIP package straddling the centre channel. firstCol = column of pin 1.
export function makeDIP(firstCol, pins = 8, text = 'NE555') {
  const g = new THREE.Group();
  const n = pins / 2, len = n, x0 = hole('e', firstCol).x;
  const body = new THREE.MeshStandardMaterial({ color: 0x1b1b1d, roughness: 0.55 });
  const lbl = new THREE.MeshStandardMaterial({ map: chipLabel(text), roughness: 0.55 });
  const box = new THREE.Mesh(new THREE.BoxGeometry(len, 1.3, 2.4), [body, body, lbl, body, body, body]);
  box.position.set(x0 + (n - 1) / 2, 1.1, 0); box.castShadow = true;
  g.add(box);
  const notch = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 0.05, 16), new THREE.MeshStandardMaterial({ color: 0x0a0a0a }));
  notch.position.set(x0 - 0.5 + 0.02, 1.76, 0); notch.scale.set(1, 1, 1);
  const pinGeo = new THREE.BoxGeometry(0.35, 1.4, 0.12);
  for (let i = 0; i < n; i++) {
    for (const [row, z] of [['e', 1.4], ['f', -1.4]]) {
      const p = new THREE.Mesh(pinGeo, metal); p.position.set(x0 + i, 0.15, z * 0.95); g.add(p);
    }
  }
  return g;
}

// Hook-up wire between two holes, arched.
export function makeWire(a, b, color, height) {
  const dist = a.distanceTo(b);
  const h = height ?? Math.min(1.2 + dist * 0.12, 5);
  const pts = [a.clone().setY(-0.6), a.clone().setY(0.4),
    a.clone().lerp(b, 0.25).setY(h), a.clone().lerp(b, 0.75).setY(h),
    b.clone().setY(0.4), b.clone().setY(-0.6)];
  const curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal');
  const m = new THREE.Mesh(new THREE.TubeGeometry(curve, 64, 0.22, 8),
    new THREE.MeshStandardMaterial({ color, roughness: 0.5 }));
  m.castShadow = true;
  return m;
}

// 9 V battery sitting on the bench left of the board.
export function makeBattery(pos) {
  const g = new THREE.Group();
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 128;
  const x = cv.getContext('2d');
  x.fillStyle = '#1d1d1f'; x.fillRect(0, 0, 256, 128);
  x.fillStyle = '#e0a526'; x.fillRect(0, 0, 256, 44);
  x.fillStyle = '#1d1d1f'; x.font = 'bold 34px sans-serif'; x.fillText('9V', 18, 34);
  x.fillStyle = '#e0a526'; x.font = 'bold 28px sans-serif'; x.fillText('POWER CELL', 18, 92);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace;
  const label = new THREE.MeshStandardMaterial({ map: t, roughness: 0.5 });
  const plain = new THREE.MeshStandardMaterial({ color: 0x1d1d1f, roughness: 0.5 });
  const box = new THREE.Mesh(new THREE.BoxGeometry(10.4, 6.9, 19.1), [plain, plain, label, plain, plain, plain]);
  box.position.set(pos.x, -3.4 + 3.45, pos.z); box.castShadow = true;
  g.add(box);
  const snapMat = new THREE.MeshStandardMaterial({ color: 0xb8bcc2, metalness: 0.9, roughness: 0.3 });
  const plus = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 1.2, 6), snapMat);
  const minus = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, 1.2, 8), snapMat);
  plus.rotation.x = minus.rotation.x = Math.PI / 2;
  plus.position.set(pos.x - 2.5, 0, pos.z - 10.1); minus.position.set(pos.x + 2.5, 0, pos.z - 10.1);
  g.add(plus, minus);
  g.userData.plus = plus.position.clone(); g.userData.minus = minus.position.clone();
  return g;
}

// --- X-ray view -----------------------------------------------------------
// The metal spring clips under the plastic: one 5-hole clip per column on each
// side of the centre gap, and one long clip per power rail. The keys match
// stripOf() in circuit/netlist.js, so a net can light up its clips.
export function makeXray(board) {
  const group = new THREE.Group(); group.visible = false;
  const base = new THREE.MeshStandardMaterial({ color: 0xc8ccd2, metalness: 0.85, roughness: 0.35, emissive: 0x222428 });
  const hot = new THREE.MeshStandardMaterial({ color: 0xffd23f, metalness: 0.4, roughness: 0.4, emissive: 0xffa000, emissiveIntensity: 0.9 });
  const warm = new THREE.MeshStandardMaterial({ color: 0xffb347, metalness: 0.5, roughness: 0.4, emissive: 0x7a4a00, emissiveIntensity: 0.8 });
  const clips = new Map();
  const add = (key, x0, x1, z0, z1) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, 0.35, z1 - z0), base);
    m.position.set((x0 + x1) / 2, -0.55, (z0 + z1) / 2); group.add(m); clips.set(key, m);
  };
  for (let c = 1; c <= COLS; c++) {
    const x = c - (COLS + 1) / 2;
    add(`${c}L`, x - 0.28, x + 0.28, 1.5 - 0.42, 5.5 + 0.42);
    add(`${c}U`, x - 0.28, x + 0.28, -5.5 - 0.42, -1.5 + 0.42);
  }
  const x0 = 3 - (COLS + 1) / 2 - 0.4, x1 = (COLS - 2) - (COLS + 1) / 2 + 0.4;
  for (const [k, z] of Object.entries(RAIL_Z)) add(k, x0, x1, z - 0.3, z + 0.3);

  const mats = [board.material].flat();
  const saved = mats.map((m) => ({ t: m.transparent, o: m.opacity, d: m.depthWrite }));
  return {
    group,
    get on() { return group.visible; },
    set(on) {
      group.visible = on;
      mats.forEach((m, i) => { m.transparent = on || saved[i].t; m.opacity = on ? 0.28 : saved[i].o; m.depthWrite = on ? false : saved[i].d; m.needsUpdate = true; });
      board.castShadow = !on; board.receiveShadow = !on;
    },
    // main: clip keys to glow bright; also: keys joined to them by wires or parts.
    light(main = [], also = []) {
      const a = new Set(main), b = new Set(also);
      for (const [k, m] of clips) m.material = a.has(k) ? hot : b.has(k) ? warm : base;
    },
  };
}
