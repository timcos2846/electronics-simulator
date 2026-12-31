// Checks the ranks (src/ranks/). Run with `npm run ranks`. It fails when
//   - a page, bench lesson, starter project, radio step or practice question is missing from the ladder, or counted twice
//   - high-voltage safety does not come before the tube bench and the rest of the tube radio
//   - a trade test step has no level (lv), or a test has too few faults to draw from
//   - a learner who does all the work cannot climb every level, or a rank can be earned without its trade test
import { LEVELS, jobsOf, workOf, standing, creditOldLessons } from '../src/ranks/ladder.js';
import { TESTS, QUIZ, drawQuestions } from '../src/ranks/tests.js';
import { TOPICS as PARTS } from '../src/basics/content.js';
import { TOPICS as CIRCUITS } from '../src/circuits/content.js';
import { LESSONS } from '../src/circuit/lessons.js';
import { PROJECTS } from '../src/projects/content.js';
import { STEPS } from '../src/radio/steps.js';
import { PRACTICE } from '../src/practice/index.js';

const errors = [], bad = (m) => errors.push(m);
const LV = ['remember', 'understand', 'apply', 'analyze'];

// Coverage: each thing, at each level, exactly once.
const seen = {}, order = [], ticked = new Set();
LEVELS.forEach((l) => jobsOf(l).forEach((j) => { order.push(j.covers); if (j.tick) ticked.add(j.covers); for (const lv of j.lvs) seen[`${j.covers}:${lv}`] = (seen[`${j.covers}:${lv}`] || 0) + 1; }));
const want = [...PARTS.map((t) => `basics/${t.id}`), ...CIRCUITS.map((t) => `circuits/${t.id}`), ...LESSONS.map((l) => `lesson/${l.id}`), ...PROJECTS.map((p) => `project/${p.id}`), ...STEPS.map((s) => `radio/${s.id}`)];
for (const w of want) for (const lv of LV) if (seen[`${w}:${lv}`] !== 1) bad(`${w}, ${lv}: on the ladder ${seen[`${w}:${lv}`] || 0} times, not once`);
for (const w of want) if (/^(basics|circuits)/.test(w) && !ticked.has(w)) bad(`${w}: nothing asks for the page itself`);

// Safety first.
const lastSafe = Math.max(...['safety', 'find', 'liveoff', 'hotchassis', 'p-safety'].map((s) => order.indexOf(`radio/${s}`)));
for (const x of ['lesson/tube', ...STEPS.filter((s) => s.part === 'restore').map((s) => `radio/${s.id}`)]) if (order.indexOf(x) < lastSafe && !['safety', 'find', 'liveoff', 'hotchassis'].includes(x.slice(6))) bad(`${x} comes before high-voltage safety`);

// Trade tests.
for (const [id, t] of Object.entries(TESTS)) {
  if (!LEVELS.some((l) => l.test === id)) bad(`test ${id} is not on the ladder`);
  for (const s of t.steps) if (!LV.includes(s.lv)) bad(`test ${id}, ${s.title}: no level (lv)`);
  const faults = t.steps.filter((s) => s.kind === 'fault');
  if (faults.length && faults[0].faults.length <= faults.length) bad(`test ${id} has too few faults to draw from`);
}
const rookie = [...new Set(LEVELS.filter((l) => l.rank === 'rookie').flatMap((l) => jobsOf(l).map((j) => j.go.id)))]; // what comes before the test
if (String(QUIZ.pools.flat().sort()) !== String(rookie.sort())) bad('the Apprentice quiz does not draw from exactly the pages of the Rookie rank');
for (let i = 0; i < 500; i++) if (drawQuestions().some((q) => !q?.opts)) { bad('the Apprentice quiz drew a question without options'); break; }

// A learner climbs. Do each level's work in turn, on a store shaped like the browser's.
const store = {}, read = (k) => (store[k] ??= {});
const all = (qs, o, lvs = LV) => { for (const q of qs) if (lvs.includes(q.lv)) o[q.q] = 1; };
const DO = {
  basics: (id, j) => { all(PRACTICE.basics[id], read('bench.basics.practice')[id] ??= {}, j.lvs); if (j.tick) read('bench.basics')[id] = 1; },
  circuits: (id) => { all(PRACTICE.circuits[id], read('bench.circuits.practice')[id] ??= {}); read('bench.circuits')[id] = 1; },
  lesson: (id) => { all(PRACTICE.bench[id], read('bench.lessons.practice')[id] ??= {}); LESSONS.find((l) => l.id === id).steps.forEach((_, i) => { read('bench.lessons.done')[`${id}:${i}`] = true; }); },
  project: (id) => { const s = read('bench.projects')[id] ??= { practice: {} }; all(PRACTICE.projects[id], s.practice); s.finished = true; },
  radio: (id) => { (read('bench.radio').done ??= {})[id] = 1; },
};
LEVELS.forEach((l, i) => {
  const before = standing(read);
  if (before.at !== i) bad(`stands at ${before.name} before doing the work of level ${i + 1}`);
  console.log(`${before.name.padEnd(13)} ${String(jobsOf(l).length).padStart(3)} jobs ${String(workOf(l, read)[1]).padStart(4)} things to do${l.test ? `, then the trade test "${TESTS[l.test].title}"` : ''}`);
  for (const j of jobsOf(l)) DO[j.go.track](j.go.id, j);
  if (l.test) {
    if (standing(read).at !== i || !standing(read).testReady) bad(`${before.name}: the work alone should open the trade test, and no more`);
    (read('bench.rank').tests ??= {})[l.test] = 1;
  }
});
if (standing(read).at !== LEVELS.length) bad('doing everything does not finish the ladder');
// Once earned, a level stays earned.
if (standing((k) => (k === 'bench.rank' ? { best: 4 } : {})).at !== 4) bad('a level that was earned can be lost');
// Lessons finished before ranks existed are credited, once.
const old = { 'bench.lessons.practice': { led: Object.fromEntries(PRACTICE.bench.led.map((q) => [q.q, 1])) } }, oldRead = (k) => (old[k] ??= {});
creditOldLessons(oldRead, () => {});
if (!oldRead('bench.lessons.done')['led:0'] || oldRead('bench.lessons.done')['rc:0']) bad('old bench lessons are credited wrongly');

if (errors.length) { console.error(`\n${errors.length} problem(s):\n- ${errors.join('\n- ')}`); process.exit(1); }
console.log('\nEverything in the app is on the ladder once, and every level can be reached.');
