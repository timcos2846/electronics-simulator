// "How circuits work": the building-block circuits, one page each, in the
// same reader as "Meet the parts".
import { createReader } from '../basics/view.js';
import { GROUPS, TOPICS } from './content.js';
import { schematicHTML } from './schematics.js';
import { OSC_FIG } from './osc-figures.js';
import { makeDemo } from './demos.js';
import './circuits.css';

export const createCircuits = (hooks) => createReader({
  id: 'circuits', name: 'How circuits work', groups: GROUPS, topics: TOPICS,
  more: Object.fromEntries(TOPICS.map((t) => [t.id, t.deep])), figureHTML: (key) => schematicHTML(key, OSC_FIG), makeDemo,
  finish: { label: 'You know the building blocks. Build a 555 blinker on the breadboard →', go: { go: 'lesson', id: '555' } },
  tutor: 'Building-block circuits page: the student is learning how one common circuit works. Explain plainly, refer to the parts by the names in the schematic, and use an everyday comparison when it helps. Answering their question directly is fine here.',
}, hooks);
