// The "Tube radios" learning track: a full-screen view with the schematic on
// the stage (pan, pinch, zoom) and the step card in the side panel.
import { radioSVG, BLOCKS, PATHS, VIEW } from './schematic.js';
import { psuSVG, PVIEW, TPS, CHAIN, LINKS, EXTRA_LINKS, FAULTS, newRadio, ohms, healthyOhms, live } from './psu.js';
import { PARTS, STEPS, BLOCK_INFO, FIND, FIND_NOTE, TABLE, RESISTORS } from './steps.js';
import { PRACTICE } from '../practice/index.js';
import { mountPractice } from '../practice/view.js';
import { linkTerms, glossaryPopover } from '../basics/glossary.js';
import './radio.css';

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const KEY = 'bench.radio';
const load = () => { try { return JSON.parse(localStorage.getItem(KEY) || '{}'); } catch { return {}; } };
const save = (p) => { try { localStorage.setItem(KEY, JSON.stringify(p)); } catch { /* storage blocked */ } };
const pairKey = (a, b) => [a, b].sort().join('|');
const MODE_LABEL = { ohm: 'Ω', acv: 'V AC', dcv: 'V DC' };

function fmtOhm(r) {
  if (!Number.isFinite(r) || r > 2e7) return 'OL';
  if (r < 200) return r.toFixed(1) + ' Ω';
  if (r < 2000) return r.toFixed(0) + ' Ω';
  if (r < 2e6) return (r / 1000).toFixed(r < 2e4 ? 2 : 1) + ' kΩ';
  return (r / 1e6).toFixed(2) + ' MΩ';
}
const fmtV = (v, ac) => (Math.abs(v) < 0.05 ? '0.00' : Math.abs(v) < 20 ? v.toFixed(2) : v.toFixed(1)) + (ac ? ' V~' : ' V');

export function createRadio({ onMenu, ask }) {
  const root = document.createElement('div');
  root.id = 'radio'; root.hidden = true;
  root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true'); root.setAttribute('aria-label', 'Tube radios');
  root.innerHTML = `
    <section class="rstage">
      <div class="rtop"><button type="button" class="rbtn rmenu">☰ Menu</button><p class="rpart"></p><button type="button" class="rbtn rfit" aria-label="Fit the drawing on screen" title="Fit">⤢</button></div>
      <div class="rsvg"></div>
      <div class="rbanner" aria-live="polite" hidden></div>
    </section>
    <aside class="rpanel">
      <nav class="rsteps" aria-label="Steps"></nav>
      <article class="rcard" tabindex="-1"></article>
    </aside>`;
  document.body.appendChild(root);
  const $ = (sel) => root.querySelector(sel);
  const stageEl = $('.rsvg'), card = $('.rcard'), banner = $('.rbanner');
  const prog = load(); prog.done ||= {}; prog.practice ||= {}; prog.solved ||= 0;
  const gpop = glossaryPopover(root.querySelector('.rpanel'), root);

  // ---------- state ----------
  const S = {
    i: 0, clutter: 0, visited: new Set(), played: new Set(), hv: false, gameRight: 0, game: null,
    radio: newRadio(), meter: { mode: 'dcv', red: null, black: null, next: 'red' }, log: [], paint: {},
    found: new Set(), findAsk: 0, orientSeen: new Set(), table: {}, tableDone: 0, numOK: false, calc: {}, solved: prog.solved,
    quizRight: new Set(), hist: [], seenFaults: [],
  };
  let svg = null, vb = null, sheet = null, raf = 0, lastT = 0, lastBanner = '';

  root.querySelector('.rmenu').addEventListener('click', () => { hide(); onMenu(); });
  root.querySelector('.rfit').addEventListener('click', () => fit(true));

  // ---------- pan / zoom ----------
  const pointers = new Map(); let moved = 0, pinch0 = null;
  let animTok = 0;
  function setVB(v, anim) {
    const from = vb ? { ...vb } : v, tok = ++animTok; vb = { ...v };
    if (!anim || !svg || matchMedia('(prefers-reduced-motion: reduce)').matches) { svg?.setAttribute('viewBox', `${v.x} ${v.y} ${v.w} ${v.h}`); return; }
    const t0 = performance.now(), d = 450;
    const step = (t) => {
      if (tok !== animTok) return;
      const k = Math.min(1, (t - t0) / d), e = 1 - (1 - k) ** 3;
      svg.setAttribute('viewBox', `${from.x + (v.x - from.x) * e} ${from.y + (v.y - from.y) * e} ${from.w + (v.w - from.w) * e} ${from.h + (v.h - from.h) * e}`);
      if (k < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }
  function fitBox() {
    const st = STEPS[S.i], v = st.view;
    if (sheet === 'psu') return { x: 0, y: 30, w: PVIEW.w, h: PVIEW.h - 30 };
    if (v.mode === 'iso') { const b = BLOCKS.find((x) => x.id === v.iso).box, p = 20; return { x: b[0] - p, y: b[1] - p, w: b[2] + 2 * p, h: b[3] + 2 * p }; }
    return { x: 0, y: 0, w: VIEW.w, h: VIEW.h };
  }
  function fit(anim) { setVB(fitBox(), anim); }
  function scaleInfo() {
    const r = stageEl.getBoundingClientRect(), s = Math.min(r.width / vb.w, r.height / vb.h);
    return { r, s, ox: (r.width - vb.w * s) / 2, oy: (r.height - vb.h * s) / 2 };
  }
  function zoomAt(px, py, f) {
    const { r, s, ox, oy } = scaleInfo();
    const sx = vb.x + (px - r.left - ox) / s, sy = vb.y + (py - r.top - oy) / s;
    const full = sheet === 'psu' ? PVIEW : VIEW;
    const w = Math.min(full.w * 1.2, Math.max(full.w / 12, vb.w / f)), k = w / vb.w, h = vb.h * k;
    setVB({ x: sx - (sx - vb.x) * k, y: sy - (sy - vb.y) * k, w, h });
  }
  stageEl.addEventListener('wheel', (e) => { e.preventDefault(); zoomAt(e.clientX, e.clientY, Math.exp(-e.deltaY * 0.0015)); }, { passive: false });
  stageEl.addEventListener('pointerdown', (e) => {
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY }); moved = 0;
    if (pointers.size === 2) { const [a, b] = [...pointers.values()]; pinch0 = { d: Math.hypot(a.x - b.x, a.y - b.y), vb: { ...vb } }; }
  });
  stageEl.addEventListener('pointermove', (e) => {
    const p = pointers.get(e.pointerId); if (!p) return;
    const dx = e.clientX - p.x, dy = e.clientY - p.y; moved += Math.abs(dx) + Math.abs(dy);
    if (pointers.size === 1 && moved > 6) {
      if (!stageEl.hasPointerCapture(e.pointerId)) stageEl.setPointerCapture(e.pointerId);
      const { s } = scaleInfo(); setVB({ ...vb, x: vb.x - dx / s, y: vb.y - dy / s });
    }
    p.x = e.clientX; p.y = e.clientY;
    if (pointers.size === 2 && pinch0) {
      const [a, b] = [...pointers.values()], d = Math.hypot(a.x - b.x, a.y - b.y);
      const wantW = pinch0.vb.w / (d / pinch0.d); zoomAt((a.x + b.x) / 2, (a.y + b.y) / 2, vb.w / wantW);
    }
  });
  const up = (e) => { pointers.delete(e.pointerId); if (pointers.size < 2) pinch0 = null; };
  stageEl.addEventListener('pointerup', up); stageEl.addEventListener('pointercancel', up);
  stageEl.addEventListener('click', (e) => { if (moved > 8) { e.stopPropagation(); e.preventDefault(); return; } onStageClick(e); }, true);

  // ---------- sheets ----------
  function mountSheet(kind) {
    if (kind === 'radio') {
      if (sheet !== 'radio') { stageEl.innerHTML = radioSVG(); svg = stageEl.firstElementChild; sheet = 'radio'; vb = null; }
    } else { stageEl.innerHTML = psuSVG(S.radio); svg = stageEl.firstElementChild; const keep = sheet === 'psu' ? vb : null; sheet = 'psu'; vb = null; if (keep) setVB(keep); }
    svg.setAttribute('preserveAspectRatio', 'xMidYMid meet');
  }
  function redrawPsu() { if (sheet !== 'psu') return; const keep = vb; stageEl.innerHTML = psuSVG(S.radio); svg = stageEl.firstElementChild; vb = null; setVB(keep); decoratePsu(); }

  function applyRadioView() {
    const st = STEPS[S.i], v = st.view;
    svg.classList.toggle('h1', S.clutter >= 1); svg.classList.toggle('h2', S.clutter >= 2); svg.classList.toggle('h3', S.clutter >= 3);
    svg.classList.toggle('hv', S.hv);
    svg.dataset.mode = v.mode;
    svg.querySelectorAll('.blk').forEach((g) => {
      const b = g.dataset.b;
      const dim = (v.mode === 'iso' && b !== v.iso) || (v.mode === 'game' && S.game && b !== S.game.block);
      g.classList.toggle('dim', dim);
      g.classList.toggle('sel', (v.mode === 'blocks' && S.selBlock === b));
      g.classList.toggle('seen', v.mode === 'blocks' && S.visited.has(b));
    });
    svg.querySelectorAll('.sig').forEach((p) => p.classList.toggle('on', v.mode === 'signal' && S.playing === p.dataset.p));
  }

  // ---------- meter / psu decoration ----------
  function nodeLive(n, L) { return Math.abs(L.V[n].ac) > 50; }
  function decoratePsu() {
    if (!svg || sheet !== 'psu') return;
    const st = STEPS[S.i], L = live(S.radio, performance.now());
    svg.querySelectorAll('.seg').forEach((g) => {
      const id = g.dataset.seg; g.classList.remove('good', 'bad', 'live');
      if (st.id === 'liveoff') {
        const l = LINKS.find((x) => x.id === id); if (l && nodeLive(l.a, L) && nodeLive(l.b, L)) g.classList.add('live');
        else if (l && (nodeLive(l.a, L) || nodeLive(l.b, L)) && id !== 'sw') g.classList.add('live');
      } else if (S.paint[id]) g.classList.add(S.paint[id]);
    });
    svg.querySelectorAll('.tp').forEach((g) => {
      const k = g.dataset.tp; g.classList.toggle('red', S.meter.red === k); g.classList.toggle('black', S.meter.black === k);
      g.classList.toggle('livetp', st.id === 'liveoff' && nodeLive(k, L));
    });
    svg.classList.toggle('meteron', !!st.controls.includes('meter'));
    svg.classList.toggle('finding', st.id === 'find');
    const pr = svg.querySelector('.probes');
    pr.innerHTML = ['red', 'black'].map((c) => {
      const k = S.meter[c]; if (!k) return '';
      const p = TPS[k];
      return `<g class="probe ${c}"><path d="M${p.x} ${p.y}l${c === 'red' ? 14 : -14} -22"/><circle cx="${p.x}" cy="${p.y}" r="10"/><text x="${p.x + (c === 'red' ? 18 : -18)}" y="${p.y - 26}" text-anchor="middle">${c === 'red' ? '+' : '−'}</text></g>`;
    }).join('');
  }
  function reading() {
    const m = S.meter, r = S.radio;
    if (!m.red || !m.black) return { text: '– – –', v: null };
    if (m.mode === 'ohm') {
      if (r.power !== 'off') return { text: 'STOP', v: null, warn: 'The radio is powered. Never measure resistance on a live circuit: unplug it first.' };
      if (r.gen) return { text: 'STOP', v: null, warn: 'Disconnect the signal generator before measuring resistance.' };
      if (!r.discharged && r.residual >= 1) return { text: 'STOP', v: null, warn: 'The filter capacitors are still charged. Measuring resistance now gives a false reading and can wreck the meter. Discharge them, then check for 0 V on DC volts.' };
      const R = ohms(r, m.red, m.black), shown = Number.isFinite(R) ? R + 0.1 : R;
      return { text: fmtOhm(shown), v: R };
    }
    const L = live(r, performance.now()), a = L.V[m.red], b = L.V[m.black];
    const v = m.mode === 'dcv' ? a.dc - b.dc : Math.abs(a.ac - b.ac);
    return { text: fmtV(v, m.mode === 'acv'), v };
  }
  function logReading(force) {
    const m = S.meter, rd = reading(); if (rd.v === null) return rd;
    const pair = pairKey(m.red, m.black), r = S.radio;
    const entry = { mode: m.mode, pair, v: rd.v, power: r.power, gen: r.gen, rect: r.rect, rnew: r.rnew, after: r.discharged, sw: r.switchOn };
    const last = S.log.at(-1);
    const same = last && ['mode', 'pair', 'power', 'gen', 'rect', 'rnew', 'after', 'sw'].every((k) => last[k] === entry[k]);
    if (!force && same && (Math.abs(last.v - entry.v) < Math.max(0.5, Math.abs(entry.v) * 0.01) || !Number.isFinite(entry.v))) return rd;
    S.log.push(entry); if (S.log.length > 300) S.log.shift();
    if (m.mode === 'ohm' && !same) paintFrom(m.red, m.black, rd.v);
    if (m.mode === 'ohm') { const t = TABLE.find((x) => x.pair === pair); if (t && !S.table[pair]) { S.table[pair] = fmtOhm(Number.isFinite(rd.v) ? rd.v + 0.1 : rd.v); S.tableDone = Object.keys(S.table).length; renderTable(); } }
    checkDone();
    return rd;
  }
  function paintFrom(a, b, R) {
    const ok = (exp) => (!Number.isFinite(exp) && !Number.isFinite(R)) || (Number.isFinite(exp) && Number.isFinite(R) && Math.abs(R - exp) <= Math.max(0.6, exp * 0.12));
    const ia = CHAIN.indexOf(a), ib = CHAIN.indexOf(b);
    if (ia >= 0 && ib >= 0) {
      const [i, j] = ia < ib ? [ia, ib] : [ib, ia];
      const links = LINKS.slice(i, j), good = ok(healthyOhms(a, b));
      links.forEach((l) => { if (good) S.paint[l.id] = 'good'; else if (S.paint[l.id] !== 'good' || links.length === 1) S.paint[l.id] = 'bad'; });
      S.lastPaint = { good, links: links.map((l) => l.name), R };
    }
    const ex = EXTRA_LINKS.find((l) => pairKey(l.a, l.b) === pairKey(a, b));
    if (ex) S.paint[ex.id] = ok(healthyOhms(a, b)) ? 'good' : 'bad';
    decoratePsu();
  }
  function onStageClick(e) {
    const st = STEPS[S.i];
    if (sheet === 'radio') {
      const g = e.target.closest('.blk'); if (!g) return;
      if (st.view.mode === 'blocks') { S.selBlock = g.dataset.b; S.visited.add(g.dataset.b); applyRadioView(); renderInfo(); checkDone(); }
      return;
    }
    if (st.id === 'find') {
      const p = e.target.closest('.ppart'); if (!p) return;
      const want = FIND[S.findAsk]; const fb = card.querySelector('.findfb'); if (!want) return;
      if (p.dataset.part === want[0]) {
        S.found.add(want[0]); S.findAsk++;
        p.classList.add('flash'); setTimeout(() => p.classList.remove('flash'), 900);
        fb.className = 'fb good findfb'; fb.innerHTML = `Found it. ${FIND_NOTE[want[0]]}`;
        renderFind(); checkDone();
      } else { const other = FIND.find((f) => f[0] === p.dataset.part); fb.className = 'fb bad findfb'; fb.textContent = other ? `That is ${other[1]}. Keep looking for ${want[1]}.` : `Not that one. Keep looking for ${want[1]}.`; }
      return;
    }
    if (!st.controls.includes('meter')) return;
    // nearest test point within ~30 px of the tap, so small screens still work
    const { r, s, ox, oy } = scaleInfo();
    const sx = vb.x + (e.clientX - r.left - ox) / s, sy = vb.y + (e.clientY - r.top - oy) / s;
    let best = null, bd = Infinity;
    Object.entries(TPS).forEach(([k, p]) => { const d = Math.hypot(p.x - sx, p.y - sy); if (d < bd) { bd = d; best = k; } });
    if (best && bd * s < 30) placeProbe(best);
  }
  function placeProbe(k) {
    const m = S.meter;
    m[m.next] = k; if (m.red && m.black && m.red === m.black) m[m.next === 'red' ? 'black' : 'red'] = null;
    m.next = m.next === 'red' ? 'black' : 'red';
    decoratePsu(); renderMeter(true);
  }

  // ---------- panel ----------
  function renderNav() {
    const nav = $('.rsteps');
    nav.innerHTML = PARTS.map((p) => `<div class="rgrp"><span>${esc(p.short)}</span><div>${STEPS.map((s, i) => [s, i]).filter(([s]) => s.part === p.id)
      .map(([s, i], n) => `<button type="button" data-i="${i}" aria-current="${i === S.i}" class="${prog.done[s.id] ? 'done' : ''}" title="${esc(s.title)}" aria-label="${esc(p.title)} step ${n + 1}: ${esc(s.title)}${prog.done[s.id] ? ', done' : ''}">${prog.done[s.id] ? '✓' : n + 1}</button>`).join('')}</div></div>`).join('');
    nav.querySelector('[aria-current=true]')?.scrollIntoView({ block: 'nearest', inline: 'center' });
  }
  $('.rsteps').addEventListener('click', (e) => { const b = e.target.closest('button[data-i]'); if (b) open(+b.dataset.i); });

  function controlHTML(c, st) {
    switch (c) {
      case 'clutter': return `<div class="rrow"><button type="button" class="btn" data-act="declutter">Hide clutter</button><button type="button" class="btn ghost" data-act="clutterall">Show it all again</button></div><p class="rnote clutnote"></p>`;
      case 'blockinfo': return `<div class="rchips">${BLOCKS.map((b) => `<button type="button" class="rchip" data-blk="${b.id}" style="--bc:${b.color}">${esc(b.short)}</button>`).join('')}</div><div class="rinfo" aria-live="polite"><p class="muted">Tap a block on the drawing or a name above.</p></div>`;
      case 'paths': return `<div class="rchips">${Object.entries(PATHS).map(([k, p]) => `<button type="button" class="rchip" data-path="${k}" style="--bc:${p.color}">▶ ${esc(p.name)}</button>`).join('')}</div>`;
      case 'hv': return `<button type="button" class="btn wide" data-act="hv">Show where the high voltage goes</button>`;
      case 'chips': return `<p class="rsub">Find the parts</p><div class="rchips">${st.chips.map(([id, n]) => `<button type="button" class="rchip" data-part="${id}">${esc(n)}</button>`).join('')}</div>`;
      case 'game': return `<div class="rgame"></div>`;
      case 'meter': return `<div class="rmeter"><div class="rmh"><b>Multimeter</b><div class="rmodes" role="group" aria-label="Meter range">${(st.meterModes || ['dcv']).map((k) => `<button type="button" data-mode="${k}">${MODE_LABEL[k]}</button>`).join('')}</div></div><div class="rlcd">– – –</div><p class="rwhere"></p><div class="rprobe" role="group" aria-label="Which probe your next tap moves"><span>Next tap moves</span><button type="button" data-probe="red" class="pr">● Red</button><button type="button" data-probe="black" class="pb">● Black</button></div><select class="rtp" aria-label="Or choose a test point for the probe"><option value="">Choose a test point…</option>${Object.entries(TPS).map(([k, p]) => `<option value="${k}">${esc(p.name)}</option>`).join('')}</select><p class="rmwarn" hidden></p><p class="rpaint" aria-live="polite"></p></div>`;
      case 'discharge': return `<button type="button" class="btn ghost wide" data-act="discharge">Discharge the capacitors</button>`;
      case 'switch': return `<div class="rswitch"><span>S1 on/off switch</span><button type="button" class="btn ghost" data-act="switch"></button></div>`;
      case 'orient': return `<div class="rrow"><button type="button" class="btn ghost" data-act="orient">Flip the plug around</button></div><p class="rnote orientnote"></p>`;
      case 'power': return `<div class="rpower" role="group" aria-label="Power"><button type="button" class="btn ghost" data-pw="off">Unplugged</button><button type="button" class="btn ghost" data-pw="bulb">Power through dim bulb</button><button type="button" class="btn ghost" data-pw="mains">Straight to the wall</button></div><p class="rnote pwnote"></p>`;
      case 'gen': return `<button type="button" class="btn ghost wide" data-act="gen"></button>`;
      case 'find': return `<div class="rfind"></div><p class="fb findfb" aria-live="polite"></p>`;
      case 'table': return `<table class="rtable"><thead><tr><th>Measure</th><th>Expect</th><th>You read</th></tr></thead><tbody></tbody></table>`;
      case 'number': return `<div class="rnum"><p>${esc(st.number.q)}</p><div class="numrow"><input type="number" inputmode="decimal" step="any" aria-label="Your answer"><span>${esc(st.number.unit)}</span><button type="button" class="btn" data-act="num">Check</button></div><p class="fb numfb"></p></div>`;
      case 'fit': return `<button type="button" class="btn wide" data-act="fit">Install silicon diodes (4 × 1N4007)</button><p class="rnote fitnote"></p>`;
      case 'calc': return `<div class="rcalc">${[['dv', 'How many volts too high? (261 − 250)', 'V'], ['r', 'R = E ÷ I = 11 V ÷ 0.06 A', 'Ω'], ['p', 'P = V × I = 11 V × 0.06 A', 'W']].map(([k, l, u]) => `<div class="rnum" data-k="${k}"><p>${l}</p><div class="numrow"><input type="number" inputmode="decimal" step="any" aria-label="${esc(l)}"><span>${u}</span><button type="button" class="btn" data-calc="${k}">Check</button></div><p class="fb"></p></div>`).join('')}</div>`;
      case 'pickr': return `<p class="rsub">Choose the resistor to install</p><div class="rchips">${RESISTORS.map((x, i) => `<button type="button" class="rchip" data-res="${i}">${esc(x.label)}</button>`).join('')}</div><p class="fb pickfb" aria-live="polite"></p>`;
      case 'practice': return '<section class="bprac"></section>';
      case 'challenge': return `<div class="rchal"></div>`;
      default: return '';
    }
  }

  function open(i) {
    S.i = i; const st = STEPS[i];
    S.hist = [];
    enterStep(st);
    card.innerHTML = `
      <p class="rstepno">${esc(PARTS.find((p) => p.id === st.part).title)} · step ${STEPS.filter((s) => s.part === st.part).indexOf(st) + 1} of ${STEPS.filter((s) => s.part === st.part).length}</p>
      <h1>${esc(st.title)}</h1>
      ${st.body.map((p) => `<p>${p}</p>`).join('')}
      ${st.safety ? `<p class="rsafety"><b>Safety</b> ${st.safety}</p>` : ''}
      ${st.restore ? `<p class="rtip"><b>Restorer's tip</b> ${st.restore}</p>` : ''}
      ${st.tip ? `<p class="rnote">${st.tip}</p>` : ''}
      <div class="todo"><b>Do this</b> <span>${st.todo}</span></div>
      <div class="rctl">${st.controls.map((c) => controlHTML(c, st)).join('')}</div>
      ${st.quiz ? `<section class="bquiz">${st.quiz.map((c, k) => `<div class="bqq" data-k="${k}"><p>${c.q}</p><div class="opts">${c.opts.map((o, j) => `<button type="button" class="opt" data-j="${j}">${o}</button>`).join('')}</div><p class="fb" aria-live="polite"></p></div>`).join('')}</section>` : ''}
      <section class="rask" hidden><h2>Ask the tutor</h2><form class="raskf"><input placeholder="Ask about this step" aria-label="Ask the tutor"><button class="btn">Ask</button></form><p class="rans" aria-live="polite"></p></section>
      <div class="rfoot">
        ${i < STEPS.length - 1 ? `<button type="button" class="btn rnext">Next: ${esc(STEPS[i + 1].title)} →</button>` : `<button type="button" class="btn rnext rfinish">Finished the tube radio track. Back to the menu</button>`}
        ${i > 0 ? `<button type="button" class="btn ghost rback">← Back: ${esc(STEPS[i - 1].title)}</button>` : ''}
      </div>`;
    gpop.close(); linkTerms(card, 'radio');
    wireCard(st);
    mountSheet(st.view.sheet);
    if (sheet === 'radio') applyRadioView(); else decoratePsu();
    fit(false);
    renderNav(); renderAll();
    card.scrollTop = 0; root.querySelector('.rpanel').scrollTop = 0; card.focus({ preventScroll: true });
    if (st.practice) checkDone();
    $('.rpart').textContent = PARTS.find((p) => p.id === st.part).title;
    try { history.replaceState(null, '', `#radio-${st.id}`); } catch { /* sandboxed */ }
  }

  function enterStep(st) {
    const v = st.view;
    S.numOK = false;
    if (v.sheet === 'radio') {
      S.clutter = st.id === 'scary' ? 0 : v.clutter; S.hv = false; S.selBlock = null; S.playing = null;
      if (st.id === 'namegame') { S.gameRight = 0; S.game = null; }
      return;
    }
    // restoration: each step starts from a known bench state
    const guided = (over = {}) => Object.assign(newRadio(), { sagSelenium: true, residual: 0, discharged: true }, over);
    S.paint = {}; S.lastPaint = null; S.meter.red = S.meter.black = null; S.meter.next = 'red';
    S.meter.mode = (st.meterModes || ['dcv'])[0];
    if (st.id === 'safety') S.radio = Object.assign(newRadio(), { sagSelenium: true });
    else if (st.id === 'liveoff') { S.radio = guided({ power: 'mains', switchOn: false }); S.orientSeen = new Set([1]); }
    else if (st.id === 'continuity') S.radio = guided();
    else if (st.id === 'windings') { S.radio = guided({ switchOn: true }); }
    else if (st.id === 'gentest') { S.radio = guided(); }
    else if (st.id === 'dimbulb') S.radio = guided();
    else if (st.id === 'silicon') S.radio = guided({ bulbOK: true });
    else if (st.id === 'dropr') { S.radio = guided({ bulbOK: true, rect: 'si' }); S.calc = {}; }
    else if (st.id === 'challenge') newChallenge();
    else S.radio = guided();
    if (st.id === 'find') { S.findAsk = S.found.size >= FIND.length ? 0 : S.findAsk; if (S.found.size >= FIND.length) S.found = new Set(); }
    if (st.id === 'windings') { S.table = {}; S.tableDone = 0; }
  }

  function newChallenge() {
    const pool = FAULTS.filter((f) => !S.seenFaults.includes(f.id));
    const f = (pool.length ? pool : FAULTS)[Math.floor(Math.random() * (pool.length || FAULTS.length))];
    if (!pool.length) S.seenFaults = [];
    S.seenFaults.push(f.id);
    S.radio = Object.assign(newRadio(f.id), { residual: f.id === 'shortcap' ? 0 : 120 + Math.random() * 60, discharged: false });
    S.chal = { fault: f, tries: 0, solved: false, n: (S.chal?.n || 0) + 1 };
    S.paint = {}; S.meter.red = S.meter.black = null; S.meter.next = 'red';
  }

  const practiceSolid = (st) => PRACTICE.radio[st.practice].every((x) => prog.practice[st.practice]?.[x.q]);
  function wireCard(st) {
    if (st.practice) mountPractice(card.querySelector('.bprac'), PRACTICE.radio[st.practice], prog.practice[st.practice] ??= {}, () => { save(prog); checkDone(); }, (el) => linkTerms(el, 'radio'));
    card.querySelectorAll('[data-act]').forEach((b) => b.addEventListener('click', () => act(b.dataset.act, b)));
    card.querySelectorAll('[data-blk]').forEach((b) => b.addEventListener('click', () => { S.selBlock = b.dataset.blk; S.visited.add(b.dataset.blk); applyRadioView(); renderInfo(); checkDone(); }));
    card.querySelectorAll('[data-path]').forEach((b) => b.addEventListener('click', () => { S.playing = b.dataset.path; S.played.add(b.dataset.path); applyRadioView(); renderAll(); checkDone(); }));
    card.querySelectorAll('[data-part]').forEach((b) => b.addEventListener('click', () => {
      const g = svg?.querySelector(`#rp-${b.dataset.part}`); if (!g) return;
      svg.querySelectorAll('.part.hl').forEach((x) => x.classList.remove('hl'));
      g.classList.add('hl'); b.classList.add('on'); S.chipsSeen = (S.chipsSeen || new Set()).add(b.dataset.part);
      clearTimeout(S.hlT); S.hlT = setTimeout(() => g.classList.remove('hl'), 2600);
    }));
    card.querySelectorAll('[data-mode]').forEach((b) => b.addEventListener('click', () => { S.meter.mode = b.dataset.mode; renderMeter(true); }));
    card.querySelectorAll('[data-probe]').forEach((b) => b.addEventListener('click', () => { S.meter.next = b.dataset.probe; renderMeter(); }));
    card.querySelector('.rtp')?.addEventListener('change', (e) => { if (e.target.value) placeProbe(e.target.value); e.target.value = ''; });
    card.querySelectorAll('[data-pw]').forEach((b) => b.addEventListener('click', () => setPower(b.dataset.pw)));
    card.querySelectorAll('[data-res]').forEach((b) => b.addEventListener('click', () => pickRes(RESISTORS[+b.dataset.res])));
    card.querySelectorAll('[data-calc]').forEach((b) => b.addEventListener('click', () => checkCalc(b.dataset.calc)));
    card.querySelector('.rnum input')?.addEventListener('keydown', (e) => { if (e.key === 'Enter') e.target.closest('.rnum').querySelector('button').click(); });
    // quiz
    card.querySelectorAll('.bqq').forEach((box) => box.addEventListener('click', (e) => {
      const b = e.target.closest('.opt'); if (!b) return;
      const c = st.quiz[+box.dataset.k], j = +b.dataset.j, fb = box.querySelector('.fb');
      box.querySelectorAll('.opt').forEach((x) => x.classList.remove('right', 'wrong'));
      if (j === c.a) { b.classList.add('right'); fb.className = 'fb good'; fb.innerHTML = 'Right. ' + c.why; S.quizRight.add(st.id + box.dataset.k); }
      else { b.classList.add('wrong'); fb.className = 'fb bad'; fb.textContent = 'Not quite. Read the step again, or look at the drawing, then pick again.'; }
      checkDone();
    }));
    card.querySelector('.rnext').addEventListener('click', () => { if (card.querySelector('.rfinish')) { hide(); onMenu(); } else open(S.i + 1); });
    card.querySelector('.rback')?.addEventListener('click', () => open(S.i - 1));
    // tutor
    if (ask) ask.available().then((ok) => {
      if (!ok || STEPS[S.i] !== st) return;
      const sec = card.querySelector('.rask'); sec.hidden = false;
      sec.querySelector('form').addEventListener('submit', async (e) => {
        e.preventDefault();
        const inp = sec.querySelector('input'), outEl = sec.querySelector('.rans'), qtext = inp.value.trim(); if (!qtext) return;
        inp.value = ''; outEl.textContent = '…';
        try { await ask.ask(S.hist, tutorContext(st), qtext, (txt) => { outEl.textContent = txt; }); }
        catch { outEl.textContent = 'The tutor could not answer just now. Try again in a moment.'; }
      });
    });
  }

  function tutorContext(st) {
    const r = S.radio, ctx = {
      mode: 'Tube radio restoration track. The student is learning to read a 1950s AM/FM tube radio schematic block by block, then restoring its power supply (plug, fuse in clip holder, voltage selector on the transformer primary, S1 on/off switch on the volume control, power transformer 220 V primary / 200 V high-voltage winding / 6.3 V heater, selenium bridge, dual 50 µF filter cap C20a/C20b, R20 1.5 kΩ dropping resistor, B+1 250 V, B+2 210 V, B+ load 60 mA). Assume no prior knowledge. Always reinforce safety: unplug, discharge, one hand, never measure ohms on a live circuit, dim-bulb tester before full line voltage. If the student has a radio with no power transformer, warn that its chassis can be live and that it needs an isolation transformer. Use American terms: wall power or line voltage, not mains.',
      step: `${st.title}: ${st.todo.replace(/<[^>]+>/g, '')}`,
    };
    if (st.view.sheet === 'psu') {
      ctx.bench = `Power: ${r.power}, switch S1 ${r.switchOn ? 'on' : 'off'}, generator ${r.gen ? 'connected (10 V AC on the primary)' : 'off'}, rectifier ${r.rect === 'si' ? 'silicon' : 'selenium'}${r.rnew ? `, added dropping resistor ${r.rnew} Ω` : ''}, capacitors ${r.discharged ? 'discharged' : 'may be charged'}.`;
      ctx.meter = `${MODE_LABEL[S.meter.mode]}, red probe on ${S.meter.red ? TPS[S.meter.red].name : 'nothing'}, black on ${S.meter.black ? TPS[S.meter.black].name : 'nothing'}, reading ${reading().text}`;
      ctx.recentMeasurements = S.log.slice(-10).map((m) => `${MODE_LABEL[m.mode]} ${m.pair.split('|').map((k) => TPS[k].name).join(' to ')}: ${m.mode === 'ohm' ? fmtOhm(m.v) : m.v.toFixed(1) + ' V'} (power ${m.power})`);
      if (st.id === 'challenge' && S.chal && !S.chal.solved) { ctx.customerComplaint = S.chal.fault.complaint; ctx.hiddenFaultNeverReveal = `${S.chal.fault.name}. Clue: ${S.chal.fault.clue}`; }
    } else ctx.view = st.view.mode === 'iso' ? `Showing only the ${BLOCKS.find((b) => b.id === st.view.iso).name} block` : 'Whole schematic';
    if (st.practice) ctx.practiceQuestion = card.querySelector('.prq')?.textContent;
    if (st.quiz) ctx.quizAnswersForYourEyesOnly = st.quiz.map((c) => c.opts[c.a]);
    return ctx;
  }

  function act(a, b) {
    const st = STEPS[S.i], r = S.radio;
    if (a === 'declutter') { S.clutter = Math.min(3, S.clutter + 1); applyRadioView(); renderAll(); checkDone(); }
    if (a === 'clutterall') { S.clutter = 0; applyRadioView(); renderAll(); }
    if (a === 'hv') { S.hv = !S.hv; applyRadioView(); b.textContent = S.hv ? 'Hide the high-voltage wiring' : 'Show where the high voltage goes'; checkDone(); }
    if (a === 'discharge') {
      if (r.power !== 'off') { note('.pwnote', 'Unplug first. Never clip on a discharge tool with the power on.'); flashBanner('Unplug first!'); return; }
      r.discharged = true; r.residual = 0; flashBanner('Discharge tool clipped across C20a and C20b through a 10 kΩ resistor. They are at 0 V now.'); renderAll(); checkDone();
    }
    if (a === 'switch') { r.switchOn = !r.switchOn; r.powerAt = r.power !== 'off' ? performance.now() : r.powerAt; if (st.id === 'liveoff' && !r.switchOn) S.orientSeen.add(r.orient); redrawPsu(); renderAll(); logReading(); checkDone(); }
    if (a === 'orient') { r.orient = -r.orient; if (!r.switchOn) S.orientSeen.add(r.orient); decoratePsu(); renderAll(); checkDone(); }
    if (a === 'gen') {
      if (r.power !== 'off') { flashBanner('Unplug the radio before connecting the generator.'); return; }
      if (!r.gen && !r.discharged && r.residual >= 1) { flashBanner('Discharge the capacitors before you clip anything onto the radio.'); return; }
      r.gen = !r.gen; if (r.gen) { r.discharged = r.discharged || r.residual < 1; } redrawPsu(); renderAll(); logReading();
    }
    if (a === 'num') {
      const box = b.closest('.rnum'), v = parseFloat(box.querySelector('input').value), fb = box.querySelector('.fb'), N = st.number;
      if (!Number.isFinite(v)) { fb.className = 'fb bad numfb'; fb.textContent = 'Type a number first.'; return; }
      if (Math.abs(v - N.answer) <= N.tol) { S.numOK = true; fb.className = 'fb good numfb'; fb.textContent = `Right. ${N.why} ${N.next || ''}`; }
      else { fb.className = 'fb bad numfb'; fb.textContent = `Not quite. ${N.hint}`; }
      checkDone();
    }
    if (a === 'fit') {
      if (r.power !== 'off' || !r.discharged) { note('.fitnote', r.power !== 'off' ? 'Switch off and unplug first.' : 'Discharge the capacitors before you put a soldering iron near them.'); return; }
      r.rect = 'si'; redrawPsu(); note('.fitnote', 'Four 1N4007 diodes installed as a bridge, the selenium stack disconnected. Now power up and measure C20a.'); renderAll();
    }
  }
  function pickRes(x) {
    const r = S.radio, fb = card.querySelector('.pickfb');
    if (r.power !== 'off' || !r.discharged) { fb.className = 'fb bad pickfb'; fb.textContent = r.power !== 'off' ? 'Unplug the radio before you solder.' : 'Discharge the capacitors first.'; return; }
    if (x.w < 1) { fb.className = 'fb bad pickfb'; fb.textContent = 'That one would cook. P = 11 V × 0.06 A ≈ 0.66 W, more than its ½ W rating. Choose one rated at least double the power.'; return; }
    r.rnew = x.r; r.rnewW = x.w; redrawPsu();
    fb.className = 'fb pickfb'; fb.textContent = `${x.label} installed between the rectifier and C20a. Now power up and measure C20a.`;
    card.querySelectorAll('[data-res]').forEach((b) => b.classList.toggle('on', RESISTORS[+b.dataset.res] === x));
    renderAll();
  }
  function checkCalc(k) {
    const box = card.querySelector(`.rnum[data-k="${k}"]`), v = parseFloat(box.querySelector('input').value), fb = box.querySelector('.fb');
    const spec = { dv: [10, 12.5, 'Right: about 11 V too high.', 'Subtract: 261 − 250.'], r: [165, 205, 'Right: 11 ÷ 0.06 ≈ 183 Ω. The nearest standard value is 180 Ω.', 'Divide volts by amps: 11 ÷ 0.06. Remember 60 mA is 0.06 A.'], p: [0.6, 0.75, 'Right: 11 × 0.06 ≈ 0.66 W. Choose a resistor rated at least double that: 2 W gives a safe margin and runs cool.', 'Multiply volts by amps: 11 × 0.06.'] }[k];
    if (!Number.isFinite(v)) { fb.className = 'fb bad'; fb.textContent = 'Type a number first.'; return; }
    const ok = v >= spec[0] && v <= spec[1];
    fb.className = 'fb ' + (ok ? 'good' : 'bad'); fb.textContent = ok ? spec[2] : 'Not quite. ' + spec[3];
    if (ok) S.calc[k] = true; checkDone();
  }
  function setPower(p) {
    const r = S.radio, now = performance.now();
    if (r.gen && p !== 'off') { note('.pwnote', 'Disconnect the signal generator first.'); return; }
    if (p === 'mains' && !r.bulbOK) { note('.pwnote', 'Not yet. A careful restorer powers up through the dim-bulb tester first and waits for a dim glow.'); return; }
    if (p === 'off' && r.power !== 'off') { const L = live(r, now); r.residual = L.V.C1.dc; r.discharged = r.residual < 1; }
    if (p !== 'off') r.discharged = false;
    r.power = p; r.powerAt = now; redrawPsu(); renderAll(); logReading();
  }
  function note(sel, t) { const n = card.querySelector(sel); if (n) n.textContent = t; }
  let flashT = 0;
  function flashBanner(t) { banner.hidden = false; banner.textContent = t; lastBanner = t; flashT = performance.now() + 3500; }

  // ---------- render bits ----------
  function renderAll() {
    const st = STEPS[S.i], r = S.radio;
    const cn = card.querySelector('.clutnote'); if (cn) cn.textContent = ['Everything is showing.', 'Hidden: notes and voltage marks.', 'Hidden: part numbers and values too.', 'Hidden: the band switch. Now you can see the circuit itself.'][S.clutter];
    card.querySelectorAll('[data-path]').forEach((b) => b.classList.toggle('on', S.played.has(b.dataset.path)));
    const swb = card.querySelector('[data-act=switch]'); if (swb) swb.textContent = r.switchOn ? 'On (click it off)' : 'Off (turn the volume knob to click it on)';
    const gb = card.querySelector('[data-act=gen]'); if (gb) gb.textContent = r.gen ? 'Disconnect the signal generator' : 'Connect the signal generator (10 V~ to the primary)';
    card.querySelectorAll('[data-pw]').forEach((b) => { b.setAttribute('aria-pressed', r.power === b.dataset.pw); b.classList.toggle('ghost', r.power !== b.dataset.pw); b.classList.toggle('lock', b.dataset.pw === 'mains' && !r.bulbOK); });
    const on = card.querySelector('.orientnote'); if (on) on.textContent = `Plug ${r.orient > 0 ? 'one way around: live on pin 1' : 'the other way around: live on pin 2'}. Switch ${r.switchOn ? 'on' : 'off'}.`;
    if (st.id === 'find') renderFind();
    if (st.id === 'windings') renderTable();
    if (st.id === 'challenge') renderChallenge();
    if (st.id === 'namegame') renderGame();
    if (st.controls.includes('meter')) renderMeter();
    if (sheet === 'psu') decoratePsu();
  }
  function renderInfo() {
    const box = card.querySelector('.rinfo'); if (!box || !S.selBlock) return;
    const b = BLOCKS.find((x) => x.id === S.selBlock);
    box.innerHTML = `<p><b style="color:${b.color}">${esc(b.name)}.</b> ${esc(BLOCK_INFO[b.id])}</p><p class="muted">${S.visited.size} of 8 blocks seen.</p>`;
    card.querySelectorAll('[data-blk]').forEach((x) => x.classList.toggle('on', S.visited.has(x.dataset.blk)));
  }
  function renderFind() {
    const box = card.querySelector('.rfind'); if (!box) return;
    const want = FIND[S.findAsk];
    box.innerHTML = want ? `<p class="rbig">Find <b>${esc(want[1])}</b> on the drawing.</p><p class="muted">${S.found.size} of ${FIND.length} found.</p>` : `<p class="rbig">All ${FIND.length} found.</p>`;
  }
  function renderTable() {
    const tb = card.querySelector('.rtable tbody'); if (!tb) return;
    tb.innerHTML = TABLE.map((t) => `<tr><td>${esc(t.label)}<br><small>${t.pair.split('|').map((k) => esc(TPS[k].name)).join(' ↔ ')}</small></td><td>${esc(t.expect)}</td><td class="${S.table[t.pair] ? 'got' : ''}">${S.table[t.pair] ? esc(S.table[t.pair]) : '…'}</td></tr>`).join('');
  }
  function renderMeter(force) {
    const m = S.meter, box = card.querySelector('.rmeter'); if (!box) return;
    box.querySelectorAll('[data-mode]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.mode === m.mode));
    box.querySelectorAll('[data-probe]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.probe === m.next));
    const rd = logReading(force);
    const lcd = box.querySelector('.rlcd'); lcd.textContent = rd.text; lcd.classList.toggle('empty', rd.v === null && !rd.warn); lcd.classList.toggle('stop', !!rd.warn);
    const w = box.querySelector('.rmwarn'); w.hidden = !rd.warn; w.textContent = rd.warn || '';
    box.querySelector('.rwhere').innerHTML = !m.red && !m.black ? 'Tap a test point (the small circles) to place the <b class="cr">red</b> probe.'
      : `<b class="cr">Red</b> on ${m.red ? esc(TPS[m.red].name) : '…'}, <b class="cb">black</b> on ${m.black ? esc(TPS[m.black].name) : '… (tap another point)'}`;
    const pp = box.querySelector('.rpaint');
    if (pp) pp.textContent = m.mode === 'ohm' && S.lastPaint && S.lastPaint.links.length ? (S.lastPaint.good ? `Good: ${S.lastPaint.links.join(', ')}.` : `That doesn't look right for: ${S.lastPaint.links.join(', ')}.`) : '';
  }
  function renderChallenge() {
    const box = card.querySelector('.rchal'); if (!box || !S.chal) return;
    const c = S.chal;
    if (box.dataset.n === String(c.n) && box.dataset.s === String(c.solved)) return;
    box.dataset.n = c.n; box.dataset.s = c.solved;
    box.innerHTML = `<div class="rcomplaint"><b>Radio ${c.n} on the bench.</b> The owner says: “${esc(c.fault.complaint)}”</div>
      <p class="muted">Solved so far: ${S.solved}. Solve 3 to finish the module.</p>` + (c.solved
      ? `<p class="fb good">Found it: ${esc(c.fault.name)}. ${esc(c.fault.clue)}</p><p><b>The fix:</b> ${esc(c.fault.fix)}</p><button type="button" class="btn wide" data-act2="nextradio">Next radio →</button>`
      : `<label for="rdiag">What's wrong with it?</label><select id="rdiag"><option value="">Choose a diagnosis…</option>${[...FAULTS].sort((a, b) => a.name.localeCompare(b.name)).map((f) => `<option value="${f.id}">${esc(f.name)}</option>`).join('')}</select><button type="button" class="btn wide" data-act2="diagnose" style="margin-top:8px">Diagnose</button><p class="fb diagfb" aria-live="polite"></p>`);
    box.querySelector('[data-act2=nextradio]')?.addEventListener('click', () => { newChallenge(); redrawPsu(); renderAll(); renderMeter(true); });
    box.querySelector('[data-act2=diagnose]')?.addEventListener('click', () => {
      const v = box.querySelector('#rdiag').value, fb = box.querySelector('.diagfb'); if (!v) return;
      c.tries++;
      if (v === c.fault.id) { c.solved = true; S.solved++; prog.solved = S.solved; save(prog); renderChallenge(); checkDone(); }
      else { fb.className = 'fb bad diagfb'; fb.textContent = c.tries < 2 ? 'Not that one. What did your measurements actually show? Check the power path from the plug first, unplugged.' : 'Not that one either. Compare every reading with what a healthy radio gave you in the earlier steps.'; }
    });
  }
  function renderGame() {
    const box = card.querySelector('.rgame'); if (!box) return;
    if (!S.game) {
      const pick = BLOCKS[Math.floor(Math.random() * BLOCKS.length)];
      const opts = [pick, ...BLOCKS.filter((b) => b !== pick).sort(() => Math.random() - 0.5).slice(0, 3)].sort(() => Math.random() - 0.5);
      S.game = { block: pick.id, opts: opts.map((o) => o.id) }; applyRadioView();
    }
    box.innerHTML = `<p class="rbig">Which block is lit up?</p><div class="opts">${S.game.opts.map((id) => `<button type="button" class="opt" data-g="${id}">${esc(BLOCKS.find((b) => b.id === id).name)}</button>`).join('')}</div><p class="fb gfb" aria-live="polite"></p><p class="muted">${S.gameRight} of 5 in a row.</p>`;
    box.querySelectorAll('[data-g]').forEach((b) => b.addEventListener('click', () => {
      const fb = box.querySelector('.gfb');
      if (b.dataset.g === S.game.block) { S.gameRight++; S.game = null; checkDone(); if (S.gameRight < 5) setTimeout(renderGame, 500); b.classList.add('right'); fb.className = 'fb good gfb'; fb.textContent = S.gameRight >= 5 ? 'Five in a row. You know your way around a tube radio.' : 'Right!'; if (S.gameRight >= 5) renderGameDone(); }
      else { S.gameRight = 0; b.classList.add('wrong'); fb.className = 'fb bad gfb'; fb.textContent = `No, that's not it. Look at what the block contains: which tubes, which parts? Streak reset.`; }
    }));
  }
  function renderGameDone() { const box = card.querySelector('.rgame'); if (box) setTimeout(() => { box.innerHTML = '<p class="fb good">Five in a row. You know your way around a tube radio. Next: restore one, power supply first.</p>'; S.game = { block: null, opts: [] }; applyRadioView(); }, 700); }

  function checkDone() {
    const st = STEPS[S.i];
    const quizOK = !st.quiz || st.quiz.every((_, k) => S.quizRight.has(st.id + k));
    const extra = st.id === 'dropr' ? S.calc.r && S.calc.p : true;
    const ok = quizOK && extra && (!st.practice || practiceSolid(st)) && (st.done ? st.done(S) : true);
    if (!ok) return;
    const nx = card.querySelector('.rnext');
    if (nx && !nx.classList.contains('ready')) { nx.classList.add('ready'); }
    if (!prog.done[st.id]) { prog.done[st.id] = Date.now(); save(prog); renderNav(); }
  }

  // ---------- tick: bulb glow, live readings, banner ----------
  function tick(t) {
    raf = requestAnimationFrame(tick);
    if (t - lastT < 250) return; const dt = t - lastT; lastT = t;
    const st = STEPS[S.i]; if (sheet !== 'psu') return;
    const r = S.radio;
    if (r.power === 'off' && r.residual > 0) r.residual *= Math.exp(-dt / 90000);
    const L = live(r, t);
    const bulb = svg?.querySelector('.bulbg'); if (bulb) bulb.style.opacity = r.power === 'bulb' && L.current ? 0.2 + 0.8 * Math.sqrt(L.bulb) : 0;
    if (r.power === 'bulb' && L.settledDim && !r.bulbOK) { r.bulbOK = true; renderAll(); checkDone(); }
    if (st.controls.includes('meter')) renderMeter();
    const msg = st.id === 'liveoff' ? 'Plugged in for this lesson only. Red shows what is live.' : r.power !== 'off' ? [...L.notes, L.sound].filter(Boolean).join(' ') : r.gen ? (L.notes.join(' ') || 'Generator connected: 10 V AC, 50 Hz on the primary. The radio is unplugged.') : '';
    if (t > flashT) { if (msg !== lastBanner) { banner.textContent = msg; lastBanner = msg; } banner.hidden = !msg; }
    if (st.id === 'liveoff') decoratePsu();
  }

  function show(id) {
    root.hidden = false; document.body.classList.add('inradio');
    const i = STEPS.findIndex((s) => s.id === id);
    open(i >= 0 ? i : Math.max(0, STEPS.findIndex((s) => !prog.done[s.id])));
    cancelAnimationFrame(raf); raf = requestAnimationFrame(tick);
  }
  function hide() {
    root.hidden = true; document.body.classList.remove('inradio'); cancelAnimationFrame(raf);
    try { history.replaceState(null, '', location.pathname + location.search); } catch { /* sandboxed */ }
  }
  window.__radio = { S, open, placeProbe, setPower, act, steps: STEPS };
  return { show, hide, get open() { return !root.hidden; } };
}
