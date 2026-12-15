import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { CSS2DRenderer, CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { hole, makeBreadboard, makeResistor, makeElectrolytic, makeLED, makeDIP, makeWire, makeBattery } from './scene/breadboard.js';
import { startEngine, run, sample } from './sim/engine.js';
import { blinker555, triodeStage } from './sim/circuits.js';
import { drawScope } from './ui/scope.js';

const $ = (id) => document.getElementById(id);

// ---------- scene ----------
const view = $('view');
let renderer;
try { renderer = new THREE.WebGLRenderer({ antialias: true }); }
catch (e) {
  // No WebGL: keep the solver, scope and readouts working without the 3D view.
  view.insertAdjacentHTML('beforeend', '<p class="nogl">This device could not start 3D graphics, so the bench is hidden. The circuit still runs: see the scope on the right.</p>');
  renderer = { setPixelRatio() {}, setSize() {}, render() {}, setAnimationLoop: (f) => { const tick = () => { f(); requestAnimationFrame(tick); }; requestAnimationFrame(tick); }, shadowMap: {}, domElement: document.createElement('div') };
}
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
view.appendChild(renderer.domElement);
const labels = new CSS2DRenderer();
labels.domElement.className = renderer.isWebGLRenderer ? 'labels' : 'labels hide';
view.appendChild(labels.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x14201d);
if (renderer.isWebGLRenderer) scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.35;

const camera = new THREE.PerspectiveCamera(38, 1, 0.5, 600);
const VIEW_DIR = new THREE.Vector3(0.05, 0.72, 0.69).normalize();
let userMoved = false;
const controls = new OrbitControls(camera, renderer.domElement);
controls.target.set(-6, -1, 1);
controls.addEventListener('start', () => { userMoved = true; });
controls.enableDamping = true;
controls.maxPolarAngle = Math.PI * 0.47;
controls.minDistance = 12; controls.maxDistance = 140;

scene.add(new THREE.HemisphereLight(0xdfe8ff, 0x203028, 0.6));
const sun = new THREE.DirectionalLight(0xfff2e0, 2.2);
sun.position.set(-30, 60, 30); sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -60, right: 60, top: 40, bottom: -40 });
scene.add(sun);

// ESD bench mat
const mat = new THREE.Mesh(new THREE.PlaneGeometry(260, 180), new THREE.MeshStandardMaterial({ color: 0x23423b, roughness: 0.95 }));
mat.rotation.x = -Math.PI / 2; mat.position.y = -3.4; mat.receiveShadow = true;
scene.add(mat);
scene.add(makeBreadboard());

// ---------- the 555 blinker build ----------
// Chip pins: 1 GND (e20) 2 TRIG (e21) 3 OUT (e22) 4 RESET (e23)
//            8 VCC (f20) 7 DIS (f21) 6 THR (f22) 5 CTRL (f23)
const P = { R: 0xd8352a, K: 0x222222, Y: 0xe8b923, B: 0x2f6fd6, G: 0x2fa04a, O: 0xe87a23, W: 0xe8e8e8 };
const parts = {};
scene.add(makeDIP(20, 8, 'NE555'));
[
  ['j', 20, 'top+', 20, P.R],   // pin 8 VCC to + rail
  ['a', 20, 'bot-', 20, P.K],   // pin 1 GND to - rail
  ['a', 23, 'bot+', 23, P.R],   // pin 4 RESET tied high
  ['j', 15, 'top+', 15, P.R],   // feed for Ra
  ['g', 22, 'g', 28, P.Y],      // pin 6 THR to timing node
  ['c', 21, 'h', 28, P.O, 6],   // pin 2 TRIG to timing node (over the chip)
  ['a', 31, 'bot-', 31, P.K],   // LED cathode to ground
  ['top+', 4, 'bot+', 4, P.R, 3],
  ['top-', 5, 'bot-', 5, P.K, 3],
].forEach(([r1, c1, r2, c2, col, h]) => scene.add(makeWire(hole(r1, c1), hole(r2, c2), col, h)));

parts.ra = makeResistor(hole('h', 15), hole('h', 21), 1e3);
parts.rb = makeResistor(hole('i', 21), hole('i', 28), 47e3);
parts.rled = makeResistor(hole('b', 22), hole('b', 30), 470);
parts.c1 = makeElectrolytic(hole('j', 28), hole('top-', 29), '10µF');
parts.led = makeLED(hole('c', 30), hole('c', 31));
Object.values(parts).forEach((p) => scene.add(p));

// battery and its clip leads
const batt = makeBattery(new THREE.Vector3(-44, 0, -6));
scene.add(batt);
for (const [from, to, col] of [[batt.userData.plus, hole('top+', 1), P.R], [batt.userData.minus, hole('top-', 2), P.K]]) {
  const pts = [from.clone(), from.clone().add(new THREE.Vector3(0, 1.5, -4)), to.clone().setY(3).add(new THREE.Vector3(-3, 0, 0)), to.clone().setY(0.4), to.clone().setY(-0.6)];
  const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 48, 0.28, 8), new THREE.MeshStandardMaterial({ color: col, roughness: 0.5 }));
  m.castShadow = true; scene.add(m);
}

// voltage probe labels
const probes = {};
function addProbe(key, name, pos, color) {
  const el = document.createElement('div');
  el.className = 'probe'; el.style.setProperty('--c', color);
  el.innerHTML = `<b>${name}</b><span>–</span>`;
  const o = new CSS2DObject(el); o.position.copy(pos); scene.add(o);
  probes[key] = el.querySelector('span');
}
addProbe('vcc', 'Supply', hole('top+', 10).setY(1.5), '#ff6b5e');
addProbe('thr', 'Capacitor', hole('j', 28).setY(5.5), '#ffd23f');
addProbe('out', '555 output', hole('b', 26).setY(2.5), '#5aa8ff');
addProbe('iled', 'LED current', hole('c', 30.5).setY(5.4), '#ff8a7a');

// ---------- simulation state ----------
const E_SERIES = [1, 1.2, 1.5, 1.8, 2.2, 2.7, 3.3, 3.9, 4.7, 5.6, 6.8, 8.2];
const RB_VALUES = [];
for (let d = 3; d <= 5; d++) for (const m of E_SERIES) RB_VALUES.push(Math.round(m * 10 ** d));
RB_VALUES.push(1e6);
const fmtR = (r) => (r >= 1e6 ? r / 1e6 + ' MΩ' : r >= 1e3 ? +(r / 1e3).toFixed(1) + ' kΩ' : r + ' Ω');
const fmtT = (s) => (s < 1 ? (s * 1000).toFixed(0) + ' ms' : s.toFixed(2) + ' s');

const state = { vcc: 9, rb: 47e3, c: 10e-6, result: null, loop: null, clock0: performance.now() };

const rbIn = $('rb');
rbIn.max = RB_VALUES.length - 1;
rbIn.value = RB_VALUES.indexOf(47000);

async function solve() {
  const { netlist, period } = blinker555({ vcc: state.vcc, rb: state.rb, c: state.c });
  $('status').textContent = 'Solving…';
  try {
    const r = await run(netlist);
    const { time } = r, out = r.v.out;
    const rises = [];
    for (let i = 1; i < out.length; i++) if (out[i - 1] < state.vcc / 2 && out[i] >= state.vcc / 2) rises.push(time[i]);
    const loop = rises.length >= 3 ? [rises[1], rises.at(-1)] : [time[0], time.at(-1)];
    const simPeriod = rises.length >= 3 ? (rises.at(-1) - rises[1]) / (rises.length - 2) : NaN;
    r.v.iled = Float64Array.from(r.v.out, (v, i) => ((v - r.v.led[i]) / 470) * 1000);
    state.result = r; state.loop = loop; state.clock0 = performance.now();
    $('status').textContent = `ngspice solved ${time.length.toLocaleString()} time steps in ${r.ms.toFixed(0)} ms`;
    $('period').innerHTML = `Blink period <b>${fmtT(simPeriod)}</b> simulated, ${fmtT(period)} from the textbook formula 0.693·(Ra + 2Rb)·C`;
  } catch (e) {
    $('status').textContent = 'Simulation error: ' + e.message;
  }
}

rbIn.addEventListener('input', () => {
  state.rb = RB_VALUES[+rbIn.value];
  $('rbv').textContent = fmtR(state.rb);
  parts.rb.userData.setOhms(state.rb);
  solve();
});
$('cap').addEventListener('change', (e) => {
  state.c = +e.target.value;
  parts.c1.userData.setLabel(e.target.selectedOptions[0].textContent);
  solve();
});
$('vcc').addEventListener('change', (e) => { state.vcc = +e.target.value; solve(); });
$('probes').addEventListener('change', (e) => labels.domElement.classList.toggle('hide', !e.target.checked));

// ---------- tube check ----------
async function solveTube() {
  const vin = +$('tvin').value;
  $('tvinv').textContent = vin.toFixed(2) + ' V peak';
  const r = await run(triodeStage({ vin }).netlist);
  const n = r.time.length, half = Math.floor(n / 2);
  const t = r.time.slice(half), p = r.v.p.slice(half), vi = r.v.in.slice(half);
  const pmax = Math.max(...p), pmin = Math.min(...p), dc = (pmax + pmin) / 2;
  const gain = (pmax - pmin) / (2 * vin);
  const up = pmax - dc, avg = p.reduce((a, b) => a + b, 0) / p.length;
  const asym = Math.abs(avg - dc) / Math.max(up, 1e-9);
  $('tread').innerHTML = `Plate sits at <b>${avg.toFixed(0)} V</b>, swings ${(pmax - pmin).toFixed(0)} V peak to peak. Gain <b>×${gain.toFixed(0)}</b>${asym > 0.06 ? '. <em>The stage is clipping.</em>' : '.'} Solved in ${r.ms.toFixed(0)} ms.`;
  const pac = Float64Array.from(p, (v) => v - avg);
  const lim = Math.max(...pac.map(Math.abs), vin * 60) * 1.1;
  drawScope($('tscope'), {
    time: t, t0: t[0], t1: t[0] + 3e-3, vmin: -lim, vmax: lim,
    traces: [{ values: Float64Array.from(vi, (v) => v * 60), color: '#7fd1b9' }, { values: pac, color: '#ff9a3c' }],
  });
}
$('tvin').addEventListener('input', () => solveTube());

// ---------- loop ----------
function resize() {
  const w = view.clientWidth, h = view.clientHeight;
  renderer.setSize(w, h); labels.setSize(w, h);
  camera.aspect = w / h; camera.updateProjectionMatrix();
  if (!userMoved) {
    // fit battery + breadboard (about 90 units wide, 40 deep) in view
    const vf = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const dist = Math.max(42 / (vf * camera.aspect), 24 / vf);
    camera.position.copy(controls.target).addScaledVector(VIEW_DIR, dist);
  }
}
new ResizeObserver(resize).observe(view);

renderer.setAnimationLoop(() => {
  controls.update();
  const r = state.result;
  if (r) {
    const [a, b] = state.loop;
    const t = a + (((performance.now() - state.clock0) / 1000) % (b - a));
    const iled = sample(r.time, r.v.iled, t);
    parts.led.userData.setBrightness(Math.max(0, Math.min(1, iled / 15)));
    probes.vcc.textContent = state.vcc.toFixed(1) + ' V';
    probes.thr.textContent = sample(r.time, r.v.thr, t).toFixed(2) + ' V';
    probes.out.textContent = sample(r.time, r.v.out, t).toFixed(2) + ' V';
    probes.iled.textContent = Math.max(0, iled).toFixed(1) + ' mA';
    drawScope($('scope'), {
      time: r.time, t0: a, t1: b, cursor: t, vmin: -0.5, vmax: state.vcc + 0.5,
      traces: [{ values: r.v.thr, color: '#ffd23f' }, { values: r.v.out, color: '#5aa8ff' }],
    });
  }
  renderer.render(scene, camera);
  labels.render(scene, camera);
});

// ---------- boot ----------
(async () => {
  $('status').textContent = 'Loading the ngspice engine (about 5 MB)…';
  try {
    await startEngine();
    await solve();
    await solveTube();
  } catch (e) {
    $('status').textContent = 'Could not start the simulation engine: ' + e.message;
    console.error(e);
  }
})();
