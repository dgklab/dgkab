// Timber that you planted yourself. A few numbers per kind of tree: how much of
// it lies in your stores, and the day the seed went into the ground. The next
// thing built of that wood remembers it.
export function noteFelled(s, tree, logs) {
  if (!tree.planted || !Number.isInteger(tree.day) || !(logs > 0)) return;
  const had = s.grown[tree.sp];
  s.grown[tree.sp] = { day: Math.min(tree.day, had?.day ?? tree.day), n: Math.min(99, (had?.n ?? 0) + logs) };
}
// Used when something is built of `sp`: the day it was planted, or null.
export function takeGrown(s, sp, count) {
  const g = s.grown[sp];
  if (!g) return null;
  if ((g.n -= Math.max(1, Math.ceil(count / 2))) <= 0) delete s.grown[sp]; // a log makes at least two boards
  return g.day;
}
export function readGrown(v) {
  const out = {};
  for (const [sp, g] of Object.entries(v && typeof v === 'object' ? v : {})) if (/^[a-z]{2,20}$/.test(sp) && Number.isInteger(g?.day) && g.day >= 0 && Number.isInteger(g.n) && g.n > 0) out[sp] = { day: g.day, n: Math.min(99, g.n) };
  return out;
}
