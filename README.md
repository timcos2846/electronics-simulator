# Spark Rookie

An electronics teacher in the browser, from tubes to silicon. It has reading tracks with live demos,
3D bench lessons with hidden faults to find, free-build sandboxes, and practice questions. The
benches run on ngspice (compiled to WebAssembly via `eecircuit-engine`).

| Menu | What is there |
| --- | --- |
| Learn, breadboard and ICs | Meet the parts (20 pages), How circuits work (33 pages), LED, RC, 555, diode and transistor bench lessons |
| Learn, tubes | 12AX7 preamp bench, Tube radios (anatomy and restoration) |
| Sandbox | Five starter projects, a solderless breadboard, and a turret board for tube circuits |

- `npm install`, then `npm run dev` to work on it, `npm run build` for `dist/`.
- `src/sim/models.js`: LED, 1N4001, 2N3904, Koren 12AX7 and behavioral NE555 models (plain ngspice syntax).
- `src/sim/circuits.js`: netlist builders. `src/sim/engine.js`: engine wrapper.
- `src/scene/breadboard.js`: Three.js board and parts. `src/main.js`: wiring, playback, UI.

## Hosting it on a website

`npm run build` makes `dist/`, a folder of plain files with relative paths. It runs from the top of a
site or from any subfolder, on any static host with HTTPS. Upload everything in `dist/`. Opening
`index.html` straight from a disk does not work; it has to come from a web server.

On Cloudflare Pages: import this repository, build command `npm run build`, output directory `dist`.
Every push to the production branch then updates the site. `.nvmrc` sets the Node version for that build.

There is no server part. Progress is saved in each visitor's own browser. The menu's
"Save or load progress" page moves it to another device. The live AI tutor only exists
inside Claude, so on a website visitors get the built-in hints instead.

How playback works: each change re-solves a transient run (~50–150 ms), then the
steady-state part of the waveform is replayed in real time to drive the LED and probes.

## Start menu and sandbox

The page opens on a menu: Learn or Sandbox, each with a breadboard/IC track and a tube track.
`?go=sandbox-ic`, `?go=learn-ic` or `?go=learn-tube` skips the menu.

- `src/sandbox/board.js`: the hand-built board (placement rules, undo, board checks, run length).
- `src/sandbox/editor3d.js`: hover marker, connected-strip highlight, ghost parts, selection box.
- Sandbox netlists tie every node to ground through 1 GΩ so half-built circuits still solve,
  and put a 0 V source in series with each LED to read its current.

## Starter projects

`src/projects/`: five circuits the learner wires by hand in the breadboard sandbox, from one LED to
railroad crossing lights. `?go=projects`, or `#project-<id>` for one project.

- `content.js`: the steps. `place`, `change` and `remove` steps are data, and the instruction, the
  rings on the holes and the check all come from that data.
- `engine.js`: checks the board. A part counts wherever its leads reach the right strips.
- `view.js`: the step card. A project has its own board; the learner's free board is kept.
- `npm run projects` builds, measures and repairs every project on the real solver. Run it after
  changing a project, the breadboard netlist or a part model.

## Diode and transistor lessons

Both parts are in `src/circuit/lessons.js` and in the breadboard sandbox. A 2N3904's legs are emitter, base, collector
from left to right, seen from its flat face, so `pins` is `[e, b, c]` and flipping the part reverses the list.

- A lesson knob can turn a part around (`<ref>.rev`), swap the battery's polarity (`vcc`) or move a wire (`wireWhen`).
- `leak` puts 10 MΩ on every point, as a real meter would, so a cut-off point reads what a learner would see.
- In the sandbox, `overloads` in `board.js` decides what burns out.
- `npm run bench` checks every reading and fault that the two lessons quote. Run it after changing either lesson,
  the netlist builder or a part model.

## Meet the parts (component basics)

`src/basics/`: the "Start here" entry on the Learn menu. One page per topic (voltage, current,
E = I × R, series and parallel, power, AC and DC, resistor, capacitor, inductor, transformer, diode,
LED, BJT, MOSFET, ICs, relay, triode, how a breadboard works, and the two "Getting real" pages: a first bench and soldering). Each has the real part beside its symbol, an everyday picture, a live
demo, the key formula, where it shows up, a short check and a practice set. The footer always leads to the next topic; the breadboard page (`finish: true`) and the last page also lead into lesson 1 (LED).
Text lives in `content.js`; demos in `demos.js` use the textbook equations (and the same Koren
12AX7 model) so sliders respond instantly. `#basics-<id>` or `?go=basics&topic=<id>` opens a page.

`board.js` is "Your board" (`#basics-board`): a spot for each of the 11 parts, filled when that part's check is
finished (the same `bench.basics` progress as the ticks). With every spot filled it can be switched on.
A new part page needs an entry in `SPOTS` and `ART`. `relay.js` is the relay demo. `real-content.js` and `real.js` are the text
and the demos of "Getting real" (`?go=real`): a meter whose fuse can blow, and a solder joint to spoil and repair.

## How circuits work (the building blocks)

`src/circuits/`: the track after "Meet the parts". 33 pages in 9 groups, from one lamp loop to a
whole phone: dividers and sensors, power supplies, switches, timers, amplifiers, oscillators, logic, memory, ADC.
Each page has the job it does, a schematic, a step-by-step walk through the circuit, a live demo, a
deeper section, the key formula and a short check. The last page leads into the 555 lesson.

- `content.js`: the text. `schematics.js`: SVG schematics (built on `../radio/draw.js`).
  `demos.js`: demos from textbook equations, not ngspice, so sliders respond instantly.
- The seven oscillator pages are in `osc-content.js`, `osc-figures.js` and `osc-demos.js`. Their demos do run on
  ngspice, with netlists from `src/sim/oscillators.js`. `npm run oscillators` runs the circuits across their slider
  ranges, and every drawing with a mistake, and fails if one behaves wrongly. Run it after changing a netlist.
- `src/basics/view.js` exports `createReader`, the page reader both tracks share.
- `#circuits-<id>` or `?go=circuits&topic=<id>` opens a page.

## Tube radios

`src/radio/`: anatomy of an AM/FM tube radio, one block at a time, then restoring its power supply:
safety, hot-chassis sets, continuity, winding checks, a dim-bulb power-up and nine faults to find.

- `steps.js`: the text and steps. `schematic.js`, `psu.js`: the drawings, the meter model and the
  faults. `view.js`: the panel, the meter and the safety blocks (no ohms on a live or charged radio).
- `#radio-<step>` or `?go=radio&step=<step>` opens a step.

## Tube sandbox

`?go=sandbox-tube`. A blank turret board: B+ bus, two free rows (A, B), ground bus, input and
output jacks and the lugs of one 12AX7 socket. Learners place wires, resistors, film caps and
electrolytics between any points (turrets take many leads).

- `src/tubesandbox/model.js`: points, board, netlists (hot and cold operating points, a 6 V sine
  for the audio transfer curve, a 10 mV sine for small-signal gain) and teaching checks.
- `src/tubesandbox/scene.js`: the chassis and parts in 3D.
- Edits are refused until B+ is below 1 V: switch off, unplug and use the discharge tool first.

## Lesson design

Lessons follow the revised Bloom's taxonomy. `docs/lesson-process.md` has the process, and
`npm run bloom` maps every question to a level and fails on new gaps.

`src/practice/` holds the practice sets shown at the end of a page, one question at a time. A question
counts as solid when it is right on the first try; missed ones come back. Progress is saved in the browser.

## Save or load progress

`src/save/`: a learner copies a progress code (or saves it as a text file) and loads it on another device. No
accounts and no server. Loading only adds, so two devices can be brought together in either order.

- `code.js`: packs, checks and merges. Codes can come from anyone, so loading only looks up pages, questions and
  parts the app knows. Answers in the learner's own words are left out.
- Anything new that is saved under a `bench.` key has to be added to `pack` and `merge` by hand.
- Codes already out there must keep loading. If the format changes, use `SPARK2` and keep reading `SPARK1`.
- Run `npm run save` after changing it.

## Name and mascot

The app is called Spark Rookie (it was "Electronics bench"). The mascot is a small LED in a rookie cap and
safety goggles. Its legs are an LED's leads. `public/mascot.svg` is the full figure on the start menu;
`public/favicon.svg` is the face, used for the tab icon and the tutor. `apple-touch-icon.png` is made from it.
Browser storage keys still start with `bench.`; renaming them would erase learners' saved progress.
