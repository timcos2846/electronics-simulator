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
(the tube sandbox is not built yet). `?go=sandbox-ic`, `?go=learn-ic` or `?go=learn-tube` skips the menu.

- `src/sandbox/board.js`: the hand-built board (placement rules, undo, board checks, run length).
- `src/sandbox/editor3d.js`: hover marker, connected-strip highlight, ghost parts, selection box.
- Sandbox netlists tie every node to ground through 1 GΩ so half-built circuits still solve,
  and put a 0 V source in series with each LED to read its current.
