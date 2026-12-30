// Walks every starter project the way a learner would, on the real solver.
// Run with `npm run projects`. It fails when
//   - a building step can't be placed by hand, or isn't recognized once it is done
//   - a measuring step's reading is outside the range it asks for
//   - a repair fault still "works", can't be loaded, or the healthy circuit doesn't work
// It prints what each step does to the LEDs, so the numbers in the text can be checked.
import { PROJECTS, faultBoard, repairBase } from '../src/projects/content.js';
import { Board, sandboxNetlist, boardChecks } from '../src/sandbox/board.js';
import { boardFor, checkBuild, expected, toItem, todo, vitals, compare } from '../src/projects/engine.js';
import { run } from '../src/sim/engine.js';

const errors = [];
const VERBOSE = process.argv.includes('-v');
async function solve(items) {
  const b = new Board(); b.items = items;
  const def = b.def(), { netlist, node } = sandboxNetlist(def, { vcc: 9 });
  if (boardChecks(def, node, null, {}).some((c) => c.level === 'stop')) return { short: true };
  const r = await run(netlist);
  return { r, node, v: vitals(def, node, r), checks: boardChecks(def, node, r, {}) };
}
const show = (s) => (s.short ? 'SHORT' : `LEDs ${s.v.leds.map((l) => `${l.low.toFixed(2)}..${l.peak.toFixed(1)} mA${l.rise > 0.01 ? ` (63 % at ${l.rise.toFixed(2)} s)` : ''}`).join(', ') || 'none'}${s.v.period ? `, period ${s.v.period.toFixed(3)} s` : ''}${s.v.warnings ? `, ${s.v.warnings} warning(s)` : ''}`);

for (const p of PROJECTS) {
  console.log(`\n${p.title}`);
  const board = new Board(); board.items = boardFor(p, -1);
  for (const [i, st] of p.steps.entries()) {
    const at = `${p.id}, step ${i + 1} (${st.title})`, bad = (m) => errors.push(`${at}: ${m}`);
    if (['place', 'change', 'remove'].includes(st.kind)) {
      if (checkBuild(p, i, board.items).ok) bad('counts as done before it is done');
      const want = expected(p, i).get(st.key);
      if (st.kind === 'place') { const err = board.add(toItem(st.key, st.item)); if (err) bad(err); }
      else if (st.kind === 'remove') board.remove(st.key);
      else {
        const have = board.items.find((x) => compare({ ...want, value: x.value }, x) === 'yes');
        for (const v of st.value) { board.update(have.ref, { value: v }); if (!checkBuild(p, i, board.items).ok) bad(`value ${v} is not accepted`); console.log(`   with ${v}: ${show(await solve(board.items))}`); }
        board.update(have.ref, { value: st.value[0] });
      }
      if (!checkBuild(p, i, board.items).ok) bad('is not recognized when done');
      const s = await solve(board.items); if (s.short) bad('shorts the battery');
      console.log(`${String(i + 1).padStart(3)} ${todo(p, i)}\n     ${show(s)}`);
      if (VERBOSE) for (const c of s.checks) console.log(`       check: ${c.text}`);
    }
    if (st.kind === 'measure') {
      const { r, node } = await solve(board.items), v = r.v[node(...st.at)], half = v.filter((_, k) => r.time[k] > r.time.at(-1) / 2);
      const lo = Math.min(...half), hi = Math.max(...half);
      console.log(`${String(i + 1).padStart(3)} measure: ${lo.toFixed(2)}..${hi.toFixed(2)} V`);
      if (board.occupied().has(st.at.join(''))) bad('the probe hole already holds a lead');
      if (st.swing ? lo > st.swing[0] + 0.4 || hi < st.swing[1] - 0.4 : lo < st.min || hi > st.max) bad(`reads ${lo.toFixed(2)}..${hi.toFixed(2)} V`);
    }
    if (st.kind === 'fix') {
      const good = repairBase(p, boardFor(p, i)), g = await solve(good);
      console.log(`${String(i + 1).padStart(3)} healthy: ${show(g)}`);
      if (!st.works(g.v)) bad('the healthy circuit does not pass');
      if (g.v.warnings) bad('the healthy circuit has warnings');
      for (const f of st.faults) {
        const items = faultBoard(p, good, f), s = await solve(items);
        console.log(`     ${f.id}: ${show(s)}`);
        const V = (h) => { const k = s.node?.(...h); return k === '0' ? 0 : s.r?.v[k]?.at(-1); };
        if (VERBOSE && !s.short) console.log(`       columns: ${[15, 16, 17, 18, 21, 22, 23, 27, 28].map((c) => `${c}=${V(['g', c])?.toFixed(2) ?? '-'}`).join(' ')}`);
        if (s.short) bad(`${f.id} shorts the battery`); else if (st.works(s.v)) bad(`${f.id} still works`);
        const b = new Board(); for (const it of items) { const e = b.add(it); if (e) bad(`${f.id}: ${e}`); }
      }
    }
  }
}
if (errors.length) { console.error(`\n${errors.length} problem(s):\n- ${errors.join('\n- ')}`); process.exit(1); }
console.log('\nEvery project can be built, measured and repaired.');
process.exit(0);
