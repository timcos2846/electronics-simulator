// "Your board": a circuit board with an empty spot for each part in the track.
// Finishing a part's page fills its spot. With every spot filled the learner
// switches it on, and each part does its job in turn. The traces show which part
// feeds which, not every wire.
import { click } from './relay.js';

const CX = [62, 180, 298], CY = [58, 164, 270, 376];
// Spots in the order they come alive. `job` is what the part does on this board.
export const SPOTS = [
  { id: 'transformer', name: 'Transformer', at: [0, 0], job: 'Steps the 120 V from the wall down to 9 V AC.' },
  { id: 'diode', name: 'Diode', at: [1, 0], job: 'Lets only the forward half of each AC wave through.' },
  { id: 'capacitor', name: 'Capacitor', at: [2, 0], job: 'Fills the gaps between the bumps. That makes about 12 V DC.' },
  { id: 'inductor', name: 'Inductor', at: [2, 1], job: 'Smooths out the ripple that is left.' },
  { id: 'resistor', name: 'Resistor', at: [1, 1], job: 'Holds the LED\'s current down to a safe 10 mA.' },
  { id: 'led', name: 'LED', at: [0, 1], job: 'Glows to show that the 12 V supply is up.' },
  { id: 'ic', name: 'Chip', at: [0, 2], job: 'A 555 timer. Its output goes on and off once a second.' },
  { id: 'bjt', name: 'Transistor', at: [0, 3], job: 'A trickle from the timer into its base switches the small lamp.' },
  { id: 'mosfet', name: 'MOSFET', at: [1, 2], job: 'The timer\'s voltage on its gate switches the relay\'s coil.' },
  { id: 'relay', name: 'Relay', at: [2, 2], job: 'Clicks with each pulse. Its contacts switch the big lamp, which is on a circuit of its own.' },
  { id: 'tube', name: 'Tube', at: [2, 3], job: 'Its heater glows on 12 V. To amplify, its plate would need a much higher voltage.' },
];
const IDX = Object.fromEntries(SPOTS.map((s, i) => [s.id, i]));

// Traces: [path, the part that must be live to light it, blinks with the timer?, class]
const TRACES = [
  ['M4 58H12', 'transformer'], ['M112 58H130', 'transformer'], ['M230 58H248', 'diode'], ['M298 98V124', 'capacitor'],
  ['M248 164H230', 'inductor'], ['M130 164H112', 'resistor'], ['M298 204V217H62V230M298 217V230M298 217H354V376H348', 'inductor'],
  ['M112 270H130', 'ic', 1], ['M62 310V336', 'ic', 1], ['M230 270H248', 'mosfet', 1], ['M112 376H130', 'bjt', 1], ['M298 310V323H192V336', 'relay', 1, 'sep'],
];

const lead = (d) => `<path d="${d}" stroke="#b9c0c4" stroke-width="2.5" fill="none"/>`;
const ART = {
  transformer: '<rect x="-34" y="-28" width="68" height="48" fill="#6b6f73"/><rect x="-20" y="-16" width="40" height="24" fill="#10201a"/><rect x="-30" y="-20" width="16" height="32" rx="2" fill="#b8692d"/><rect x="14" y="-20" width="16" height="32" rx="2" fill="#b8692d"/>',
  diode: lead('M-42 -4H42') + '<rect x="-22" y="-14" width="44" height="20" rx="3" fill="#1c1c1c"/><rect x="11" y="-14" width="6" height="20" fill="#d5d5d5"/>',
  capacitor: '<rect x="-15" y="-32" width="30" height="50" rx="5" fill="#2b4e8c"/><rect x="6" y="-32" width="9" height="50" fill="#cfd8e6"/>' + lead('M-7 18V24M7 18V24'),
  inductor: lead('M-42 -4H42') + '<rect x="-28" y="-11" width="56" height="14" rx="3" fill="#3b3b3b"/>' + Array.from({ length: 7 }, (_, i) => `<ellipse cx="${-23 + i * 7.7}" cy="-4" rx="3" ry="13" fill="none" stroke="#c87533" stroke-width="3"/>`).join(''),
  resistor: lead('M-42 -4H42') + '<rect x="-27" y="-14" width="54" height="20" rx="8" fill="#d9c39a"/><path d="M-15 -14V6" stroke="#7b4a24" stroke-width="5"/><path d="M-6 -14V6" stroke="#111" stroke-width="5"/><path d="M3 -14V6" stroke="#d8352a" stroke-width="5"/><path d="M17 -14V6" stroke="#d4af37" stroke-width="4"/>',
  led: '<circle class="glow" cy="-8" r="34" fill="#ff4b3f"/>' + lead('M-6 10V24M6 10V20') + '<path class="lens" d="M-14 10V-12a14 14 0 0 1 28 0V10Z"/><rect x="-17" y="7" width="34" height="5" rx="2" fill="#a02a25"/>',
  ic: lead('M-21 -24V-14M-7 -24V-14M7 -24V-14M21 -24V-14M-21 8V18M-7 8V18M7 8V18M21 8V18') + '<rect x="-31" y="-18" width="62" height="30" rx="2" fill="#1c1c1c"/><circle cx="-25" cy="6" r="2" fill="#666"/><text y="1" class="chipt">555</text>',
  bjt: lead('M-9 2V24M0 2V24M9 2V24') + '<path d="M-20 -26H20V-2a20 7 0 0 1 -40 0Z" fill="#1c1c1c"/>',
  mosfet: lead('M-9 8V24M0 8V24M9 8V24') + '<rect x="-20" y="-34" width="40" height="17" fill="#b9c0c4"/><circle cy="-26" r="4" fill="#10201a"/><rect x="-20" y="-20" width="40" height="30" fill="#1c1c1c"/>',
  relay: '<rect x="-38" y="-30" width="76" height="50" rx="4" fill="#9fd0e6" fill-opacity=".18" stroke="#8fb9cc"/><rect x="-24" y="-8" width="26" height="22" fill="#b8692d"/><rect x="-14" y="-14" width="6" height="32" fill="#8b8f93"/><g class="parm"><path d="M-32 -16H28" stroke="#d5dadd" stroke-width="4"/></g><path d="M30 -4H22V-9" stroke="#ffb347" stroke-width="3" fill="none"/><circle cx="-32" cy="-16" r="3" fill="#777"/>',
  tube: '<circle class="glow" cy="-6" r="32" fill="#ff8a2b"/><path d="M-17 20V-18a17 15 0 0 1 34 0V20Z" fill="rgba(180,210,230,.16)" stroke="#9fb6c4" stroke-width="1.5"/><rect x="-9" y="-16" width="18" height="28" fill="#6c6f72"/><path class="heat" d="M-4 9V-11L0 -14L4 -11V9"/><rect x="-21" y="18" width="42" height="6" rx="2" fill="#2a2a2a"/>',
};
const bulb = (x, y, r, c) => `<g class="lamp ${c}" transform="translate(${x} ${y})"><circle class="glow" r="${r * 2.1}" fill="#ffd77a"/><circle class="glass" r="${r}"/><path d="M${-r * 0.4} ${r * 0.5}q${r * 0.4} ${-r * 1.4} ${r * 0.8} 0" stroke="#a86b00" stroke-width="1.8" fill="none"/><rect x="${-r * 0.5}" y="${r - 1}" width="${r}" height="${r * 0.55}" fill="#9aa1a7"/></g>`;

// prog: which topics are done. openTopic(id) goes to a page. here: the page the board is shown on.
export function mountBoard(host, { prog, openTopic, here }) {
  let live = -1, timer = 0, beat = false, note = null;
  const still = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const has = (id) => !!prog[id];
  const count = () => SPOTS.filter((s) => has(s.id)).length;
  const full = () => count() === SPOTS.length;

  host.innerHTML = `<p class="pbn"></p><div class="pbw"><svg viewBox="0 0 360 430" class="pb" role="group" aria-label="Your board">
    <rect x="1" y="1" width="358" height="428" rx="12" class="pcb"/>${[[9, 9], [351, 9], [9, 421], [351, 421]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="4" class="screw"/>`).join('')}
    ${TRACES.map(([d, , , c]) => `<path class="tr ${c || ''}" d="${d}"/>`).join('')}
    ${SPOTS.map((s) => `<g class="spot" data-s="${s.id}" role="button" tabindex="0" transform="translate(${CX[s.at[0]]} ${CY[s.at[1]]})"><rect x="-50" y="-40" width="100" height="80" rx="7" class="pad"/><g class="art">${ART[s.id]}</g><text y="35">${s.name}</text></g>`).join('')}
    <g transform="translate(180 376)">${bulb(-26, -8, 9, 'small')}${bulb(16, -8, 15, 'big')}<text y="35">Lamps</text></g></svg></div>
    <p class="pbinfo" aria-live="polite"></p>
    <div class="bbtns"><button type="button" class="btn pbgo"></button><label class="check"><input type="checkbox" class="pbsnd"> Hear the relay</label></div>`;
  const $ = (q) => host.querySelector(q), svg = $('svg');
  const spotEl = (id) => svg.querySelector(`[data-s="${id}"]`);

  function paint() {
    const n = count(), pulse = (i) => live >= i && (still || beat || live === i);
    $('.pbn').textContent = full() ? `All ${n} spots are filled.` : `${n} of ${SPOTS.length} spots filled. Finish a part's "Check yourself" questions to put it on the board.`;
    for (const [i, s] of SPOTS.entries()) {
      const el = spotEl(s.id), on = has(s.id);
      el.classList.toggle('in', on); el.classList.toggle('here', s.id === here && !on);
      el.classList.toggle('live', ['relay'].includes(s.id) ? pulse(i) : live >= i);
      el.classList.toggle('now', note === s.id);
      el.setAttribute('aria-label', `${s.name}: ${on ? 'on the board' : 'empty spot'}`);
    }
    svg.querySelectorAll('.tr').forEach((p, k) => { const i = IDX[TRACES[k][1]]; p.classList.toggle('live', TRACES[k][2] ? pulse(i) : live >= i); });
    $('.small').classList.toggle('live', pulse(IDX.bjt)); $('.big').classList.toggle('live', pulse(IDX.relay));
    const go = $('.pbgo'); go.disabled = !full();
    go.textContent = !full() ? 'Switch it on' : live < 0 ? 'Switch it on' : live < SPOTS.length - 1 ? 'Skip to the end' : 'Switch it off';
    $('.pbsnd').parentElement.hidden = !full();
  }
  const say = (html) => { $('.pbinfo').innerHTML = html; };
  function info(id) {
    const s = SPOTS[IDX[id]]; note = id;
    if (has(id)) say(`<b>${s.name}.</b> ${s.job}`);
    else if (id === here) say(`<b>${s.name}.</b> This spot fills when you get every "Check yourself" question on this page right.`);
    else { say(`<b>${s.name}.</b> This spot is empty. <button type="button" class="btn ghost pbopen">Go to its page</button>`); $('.pbopen').addEventListener('click', () => openTopic(id)); }
  }
  function idle() {
    note = null;
    const missing = SPOTS.filter((s) => !has(s.id));
    say(full() ? 'Your board is complete. Switch it on and watch each part do its job.' : missing.length <= 3 ? `Still to come: ${missing.map((s) => s.name.toLowerCase().replace('led', 'LED').replace('mosfet', 'MOSFET')).join(', ')}. Tap a spot to go to its page.` : 'Tap a spot to see what goes there.');
  }
  const stop = () => { clearInterval(timer); timer = 0; live = -1; beat = false; };
  const done = () => { live = SPOTS.length - 1; note = null; say('<b class="good">It all works.</b> Eleven parts, and you know what each one is doing. Tap any part to see its job.'); };
  let ticks = 0;
  function tick() {
    if (!host.isConnected || !host.offsetParent) { stop(); if (host.isConnected) { idle(); paint(); } return; }
    ticks++;
    if (live < SPOTS.length - 1) { if (ticks % 5 === 0) { live++; info(SPOTS[live].id); if (live === IDX.relay && $('.pbsnd').checked) click(); beat = true; } }
    else if (ticks % 5 === 0 && note === SPOTS[live].id) done();
    if (!still && live >= IDX.ic) { beat = !beat; if (live > IDX.relay && $('.pbsnd').checked) click(); }
    paint();
  }
  $('.pbgo').addEventListener('click', () => {
    if (live < 0) { live = 0; ticks = 0; info(SPOTS[0].id); timer = setInterval(tick, 500); } // each part gets 2.5 s, and the lamps blink at 1 Hz
    else if (live < SPOTS.length - 1) done();
    else { stop(); idle(); }
    paint();
  });
  const tap = (e) => { const g = e.target.closest('.spot'); if (!g) return; if (live >= 0 && live < SPOTS.length - 1) done(); info(g.dataset.s); paint(); };
  svg.addEventListener('click', tap);
  svg.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tap(e); } });

  if (here && IDX[here] !== undefined) info(here); else idle();
  paint();
  return {
    // The page's part was just earned: drop it in.
    fill(id) {
      const s = SPOTS[IDX[id]]; if (!s) return;
      spotEl(id).classList.add('drop'); note = null;
      say(`<b class="good">${s.name} installed.</b> On your board: ${s.job[0].toLowerCase() + s.job.slice(1)}${full() ? ' <b>That was the last spot. Switch it on!</b>' : ''}`);
      paint();
    },
  };
}
export const boardCount = (prog) => `${SPOTS.filter((s) => prog[s.id]).length} of ${SPOTS.length}`;
export const onBoard = (id) => id in IDX;
