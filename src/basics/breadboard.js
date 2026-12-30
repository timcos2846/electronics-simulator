// "How a breadboard works": a top-down breadboard with an X-ray switch that
// shows the metal spring clips under the plastic. Tap any hole to light up
// every hole joined to it. Clip layout matches the 3D bench (stripOf in
// circuit/netlist.js): one 5-hole clip per column on each side of the center
// gap, and one long clip per power rail.

const COLS = 20;
const X = (c) => 34 + (c - 1) * 19;
const ROW_Y = { 'top+': 24, 'top-': 42, j: 74, i: 93, h: 112, g: 131, f: 150, e: 182, d: 201, c: 220, b: 239, a: 258, 'bot-': 290, 'bot+': 308 };
const RAILS = ['top+', 'top-', 'bot-', 'bot+'];
const W = 440, H = 326;
const isRail = (r) => RAILS.includes(r);
const railHole = (c) => (c - 1) % 6 !== 5; // groups of five, like a real board
const SPLIT = 10; // long boards: rail breaks between column 10 and 11

const RAIL_NAME = { 'top+': 'top + (red) rail', 'top-': 'top − (blue) rail', 'bot-': 'bottom − (blue) rail', 'bot+': 'bottom + (red) rail' };

// Scenes: parts drawn on the board, and wires (conductors that join clips).
const SCENES = {
  empty: { label: 'Empty board', wires: [] },
  chip: { label: 'Chip across the gap', wires: [] },
  led: { label: 'LED circuit', wires: [[['j', 7], ['top-', 7]]] },
  oops: { label: 'Spot the mistake', wires: [[['j', 7], ['top-', 7]]] },
};

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const name = (h) => (isRail(h[0]) ? `${RAIL_NAME[h[0]]}, column ${h[1]}` : `${h[0]}${h[1]}`);

// "Spot the mistake": the learner moves the LED's legs until the loop works.
const newFix = () => ({ legs: { plus: ['i', 4], minus: ['g', 4] }, pick: null, result: null, tries: 0, shown: false });
const LEG_NAME = { plus: '+ leg', minus: '− leg' };
const TAKEN = [[['h', 4], 'the resistor'], [['top+', 4], 'the resistor'], [['j', 7], 'the black wire'], [['top-', 7], 'the black wire']];
const place = ([r, c]) => (isRail(r) ? `the ${RAIL_NAME[r]}` : `column ${c}${'abcde'.includes(r) ? ', below the gap' : ''}`);
const same = (a, b) => a[0] === b[0] && a[1] === b[1];

export function breadboardDemo() {
  const s = { xray: true, split: false, scene: 'led', tap: null, quiz: null, score: 0, fix: newFix(), solved: false };

  const clipOf = ([r, c]) => (isRail(r) ? (s.split ? `${r}:${c <= SPLIT ? 'L' : 'R'}` : r) : `${c}${'abcde'.includes(r) ? 'L' : 'U'}`);
  const allHoles = () => {
    const out = [];
    for (const r of Object.keys(ROW_Y)) for (let c = 1; c <= COLS; c++) if (!isRail(r) || railHole(c)) out.push([r, c]);
    return out;
  };
  // Every clip reachable from a hole through wires.
  function netOf(h) {
    const start = clipOf(h), seen = new Set([start]), todo = [start];
    while (todo.length) {
      const k = todo.pop();
      for (const [a, b] of SCENES[s.scene].wires) {
        const ka = clipOf(a), kb = clipOf(b);
        for (const [x, y] of [[ka, kb], [kb, ka]]) if (x === k && !seen.has(y)) { seen.add(y); todo.push(y); }
      }
    }
    return seen;
  }

  // Does the LED light with its legs where they are now? If not, say why.
  function judge() {
    const { plus, minus } = s.fix.legs, p = netOf(plus), m = netOf(minus);
    const res = clipOf(['h', 4]), pos = clipOf(['top+', 4]), neg = clipOf(['top-', 7]);
    if ([...p].some((k) => m.has(k))) return { ok: false, t: `Both legs are still joined: the metal under ${place(plus)} connects them. With no voltage difference between its legs, the LED stays dark.` };
    if (p.has(res) && m.has(neg)) return { ok: true, t: `Current now runs from the + rail through the resistor, into the LED's + leg, out of its − leg${isRail(minus[0]) ? ' straight' : ', through the black wire'} to the − rail. The loop is complete.` };
    if (m.has(res) && p.has(neg)) return { ok: false, t: 'So close. The loop is complete, but the LED is backwards. An LED only conducts one way: its + leg must be on the resistor side.' };
    if (p.has(pos) && m.has(neg)) return { ok: false, t: 'Careful: this skips the resistor. With nothing to limit the current, a real LED would burn out at once. The + leg needs to get its current through the resistor.' };
    const hint = s.fix.tries > 1 ? ' Hint: tap the hole at each end of the resistor and the black wire to see which columns they reach.' : '';
    if (p.has(res)) return { ok: false, t: `The + leg is fine, but the − leg is now in ${place(minus)}, and nothing there leads back to the − side of the battery. The loop is still open.${hint}` };
    if (m.has(neg)) return { ok: false, t: `The − leg has a way back to −, but the + leg is in ${place(plus)}, where no current arrives from the resistor. The loop is still open.${hint}` };
    return { ok: false, t: `Neither leg is in the right place yet. One needs to meet the resistor, and the other needs a way back to the − rail.${hint}` };
  }

  function tapFix(h) {
    const f = s.fix, leg = Object.keys(f.legs).find((k) => same(f.legs[k], h));
    if (!f.pick) {
      f.result = null;
      if (leg) { f.pick = leg; s.tap = h; } else s.tap = s.tap && same(s.tap, h) ? null : h;
      return;
    }
    if (leg === f.pick) { f.pick = null; s.tap = null; return; }
    const by = leg ? 'the LED\'s other leg' : (TAKEN.find(([x]) => same(x, h)) || [])[1];
    if (by) { f.result = { ok: false, busy: true, t: `${esc(name(h))} already has ${by} in it. Each hole holds one leg, so pick an empty one.` }; return; }
    f.legs[f.pick] = h; f.pick = null; f.shown = false; f.tries++;
    f.result = judge(); s.tap = f.result.ok ? null : h;
    if (f.result.ok) s.solved = true;
  }

  function clipsSVG(lit) {
    let g = '';
    const fill = (k) => (lit.has(k) ? 'class="clip lit"' : 'class="clip"');
    for (let c = 1; c <= COLS; c++) {
      g += `<rect ${fill(`${c}U`)} x="${X(c) - 5}" y="${ROW_Y.j - 8}" width="10" height="${ROW_Y.f - ROW_Y.j + 16}" rx="3"/>`;
      g += `<rect ${fill(`${c}L`)} x="${X(c) - 5}" y="${ROW_Y.e - 8}" width="10" height="${ROW_Y.a - ROW_Y.e + 16}" rx="3"/>`;
    }
    for (const r of RAILS) {
      const y = ROW_Y[r] - 5;
      if (s.split) {
        g += `<rect ${fill(`${r}:L`)} x="${X(1) - 8}" y="${y}" width="${X(SPLIT) - X(1) + 14}" height="10" rx="3"/>`;
        g += `<rect ${fill(`${r}:R`)} x="${X(SPLIT + 1) - 6}" y="${y}" width="${X(COLS) - X(SPLIT + 1) + 14}" height="10" rx="3"/>`;
      } else g += `<rect ${fill(r)} x="${X(1) - 8}" y="${y}" width="${X(COLS) - X(1) + 16}" height="10" rx="3"/>`;
    }
    return g;
  }

  function partsSVG() {
    const sc = s.scene;
    if (sc === 'chip') {
      const x0 = X(8) - 9, x1 = X(11) + 9;
      let p = `<rect x="${x0}" y="${ROW_Y.f - 4}" width="${x1 - x0}" height="${ROW_Y.e - ROW_Y.f + 8}" rx="3" fill="#1c1c1c" stroke="#444"/>`;
      p += `<path d="M${x0} ${(ROW_Y.f + ROW_Y.e) / 2 - 6} a6 6 0 0 1 0 12" fill="#3a3a3a"/>`;
      p += `<text x="${(x0 + x1) / 2}" y="${(ROW_Y.f + ROW_Y.e) / 2 + 4}" class="bbt chiptx">555</text>`;
      for (let k = 0; k < 4; k++) {
        p += `<rect x="${X(8 + k) - 3}" y="${ROW_Y.e - 4}" width="6" height="8" fill="#c9ccd1"/><text x="${X(8 + k)}" y="${ROW_Y.e - 6}" class="bbt pin">${k + 1}</text>`;
        p += `<rect x="${X(8 + k) - 3}" y="${ROW_Y.f - 4}" width="6" height="8" fill="#c9ccd1"/><text x="${X(8 + k)}" y="${ROW_Y.f + 13}" class="bbt pin">${8 - k}</text>`;
      }
      return p;
    }
    if (sc === 'led' || sc === 'oops') {
      // Resistor from the + rail (column 4) down to h4.
      let p = `<path d="M${X(4)} ${ROW_Y['top+']} V${ROW_Y.h}" class="lead"/><rect x="${X(4) - 6}" y="${ROW_Y['top-'] + 6}" width="12" height="26" rx="5" fill="#d9c39a"/>`
        + `<rect x="${X(4) - 6}" y="${ROW_Y['top-'] + 11}" width="12" height="3" fill="#f0862a"/><rect x="${X(4) - 6}" y="${ROW_Y['top-'] + 16}" width="12" height="3" fill="#f0862a"/><rect x="${X(4) - 6}" y="${ROW_Y['top-'] + 21}" width="12" height="3" fill="#7b4a24"/>`
        + `<text x="${X(4) + 9}" y="${ROW_Y['top-'] + 22}" class="bbt lbl halo" style="text-anchor:start">330 Ω</text>`;
      // Black wire from j7 up to the − rail.
      p += `<path d="M${X(7)} ${ROW_Y.j} C${X(7) + 12} ${ROW_Y.j - 14} ${X(7) + 12} ${ROW_Y['top-'] + 14} ${X(7)} ${ROW_Y['top-']}" class="wire"/>`;
      if (sc === 'led') {
        // LED from g4 (+, long leg) to g7 (−), with the current path drawn on top.
        const cx = (X(4) + X(7)) / 2, y = ROW_Y.g;
        p += `<path d="M${X(4)} ${y} H${cx - 9} M${cx + 9} ${y} H${X(7)}" class="lead"/>`;
        p += `<circle cx="${cx}" cy="${y}" r="20" fill="url(#bbglow)" class="ledglow"/><circle cx="${cx}" cy="${y}" r="9" fill="#ff3b30" stroke="#ffb0a8"/>`;
        p += `<text x="${X(4)}" y="${y + 18}" class="bbt lbl">+</text><text x="${X(7)}" y="${y + 18}" class="bbt lbl">−</text>`;
        return p + `<path d="M${X(4)} ${ROW_Y['top+']} V${ROW_Y.g} H${X(7)} V${ROW_Y['top-']}" class="flow"/>`;
      }
      // Spot the mistake: the LED sits wherever its legs were moved to.
      const { plus, minus } = s.fix.legs, ok = judge().ok;
      const [px, py, mx, my] = [X(plus[1]), ROW_Y[plus[0]], X(minus[1]), ROW_Y[minus[0]]];
      const near = Math.hypot(px - mx, py - my) < 45, cx = (px + mx) / 2 + (near ? 15 : 0), cy = (py + my) / 2;
      p += `<path d="M${px} ${py} L${cx} ${cy} L${mx} ${my}" class="lead"/>`;
      if (ok) {
        const back = isRail(minus[0]) ? '' : ` L${X(7)} ${ROW_Y.j} C${X(7) + 12} ${ROW_Y.j - 14} ${X(7) + 12} ${ROW_Y['top-'] + 14} ${X(7)} ${ROW_Y['top-']}`;
        p += `<path d="M${X(4)} ${ROW_Y['top+']} L${X(4)} ${py} L${px} ${py} L${cx} ${cy} L${mx} ${my}${back}" class="flow"/>`;
        p += `<circle cx="${cx}" cy="${cy}" r="20" fill="url(#bbglow)" class="ledglow"/>`;
      }
      p += `<circle cx="${cx}" cy="${cy}" r="9" fill="${ok ? '#ff3b30' : '#5a1d1a'}" stroke="${ok ? '#ffb0a8' : '#a5534c'}"/>`;
      for (const [k, x, y] of [['plus', px, py], ['minus', mx, my]]) {
        if (s.fix.pick === k) p += `<circle cx="${x}" cy="${y}" r="8" class="picked"/>`;
        p += `<text x="${x + (x > cx ? 11 : -11)}" y="${y + 4}" class="bbt lbl halo legtx">${k === 'plus' ? '+' : '−'}</text>`;
      }
      return p;
    }
    return '';
  }

  function svg() {
    const lit = s.tap ? netOf(s.tap) : new Set();
    const litHole = (h) => s.tap && lit.has(clipOf(h));
    let g = `<svg viewBox="0 0 ${W} ${H}" class="bbsvg" role="img" aria-label="A breadboard seen from above${s.xray ? ', with the metal clips inside showing through' : ''}">`;
    g += '<defs><radialGradient id="bbglow"><stop offset="0" stop-color="#ff3b30" stop-opacity=".85"/><stop offset="1" stop-color="#ff3b30" stop-opacity="0"/></radialGradient></defs>';
    g += `<g class="clips">${clipsSVG(s.tap ? lit : new Set())}</g>`;
    // The plastic body: solid from outside, see-through in X-ray.
    g += `<rect x="4" y="4" width="${W - 8}" height="${H - 8}" rx="10" class="plastic ${s.xray ? 'xr' : ''}"/>`;
    g += `<rect x="4" y="${ROW_Y.f + 9}" width="${W - 8}" height="${ROW_Y.e - ROW_Y.f - 18}" class="gap ${s.xray ? 'xr' : ''}"/>`;
    // Rail stripes, broken in the middle when the rails are split.
    const stripe = (y, col) => s.split
      ? `<path d="M${X(1) - 8} ${y} H${X(SPLIT) + 4} M${X(SPLIT + 1) - 4} ${y} H${X(COLS) + 8}" stroke="${col}" stroke-width="2.5"/>`
      : `<path d="M${X(1) - 8} ${y} H${X(COLS) + 8}" stroke="${col}" stroke-width="2.5"/>`;
    g += stripe(12, '#d8352a') + stripe(54, '#2f6fd6') + stripe(278, '#2f6fd6') + stripe(320, '#d8352a');
    g += `<text x="16" y="${ROW_Y['top+'] + 4}" class="bbt rl" style="fill:#d8352a">+</text><text x="16" y="${ROW_Y['top-'] + 4}" class="bbt rl" style="fill:#2f6fd6">−</text><text x="16" y="${ROW_Y['bot-'] + 4}" class="bbt rl" style="fill:#2f6fd6">−</text><text x="16" y="${ROW_Y['bot+'] + 4}" class="bbt rl" style="fill:#d8352a">+</text>`;
    if (s.split) g += `<text x="${(X(SPLIT) + X(SPLIT + 1)) / 2}" y="${ROW_Y['top+'] - 10}" class="bbt brk halo">break</text>`;
    for (const r of 'jihgfedcba') g += `<text x="16" y="${ROW_Y[r] + 4}" class="bbt rowl">${r}</text>`;
    for (const c of [1, 5, 10, 15, 20]) g += `<text x="${X(c)}" y="${ROW_Y.f + 20}" class="bbt coll">${c}</text>`;
    for (const h of allHoles()) {
      const [r, c] = h, x = X(c), y = ROW_Y[r];
      const on = litHole(h), me = s.tap && s.tap[0] === r && s.tap[1] === c;
      const q = s.quiz && s.quiz.h[0] === r && s.quiz.h[1] === c;
      g += `<g class="hole${on ? ' on' : ''}${me ? ' me' : ''}${q ? ' q' : ''}" data-r="${r}" data-c="${c}"><rect x="${x - 9}" y="${y - 9}" width="18" height="18" fill="transparent"/><rect x="${x - 3.5}" y="${y - 3.5}" width="7" height="7" rx="1" class="hd"/></g>`;
    }
    g += `<g class="parts">${partsSVG()}</g></svg>`;
    return g;
  }

  function explain() {
    if (s.quiz) {
      return `<b>Your turn.</b> Tap a hole that is connected to <b>${esc(name(s.quiz.h))}</b> (it has the pink ring). ${s.quiz.msg || ''}`;
    }
    if (s.scene === 'oops') {
      const f = s.fix;
      if (f.shown) return `<b>Here is one way to fix it.</b> Both legs were in column 4, where one metal clip joined them. Moving the − leg to column 7 gives them separate clips and reaches the black wire. ${judge().t} Press "Start over" to do it yourself.`;
      if (f.result?.ok) return `<b class="good">You fixed it: the LED is lit.</b> ${f.result.t}`;
      if (f.result?.busy) return `<span class="bad">That hole is taken.</span> ${f.result.t}`;
      if (f.result) return `<span class="bad">Still dark.</span> ${f.result.t}`;
      if (f.pick) return `<b>Moving the LED's ${LEG_NAME[f.pick]}.</b> Now tap the hole you want to move it to.`;
      if (!s.tap) return '<b>Why is this LED dark?</b> Tap holes to see what is joined. When you know, fix it: tap one of the LED\'s legs (+ or −), then tap the hole it should go in.';
    }
    if (!s.tap) {
      const hint = { empty: 'Tap any hole to see which other holes it is joined to.', chip: 'Tap one of the chip\'s pins. See how the gap gives every pin a row of its own.', led: 'Follow the glowing path: + rail, resistor, column 4, LED, column 7, black wire, − rail. Tap holes to check each joint.' }[s.scene];
      return hint;
    }
    const [r, c] = s.tap, lit = netOf(s.tap);
    const holesOn = allHoles().filter((h) => lit.has(clipOf(h)));
    let t;
    if (isRail(r)) {
      t = s.split
        ? `<b>${esc(name(s.tap))}.</b> This board's rails are split in the middle, so this clip only runs along the ${c <= SPLIT ? 'left' : 'right'} half. The other half is not connected unless you bridge the break with a wire.`
        : `<b>${esc(name(s.tap))}.</b> A power rail is one long clip, so every hole along this line is connected. That is why you plug the battery into the rails and feed everything from there.`;
    } else {
      const side = 'abcde'.includes(r) ? ['a', 'e', 'f', 'j'] : ['f', 'j', 'a', 'e'];
      t = `<b>Hole ${r}${c}.</b> Its metal clip runs down column ${c} from ${side[0]}${c} to ${side[1]}${c}: those 5 holes are all one connection. Holes ${side[2]}${c} to ${side[3]}${c} are on a different clip, across the center gap. Column ${c - 1 || c + 1} right next door is not connected either.`;
      if (s.scene === 'chip' && c >= 8 && c <= 11 && 'ef'.includes(r)) {
        const pin = r === 'e' ? c - 7 : 16 - c;
        t += ` This is pin ${pin} of the chip. Thanks to the gap, nothing else on the chip shares its clip.`;
      }
      if (s.scene === 'led' && c === 4 && !'abcde'.includes(r)) t += ' The resistor\'s bottom leg and the LED\'s + leg share this clip, so current flows from one into the other.';
    }
    if (lit.size > 1) t += ` A wire joins this clip to another one, so ${holesOn.length} holes in all light up: they are all the same point in the circuit.`;
    else t += ` ${holesOn.length} holes light up.`;
    return t;
  }

  function newQuiz(msg = '') {
    const pool = allHoles().filter((h) => !isRail(h[0]) || Math.random() < 0.15);
    s.quiz = { h: pool[Math.floor(Math.random() * pool.length)], msg };
    s.tap = null;
  }

  return {
    html: `<div class="bbbar">
        <div class="bseg" role="radiogroup" aria-label="View"><button type="button" role="radio" data-view="out" aria-checked="false">Outside</button><button type="button" role="radio" data-view="xray" aria-checked="true">X-ray: see the metal</button></div>
        <div class="bseg" role="radiogroup" aria-label="What is on the board">${Object.entries(SCENES).map(([k, v]) => `<button type="button" role="radio" data-sc="${k}" aria-checked="${k === s.scene}">${v.label}</button>`).join('')}</div>
        <label class="bbchk"><input type="checkbox" class="bbsplit"> Long board with split rails</label>
      </div>
      <div class="bbwrap"></div>
      <p class="bbinfo" aria-live="polite"></p>
      <div class="bbtns bbfix" hidden><button type="button" class="btn ghost" data-fix="plus">Move + leg</button><button type="button" class="btn ghost" data-fix="minus">Move − leg</button><button type="button" class="btn ghost" data-fix="show">Show me</button><button type="button" class="btn ghost" data-fix="reset">Start over</button></div>
      <div class="bbtns bbqrow"><button type="button" class="btn bbquiz">Quiz: find a connected hole</button><span class="bbscore muted"></span></div>`,
    mount(root) {
      const wrap = root.querySelector('.bbwrap'), info = root.querySelector('.bbinfo'), qb = root.querySelector('.bbquiz'), score = root.querySelector('.bbscore');
      const fixRow = root.querySelector('.bbfix');
      const draw = () => {
        wrap.innerHTML = svg(); info.innerHTML = explain();
        qb.textContent = s.quiz ? 'Stop the quiz' : 'Quiz: find a connected hole';
        const oops = s.scene === 'oops';
        fixRow.hidden = !oops; root.querySelector('.bbqrow').hidden = oops;
        fixRow.querySelectorAll('[data-fix]').forEach((b) => b.setAttribute('aria-pressed', s.fix.pick === b.dataset.fix));
        root.querySelector('[data-sc=oops]').textContent = SCENES.oops.label + (s.solved ? ' ✓' : '');
        score.textContent = s.score ? `${s.score} found` : '';
      };
      wrap.addEventListener('click', (e) => {
        const el = e.target.closest('.hole'); if (!el) return;
        const h = [el.dataset.r, +el.dataset.c];
        if (s.scene === 'oops') { tapFix(h); return draw(); }
        if (s.quiz) {
          const q = s.quiz.h;
          if (h[0] === q[0] && h[1] === q[1]) { s.quiz.msg = 'That is the hole itself. Pick a different one on the same clip.'; return draw(); }
          if (netOf(q).has(clipOf(h))) { s.score++; s.tap = h; s.quiz = null; draw(); info.innerHTML = `<b class="good">Yes.</b> ${esc(name(h))} is on the same clip as ${esc(name(q))}. ` + `<button type="button" class="btn ghost bbagain">Another one</button>`; root.querySelector('.bbagain').addEventListener('click', () => { newQuiz(); draw(); }); return; }
          s.quiz.msg = `<span class="bad">Not that one.</span> ${esc(name(h))} is on a different clip. ${s.xray ? 'Look at the metal under the ringed hole.' : 'Switch on X-ray and look at the metal under the ringed hole.'}`;
          return draw();
        }
        s.tap = s.tap && s.tap[0] === h[0] && s.tap[1] === h[1] ? null : h; draw();
      });
      root.querySelectorAll('[data-view]').forEach((b) => b.addEventListener('click', () => { s.xray = b.dataset.view === 'xray'; root.querySelectorAll('[data-view]').forEach((x) => x.setAttribute('aria-checked', x === b)); draw(); }));
      root.querySelectorAll('[data-sc]').forEach((b) => b.addEventListener('click', () => { s.scene = b.dataset.sc; s.tap = null; s.quiz = null; s.fix = newFix(); root.querySelectorAll('[data-sc]').forEach((x) => x.setAttribute('aria-checked', x === b)); draw(); }));
      root.querySelector('.bbsplit').addEventListener('change', (e) => { s.split = e.target.checked; if (s.fix.result) s.fix.result = judge(); draw(); });
      fixRow.addEventListener('click', (e) => {
        const k = e.target.dataset.fix; if (!k) return;
        if (k === 'reset') { s.fix = newFix(); s.tap = null; }
        else if (k === 'show') { s.fix = { ...newFix(), legs: { plus: ['i', 4], minus: ['g', 7] }, shown: true }; s.tap = null; }
        else { const on = s.fix.pick !== k; s.fix.pick = on ? k : null; s.fix.result = null; s.fix.shown = false; s.tap = on ? s.fix.legs[k] : null; }
        draw();
      });
      qb.addEventListener('click', () => { if (s.quiz) s.quiz = null; else newQuiz(); draw(); });
      draw();
      return {
        frame() {},
        state: () => ({ xray: s.xray, splitRails: s.split, scene: s.scene, tappedHole: s.tap && name(s.tap), testing: s.quiz && name(s.quiz.h), found: s.score, ...(s.scene === 'oops' ? { ledPlusLeg: name(s.fix.legs.plus), ledMinusLeg: name(s.fix.legs.minus), ledLit: judge().ok, tries: s.fix.tries } : {}), mistakeFixed: s.solved }),
      };
    },
  };
}
