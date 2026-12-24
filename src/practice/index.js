// The practice question sets, by track and page.
import foundations from './foundations.js';
import passive from './passive.js';
import firstCircuits from './first-circuits.js';

export const PRACTICE = { basics: { ...foundations, ...passive }, circuits: { ...firstCircuits } };
