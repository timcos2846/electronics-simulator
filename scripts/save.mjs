// Checks the progress code (src/save/code.js). Run with `npm run save`. It fails when
//   - something a learner can earn does not come back after saving on one device and loading on another
//   - loading takes away anything the second device already had
//   - a damaged, cut or hostile code gets through, or two questions in a set share a mark
import { pack, merge, encode, decode, mark } from '../src/save/code.js';
import { LEVELS, standing } from '../src/ranks/ladder.js';
import { TESTS } from '../src/ranks/tests.js';
import { TOPICS as PARTS } from '../src/basics/content.js';
import { TOPICS as CIRCUITS } from '../src/circuits/content.js';
import { LESSONS } from '../src/circuit/lessons.js';
import { PROJECTS, faultBoard, repairBase } from '../src/projects/content.js';
import { boardFor } from '../src/projects/engine.js';
import { STEPS } from '../src/radio/steps.js';
import { PRACTICE } from '../src/practice/index.js';
import { EXAMPLES } from '../src/tubesandbox/model.js';

const errors = [], bad = (m) => errors.push(m);
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const device = () => { const s = {}; return (k) => (s[k] ??= {}); };
const NONE = { ic: [], tube: [] };
const carry = async (from, to, boards = NONE) => { const code = await encode(pack(from, boards)); return { code, ...merge(await decode(code), to) }; };

// Marks.
for (const [track, sets] of Object.entries(PRACTICE)) for (const [id, qs] of Object.entries(sets)) if (new Set(qs.map((q) => mark(q.q))).size !== qs.length) bad(`${track}/${id}: two questions share a mark`);

// Everything done, onto an empty device.
const a = device(), solid = (sets) => Object.fromEntries(Object.entries(sets).map(([id, qs]) => [id, Object.fromEntries(qs.map((q) => [q.q, 1]))]));
for (const t of PARTS) a('bench.basics')[t.id] = 1;
for (const t of CIRCUITS) a('bench.circuits')[t.id] = 1;
Object.assign(a('bench.basics.practice'), solid(PRACTICE.basics)); Object.assign(a('bench.circuits.practice'), solid(PRACTICE.circuits)); Object.assign(a('bench.lessons.practice'), solid(PRACTICE.bench));
for (const l of LESSONS) l.steps.forEach((_, i) => { a('bench.lessons.done')[`${l.id}:${i}`] = true; });
for (const p of PROJECTS) a('bench.projects')[p.id] = { step: 0, done: {}, own: { 1: 'PRIVATE' }, practice: solid(PRACTICE.projects)[p.id], finished: true };
Object.assign(a('bench.radio'), { done: Object.fromEntries(STEPS.map((s) => [s.id, 1])), practice: solid(PRACTICE.radio), solved: 7 });
Object.assign(a('bench.rank'), { tests: Object.fromEntries(Object.keys(TESTS).map((t) => [t, 1])) });
if (standing(a).at !== LEVELS.length) bad('the test learner did not finish everything, so this check is out of date');
const b = device(), { code } = await carry(a, b);
if (!same(pack(a, NONE), pack(b, NONE))) bad('saving and loading everything does not give the same progress');
if (standing(b).at !== LEVELS.length) bad(`everything done arrives as ${standing(b).name}`);
if (JSON.stringify(pack(a, NONE)).includes('PRIVATE')) bad('a written answer is in the code');

// A level that was earned survives even when its work does not (questions added or reworded later).
const e = device(); await carry((k) => (k === 'bench.rank' ? { best: 4 } : {}), e);
if (standing(e).at !== 4) bad('an earned level is lost on the way');

// Two half-done devices: the second gains and keeps everything, and loading twice changes nothing.
const [q0, q1] = PRACTICE.basics.voltage, P = PROJECTS.at(-1), c = device(), d = device();
c('bench.basics').voltage = 1; c('bench.basics.practice').voltage = { [q0.q]: 1 }; c('bench.radio').solved = 2; c('bench.projects')[P.id] = { step: 3, done: { 0: 1, 1: 1, 2: 1 }, own: {}, practice: {}, items: boardFor(P, 2) };
d('bench.basics').current = 5; d('bench.basics.practice').voltage = { [q1.q]: 1 }; d('bench.radio').solved = 4; d('bench.projects')[P.id] = { step: 1, done: { 0: 1 }, own: { 0: 'mine' }, practice: {}, items: [] };
d('bench.projects')[PROJECTS[0].id] = { step: 2, done: {}, own: {}, practice: {}, finished: true };
await carry(c, d); const once = JSON.stringify(pack(d, NONE)); await carry(c, d);
const dp = d('bench.projects')[P.id];
if (!d('bench.basics').voltage || d('bench.basics').current !== 5 || Object.keys(d('bench.basics.practice').voltage).length !== 2 || d('bench.radio').solved !== 4) bad('two devices do not add up');
if (dp.step !== 3 || !same(Object.keys(dp.done), ['0', '1', '2']) || dp.items.length !== boardFor(P, 2).length || dp.own[0] !== 'mine') bad('a project under way does not carry on from the further step');
if (!d('bench.projects')[PROJECTS[0].id].finished) bad('a finished project was lost');
if (JSON.stringify(pack(d, NONE)) !== once) bad('loading the same code twice changes something');
c('bench.projects')[P.id].step = 1; await carry(c, d); if (dp.step !== 3) bad('an older save moved a project back');

// Every board the app itself can make comes through whole.
const boards = [];
for (const p of PROJECTS) p.steps.forEach((st, i) => { boards.push(['ic', `${p.id} step ${i}`, boardFor(p, i)]); if (st.kind === 'fix') for (const f of st.faults) boards.push(['ic', `${p.id} fault ${f.id}`, faultBoard(p, repairBase(p, boardFor(p, i)), f)]); });
for (const l of LESSONS.filter((x) => x.bench !== 'tube')) boards.push(['ic', `example ${l.id}`, [...l.circuit.wires.map((w, i) => ({ ref: 'W' + (i + 1), type: 'wire', pins: [[w[0], w[1]], [w[2], w[3]]], color: w[4] })), ...l.circuit.parts]]);
for (const [id, x] of Object.entries(EXAMPLES)) boards.push(['tube', `tube example ${id}`, x.items]);
for (const [k, name, items] of boards) {
  const got = (await carry(device(), device(), { ...NONE, [k]: items })).boards[k];
  if (got.length !== items.length) bad(`${name}: ${items.length} parts sent, ${got.length} arrived`);
  items.forEach((it, i) => { for (const f of ['ref', 'type', 'pins', 'col', 'value', 'color']) if (it[f] !== undefined && !same(it[f], got[i]?.[f])) bad(`${name}: part ${it.ref ?? i} arrives with a different ${f}`); });
}

// Codes that went through email, and codes that did not make it.
const wrapped = `Hi!\n> ${code.replace(/(.{70})/g, '$1\r\n> ')}\nSent from my phone`;
if (!same(await decode(wrapped), await decode(code))) bad('a code wrapped by email does not load');
const at = code.length >> 1, flip = code.slice(0, at) + (code[at] === 'A' ? 'B' : 'A') + code.slice(at + 1);
for (const [name, text] of Object.entries({ empty: ' ', words: 'hello', cut: code.slice(0, -40), 'cut in the middle': code.slice(0, 200) + code.slice(260), 'one letter changed': flip, newer: code.replace('SPARK1', 'SPARK2'), 'no start': code.slice(1), 'not an object': await encode([1]) }))
  await decode(text).then(() => bad(`a bad code was accepted: ${name}`), (err) => { if (!/[a-z]\.$|\]\.$/.test(err.message)) bad(`${name}: unclear message "${err.message}"`); });

// A code someone wrote by hand to cause trouble.
const x = device();
const evil = JSON.parse('{"__proto__":{"hit":1},"b":["__proto__","nope",5],"bp":{"__proto__":"AAAA","voltage":7},"c":"voltage","l":{"led":[99,-1,"0"]},"p":{"__proto__":{"f":1},"nope":{"f":1}},"rs":"9","k":999,"t":["constructor"],"tube":[{"type":"wire","pins":["__proto__","A1"]},{"type":"wire","pins":["A1","constructor"]}]}');
evil.p[PROJECTS[0].id] = { s: 1e9, i: 'x' };
evil.ic = [null, 5, { type: 'R', pins: [['a', 1], ['a', 5]], value: '1\n.include x' }, { type: 'R', pins: [['a', 1], ['zz', 5]], value: 1 }, { type: '555', col: 9999 }, { type: '555' }, { type: 'wire', ref: '<img>', pins: [['a', 3], ['a', 9]], color: 'url(x)' }];
let r; try { r = merge(await decode(await encode(evil)), x); } catch (err) { bad(`a hostile code crashes loading: ${err.message}`); }
if (r) {
  if (({}).hit || Object.keys(x('bench.basics')).length || Object.keys(x('bench.lessons.done')).length) bad('a hostile code added progress that does not exist');
  if (r.boards.tube.length || !same(r.boards.ic, [{ type: 'wire', pins: [['a', 3], ['a', 9]], ref: 'W1' }])) bad(`a hostile board got through: ${JSON.stringify(r.boards)}`);
  if (x('bench.rank').best !== LEVELS.length) bad('the rank in a code is not held to the ladder');
}

const n = Object.values(PRACTICE).flatMap((s) => Object.values(s)).flat().length;
console.log(`${n} practice questions, ${boards.length} boards. The code for a learner who has done everything is ${code.length} characters.`);
if (errors.length) { console.error('\n' + errors.map((m) => `✗ ${m}`).join('\n')); process.exit(1); }
console.log('✓ Progress codes save, load and add up.');
