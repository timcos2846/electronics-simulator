# Electronics simulator: step 1 prototype

A browser 3D breadboard running a 555 blinker on ngspice (compiled to WebAssembly via
`eecircuit-engine`), plus a 12AX7 tube stage solved by the same engine.

- `npm install`, then `npm run dev` to work on it, `npm run build` for `dist/`.
- `src/sim/models.js`: LED, Koren 12AX7 and behavioural NE555 models (plain ngspice syntax).
- `src/sim/circuits.js`: netlist builders. `src/sim/engine.js`: engine wrapper.
- `src/scene/breadboard.js`: Three.js board and parts. `src/main.js`: wiring, playback, UI.

How playback works: each change re-solves a transient run (~50–150 ms), then the
steady-state part of the waveform is replayed in real time to drive the LED and probes.
