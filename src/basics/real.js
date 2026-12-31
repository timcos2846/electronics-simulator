// The demos for "Getting real": a pocket multimeter with a fuse you can blow, and a solder joint seen from the side.
// The meter's numbers: a 9 V battery with 2 Ω inside, and 1 Ω in the meter on mA. The solder joint is a simplified
// heating model: it shows which way each mistake goes, not exact times.
import { slider, range, seg, bindSeg, readout } from './demos.js';

const T = (x, y, s, a = 'middle', c = '') => `<text x="${x}" y="${y}" text-anchor="${a}" class="${c}">${s}</text>`;

// ---------- the meter ----------
const JOBS = [['volts', 'Battery voltage'], ['amps', 'LED current'], ['ohms', 'Loose resistor']];

// What the meter shows and what the circuit does. `blow`: the fuse goes. `job`: which job this finishes.
export function measure({ jack, dial, at, fuse }) {
  if (at === 'off') return { lcd: dial === 'ohm' ? 'OL' : '0.00', led: true, say: dial === 'ohm' ? 'The probes are touching nothing. On ohms that shows OL: no path.' : 'The probes are touching nothing. Set the dial, then choose where they go.' };
  if (jack === '10A') {
    if (at === 'batt') return { lcd: '– – –', led: false, cls: 'bad', short: true, say: '<b class="bad">Short circuit!</b> The red lead is in the 10 A jack, so the meter is a plain wire across the battery, wherever the dial points. The battery is getting hot. Take the probes off. On wall power this can make the meter explode.' };
    if (at === 'line') return dial === 'mA' ? { lcd: '0.01 A', led: true, cls: 'warn', say: 'It works, but this jack is for large currents, so 10 mA is only the last digit. Move the red lead to VΩmA for a proper reading.' }
      : { lcd: '0.00', led: true, cls: 'warn', say: 'The LED lights, because the 10 A jack is a plain wire inside. But the dial is not set to current, so the display means nothing.' };
    return { lcd: dial === 'ohm' ? 'OL' : '0.00', led: true, cls: 'warn', say: 'The red lead is in the jack for large currents, so the meter cannot measure this part. Move it to VΩmA.' };
  }
  if (dial === 'V') {
    if (at === 'batt') return { lcd: '9.00 V', led: true, cls: 'good', job: 'volts', say: '<b class="good">9 V.</b> The probes sit across the battery, and the circuit carries on as if the meter were not there.' };
    if (at === 'line') return { lcd: '7.50 V', led: false, cls: 'warn', say: 'The LED went out. On volts the meter has about 10 MΩ inside, so almost no current gets through the gap. For current, turn the dial to mA.' };
    return { lcd: '0.00 V', led: true, cls: 'warn', say: 'Nothing is pushing current through the loose resistor, so there is no voltage across it. Which setting measures the resistor itself?' };
  }
  if (dial === 'mA') {
    if (at === 'batt') return fuse ? { lcd: '0.00', led: true, cls: 'bad', blow: true, say: '<b class="bad">Pop. The fuse has blown.</b> On mA the meter is almost a plain wire. 9 V ÷ (2 Ω in the battery + 1 Ω in the meter) = 3 A, and the fuse is made for 0.5 A. Now measure the LED\'s current, then the battery\'s voltage. What still works?' }
      : { lcd: '0.00', led: true, cls: 'bad', say: 'The fuse has already blown, so nothing flows. With a good fuse this would blow it again.' };
    if (at === 'line') return fuse ? { lcd: '10.3 mA', led: true, cls: 'good', job: 'amps', say: '<b class="good">10.3 mA.</b> The loop is open where the meter sits, so all of the LED\'s current runs through the meter.' }
      : { lcd: '0.00', led: false, cls: 'bad', say: '<b class="bad">0 mA, and the LED is dark.</b> The blown fuse is a break in the loop. This is how you spot it: the circuit works without the meter and dies with it.' };
    return { lcd: '0.00', led: true, cls: 'warn', say: 'No supply is connected to this resistor, so no current flows. Which setting measures the resistor itself?' };
  }
  if (at === 'loose') return { lcd: '0.99 kΩ', led: true, cls: 'good', job: 'ohms', say: '<b class="good">0.99 kΩ.</b> The label says 1 kΩ ±5 %, so this one is fine. The meter sends its own tiny current through the part to measure it.' };
  return { lcd: 'Err', led: at === 'batt', cls: 'bad', say: 'Ohms is only for parts with no power on them. The battery\'s voltage upsets the reading, and it can damage the meter.' };
}

export function meterDemo() {
  const s = { jack: 'V', dial: 'V', at: 'off', fuse: true, done: {} };
  return {
    html: `<div class="gr mtr"></div>
      <p class="bq">Dial</p>${seg('md', [['V', 'V (volts)'], ['mA', 'mA (current)'], ['ohm', 'Ω (ohms)']], 'V')}
      <p class="bq">Red lead</p>${seg('mj', [['V', 'VΩmA jack'], ['10A', '10 A jack']], 'V')}
      <p class="bq">Probes</p>${seg('mp', [['off', 'Off'], ['batt', 'Across the battery'], ['line', 'In line with the LED'], ['loose', 'Across the loose resistor']], 'off')}
      <p class="rsay" aria-live="polite"></p><div class="bbtns"><button type="button" class="btn ghost mfuse" hidden>Put in a new 0.5 A fuse</button></div><div class="brds"></div>`,
    mount(root) {
      const $ = (q) => root.querySelector(q);
      const draw = () => {
        let r = measure(s);
        const line = s.at === 'line', jx = s.jack === 'V' ? 416 : 340;
        const [red, blk] = { off: [[300, 236], [270, 236]], batt: [[40, 40], [40, 172]], line: [[118, 40], [172, 40]], loose: [[60, 222], [180, 222]] }[s.at];
        const lead = (x0, [x, y], c) => `<path class="${c}" d="M${x0} 196C${x0} 275 ${x + (s.at === 'batt' ? 60 : 14)} ${y === 172 ? 190 : Math.min(y + 170, 258)} ${x} ${y}"/><circle class="${c}d" cx="${x}" cy="${y}" r="6"/>`;
        const dial = { V: -50, mA: 0, ohm: 50 }[s.dial];
        $('.mtr').innerHTML = `<svg viewBox="0 0 450 262" role="img" aria-label="A 9 volt battery, a 680 ohm resistor and an LED in a loop, a loose resistor, and a multimeter showing ${r.lcd}. The LED is ${r.led ? 'lit' : 'dark'}.">
          <path class="w" d="M40 70V40H118M172 40H190M250 40H284V84M284 124V172H40V150"/>${line ? '' : '<path class="w" d="M118 40H172"/>'}
          <circle class="n" cx="118" cy="40" r="4"/><circle class="n" cx="172" cy="40" r="4"/>
          <rect class="bat${r.short ? ' hot' : ''}" x="18" y="70" width="44" height="80" rx="5"/><rect class="bat2" x="18" y="70" width="44" height="22" rx="5"/>${T(40, 122, '9 V', 'middle', 'nm')}${T(26, 62, '+', 'middle', 'nm')}${T(26, 168, '−', 'middle', 'nm')}
          <rect class="res" x="190" y="31" width="60" height="18" rx="7"/>${T(220, 24, '680 Ω')}
          ${r.led ? '<circle class="halo" cx="284" cy="104" r="34"/>' : ''}<circle class="led${r.led ? ' lit' : ''}" cx="284" cy="104" r="20"/>${T(254, 109, 'LED', 'end')}
          <path class="w" d="M60 222H180"/><rect class="res" x="90" y="213" width="60" height="18" rx="7"/>${T(120, s.at === 'loose' ? 206 : 248, 'loose, 1 kΩ')}
          <rect class="mb" x="326" y="22" width="112" height="190" rx="10"/><rect class="lcd" x="336" y="32" width="92" height="34" rx="4"/>${T(424, 56, r.lcd, 'end', 'lcdt')}
          <circle class="knob" cx="382" cy="124" r="26"/><path class="ptr" d="M382 124V102" transform="rotate(${dial} 382 124)"/>${T(348, 100, 'V', 'middle', s.dial === 'V' ? 'nm' : '')}${T(382, 90, 'mA', 'middle', s.dial === 'mA' ? 'nm' : '')}${T(418, 100, 'Ω', 'middle', s.dial === 'ohm' ? 'nm' : '')}
          ${T(340, 180, '10A', 'middle', 'sm')}${T(378, 180, 'COM', 'middle', 'sm')}${T(416, 180, 'VΩmA', 'middle', 'sm')}${[340, 378, 416].map((x) => `<circle class="jk" cx="${x}" cy="196" r="7"/>`).join('')}
          ${lead(378, blk, 'bl')}${lead(jx, red, 'rl')}</svg>`;
        if (r.job) s.done[r.job] = true;
        if (r.blow) s.fuse = false;
        $('.rsay').innerHTML = r.say; $('.mfuse').hidden = s.fuse;
        $('.brds').innerHTML = readout([...JOBS.map(([k, n]) => [n, s.done[k] ? '✓ measured' : 'to do', s.done[k] ? 'good' : '']), ['Meter fuse', s.fuse ? 'good' : 'blown', s.fuse ? 'good' : 'bad']]);
      };
      bindSeg(root, 'md', (v) => { s.dial = v; draw(); });
      bindSeg(root, 'mj', (v) => { s.jack = v; draw(); });
      bindSeg(root, 'mp', (v) => { s.at = v; draw(); });
      $('.mfuse').addEventListener('click', () => { s.fuse = true; s.at = 'off'; root.querySelectorAll('[data-mp]').forEach((x) => x.setAttribute('aria-checked', x.dataset.mp === 'off')); draw(); });
      draw();
      return { frame() {}, state: () => ({ dial: s.dial, redLeadIn: s.jack === 'V' ? 'VΩmA' : '10 A', probes: s.at, display: measure(s).lcd, fuseGood: s.fuse }) };
    },
  };
}

// ---------- the solder joint ----------
const MELT = 361, WET = MELT + 50; // °F, solder with lead. It melts at 361 and flows well a little above that.
// Temperatures in °F, time in seconds. Returns the kind of joint and how hot the leg and the pad got.
export function joint({ iron, secs, heat, tinned, amount }) {
  const reach = (k) => Math.round(70 + (iron - 70) * (tinned ? 0.9 : 0.45) * k * (1 - Math.exp(-secs)));
  const leg = heat === 'tip' ? 90 : reach(1), pad = heat === 'both' ? reach(1) : heat === 'leg' ? Math.min(reach(0.4), 250) : 85;
  const kind = heat !== 'tip' && tinned && (iron - 500) * secs >= 1050 ? 'lifted' : pad < WET ? (leg >= WET ? 'legonly' : 'cold') : amount === 'little' ? 'little' : amount === 'lot' ? 'much' : 'good';
  return { kind, leg, pad };
}

const SHAPE = {
  good: '<path class="so" d="M178 104Q212 98 214 58H226Q228 98 262 104Z"/>',
  cold: '<path class="so dull" d="M192 101C184 88 190 70 206 66C214 60 232 62 238 70C252 78 254 92 246 101C230 106 206 105 192 101Z"/>',
  legonly: '<path class="so" d="M214 40C204 52 202 74 214 84H226C238 74 236 52 226 40Z"/>',
  little: '<path class="so" d="M178 104Q190 101 198 104ZM242 104Q250 101 262 104Z"/>',
  much: '<path class="so" d="M181 104C172 66 184 30 220 30S268 66 259 104Z"/>',
  lifted: '<path class="so" d="M178 104Q212 98 214 58H226Q228 96 262 88Z"/>',
  bridge: '<path class="so" d="M178 104Q212 98 214 58H226Q232 78 270 82T314 58H326Q328 98 362 104Z"/>',
  wired: '<path class="so" d="M178 104Q212 98 214 58H226Q228 96 262 88Z"/><path class="jw" d="M226 62C250 20 360 30 392 100"/>',
};
const NAME = { good: 'A good joint', cold: 'A cold joint', legonly: 'Stuck to the leg only', little: 'Too little solder', much: 'Too much solder', lifted: 'The pad has lifted', bridge: 'A solder bridge' };
const pads = (x, up) => `<rect class="cu" x="${x - 44}" y="104" width="31" height="6"/><rect class="cu" x="${x + 13}" y="104" width="${31 + (x > 300 ? 30 : 0)}" height="6"${up ? ` transform="rotate(-18 ${x + 13} 110)"` : ''}/>`;
const jointSvg = (kind, iron) => {
  const up = kind === 'lifted' || kind === 'wired', two = kind === 'bridge' || kind === 'much' || kind === 'wired';
  return `<svg viewBox="110 0 320 172" role="img" aria-label="${kind === 'wired' ? 'A lifted pad, repaired with a wire' : NAME[kind]}, seen from the side">
    <rect class="pcb" x="110" y="110" width="320" height="30"/>${up ? '<ellipse class="burn" cx="246" cy="116" rx="34" ry="8"/>' : ''}${pads(220, up)}${pads(320, false)}
    ${[220, 320].map((x) => `<rect class="hole" x="${x - 13}" y="110" width="26" height="30"/><rect class="leg" x="${x - 6}" y="24" width="12" height="136" rx="2"/>`).join('')}
    ${kind === 'bridge' ? '' : '<path class="so" d="M278 104Q312 98 314 58H326Q328 98 362 104Z"/>'}${SHAPE[kind]}
    ${iron || ''}${T(116, 130, 'board', 'start')}${T(116, 98, 'copper pad', 'start')}${T(212, 18, 'leg', 'end')}</svg>`;
};

const SAY = {
  good: '<b class="good">A good joint.</b> The pad and the leg were both hot, so the solder ran over the pad and climbed the leg. It made a smooth cone.',
  legonly: '<b class="bad">It sticks to the leg, not to the pad.</b> The pad stayed too cool, so the solder will not join it. Touch both with the tip at once.',
  little: '<b class="bad">Too little solder.</b> There is a gap around the leg. It may work today and crack next month. Heat it again and feed in a bit more.',
  much: '<b class="bad">Too much solder.</b> You can no longer see whether it sticks to the pad underneath, and it is close to the next joint. Aim for a small cone.',
  lifted: '<b class="bad">Too much heat for too long.</b> The glue under the copper has let go, and the pad has lifted off the board. Use less heat or less time.',
};
const FIXES = [['flux', 'Add flux and reheat'], ['add', 'Reheat and add solder'], ['wick', 'Take some away with wick'], ['wire', 'Solder in a short wire'], ['none', 'Leave it alone']];
const BAD = {
  cold: { fix: 'flux', to: 'good', why: 'The solder was there, but the metal was too cold. Flux cleans it, heat makes it flow, and the ball turns into a cone.', no: 'There is enough solder here. It sits in a dull ball, because it never ran over the pad.' },
  little: { fix: 'add', to: 'good', why: 'The joint only needed enough solder to close the gap around the leg.', no: 'Look around the leg. What is missing?' },
  much: { fix: 'wick', to: 'good', why: 'The copper braid soaks up the extra, and now you can see that the solder really does reach the pad.', no: 'You cannot see the pad or the leg any more. What is in the way?' },
  bridge: { fix: 'wick', to: 'good', why: 'With the extra solder gone, the two pads are separate again. Check with the beep setting: they should not beep.', no: 'Follow the solder from one leg to the other. These two should not be joined.' },
  lifted: { fix: 'wire', to: 'wired', why: 'More heat cannot glue the pad back down. A short wire from the leg to the next point on that track does the pad\'s job.', no: 'The solder is fine. The copper itself has come off the board, and more heat makes that worse.' },
  good: { fix: 'none', to: 'good', why: 'A smooth cone that covers the pad. Every extra second of heat only risks lifting the pad.', no: 'Look again: it is a smooth cone, the pad is covered and nothing touches the next joint.' },
};

export function solderDemo() {
  const Ti = slider('Iron temperature', range(450, 850, 50), 4, (v) => `${v} °F (${Math.round((v - 32) / 1.8)} °C)`);
  const Ts = slider('Time on the joint', range(1, 8, 1), 2, (v) => `${v} s`);
  const s = { mode: 'make', heat: 'both', amount: 'right', tinned: true, bad: 'cold', fixed: false, n: 0, right: 0, tries: 0 };
  const order = ['cold', 'bridge', 'little', 'good', 'much', 'lifted'];
  return {
    html: `${seg('sm', [['make', 'Make a joint'], ['fix', 'Fix a bad joint']], 'make')}<div class="gr sld"></div><p class="rsay" aria-live="polite"></p>
      <div class="smake">${Ti.html}${Ts.html}<p class="bq">Where the iron goes</p>${seg('sh', [['both', 'Pad and leg together'], ['leg', 'Leg only'], ['tip', 'Melt it on the tip, dab it on']], 'both')}
        <p class="bq">Solder</p>${seg('sa', [['little', 'A touch'], ['right', 'Enough for a cone'], ['lot', 'A lot']], 'right')}<label class="check"><input type="checkbox" class="stin" checked> Tip is clean and tinned</label><div class="brds"></div></div>
      <div class="sfix" hidden><p class="bq">What do you do with this joint?</p><div class="opts">${FIXES.map(([k, n]) => `<button type="button" class="opt" data-fix="${k}">${n}</button>`).join('')}</div><div class="bbtns"><button type="button" class="btn snext" hidden>Next joint →</button></div></div>`,
    mount(root) {
      const $ = (q) => root.querySelector(q);
      const cfg = () => ({ iron: Ti.value, secs: Ts.value, heat: s.heat, tinned: s.tinned, amount: s.amount });
      const why = (c) => (c.heat === 'tip' ? 'The solder melted on the tip, but the pad and leg are cold, so it froze as soon as it touched them. Its flux burned away on the tip too.'
        : !c.tinned ? 'A black tip hardly passes on any heat, however hot the iron is. Clean it and tin it.'
        : c.iron < 550 ? 'The iron is too cool to get the pad hot in this time.' : 'The iron was not there long enough to heat the pad.');
      const draw = () => {
        $('.smake').hidden = s.mode !== 'make'; $('.sfix').hidden = s.mode !== 'fix';
        if (s.mode === 'make') {
          const c = cfg(), r = joint(c), tip = c.tinned ? 'tip' : 'tip black';
          const at = c.heat === 'both' ? 'M198 100L150 40L162 32L208 94Z' : 'M212 78L150 26L160 16L214 68Z';
          $('.sld').innerHTML = jointSvg(r.kind, c.heat === 'tip' ? '' : `<path class="${tip}" d="${at}"/>`);
          $('.rsay').innerHTML = r.kind === 'cold' ? `<b class="bad">A cold joint.</b> ${why(c)}` : SAY[r.kind];
          const t = (v) => [`${v} °F`, v >= WET ? 'good' : 'bad'];
          $('.brds').innerHTML = readout([['Leg reached', ...t(r.leg)], ['Pad reached', ...t(r.pad)], ['Needed for good flow', `about ${WET} °F`]]);
        } else {
          const b = BAD[s.bad];
          $('.sld').innerHTML = jointSvg(s.fixed ? b.to : s.bad);
          if (!s.fixed) $('.rsay').textContent = s.n ? `${s.right} of ${s.n} right on the first try.` : 'Read the joint, then choose the repair.';
          $('.snext').hidden = !s.fixed;
        }
      };
      bindSeg(root, 'sm', (v) => { s.mode = v; draw(); });
      bindSeg(root, 'sh', (v) => { s.heat = v; draw(); });
      bindSeg(root, 'sa', (v) => { s.amount = v; draw(); });
      $('.stin').addEventListener('change', (e) => { s.tinned = e.target.checked; draw(); });
      Ti.bind(root, draw); Ts.bind(root, draw);
      const marks = () => root.querySelectorAll('[data-fix]').forEach((x) => x.classList.remove('right', 'wrong'));
      $('.sfix .opts').addEventListener('click', (e) => {
        const o = e.target.closest('[data-fix]'); if (!o || s.fixed) return;
        const b = BAD[s.bad]; marks();
        if (o.dataset.fix !== b.fix) { s.tries++; o.classList.add('wrong'); $('.rsay').innerHTML = `<b class="bad">Not that one.</b> ${b.no}`; return; }
        o.classList.add('right'); s.fixed = true; s.n++; if (!s.tries) s.right++;
        draw(); $('.rsay').innerHTML = `<b class="good">${s.bad === 'good' ? 'Right, a good joint' : 'Repaired'}.</b> ${b.why}`;
      });
      $('.snext').addEventListener('click', () => { s.bad = order[(order.indexOf(s.bad) + 1) % order.length]; s.fixed = false; s.tries = 0; marks(); draw(); root.querySelector('[data-fix]').focus({ preventScroll: true }); });
      draw();
      return { frame() {}, state: () => (s.mode === 'make' ? { ...cfg(), result: joint(cfg()).kind } : { repairing: NAME[s.bad], fixed: s.fixed }) };
    },
  };
}
