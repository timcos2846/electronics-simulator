// Helpers for writing practice questions. See docs/lesson-process.md.
// Every question has a level (lv), the angle it comes from (ang), feedback that
// says why, and a hint shown after a wrong try.

// Each level's angles: different ways to come at the same idea.
export const ANGLES = {
  remember: ['term', 'unit', 'fact'],
  understand: ['why', 'predict', 'mixup', 'picture'],
  apply: ['forward', 'backward', 'units', 'choose'],
  analyze: ['fault', 'compare', 'rule out', 'next test', 'block'],
};
const LV = { r: 'remember', u: 'understand', a: 'apply', n: 'analyze' };

// Choice question. Write the right answer first: the page shuffles the options.
export const pick = (lv, ang, q, opts, why, hint) => ({ lv: LV[lv], ang, q, opts, why, hint });

// Typed answer. `tol` is a fraction of the answer (default 3 %, enough for rounding).
export const num = (lv, ang, q, ans, unit, why, hint, tol = 0.03) => ({ lv: LV[lv], ang, q, ans, unit, why, hint, tol });
