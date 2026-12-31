// A full-screen reader for a learning track, with one page per topic.
// "Meet the parts" (basics) and "How circuits work" (circuits) both use it.
import { GROUPS, TOPICS } from './content.js';
import { figureHTML } from './figures.js';
import { makeDemo } from './demos.js';
import { MORE } from './more.js';
import { linkTerms, glossaryPopover, glossaryHTML } from './glossary.js';
import { PRACTICE } from '../practice/index.js';
import { mountPractice } from '../practice/view.js';
import { mountBoard, boardCount, onBoard } from './board.js';
import { read, write } from '../progress.js';
import './basics.css';

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const BASICS = {
  id: 'basics', name: 'Meet the parts', board: true, groups: GROUPS, topics: TOPICS, more: MORE, figureHTML, makeDemo,
  finish: { label: 'Finished the basics. Start lesson 1: Light an LED →', go: { go: 'lesson', id: 'led' } },
  tutor: 'Component basics page: the student is learning what a part or quantity is, not fixing a circuit. Explain plainly, with an everyday comparison when it helps. Answering their question directly is fine here.',
};
export const createBasics = (hooks) => createReader(BASICS, hooks);

export function createReader({ id: trackId, name, groups, topics, more, figureHTML: figure, makeDemo: demoFor, finish, tutor, board: hasBoard }, { onMenu, onBench, ask }) {
  const KEY = `bench.${trackId}`;
  // Practice questions answered right on the first try, by page.
  const solid = read(`${KEY}.practice`);
  const saveSolid = () => write(`${KEY}.practice`);
  const root = document.createElement('div');
  root.id = trackId; root.className = 'breader'; root.hidden = true;
  root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true'); root.setAttribute('aria-label', name);
  root.innerHTML = `<nav class="bnav" aria-label="Topics"><button type="button" class="bmenu">☰ Menu</button><h2>${name}</h2><p class="bprog"></p><div class="blist"></div></nav><main class="bmain" tabindex="-1"></main>`;
  document.body.appendChild(root);
  const list = root.querySelector('.blist'), main = root.querySelector('.bmain');
  const prog = read(KEY);
  let cur = 0, demo = null, raf = 0, hist = [];

  const gpop = glossaryPopover(main, root);
  root.querySelector('.bmenu').addEventListener('click', () => { hide(); onMenu(); });

  function renderNav() {
    list.innerHTML = groups.map((g) => `<h3>${g}</h3>` + topics.map((t, i) => [t, i]).filter(([t]) => t.group === g)
      .map(([t, i]) => `<button type="button" data-i="${i}" aria-current="${i === cur}">${prog[t.id] ? '<span class="bok" aria-label="done">✓</span>' : '<span class="bdot"></span>'}${esc(t.title)}</button>`).join('')).join('');
    if (hasBoard) list.insertAdjacentHTML('afterbegin', `<button type="button" data-i="b" aria-current="${cur === 'b'}"><span class="bdot" style="border:0">▦</span>Your board<span class="pbcount">${boardCount(prog)}</span></button>`);
    list.insertAdjacentHTML('beforeend', `<h3>Reference</h3><button type="button" data-i="g" aria-current="${cur === 'g'}"><span class="bdot" style="border:0">≡</span>Glossary A–Z</button>`);
    const n = topics.filter((t) => prog[t.id]).length;
    root.querySelector('.bprog').textContent = `${n} of ${topics.length} checked off`;
  }
  list.addEventListener('click', (e) => { const b = e.target.closest('button[data-i]'); if (b) (b.dataset.i === 'g' ? openGlossary() : b.dataset.i === 'b' ? openBoard() : open(+b.dataset.i)); });

  function openGlossary() {
    cur = 'g'; cancelAnimationFrame(raf); gpop.close();
    main.innerHTML = `<p class="bgroup">Reference</p><h1>Glossary</h1><p class="btag">Every technical word used in these pages, in plain English. On any page, tap an underlined word to see its meaning.</p>${glossaryHTML()}`;
    renderNav(); main.scrollTop = 0;
    try { history.replaceState(null, '', `#${trackId}-glossary`); } catch { /* sandboxed */ }
  }

  const openTopic = (id) => open(topics.findIndex((t) => t.id === id));
  function openBoard() {
    cur = 'b'; cancelAnimationFrame(raf); gpop.close();
    const next = topics.findIndex((t) => !prog[t.id]);
    main.innerHTML = `<p class="bgroup">${esc(name)}</p><h1>Your board</h1><p class="btag">Every part you master goes on this board. Fill it, then switch it on.</p><section class="bsec bboard"></section><p class="muted">The lines show which part feeds which. A real board has more connections, such as the return path to the supply, a resistor into the transistor's base, and a diode across the relay's coil.</p>
      <div class="bfoot"><button type="button" class="btn bnext">${next < 0 ? finish.label : `Continue: ${esc(topics[next].title)} →`}</button></div>`;
    mountBoard(main.querySelector('.bboard'), { prog, openTopic });
    main.querySelector('.bnext').addEventListener('click', () => { if (next < 0) { hide(); onBench(finish.go); } else open(next); });
    renderNav(); main.scrollTop = 0; main.focus({ preventScroll: true });
    try { history.replaceState(null, '', `#${trackId}-board`); } catch { /* sandboxed */ }
  }

  function open(i) {
    cur = i; hist = []; gpop.close();
    const t = topics[i], q = t.check;
    cancelAnimationFrame(raf);
    const d = demoFor(t.demo);
    main.innerHTML = `
      <p class="bgroup">${esc(t.group)} · ${i + 1} of ${topics.length}</p>
      <h1>${esc(t.title)}</h1>
      <p class="btag">${esc(t.tagline)}${t.unit ? ` <span class="bunit">Measured in ${esc(t.unit)}</span>` : ''}</p>
      <div class="bfigs">${figure(t.figure)}</div>
      <section class="bsec"><h2>What it is</h2>${t.what.map((p) => `<p>${p}</p>`).join('')}</section>
      ${t.steps ? `<section class="bsec bsteps"><h2>${t.stepsTitle || 'Follow it through the circuit'}</h2><ol>${t.steps.map((x) => `<li>${x}</li>`).join('')}</ol></section>` : ''}
      <aside class="banalogy"><b>Picture it</b><p>${t.analogy}</p></aside>
      <section class="bsec bdemo"><h2>Try it</h2><p class="muted">${t.tryText}</p><div class="bdemoin">${d.html}</div></section>
      ${more[t.id] ? '<p class="bdeep">Go deeper</p>' : ''}
      ${(more[t.id] || []).map((m) => `<section class="bsec bmore"><h2>${m.h}</h2>${!m.table || m.pFirst ? (m.p || []).map((x) => `<p>${x}</p>`).join('') : ''}${m.table ? `<div class="btw"><table class="btab"><thead><tr>${m.table.head.map((x) => `<th>${x}</th>`).join('')}</tr></thead><tbody>${m.table.rows.map((r) => `<tr>${r.map((x, k) => `<td data-l="${m.table.head[k].replace(/<[^>]+>/g, '')}">${x}</td>`).join('')}</tr>`).join('')}</tbody></table></div>${m.pFirst ? '' : (m.p || []).map((x) => `<p>${x}</p>`).join('')}` : ''}${m.list ? `<ul>${m.list.map((x) => `<li>${x}</li>`).join('')}</ul>` : ''}</section>`).join('')}
      <section class="bkey"><h2>Key idea</h2><p class="bformula">${t.key.formula}</p><p>${t.key.note}</p></section>
      <section class="bsec"><h2>Where you'll meet it</h2><ul>${t.where.map((w) => `<li>${w}</li>`).join('')}</ul></section>
      <section class="bsec bquiz"><h2>Check yourself</h2>${q.map((c, k) => `<div class="bqq" data-k="${k}"><p>${k + 1}. ${c.q}</p><div class="opts">${c.opts.map((o, j) => `<button type="button" class="opt" data-j="${j}">${o}</button>`).join('')}</div><p class="fb" aria-live="polite"></p></div>`).join('')}</section>
      <section class="bsec bboardsec" hidden><h2>Your board</h2><div class="bboard"></div></section>
      <section class="bsec bprac" hidden></section>
      <section class="bsec bask" hidden><h2>Ask the tutor</h2><form class="baskf"><input placeholder="Ask anything about ${esc(t.title.toLowerCase())}" aria-label="Ask the tutor"><button class="btn">Ask</button></form><p class="bans" aria-live="polite"></p></section>
      <div class="bfoot">
        ${t.finish && i < topics.length - 1 ? `<button type="button" class="btn bnext bfinish">${finish.label}</button>` : ''}
        ${i < topics.length - 1
          ? `<button type="button" class="btn ${t.finish ? 'ghost' : 'bnext'}" data-nav="1">Next: ${esc(topics[i + 1].title)} →</button>`
          : `<button type="button" class="btn bnext bfinish">${finish.label}</button>`}
        <button type="button" class="btn ghost" data-nav="-1" ${i === 0 ? 'hidden' : ''}>← Back: ${i > 0 ? esc(topics[i - 1].title) : ''}</button>
      </div>`;
    linkTerms(main, t.id);
    demo = d.mount(main.querySelector('.bdemoin'));
    const tick = (ts) => { demo.frame(ts); raf = requestAnimationFrame(tick); };
    raf = requestAnimationFrame(tick);

    // the board: on every part's page, and on the page that finishes the parts
    let board = null;
    if (hasBoard && (onBoard(t.id) || t.finish)) {
      main.querySelector('.bboardsec').hidden = false;
      board = mountBoard(main.querySelector('.bboard'), { prog, openTopic, here: t.id });
    }

    // quiz
    const right = new Set();
    main.querySelectorAll('.bqq').forEach((box) => box.addEventListener('click', (e) => {
      const b = e.target.closest('.opt'); if (!b) return;
      const c = q[+box.dataset.k], j = +b.dataset.j, fb = box.querySelector('.fb');
      box.querySelectorAll('.opt').forEach((x) => x.classList.remove('right', 'wrong'));
      if (j === c.a) { b.classList.add('right'); fb.className = 'fb good'; fb.innerHTML = 'Right. ' + c.why; right.add(box.dataset.k); }
      else { b.classList.add('wrong'); fb.className = 'fb bad'; fb.textContent = 'Not quite. Have another look at the page, or try the demo, then pick again.'; }
      if (right.size === q.length && !prog[t.id]) { prog[t.id] = Date.now(); write(KEY); renderNav(); board?.fill(t.id); }
    }));
    const practice = PRACTICE[trackId]?.[t.id];
    if (practice) {
      const sec = main.querySelector('.bprac'); sec.hidden = false;
      mountPractice(sec, practice, solid[t.id] ??= {}, saveSolid, (el) => linkTerms(el, t.id));
    }
    main.querySelectorAll('[data-nav]').forEach((b) => b.addEventListener('click', () => open(cur + +b.dataset.nav)));
    main.querySelector('.bfinish')?.addEventListener('click', () => { hide(); onBench(finish.go); });

    // tutor
    if (ask) ask.available().then((ok) => {
      if (!ok || cur !== i) return;
      const sec = main.querySelector('.bask'); sec.hidden = false;
      sec.querySelector('form').addEventListener('submit', async (e) => {
        e.preventDefault();
        const inp = sec.querySelector('input'), outEl = sec.querySelector('.bans'), qtext = inp.value.trim(); if (!qtext) return;
        inp.value = ''; outEl.textContent = '…';
        const ctx = { mode: tutor, topic: t.title, demo: demo.state() };
        try { await ask.ask(hist, ctx, qtext, (txt) => { outEl.textContent = txt; }); }
        catch { outEl.textContent = 'The tutor could not answer just now. Try again in a moment.'; }
      });
    });

    renderNav();
    list.querySelector('[aria-current=true]')?.scrollIntoView({ block: 'nearest', inline: 'center' });
    main.scrollTop = 0; main.focus({ preventScroll: true });
    try { history.replaceState(null, '', `#${trackId}-${t.id}`); } catch { /* sandboxed */ }
  }

  // toPractice: jump past the page to its practice, for a learner who has already read it.
  function show(id, toPractice) {
    root.hidden = false; document.body.classList.add('inbasics');
    if (id === 'glossary') return openGlossary();
    if (id === 'board' && hasBoard) return openBoard();
    const i = Math.max(0, topics.findIndex((t) => t.id === id));
    open(id ? i : Math.max(0, topics.findIndex((t) => !prog[t.id])));
    if (toPractice) main.querySelector('.bprac').scrollIntoView({ block: 'start' });
  }
  function hide() {
    root.hidden = true; document.body.classList.remove('inbasics'); cancelAnimationFrame(raf);
    try { history.replaceState(null, '', location.pathname + location.search); } catch { /* sandboxed */ }
  }
  return { show, hide, get open() { return !root.hidden; } };
}
