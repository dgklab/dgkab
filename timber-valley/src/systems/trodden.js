// Where people walk, a path wears into the grass. Nobody decides where: it is
// simply the way you and your neighbours go, and it stays as long as it is
// used. Counted at the corners of the tiles, for the valley you are in. Pure.
export const WORN_SEEN = 5, WORN_FULL = 22, MOST = 700;
const FADE = 0.985; // what is left of a path after a day nobody walked it

export function readWorn(o) {
  const out = {};
  for (const [k, v] of Object.entries(o && typeof o === 'object' ? o : {})) if (/^\d+$/.test(k) && Number.isFinite(v) && v > 0) out[k] = Math.min(WORN_FULL, v);
  return out;
}
// Somebody is at (x, z); `last` is the corner they were at. Returns the corner.
export function tread(game, x, z, last, weight = 1) {
  const W1 = game.terrain.W + 1, k = Math.round(z) * W1 + Math.round(x);
  if (k === last) return last;
  const s = game.state, w = s.worn ??= {}, tx = Math.floor(x), tz = Math.floor(z);
  if (!game.buildingAt(tx, tz) && !game.modules.touches(tx, tz)) {
    w[k] = Math.min(WORN_FULL, (w[k] || 0) + weight);
    // Other people's feet follow a path that is there; the ground beside it rests.
    const keys = Object.keys(w);
    if (keys.length > MOST) for (const [q] of Object.entries(w).sort((a, b) => a[1] - b[1]).slice(0, 80)) delete w[q];
  }
  return k;
}
export function overgrow(s) { for (const k of Object.keys(s.worn ?? {})) { s.worn[k] = Math.round(s.worn[k] * FADE * 100) / 100; if (s.worn[k] < 0.6) delete s.worn[k]; } }
