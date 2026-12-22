// When there is no way: what stands in it? Finds the way with the fewest
// obstacles, where `cost(x, z)` is 0 for open ground, more for something that
// could be cleared and Infinity for what never can be. Returns the first tile
// on it that is not open, or null.
export function firstObstacle(W, H, cost, sx, sz, goals, edgeBlocked = null) {
  const goalSet = new Set(goals.map(([x, z]) => z * W + x)), start = sz * W + sx;
  const best = new Map([[start, 0]]), came = new Map(), rings = [[start]]; // rings[d]: tiles first reached at cost d
  for (let d = 0; d < rings.length; d++) for (const cur of rings[d] ?? []) {
    if (best.get(cur) !== d) continue;
    if (goalSet.has(cur)) {
      let hit = null;
      for (let c = cur; c !== undefined && c !== start; c = came.get(c)) if (cost(c % W, (c / W) | 0) > 0) hit = c;
      return hit === null ? null : [hit % W, (hit / W) | 0];
    }
    const x = cur % W, z = (cur / W) | 0;
    for (const [nx, nz] of [[x + 1, z], [x - 1, z], [x, z + 1], [x, z - 1]]) {
      if (nx < 0 || nz < 0 || nx >= W || nz >= H) continue;
      const c = cost(nx, nz), ni = nz * W + nx, nd = d + 1 + c;
      if (c === Infinity || nd >= (best.get(ni) ?? Infinity) || edgeBlocked?.(x, z, nx, nz)) continue;
      best.set(ni, nd); came.set(ni, cur); (rings[nd] ??= []).push(ni);
    }
  }
  return null;
}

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

// Walk straight wherever the way is open, instead of along the grid. `from` is
// the exact starting point; the rest of the path is tile centres. `clear(ax,
// az, bx, bz)` says whether one can walk straight between two points.
export function straighten(path, from, clear) {
  if (!path || path.length < 3) return path;
  const out = [path[0]];
  let at = from, i = 0;
  while (i < path.length - 1) {
    let j = i + 1;
    while (j + 1 < path.length && clear(at[0], at[1], path[j + 1][0] + 0.5, path[j + 1][1] + 0.5)) j++;
    out.push(path[j]); at = [path[j][0] + 0.5, path[j][1] + 0.5]; i = j;
  }
  return out;
}

// Can someone with shoulders walk straight from a to b? Three lines are
// followed: the middle and one along each side.
const SHOULDER = 0.28;
export function clearWay(walkable, edgeBlocked, ax, az, bx, bz) {
  const len = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.ceil(len / 0.1));
  const sx = -(bz - az) / (len || 1) * SHOULDER, sz = (bx - ax) / (len || 1) * SHOULDER;
  for (const k of [0, -1, 1]) {
    let px = null, pz = null;
    for (let i = 0; i <= n; i++) {
      const x = Math.floor(ax + (bx - ax) * i / n + sx * k), z = Math.floor(az + (bz - az) * i / n + sz * k);
      if (x === px && z === pz) continue;
      if (!walkable(x, z)) return false;
      if (px !== null) {
        if (x !== px && z !== pz) {
          if (!walkable(x, pz) || !walkable(px, z)) return false;
          if (edgeBlocked && (edgeBlocked(px, pz, x, pz) || edgeBlocked(px, pz, px, z) || edgeBlocked(x, pz, x, z) || edgeBlocked(px, z, x, z))) return false;
        } else if (edgeBlocked?.(px, pz, x, z)) return false;
      }
      px = x; pz = z;
    }
  }
  return true;
}

// A* over several storeys. Nodes are (x, z, lv). `lv.passable(x, z, l)` and
// `lv.step(ax, az, bx, bz, l)` describe one storey; `lv.links(x, z, l)` lists
// stairs connections to other storeys. Diagonal steps are allowed on a
// storey where all four tiles and edges are clear and no stairs are involved.
// Goals are [x, z, l]. Returns [[x, z, l], ...] or null.
export function findPathLevels(W, H, lv, start, goals, maxNodes = 9000) {
  const N = W * H;
  const id = (x, z, l) => l * N + z * W + x;
  const goalSet = new Set(goals.map(([x, z, l = 0]) => id(x, z, l)));
  if (!goalSet.size) return null;
  const [sx, sz, sl] = start;
  const s0 = id(sx, sz, sl);
  if (goalSet.has(s0)) return [[sx, sz, sl]];
  const [gx, gz, gl = 0] = goals[0];
  const h = (x, z, l) => { const dx = Math.abs(x - gx), dz = Math.abs(z - gz); return Math.max(dx, dz) + 0.41 * Math.min(dx, dz) + Math.abs(l - gl); };
  const g = new Map([[s0, 0]]);
  const came = new Map();
  const open = [[h(sx, sz, sl), s0]];
  const closed = new Set();
  const ok = (x, z, l, i) => x >= 0 && z >= 0 && x < W && z < H && (lv.passable(x, z, l) || goalSet.has(i) || i === s0);
  let n = 0;
  while (open.length && n++ < maxNodes) {
    let bi = 0;
    for (let k = 1; k < open.length; k++) if (open[k][0] < open[bi][0]) bi = k;
    const [, cur] = open[bi];
    open[bi] = open[open.length - 1]; open.pop();
    if (closed.has(cur)) continue;
    closed.add(cur);
    const cl = Math.floor(cur / N), cz = Math.floor((cur % N) / W), cx = cur % W;
    if (goalSet.has(cur)) {
      const path = [];
      for (let c = cur; c !== undefined; c = came.get(c)) path.push([c % W, Math.floor((c % N) / W), Math.floor(c / N)]);
      return path.reverse();
    }
    const push = (nx, nz, nl, cost) => {
      const ni = id(nx, nz, nl);
      const ng = g.get(cur) + cost;
      if (ng < (g.get(ni) ?? Infinity)) { g.set(ni, ng); came.set(ni, cur); open.push([ng + h(nx, nz, nl), ni]); }
    };
    const onStairs = !!lv.stairs(cx, cz, cl);
    for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
      if (!dx && !dz) continue;
      const nx = cx + dx, nz = cz + dz;
      if (!ok(nx, nz, cl, id(nx, nz, cl))) continue;
      if (dx && dz) {
        if (onStairs || lv.stairs(nx, nz, cl) || lv.stairs(cx + dx, cz, cl) || lv.stairs(cx, cz + dz, cl)) continue;
        if (!lv.passable(cx + dx, cz, cl) || !lv.passable(cx, cz + dz, cl)) continue;
        if (!lv.step(cx, cz, nx, cz, cl) || !lv.step(cx, cz, cx, nz, cl) || !lv.step(nx, cz, nx, nz, cl) || !lv.step(cx, nz, nx, nz, cl)) continue;
        push(nx, nz, cl, 1.414);
      } else {
        if (!lv.step(cx, cz, nx, nz, cl)) continue;
        push(nx, nz, cl, 1);
      }
    }
    for (const [lx, lz, ll] of lv.links(cx, cz, cl)) push(lx, lz, ll, 1.6);
  }
  return null;
}
