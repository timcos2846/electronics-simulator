// Bloom's taxonomy check for the lesson content. Run with `npm run bloom`.
//
// Every question or graded step carries `lv`, the level it is evidence for.
// This prints a map of units against levels and fails when
//   - an item has no level, or a misspelled one
//   - a "Meet the parts" / "How circuits work" page has no Understand or no Apply question
//   - a unit misses one of the four foundation levels (Remember to Analyze)
//   - a page, bench lesson, starter project or radio practice step has a thin practice set: fewer than 4 questions at any foundation level,
//     or all of a level's questions coming from the same angle
//   - a practice question has a bad angle, repeated options, or no hint or explanation
//   - a typed answer's explanation does not contain the answer
// Evaluate and Create are deferred to future projects: allowed, counted, not required.
// Gaps that existed when the process was adopted are listed in bloom-gaps.json.
// They are reported but do not fail. Take a gap out of that file when you close it:
// a listed gap that no longer exists also fails, so the list can only shrink.
import { readFileSync } from 'node:fs';
import * as basics from '../src/basics/content.js';
import * as circuits from '../src/circuits/content.js';
import { PRACTICE } from '../src/practice/index.js';
import { ANGLES } from '../src/practice/make.js';
import { LESSONS } from '../src/circuit/lessons.js';
import { PROJECTS } from '../src/projects/content.js';
import { PARTS, STEPS } from '../src/radio/steps.js';

export const LEVELS = ['remember', 'understand', 'apply', 'analyze', 'evaluate', 'create'];
const UNIT_LEVELS = ['remember', 'understand', 'apply', 'analyze'];
const PAGE_LEVELS = ['understand', 'apply'];

const DEPTH = 4, MIN_ANGLES = 2;

const units = [], errors = [], gaps = [];
const unit = (track, name) => { const u = { id: `${track}/${name}`, items: [], pages: [] }; units.push(u); return u; };

function checkPractice(q, where) {
  const bad = (msg) => errors.push(`${where}: ${msg}`);
  if (!ANGLES[q.lv]?.includes(q.ang)) bad(`"${q.ang}" is not an angle for ${q.lv}`);
  if (!q.why || !q.hint) bad('needs an explanation and a hint');
  if (q.opts) { if (q.opts.length < 3 || new Set(q.opts).size !== q.opts.length) bad('needs at least three different options'); return; }
  const numbers = (q.why.match(/\d[\d,]*\.?\d*/g) || []).map((x) => +x.replace(/,/g, ''));
  if (!numbers.some((x) => Math.abs(x - q.ans) <= Math.abs(q.ans) * 0.01)) bad(`the explanation never states the answer, ${q.ans}`);
}

// Add a practice set to a page or lesson, and note a gap if it is thin.
function addPractice(to, practice, id, gapId) {
  practice.forEach((q, i) => { checkPractice(q, `${id}, practice ${i + 1}`); to.items.push({ lv: q.lv, where: `${id}, practice ${i + 1}` }); });
  if (UNIT_LEVELS.some((lv) => { const a = practice.filter((q) => q.lv === lv); return a.length < DEPTH || new Set(a.map((q) => q.ang)).size < MIN_ANGLES; })) gaps.push(`depth ${gapId}`);
}

for (const [track, mod, key] of [['Meet the parts', basics, 'basics'], ['How circuits work', circuits, 'circuits']]) {
  for (const group of mod.GROUPS) {
    const u = unit(track, group);
    for (const t of mod.TOPICS.filter((x) => x.group === group)) {
      const items = t.check.map((c, i) => ({ lv: c.lv, where: `${t.id}, question ${i + 1}` }));
      const practice = PRACTICE[key][t.id] || [];
      addPractice({ items }, practice, t.id, `${track}/${t.id}`);
      u.items.push(...items);
      u.pages.push({ id: `${track}/${t.id}`, items });
    }
  }
}
for (const l of LESSONS) {
  const u = unit('Bench lessons', l.title);
  u.items.push(...l.steps.filter((s) => s.kind !== 'practice').map((s) => ({ lv: s.lv, where: `${l.id}, ${s.title}` })));
  addPractice(u, PRACTICE.bench[l.id] || [], l.id, `Bench lessons/${l.id}`);
}
for (const p of PROJECTS) {
  const u = unit('Starter projects', p.title);
  u.items.push(...p.steps.filter((s) => s.kind !== 'practice').map((s) => ({ lv: s.lv, where: `${p.id}, ${s.title}` })));
  addPractice(u, PRACTICE.projects[p.id] || [], p.id, `Starter projects/${p.id}`);
}
for (const p of PARTS) {
  const u = unit('Tube radios', p.title), steps = STEPS.filter((s) => s.part === p.id);
  u.items.push(...steps.filter((s) => !s.practice).map((s) => ({ lv: s.lv, where: s.id })));
  const sets = steps.filter((s) => s.practice);
  if (!sets.length) gaps.push(`depth Tube radios/${p.id}`);
  for (const s of sets) addPractice(u, PRACTICE.radio[s.practice] || [], s.id, `Tube radios/${s.id}`);
}

for (const u of units) {
  for (const it of u.items) if (!LEVELS.includes(it.lv)) errors.push(`${u.id}: ${it.where} has ${it.lv ? `an unknown level "${it.lv}"` : 'no level (lv)'}`);
  const has = (items, lv) => items.some((x) => x.lv === lv);
  for (const p of u.pages) for (const lv of PAGE_LEVELS) if (!has(p.items, lv)) gaps.push(`page ${p.id}: ${lv}`);
  for (const lv of UNIT_LEVELS) if (!has(u.items, lv)) gaps.push(`unit ${u.id}: ${lv}`);
}

const known = JSON.parse(readFileSync(new URL('./bloom-gaps.json', import.meta.url), 'utf8'));
if (process.argv.includes('--list-gaps')) { console.log(JSON.stringify(gaps, null, 2)); process.exit(0); }
for (const g of gaps) if (!known.includes(g)) errors.push(`new gap: ${g}`);
for (const g of known) if (!gaps.includes(g)) errors.push(`closed gap still listed in bloom-gaps.json: ${g}`);

const w = Math.max(...units.map((u) => u.id.length));
const row = (name, cells) => console.log(name.padEnd(w), ...cells.map((c) => String(c).padStart(10)));
const count = (items) => LEVELS.map((lv) => items.filter((x) => x.lv === lv).length || '-');
row('Unit', LEVELS);
for (const u of units) row(u.id, count(u.items));
row('Total', count(units.flatMap((u) => u.items)));
console.log(`\n${gaps.length} known or new gaps: ${gaps.filter((g) => g.startsWith('unit')).length} in units, ${gaps.filter((g) => g.startsWith('page')).length} on pages, ${gaps.filter((g) => g.startsWith('depth')).length} pages without a deep practice set.`);
if (errors.length) { console.error(`\n${errors.length} problem(s):\n- ${errors.join('\n- ')}`); process.exit(1); }
console.log('No new gaps.');
