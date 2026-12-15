// Thin wrapper over ngspice compiled to WebAssembly (eecircuit-engine).
// The engine is ~20 MB, so it is imported lazily after the 3D scene is up.
let sim = null;
let queue = Promise.resolve();

export async function startEngine() {
  if (sim) return;
  const { Simulation } = await import('eecircuit-engine');
  sim = new Simulation();
  await sim.start();
}

// Runs one netlist and returns { time: Float64Array, v: { 'thr': [...] }, ms }.
export function run(netlist) {
  const job = queue.then(async () => {
    const t0 = performance.now();
    if (!sim) await startEngine();
    sim.setNetList(netlist);
    // ngspice inside the wrapper never answers if a run aborts, so give up after
    // a while and start a fresh engine for the next run.
    let timer;
    const r = await Promise.race([sim.runSim(), new Promise((_, no) => { timer = setTimeout(() => { sim = null; no(new Error('The solver stopped responding on this circuit.')); }, 15000); })]);
    clearTimeout(timer);
    const ms = performance.now() - t0;
    const out = { ms, v: {} };
    for (const d of r.data) {
      const name = d.name.toLowerCase();
      if (name === 'time') out.time = d.values;
      else out.v[name.replace(/^v\((.*)\)$/, '$1')] = d.values;
    }
    if (!out.time && !Object.keys(out.v).length) throw new Error('Simulation produced no data');
    return out;
  });
  queue = job.catch(() => {});
  return job;
}

// Linear interpolation of a trace at time t.
export function sample(time, values, t) {
  let lo = 0, hi = time.length - 1;
  if (t <= time[0]) return values[0];
  if (t >= time[hi]) return values[hi];
  while (hi - lo > 1) { const m = (lo + hi) >> 1; if (time[m] <= t) lo = m; else hi = m; }
  const f = (t - time[lo]) / (time[hi] - time[lo]);
  return values[lo] + f * (values[hi] - values[lo]);
}
