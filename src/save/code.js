// The progress code: everything a learner has earned, as one line of text they can carry to another device.
// No page code here, so scripts/save.mjs can check it.
//
//   [SPARK1:<base64url of zlib-compressed JSON>]
//
// The brackets show where the code starts and stops, and zlib's own checksum catches a code that was changed or cut.
// Practice is saved by question text, which would make a very long code, so the code holds a 4-letter mark for each
// solid question instead. A mark that matches no question today (it was reworded) is dropped, as rewording always does.
//
// A code can come from anyone, so nothing in it is trusted: unpacking looks up what the app knows (pages, steps,
// questions, parts) and ignores the rest. Loading only adds. It never takes away what this device already has.
import { TOPICS as PARTS } from '../basics/content.js';
import { TOPICS as CIRCUITS } from '../circuits/content.js';
import { LESSONS } from '../circuit/lessons.js';
import { PROJECTS } from '../projects/content.js';
import { STEPS as RADIO } from '../radio/steps.js';
import { PRACTICE } from '../practice/index.js';
import { LEVELS } from '../ranks/ladder.js';
import { TESTS } from '../ranks/tests.js';
import { Board } from '../sandbox/board.js';
import { TubeBoard, POINTS } from '../tubesandbox/model.js';

const AZ = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
// 24 bits of FNV-1a, as four letters.
export function mark(text) {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 0x01000193) >>> 0;
  h = (h ^ (h >>> 24)) & 0xffffff;
  return AZ[h >>> 18] + AZ[(h >>> 12) & 63] + AZ[(h >>> 6) & 63] + AZ[h & 63];
}

const obj = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});
const arr = (v) => (Array.isArray(v) ? v : []);
const own = (o, k) => (Object.hasOwn(obj(o), k) ? o[k] : undefined);
const full = (o) => Object.fromEntries(Object.entries(o).filter(([, v]) => (typeof v === 'object' ? Object.keys(v).length : v)));

// ---------- practice ----------
const packSet = (qs, solid) => qs.filter((q) => solid?.[q.q]).map((q) => mark(q.q)).join('');
function openSet(qs, text) {
  const marks = new Set(typeof text === 'string' ? text.match(/.{4}/g) : []);
  return qs.filter((q) => marks.has(mark(q.q))).map((q) => q.q);
}
const packAll = (sets, solid) => full(Object.fromEntries(Object.entries(sets).map(([id, qs]) => [id, packSet(qs, solid?.[id])])));

// ---------- boards ----------
// Rebuilds each part from the fields a board uses, and keeps it only if the learner could have placed it there.
const num = (v, max) => typeof v === 'number' && v > 0 && v <= max;
function openBoard(board, items, tube) {
  const types = tube ? ['wire', 'R', 'film', 'elyt'] : ['wire', 'R', 'C', 'LED', 'DIODE', 'NPN', '555'];
  for (const raw of arr(items).slice(0, 400)) {
    const it = obj(raw), out = { type: it.type };
    if (!types.includes(it.type)) continue;
    if (it.type === '555') { if (!Number.isInteger(it.col)) continue; out.col = it.col; }
    else {
      const pins = arr(it.pins);
      if (pins.length !== (it.type === 'NPN' ? 3 : 2)) continue;
      if (tube ? !pins.every((p) => typeof p === 'string' && Object.hasOwn(POINTS, p)) : !pins.every((p) => Array.isArray(p) && typeof p[0] === 'string' && Number.isInteger(p[1]))) continue;
      out.pins = tube ? pins : pins.map((p) => [p[0], p[1]]);
    }
    if (['R', 'C', 'film', 'elyt'].includes(it.type)) { if (!num(it.value, 1e9)) continue; out.value = it.value; }
    if (it.type === 'wire' && Number.isInteger(it.color) && it.color >= 0 && it.color <= 0xffffff) out.color = it.color;
    if (typeof it.ref === 'string' && /^[A-Z][A-Za-z]?\d{0,3}$/.test(it.ref) && !board.get(it.ref)) out.ref = it.ref;
    board.add(out);
  }
  return board.items;
}

// ---------- saving ----------
// read: from progress.js. boards: { ic, tube }, the items on the learner's own two sandbox boards.
export function pack(read, boards, today = new Date()) {
  const ticks = (topics, o) => topics.filter((t) => o[t.id]).map((t) => t.id);
  const steps = read('bench.lessons.done'), pj = read('bench.projects'), radio = read('bench.radio'), rank = read('bench.rank');
  return full({
    d: `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`,
    b: ticks(PARTS, read('bench.basics')), bp: packAll(PRACTICE.basics, read('bench.basics.practice')),
    c: ticks(CIRCUITS, read('bench.circuits')), cp: packAll(PRACTICE.circuits, read('bench.circuits.practice')),
    l: full(Object.fromEntries(LESSONS.map((l) => [l.id, l.steps.flatMap((_, i) => (steps[`${l.id}:${i}`] ? [i] : []))]))),
    lp: packAll(PRACTICE.bench, read('bench.lessons.practice')),
    // A finished project is only that. One under way brings its step and its board. Written answers stay on their device.
    p: full(Object.fromEntries(PROJECTS.map((p) => {
      const s = pj[p.id]; if (!s) return [p.id, 0];
      return [p.id, full({ f: s.finished ? 1 : 0, q: packSet(PRACTICE.projects[p.id], s.practice),
        ...(!s.finished && s.step ? { s: s.step, k: Object.keys(obj(s.done)).filter((i) => s.done[i]).map(Number), i: s.items || [], x: s.fault || 0 } : {}) })];
    }))),
    r: RADIO.filter((s) => radio.done?.[s.id]).map((s) => s.id), rp: packAll(PRACTICE.radio, radio.practice), rs: radio.solved || 0,
    k: rank.best || 0, t: Object.keys(TESTS).filter((id) => rank.tests?.[id]),
    ic: boards.ic, tube: boards.tube,
  });
}

// ---------- loading ----------
// Adds a save to the progress on this device, in place. Returns { keys, boards }: the storage keys to write, and the
// sandbox boards in the save. What to do with the boards is up to the page, because a device has room for one of each.
export function merge(save, read) {
  const s = obj(save), now = Date.now();
  const tick = (topics, ids, o) => { for (const t of topics) if (arr(ids).includes(t.id)) o[t.id] ||= now; };
  const solid = (sets, packed, o) => { for (const [id, qs] of Object.entries(sets)) for (const q of openSet(qs, own(packed, id))) (o[id] ??= {})[q] = 1; };

  tick(PARTS, s.b, read('bench.basics')); solid(PRACTICE.basics, s.bp, read('bench.basics.practice'));
  tick(CIRCUITS, s.c, read('bench.circuits')); solid(PRACTICE.circuits, s.cp, read('bench.circuits.practice'));
  for (const l of LESSONS) l.steps.forEach((_, i) => { if (arr(own(s.l, l.id)).includes(i)) read('bench.lessons.done')[`${l.id}:${i}`] = true; });
  solid(PRACTICE.bench, s.lp, read('bench.lessons.practice'));

  const pj = read('bench.projects');
  for (const p of PROJECTS) {
    const from = own(s.p, p.id); if (!from || typeof from !== 'object') continue;
    const me = pj[p.id] ??= { step: 0, done: {}, own: {}, practice: {} };
    for (const q of openSet(PRACTICE.projects[p.id], from.q)) (me.practice ??= {})[q] = 1;
    if (from.f && !me.finished) Object.assign(me, { finished: true, step: 0, items: null, fault: null });
    // The project is under way on both: go on from whichever is further along.
    const step = Number.isInteger(from.s) && from.s < p.steps.length ? from.s : 0;
    if (!me.finished && step > (me.step || 0)) {
      const st = p.steps[step], done = arr(from.k).filter((i) => Number.isInteger(i) && i >= 0 && i < p.steps.length);
      const fault = st.kind === 'fix' && st.faults.some((f) => f.id === from.x) ? from.x : null;
      const items = openBoard(new Board(), from.i);
      Object.assign(me, { step, done: Object.fromEntries(done.map((i) => [i, 1])), fault, items: items.length ? items : null });
    }
  }

  const radio = read('bench.radio');
  tick(RADIO, s.r, radio.done ||= {}); solid(PRACTICE.radio, s.rp, radio.practice ||= {});
  if (Number.isInteger(s.rs) && s.rs > (radio.solved || 0)) radio.solved = Math.min(s.rs, 9999);

  const rank = read('bench.rank');
  if (Number.isInteger(s.k) && s.k > (rank.best || 0)) rank.best = Math.min(s.k, LEVELS.length);
  for (const id of Object.keys(TESTS)) if (arr(s.t).includes(id)) (rank.tests ??= {})[id] ||= now;

  return {
    keys: ['bench.rank', 'bench.basics', 'bench.basics.practice', 'bench.circuits', 'bench.circuits.practice', 'bench.lessons.done', 'bench.lessons.practice', 'bench.projects', 'bench.radio'],
    boards: { ic: openBoard(new Board(), s.ic), tube: openBoard(new TubeBoard(), s.tube, true) },
  };
}

// ---------- text ----------
async function pipe(bytes, stream, max = Infinity) {
  const w = stream.writable.getWriter();
  w.write(bytes).catch(() => {}); w.close().catch(() => {}); // a bad code also fails in the read below
  const out = []; let n = 0;
  for (const r = stream.readable.getReader(); ;) {
    const { done, value } = await r.read(); if (done) break;
    n += value.length; if (n > max) { r.cancel().catch(() => {}); throw new Error('too long'); }
    out.push(value);
  }
  const all = new Uint8Array(n); let at = 0;
  for (const c of out) { all.set(c, at); at += c.length; }
  return all;
}

export async function encode(save) {
  const z = await pipe(new TextEncoder().encode(JSON.stringify(save)), new CompressionStream('deflate'));
  let bin = ''; for (const b of z) bin += String.fromCharCode(b);
  return `[SPARK1:${btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')}]`;
}

// Takes whatever was pasted: line breaks, "> " quote marks and words around the code are fine.
// Throws an Error whose message is for the learner.
export async function decode(text) {
  const t = String(text).replace(/[\s>\u200b\ufeff]/g, '');
  if (!t) throw new Error('Paste your progress code in the box first.');
  if (/\[SPARK(?!1:)\d+:/.test(t)) throw new Error('This code was made by a newer version of Spark Rookie. Refresh this page, then try again.');
  const m = t.match(/\[SPARK1:([\w-]*)(\])?/);
  if (!m) throw new Error(/SPARK1:/.test(t) ? 'The start of the code is missing. Copy all of it, from [SPARK1: to the last ].' : 'That is not a progress code. A progress code starts with [SPARK1: and ends with ].');
  if (!m[2]) throw new Error('Part of the code is missing. Copy all of it, up to the last ].');
  try {
    const bytes = Uint8Array.from(atob(m[1].replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
    const save = JSON.parse(new TextDecoder().decode(await pipe(bytes, new DecompressionStream('deflate'), 2e6)));
    if (save && typeof save === 'object' && !Array.isArray(save)) return save;
  } catch { /* cut short or changed on the way */ }
  throw new Error('This code was damaged on the way. Copy it again from your other device, or use the file instead.');
}
