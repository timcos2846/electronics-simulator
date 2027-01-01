// 3D helpers for hand-building: the hover marker, the highlight that shows which
// holes are joined inside the board, and see-through "ghost" parts.
import * as THREE from 'three';
import { hole, COLS, makeResistor, makeElectrolytic, makeLED, makeDiode, makeTransistor, makeDIP, makeWire } from '../scene/breadboard.js';
import { RAILS } from './board.js';
import { fmtC } from '../circuit/lessons.js';

export function makeMarkers(scene) {
  const ringGeo = new THREE.RingGeometry(0.32, 0.5, 24);
  ringGeo.rotateX(-Math.PI / 2);
  const ring = (color) => {
    const m = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.95, depthTest: false }));
    m.renderOrder = 10; m.visible = false; scene.add(m); return m;
  };
  const hover = ring(0xffb347), anchor = ring(0x6fd39a);
  const strip = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: 0x6fd39a, transparent: true, opacity: 0.28, depthWrite: false }));
  strip.renderOrder = 9; strip.visible = false; scene.add(strip);

  function placeStrip(row, col) {
    if (RAILS.includes(row)) {
      const z = hole(row, 3).z, x0 = hole(row, 3).x, x1 = hole(row, COLS - 2).x;
      strip.position.set((x0 + x1) / 2, 0.03, z); strip.scale.set(x1 - x0 + 0.9, 1, 0.8);
    } else {
      const top = 'abcde'.includes(row);
      const z0 = hole(top ? 'a' : 'f', col).z, z1 = hole(top ? 'e' : 'j', col).z;
      strip.position.set(hole(row, col).x, 0.03, (z0 + z1) / 2); strip.scale.set(0.8, 1, Math.abs(z1 - z0) + 0.9);
    }
    strip.visible = true;
  }
  return {
    hover(h) {
      hover.visible = !!h;
      if (!h) { strip.visible = false; return; }
      hover.position.copy(hole(...h)).setY(0.05);
      placeStrip(...h);
    },
    anchor(h) { anchor.visible = !!h; if (h) anchor.position.copy(hole(...h)).setY(0.06); },
  };
}

// Builds a part the same way the board does, but see-through and unshadowed.
export function makeGhost(item, ok = true) {
  let o;
  const a = item.pins && hole(...item.pins[0]), b = item.pins && hole(...item.pins[1]);
  if (item.type === 'wire') o = makeWire(a, b, item.color);
  else if (item.type === 'R') o = makeResistor(a, b, item.value);
  else if (item.type === 'C') o = makeElectrolytic(a, b, fmtC(item.value).replace(' ', ''));
  else if (item.type === 'LED') o = makeLED(a, b);
  else if (item.type === 'DIODE') o = makeDiode(a, b);
  else if (item.type === 'NPN') o = makeTransistor(...item.pins.map((h) => hole(...h)));
  else if (item.type === '555') o = makeDIP(item.col, 8, 'NE555');
  return ghostify(o, ok);
}

// Makes any object see-through (red-tinted when it can't be placed).
export function ghostify(o, ok = true) {
  o.traverse((m) => {
    if (m.isLight) m.intensity = 0;
    if (!m.material) return;
    const tint = (mat) => { const c = mat.clone(); c.transparent = true; c.opacity = 0.5; c.depthWrite = false; if (!ok && c.color) c.color.set(0xff5a4a); return c; };
    m.material = Array.isArray(m.material) ? m.material.map(tint) : tint(m.material);
    m.castShadow = false;
  });
  return o;
}

// Outline box around a selected part.
export function makeSelection(scene) {
  const box = new THREE.Box3Helper(new THREE.Box3(), 0xffb347);
  box.visible = false; scene.add(box);
  return {
    show(obj) {
      box.visible = !!obj;
      if (obj) { box.box.setFromObject(obj); box.box.expandByScalar(0.25); }
    },
  };
}

export function disposeTree(o) {
  o.traverse((m) => {
    m.geometry?.dispose?.();
    const mats = Array.isArray(m.material) ? m.material : m.material ? [m.material] : [];
    for (const x of mats) { x.map?.dispose?.(); x.dispose?.(); }
  });
}
