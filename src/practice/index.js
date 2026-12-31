// The practice question sets, by track and page.
import foundations from './foundations.js';
import passive from './passive.js';
import semis from './semis.js';
import relay from './relay.js';
import tubeBreadboard from './tube-breadboard.js';
import real from './real.js';
import firstCircuits from './first-circuits.js';
import power from './power.js';
import timingAmps from './timing-amps.js';
import oscillators from './oscillators.js';
import logic from './logic.js';
import bench from './bench.js';
import radio from './radio.js';
import projects from './projects.js';

export const PRACTICE = { basics: { ...foundations, ...passive, ...semis, ...relay, ...tubeBreadboard, ...real }, circuits: { ...firstCircuits, ...power, ...timingAmps, ...oscillators, ...logic }, bench, radio, projects };
