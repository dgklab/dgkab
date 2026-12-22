// The nearest place where something can stand. Pure.
//
// `fits(x, z, rot)` says whether it can stand there. Tries `rots` in order for
// each place, so what the player had turned it to is kept when possible.
export function nearestSpot(fits, x0, z0, rots = [0], reach = 40) {
  let best = null, bd = Infinity;
  for (let r = 0; r <= reach; r++) {
    // Nothing further out can be nearer than what has been found.
    if (r > bd) break;
    for (let dz = -r; dz <= r; dz++) for (let dx = -r; dx <= r; dx += Math.abs(dz) === r || r === 0 ? 1 : 2 * r) {
      const d = Math.hypot(dx, dz);
      if (d >= bd) continue;
      const rot = rots.find((q) => fits(x0 + dx, z0 + dz, q));
      if (rot !== undefined) { bd = d; best = { x: x0 + dx, z: z0 + dz, rot }; }
    }
  }
  return best;
}
