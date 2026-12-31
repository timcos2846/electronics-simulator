// The ranks page, the rank card on the main menu, and the note that says a level was earned.
import { read, write, onProgress } from '../progress.js';
import { RANKS, LEVELS, standing, workOf, jobsOf, isDone, creditOldLessons } from './ladder.js';
import { TESTS } from './tests.js';
import './ranks.css';

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const mascot = (rank) => (rank === 'rookie' ? './mascot.svg' : `./mascot-${rank}.svg`);
const bar = ([a, b], label) => `<div class="rkbar" role="progressbar" aria-label="${esc(label)}" aria-valuemin="0" aria-valuemax="${b}" aria-valuenow="${a}"><i style="width:${(a / b) * 100}%"></i></div>`;

// card: a section on the menu. hero: the menu's mascot. go(where): opens a job. startTest(id): opens a trade test. onSave(): opens the save page.
export function createRanks({ card, hero, go, startTest, onMenu, onSave }) {
  creditOldLessons(read, write);
  const root = document.createElement('div');
  root.id = 'ranks'; root.hidden = true;
  root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true'); root.setAttribute('aria-label', 'Your rank');
  const note = document.createElement('div');
  note.id = 'ranknote'; note.hidden = true; note.setAttribute('role', 'status');
  document.body.append(root, note);

  // ---------- earning ----------
  let at = 0, noteT = 0;
  // Move up as far as the saved work allows. Returns the new standing if a level was earned.
  function settle() {
    const now = standing(read), saved = read('bench.rank');
    if (now.at <= (saved.best || 0)) { at = now.at; return null; }
    saved.best = at = now.at; write('bench.rank');
    return now;
  }
  settle(); // work saved before ranks existed counts at once, without a string of notes
  let testWasReady = standing(read).testReady;
  onProgress((key) => {
    if (key === 'bench.rank') return;
    const up = settle(), s = standing(read);
    if (up) announce(`You are now ${s.name}.`, s);
    else if (s.testReady && !testWasReady) announce('Your trade test is open.', s);
    testWasReady = s.testReady;
    if (!root.hidden) draw();
  });
  function announce(text, s) {
    clearTimeout(noteT);
    note.innerHTML = `<img src="${mascot(s.rank.id)}" width="44" height="52" alt=""><p><b>${esc(text)}</b></p><button type="button" class="btn" data-r="see">See your rank</button><button type="button" class="rkx" data-r="x" aria-label="Close">✕</button>`;
    note.hidden = false;
    noteT = setTimeout(() => { note.hidden = true; }, 15000);
  }
  note.addEventListener('click', (e) => {
    const r = e.target.closest('[data-r]')?.dataset.r; if (!r) return;
    note.hidden = true;
    if (r === 'see') { onMenu(); show(); }
  });

  // ---------- the menu card ----------
  const nextLine = (s) => (s.testReady ? `Your trade test is open: ${TESTS[s.level.test].title}` : s.next ? `Next: ${s.next.title}` : 'You have finished every level there is. Master is coming later.');
  function drawCard() {
    const s = standing(read), pct = Math.floor((s.work[0] / s.work[1]) * 100);
    hero.src = mascot(s.rank.id);
    card.innerHTML = `<div class="rkline"><b>${s.name}</b><span>${s.level ? `${pct}% of this level` : 'All levels done'}</span></div>${bar(s.work, `${s.name} progress`)}
      <p>${esc(nextLine(s))}</p>
      <div class="rkbtns">${s.testReady || s.next ? `<button type="button" class="btn" data-a="${s.testReady ? 'test' : 'next'}">${s.testReady ? 'Take the trade test' : 'Carry on'}</button>` : ''}<button type="button" class="btn ghost" data-a="all">See all ranks</button><button type="button" class="btn ghost" data-a="save">Save or load progress</button></div>`;
  }
  card.addEventListener('click', (e) => {
    const a = e.target.closest('[data-a]')?.dataset.a; if (!a) return;
    const s = standing(read);
    if (a === 'all') return show();
    if (a === 'save') return onSave();
    if (a === 'test') return startTest(s.level.test);
    open(s.next);
  });
  // A page whose short check is passed opens at its practice, which is the part still to do.
  const open = (job) => go(job.go, !!read(`bench.${job.go.track}`)[job.go.id] || job.tick === false);

  // ---------- the page ----------
  let openLevel = null;
  function levelHTML(l, i) {
    const work = workOf(l, read), won = i < at, here = i === at;
    const state = won ? '✓ Earned' : here ? `${Math.floor((work[0] / work[1]) * 100)}%` : isDone(work) ? 'Work done' : work[0] ? 'Started' : '';
    const jobs = l.groups.map((g, gi) => `<h4>${esc(g.title)}</h4><p class="muted">${esc(g.how)}</p><ul>${g.jobs.map((j, ji) => {
      const c = j.count(read), ok = isDone(c);
      return `<li><button type="button" data-job="${i}.${gi}.${ji}" class="${ok ? 'ok' : ''}"><span class="rktick" aria-hidden="true">${ok ? '✓' : ''}</span><span>${esc(j.title)}</span><i>${ok ? 'Done' : c[1] > 1 ? `${c[0]} of ${c[1]}` : 'To do'}</i></button></li>`;
    }).join('')}</ul>`).join('');
    return `<details class="rklevel${here ? ' here' : ''}" data-l="${i}" ${openLevel === i ? 'open' : ''}><summary><b>${RANKS.find((r) => r.id === l.rank).name} ${l.n}</b><span>${esc(l.about)}</span><i>${state}</i></summary>${here ? bar(work, 'Progress') : ''}${jobs}</details>${l.test ? testHTML(l, i, work) : ''}`;
  }
  function testHTML(l, i, work) {
    const t = TESTS[l.test], passed = !!read('bench.rank').tests?.[l.test], ready = i === at && isDone(work);
    const state = passed ? '<i>✓ Passed</i>' : '';
    const text = ready || passed ? t.about : `${t.about} Opens when you finish ${RANKS.find((r) => r.id === l.rank).name} ${l.n}.`;
    return `<div class="rktest${ready && !passed ? ' ready' : ''}"><div><b>Trade test: ${esc(t.title)}</b>${state}<p>${esc(text)}${t.earns ? ` Passing makes you ${t.earns === 'Apprentice' ? 'an' : 'a'} ${t.earns}.` : ''}</p></div>${ready || passed ? `<button type="button" class="btn${passed ? ' ghost' : ''}" data-test="${l.test}">${passed ? 'Take it again' : 'Take the test'}</button>` : ''}</div>`;
  }
  function draw(passed) {
    const s = standing(read);
    root.innerHTML = `<div class="rkin"><button type="button" class="bmenu" data-a="menu">☰ Menu</button>
      <div class="rkhero"><img src="${mascot(s.rank.id)}" width="120" height="142" alt="The Spark Rookie, dressed as ${esc(s.rank.name)}"><div><p class="muted">${passed ? 'You passed the trade test.' : 'Your rank'}</p><h1 tabindex="-1">${s.name}</h1><p>${esc(nextLine(s))}</p></div></div>
      <p class="muted">There is one rank for all of electronics, tubes included. You move up by finishing the work, then passing a short trade test at the bench. Every lesson stays open to you at any rank, and work you do early still counts.</p>
      ${RANKS.map((r) => `<section class="rkrank${r.id === s.rank.id ? ' here' : ''}${r.later ? ' later' : ''}"><header><img src="${mascot(r.id)}" width="64" height="76" alt=""><div><h2>${r.name}</h2><p>“${esc(r.proves)}”</p></div>${r.later ? '<i>Coming later</i>' : ''}</header>
        ${LEVELS.map((l, i) => (l.rank === r.id ? levelHTML(l, i) : '')).join('')}</section>`).join('')}</div>`;
    root.querySelectorAll('details').forEach((d) => d.addEventListener('toggle', () => { if (d.open) openLevel = +d.dataset.l; else if (openLevel === +d.dataset.l) openLevel = null; }));
  }
  root.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.a === 'menu') { hide(); return onMenu(); }
    if (b.dataset.test) { hide(); return startTest(b.dataset.test); }
    if (b.dataset.job) { const [l, g, j] = b.dataset.job.split('.'); hide(); open(LEVELS[l].groups[g].jobs[j]); }
  });

  function show(passed = false) {
    note.hidden = true;
    openLevel = at < LEVELS.length ? at : null;
    draw(passed); root.hidden = false; root.scrollTop = 0; root.querySelector('h1').focus({ preventScroll: true });
    try { history.replaceState(null, '', '#ranks'); } catch { /* sandboxed */ }
  }
  function hide() {
    if (root.hidden) return;
    root.hidden = true;
    try { history.replaceState(null, '', location.pathname + location.search); } catch { /* sandboxed */ }
  }
  // Called by the bench when every step of a trade test is done.
  function pass(id) {
    const saved = read('bench.rank');
    (saved.tests ??= {})[id] ??= Date.now();
    write('bench.rank'); settle(); testWasReady = standing(read).testReady;
    show(true);
  }
  return { show, hide, pass, drawCard };
}
