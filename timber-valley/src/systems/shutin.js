// Built yourself in? A ring of torches or a room without a door leaves nowhere
// to go. This finds the one thing to take down that costs the least. Trees do
// not count: one can always squeeze between them (Game.squeeze). Pure.
import { TILE } from '../core/worldgen.js';
import { BUILDING_BY_ID, buildingCost } from '../data/buildings.js';
import { edgeBetween, canRemoveModule } from './modules.js';

const ROOMY = 120; // tiles; with this much room nobody is shut in
const AROUND = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const worth = (def, mat) => Object.values(buildingCost(def, mat)).reduce((a, n) => a + n, 0);

// Returns { building } or { module }, or null when one can get out.
export function wayOut(game) {
  const s = game.state, W = game.terrain.W, H = game.terrain.H, p = s.player;
  if (p.lv || game.guest) return null;
  const free = (x, z) => game.walkable(x, z) || game.index.trees.has(z * W + x);
  // How much room is there around (x, z)? Counted no further than needed.
  const room = (x, z) => {
    const seen = new Set([z * W + x]), q = [[x, z]];
    for (let i = 0; i < q.length && q.length <= ROOMY; i++) for (const [dx, dz] of AROUND) {
      const nx = q[i][0] + dx, nz = q[i][1] + dz, k = nz * W + nx;
      if (nx < 0 || nz < 0 || nx >= W || nz >= H || seen.has(k) || !free(nx, nz) || game.modules.blocked(q[i][0], q[i][1], nx, nz)) continue;
      seen.add(k); q.push([nx, nz]);
    }
    return seen;
  };
  const sx = Math.floor(p.x), sz = Math.floor(p.z), here = room(sx, sz);
  if (here.size > ROOMY) return null;
  // The cheapest way out, and the first thing that stands in it.
  const best = new Map([[sz * W + sx, 0]]), first = new Map(), rings = [[[sx, sz]]], checked = new Set(here);
  for (let d = 0; d < rings.length && d < 600; d++) for (const [x, z] of rings[d] ?? []) {
    const k = z * W + x;
    if (best.get(k) !== d) continue;
    if (!checked.has(k) && free(x, z)) { const there = room(x, z); if (there.size > ROOMY) return first.get(k) ?? null; for (const t of there) checked.add(t); }
    for (const [dx, dz] of AROUND) {
      const nx = x + dx, nz = z + dz, nk = nz * W + nx;
      if (nx < 0 || nz < 0 || nx >= W || nz >= H || game.terrain.tiles[nk] === TILE.WATER || game.blockedPoi.has(nk)) continue;
      let cost = 0, thing = null;
      if (game.modules.blocked(x, z, nx, nz)) {
        const e = edgeBetween(x, z, nx, nz), m = game.modules.edge(e.x, e.z, e.side, 0);
        if (!m || !canRemoveModule(game, m).ok) continue;
        cost += 2 + worth(BUILDING_BY_ID[m.m], m.mat); thing = { module: m };
      }
      const b = game.buildingAt(nx, nz), f = game.modules.furniture(nx, nz, 0);
      if (b && !BUILDING_BY_ID[b.type].walkable) {
        if (game.buildingAt(x, z) !== b) { cost += 2 + worth(BUILDING_BY_ID[b.type], b.mat); thing ??= { building: b }; }
      } else if (f && game.modules.furnished(nx, nz, 0)) {
        if (!canRemoveModule(game, f).ok) continue;
        cost += 2 + worth(BUILDING_BY_ID[f.m], f.mat); thing ??= { module: f };
      }
      const nd = d + 1 + cost;
      if (nd >= (best.get(nk) ?? Infinity)) continue;
      best.set(nk, nd); (rings[nd] ??= []).push([nx, nz]);
      const t = first.get(k) ?? thing; if (t) first.set(nk, t); else first.delete(nk);
    }
  }
  return null;
}
