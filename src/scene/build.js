import * as THREE from 'three';
import { hole, makeResistor, makeElectrolytic, makeLED, makeDiode, makeTransistor, makeDIP, makeWire, makeBattery } from './breadboard.js';
import { fmtC } from '../circuit/lessons.js';
import { unplugged, turned } from '../circuit/netlist.js';

// Builds the 3D parts for a circuit definition into a fresh group.
// Faults that a learner could see by looking (a part turned around, a wire in a part's place) are drawn too.
export function buildCircuit3D(def, values, faults = []) {
  const group = new THREE.Group();
  const parts = {};
  const out = unplugged(def, values);
  def.wires.forEach(([r1, c1, r2, c2, col, h], i) => {
    if (out.has(i)) return;
    const w = makeWire(hole(r1, c1), hole(r2, c2), col, h);
    if (def.wireRefs) { w.userData.ref = def.wireRefs[i]; parts[def.wireRefs[i]] = w; }
    group.add(w);
  });
  for (const p of def.parts) {
    let o;
    const v = values[p.ref] ?? p.value;
    if (v === 0 || faults.some((f) => f.ref === p.ref && f.kind === 'bridge')) o = makeWire(hole(...p.pins[0]), hole(...p.pins[1]), 0xe87a23, 1.6);
    else if (p.type === 'R') o = makeResistor(hole(...p.pins[0]), hole(...p.pins[1]), v);
    else if (p.type === 'C') o = makeElectrolytic(hole(...p.pins[0]), hole(...p.pins[1]), fmtC(v).replace(' ', ''));
    else if (p.type === 'LED') o = makeLED(hole(...p.pins[0]), hole(...p.pins[1]));
    else if (p.type === 'DIODE') o = makeDiode(...(turned(p.ref, values, faults) ? [...p.pins].reverse() : p.pins).map((h) => hole(...h)));
    else if (p.type === 'NPN') o = makeTransistor(...p.pins.map((h) => hole(...h)));
    else if (p.type === '555') o = makeDIP(p.col, 8, 'NE555');
    o.userData.ref = p.ref;
    if (o.userData.setBurned && values[p.ref + '.burned']) o.userData.setBurned(true);
    parts[p.ref] = o; group.add(o);
  }
  const batt = makeBattery(new THREE.Vector3(-44, 0, -6));
  group.add(batt);
  const wire = (from, to, col) => {
    const pts = [from.clone(), from.clone().add(new THREE.Vector3(0, 1.5, -4)), to.clone().setY(3).add(new THREE.Vector3(-3, 0, 0)), to.clone().setY(0.4), to.clone().setY(-0.6)];
    const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 48, 0.28, 8), new THREE.MeshStandardMaterial({ color: col, roughness: 0.5 }));
    m.castShadow = true; group.add(m);
  };
  const back = values.vcc < 0; // clipped on backward: the red lead comes from the battery's − terminal
  wire(back ? batt.userData.minus : batt.userData.plus, hole(...def.battery.plus), 0xd8352a);
  wire(back ? batt.userData.plus : batt.userData.minus, hole(...def.battery.minus), 0x222222);
  return { group, parts };
}

// Meter probe: a pen standing in a hole.
export function makeProbe(color) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 5, 16), new THREE.MeshStandardMaterial({ color, roughness: 0.4 }));
  body.position.y = 4.5;
  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.3, 2, 12), new THREE.MeshStandardMaterial({ color: 0xc9ccd1, metalness: 0.9, roughness: 0.3 }));
  tip.rotation.x = Math.PI; tip.position.y = 1;
  g.add(body, tip);
  g.visible = false;
  return g;
}
