// The Practice section of a reader page: many questions per level, one at a time.
// A question answered wrong goes to the back of the line and only counts once it
// is answered right on the first try, so guessing through the options is no help.
import './practice.css';

export const LEVEL_NAMES = [['remember', 'Know it'], ['understand', 'Explain it'], ['apply', 'Work it out'], ['analyze', 'Find the cause']];

const shuffled = (n) => {
  const a = Array.from({ length: n }, (_, i) => i);
  for (let i = n - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
};

// Compare a typed answer. Spots answers that are right apart from the prefix (A for mA, Ω for kΩ).
export function checkNumber(text, { ans, tol }) {
  const t = text.trim().replace(/\s/g, '').replace(/,(?=\d{3}(\D|$))/g, '').replace(',', '.');
  if (!/^[-+]?(\d+\.?\d*|\.\d+)(e[-+]?\d+)?$/i.test(t)) return 'blank';
  const v = +t, near = (x) => Math.abs(v - x) <= Math.abs(x) * tol + 1e-12;
  if (near(ans)) return 'right';
  return [1e3, 1e-3, 1e6, 1e-6].some((k) => near(ans * k)) ? 'prefix' : 'wrong';
}

// host: an empty section. progress: { [question text]: 1 } for solid answers; onSave is called when it changes.
// linkTerms makes glossary words tappable (not on Remember, where a definition would give the answer away).
export function mountPractice(host, questions, progress, onSave, linkTerms) {
  const by = (lv) => questions.filter((q) => q.lv === lv);
  const solid = (lv) => by(lv).filter((q) => progress[q.q]).length;
  const line = {}; // level -> questions still to answer, in order
  for (const [lv] of LEVEL_NAMES) line[lv] = by(lv).filter((q) => !progress[q.q]);
  let cur = LEVEL_NAMES.find(([lv]) => line[lv].length)?.[0] || 'remember';

  host.innerHTML = `<h2>Practice</h2><p class="muted">Different questions on the same idea. Miss one and it comes back later. A level is solid when you get every question right on the first try.</p>
    <div class="bseg prtabs" role="group" aria-label="Kind of question"></div><div class="prbody"></div>`;
  const tabs = host.querySelector('.prtabs'), body = host.querySelector('.prbody');

  const drawTabs = () => {
    tabs.innerHTML = LEVEL_NAMES.map(([lv, name]) => {
      const n = by(lv).length, k = solid(lv);
      return `<button type="button" data-lv="${lv}" aria-pressed="${lv === cur}">${name} <span>${k === n ? '✓' : `${k}/${n}`}</span></button>`;
    }).join('');
  };
  tabs.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    cur = b.dataset.lv; drawTabs(); draw(); tabs.querySelector('[aria-pressed=true]').focus();
  });

  function draw() {
    const q = line[cur][0];
    if (!q) return drawDone();
    let clean = true, over = false;
    body.innerHTML = '<p class="prq"></p><div class="prans"></div><p class="fb" aria-live="polite"></p><button type="button" class="btn prnext" hidden>Next question →</button>';
    body.querySelector('.prq').textContent = q.q;
    if (cur !== 'remember') linkTerms?.(body.querySelector('.prq'));
    const ans = body.querySelector('.prans'), fb = body.querySelector('.fb'), next = body.querySelector('.prnext');
    const say = (cls, text) => { fb.className = `fb ${cls}`; fb.textContent = text; };
    const wrong = (text) => { clean = false; say('bad', text); };
    const right = () => {
      over = true;
      say('good', `Right. ${q.why}`);
      line[cur].shift();
      if (clean) { progress[q.q] = 1; onSave(); } else line[cur].push(q);
      drawTabs();
      next.textContent = line[cur].length ? 'Next question →' : 'Finish this level →';
      next.hidden = false;
    };
    if (q.opts) {
      ans.className = 'prans opts';
      for (const i of shuffled(q.opts.length)) {
        const b = document.createElement('button');
        b.type = 'button'; b.className = 'opt'; b.textContent = q.opts[i];
        b.addEventListener('click', () => {
          if (over) return;
          ans.querySelectorAll('.opt').forEach((x) => x.classList.remove('wrong'));
          if (i === 0) { b.classList.add('right'); right(); } else { b.classList.add('wrong'); wrong(`Not quite. ${q.hint}`); }
        });
        ans.append(b);
      }
    } else {
      ans.innerHTML = '<form class="prnum"><input inputmode="decimal" autocomplete="off" aria-label="Your answer"><span></span><button class="btn">Check</button></form>';
      ans.querySelector('span').textContent = q.unit;
      const form = ans.querySelector('form'), inp = ans.querySelector('input');
      form.addEventListener('submit', (e) => {
        e.preventDefault(); if (over) return;
        const r = checkNumber(inp.value, q);
        if (r === 'blank') say('', 'Type a number, without the unit.');
        else if (r === 'prefix') say('bad', `Your digits are right, but the size is off.${q.unit ? ` The answer is wanted in ${q.unit}.` : ''} Move the decimal point and try again.`);
        else if (r === 'wrong') wrong(`Not quite. ${q.hint}`);
        else { inp.disabled = true; form.querySelector('button').disabled = true; right(); }
      });
    }
    next.addEventListener('click', () => { draw(); body.querySelector('.opt,input')?.focus({ preventScroll: true }); });
  }

  function drawDone() {
    const more = LEVEL_NAMES.find(([lv]) => line[lv].length);
    body.innerHTML = `<p class="fb good">${more ? 'Solid. You got every question here right on the first try.' : 'All four levels are solid. You really know this one.'}</p><div class="bbtns">${more ? `<button type="button" class="btn prgo">Go on to: ${more[1]} →</button>` : ''}<button type="button" class="btn ghost pragain">Practice these again</button></div>`;
    body.querySelector('.prgo')?.addEventListener('click', () => { cur = more[0]; drawTabs(); draw(); });
    body.querySelector('.pragain').addEventListener('click', () => {
      const qs = by(cur); line[cur] = shuffled(qs.length).map((i) => qs[i]); draw();
    });
  }
  drawTabs(); draw();
}
