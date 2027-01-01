// The ranks: Rookie, Apprentice, Journeyman and Master, with three levels in each.
// Tim (2026-12-31): one rank for everything, "I want them to learn it all". So tubes are on the ladder too,
// and high-voltage safety comes before the rest of the tube work.
//
// Each rank proves one kind of skill, matching the practice levels in docs/lesson-process.md:
//   Rookie      Know it and Explain it, for the parts
//   Apprentice  Work it out, plus wiring by hand and the bench lessons
//   Journeyman  Find the cause, plus the circuits track and the tube radio
//   Master      judging and designing (evaluate and create), which are for later
// The ladder decides the rank only. It never locks a lesson.
// `npm run ranks` checks that every page, lesson, project, radio step and practice question is on it.
import { TOPICS as PARTS } from '../basics/content.js';
import { TOPICS as CIRCUITS } from '../circuits/content.js';
import { LESSONS } from '../circuit/lessons.js';
import { PROJECTS } from '../projects/content.js';
import { STEPS as RADIO } from '../radio/steps.js';
import { PRACTICE } from '../practice/index.js';

export const RANKS = [
  { id: 'rookie', name: 'Rookie', proves: 'I know the parts and can explain them.' },
  { id: 'apprentice', name: 'Apprentice', proves: 'I can wire it and work out the numbers.' },
  { id: 'journeyman', name: 'Journeyman', proves: 'I can find what is wrong.' },
  { id: 'master', name: 'Master', proves: 'I can judge a design and make my own.', later: true },
];
const ALL = ['remember', 'understand', 'apply', 'analyze'];

// ---------- the jobs ----------
// A job is one thing to finish: { title, go, count(read) -> [done, total] }. `lvs` and `covers` are for the check.
const solidCount = (qs, solid) => qs.filter((q) => solid?.[q.q]).length;

const page = (track, id, lvs, tick) => {
  const t = (track === 'basics' ? PARTS : CIRCUITS).find((x) => x.id === id);
  const qs = PRACTICE[track][id].filter((q) => lvs.includes(q.lv));
  return { title: t.title, go: { track, id }, covers: `${track}/${id}`, lvs, tick, count: (read) => [
    solidCount(qs, read(`bench.${track}.practice`)[id]) + (tick && read(`bench.${track}`)[id] ? 1 : 0), qs.length + (tick ? 1 : 0)] };
};
const parts = (ids, lvs, tick) => ids.map((id) => page('basics', id, lvs, tick));
const circuits = (...groups) => CIRCUITS.filter((t) => groups.includes(t.group)).map((t) => page('circuits', t.id, ALL, true));

const lesson = (id) => {
  const l = LESSONS.find((x) => x.id === id), qs = PRACTICE.bench[id], steps = l.steps.flatMap((s, i) => (s.kind === 'practice' ? [] : [i]));
  return { title: l.title, go: { track: 'lesson', id }, covers: `lesson/${id}`, lvs: ALL, count: (read) => [
    solidCount(qs, read('bench.lessons.practice')[id]) + steps.filter((i) => read('bench.lessons.done')[`${id}:${i}`]).length, qs.length + steps.length] };
};
const project = (id) => {
  const p = PROJECTS.find((x) => x.id === id), qs = PRACTICE.projects[id];
  return { title: p.title, go: { track: 'project', id }, covers: `project/${id}`, lvs: ALL, count: (read) => {
    const s = read('bench.projects')[id];
    return [solidCount(qs, s?.practice) + (s?.finished ? 1 : 0), qs.length + 1];
  } };
};
const radio = (ids) => ids.map((id) => ({ title: RADIO.find((s) => s.id === id).title, go: { track: 'radio', id }, covers: `radio/${id}`, lvs: ALL,
  count: (read) => [read('bench.radio').done?.[id] ? 1 : 0, 1] }));

// ---------- the ladder ----------
// The parts pages in three sets of six, in the order they are taught.
const SET = [['voltage', 'current', 'ohm', 'power', 'acdc', 'series'], ['resistor', 'capacitor', 'inductor', 'transformer', 'diode', 'led'], ['bjt', 'mosfet', 'ic', 'relay', 'tube', 'breadboard']];
// "Getting real" belongs with the wiring, so its two pages come in the Apprentice rank, all four kinds of practice at once.
const SAFETY = ['safety', 'find', 'liveoff', 'hotchassis', 'p-safety'];
const KNOW = 'Read the page, pass its short check, and make Know it and Explain it solid.';
const SUMS = 'Make Work it out solid on these pages.';
const CAUSE = 'Make Find the cause solid on these pages.';
const WHOLE = 'Read the page, pass its short check, and make all four kinds of practice solid.';
const sums = (n) => ({ title: 'Work out the numbers', how: SUMS, jobs: parts(SET[n], ['apply'], false) });
const cause = (n) => ({ title: 'Trace the cause', how: CAUSE, jobs: parts(SET[n], ['analyze'], false) });
const know = (n) => ({ title: 'Meet the parts', how: KNOW, jobs: parts(SET[n], ['remember', 'understand'], true) });
const wire = (...ids) => ({ title: 'Wire it by hand', how: 'Finish the starter project and its practice.', jobs: ids.map(project) });
const bench = (...ids) => ({ title: 'At the bench', how: 'Do every step of the lesson, practice included.', jobs: ids.map(lesson) });
const real = (id) => ({ title: 'Getting real', how: WHOLE, jobs: parts([id], ALL, true) });
const blocks = (...groups) => ({ title: 'How circuits work', how: WHOLE, jobs: circuits(...groups) });

export const LEVELS = [
  { rank: 'rookie', n: 1, about: 'Voltage, current and power', groups: [know(0)] },
  { rank: 'rookie', n: 2, about: 'Resistors to LEDs', groups: [know(1)] },
  { rank: 'rookie', n: 3, about: 'Transistors, chips and tubes', groups: [know(2)], test: 'apprentice' },
  { rank: 'apprentice', n: 1, about: 'First circuits by hand', groups: [bench('led'), wire('first-led', 'two-leds'), real('firstbench'), sums(0)] },
  { rank: 'apprentice', n: 2, about: 'Timing circuits and diodes', groups: [bench('rc', '555', 'diode'), wire('fade-in', 'blinker'), real('solder'), sums(1)] },
  { rank: 'apprentice', n: 3, about: 'Transistors, high-voltage safety and tubes', groups: [
    bench('transistor'),
    { title: 'High-voltage safety, first', how: 'Finish these steps of the tube radio track before you go near a tube amp.', jobs: radio(SAFETY) },
    bench('tube'), wire('crossing'), sums(2)], test: 'journeyman' },
  { rank: 'journeyman', n: 1, about: 'Power supplies and switches', groups: [blocks('First circuits', 'AC to DC', 'Switching'), cause(0)] },
  { rank: 'journeyman', n: 2, about: 'Signals, and how a tube radio works', groups: [blocks('Keeping time', 'Amplifying and comparing', 'Oscillators'),
    { title: 'Read a tube radio', how: 'Finish each step.', jobs: radio(RADIO.filter((s) => s.part === 'anatomy').map((s) => s.id)) }, cause(1)] },
  { rank: 'journeyman', n: 3, about: 'Logic, and restoring a tube radio', groups: [blocks('Digital logic', 'Memory', 'Everything together'),
    { title: 'Restore a tube radio', how: 'Finish each step.', jobs: radio(RADIO.filter((s) => s.part === 'restore' && !SAFETY.includes(s.id)).map((s) => s.id)) }, cause(2)], test: 'final' },
];

const sum = (list) => list.reduce(([a, b], [x, y]) => [a + x, b + y], [0, 0]);
export const jobsOf = (level) => level.groups.flatMap((g) => g.jobs);
export const workOf = (level, read) => sum(jobsOf(level).map((j) => j.count(read)));
export const isDone = ([done, total]) => done >= total;

// Where the learner stands. `at` is the index of the level they are working on, or LEVELS.length once all are done.
// A level once earned stays earned (`best`), so new questions added later never take a rank away.
export function standing(read) {
  const saved = read('bench.rank'), tests = saved.tests || {};
  let at = Math.min(LEVELS.length, Math.max(0, Math.floor(+saved.best) || 0));
  while (at < LEVELS.length && isDone(workOf(LEVELS[at], read)) && (!LEVELS[at].test || tests[LEVELS[at].test])) at++;
  const level = LEVELS[at] || null, shown = level || LEVELS.at(-1), rank = RANKS.find((r) => r.id === shown.rank);
  const work = level ? workOf(level, read) : [1, 1];
  return { at, level, rank, name: `${rank.name} ${shown.n}`, work, testReady: !!level?.test && isDone(work),
    next: level ? jobsOf(level).find((j) => !isDone(j.count(read))) || null : null };
}

// Bench steps were not saved before ranks existed, but their practice was. Someone who had made a lesson's whole
// practice set solid gets its steps too, once, so nobody has to repeat a lesson they finished.
export function creditOldLessons(read, write) {
  const saved = read('bench.rank');
  if (saved.credited) return;
  const done = read('bench.lessons.done'), solid = read('bench.lessons.practice');
  for (const l of LESSONS) if (PRACTICE.bench[l.id].every((q) => solid[l.id]?.[q.q])) l.steps.forEach((_, i) => { done[`${l.id}:${i}`] = true; });
  saved.credited = 1;
  write('bench.lessons.done'); write('bench.rank');
}
