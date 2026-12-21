// A* path finding on the tile grid (8 directions, no corner cutting).
// `edgeBlocked(ax, az, bx, bz)`, if given, says whether a wall stands between
// two orthogonally adjacent tiles; diagonal steps must clear all four edges.
export function findPath(W, H, walkable, sx, sz, goals, maxNodes = 6000, edgeBlocked = null) {
  const goalSet = new Set(goals.map(([x, z]) => z * W + x));
  if (!goalSet.size) return null;
  const start = sz * W + sx;
  if (goalSet.has(start)) return [[sx, sz]];
  const gx = goals[0][0], gz = goals[0][1];
  const h = (i) => { const x = i % W, z = (i / W) | 0; const dx = Math.abs(x - gx), dz = Math.abs(z - gz); return Math.max(dx, dz) + 0.41 * Math.min(dx, dz); };
  const g = new Map([[start, 0]]);
  const came = new Map();
  const open = [[h(start), start]];
  const closed = new Set();
  let n = 0;
  while (open.length && n++ < maxNodes) {
    // Binary heap would be faster; the grid is small so a sorted pop is fine.
    let bi = 0;
    for (let k = 1; k < open.length; k++) if (open[k][0] < open[bi][0]) bi = k;
    const [, cur] = open[bi];
    open[bi] = open[open.length - 1]; open.pop();
    if (closed.has(cur)) continue;
    closed.add(cur);
    if (goalSet.has(cur)) {
      const path = [];
      let c = cur;
      while (c !== undefined) { path.push([c % W, (c / W) | 0]); c = came.get(c); }
      return path.reverse();
    }
    const cx = cur % W, cz = (cur / W) | 0;
    for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
      if (!dx && !dz) continue;
      const nx = cx + dx, nz = cz + dz;
      if (nx < 0 || nz < 0 || nx >= W || nz >= H) continue;
      const ni = nz * W + nx;
      if (!walkable(nx, nz) && !goalSet.has(ni)) continue;
      if (dx && dz && (!walkable(cx + dx, cz) || !walkable(cx, cz + dz))) continue;
      if (edgeBlocked) {
        if (!dx || !dz) { if (edgeBlocked(cx, cz, nx, nz)) continue; }
        else if (edgeBlocked(cx, cz, nx, cz) || edgeBlocked(cx, cz, cx, nz) || edgeBlocked(nx, cz, nx, nz) || edgeBlocked(cx, nz, nx, nz)) continue;
      }
      const ng = g.get(cur) + (dx && dz ? 1.414 : 1);
      if (ng < (g.get(ni) ?? Infinity)) { g.set(ni, ng); came.set(ni, cur); open.push([ng + h(ni), ni]); }
    }
  }
  return null;
}

// Remove intermediate points that lie on straight lines (smoother walking).
export function simplify(path) {
  if (!path || path.length < 3) return path;
  const out = [path[0]];
  for (let i = 1; i < path.length - 1; i++) {
    const [ax, az] = out[out.length - 1], [bx, bz] = path[i], [cx, cz] = path[i + 1];
    if (Math.sign(bx - ax) === Math.sign(cx - bx) && Math.sign(bz - az) === Math.sign(cz - bz)) continue;
    out.push(path[i]);
  }
  out.push(path[path.length - 1]);
  return out;
}
