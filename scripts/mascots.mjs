// Draws the mascot's ranks from public/mascot.svg, the Rookie. Run after changing that drawing:
//   node scripts/mascots.mjs
// Apprentice adds a tool belt, Journeyman a meter, and Master a gold cap.
import { readFileSync, writeFileSync } from 'node:fs';
const at = (f) => new URL(`../public/${f}`, import.meta.url);
const base = readFileSync(at('mascot.svg'), 'utf8');
const swap = (s, a, b) => { if (!s.includes(a)) throw new Error(`mascot.svg no longer contains ${a}`); return s.replace(a, b); };

const belt = `<!-- tool belt -->
<path d="M42 172h124v20H42z" fill="#7a4a22"/><path d="M42 172h124v5H42z" fill="#94602f"/>
<rect x="93" y="169" width="24" height="26" rx="4" fill="#ffd23f"/><rect x="99" y="175" width="12" height="14" rx="2" fill="#7a4a22"/>
<path d="M133 172v-20" stroke="#c9d3d6" stroke-width="5"/><rect x="127" y="150" width="12" height="24" rx="5" fill="#d8453a"/>
<path d="M147 176v-19" stroke="#1c3a34" stroke-width="8" stroke-linecap="round"/>
<path d="M122 178h36v22q0 8-8 8h-20q-8 0-8-8z" fill="#94602f" stroke="#5e3716" stroke-width="3"/><path d="M122 186h36" stroke="#5e3716" stroke-width="3"/>
`;
const meter = `<!-- multimeter -->
<path d="M28 236q-20 14-14-14M46 236q10 16 18 2" fill="none" stroke="#d8453a" stroke-width="4" stroke-linecap="round"/>
<rect x="14" y="186" width="46" height="54" rx="7" fill="#ffc22e" stroke="#7a5200" stroke-width="3"/><rect x="20" y="192" width="34" height="16" rx="3" fill="#a9b9a0"/>
<path d="M25 200h6m4 0h6m4 0h4" stroke="#1b2418" stroke-width="4"/><circle cx="37" cy="223" r="9" fill="#1c3a34"/><path d="M37 223l4-6" stroke="#fff" stroke-width="3" stroke-linecap="round"/>
<circle cx="37" cy="184" r="9" fill="#2fa58a"/>
`;
const gear = (s, art) => swap(s, '<!-- goggles and eyes -->', `${art}<!-- goggles and eyes -->`);
const label = (s, name, extra) => swap(s, 'The Spark Rookie: a small glowing LED in a cap and safety goggles', `The Spark Rookie as ${name}: a small glowing LED in a cap, safety goggles ${extra}`);

const apprentice = gear(base, belt), journeyman = gear(base, belt + meter);
let master = swap(journeyman, 'fill="#2fa58a"/><path d="M104 36v-1" stroke="#1f7d68"', 'fill="#ffd23f"/><path d="M104 36v-1" stroke="#c98a12"');
master = swap(master, 'fill="#1f7d68" stroke="#1f7d68"', 'fill="#c98a12" stroke="#c98a12"');
master = swap(master, 'l18-22h-10z" fill="#ffd23f"'.replace('l18-22', ' 18-22'), ' 18-22h-10z" fill="#1c3a34"');
writeFileSync(at('mascot-apprentice.svg'), label(apprentice, 'an Apprentice', 'and a tool belt'));
writeFileSync(at('mascot-journeyman.svg'), label(journeyman, 'a Journeyman', 'and a tool belt, holding a multimeter'));
writeFileSync(at('mascot-master.svg'), label(master, 'a Master', 'and a tool belt, holding a multimeter. The cap is gold'));
