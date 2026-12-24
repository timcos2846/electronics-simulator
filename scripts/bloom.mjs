// Bloom's taxonomy check for the lesson content. Run with `npm run bloom`.
//
// Every question or graded step carries `lv`, the level it is evidence for.
// This prints a map of units against levels and fails when
//   - an item has no level, or a misspelled one
//   - a "Meet the parts" / "How circuits work" page has no Understand or no Apply question
//   - a unit misses one of the four foundation levels (Remember to Analyze)
// Evaluate and Create are deferred to future projects: allowed, counted, not required.
// Gaps that existed when the process was adopted are listed in bloom-gaps.json.
// They are reported but do not fail. Take a gap out of that file when you close it:
// a listed gap that no longer exists also fails, so the list can only shrink.
import { readFileSync } from 'node:fs';
import * as basics from '../src/basics/content.js';
import * as circuits from '../src/circuits/content.js';
import { LESSONS } from '../src/circuit/lessons.js';
import { PARTS, STEPS } from '../src/radio/steps.js';

export const LEVELS = ['remember', 'understand', 'apply', 'analyze', 'evaluate', 'create'];
const UNIT_LEVELS = ['remember', 'understand', 'apply', 'analyze'];
const PAGE_LEVELS = ['understand', 'apply'];

const units = [];
const unit = (track, name) => { const u = { id: `${track}/${name}`, items: [], pages: [] }; units.push(u); return u; };

for (const [track, mod] of [['Meet the parts', basics], ['How circuits work', circuits]]) {
  for (const group of mod.GROUPS) {
    const u = unit(track, group);
    for (const t of mod.TOPICS.filter((x) => x.group === group)) {
      const items = t.check.map((c, i) => ({ lv: c.lv, where: `${t.id}, question ${i + 1}` }));
      u.items.push(...items);
      u.pages.push({ id: `${track}/${t.id}`, items });
    }
  }
}
for (const l of LESSONS) unit('Bench lessons', l.title).items.push(...l.steps.map((s) => ({ lv: s.lv, where: `${l.id}, ${s.title}` })));
for (const p of PARTS) unit('Tube radios', p.title).items.push(...STEPS.filter((s) => s.part === p.id).map((s) => ({ lv: s.lv, where: s.id })));

const errors = [], gaps = [];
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
console.log(`\n${gaps.length} known or new gaps: ${gaps.filter((g) => g.startsWith('unit')).length} in units, ${gaps.filter((g) => g.startsWith('page')).length} on pages.`);
if (errors.length) { console.error(`\n${errors.length} problem(s):\n- ${errors.join('\n- ')}`); process.exit(1); }
console.log('No new gaps.');
