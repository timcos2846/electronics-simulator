import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { CSS2DRenderer, CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { hole, holeAt, makeBreadboard, makeXray } from './scene/breadboard.js';
import { buildCircuit3D, makeProbe } from './scene/build.js';
import { startEngine, run, sample } from './sim/engine.js';
import { buildNetlist, stripOf, unplugged, turned } from './circuit/netlist.js';
import { LESSONS, defaults, fmtR, boardItems } from './circuit/lessons.js';
import { askTutor, tutorAvailable, HINTS } from './ui/tutor.js';
import { PRACTICE } from './practice/index.js';
import { mountPractice } from './practice/view.js';
import { drawScope } from './ui/scope.js';
import { buildTubeBench } from './scene/tubebench.js';
import { tubeNetlist, curvesFrom, TEST_POINTS } from './circuit/tube.js';
import { TubeAmpAudio } from './audio/amp.js';
import { Board, isHole, holeLabel, R_VALUES, C_VALUES, WIRE_COLORS, sandboxNetlist, boardChecks, ledCurrent, overloads, periodOf, MAX_RUN } from './sandbox/board.js';
import { makeMarkers, makeGhost, makeSelection, disposeTree } from './sandbox/editor3d.js';
import { dipPins } from './circuit/netlist.js';
import { createBasics } from './basics/view.js';
import { createCircuits } from './circuits/index.js';
import { createRadio } from './radio/view.js';
import { ghostify } from './sandbox/editor3d.js';
import { createProjects } from './projects/view.js';
import { vitals } from './projects/engine.js';
import { read, write } from './progress.js';
import { createRanks } from './ranks/view.js';
import { createSave } from './save/view.js';
import { TESTS, QUIZ, drawQuestions } from './ranks/tests.js';
import { TubeBoard, POINTS, pointLabel, typeName, R_VALUES as TR_VALUES, FILM_VALUES, ELYT_VALUES, WIRE_COLORS as TWIRE, tubeSandboxNetlist, tubeChecks, transferCurve, smallGain, EXAMPLES as TUBE_EXAMPLES } from './tubesandbox/model.js';
import { buildTubeSandbox, buildItem as buildTubeItem, makeTurretMarkers } from './tubesandbox/scene.js';

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// ---------- scene ----------
const view = $('view');
let renderer;
try { renderer = new THREE.WebGLRenderer({ antialias: true }); }
catch {
  view.insertAdjacentHTML('beforeend', '<p class="nogl">This device could not start 3D graphics, so the bench is hidden. Lessons, the scope and checks still run.</p>');
  renderer = { setPixelRatio() {}, setSize() {}, render() {}, setAnimationLoop: (f) => { const t = () => { f(); requestAnimationFrame(t); }; requestAnimationFrame(t); }, shadowMap: {}, domElement: document.createElement('div') };
}
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
view.appendChild(renderer.domElement);
const labels = new CSS2DRenderer();
labels.domElement.className = 'labels';
view.appendChild(labels.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x14201d);
if (renderer.isWebGLRenderer) scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.35;
const camera = new THREE.PerspectiveCamera(38, 1, 0.5, 600);
const VIEW_DIR = new THREE.Vector3(0.05, 0.72, 0.69).normalize();
const SANDBOX_DIR = new THREE.Vector3(0.03, 0.88, 0.47).normalize();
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
const benchMat = new THREE.Mesh(new THREE.PlaneGeometry(260, 180), new THREE.MeshStandardMaterial({ color: 0x23423b, roughness: 0.95 }));
benchMat.rotation.x = -Math.PI / 2; benchMat.position.y = -3.4; benchMat.receiveShadow = true;
const breadboard = makeBreadboard();
scene.add(benchMat, breadboard);
// X-ray: see the metal clips inside the breadboard and which holes join.
const xray = makeXray(breadboard);
scene.add(xray.group);
function updateXray() {
  const b = $('xray'); b.setAttribute('aria-pressed', xray.on); b.textContent = xray.on ? 'X-ray on: tap a hole' : 'X-ray: see inside the board';
  if (!xray.on) return;
  const def = isSandbox() ? board.def() : S.lesson?.circuit;
  const at = isSandbox() && S.tool !== 'meter' && S.hover ? S.hover : S.red;
  if (!def || !at || S.bench !== 'breadboard') return xray.light();
  // Follow wires from the clip under the probe: everything reached is the same node.
  const out = unplugged(def, S.values), start = stripOf(...at), seen = new Set([start]), todo = [start];
  while (todo.length) {
    const k = todo.pop();
    for (const [i, w] of def.wires.entries()) {
      if (out.has(i)) continue;
      const a = stripOf(w[0], w[1]), c = stripOf(w[2], w[3]);
      for (const [x, y] of [[a, c], [c, a]]) if (x === k && !seen.has(y)) { seen.add(y); todo.push(y); }
    }
  }
  seen.delete(start);
  xray.light([start], [...seen]);
}
const redProbe = makeProbe(0xd8352a), blackProbe = makeProbe(0x1a1a1a);
scene.add(redProbe, blackProbe);

// ---------- state ----------
let testDone = {};
const saveDone = () => { if (!S.lesson.test) write('bench.lessons.done'); };
const S = {
  li: 0, si: 0, lesson: null, values: {}, faults: [], fault: null,
  built: null, labelEls: {}, result: null, node: null, stats: {}, clock0: 0, loop: null,
  red: null, black: ['top-', 2], moving: 'red', meterSwing: null,
  amp: { power: false, heat: 0, bnow: 0, discharging: false, played: false, pickup: 0.4, vol: 0.5, bypass: false },
  // Lesson steps are kept in this browser. A trade test starts fresh every time.
  get done() { return this.lesson?.test ? testDone : read('bench.lessons.done'); },
  own: {}, tutorHist: [], measurements: [], stepState: {},
  track: 'ic', tool: 'wire', pending: null, selected: null, checks: [], hover: null,
  opts: { R: 470, C: 10e-6, color: 'auto', TR: 100e3, film: 22e-9, elyt: 22e-6, tcolor: 'auto' },
};

// ---------- sandbox ----------
const board = new Board();
const SANDBOX = {
  id: 'sandbox', title: 'Sandbox',
  get circuit() { return board.def(); },
  steps: [{ kind: 'sandbox', title: 'Build', text: 'Free build on the breadboard.' }],
  scope: { sandbox: true },
};
const markers = makeMarkers(scene), selection = makeSelection(scene);
let ghost = null;
const tboard = new TubeBoard();
const TUBE_SANDBOX = {
  id: 'tsandbox', title: 'Tube sandbox', bench: 'tube',
  circuit: { parts: [], labels: {} },
  steps: [{ kind: 'sandbox', title: 'Build', text: 'Free build on the turret board.' }],
  scope: { audio: true },
};
const tmarkers = makeTurretMarkers(scene);
for (const [key, b] of [['bench.sandbox', board], ['bench.tubesandbox', tboard]]) {
  try { const saved = JSON.parse(localStorage.getItem(key) || 'null'); if (saved?.items) b.items = saved.items; } catch { /* storage blocked */ }
}
const isTubeSb = () => S.li === 'tsb';
const isSandbox = () => S.li === 'sb' || S.li === 'tsb';
const B = () => (isTubeSb() ? tboard : board);
const storeBoard = (tube) => { try { localStorage.setItem(tube ? 'bench.tubesandbox' : 'bench.sandbox', JSON.stringify((tube ? tboard : board).toJSON())); } catch { /* storage blocked */ } };
const saveBoard = () => { if (projects.active) return projects.save(); storeBoard(isTubeSb()); };
// Starter projects use the breadboard sandbox with a board of their own; the learner's
// free board waits in `ownBoard` and comes back when they leave the project.
let ownBoard = null;
const projects = createProjects({ list: $('projects'), card: $('pcard'), hooks: {
  board,
  start: (id) => loadLesson('sb', id),
  leave: (keep) => {
    const items = board.items;
    loadLesson('sb');
    if (keep) { board.load(items); afterEdit(); renderSandbox(); flash('This circuit is on your own board now. Undo brings back what was there before.', 'good'); }
  },
  edited: (fresh) => { if (fresh) S.values = { vcc: 9 }; S.selected = null; S.pending = null; mk.anchor(null); afterEdit(); renderSandbox(); },
  marks: () => { updateHalos(); renderSandbox(); if (S.checks) renderChecks(); },
  probe: (at) => { setTool('meter'); S.black = ['top-', 2]; S.moving = 'red'; setProbe(at); },
} });
// Same marker calls for both sandboxes: holes on the breadboard, turrets on the chassis.
const mk = { hover: (h) => (isTubeSb() ? tmarkers.hover(h) : markers.hover(h)), anchor: (h) => (isTubeSb() ? tmarkers.anchor(h) : markers.anchor(h)) };
const spotLabel = (h) => (isTubeSb() ? pointLabel(h) : holeLabel(h));
// High voltage: nothing on the chassis may be touched until B+ is as good as gone.
const SAFE_V = 1;
function tubeLocked() {
  if (!isTubeSb() || (!S.amp.power && S.amp.bnow < SAFE_V)) return false;
  flash(`Stop. B+ is at ${S.amp.bnow.toFixed(0)} V. ${S.amp.power ? 'Switch the amp off and unplug it, then' : 'It is still charged:'} clip on the discharge tool and wait until B+ reads 0 V before you touch the chassis.`, 'bad');
  return true;
}

// ---------- lesson loading ----------
function loadLesson(i, project = null) {
  if (projects.active) { projects.close(); board.items = ownBoard.items; board.undoStack = ownBoard.undoStack; S.values = ownBoard.values; ownBoard = null; }
  const sb = i === 'sb' || i === 'tsb';
  const wasTube = S.bench === 'tube';
  S.li = i; S.lesson = i === 'tsb' ? TUBE_SANDBOX : sb ? SANDBOX : TESTS[i] || LESSONS[i]; S.si = 0; S.faults = []; S.fault = null;
  S.values = i === 'tsb' ? { bplus: 300, vol: 1 } : sb ? { vcc: 9, ...burnedFlags() } : defaults(S.lesson); S.stepState = {};
  if (project) {
    ownBoard = { items: board.items, undoStack: board.undoStack, values: S.values };
    S.values = { vcc: 9 }; S.tool = 'wire'; projects.open(project);
  } else projects.drawList();
  document.body.classList.toggle('building', !!project);
  testDone = {}; S.failed = false; S.quiz = null; S.usedFaults = [];
  $('tutor').hidden = !!S.lesson.test;
  if (sb && !TOOLS[i === 'tsb' ? 'tube' : 'ic'].includes(S.tool)) S.tool = 'wire';
  if (!sb) S.track = S.lesson.bench === 'tube' ? 'tube' : 'ic';
  S.bench = S.lesson.bench || 'breadboard';
  S.black = i === 'tsb' ? ['GND1'] : S.bench === 'tube' ? ['ground'] : ['top-', 2];
  S.red = null; S.moving = 'red';
  if (S.bench !== 'tube' || wasTube) { audio.stop(); $('play').textContent = 'Play guitar'; setPower(false); S.amp.heat = 0; S.amp.bnow = 0; S.amp.played = false; }
  $('volRow').hidden = i === 'tsb';
  if (i === 'tsb') $('sbIntro').after($('amp')); else $('flash').after($('amp'));
  breadboard.visible = S.bench === 'breadboard';
  $('xray').hidden = S.bench !== 'breadboard'; if (S.bench !== 'breadboard') xray.set(false);
  $('amp').hidden = S.bench !== 'tube';
  $('hint0').textContent = S.bench === 'tube' ? 'Drag to orbit, pinch or scroll to zoom. Tap a brass turret to put the red meter probe there.' : 'Drag to orbit, pinch or scroll to zoom. Tap any hole to put the red meter probe there.';
  $('lessonUI').hidden = sb; $('knobsWrap').hidden = sb; $('showvRow').hidden = sb || !!S.lesson.test; $('sandboxUI').hidden = !sb;
  if (sb) $('hint0').textContent = `Drag to orbit, pinch or scroll to zoom. Pick a tool, then tap ${i === 'tsb' ? 'turrets' : 'holes on the board'} to place parts.`;
  if (project) $('hint0').textContent = 'Drag to orbit, pinch or scroll to zoom.';
  S.pending = null; S.selected = null; setGhost(null); for (const m of [markers, tmarkers]) { m.anchor(null); m.hover(null); }
  userMoved = false; resize();
  rebuild3D();
  placeProbes();
  renderTabs(); renderKnobs();
  if (sb) { S.tutorHist = []; $('tutorOut').textContent = ''; S.hintN = 0; labels.domElement.classList.add('hide'); renderSandbox(); }
  else renderStep();
  if (project) { projects.draw(); projects.update(); updateHalos(); }
  flash('');
  solve();
}
function burnedFlags() { const v = {}; for (const [k, x] of Object.entries(S.values || {})) if (k.endsWith('.burned') && x) v[k] = x; return v; }

function rebuild3D() {
  if (S.built) { scene.remove(S.built.group); if (S.built.sandbox) disposeTree(S.built.group); for (const o of Object.values(S.labelObjs || {})) scene.remove(o); }
  S.built = isTubeSb() ? buildTubeSandbox(tboard.items, S.values) : S.bench === 'tube' ? buildTubeBench(S.values) : buildCircuit3D(S.lesson.circuit, S.values, S.faults);
  S.built.sandbox = isSandbox();
  selection.show(isSandbox() && S.selected ? S.built.parts[S.selected] : null);
  scene.add(S.built.group);
  if (S.bench === 'tube') { S.built.parts.setPower(S.amp.power); S.built.parts.setVolume(S.amp.vol); }
  S.labelEls = {}; S.labelObjs = {};
  const colors = ['#ff6b5e', '#ffd23f', '#5aa8ff', '#ff8a7a'];
  Object.entries(S.lesson.circuit.labels).forEach(([name, at], k) => {
    const el = document.createElement('div');
    el.className = 'probe'; el.style.setProperty('--c', colors[k % 4]);
    el.innerHTML = `<b>${esc(name)}</b><span>–</span>`;
    const o = new CSS2DObject(el); o.position.copy(posOf(S.lesson.circuit.labelAt?.[name] || at)).setY(S.bench === 'tube' ? 7 : S.lesson.circuit.labelAt?.[name] ? 1 : 4);
    scene.add(o); S.labelObjs[name] = o; S.labelEls[name] = el.querySelector('span');
  });
}

// ---------- simulation ----------
let solving = 0;
async function solveTube(id) {
  const v = S.values, faults = S.faults;
  $('status').textContent = 'Solving the preamp…';
  const hot = await run(tubeNetlist(v, faults, 'op'));
  const cold = await run(tubeNetlist(v, [...faults, { id: 'heater' }], 'op'));
  const tr = await run(tubeNetlist(v, faults, 'tran'));
  if (id !== solving) return;
  const pick = (r) => Object.fromEntries(Object.entries(r.v).map(([k, a]) => [k, a[0]]));
  S.tubeOp = { hot: pick(hot), cold: pick(cold) };
  S.curves = curvesFrom(tr);
  S.stats = S.tubeOp.hot;
  S.result = { time: [0], v: {} };
  S.node = (name) => TEST_POINTS[name] ?? '0';
  audio.set({ curves: S.curves, ...audioParams() });
  $('status').textContent = `ngspice solved the preamp (operating point and ${tr.time.length.toLocaleString()} time steps) in ${(hot.ms + cold.ms + tr.ms).toFixed(0)} ms`;
  evaluateGoal();
}

async function solve() {
  const L = S.lesson, id = ++solving;
  if (isTubeSb()) { try { return await solveTubeSandbox(id); } catch (e) { $('status').textContent = 'Simulation error: ' + e.message; console.error(e); return; } }
  if (S.bench === 'tube') { try { return await solveTube(id); } catch (e) { $('status').textContent = 'Simulation error: ' + e.message; return; } }
  if (isSandbox()) return solveSandbox(id);
  const analysis = L.analysis(S.values);
  const { netlist, node } = buildNetlist(L.circuit, { faults: S.faults, values: S.values, analysis, leak: L.leak });
  $('status').textContent = 'Solving…';
  try {
    const r = await run(netlist);
    if (id !== solving) return;
    r.actual = { ...S.values };
    for (const f of S.faults) if (f.kind === 'value') r.actual[f.ref] = f.value; else if (f.kind === 'open') r.actual[f.ref] = 1e12;
    S.result = r; S.node = node;
    S.stats = L.stats(r, node, L.circuit, S.values);
    // LED current trace for brightness
    const d = L.circuit.parts.find((p) => p.type === 'LED');
    if (d) {
      const an = node(...d.pins[0]);
      const rs = L.circuit.parts.find((p) => p.type === 'R' && p.pins.some(([row, col]) => node(row, col) === an));
      const other = rs.pins.map(([row, col]) => node(row, col)).find((x) => x !== an);
      const V = (n) => (n === '0' ? null : r.v[n]);
      const va = V(an), vo = V(other), R = r.actual[rs.ref];
      r.iled = Float64Array.from(r.time, (_, i) => (((vo ? vo[i] : 0) - (va ? va[i] : 0)) / R) * 1000);
      if (S.stats.ledPeak_mA > 60 && !S.values[d.ref + '.burned']) {
        S.values[d.ref + '.burned'] = true;
        S.built.parts[d.ref].userData.setBurned(true);
        flash(`Pop! About ${S.stats.ledPeak_mA.toFixed(0)} mA went through the LED and burned it out. A 5 mm LED is rated for about 20 mA. Pick a bigger resistor, then replace the LED.`, 'bad');
        renderKnobs();
        if (L.test) failTest('The LED burned out.');
        return solve();
      }
    }
    const lost = !S.fault && L.wreck?.(S.stats, S.values);
    if (lost && !S.values[lost.ref + '.burned']) {
      S.values[lost.ref + '.burned'] = true;
      S.built.parts[lost.ref].userData.setBurned(true);
      flash(lost.msg, 'bad'); renderKnobs();
      return solve();
    }
    // playback window
    if (L.loop) {
      const out = r.v[node(...L.circuit.labels.output)];
      const rises = [];
      if (out) { const mid = (Math.max(...out) + Math.min(...out)) / 2; for (let i = 1; i < out.length; i++) if (out[i - 1] < mid && out[i] >= mid) rises.push(r.time[i]); }
      S.loop = rises.length >= 3 ? [rises[1], rises.at(-1)] : [r.time.at(-1) * 0.5, r.time.at(-1)];
    } else S.loop = null;
    S.clock0 = performance.now();
    S.meterSwing = null;
    $('status').textContent = `ngspice solved ${r.time.length.toLocaleString()} steps in ${r.ms.toFixed(0)} ms`;
    evaluateGoal();
  } catch (e) {
    $('status').textContent = 'Simulation error: ' + e.message;
    console.error(e, netlist);
  }
}

async function solveTubeSandbox(id) {
  const items = tboard.items, bplus = S.values.bplus;
  const hotN = tubeSandboxNetlist(items, { bplus, analysis: 'op' });
  S.node = (name) => hotN.node(name);
  const pre = tubeChecks(items, hotN.node, null, bplus);
  if (pre.some((c) => c.level === 'stop')) {
    S.tubeOp = null; S.result = null; S.checks = pre; renderChecks(); audio.set({ curves: { single: [[-1, 0], [1, 0]] }, ...audioParams() });
    $('status').textContent = 'Not simulated: fix the short circuit first.';
    return;
  }
  $('status').textContent = 'Solving your amp…';
  const hot = await run(hotN.netlist);
  const cold = await run(tubeSandboxNetlist(items, { bplus, analysis: 'cold' }).netlist);
  const tr = await run(tubeSandboxNetlist(items, { bplus, analysis: 'tran' }).netlist);
  const sm = await run(tubeSandboxNetlist(items, { bplus, analysis: 'small' }).netlist);
  if (id !== solving) return;
  const pick = (r) => Object.fromEntries(Object.entries(r.v).map(([k, a]) => [k, a[0]]));
  S.tubeOp = { hot: pick(hot), cold: pick(cold) };
  S.result = { time: [0], v: {} };
  const curve = transferCurve(tr, hotN.node);
  S.curves = { single: curve && curve.length > 2 ? curve : [[-1, 0], [1, 0]] };
  // small-signal gain: slope of the transfer curve around 0 V in
  S.gain = smallGain(sm, hotN.node);
  audio.set({ curves: S.curves, ...audioParams() });
  S.checks = tubeChecks(items, hotN.node, S.tubeOp.hot, bplus); renderChecks();
  $('status').textContent = `ngspice solved your amp (operating point and ${tr.time.length.toLocaleString()} time steps) in ${(hot.ms + cold.ms + tr.ms + sm.ms).toFixed(0)} ms`;
}

async function solveSandbox(id) {
  const def = board.def();
  const { netlist, node, analysis } = sandboxNetlist(def, S.values);
  S.node = node;
  const pre = boardChecks(def, node, null, S.values);
  if (pre.some((c) => c.level === 'stop')) {
    S.result = null; S.checks = pre; renderChecks(); projects.solved(null);
    $('status').textContent = 'Not simulated: fix the short circuit first.';
    return;
  }
  $('status').textContent = 'Solving…';
  let r;
  try { r = await run(netlist); } catch (e) {
    if (id !== solving) return;
    S.result = null; S.checks = [...pre, { level: 'stop', text: 'The solver could not settle this circuit. Check for parts joined in a loop with nothing else connected, then try again.' }]; renderChecks();
    $('status').textContent = 'Simulation error: ' + e.message; console.error(e, netlist);
    return;
  }
  if (id !== solving) return;
  const over = overloads(def, node, r, S.values)[0];
  if (over) {
    S.values[over.ref + '.burned'] = true;
    S.built.parts[over.ref]?.userData.setBurned(true);
    flash(over.text, 'bad'); renderInspector();
    return solve();
  }
  // A real LED dies above roughly 50-60 mA.
  for (const p of def.parts.filter((x) => x.type === 'LED' && !S.values[x.ref + '.burned'])) {
    const i = ledCurrent(r, p.ref); if (!i) continue;
    let peak = 0; for (const x of i) peak = Math.max(peak, x);
    if (peak > 0.06) {
      S.values[p.ref + '.burned'] = true;
      S.built.parts[p.ref]?.userData.setBurned(true);
      flash(`Pop! About ${(peak * 1000).toFixed(0)} mA went through ${p.ref} and burned it out. A 5 mm LED is rated for about 20 mA. Add a resistor in series, then select the LED and press Replace.`, 'bad');
      renderInspector();
      return solve();
    }
  }
  S.result = r;
  S.loop = null; S.period = null;
  for (const u of def.parts.filter((x) => x.type === '555')) {
    const per = periodOf(r.time, r.v[node(...dipPins(u.col)[3])]);
    if (per) { S.loop = [per.rises[1], per.rises.at(-1)]; S.period = per.period; break; }
  }
  S.clock0 = performance.now();
  S.checks = boardChecks(def, node, r, S.values);
  if (projects.active) projects.solved(vitals(def, node, r, S.values));
  renderChecks();
  const n = board.items.length;
  $('status').textContent = `ngspice solved ${n} item${n === 1 ? '' : 's'} over ${analysis.tstop >= 1 ? analysis.tstop.toFixed(1) + ' s' : (analysis.tstop * 1000).toFixed(0) + ' ms'} in ${r.ms.toFixed(0)} ms${analysis.capped ? `. Showing the first ${MAX_RUN} s only.` : ''}`;
}

function simTime() {
  const r = S.result; if (!r) return 0;
  const el = (performance.now() - S.clock0) / 1000;
  if (S.loop) { const [a, b] = S.loop; return a + (el % (b - a)); }
  return Math.min(el, r.time.at(-1));
}
function nodeV(n, t) {
  if (n === '0') return 0;
  if (S.bench === 'tube') {
    if (!S.tubeOp) return 0;
    const h = S.faults.some((f) => f.id === 'heater') ? 0 : S.amp.heat, b = S.amp.bnow / S.values.bplus;
    return ((S.tubeOp.cold[n] ?? 0) * (1 - h) + (S.tubeOp.hot[n] ?? 0) * h) * b;
  }
  return !S.result.v[n] ? 0 : sample(S.result.time, S.result.v[n], t);
}
const nodeOf = (at) => S.node(...at);
const posOf = (at) => (S.bench === 'tube' ? S.built.tpPosition(at[0]) : hole(...at));

// ---------- meter ----------
// On phones the meter moves out of the 3D view into the panel, so it never
// covers the turrets and holes you need to tap.
const phone = matchMedia('(max-width:820px)');
function placeMeter() {
  const m = $('meter');
  if (phone.matches) { if (m.parentElement !== $('aside')) $('tabs').after(m); }
  else if (m.parentElement !== view) view.append(m);
}
phone.addEventListener('change', placeMeter); placeMeter();
function placeProbes() {
  for (const [p, at] of [[redProbe, S.red], [blackProbe, S.black]]) {
    p.visible = !!at;
    p.scale.setScalar(S.bench === 'tube' ? 1.7 : 1);
    if (at) p.position.copy(posOf(at)).setY(S.bench === 'tube' ? posOf(at).y - 0.6 : 0);
  }
  renderProbeList();
  $('pRed').setAttribute('aria-pressed', S.moving === 'red');
  $('pBlack').setAttribute('aria-pressed', S.moving === 'black');
  updateHalos();
  updateXray();
}
// A list of test points, so the probes can be placed without tapping the 3D view.
function probeSpots() {
  if (isTubeSb()) {
    const used = new Set(tboard.items.flatMap((it) => it.pins));
    const names = Object.keys(POINTS).filter((n) => POINTS[n].kind === 'socket' || POINTS[n].kind === 'jack' || used.has(n) || n === 'B+1' || n === 'GND1');
    return names.map((n) => ({ at: [n], name: pointLabel(n) }));
  }
  if (S.bench === 'tube') return Object.keys(TEST_POINTS).map((n) => ({ at: [n], name: n === 'ground' ? 'Ground lug' : `${n} turret` }));
  const def = isSandbox() ? board.def() : S.lesson?.circuit;
  if (!def?.parts) return [];
  const strips = new Map();
  const add = (h, who) => {
    const k = stripOf(...h);
    if (!strips.has(k)) strips.set(k, { at: h, who: new Set() });
    if (who) strips.get(k).who.add(who);
  };
  add(def.battery.plus, 'battery +'); add(def.battery.minus, 'battery −');
  const out = unplugged(def, S.values), faults = isSandbox() ? [] : S.faults;
  def.wires.forEach((w, i) => { if (!out.has(i)) { add([w[0], w[1]]); add([w[2], w[3]]); } });
  for (const p of def.parts) {
    if (p.type === '555') Object.entries(dipPins(p.col)).forEach(([pin, h]) => add(h, `${p.ref} pin ${pin}`));
    else if (p.type === 'NPN') p.pins.forEach((h, i) => add(h, `${p.ref} ${['emitter', 'base', 'collector'][i]}`));
    else if (p.type === 'DIODE') p.pins.forEach((h, i) => add(h, `${p.ref} ${!!i !== turned(p.ref, S.values, faults) ? 'band end' : 'plain end'}`));
    else if (faults.some((f) => f.ref === p.ref && f.kind === 'bridge')) p.pins.forEach((h) => add(h, `plain wire in ${p.ref}'s place`));
    else p.pins.forEach((h, i) => add(h, p.type === 'LED' ? `${p.ref} ${i ? '−' : '+'} leg` : p.type === 'C' ? `${p.ref} ${i ? '−' : '+'}` : p.ref));
  }
  return [...strips.values()].map(({ at, who }) => {
    const [row, col] = at, rail = /top|bot/.test(row);
    const name = rail ? holeName(at).replace(/^./, (c) => c.toUpperCase()) : `Column ${col} ${'abcde'.includes(row) ? 'a–e' : 'f–j'}`;
    return { at, name: who.size ? `${name}: ${[...who].join(', ')}` : name, sort: rail ? -1 : col };
  }).sort((a, b) => a.sort - b.sort || a.name.localeCompare(b.name));
}
function renderProbeList() {
  const sel = $('mpick'), spots = probeSpots();
  S.spots = spots;
  const which = S.moving === 'red' ? 'red' : 'black';
  const cur = which === 'red' ? S.red : S.black;
  const curKey = cur && (S.bench === 'tube' ? cur[0] : stripOf(...cur));
  const html = `<option value="">Or pick a spot for the ${which} probe…</option>` + spots.map((sp, i) => `<option value="${i}" ${curKey && curKey === (S.bench === 'tube' ? sp.at[0] : stripOf(...sp.at)) ? 'selected' : ''}>${esc(sp.name)}</option>`).join('');
  if (sel.innerHTML !== html) sel.innerHTML = html;
}
$('mpick').addEventListener('change', (e) => { const sp = S.spots?.[+e.target.value]; if (sp) setProbe(sp.at); });
// What the meter says, for every mode.
function showMeter(v) {
  const lcd = $('mread'), where = $('mwhere');
  const spot = S.bench === 'tube' ? 'a brass turret' : 'a hole on the board';
  lcd.classList.toggle('empty', v === null);
  lcd.textContent = v === null ? (S.red ? '– – –' : 'no probe') : (Math.abs(v) < 0.005 ? '0.00' : v.toFixed(2)) + ' V';
  let msg, prompt = false;
  if (isSandbox() && S.tool !== 'meter') { msg = `Choose the Meter tool, then tap a ${isTubeSb() ? 'turret' : 'hole'}`; prompt = true; }
  else if (S.moving === 'black') { msg = `Tap ${spot}, or pick from the list, to move the black probe`; prompt = true; }
  else if (!S.red) { msg = `Tap ${spot}, or pick from the list, to place the red probe`; prompt = true; }
  else msg = `Red on ${holeName(S.red)}, black on ${holeName(S.black)}${S.bench === 'tube' && S.amp.bnow < 1 ? '. The amp is off.' : ''}`;
  if (where.textContent !== msg) { where.textContent = msg; where.classList.toggle('prompt', prompt); }
}
// Pulsing rings that show where to tap on measuring steps.
const haloGeo = new THREE.RingGeometry(0.9, 1.4, 32).rotateX(-Math.PI / 2);
const haloMat = new THREE.MeshBasicMaterial({ color: 0xffd23f, transparent: true, opacity: 0.8, depthTest: false });
let halos = [];
function updateHalos() {
  for (const h of halos) { scene.remove(h); h.userData.tag?.element.remove(); }
  halos = [];
  const st = S.lesson?.steps?.[S.si];
  if (!S.built) return;
  if (projects.active) {
    // Rings on the holes this step uses. Once the first lead is in, only the other one is left.
    const all = projects.targets(), left = all.filter((t) => !S.pending || stripOf(...t.at) !== stripOf(...S.pending));
    for (const { at, tag } of left) {
      const m = new THREE.Mesh(haloGeo, haloMat);
      m.position.copy(hole(...at)).setY(0.08); m.scale.setScalar(0.55); m.renderOrder = 11; m.userData.at = at;
      // The tag floats a fixed distance above its hole. For neighboring holes, the two lean apart.
      const el = document.createElement('div'), chip = document.createElement('span');
      chip.className = 'taphere'; chip.textContent = tag; el.append(chip);
      const near = all.length > 1 && hole(...all[0].at).distanceTo(hole(...all[1].at)) < 4;
      const lean = near ? (at === all[0].at ? -1 : 1) * 26 * Math.sign(all[1].at[1] - all[0].at[1] || 1) : 0;
      chip.style.cssText = `display:block;white-space:nowrap;transform:translate(${lean}px,-24px)`;
      const o = new CSS2DObject(el);
      m.add(o); m.userData.tag = o; scene.add(m); halos.push(m);
    }
    return;
  }
  if (!st || isSandbox()) return;
  let spots = [];
  if (st.kind === 'measure' && !S.lesson.test) {
    const at = S.lesson.circuit.labels[st.want.label];
    if (!(S.red && nodeOf(S.red) === nodeOf(at)) && !S.done[`${S.lesson.id}:${S.si}`]) spots = [at];
  } else if (st.kind === 'fault' && S.bench === 'tube' && !S.red) {
    spots = [...new Set(S.built.turrets.map((t) => t.userData.tp))].filter((n) => n !== 'ground').map((n) => [n]);
  }
  for (const at of spots) {
    const m = new THREE.Mesh(haloGeo, haloMat);
    m.position.copy(posOf(at)).setY(S.bench === 'tube' ? posOf(at).y + 0.1 : 0.08);
    m.scale.setScalar(S.bench === 'tube' ? 2 : 1.2);
    m.renderOrder = 11; scene.add(m); halos.push(m);
    if (spots.length === 1) {
      const el = document.createElement('div'); el.className = 'taphere'; el.textContent = 'Tap here';
      const tag = new CSS2DObject(el); tag.position.set(0, S.bench === 'tube' ? 3 : 4, 0); m.add(tag); m.userData.tag = tag;
    }
  }
}
// Nearest turret to the pointer on screen, so a fingertip does not have to hit exactly.
function pickTurret(e) {
  const rect = renderer.domElement.getBoundingClientRect();
  const reach = e.pointerType === 'mouse' ? 24 : 44;
  let best = null, bd = reach;
  for (const t of S.built.turrets) {
    const v = t.position.clone().setY(t.position.y + 1.2).project(camera);
    const d = Math.hypot(rect.left + (v.x + 1) / 2 * rect.width - e.clientX, rect.top + (1 - v.y) / 2 * rect.height - e.clientY);
    if (d < bd) { bd = d; best = t.userData.tp; }
  }
  return best;
}
function holeName(at) {
  if (!at) return 'not placed';
  if (at.length === 1) return isTubeSb() ? pointLabel(at[0]) : at[0] === 'ground' ? 'ground lug' : `${at[0]} turret`;
  const [row, col] = at;
  if (row.startsWith('top') || row.startsWith('bot')) return `${row.startsWith('top') ? 'top' : 'bottom'} ${row.endsWith('+') ? '+' : '−'} rail`;
  return `column ${col}, row ${row}`;
}
function meterReading(t) {
  if (!S.red || !S.result) return null;
  return nodeV(nodeOf(S.red), t) - nodeV(nodeOf(S.black), t);
}
const ray = new THREE.Raycaster(), plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), ndc = new THREE.Vector2();
// Tap detection. Phones differ in which events they deliver to a WebGL canvas
// inside an embedded page, so listen for pointer, touch and click events on the
// whole view and act on whichever arrives first for each tap.
// `dragged` is set once a press turns into a rotate, pan or pinch. The browser still
// sends a click when the button comes up, so every path below checks it.
let downAt = null, dragged = false, lastTap = { t: 0, x: 0, y: 0 };
const TAP_SLOP = { mouse: 5, pen: 14, touch: 16 };
function tapAt(x, y, kind) {
  const now = performance.now();
  // The same tap reported a second way (touch, pointer and click all fire).
  if (now - lastTap.t < 450 && Math.hypot(x - lastTap.x, y - lastTap.y) < 24) return;
  lastTap = { t: now, x, y };
  onTap({ clientX: x, clientY: y, pointerType: kind });
}
view.addEventListener('pointerdown', (e) => {
  if (!e.isPrimary) { dragged = true; return; }
  dragged = e.button !== 0;
  downAt = { x: e.clientX, y: e.clientY, t: performance.now(), kind: e.pointerType };
}, true);
addEventListener('pointermove', (e) => { if (e.isPrimary && downAt) noteDrag(e); }, true);
function noteDrag(e) {
  const far = Math.hypot(e.clientX - downAt.x, e.clientY - downAt.y), slop = TAP_SLOP[e.pointerType] ?? 14;
  // A held mouse press that moves even a little is a slow rotate.
  if (far > slop || (e.pointerType === 'mouse' && far > 2 && performance.now() - downAt.t > 350)) dragged = true;
}
view.addEventListener('pointerup', (e) => {
  if (!e.isPrimary || !downAt || e.target.closest?.('#meter, #xray')) return;
  noteDrag(e);
  if (!dragged) tapAt(e.clientX, e.clientY, e.pointerType || 'touch');
  downAt = null;
}, true);
let touch0 = null;
view.addEventListener('touchstart', (e) => { touch0 = e.touches.length === 1 ? { x: e.touches[0].clientX, y: e.touches[0].clientY, t: performance.now() } : null; }, { capture: true, passive: true });
view.addEventListener('touchend', (e) => {
  const t = e.changedTouches[0];
  if (!touch0 || !t || e.target.closest?.('#meter, #xray')) return;
  if (!dragged && Math.hypot(t.clientX - touch0.x, t.clientY - touch0.y) <= TAP_SLOP.touch && performance.now() - touch0.t < 700) tapAt(t.clientX, t.clientY, 'touch');
  touch0 = null;
}, { capture: true, passive: true });
view.addEventListener('click', (e) => { if (!dragged && e.target === renderer.domElement) tapAt(e.clientX, e.clientY, 'mouse'); }, true);

function onTap(e) {
  aim(e);
  if (isSandbox() && S.tool !== 'meter') return sandboxClick(e);
  let h = null;
  if (S.bench === 'tube') {
    const tp = pickTurret(e);
    if (tp) h = [tp];
  } else {
    const p = ray.ray.intersectPlane(plane, new THREE.Vector3());
    const ho = p && holeAt(p);
    if (ho) h = [ho.row, ho.col];
    h = ringNear(e) || h;
  }
  if (h) setProbe(h);
}
function setProbe(h) {
  if (S.moving === 'red') S.red = h; else { S.black = h; S.moving = 'red'; }
  S.meterSwing = null;
  placeProbes();
  logMeasurement();
}
function aim(e) {
  const rect = renderer.domElement.getBoundingClientRect();
  ndc.set(((e.clientX - rect.left) / rect.width) * 2 - 1, -((e.clientY - rect.top) / rect.height) * 2 + 1);
  ray.setFromCamera(ndc, camera);
}
function holeUnderRay() {
  const p = ray.ray.intersectPlane(plane, new THREE.Vector3());
  const ho = p && holeAt(p);
  return ho && isHole(ho.row, ho.col) ? [ho.row, ho.col] : null;
}
// On a touch screen a hole is smaller than a fingertip, so in a project a tap close to a ringed hole counts as that hole.
function ringNear(e) {
  if (!projects.active || e.pointerType === 'mouse') return null;
  const box = renderer.domElement.getBoundingClientRect();
  let best = null, bd = 22;
  for (const m of halos) {
    const v = m.position.clone().project(camera);
    const d = Math.hypot(box.left + (v.x + 1) / 2 * box.width - e.clientX, box.top + (1 - v.y) / 2 * box.height - e.clientY);
    if (d < bd) { bd = d; best = m.userData.at; }
  }
  return best;
}
function partUnderRay() {
  for (const hit of ray.intersectObjects(S.built.group.children, true)) {
    let o = hit.object; while (o && !o.userData.ref) o = o.parent;
    if (o) return o.userData.ref;
  }
  return null;
}
renderer.domElement.addEventListener('pointermove', (e) => {
  if (!isSandbox() || e.pointerType === 'touch' || (e.buttons && downAt)) return;
  aim(e);
  if (S.tool === 'select') { mk.hover(null); renderer.domElement.style.cursor = partUnderRay() ? 'pointer' : ''; return; }
  if (S.tool === 'meter' && isTubeSb()) return;
  const h = isTubeSb() ? pickTurret(e) : holeUnderRay();
  if (String(h) === String(S.hover)) return;
  S.hover = h; mk.hover(h); updateXray();
  renderer.domElement.style.cursor = h ? 'crosshair' : '';
  updateGhost();
});
renderer.domElement.addEventListener('pointerleave', () => { if (isSandbox()) { S.hover = null; mk.hover(null); updateGhost(); } });

$('pRed').addEventListener('click', () => { S.moving = 'red'; placeProbes(); });
$('pBlack').addEventListener('click', () => { S.moving = 'black'; placeProbes(); });
function logMeasurement() {
  setTimeout(() => {
    const v = meterReading(simTime());
    if (v === null) return;
    S.measurements.push({ red: holeName(S.red), black: holeName(S.black), volts: +v.toFixed(2) });
    if (S.measurements.length > 20) S.measurements.shift();
  }, 50);
}

// ---------- step UI ----------
const KIND_LABEL = { choice: 'Predict', goal: 'Try it', measure: 'Measure', number: 'Work it out', explain: 'Explain', fault: 'Fix it', practice: 'Practice' };
function renderTabs() {
  const home = '<button class="home" data-i="menu">☰ Menu</button>';
  if (isSandbox()) { $('tabs').innerHTML = home + `<button role="tab" aria-selected="true" data-i="${S.li}">Sandbox: ${isTubeSb() ? 'tubes' : projects.active ? 'starter project' : 'breadboard and ICs'}</button>`; return; }
  if (S.lesson.test) { $('tabs').innerHTML = home + `<button role="tab" aria-selected="true" data-i="test">Trade test: ${esc(S.lesson.title)}</button>`; return; }
  const mine = LESSONS.map((l, i) => [l, i]).filter(([l]) => (l.bench === 'tube' ? 'tube' : 'ic') === S.track);
  $('tabs').innerHTML = home + mine.map(([l, i], k) => `<button role="tab" aria-selected="${i === S.li}" data-i="${i}">${k + 1}. ${esc(l.title)}</button>`).join('');
}
$('tabs').addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.i === 'menu') return showMenu(true);
  if (projects.active || b.dataset.i === 'test') return;
  loadLesson(['sb', 'tsb'].includes(b.dataset.i) ? b.dataset.i : +b.dataset.i);
});

function renderKnobs() {
  const L = S.lesson, burned = isSandbox() ? null : L.circuit.parts.find((p) => S.values[p.ref + '.burned']);
  const knob = (k) => `<div><label for="k-${k.ref}">${esc(k.label)}</label><select id="k-${k.ref}" data-ref="${k.ref}" ${S.fault && !k.live ? 'disabled' : ''}>${k.options.map((o) => `<option value="${o}" ${o === S.values[k.ref] ? 'selected' : ''}>${esc(k.fmt(o))}</option>`).join('')}</select></div>`;
  $('knobs').innerHTML = isSandbox() ? '' : `<div class="row">${[L.knob, L.knob2].filter((k) => k && !(S.fault && k.secret)).map(knob).join('')}</div>` +
    (burned ? `<button id="replace" class="btn">Replace the burned-out ${burned.type === 'NPN' ? 'transistor' : 'LED'}</button>` : '');
  $('scopewrap').hidden = !L.scope;
  $('replay').hidden = !!L.scope?.audio;
  if (L.scope?.sandbox) { $('legend').innerHTML = '<i style="background:#ff6b5e"></i>Red probe, from switch-on'; return; }
  if (L.scope?.audio) $('legend').innerHTML = '<i style="background:#ff9a3c"></i>Signal at the output jack';
  else if (L.scope) $('legend').innerHTML = L.scope.traces.map(([n, c]) => `<i style="background:${c}"></i>${esc(n)}`).join(' ');
}
$('knobs').addEventListener('change', (e) => {
  const ref = e.target.dataset.ref; if (!ref) return;
  if (S.bench === 'tube' && (S.amp.power || S.amp.bnow >= SAFE_V)) {
    e.target.value = S.values[ref];
    flash(`Stop. B+ is at ${S.amp.bnow.toFixed(0)} V. ${S.amp.power ? 'Switch the amp off and unplug it, then' : 'Still charged:'} clip on the discharge tool and wait until B+ reads 0 V before you touch the chassis.`, 'bad');
    return;
  }
  flash('');
  S.values[ref] = +e.target.value;
  const part = S.built.parts[S.bench === 'tube' ? { rk1: 'Rk1' }[ref] : ref];
  const knob = [S.lesson.knob, S.lesson.knob2].find((k) => k?.ref === ref);
  if (knob.redraw) { rebuild3D(); placeProbes(); }
  else if (part?.userData.setOhms) part.userData.setOhms(S.values[ref]);
  if (part?.userData.setLabel) part.userData.setLabel(S.lesson.knob2.fmt(S.values[ref]).replace(' ', ''));
  solve();
});
$('knobs').addEventListener('click', (e) => {
  if (e.target.id !== 'replace') return;
  const d = S.lesson.circuit.parts.find((p) => S.values[p.ref + '.burned']);
  delete S.values[d.ref + '.burned'];
  S.built.parts[d.ref].userData.setBurned(false);
  flash('');
  renderKnobs(); solve();
});

function flash(msg, kind = '') { const f = $('flash'); f.textContent = msg; f.className = kind; f.hidden = !msg; }

function renderStep() {
  const L = S.lesson, st = L.steps[S.si], key = `${L.id}:${S.si}`;
  $('pills').hidden = !!L.test;
  S.tutorHist = []; $('tutorOut').textContent = ''; S.hintN = 0;
  $('pills').innerHTML = L.steps.map((s, i) => `<button class="${i === S.si ? 'on' : ''} ${S.done[`${L.id}:${i}`] ? 'done' : ''}" data-step="${i}" aria-label="Step ${i + 1}: ${esc(s.title)}">${S.done[`${L.id}:${i}`] ? '✓ ' : ''}${esc(s.title)}</button>`).join('');
  const intro = S.si === 0 && L.intro ? `<div class="intro"><b>${L.test ? 'Your trade test' : 'In this lesson'}</b><p>${esc(L.intro)}</p><p class="muted"${L.test ? ' hidden' : ''}>${L.steps.length} short steps: ${L.steps.map((x) => esc(x.title)).join(', ')}. Each step tells you what to do in the orange box. Tap Next when you are ready to move on.</p></div>` : '';
  let body = `${intro}<p class="stepno">Step ${S.si + 1} of ${L.steps.length}</p><h3>${esc(st.title)}</h3><p>${esc(st.text)}</p><p class="todo"><b>Do this:</b> ${esc(todoFor(st))}</p>`;
  if (st.kind === 'choice') body += `<div class="opts">${st.options.map((o, i) => `<button class="opt" data-o="${i}">${esc(o)}</button>`).join('')}</div>`;
  if (st.kind === 'number') body += `<form id="numf" class="numrow"><input id="num" inputmode="decimal" autocomplete="off" aria-label="Your answer"><span>${esc(st.unit)}</span><button class="btn">Check</button></form>`;
  if (st.kind === 'fault') body += `<p class="muted">Suspects:</p><div class="opts">${st.suspects.map((o) => `<button class="opt" data-s="${esc(o)}">${esc(o)}</button>`).join('')}</div>`;
  if (st.kind === 'explain') body += `<form id="ownf"><textarea id="own" rows="4" aria-label="Your explanation" placeholder="Because…"></textarea><button class="btn">Compare my answer</button></form><div id="points"></div>`;
  if (st.kind === 'quiz') body += '<div id="quiz"></div>';
  if (st.kind === 'practice') body += '<section class="bprac" id="benchPractice"></section>';
  body += `<p id="fb" class="fb"></p><div class="nav"><button id="prev" class="btn ghost" ${L.test ? 'hidden' : ''} ${S.si === 0 ? 'disabled' : ''}>Back</button><button id="next" class="btn ${S.done[key] ? 'ready' : 'ghost'}" ${L.test ? 'disabled' : ''}>${S.si === L.steps.length - 1 ? (L.test ? 'Finish the test' : nextInTrack() >= 0 ? 'Next lesson' : 'Back to menu') : 'Next'}</button></div>`;
  $('step').innerHTML = body;
  if (st.kind === 'practice') mountBenchPractice(L.id, key);
  if (st.kind === 'quiz') renderQuiz();
  if (st.kind === 'explain' && S.own[key]) { $('own').value = S.own[key]; if (S.done[key]) showPoints(st); }
  // entering / leaving fault mode
  const wantFault = st.kind === 'fault';
  if (wantFault && !S.fault) {
    const pool = st.faults.filter((x) => !S.usedFaults.includes(x.id)), f = pool[Math.floor(Math.random() * pool.length)];
    if (L.test) S.usedFaults.push(f.id); // the next job in the test gets a different fault
    S.fault = f; S.faults = [f.apply].flat();
    for (const k of Object.keys(S.values)) if (k.endsWith('.burned')) delete S.values[k];
    if (st.setValues) Object.assign(S.values, st.setValues);
    S.measurements = []; rebuild3D(); placeProbes(); renderKnobs(); solve();
  } else if (!wantFault && S.fault) {
    S.fault = null; S.faults = []; S.values = { ...defaults(L), ...pickKnobs() }; if (st.reset) Object.assign(S.values, defaults(L), st.setValues); rebuild3D(); placeProbes(); renderKnobs(); solve();
  } else if (st.reset) { // a measuring step that needs the circuit in a known state
    S.values = { ...defaults(L), ...st.setValues }; flash(''); rebuild3D(); placeProbes(); renderKnobs(); solve();
  }
  // Live labels would give away measuring and fault-finding answers.
  labels.domElement.classList.toggle('hide', !!L.test || wantFault || st.kind === 'measure' || !$('showv').checked || !renderer.isWebGLRenderer);
  if (st.kind === 'goal') evaluateGoal();
  if (st.kind === 'measure') S.meterSwing = null;
  document.body.classList.toggle('meteroff', !['measure', 'fault'].includes(st.kind) && !(S.bench === 'tube' && st.title === 'Work safely'));
  updateHalos();
}
function todoFor(st) {
  if (st.todo) return st.todo;
  const tube = S.bench === 'tube', spot = tube ? 'a brass turret on the chassis' : 'a hole on the board';
  return {
    choice: 'Tap the answer you think is right. You will see why straight away. Then tap Next.',
    quiz: 'Pick the answer you think is right. Your first answer counts.',
    goal: 'Change the parts in the Parts bin below until the message under this box turns green. Then tap Next.',
    measure: `Tap ${spot} to put the red probe there and read the meter. When the reading is right, the message turns green.`,
    number: 'Work it out, type your answer in the box and tap Check.',
    explain: 'Write one or two sentences. Then tap Compare my answer and check it against the main points.',
    practice: 'Answer one question at a time. Miss one and it comes back later.',
    fault: `Tap ${tube ? 'turrets' : 'holes'} to measure voltages and compare them with a healthy circuit. When you know what is wrong, tap that part in the Suspects list.`,
  }[st.kind];
}
// Explain: the learner writes first, and only then sees the points a full answer has.
function showPoints(st) {
  $('points').innerHTML = `<p>A full explanation has these points. Tick each one that yours made.</p>${st.points.map((p) => `<label class="point"><input type="checkbox"><span>${esc(p)}</span></label>`).join('')}`;
}
function scorePoints(st) {
  const n = $('points').querySelectorAll('input:checked').length;
  markDone(n === st.points.length ? 'You covered it all. That is a full explanation.' : !n ? 'Saved. Now tick the points your answer made.' : `${n} of ${st.points.length} ticked. Add what is missing to your answer, in your own words.`);
}
// Practice at the end of a bench lesson. Progress is kept in this browser, by lesson.
const benchSolid = read('bench.lessons.practice');
function mountBenchPractice(id, key) {
  const qs = PRACTICE.bench[id], done = benchSolid[id] ??= {};
  const mark = () => {
    if (!qs.every((q) => done[q.q])) return;
    if (!S.done[key]) { S.done[key] = true; saveDone(); }
    $('pills').children[S.si]?.classList.add('done');
    $('next').classList.replace('ghost', 'ready');
  };
  mountPractice($('benchPractice'), qs, done, () => {
    write('bench.lessons.practice');
    mark();
  });
  mark();
}
// Next lesson in the same track (tubes or breadboard), or -1 at the end.
function nextInTrack() {
  const tube = (l) => l.bench === 'tube';
  for (let i = S.li + 1; i < LESSONS.length; i++) if (tube(LESSONS[i]) === tube(S.lesson)) return i;
  return -1;
}
function pickKnobs() { const v = {}; for (const k of [S.lesson.knob, S.lesson.knob2].filter(Boolean)) v[k.ref] = S.values[k.ref]; return v; }

function markDone(msg, good = true) {
  const key = `${S.lesson.id}:${S.si}`;
  if (S.failed) return;
  if (good && !S.done[key]) { S.done[key] = true; saveDone(); }
  const fb = $('fb'); if (fb) { fb.textContent = msg; fb.className = 'fb ' + (good ? 'good' : 'bad'); }
  $('pills').children[S.si]?.classList.toggle('done', !!S.done[key]);
  updateHalos();
  const nx = $('next');
  if (nx && S.lesson.test) nx.disabled = !S.done[key];
  if (nx && S.done[key] && !nx.classList.contains('ready')) {
    nx.classList.add('ready'); nx.classList.remove('ghost');
    if (matchMedia('(max-width:820px)').matches) fb.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }
}
// ---------- trade tests ----------
function failTest(why) {
  if (S.failed) return;
  S.failed = true;
  $('step').innerHTML = `<h3>Not this time</h3><p>${esc(why)}</p><p>Every tradesperson has jobs like this one. Go back over it if you want to, then start again. You will get a fresh draw of ${S.lesson.test === 'apprentice' ? 'questions' : 'faults'}.</p><div class="nav"><button type="button" class="btn ghost" data-t="ranks">Back to your rank</button><button type="button" class="btn" data-t="again">Start again</button></div>`;
  $('step').querySelector('[data-t=again]').focus({ preventScroll: true });
  $('aside').scrollTo({ top: 0, behavior: 'smooth' });
}
function renderQuiz() {
  const Q = S.quiz ??= { qs: drawQuestions(), i: 0, right: 0 }, q = Q.qs[Q.i], box = $('quiz');
  const order = q.opts.map((_, i) => i).sort(() => Math.random() - 0.5);
  box.innerHTML = `<p class="stepno">Question ${Q.i + 1} of ${Q.qs.length}</p><p class="prq">${esc(q.q)}</p><div class="opts">${order.map((i) => `<button type="button" class="opt" data-q="${i}">${esc(q.opts[i])}</button>`).join('')}</div><p class="fb" aria-live="polite"></p><button type="button" class="btn" data-qn hidden>Next question →</button>`;
}
function answerQuiz(b) {
  const Q = S.quiz, q = Q.qs[Q.i], box = $('quiz'), ok = b.dataset.q === '0';
  if (ok) Q.right++;
  b.classList.add(ok ? 'right' : 'wrong'); box.querySelector('[data-q="0"]').classList.add('right');
  box.querySelectorAll('.opt').forEach((x) => { x.disabled = true; });
  const fb = box.querySelector('.fb'); fb.className = `fb ${ok ? 'good' : 'bad'}`; fb.textContent = `${ok ? 'Right.' : 'Not quite.'} ${q.why}`;
  if (Q.i < Q.qs.length - 1) { box.querySelector('[data-qn]').hidden = false; return; }
  if (Q.right >= QUIZ.pass) markDone(`${Q.right} of ${Q.qs.length} right. Now show it at the bench.`);
  else { const n = box.querySelector('[data-qn]'); n.textContent = 'See your result'; n.hidden = false; }
}
function nextQuiz() {
  const Q = S.quiz;
  if (Q.i === Q.qs.length - 1) return failTest(`You got ${Q.right} of ${Q.qs.length} right, and you need ${QUIZ.pass}.`);
  Q.i++; renderQuiz(); $('quiz').querySelector('.opt').focus({ preventScroll: true });
}

function evaluateGoal() {
  if (S.failed) return;
  const st = S.lesson.steps[S.si];
  if (st?.kind !== 'goal' || !S.result) return;
  const r = st.check(S.stats, S);
  markDone(r.msg, r.ok);
}

$('step').addEventListener('click', (e) => {
  const L = S.lesson, st = L.steps[S.si];
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.t === 'again') return loadLesson(S.li);
  if (b.dataset.t === 'ranks') { showMenu(true); return ranks.show(); }
  if (b.dataset.q !== undefined) return answerQuiz(b);
  if (b.dataset.qn !== undefined) return nextQuiz();
  if (b.id === 'next' && L.test) {
    if (!S.done[`${L.id}:${S.si}`]) return;
    if (S.si === L.steps.length - 1) { const id = L.test; showMenu(true); return ranks.pass(id); }
    S.si++;
    if (L.steps[S.si].kind === 'fault') { // the next broken one arrives on the bench, unplugged and discharged
      S.fault = null; S.faults = []; S.values = defaults(L);
      if (S.bench === 'tube') { audio.stop(); $('play').textContent = 'Play guitar'; setPower(false); S.amp.heat = 0; S.amp.bnow = 0; }
    }
    renderStep(); $('aside').scrollTo({ top: 0, behavior: 'smooth' });
    return;
  }
  if (b.id === 'next') {
    if (S.si < L.steps.length - 1) { S.si++; renderStep(); }
    else if (nextInTrack() >= 0) loadLesson(nextInTrack());
    else showMenu(true);
    $('aside').scrollTo({ top: 0, behavior: 'smooth' });
    return;
  }
  if (b.id === 'prev') { S.si--; renderStep(); $('aside').scrollTo({ top: 0 }); return; }
  if (b.dataset.o !== undefined) {
    const ok = +b.dataset.o === st.answer;
    b.classList.add(ok ? 'right' : 'wrong');
    markDone((ok ? 'Yes. ' : 'Not quite. ') + st.explain, ok);
    if (!ok) { S.done[`${L.id}:${S.si}`] = true; saveDone(); } // a prediction counts once made
  }
  if (b.dataset.s !== undefined) {
    const ok = b.dataset.s === S.fault.part;
    b.classList.add(ok ? 'right' : 'wrong');
    if (ok) markDone(`Found it after ${S.measurements.length} measurement${S.measurements.length === 1 ? '' : 's'}. ${S.fault.explain}`);
    else if (L.test) failTest(`You picked ${b.dataset.s}, but the fault was somewhere else. ${S.fault.explain}`);
    else markDone(S.fault.near?.[b.dataset.s] || st.nudge || `Not that one. Measure around it: does it behave like a healthy ${b.dataset.s} would?`, false);
  }
});
$('pills').addEventListener('click', (e) => {
  const b = e.target.closest('button[data-step]'); if (!b) return;
  S.si = +b.dataset.step; renderStep();
});
$('step').addEventListener('change', (e) => { if (e.target.closest('.point')) scorePoints(S.lesson.steps[S.si]); });
$('step').addEventListener('submit', (e) => {
  e.preventDefault();
  const st = S.lesson.steps[S.si];
  if (e.target.id === 'ownf') {
    const text = $('own').value.trim();
    if (text.split(/\s+/).length < 5) return markDone('Write at least a short sentence first. It does not have to be perfect.', false);
    S.own[`${S.lesson.id}:${S.si}`] = text;
    showPoints(st); scorePoints(st);
    return;
  }
  if (e.target.id !== 'numf') return; // practice has its own forms
  const v = parseFloat($('num').value.replace(',', '.'));
  if (!Number.isFinite(v)) return markDone('Type a number.', false);
  const ok = Math.abs(v - st.answer) <= Math.abs(st.answer) * st.tol + 1e-9;
  markDone(ok ? 'Correct. ' + st.explain : 'Not yet. Check your units and try again.', ok);
});

function checkMeasure(v) {
  const st = S.lesson.steps[S.si];
  if (S.failed || st?.kind !== 'measure' || S.done[`${S.lesson.id}:${S.si}`] || v === null) return;
  const want = st.want, target = S.node(...S.lesson.circuit.labels[want.label]);
  if (nodeOf(S.red) !== target || nodeOf(S.black) !== '0') return;
  if (want.min !== undefined && v >= want.min && v <= want.max) markDone(`You read ${v.toFixed(2)} V. ${st.explain}`);
  if (want.swingMin !== undefined) {
    S.meterSwing = S.meterSwing || { lo: Infinity, hi: -Infinity };
    S.meterSwing.lo = Math.min(S.meterSwing.lo, v); S.meterSwing.hi = Math.max(S.meterSwing.hi, v);
    if (S.meterSwing.lo < want.swingMin + 0.5 && S.meterSwing.hi > want.swingMax - 0.5) markDone(`It swung from ${S.meterSwing.lo.toFixed(1)} V to ${S.meterSwing.hi.toFixed(1)} V. ${st.explain}`);
  }
}

// ---------- sandbox building ----------
const TOOL_HINT = {
  wire: 'Click the hole for one end, then the hole for the other end. The green strip shows holes that are already joined inside the board, so a wire is only needed between strips.',
  R: 'Click a hole for each leg. Resistors work either way around. Put the legs in different strips, or the resistor is bypassed.',
  C: 'Click the hole for the + leg first, then the − leg (the striped side). Electrolytic capacitors only go in one way.',
  LED: 'Click the hole for the long leg first (+, anode), then the short leg (−, cathode). Always put a resistor in series.',
  DIODE: 'Click the hole for the plain end first (+, anode), then the end with the silver band (−, cathode). Current only flows toward the band.',
  NPN: 'Tap the hole for the middle leg, the base. The emitter goes one hole to the left and the collector one hole to the right, as the E, B and C on the flat face show. Always put a resistor in series with the base.',
  555: 'Tap any hole in the column where pin 1 should go. The chip straddles the center gap: pins 1 to 4 along row e, pins 8 to 5 along row f.',
  meter: 'Tap any hole to move the red probe. To move the black probe, tap Black on the meter first. The scope shows the red probe over time.',
  select: 'Click a part or wire to change its value, flip it or remove it. Delete removes the selected part.',
};
const NAME = { wire: 'wire', R: 'resistor', C: 'capacitor', LED: 'LED', DIODE: '1N4001 diode', NPN: '2N3904 NPN transistor', 555: '555 timer', film: 'film capacitor', elyt: 'electrolytic capacitor' };
const TOOLS = { ic: ['wire', 'R', 'C', 'LED', 'DIODE', 'NPN', '555', 'meter', 'select'], tube: ['wire', 'R', 'film', 'elyt', 'meter', 'select'] };
const TOOL_LABEL = { wire: 'Wire', R: 'Resistor', C: 'Capacitor', LED: 'LED', DIODE: 'Diode', NPN: 'Transistor', 555: '555 chip', film: 'Film cap', elyt: 'Electrolytic', meter: 'Meter', select: 'Select' };
const TUBE_HINT = {
  wire: 'Tap a turret or socket lug for one end, then another for the other end. Turrets take as many leads as you like. The B+ row is the high-voltage bus; the GND row is ground.',
  R: 'Tap a turret for each lead. A classic stage: 1 MΩ grid leak to ground, 1.5 kΩ from cathode to ground, 100 kΩ from plate to the B+ bus.',
  film: 'Film capacitors pass the signal and block DC. Use one between a plate and the next grid or the output: 22 nF is classic.',
  elyt: 'Tap the + end first, then −. A 22 µF electrolytic across the cathode resistor (+ on the cathode side) raises the gain.',
  meter: 'Tap any turret or socket lug to move the red probe. The black probe starts on ground. Switch the amp on to read live voltages.',
  select: 'Tap a part or wire to change its value, flip it or remove it. The amp must be unplugged and discharged first.',
};
const fmtCap = (c) => (c < 1e-6 ? +(c * 1e9).toFixed(1) + ' nF' : +(c * 1e6).toFixed(2) + ' µF');
const autoColor = (a, b) => ([a, b].some((h) => h[0].endsWith('-')) ? 'black' : [a, b].some((h) => h[0].endsWith('+')) ? 'red' : 'yellow');

function candidate(h) {
  const t = S.tool;
  if (isTubeSb()) {
    if (!S.pending || !h) return null;
    const it = { type: t, pins: [S.pending, h] };
    if (t === 'R') it.value = S.opts.TR;
    if (t === 'film') it.value = S.opts.film;
    if (t === 'elyt') it.value = S.opts.elyt;
    if (t === 'wire') it.color = TWIRE[S.opts.tcolor === 'auto' ? (h.startsWith('B+') || S.pending.startsWith('B+') ? 'red' : h.startsWith('GND') || S.pending.startsWith('GND') ? 'black' : 'yellow') : S.opts.tcolor];
    return it;
  }
  if (t === '555') return h && 'abcdefghij'.includes(h[0]) ? { type: '555', col: h[1] } : null;
  if (t === 'NPN') return h && 'abcdefghij'.includes(h[0]) ? { type: 'NPN', pins: [-1, 0, 1].map((d) => [h[0], h[1] + d]) } : null;
  if (!S.pending || !h) return null;
  const it = { type: t, pins: [S.pending, h] };
  if (t === 'R') it.value = S.opts.R;
  if (t === 'C') it.value = S.opts.C;
  if (t === 'wire') it.color = WIRE_COLORS[S.opts.color === 'auto' ? autoColor(S.pending, h) : S.opts.color];
  return it;
}
function setGhost(o) { if (ghost) { scene.remove(ghost); disposeTree(ghost); } ghost = o; if (o) scene.add(o); }
function updateGhost() {
  const it = isSandbox() ? candidate(S.hover) : null;
  if (!it || (it.pins && String(it.pins[0]) === String(it.pins[1]))) return setGhost(null);
  setGhost(isTubeSb() ? ghostify(buildTubeItem(it), !tboard.check(it)) : makeGhost(it, !board.check(it)));
}

function setTool(t) {
  S.tool = t; S.pending = null; mk.anchor(null);
  if (t !== 'select') { S.selected = null; selection.show(null); }
  renderSandbox(); updateGhost();
}

function sandboxClick(e) {
  if (S.tool === 'select') {
    S.selected = partUnderRay();
    selection.show(S.selected ? S.built.parts[S.selected] : null);
    renderInspector();
    return;
  }
  const h = isTubeSb() ? pickTurret(e) : ringNear(e) || holeUnderRay();
  if (!h) return;
  if (tubeLocked()) return;
  flash('');
  if (S.tool === '555' || S.tool === 'NPN') {
    const it = candidate(h);
    if (!it) return flash('Click a hole in the main area of the board, not a power rail.', 'bad');
    return place(it);
  }
  if (!S.pending) {
    const occ = isTubeSb() ? null : board.occupied().get(`${h[0]}${h[1]}`);
    if (occ) return flash(`${holeLabel(h)} already holds a lead of ${occ}. Each hole takes one lead.`, 'bad');
    S.pending = h; mk.anchor(h); renderSandbox(); updateGhost();
    return;
  }
  if (String(h) === String(S.pending)) { S.pending = null; mk.anchor(null); renderSandbox(); updateGhost(); return; }
  if (place(candidate(h))) { S.pending = null; mk.anchor(null); }
  renderSandbox(); updateGhost();
}
function place(it) {
  const err = B().add(it);
  if (err) { flash(err, 'bad'); return false; }
  const ref = B().items.at(-1).ref;
  delete S.values[ref + '.burned'];
  afterEdit();
  return true;
}
function afterEdit() {
  saveBoard(); projects.update(); rebuild3D(); renderInspector(); updateGhost(); renderProbeList(); updateHalos(); solve();
}

$('xray').addEventListener('click', () => { xray.set(!xray.on); updateXray(); });
function renderSandbox() {
  const pj = projects.active, want = projects.tool();
  $('projects').hidden = isTubeSb() || !!pj; $('sbIntro').hidden = !!pj; $('exampleWrap').hidden = !!pj;
  if (halos.length || pj) updateHalos();
  const mode = isTubeSb() ? 'tube' : 'ic';
  const toolHtml = TOOLS[mode].map((t) => `<button data-tool="${t}" aria-pressed="${t === S.tool}">${TOOL_LABEL[t]}</button>`).join('');
  if ($('tools').dataset.mode !== mode) { $('tools').innerHTML = toolHtml; $('tools').dataset.mode = mode; renderExamples(); }
  $('sbIntro').textContent = isTubeSb() ? `Wire your own tube circuit on the turret board. B+ is ${S.values.bplus} V: switch on to hear it. Switch off, unplug and discharge before you change anything.` : 'Build anything on the board. The 9 V battery feeds the top rails. Every part you place is solved by ngspice as you go.';
  for (const b of $('tools').children) { b.setAttribute('aria-pressed', b.dataset.tool === S.tool); b.classList.toggle('want', b.dataset.tool === want && want !== S.tool); if (b.classList.contains('want') && phone.matches) $('tools').scrollLeft = b.offsetLeft - 80; }
  document.body.classList.toggle('meteroff', S.tool !== 'meter');
  const sel = (id, label, opts, cur, fmt) => `<label for="${id}">${label}</label><select id="${id}">${opts.map((o) => `<option value="${o}" ${o === cur ? 'selected' : ''}>${esc(fmt(o))}</option>`).join('')}</select>`;
  const t = S.tool;
  if (isTubeSb()) {
    $('toolOpts').innerHTML = t === 'R' ? sel('optTR', 'Value for new resistors', TR_VALUES, S.opts.TR, fmtR)
      : t === 'film' ? sel('optF', 'Value for new film caps', FILM_VALUES, S.opts.film, fmtCap)
      : t === 'elyt' ? sel('optE', 'Value for new electrolytics', ELYT_VALUES, S.opts.elyt, fmtCap)
      : t === 'wire' ? sel('optTW', 'Wire color', ['auto', ...Object.keys(TWIRE)], S.opts.tcolor, (c) => (c === 'auto' ? 'Automatic (red to B+, black to ground)' : c[0].toUpperCase() + c.slice(1))) : '';
    let hint = TUBE_HINT[t];
    if (S.pending) hint = `First lead on ${pointLabel(S.pending)}. Now tap where the other ${t === 'elyt' ? 'lead (−)' : t === 'wire' ? 'end' : 'lead'} goes. Tap the same turret again or press Esc to cancel.`;
    $('toolHint').textContent = hint;
    $('undo').disabled = !tboard.undoStack.length;
    document.body.classList.toggle('meteroff', t !== 'meter');
    renderInspector();
    return;
  }
  $('toolOpts').innerHTML = t === 'R' ? sel('optR', 'Value for new resistors', R_VALUES, S.opts.R, fmtR)
    : t === 'C' ? sel('optC', 'Value for new capacitors', C_VALUES, S.opts.C, (c) => +(c * 1e6).toFixed(2) + ' µF')
    : t === 'wire' ? sel('optW', 'Wire color', ['auto', ...Object.keys(WIRE_COLORS)], S.opts.color, (c) => (c === 'auto' ? 'Automatic (red to +, black to −)' : c[0].toUpperCase() + c.slice(1))) : '';
  let hint = TOOL_HINT[t];
  if (S.pending) hint = `First lead in ${holeLabel(S.pending)}. Now click the hole for the other ${t === 'LED' ? 'leg (short leg, −)' : t === 'DIODE' ? 'end (the band, −)' : t === 'C' ? 'leg (−, striped side)' : t === 'wire' ? 'end' : 'leg'}. Click the same hole again or press Esc to cancel.`;
  $('toolHint').textContent = hint;
  $('undo').disabled = !board.undoStack.length;
  renderInspector();
  updateXray();
}
$('tools').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) setTool(b.dataset.tool); });
$('toolOpts').addEventListener('change', (e) => {
  if (e.target.id === 'optR') S.opts.R = +e.target.value;
  if (e.target.id === 'optC') S.opts.C = +e.target.value;
  if (e.target.id === 'optW') S.opts.color = e.target.value;
  if (e.target.id === 'optTR') S.opts.TR = +e.target.value;
  if (e.target.id === 'optF') S.opts.film = +e.target.value;
  if (e.target.id === 'optE') S.opts.elyt = +e.target.value;
  if (e.target.id === 'optTW') S.opts.tcolor = e.target.value;
  updateGhost();
});

function renderInspector() {
  const it = isSandbox() && S.selected && B().get(S.selected);
  $('inspector').hidden = !it;
  if (!it) return;
  if (isTubeSb()) {
    const pol = it.type === 'elyt';
    const vals = it.type === 'R' ? TR_VALUES : it.type === 'film' ? FILM_VALUES : it.type === 'elyt' ? ELYT_VALUES : null;
    let h = `<h3>${esc(it.ref)}: ${typeName(it.type)}</h3><p class="muted" style="margin:0">${pol ? '+ lead' : 'One end'} on ${esc(pointLabel(it.pins[0]))}, ${pol ? '− lead' : 'other end'} on ${esc(pointLabel(it.pins[1]))}</p>`;
    if (vals) h += `<label for="insV">Value</label><select id="insV">${vals.map((o) => `<option value="${o}" ${o === it.value ? 'selected' : ''}>${esc(it.type === 'R' ? fmtR(o) : fmtCap(o))}</option>`).join('')}</select>`;
    if (S.tubeOp && it.type !== 'wire') {
      const va = nodeV(S.node(it.pins[0])), vb = nodeV(S.node(it.pins[1]));
      h += `<p style="margin:8px 0 0">Voltage across it now: <b>${(va - vb).toFixed(1)} V</b>${it.type === 'R' ? `, current ${(((va - vb) / it.value) * 1000).toFixed(2)} mA` : ''}</p>`;
    }
    h += `<div class="row" style="margin-top:10px">${pol ? '<button class="btn ghost" data-act="flip">Flip</button>' : ''}<button class="btn ghost" data-act="remove">Remove</button></div>`;
    $('inspector').innerHTML = h;
    return;
  }
  const legs = it.type === '555' ? `pin 1 in column ${it.col}` : it.type === 'NPN' ? `emitter in ${holeLabel(it.pins[0])}, base in ${holeLabel(it.pins[1])}, collector in ${holeLabel(it.pins[2])}`
    : it.type === 'DIODE' ? `plain end in ${holeLabel(it.pins[0])}, band end in ${holeLabel(it.pins[1])}` : `${it.type === 'LED' ? '+ leg' : it.type === 'C' ? '+ leg' : 'one end'} in ${holeLabel(it.pins[0])}, ${it.type === 'LED' || it.type === 'C' ? '− leg' : 'other end'} in ${holeLabel(it.pins[1])}`;
  const burned = S.values[it.ref + '.burned'];
  let h = `<h3>${esc(it.ref)}: ${NAME[it.type]}${burned ? ' (burned out)' : ''}</h3><p class="muted" style="margin:0">${esc(legs)}</p>`;
  if (it.type === 'R') h += `<label for="insV">Value</label><select id="insV">${R_VALUES.map((o) => `<option value="${o}" ${o === it.value ? 'selected' : ''}>${esc(fmtR(o))}</option>`).join('')}</select>`;
  if (it.type === 'C') h += `<label for="insV">Value</label><select id="insV">${C_VALUES.map((o) => `<option value="${o}" ${o === it.value ? 'selected' : ''}>${+(o * 1e6).toFixed(2)} µF</option>`).join('')}</select>`;
  const live = S.result && !burned && ['LED', 'DIODE', 'NPN'].includes(it.type);
  if (live) h += `<p style="margin:8px 0 0">${it.type === 'NPN' ? 'Base and collector current' : 'Current'} now: <b id="insI">–</b></p>`;
  h += `<div class="row" style="margin-top:10px">${['LED', 'C', 'DIODE', 'NPN'].includes(it.type) ? '<button class="btn ghost" data-act="flip">Flip</button>' : ''}${burned ? '<button class="btn" data-act="replace">Replace</button>' : ''}<button class="btn ghost" data-act="remove">Remove</button></div>`;
  $('inspector').innerHTML = h;
}
$('inspector').addEventListener('change', (e) => {
  if (e.target.id !== 'insV') return;
  if (tubeLocked()) { renderInspector(); return; }
  B().update(S.selected, { value: +e.target.value }); afterEdit();
});
$('inspector').addEventListener('click', (e) => {
  const act = e.target.closest('button')?.dataset.act; if (!act) return;
  if (tubeLocked()) return;
  const ref = S.selected;
  if (act === 'remove') { B().remove(ref); delete S.values[ref + '.burned']; S.selected = null; selection.show(null); }
  if (act === 'flip') { const it = B().get(ref); B().update(ref, { pins: [...it.pins].reverse() }); }
  if (act === 'replace') { delete S.values[ref + '.burned']; flash(''); }
  afterEdit(); renderSandbox();
});
$('undo').addEventListener('click', () => { if (tubeLocked()) return; if (B().undo()) { S.selected = null; selection.show(null); afterEdit(); renderSandbox(); } });
$('clearb').addEventListener('click', () => { if (!B().items.length || tubeLocked()) return; B().clear(); S.selected = null; if (!isTubeSb()) S.values = { vcc: 9 }; flash('Board cleared. Undo brings it back.', 'good'); afterEdit(); renderSandbox(); });
function renderExamples() {
  const opts = isTubeSb() ? Object.entries(TUBE_EXAMPLES).map(([k, x]) => [k, x.title]) : [['led', 'LED and resistor'], ['rc', 'Charging a capacitor'], ['555', '555 blinker'], ['diode', 'Diode protecting an LED'], ['transistor', 'Transistor switch']];
  $('example').innerHTML = '<option value="">Choose a circuit…</option>' + opts.map(([k, t]) => `<option value="${k}">${esc(t)}</option>`).join('');
}
$('example').addEventListener('change', (e) => {
  if (isTubeSb()) {
    const x = TUBE_EXAMPLES[e.target.value]; e.target.value = ''; if (!x || tubeLocked()) return;
    tboard.load(x.items); S.selected = null; selection.show(null);
    flash(`Loaded ${x.title.toLowerCase()}. Switch on and press Play to hear it, then switch off, unplug, discharge and change it however you like. Undo brings back your own board.`, 'good');
    afterEdit(); renderSandbox(); return;
  }
  const L = LESSONS.find((l) => l.id === e.target.value); e.target.value = ''; if (!L) return;
  const c = L.circuit;
  board.load(boardItems(c));
  S.values = { vcc: 9 }; S.selected = null; selection.show(null);
  flash(`Loaded the ${c.title.toLowerCase().replace("led", "LED")} circuit. Change it however you like. Undo brings back your own board.`, 'good');
  afterEdit(); renderSandbox();
});
addEventListener('keydown', (e) => {
  if (!isSandbox() || e.target.closest?.('input,select,textarea')) return;
  if (e.key === 'Escape') { S.pending = null; mk.anchor(null); S.selected = null; selection.show(null); renderSandbox(); updateGhost(); }
  if ((e.key === 'Delete' || e.key === 'Backspace') && S.selected) { e.preventDefault(); if (tubeLocked()) return; B().remove(S.selected); S.selected = null; selection.show(null); afterEdit(); renderSandbox(); }
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); $('undo').click(); }
});

function renderChecks() {
  if (projects.hideChecks) { $('checks').innerHTML = '<li>Board check is off while you look for the mistake.</li>'; $('undo').disabled = !B().undoStack.length; return; }
  const list = S.checks.length ? S.checks : [{ level: 'ok', text: B().items.length ? 'No wiring problems spotted.' : 'The board is empty. Pick a tool and start building, or load an example.' }];
  $('checks').innerHTML = list.map((c) => `<li class="${c.level}">${esc(c.text)}</li>`).join('');
  $('undo').disabled = !B().undoStack.length;
}
function sandboxReadout(t) {
  if (isTubeSb()) {
    const bits = [];
    if (S.tubeOp) for (const h of ['a', 'b']) {
      const p = S.node(`V1${h} plate`), k = S.node(`V1${h} cathode`);
      const hv = (n) => (n === '0' ? 0 : S.tubeOp.hot[n] ?? 0);
      if (tboard.items.some((it) => it.pins.some((x) => x.startsWith(`V1${h}`)))) bits.push(`V1${h} plate ${hv(p).toFixed(0)} V, cathode ${hv(k).toFixed(2)} V`);
    }
    if (S.gain !== null && S.gain !== undefined && Math.abs(S.gain) > 0.05) bits.push(`gain from IN to OUT ×${Math.abs(S.gain).toFixed(1)}${S.gain < 0 ? ' (inverted)' : ''}`);
    const txt = bits.length ? 'When warmed up: ' + bits.join(' · ') : '';
    if ($('readout').textContent !== txt) $('readout').textContent = txt;
    return;
  }
  const r = S.result; if (!r) { $('readout').textContent = ''; return; }
  const bits = [];
  for (const p of board.parts.filter((x) => x.type === 'LED')) {
    const i = ledCurrent(r, p.ref);
    const mA = S.values[p.ref + '.burned'] || !i ? 0 : Math.max(0, sample(r.time, i, t) * 1000);
    S.built.parts[p.ref]?.userData.setBrightness(Math.min(1.3, mA / 15));
    bits.push(`${p.ref} ${S.values[p.ref + '.burned'] ? 'burned out' : mA.toFixed(1) + ' mA'}`);
    if (p.ref === S.selected && $('insI')) $('insI').textContent = mA.toFixed(1) + ' mA';
  }
  const mA = (ref) => { const i = ledCurrent(r, ref); return i ? Math.max(0, sample(r.time, i, t) * 1000) : 0; };
  const show = (x) => (x > 0 && x < 1 ? x.toFixed(2) : x.toFixed(1)) + ' mA';
  for (const p of board.parts.filter((x) => x.type === 'DIODE' || x.type === 'NPN')) {
    const txt = S.values[p.ref + '.burned'] ? 'burned out' : p.type === 'DIODE' ? show(mA(p.ref)) : `base ${show(mA(p.ref + 'b'))}, collector ${show(mA(p.ref + 'c'))}`;
    bits.push(`${p.ref} ${txt}`);
    if (p.ref === S.selected && $('insI')) $('insI').textContent = txt.replace('base ', '').replace('collector ', '');
  }
  if (S.period) bits.push(`555 blinking at ${(1 / S.period).toFixed(2)} Hz (period ${S.period.toFixed(2)} s)`);
  $('readout').textContent = bits.length ? 'Live: ' + bits.join(' · ') : '';
}

// ---------- tutor ----------
function sandboxContext() {
  const def = board.def();
  return {
    mode: 'Free-build sandbox. The student placed every part and wire themselves. Help them get their own circuit working; explain, do not rebuild it for them.',
    supply: '9 V battery: + to the top + rail (red), − to the top − rail (blue). Bottom rails are separate unless wired. Each column has two 5-hole strips, a-e and f-j, split by the center gap.',
    parts: board.items.map((it) => it.type === 'NPN' ? `${it.ref}: 2N3904 NPN transistor, emitter ${holeLabel(it.pins[0])}, base ${holeLabel(it.pins[1])}, collector ${holeLabel(it.pins[2])}${S.values[it.ref + '.burned'] ? ' (burned out)' : ''}` : it.type === '555' ? `${it.ref}: NE555, pin 1 at e${it.col} (pins 1-4 along row e, 8-5 along row f)` : `${it.ref}: ${it.type === 'wire' ? 'wire' : it.type === 'R' ? fmtR(it.value) + ' resistor' : it.type === 'C' ? +(it.value * 1e6).toFixed(2) + ' µF electrolytic (+ leg first)' : it.type === 'DIODE' ? '1N4001 diode (anode first, band second)' : 'red LED (anode first)'} from ${holeLabel(it.pins[0])} to ${holeLabel(it.pins[1])}${S.values[it.ref + '.burned'] ? ' (burned out)' : ''}`),
    spiceNetlist: sandboxNetlist(def, S.values).netlist.split('\n').filter((l) => !l.startsWith('.subckt') && !/^[BRS]\w* .*(gnd|ctl|q|oi)/.test(l)).slice(0, 60).join('\n'),
    boardChecks: S.checks.map((c) => c.text),
    live: $('readout').textContent,
    studentMeasurements: S.measurements.slice(-10),
    meter: `red probe at ${holeName(S.red)}, black probe at ${holeName(S.black)}`,
  };
}
function tubeSandboxContext() {
  return {
    mode: 'Free-build tube sandbox on a turret board. The student wired every part themselves. Help them get their own amp working and explain why; do not rebuild it for them. Always reinforce high-voltage habits: switch off, unplug, discharge, measure B+ near 0 V before touching.',
    supply: `B+ bus ${S.values.bplus} V (lethal in real life), ground bus, input jack IN (guitar), output jack OUT (1 MΩ load). One 12AX7: two triodes V1a and V1b; their plate, grid and cathode lugs are wiring points.`,
    amp: `Amp is ${S.amp.power ? 'ON' : 'OFF'}, warmth ${(S.amp.heat * 100).toFixed(0)}%, B+ now ${S.amp.bnow.toFixed(0)} V`,
    parts: tboard.items.map((it) => `${it.ref}: ${it.type === 'wire' ? 'wire' : it.type === 'R' ? fmtR(it.value) + ' resistor' : fmtCap(it.value) + ' ' + typeName(it.type)} from ${pointLabel(it.pins[0])} to ${pointLabel(it.pins[1])}`),
    operatingPointWhenWarm: S.tubeOp ? Object.fromEntries(Object.entries(S.tubeOp.hot).filter(([k]) => !k.includes('#') && !k.includes('.')).map(([k, v]) => [k, +v.toFixed(2)])) : 'not solved',
    smallSignalGainInToOut: S.gain === null || S.gain === undefined ? 'n/a' : +S.gain.toFixed(1),
    boardChecks: S.checks.map((c) => c.text),
    studentMeasurements: S.measurements.slice(-10),
    meter: `red probe at ${holeName(S.red)}, black probe at ${holeName(S.black)}`,
  };
}
function tutorContext() {
  if (isTubeSb()) return tubeSandboxContext();
  if (isSandbox()) {
    const c = sandboxContext();
    if (!projects.active) return c;
    if (projects.hideChecks) delete c.boardChecks;
    return { ...c, mode: 'Starter project in the sandbox: the student wires a given circuit by hand, one step at a time. Help with the current step.', ...projects.context() };
  }
  const L = S.lesson, st = L.steps[S.si];
  const parts = S.bench === 'tube' ? [`Two-stage 12AX7 preamp: B+ ${S.values.bplus} V, plate resistors 100 kΩ, V1a cathode resistor ${fmtR(S.values.rk1)} bypassed by 22 µF, V1b cathode 1.5 kΩ bypassed, 22 nF coupling caps, 1 MΩ volume pot at ${Math.round(S.amp.vol * 10)}/10`, `Amp is ${S.amp.power ? 'ON' : 'OFF'}, tube warmth ${(S.amp.heat * 100).toFixed(0)}%, B+ now ${S.amp.bnow.toFixed(0)} V`] : L.circuit.parts.map((p) => p.type === '555' ? 'U1: NE555 timer' : `${p.ref}: ${p.type === 'R' ? fmtR(S.values[p.ref]) + ' resistor' : p.type === 'C' ? (S.values[p.ref] * 1e6).toFixed(1) + ' µF capacitor (as labeled)' : p.type === 'DIODE' ? '1N4001 diode, its band is the cathode' : p.type === 'NPN' ? '2N3904 NPN transistor' : 'red LED'}${S.values[p.ref + '.burned'] ? ' (burned out)' : ''}`);
  const ctx = {
    lesson: L.title, step: `${KIND_LABEL[st.kind] || st.title}: ${st.text}`, supply: S.bench === 'tube' ? `${S.values.bplus} V B+ (lethal)` : `${S.values.vcc} V battery`, parts,
    liveStats: S.bench === 'tube' ? 'use the student measurements' : Object.fromEntries(Object.entries(S.stats).map(([k, v]) => [k, Number.isFinite(v) ? +v.toFixed(3) : 'n/a'])),
    studentMeasurements: S.measurements.slice(-10),
    meter: `red probe at ${holeName(S.red)}, black probe at ${holeName(S.black)}`,
  };
  if (st.kind === 'choice') ctx.correctOptionForYourEyesOnly = st.options[st.answer];
  if (st.kind === 'number') ctx.correctAnswerForYourEyesOnly = `${st.answer} ${st.unit}`;
  if (st.kind === 'explain') { ctx.studentExplanation = $('own')?.value || 'nothing written yet'; ctx.pointsForYourEyesOnly = st.points; }
  if (st.kind === 'practice') ctx.practiceQuestion = $('step').querySelector('.prq')?.textContent;
  if (S.fault) ctx.hiddenFaultNeverReveal = `${S.fault.part}: ${S.fault.explain}`;
  return ctx;
}
async function tutor(question) {
  const out = $('tutorOut');
  const st = S.lesson.steps[S.si];
  out.textContent = 'Thinking…';
  try {
    const ans = await askTutor(S.tutorHist, tutorContext(), question, (t) => { out.textContent = t; });
    if (ans !== null) { out.textContent = ans; return; }
  } catch (e) {
    if (e?.code === 'rate_limited') { out.textContent = 'The tutor is busy. Try again in a minute.'; return; }
  }
  const hints = HINTS[{ ask: 'choice', fix: 'fault' }[projects.kind] || projects.kind || st.kind] || HINTS.sandbox;
  out.textContent = hints[(S.hintN++) % hints.length];
}
$('hint').addEventListener('click', () => tutor('I am stuck. Give me one hint for this step.'));
$('askf').addEventListener('submit', (e) => { e.preventDefault(); const q = $('ask').value.trim(); if (!q) return; $('ask').value = ''; tutor(q); });
// Outside Claude there is no live AI, so the question box goes away and only the hint button stays.
tutorAvailable().then((ok) => {
  $('tutorNote').textContent = ok ? 'Answers come from Claude. It will coach you, not hand over answers.' : 'Stuck? Get a hint for this step. Press again for another one.';
  $('askf').hidden = !ok;
});

$('showv').addEventListener('change', () => labels.domElement.classList.toggle('hide', !$('showv').checked || ['fault', 'measure'].includes(S.lesson.steps[S.si].kind)));
$('replay').addEventListener('click', () => { S.clock0 = performance.now(); projects.replay(); });

// ---------- tube amp controls ----------
const audio = new TubeAmpAudio();
const audioParams = () => ({ pickup: S.amp.pickup, vol: S.amp.vol, bypass: S.amp.bypass, live: (S.faults.some((f) => f.id === 'heater') ? 0 : S.amp.heat) * (S.amp.bnow / (S.values.bplus || 300)) });
function setPower(on) {
  S.amp.power = on;
  if (on) S.amp.discharging = false;
  $('power').textContent = on ? 'Switch off and unplug' : 'Plug in and switch on';
  $('power').classList.toggle('on', on);
  $('discharge').disabled = on;
  S.built?.parts.setPower?.(on);
}
$('power').addEventListener('click', () => setPower(!S.amp.power));
$('discharge').addEventListener('click', () => { S.amp.discharging = true; flash(''); });
$('play').addEventListener('click', async () => {
  if (audio.playing) { audio.stop(); $('play').textContent = 'Play guitar'; return; }
  try { await audio.start(); audio.set({ curves: S.curves, ...audioParams() }); $('play').textContent = 'Stop'; }
  catch { flash('This browser blocked audio. Tap Play again.', 'bad'); }
});
$('pickup').addEventListener('change', (e) => { S.amp.pickup = +e.target.value; });
$('vol').addEventListener('input', (e) => { S.amp.vol = +e.target.value / 10; S.built.parts.setVolume?.(S.amp.vol); $('volv').textContent = e.target.value; });
$('vol').addEventListener('change', () => { if (S.bench === 'tube') { S.values.vol = S.amp.vol; solve(); } });
$('bypass').addEventListener('change', (e) => { S.amp.bypass = e.target.checked; });

let lastT = performance.now();
function stepAmp() {
  const now = performance.now(), dt = Math.min(0.1, (now - lastT) / 1000); lastT = now;
  const A = S.amp, bp = S.values.bplus || 300;
  if (A.power) { A.bnow += (bp - A.bnow) * (1 - Math.exp(-dt / 0.4)); A.heat += (1 - A.heat) * (1 - Math.exp(-dt / 2.2)); }
  else { A.bnow *= Math.exp(-dt / (A.discharging ? 0.25 : 10)); A.heat *= Math.exp(-dt / 3); if (A.bnow < 0.5) A.discharging = false; }
  if (S.bench !== 'tube') return;
  const dead = S.faults.some((f) => f.id === 'heater');
  S.built.parts.V1.userData.setHeat(dead ? 0 : A.heat);
  if (audio.playing && A.power && A.heat > 0.9 && !A.bypass) { if (!A.played) { A.played = true; evaluateGoal(); } }
  audio.set(audioParams());
  $('bnow').textContent = `B+ ${A.bnow.toFixed(0)} V`;
  $('bnow').className = A.bnow >= SAFE_V ? 'danger' : 'safe';
  if (S.lesson.steps[S.si].kind === 'goal') evaluateGoal();
}

// ---------- frame loop ----------
function resize() {
  const w = view.clientWidth, h = view.clientHeight;
  renderer.setSize(w, h); labels.setSize(w, h);
  camera.aspect = w / h; camera.updateProjectionMatrix();
  if (!userMoved) {
    const vf = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const W = isTubeSb() ? 54 : S.bench === 'tube' ? 52 : isSandbox() ? 43 : 42;
    const frame = projects.active?.frame || S.lesson?.frame;
    if (frame) {
      const [c0, c1] = frame, half = (c1 - c0) / 2 + 3;
      controls.target.set((c0 + c1) / 2 - 32, -1, -1.6); // leaves room above the top rails for the X-ray button
      camera.position.copy(controls.target).addScaledVector(SANDBOX_DIR, Math.max(half / (vf * camera.aspect), 14 / vf));
      return;
    }
    if (isTubeSb()) controls.target.set(4, -1, 3); else controls.target.set(isSandbox() ? -8 : -6, -1, 1);
    camera.position.copy(controls.target).addScaledVector(isSandbox() ? SANDBOX_DIR : VIEW_DIR, Math.max(W / (vf * camera.aspect), (isSandbox() ? 20 : 26) / vf));
  }
}
new ResizeObserver(resize).observe(view);

renderer.setAnimationLoop(() => {
  controls.update();
  stepAmp();
  const r = S.result;
  if (isSandbox() && !isTubeSb()) {
    const t = simTime();
    const v = r ? meterReading(t) : null;
    showMeter(v);
    if (projects.kind === 'measure' && r) { const at = projects.targets()[0]?.at; if (at) projects.meter(S.tool === 'meter' ? v : null, !!S.red && nodeOf(S.red) === nodeOf(at) && nodeOf(S.black) === '0'); }
    sandboxReadout(t);
    const t0 = r ? (S.loop ? S.loop[0] : 0) : 0, t1 = r ? (S.loop ? S.loop[1] : r.time.at(-1)) : 1;
    const nn = r && S.red ? nodeOf(S.red) : null;
    drawScope($('scope'), { time: r ? r.time : [0, 1], t0, t1, cursor: r ? t : undefined, vmin: -0.5, vmax: 10,
      traces: nn ? [{ values: nn === '0' ? new Float64Array(r.time.length) : r.v[nn] || new Float64Array(r.time.length), color: '#ff6b5e' }] : [] });
  } else if (r && S.lesson) {
    const t = simTime();
    if (isTubeSb()) sandboxReadout(t);
    const d = S.lesson.circuit.parts.find((p) => p.type === 'LED');
    if (d && r.iled && S.bench !== 'tube') S.built.parts[d.ref].userData.setBrightness(S.values[d.ref + '.burned'] ? 0 : Math.max(0, Math.min(1.3, sample(r.time, r.iled, t) / 15)));
    for (const [name, el] of Object.entries(S.labelEls)) el.textContent = nodeV(S.node(...S.lesson.circuit.labels[name]), t).toFixed(2) + ' V';
    const v = meterReading(t);
    showMeter(v);
    checkMeasure(v);
    if (S.lesson.scope?.audio) {
      const cv = $('scope');
      if (audio.playing) {
        const d = new Float32Array(audio.analyser.fftSize); audio.analyser.getFloatTimeDomainData(d);
        drawScope(cv, { time: Float64Array.from(d, (_, i) => i), t0: 0, t1: d.length - 1, vmin: -1, vmax: 1, traces: [{ values: d, color: '#ff9a3c' }] });
      } else drawScope(cv, { time: [0, 1], t0: 0, t1: 1, vmin: -1, vmax: 1, traces: [] });
    } else if (S.lesson.scope) {
      const t0 = S.loop ? S.loop[0] : 0, t1 = S.loop ? S.loop[1] : r.time.at(-1);
      drawScope($('scope'), { time: r.time, t0, t1, cursor: t, vmin: -0.5, vmax: S.lesson.scope.vmax,
        traces: S.lesson.scope.traces.map(([n, c]) => { const nn = S.node(...S.lesson.circuit.labels[n]); return { values: r.v[nn] || new Float64Array(r.time.length), color: c }; }) });
    }
  }
  if (halos.length) haloMat.opacity = 0.75 + 0.25 * Math.sin(performance.now() / 250);
  renderer.render(scene, camera);
  labels.render(scene, camera);
});

// test hook: place the red probe programmatically
window.__bench = { probe: (...at) => { S.red = at; S.meterSwing = null; placeProbes(); logMeasurement(); }, state: S, board, projects, afterEdit, loadLesson, halos: () => halos.length,
  screenOf: (row, col) => { const v = (col === undefined ? S.built.tpPosition(row) : hole(row, col)).project(camera), r = renderer.domElement.getBoundingClientRect(); return [r.left + (v.x + 1) / 2 * r.width, r.top + (1 - v.y) / 2 * r.height]; } };

// ---------- boot ----------
function showMenu(on) {
  if (on) ranks.drawCard();
  $('menu').hidden = !on;
  if (on) $('rankcard').querySelector('button').focus();
}
let engineP = null;
const trackHooks = {
  onMenu: () => showMenu(true),
  onBench: async (b) => {
    const target = b.go === 'sandbox' ? 'sb' : LESSONS.findIndex((l) => l.id === b.id);
    try { await engineP; loadLesson(target); } catch { /* status already shows the error */ }
  },
  ask: { available: tutorAvailable, ask: askTutor },
};
const basics = createBasics(trackHooks), circuits = createCircuits(trackHooks);
const radio = createRadio({ onMenu: () => showMenu(true), ask: { available: tutorAvailable, ask: askTutor } });
// Open one job from the rank page, whichever track it is in.
async function openJob({ track, id }, toPractice) {
  showMenu(false);
  if (track === 'basics') return basics.show(id, toPractice);
  if (track === 'circuits') return circuits.show(id, toPractice);
  if (track === 'radio') return radio.show(id);
  try { await engineP; loadLesson(track === 'project' ? 'sb' : LESSONS.findIndex((l) => l.id === id), track === 'project' ? id : null); } catch { /* status already shows the error */ }
}
const save = createSave({
  onMenu: () => showMenu(true),
  boards: () => ({ ic: (ownBoard || board).items, tube: tboard.items }),
  before: () => { if (projects.active) loadLesson('sb'); }, // an open project would write its old step back over the loaded one
  setBoard: (which, items) => { const tube = which === 'tube'; (tube ? tboard : board).load(items); storeBoard(tube); },
  after: () => { if (S.built) loadLesson(S.li); }, // also switches a tube amp off before its board changes hands
});
const ranks = createRanks({ onSave: () => save.show(), card: $('rankcard'), hero: $('heroimg'), go: openJob, onMenu: () => { for (const x of [basics, circuits, radio]) if (x.open) x.hide(); showMenu(true); },
  startTest: async (id) => { showMenu(false); try { await engineP; loadLesson(id); } catch { /* status already shows the error */ } } });
$('menu').addEventListener('click', async (e) => {
  const go = e.target.closest('button[data-go]')?.dataset.go; if (!go) return;
  showMenu(false);
  if (go === 'radio') return radio.show(new URLSearchParams(location.search).get('step') || location.hash.match(/^#radio-([a-z0-9-]+)/)?.[1]);
  if (go === 'basics') return basics.show(new URLSearchParams(location.search).get('topic') || location.hash.match(/^#basics-([a-z0-9]+)/)?.[1]);
  if (go === 'real') return basics.show('firstbench');
  if (go === 'circuits') return circuits.show(new URLSearchParams(location.search).get('topic') || location.hash.match(/^#circuits-([a-z0-9]+)/)?.[1]);
  const pid = location.hash.match(/^#project-([a-z0-9-]+)/)?.[1];
  const target = go === 'projects' ? 'sb' : go === 'sandbox-ic' ? 'sb' : go === 'sandbox-tube' ? 'tsb' : LESSONS.findIndex((l) => (l.bench === 'tube') === (go === 'learn-tube'));
  try {
    await engineP; loadLesson(target, go === 'projects' && projects.PROJECTS.some((p) => p.id === pid) ? pid : null);
    if (go === 'projects') projects.drawList(true);
    else if (go === 'sandbox-ic') projects.drawList(!board.items.length);
  } catch (e) { console.error(e); /* status already shows engine errors */ }
});
(async () => {
  S.lesson = LESSONS[0]; renderTabs();
  $('status').textContent = 'Loading the circuit solver (about 2.5 MB)…';
  engineP = startEngine();
  const want = new URLSearchParams(location.search).get('go') || (location.hash.startsWith('#basics') ? 'basics' : location.hash.startsWith('#circuits') ? 'circuits' : location.hash.startsWith('#radio') ? 'radio' : location.hash.startsWith('#project') ? 'projects' : null);
  if (location.hash === '#ranks') { showMenu(true); ranks.show(); }
  else if (want) $('menu').querySelector(`[data-go="${want}"]`)?.click();
  else showMenu(true);
  try {
    await engineP;
    if (!S.result && !S.tubeOp && S.li === 0 && !want && $('menu').hidden === false) $('status').textContent = 'Solver ready.';
  } catch (e) {
    $('status').textContent = 'Could not start the simulation engine: ' + e.message;
    console.error(e);
  }
})();
