import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { CSS2DRenderer, CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { hole, holeAt, makeBreadboard } from './scene/breadboard.js';
import { buildCircuit3D, makeProbe } from './scene/build.js';
import { startEngine, run, sample } from './sim/engine.js';
import { buildNetlist, stripOf } from './circuit/netlist.js';
import { LESSONS, defaults, fmtR } from './circuit/lessons.js';
import { askTutor, tutorAvailable, HINTS } from './ui/tutor.js';
import { drawScope } from './ui/scope.js';
import { buildTubeBench } from './scene/tubebench.js';
import { tubeNetlist, curvesFrom, TEST_POINTS } from './circuit/tube.js';
import { TubeAmpAudio } from './audio/amp.js';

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
const redProbe = makeProbe(0xd8352a), blackProbe = makeProbe(0x1a1a1a);
scene.add(redProbe, blackProbe);

// ---------- state ----------
const S = {
  li: 0, si: 0, lesson: null, values: {}, faults: [], fault: null,
  built: null, labelEls: {}, result: null, node: null, stats: {}, clock0: 0, loop: null,
  red: null, black: ['top-', 2], moving: 'red', meterSwing: null,
  amp: { power: false, heat: 0, bnow: 0, discharging: false, played: false, pickup: 0.4, vol: 0.5, bypass: false },
  done: {}, tutorHist: [], measurements: [], stepState: {},
};

// ---------- lesson loading ----------
function loadLesson(i) {
  S.li = i; S.lesson = LESSONS[i]; S.si = 0; S.faults = []; S.fault = null;
  S.values = defaults(S.lesson); S.stepState = {};
  S.bench = S.lesson.bench || 'breadboard';
  S.black = S.bench === 'tube' ? ['ground'] : ['top-', 2];
  S.red = null; S.moving = 'red';
  if (S.bench !== 'tube') { audio.stop(); setPower(false); S.amp.heat = 0; S.amp.bnow = 0; }
  breadboard.visible = S.bench === 'breadboard';
  $('amp').hidden = S.bench !== 'tube';
  $('hint0').textContent = S.bench === 'tube' ? 'Drag to orbit, pinch or scroll to zoom. Click a brass turret to put the red meter probe there.' : 'Drag to orbit, pinch or scroll to zoom. Click any hole to put the red meter probe there.';
  userMoved = false; resize();
  rebuild3D();
  placeProbes();
  renderTabs(); renderKnobs(); renderStep();
  solve();
}

function rebuild3D() {
  if (S.built) { scene.remove(S.built.group); for (const o of Object.values(S.labelObjs || {})) scene.remove(o); }
  S.built = S.bench === 'tube' ? buildTubeBench(S.values) : buildCircuit3D(S.lesson.circuit, S.values);
  scene.add(S.built.group);
  if (S.bench === 'tube') { S.built.parts.setPower(S.amp.power); S.built.parts.setVolume(S.amp.vol); }
  S.labelEls = {}; S.labelObjs = {};
  const colors = ['#ff6b5e', '#ffd23f', '#5aa8ff', '#ff8a7a'];
  Object.entries(S.lesson.circuit.labels).forEach(([name, at], k) => {
    const el = document.createElement('div');
    el.className = 'probe'; el.style.setProperty('--c', colors[k % 4]);
    el.innerHTML = `<b>${esc(name)}</b><span>–</span>`;
    const o = new CSS2DObject(el); o.position.copy(posOf(at)).setY(S.bench === 'tube' ? 7 : 4);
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
  if (S.bench === 'tube') { try { return await solveTube(id); } catch (e) { $('status').textContent = 'Simulation error: ' + e.message; return; } }
  const analysis = L.analysis(S.values);
  const { netlist, node } = buildNetlist(L.circuit, { faults: S.faults, values: S.values, analysis });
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
        return solve();
      }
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
function placeProbes() {
  for (const [p, at] of [[redProbe, S.red], [blackProbe, S.black]]) {
    p.visible = !!at;
    if (at) p.position.copy(posOf(at)).setY(S.bench === 'tube' ? posOf(at).y - 0.6 : 0);
  }
  $('mmove').textContent = S.moving === 'red' ? 'Next click moves: red probe' : 'Next click moves: black probe';
}
function holeName(at) {
  if (!at) return 'not placed';
  if (at.length === 1) return at[0] === 'ground' ? 'ground lug' : `${at[0]} turret`;
  const [row, col] = at;
  if (row.startsWith('top') || row.startsWith('bot')) return `${row.startsWith('top') ? 'top' : 'bottom'} ${row.endsWith('+') ? '+' : '−'} rail`;
  return `column ${col}, row ${row}`;
}
function meterReading(t) {
  if (!S.red || !S.result) return null;
  return nodeV(nodeOf(S.red), t) - nodeV(nodeOf(S.black), t);
}
const ray = new THREE.Raycaster(), plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), ndc = new THREE.Vector2();
let downAt = null;
renderer.domElement.addEventListener('pointerdown', (e) => { downAt = [e.clientX, e.clientY]; });
renderer.domElement.addEventListener('pointerup', (e) => {
  if (!downAt || Math.hypot(e.clientX - downAt[0], e.clientY - downAt[1]) > 6) return;
  const rect = renderer.domElement.getBoundingClientRect();
  ndc.set(((e.clientX - rect.left) / rect.width) * 2 - 1, -((e.clientY - rect.top) / rect.height) * 2 + 1);
  ray.setFromCamera(ndc, camera);
  let h = null;
  if (S.bench === 'tube') {
    const hit = ray.intersectObjects(S.built.turrets, false)[0];
    if (hit) h = [hit.object.userData.tp];
  } else {
    const p = ray.ray.intersectPlane(plane, new THREE.Vector3());
    const ho = p && holeAt(p);
    if (ho) h = [ho.row, ho.col];
  }
  if (!h) return;
  if (S.moving === 'red') S.red = h; else { S.black = h; S.moving = 'red'; }
  S.meterSwing = null;
  placeProbes();
  logMeasurement();
});
$('mmove').addEventListener('click', () => { S.moving = S.moving === 'red' ? 'black' : 'red'; placeProbes(); });
function logMeasurement() {
  setTimeout(() => {
    const v = meterReading(simTime());
    if (v === null) return;
    S.measurements.push({ red: holeName(S.red), black: holeName(S.black), volts: +v.toFixed(2) });
    if (S.measurements.length > 20) S.measurements.shift();
  }, 50);
}

// ---------- step UI ----------
const KIND_LABEL = { choice: 'Predict', goal: 'Try it', measure: 'Measure', number: 'Explain', fault: 'Fix it' };
function renderTabs() {
  $('tabs').innerHTML = LESSONS.map((l, i) => `<button role="tab" aria-selected="${i === S.li}" data-i="${i}">${i + 1}. ${esc(l.title)}</button>`).join('');
}
$('tabs').addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b) return;
  loadLesson(+b.dataset.i);
});

function renderKnobs() {
  const L = S.lesson, d = L.circuit.parts.find((p) => p.type === 'LED');
  const knob = (k) => `<div><label for="k-${k.ref}">${esc(k.label)}</label><select id="k-${k.ref}" data-ref="${k.ref}" ${S.fault ? 'disabled' : ''}>${k.options.map((o) => `<option value="${o}" ${o === S.values[k.ref] ? 'selected' : ''}>${esc(k.fmt(o))}</option>`).join('')}</select></div>`;
  $('knobs').innerHTML = `<div class="row">${knob(L.knob)}${L.knob2 ? knob(L.knob2) : ''}</div>` +
    (d && S.values[d.ref + '.burned'] ? '<button id="replace" class="btn">Replace the burned-out LED</button>' : '');
  $('scopewrap').hidden = !L.scope;
  $('replay').hidden = !!L.scope?.audio;
  if (L.scope?.audio) $('legend').innerHTML = '<i style="background:#ff9a3c"></i>Signal at the output jack';
  else if (L.scope) $('legend').innerHTML = L.scope.traces.map(([n, c]) => `<i style="background:${c}"></i>${esc(n)}`).join(' ');
}
$('knobs').addEventListener('change', (e) => {
  const ref = e.target.dataset.ref; if (!ref) return;
  if (S.bench === 'tube' && (S.amp.power || S.amp.bnow > 30)) {
    e.target.value = S.values[ref];
    flash(`Stop. B+ is at ${S.amp.bnow.toFixed(0)} V. ${S.amp.power ? 'Switch the amp off, then' : 'Still charged:'} clip on the discharge tool and wait until B+ reads under 30 V before you touch the chassis.`, 'bad');
    return;
  }
  flash('');
  S.values[ref] = +e.target.value;
  const part = S.built.parts[S.bench === 'tube' ? { rk1: 'Rk1' }[ref] : ref];
  if (part?.userData.setOhms) part.userData.setOhms(S.values[ref]);
  if (part?.userData.setLabel) part.userData.setLabel(LESSONS[S.li].knob2.fmt(S.values[ref]).replace(' ', ''));
  solve();
});
$('knobs').addEventListener('click', (e) => {
  if (e.target.id !== 'replace') return;
  const d = S.lesson.circuit.parts.find((p) => p.type === 'LED');
  delete S.values[d.ref + '.burned'];
  S.built.parts[d.ref].userData.setBurned(false);
  flash('');
  renderKnobs(); solve();
});

function flash(msg, kind = '') { const f = $('flash'); f.textContent = msg; f.className = kind; f.hidden = !msg; }

function renderStep() {
  const L = S.lesson, st = L.steps[S.si], key = `${L.id}:${S.si}`;
  S.tutorHist = []; $('tutorOut').textContent = ''; S.hintN = 0;
  $('pills').innerHTML = L.steps.map((s, i) => `<span class="${i === S.si ? 'on' : ''} ${S.done[`${L.id}:${i}`] ? 'done' : ''}">${esc(s.title)}</span>`).join('');
  let body = `<h3>${esc(st.title)}</h3><p>${esc(st.text)}</p>`;
  if (st.kind === 'choice') body += `<div class="opts">${st.options.map((o, i) => `<button class="opt" data-o="${i}">${esc(o)}</button>`).join('')}</div>`;
  if (st.kind === 'number') body += `<form id="numf" class="numrow"><input id="num" inputmode="decimal" autocomplete="off" aria-label="Your answer"><span>${esc(st.unit)}</span><button class="btn">Check</button></form>`;
  if (st.kind === 'fault') body += `<p class="muted">Suspects:</p><div class="opts">${st.suspects.map((o) => `<button class="opt" data-s="${esc(o)}">${esc(o)}</button>`).join('')}</div>`;
  body += `<p id="fb" class="fb"></p><div class="nav"><button id="prev" class="btn ghost" ${S.si === 0 ? 'disabled' : ''}>Back</button><button id="next" class="btn">${S.si === L.steps.length - 1 ? (S.li < LESSONS.length - 1 ? 'Next lesson' : 'Finish') : 'Next'}</button></div>`;
  $('step').innerHTML = body;
  // entering / leaving fault mode
  const wantFault = st.kind === 'fault';
  if (wantFault && !S.fault) {
    const f = st.faults[Math.floor(Math.random() * st.faults.length)];
    S.fault = f; S.faults = [f.apply];
    if (st.setValues) Object.assign(S.values, st.setValues);
    S.measurements = []; rebuild3D(); placeProbes(); renderKnobs(); solve();
  } else if (!wantFault && S.fault) {
    S.fault = null; S.faults = []; S.values = { ...defaults(L), ...pickKnobs() }; rebuild3D(); placeProbes(); renderKnobs(); solve();
  }
  labels.domElement.classList.toggle('hide', wantFault || !$('showv').checked || !renderer.isWebGLRenderer);
  if (st.kind === 'goal') evaluateGoal();
  if (st.kind === 'measure') S.meterSwing = null;
}
function pickKnobs() { const v = {}; for (const k of [S.lesson.knob, S.lesson.knob2].filter(Boolean)) v[k.ref] = S.values[k.ref]; return v; }

function markDone(msg, good = true) {
  const key = `${S.lesson.id}:${S.si}`;
  if (good) S.done[key] = true;
  const fb = $('fb'); if (fb) { fb.textContent = msg; fb.className = 'fb ' + (good ? 'good' : 'bad'); }
  $('pills').children[S.si]?.classList.toggle('done', !!S.done[key]);
}
function evaluateGoal() {
  const st = S.lesson.steps[S.si];
  if (st?.kind !== 'goal' || !S.result) return;
  const r = st.check(S.stats, S);
  markDone(r.msg, r.ok);
}

$('step').addEventListener('click', (e) => {
  const L = S.lesson, st = L.steps[S.si];
  const b = e.target.closest('button'); if (!b) return;
  if (b.id === 'next') {
    if (S.si < L.steps.length - 1) { S.si++; renderStep(); }
    else if (S.li < LESSONS.length - 1) loadLesson(S.li + 1);
    else flash('You have finished every lesson in this prototype. Try the tube preview next.', 'good');
    return;
  }
  if (b.id === 'prev') { S.si--; renderStep(); return; }
  if (b.dataset.o !== undefined) {
    const ok = +b.dataset.o === st.answer;
    b.classList.add(ok ? 'right' : 'wrong');
    markDone((ok ? 'Yes. ' : 'Not quite. ') + st.explain, ok);
    if (!ok) S.done[`${L.id}:${S.si}`] = true; // a prediction counts once made
  }
  if (b.dataset.s !== undefined) {
    const ok = b.dataset.s === S.fault.part;
    b.classList.add(ok ? 'right' : 'wrong');
    if (ok) markDone(`Found it after ${S.measurements.length} measurement${S.measurements.length === 1 ? '' : 's'}. ${S.fault.explain}`);
    else markDone(`Not that one. Measure around it: does it behave like a healthy ${b.dataset.s} would?`, false);
  }
});
$('step').addEventListener('submit', (e) => {
  e.preventDefault();
  const st = S.lesson.steps[S.si];
  const v = parseFloat($('num').value.replace(',', '.'));
  if (!Number.isFinite(v)) return markDone('Type a number.', false);
  const ok = Math.abs(v - st.answer) <= Math.abs(st.answer) * st.tol + 1e-9;
  markDone(ok ? 'Correct. ' + st.explain : 'Not yet. Check your units and try again.', ok);
});

function checkMeasure(v) {
  const st = S.lesson.steps[S.si];
  if (st?.kind !== 'measure' || S.done[`${S.lesson.id}:${S.si}`] || v === null) return;
  const want = st.want, target = S.node(...S.lesson.circuit.labels[want.label]);
  if (nodeOf(S.red) !== target || nodeOf(S.black) !== '0') return;
  if (want.min !== undefined && v >= want.min && v <= want.max) markDone(`You read ${v.toFixed(2)} V. ${st.explain}`);
  if (want.swingMin !== undefined) {
    S.meterSwing = S.meterSwing || { lo: Infinity, hi: -Infinity };
    S.meterSwing.lo = Math.min(S.meterSwing.lo, v); S.meterSwing.hi = Math.max(S.meterSwing.hi, v);
    if (S.meterSwing.lo < want.swingMin + 0.5 && S.meterSwing.hi > want.swingMax - 0.5) markDone(`It swung from ${S.meterSwing.lo.toFixed(1)} V to ${S.meterSwing.hi.toFixed(1)} V. ${st.explain}`);
  }
}

// ---------- tutor ----------
function tutorContext() {
  const L = S.lesson, st = L.steps[S.si];
  const parts = S.bench === 'tube' ? [`Two-stage 12AX7 preamp: B+ ${S.values.bplus} V, plate resistors 100 kΩ, V1a cathode resistor ${fmtR(S.values.rk1)} bypassed by 22 µF, V1b cathode 1.5 kΩ bypassed, 22 nF coupling caps, 1 MΩ volume pot at ${Math.round(S.amp.vol * 10)}/10`, `Amp is ${S.amp.power ? 'ON' : 'OFF'}, tube warmth ${(S.amp.heat * 100).toFixed(0)}%, B+ now ${S.amp.bnow.toFixed(0)} V`] : L.circuit.parts.map((p) => p.type === '555' ? 'U1: NE555 timer' : `${p.ref}: ${p.type === 'R' ? fmtR(S.values[p.ref]) + ' resistor' : p.type === 'C' ? (S.values[p.ref] * 1e6).toFixed(1) + ' µF capacitor (as labelled)' : 'red LED'}${S.values[p.ref + '.burned'] ? ' (burned out)' : ''}`);
  const ctx = {
    lesson: L.title, step: `${KIND_LABEL[st.kind] || st.title}: ${st.text}`, supply: S.bench === 'tube' ? `${S.values.bplus} V B+ (lethal)` : `${S.values.vcc} V battery`, parts,
    liveStats: S.bench === 'tube' ? 'use the student measurements' : Object.fromEntries(Object.entries(S.stats).map(([k, v]) => [k, Number.isFinite(v) ? +v.toFixed(3) : 'n/a'])),
    studentMeasurements: S.measurements.slice(-10),
    meter: `red probe at ${holeName(S.red)}, black probe at ${holeName(S.black)}`,
  };
  if (st.kind === 'choice') ctx.correctOptionForYourEyesOnly = st.options[st.answer];
  if (st.kind === 'number') ctx.correctAnswerForYourEyesOnly = `${st.answer} ${st.unit}`;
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
  const hints = HINTS[st.kind];
  out.textContent = hints[(S.hintN++) % hints.length];
}
$('hint').addEventListener('click', () => tutor('I am stuck. Give me one hint for this step.'));
$('askf').addEventListener('submit', (e) => { e.preventDefault(); const q = $('ask').value.trim(); if (!q) return; $('ask').value = ''; tutor(q); });
tutorAvailable().then((ok) => { $('tutorNote').textContent = ok ? 'Answers come from Claude. It will coach you, not hand over answers.' : 'Built-in hints. The AI tutor works when this page is opened in Claude.'; });

$('showv').addEventListener('change', () => labels.domElement.classList.toggle('hide', !$('showv').checked || S.lesson.steps[S.si].kind === 'fault'));
$('replay').addEventListener('click', () => { S.clock0 = performance.now(); });

// ---------- tube amp controls ----------
const audio = new TubeAmpAudio();
const audioParams = () => ({ pickup: S.amp.pickup, vol: S.amp.vol, bypass: S.amp.bypass, live: (S.faults.some((f) => f.id === 'heater') ? 0 : S.amp.heat) * (S.amp.bnow / (S.values.bplus || 300)) });
function setPower(on) {
  S.amp.power = on;
  if (on) S.amp.discharging = false;
  $('power').textContent = on ? 'Switch off' : 'Switch on';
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
  $('bnow').className = A.bnow > 30 ? 'danger' : 'safe';
  if (S.lesson.steps[S.si].kind === 'goal') evaluateGoal();
}

// ---------- frame loop ----------
function resize() {
  const w = view.clientWidth, h = view.clientHeight;
  renderer.setSize(w, h); labels.setSize(w, h);
  camera.aspect = w / h; camera.updateProjectionMatrix();
  if (!userMoved) {
    const vf = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const W = S.bench === 'tube' ? 52 : 42;
    camera.position.copy(controls.target).addScaledVector(VIEW_DIR, Math.max(W / (vf * camera.aspect), 26 / vf));
  }
}
new ResizeObserver(resize).observe(view);

renderer.setAnimationLoop(() => {
  controls.update();
  stepAmp();
  const r = S.result;
  if (r && S.lesson) {
    const t = simTime();
    const d = S.lesson.circuit.parts.find((p) => p.type === 'LED');
    if (d && r.iled && S.bench !== 'tube') S.built.parts[d.ref].userData.setBrightness(S.values[d.ref + '.burned'] ? 0 : Math.max(0, Math.min(1.3, sample(r.time, r.iled, t) / 15)));
    for (const [name, el] of Object.entries(S.labelEls)) el.textContent = nodeV(S.node(...S.lesson.circuit.labels[name]), t).toFixed(2) + ' V';
    const v = meterReading(t);
    $('mread').textContent = v === null ? '— V' : (Math.abs(v) < 0.005 ? '0.00' : v.toFixed(2)) + ' V';
    $('mwhere').textContent = `Red: ${holeName(S.red)} · Black: ${holeName(S.black)}`;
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
  renderer.render(scene, camera);
  labels.render(scene, camera);
});

// test hook: place the red probe programmatically
window.__bench = { probe: (...at) => { S.red = at; S.meterSwing = null; placeProbes(); logMeasurement(); }, state: S };

// ---------- boot ----------
(async () => {
  S.lesson = LESSONS[0]; renderTabs();
  $('status').textContent = 'Loading the circuit solver (about 2.5 MB)…';
  try {
    await startEngine();
    loadLesson(0);
  } catch (e) {
    $('status').textContent = 'Could not start the simulation engine: ' + e.message;
    console.error(e);
  }
})();
