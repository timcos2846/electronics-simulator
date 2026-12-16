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

## Tube sandbox

`?go=sandbox-tube`. A blank turret board: B+ bus, two free rows (A, B), ground bus, input and
output jacks and the lugs of one 12AX7 socket. Learners place wires, resistors, film caps and
electrolytics between any points (turrets take many leads).

- `src/tubesandbox/model.js`: points, board, netlists (hot and cold operating points, a 6 V sine
  for the audio transfer curve, a 10 mV sine for small-signal gain) and teaching checks.
- `src/tubesandbox/scene.js`: the chassis and parts in 3D.
- Edits are refused while B+ is above 30 V: switch off and use the discharge tool first.
