// The project card in the sandbox panel: one step at a time, checked as the learner builds.
import './projects.css';
import { PROJECTS, faultBoard, repairBase } from './content.js';
import { PRACTICE } from '../practice/index.js';
import { mountPractice, checkNumber } from '../practice/view.js';
import { boardFor, checkBuild, intact, survey, targets, toItem, todo } from './engine.js';

const BUILD = ['place', 'change', 'remove'];
const NEEDS = [...BUILD, 'measure', 'fix']; // Next waits for these; each has a button that does it for you
const KEY = 'bench.projects';
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// hooks: board (the sandbox Board), values(), edited(), marks(), start(id), leave(keep), probe(at), flash(msg, kind)
export function createProjects({ list, card, hooks }) {
  let saved = {};
  try { saved = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch { /* storage blocked */ }
  let P = null, si = 0, me = null, order = null, swing = null, replayed = false, ended = false;
  const save = () => {
    if (P) { me.step = si; me.items = hooks.board.items; }
    try { localStorage.setItem(KEY, JSON.stringify(saved)); } catch { /* storage blocked */ }
  };
  const step = () => P?.steps[si];
  const $ = (s) => card.querySelector(s);

  // ---------- the list ----------
  function drawList(open) {
    const n = PROJECTS.filter((p) => saved[p.id]?.finished).length;
    if (open !== undefined) list.open = open;
    const next = PROJECTS.find((p) => !saved[p.id]?.finished);
    list.innerHTML = `<summary>Starter projects <span class="muted">${n} of ${PROJECTS.length} done</span></summary>
      <p class="muted">Build these on the board, one step at a time. Start with the first if the sandbox is new to you. Your own board is kept.</p>` +
      PROJECTS.map((p, i) => {
        const s = saved[p.id], state = s?.finished ? '✓ Done' : s?.step ? `Step ${s.step + 1} of ${p.steps.length}` : `${p.steps.length} steps`;
        return `<button type="button" class="pjbtn${p === next ? ' next' : ''}" data-id="${p.id}"><b>${i + 1}. ${esc(p.title)}</b><small>${esc(p.about)}</small><i>${state}</i></button>`;
      }).join('');
  }
  list.addEventListener('click', (e) => { const b = e.target.closest('[data-id]'); if (b) hooks.start(b.dataset.id); });

  // ---------- steps ----------
  // Called by the page once the sandbox is showing. Puts the project's board in place.
  function open(id) {
    P = PROJECTS.find((p) => p.id === id);
    me = saved[id] ??= { step: 0, done: {}, own: {}, practice: {} };
    si = me.finished ? 0 : Math.min(me.step, P.steps.length - 1);
    ended = false;
    if (me.finished) { me.done = {}; me.fault = null; }
    hooks.board.items = me.items && !me.finished ? me.items : boardFor(P, si - 1);
    hooks.board.undoStack = [];
    enter();
  }
  function close() { save(); P = null; card.hidden = true; card.innerHTML = ''; }

  function enter() {
    order = null; swing = null; replayed = false;
    const st = step();
    if (st.kind === 'fix' && !me.done[si]) plant(st);
    save();
  }
  function plant(st) {
    const id = me.fault ?? st.faults[Math.floor(Math.random() * st.faults.length)].id;
    if (me.fault) return; // coming back to a repair already under way
    me.fault = id;
    hooks.board.load(faultBoard(P, repairBase(P, boardFor(P, si)), st.faults.find((f) => f.id === id)));
    hooks.edited();
  }
  const fault = () => step().faults.find((f) => f.id === me.fault);

  function go(to) {
    const st = step();
    // Leaving a repair half way puts the healthy board back.
    if (st.kind === 'fix' && !me.done[si] && me.fault) { hooks.board.load(boardFor(P, si)); me.fault = null; si = to; hooks.edited(); } else si = to;
    enter(); draw(); update(); hooks.marks();
    card.closest('aside').scrollTo({ top: 0 });
  }

  function draw() {
    const st = step(), last = si === P.steps.length - 1;
    card.hidden = false;
    let h = `<div class="pjtop"><span>Project ${PROJECTS.indexOf(P) + 1}: ${esc(P.title)}</span><button type="button" class="pjx" data-a="leave">Leave</button></div>
      <div class="pjbar" role="img" aria-label="Step ${si + 1} of ${P.steps.length}"><i style="width:${((si + 1) / P.steps.length) * 100}%"></i></div>
      <p class="stepno">Step ${si + 1} of ${P.steps.length}</p><h3>${esc(st.title)}</h3><p>${esc(st.text)}</p>`;
    if (BUILD.includes(st.kind) || st.kind === 'fix') h += `<p class="todo"><b>Do this:</b> ${esc(todo(P, si))}</p>`;
    if (st.kind === 'measure') h += `<p class="todo"><b>Do this:</b> ${esc(st.todo || `Pick Meter, then tap the ringed hole, ${st.at.join('')}. Any free hole in that strip works too.`)}</p>`;
    if (st.kind === 'ask') {
      order ??= st.opts.map((_, i) => i).sort(() => Math.random() - 0.5);
      h += `<p class="prq">${esc(st.q)}</p><div class="opts">${order.map((i) => `<button type="button" class="opt" data-o="${i}">${esc(st.opts[i])}</button>`).join('')}</div>`;
    }
    if (st.kind === 'number') h += `<form class="numrow" data-f="num"><input inputmode="decimal" autocomplete="off" aria-label="Your answer"><span>${esc(st.unit)}</span><button class="btn">Check</button></form>`;
    if (st.kind === 'explain') h += `<form data-f="own"><textarea rows="3" aria-label="Your explanation" placeholder="Because…">${esc(me.own[si] || '')}</textarea><button class="btn">Compare my answer</button></form><div class="pjpoints"></div>`;
    if (st.kind === 'practice') h += '<section class="bprac"></section>';
    h += '<p class="fb" aria-live="polite"></p>';
    if (NEEDS.includes(st.kind)) h += `<div class="pjhelp"><button type="button" data-a="auto">${st.kind === 'fix' ? 'Show me the mistake' : 'Do this step for me'}</button>${st.kind !== 'fix' ? '<button type="button" data-a="reset">Reset the board to this step</button>' : ''}</div>`;
    h += `<div class="nav"><button type="button" class="btn ghost" data-a="back" ${si ? '' : 'disabled'}>Back</button><button type="button" class="btn ghost" data-a="next">${last ? 'Finish' : 'Next'}</button></div>`;
    card.innerHTML = h;
    if (st.kind === 'practice') mountPractice($('.bprac'), PRACTICE.projects[P.id], me.practice, save);
    if (me.done[si]) { if (st.kind === 'explain') points(); say(doneText(st), 'good'); }
    nextState();
  }
  const doneText = (st) => (st.kind === 'fix' ? `Fixed. ${fault()?.why || ''}` : st.done || (st.why ? st.why : ''));
  function say(text, cls = '') { const f = $(':scope > .fb'); if (f && (f.textContent !== text || f.className !== `fb ${cls}`)) { f.textContent = text; f.className = `fb ${cls}`; } }
  function nextState() {
    const st = step(), n = $('[data-a=next]'); if (!n) return;
    const ok = !!me.done[si];
    n.disabled = NEEDS.includes(st.kind) && !ok;
    n.classList.toggle('ghost', !ok && st.kind !== 'practice');
    n.classList.toggle('ready', ok);
  }
  function finish(text) {
    if (me.done[si]) return;
    me.done[si] = 1; save();
    say(text ?? doneText(step()), 'good'); nextState(); hooks.marks();
    if (matchMedia('(max-width:820px)').matches) $('[data-a=next]').scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }

  // The board changed: is this step done?
  function update() {
    if (!P) return;
    const st = step();
    if (BUILD.includes(st.kind)) {
      const r = checkBuild(P, si, hooks.board.items);
      if (r.ok) finish(); else if (!me.done[si]) say(r.msg, 'bad');
    }
    save();
  }
  // The solver finished with the board as it is now.
  function solved(v) {
    const st = step();
    if (!P || st.kind !== 'fix' || me.done[si]) return;
    if (v && !v.warnings && st.works(v)) finish();
  }
  // Every frame, with the meter's reading: v volts at strip `net`, compared with the target's net.
  function meter(v, onTarget) {
    const st = step();
    if (st?.kind !== 'measure' || me.done[si]) return;
    if (v === null) return;
    if (!onTarget) { swing = null; return say('The red probe is on a different strip. Tap the ringed hole, and keep the black probe on a − rail.', 'bad'); }
    if (!intact(P, si, hooks.board.items)) return say('A part from an earlier step is missing. Reset the board to this step to get it back.', 'bad');
    if (st.swing) {
      swing ??= { lo: v, hi: v }; swing.lo = Math.min(swing.lo, v); swing.hi = Math.max(swing.hi, v);
      if (swing.lo < st.swing[0] + 0.5 && swing.hi > st.swing[1] - 0.5) finish(`It went from ${swing.lo.toFixed(1)} V to ${swing.hi.toFixed(1)} V. ${st.why}`);
      else say('Keep watching the reading…');
      return;
    }
    if (st.replay && !replayed) return say('Good. Now press Replay from switch-on, under the scope below.');
    if (v >= st.min && v <= st.max) finish(`You read ${v.toFixed(2)} V. ${st.why}`); else say('Watch the line climb…');
  }

  function auto() {
    const st = step(), b = hooks.board;
    if (st.kind === 'measure') { replayed = true; return hooks.probe(st.at); }
    if (st.kind === 'fix') { hooks.board.load(repairBase(P, boardFor(P, si))); finish(`Here it is, put right. ${fault().why}`); return hooks.edited(); }
    const { found } = survey(P, si - 1, b.items);
    if (st.kind === 'place') {
      const it = toItem(st.key, st.item); if (b.get(it.ref)) delete it.ref;
      if (b.add(it)) reset(si); // something is in the way, so tidy the board as well
    } else if (found.has(st.key)) {
      const ref = found.get(st.key).ref;
      if (st.kind === 'remove') b.remove(ref); else b.update(ref, { value: st.value[0] });
    } else reset(si);
    hooks.edited();
  }
  const reset = (to) => { hooks.board.load(boardFor(P, to)); hooks.edited(true); };

  function points() {
    const st = step();
    $('.pjpoints').innerHTML = `<p>A full explanation has these points. Tick each one that yours made.</p>${st.points.map((p) => `<label class="point"><input type="checkbox"><span>${esc(p)}</span></label>`).join('')}`;
  }

  function end() {
    ended = true; me.finished = true; me.step = 0; me.items = null; me.fault = null;
    const i = PROJECTS.indexOf(P), next = PROJECTS[i + 1];
    save(); me.items = null;
    card.innerHTML = `<div class="pjtop"><span>Project ${i + 1}: ${esc(P.title)}</span></div><h3>✓ Project finished</h3>
      <p>${next ? `Next is ${esc(next.title)}. ${esc(next.about)}` : 'That was the last one. You can wire, test and repair a circuit by hand now. The board is yours.'}</p>
      <div class="pjend">${next ? '<button type="button" class="btn" data-a="nextp">Next project</button>' : ''}<button type="button" class="btn ghost" data-a="keep">Keep this circuit and build on it</button><button type="button" class="btn ghost" data-a="leave">Back to my own board</button></div>`;
    try { localStorage.setItem(KEY, JSON.stringify(saved)); } catch { /* storage blocked */ }
  }

  card.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b || !P) return;
    const st = step(), a = b.dataset.a;
    if (a === 'next') return si === P.steps.length - 1 ? end() : go(si + 1);
    if (a === 'back') return go(si - 1);
    if (a === 'auto') return auto();
    if (a === 'reset') return reset(si - 1);
    if (a === 'leave') return hooks.leave(false);
    if (a === 'keep') return hooks.leave(true);
    if (a === 'nextp') return hooks.start(PROJECTS[PROJECTS.indexOf(P) + 1].id);
    if (b.dataset.o !== undefined && !me.done[si]) {
      const ok = b.dataset.o === '0';
      card.querySelectorAll('.opt').forEach((x) => x.classList.remove('wrong'));
      b.classList.add(ok ? 'right' : 'wrong');
      if (ok) finish(`Yes. ${st.why}`); else say(`Not quite. ${st.hint}`, 'bad');
    }
  });
  card.addEventListener('submit', (e) => {
    if (!e.target.dataset.f) return; // practice has its own forms
    e.preventDefault();
    const st = step();
    if (e.target.dataset.f === 'num') {
      const r = checkNumber(e.target.querySelector('input').value, { ans: st.answer, tol: st.tol });
      if (r === 'right') finish(`Correct. ${st.why}`);
      else say(r === 'blank' ? 'Type a number, without the unit.' : `Not quite. ${st.hint}`, r === 'blank' ? '' : 'bad');
      return;
    }
    const text = e.target.querySelector('textarea').value.trim();
    if (text.split(/\s+/).length < 5) return say('Write at least a short sentence first. It does not have to be perfect.', 'bad');
    me.own[si] = text; points(); finish('Now tick the points your answer made.');
  });

  drawList();
  return {
    PROJECTS, drawList, open, close, draw, update, solved, meter, save,
    get active() { return P; },
    get hideChecks() { return step()?.kind === 'fix' && !me.done[si]; },
    replay() { replayed = true; },
    targets: () => (P && !ended && !me.done[si] ? targets(P, si) : []),
    // The tool this step needs, to point it out in the toolbar.
    tool() {
      const st = step(); if (!st || ended || me.done[si]) return null;
      return st.kind === 'place' ? st.item.type : st.kind === 'measure' ? 'meter' : ['change', 'remove'].includes(st.kind) ? 'select' : null;
    },
    // For the AI tutor.
    context() {
      const st = step(), c = { project: P.title, step: `${st.title}: ${st.text}` };
      if (BUILD.includes(st.kind)) c.instruction = todo(P, si);
      if (st.kind === 'ask') { c.question = st.q; c.correctOptionForYourEyesOnly = st.opts[0]; }
      if (st.kind === 'number') c.correctAnswerForYourEyesOnly = `${st.answer} ${st.unit}`;
      if (st.kind === 'explain') { c.studentExplanation = $('textarea')?.value || 'nothing written yet'; c.pointsForYourEyesOnly = st.points; }
      if (st.kind === 'practice') c.practiceQuestion = $('.bprac .prq')?.textContent;
      if (st.kind === 'fix' && !me.done[si]) c.hiddenFaultNeverReveal = fault()?.why;
      return c;
    },
    get kind() { return step()?.kind; },
  };
}
