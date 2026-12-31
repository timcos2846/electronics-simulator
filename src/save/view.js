// "Save or load progress": makes a progress code (or a file holding one) and loads one made on another device.
import { read, write } from '../progress.js';
import { standing } from '../ranks/ladder.js';
import { pack, merge, encode, decode } from './code.js';
import './save.css';

// hooks: onMenu(), boards() -> { ic, tube }, before(): leave any project that is open,
// setBoard(which, items): put a loaded board in place, after(): redraw the bench.
export function createSave({ onMenu, boards, before, setBoard, after }) {
  const root = document.createElement('div');
  root.id = 'save'; root.hidden = true;
  root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true'); root.setAttribute('aria-label', 'Save or load progress');
  root.innerHTML = `<div class="svin"><button type="button" class="bmenu" data-a="menu">☰ Menu</button>
    <h1 tabindex="-1">Save or load progress</h1>
    <p>Your progress is kept in this browser, on this device. To carry on somewhere else, or to keep a backup, save it here and load it there. You do not need an account.</p>
    <section class="svcard"><h2>Save from this device</h2>
      <p id="svwhat"></p>
      <label for="svout">Your progress code</label>
      <textarea id="svout" rows="4" readonly spellcheck="false"></textarea>
      <div class="svbtns"><button type="button" class="btn" data-a="copy">Copy the code</button><button type="button" class="btn ghost" data-a="file">Save it as a file</button></div>
      <p class="fb" id="svsaid" role="status"></p>
      <p class="muted">Send the code or the file to your other device, for example in an email to yourself. Then open Spark Rookie there and choose “Save or load progress” on the menu. The code holds your rank, lessons, practice, projects and sandbox boards. Answers you wrote in your own words stay on this device.</p></section>
    <section class="svcard"><h2>Load on this device</h2>
      <p>Loading only adds. Anything you have already done on this device stays.</p>
      <label for="svtext">Paste a progress code</label>
      <textarea id="svtext" rows="4" spellcheck="false" autocapitalize="off" autocomplete="off" placeholder="[SPARK1:…]"></textarea>
      <div class="svbtns"><button type="button" class="btn" data-a="load">Load this progress</button><button type="button" class="btn ghost" data-a="pick">Choose a file</button></div>
      <input type="file" id="svfile" accept=".txt,text/plain" hidden>
      <p class="fb" id="svgot" role="status"></p>
      <div id="svboards"></div></section></div>`;
  document.body.append(root);
  const $ = (s) => root.querySelector(s);
  const say = (el, cls, text) => { el.className = `fb ${cls}`; el.textContent = text; };

  async function refresh() {
    const s = standing(read);
    $('#svwhat').textContent = `You are ${s.name}${s.level ? `, ${Math.floor((s.work[0] / s.work[1]) * 100)}% of the way through this level` : ', with every level done'}.`;
    try { $('#svout').value = await encode(pack(read, boards())); }
    catch { $('#svout').value = ''; say($('#svsaid'), 'bad', 'This browser is too old to make a progress code. Update it, or use a newer one.'); }
  }

  async function copy() {
    const out = $('#svout'); if (!out.value) return;
    let ok = false;
    try { await navigator.clipboard.writeText(out.value); ok = true; }
    catch { out.focus(); out.select(); try { ok = document.execCommand('copy'); } catch { /* not allowed here */ } }
    say($('#svsaid'), ok ? 'good' : 'bad', ok ? 'Copied. Paste it into an email or a note to yourself.' : 'This browser did not allow copying. The code is selected: copy it by hand.');
  }
  function saveFile() {
    const code = $('#svout').value; if (!code) return;
    const day = pack(read, {}).d, a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([`Spark Rookie progress, saved ${day}.\nTo load it: open Spark Rookie, choose "Save or load progress", then "Choose a file".\n\n${code}\n`], { type: 'text/plain' }));
    a.download = `spark-rookie-progress-${day}.txt`;
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 10000);
    say($('#svsaid'), 'good', `Look in your downloads for ${a.download}.`);
  }

  const NAMES = { ic: 'breadboard', tube: 'tube board' };
  let waiting = {}; // boards in the save that would replace one the learner has here
  async function load(text) {
    const got = $('#svgot');
    waiting = {}; $('#svboards').innerHTML = '';
    if (!globalThis.DecompressionStream) return say(got, 'bad', 'This browser is too old to load a progress code. Update it, or use a newer one.');
    let save; try { save = await decode(text); } catch (e) { return say(got, 'bad', e.message); }
    before();
    const { keys, boards: theirs } = merge(save, read), mine = boards();
    for (const k of keys) write(k);
    for (const k of Object.keys(NAMES)) {
      if (!theirs[k].length || JSON.stringify(theirs[k]) === JSON.stringify(mine[k])) continue;
      if (mine[k].length) waiting[k] = theirs[k]; else setBoard(k, theirs[k]);
    }
    after();
    $('#svtext').value = '';
    const day = typeof save.d === 'string' && /^\d{4}-\d\d-\d\d$/.test(save.d) ? new Date(`${save.d}T12:00`) : null;
    say(got, 'good', `Loaded${day && !isNaN(day) ? ` your save from ${day.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}` : ''}. You are ${standing(read).name}.`);
    drawBoards(); refresh();
  }
  function drawBoards() {
    $('#svboards').innerHTML = Object.keys(waiting).map((k) => `<div class="svboard"><p>You have a circuit on your sandbox ${NAMES[k]} here, and the save has a different one. Yours is still in place.</p><button type="button" class="btn ghost" data-board="${k}">Use the ${NAMES[k]} from the save</button></div>`).join('');
  }

  root.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.board) {
      const k = b.dataset.board; before(); setBoard(k, waiting[k]); after(); delete waiting[k]; drawBoards(); refresh();
      return say($('#svgot'), 'good', `The ${NAMES[k]} from your save is in the sandbox now.`);
    }
    ({ menu: () => { hide(); onMenu(); }, copy, file: saveFile, load: () => load($('#svtext').value), pick: () => $('#svfile').click() })[b.dataset.a]?.();
  });
  $('#svout').addEventListener('focus', (e) => e.target.select());
  $('#svfile').addEventListener('change', async (e) => {
    const f = e.target.files[0]; e.target.value = ''; if (!f) return;
    if (f.size > 1e6) return say($('#svgot'), 'bad', 'That file is too big to be a progress file.');
    load(await f.text());
  });

  function show() {
    waiting = {}; $('#svboards').innerHTML = ''; say($('#svsaid'), '', ''); say($('#svgot'), '', '');
    root.hidden = false; root.scrollTop = 0; $('h1').focus({ preventScroll: true }); refresh();
  }
  function hide() { root.hidden = true; }
  return { show, hide };
}
