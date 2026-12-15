// Small two-trace oscilloscope drawn on a canvas.
export function drawScope(cv, { time, traces, t0, t1, cursor, vmin, vmax, grid = 'rgba(160,220,200,0.12)' }) {
  const dpr = devicePixelRatio || 1;
  const w = cv.clientWidth, h = cv.clientHeight;
  if (cv.width !== w * dpr) { cv.width = w * dpr; cv.height = h * dpr; }
  const g = cv.getContext('2d');
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  g.fillStyle = '#0b1512'; g.fillRect(0, 0, w, h);
  g.strokeStyle = grid; g.lineWidth = 1;
  for (let i = 1; i < 10; i++) { const x = (i * w) / 10; g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); }
  for (let i = 1; i < 6; i++) { const y = (i * h) / 6; g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
  const X = (t) => ((t - t0) / (t1 - t0)) * w;
  const Y = (v) => h - 4 - ((v - vmin) / (vmax - vmin)) * (h - 8);
  for (const tr of traces) {
    g.strokeStyle = tr.color; g.lineWidth = 2; g.beginPath();
    let started = false;
    for (let i = 0; i < time.length; i++) {
      const t = time[i]; if (t < t0 || t > t1) continue;
      const x = X(t), y = Y(tr.values[i]);
      if (!started) { g.moveTo(x, y); started = true; } else g.lineTo(x, y);
    }
    g.stroke();
  }
  if (cursor !== undefined) {
    g.strokeStyle = 'rgba(255,255,255,0.55)'; g.lineWidth = 1;
    g.beginPath(); g.moveTo(X(cursor), 0); g.lineTo(X(cursor), h); g.stroke();
  }
}
