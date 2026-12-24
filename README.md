# Electronics simulator: step 1 prototype

A browser 3D breadboard running a 555 blinker on ngspice (compiled to WebAssembly via
`eecircuit-engine`), plus a 12AX7 tube stage solved by the same engine.

- `npm install`, then `npm run dev` to work on it, `npm run build` for `dist/`.
- `src/sim/models.js`: LED, Koren 12AX7 and behavioural NE555 models (plain ngspice syntax).
- `src/sim/circuits.js`: netlist builders. `src/sim/engine.js`: engine wrapper.
- `src/scene/breadboard.js`: Three.js board and parts. `src/main.js`: wiring, playback, UI.

How playback works: each change re-solves a transient run (~50–150 ms), then the
steady-state part of the waveform is replayed in real time to drive the LED and probes.

## Start menu and sandbox

The page opens on a menu: Learn or Sandbox, each with a breadboard/IC track and a tube track
. `?go=sandbox-ic`, `?go=learn-ic` or `?go=learn-tube` skips the menu.

- `src/sandbox/board.js`: the hand-built board (placement rules, undo, board checks, run length).
- `src/sandbox/editor3d.js`: hover marker, connected-strip highlight, ghost parts, selection box.
- Sandbox netlists tie every node to ground through 1 GΩ so half-built circuits still solve,
  and put a 0 V source in series with each LED to read its current.

## Meet the parts (component basics)

`src/basics/`: the "Start here" entry on the Learn menu. One page per topic (voltage, current,
E = I × R, series and parallel, power, AC and DC, resistor, capacitor, inductor, transformer, diode,
LED, BJT, MOSFET, ICs, triode). Each has the real part beside its symbol, an everyday picture, a live
demo, the key formula, where it shows up, a two-question check. The footer always leads to the next topic; the last page leads into lesson 1 (LED).
Text lives in `content.js`; demos in `demos.js` use the textbook equations (and the same Koren
12AX7 model) so sliders respond instantly. `#basics-<id>` or `?go=basics&topic=<id>` opens a page.

## How circuits work (the building blocks)

`src/circuits/`: the track after "Meet the parts". 26 circuits in 8 groups, from one lamp loop to a
whole phone: dividers and sensors, power supplies, switches, timers, amplifiers, logic, memory, ADC.
Each page has the job it does, a schematic, a step-by-step walk through the circuit, a live demo, a
deeper section, the key formula and a short check. The last page leads into the 555 lesson.

- `content.js`: the text. `schematics.js`: SVG schematics (built on `../radio/draw.js`).
  `demos.js`: demos from textbook equations, not ngspice, so sliders respond instantly.
- `src/basics/view.js` exports `createReader`, the page reader both tracks share.
- `#circuits-<id>` or `?go=circuits&topic=<id>` opens a page.

## Tube sandbox

`?go=sandbox-tube`. A blank turret board: B+ bus, two free rows (A, B), ground bus, input and
output jacks and the lugs of one 12AX7 socket. Learners place wires, resistors, film caps and
electrolytics between any points (turrets take many leads).

- `src/tubesandbox/model.js`: points, board, netlists (hot and cold operating points, a 6 V sine
  for the audio transfer curve, a 10 mV sine for small-signal gain) and teaching checks.
- `src/tubesandbox/scene.js`: the chassis and parts in 3D.
- Edits are refused while B+ is above 30 V: switch off and use the discharge tool first.

## Lesson design

Lessons follow the revised Bloom's taxonomy. `docs/lesson-process.md` has the process, and
`npm run bloom` maps every question to a level and fails on new gaps.

`src/practice/` holds the practice sets shown at the end of a page, one question at a time. A question
counts as solid when it is right on the first try; missed ones come back. Progress is saved in the browser.
