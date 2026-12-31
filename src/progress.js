// The learner's saved progress, in one place, so the ranks can read what every track writes.
// One shared object per storage key. It works for the visit even when storage is blocked.
// Keep the `bench.` keys as they are: renaming one erases learners' progress.
const cache = {}, listeners = [];

export function read(key) {
  if (cache[key]) return cache[key];
  let v = null;
  try { v = JSON.parse(localStorage.getItem(key) || 'null'); } catch { /* storage blocked, or not JSON */ }
  return cache[key] = v && typeof v === 'object' && !Array.isArray(v) ? v : {};
}
export function write(key) {
  try { localStorage.setItem(key, JSON.stringify(read(key))); } catch { /* storage blocked */ }
  for (const f of listeners) f(key);
}
export const onProgress = (f) => { listeners.push(f); };
