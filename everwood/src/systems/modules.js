// Free building: floors, walls, windows, doors, roofs and rails that snap to
// the tile grid and stack in storeys. Pure rules; no DOM or rendering.
//
// A piece is saved as { id, m, x, z, side?, dir?, lv, y, mat }:
//   m     – piece id from data/buildings.js (module: 'tile' | 'edge')
//   x, z  – tile; for edges, the tile whose north (side 0) or west (side 3)
//           edge it sits on. Edges are stored in this canonical form so the
//           edge between two tiles has exactly one key.
//   dir   – roofs only: the side the roof slopes down towards (0 N, 1 E, 2 S, 3 W)
//   lv    – storey (0 = ground)
//   y     – ground height of the structure, shared by connected pieces so
//           walls line up on sloping ground
import { BUILDING_BY_ID, buildingCost } from '../data/buildings.js';
import { TILE } from '../core/worldgen.js';
import { hasAll, removeItems, addItem, addXp, isKnown, discover } from './progress.js';

export const LEVEL_H = 1.25;      // storey height, matching the cabin
export const FLOOR_T = 0.1;       // floor thickness
export const MAX_WALL_LV = 2;     // three storeys of walls (0, 1, 2)
const WALLISH = new Set(['wall', 'window', 'door']);
const BLOCKS = new Set(['wall', 'window', 'rail']);

export const isModule = (id) => !!BUILDING_BY_ID[id]?.module;
const roleOf = (m) => BUILDING_BY_ID[m.m].role;

// Side 0 N, 1 E, 2 S, 3 W of tile (x, z) → canonical { x, z, side: 0 | 3 }.
export function canonEdge(x, z, side) {
  if (side === 1) return { x: x + 1, z, side: 3 };
  if (side === 2) return { x, z: z + 1, side: 0 };
  return { x, z, side };
}
export function edgeTiles(x, z, side) { return side === 0 ? [[x, z - 1], [x, z]] : [[x - 1, z], [x, z]]; }
export function tileEdges(x, z) { return [canonEdge(x, z, 0), canonEdge(x, z, 1), canonEdge(x, z, 2), canonEdge(x, z, 3)]; }
// The edge shared by two orthogonally adjacent tiles.
export function edgeBetween(ax, az, bx, bz) {
  if (bx === ax) return canonEdge(ax, Math.max(az, bz), 0);
  return canonEdge(Math.max(ax, bx), az, 3);
}

const tileKey = (x, z, lv) => `t${x},${z},${lv}`;
const edgeKey = (x, z, side, lv) => `e${x},${z},${side},${lv}`;
export const keyOf = (m) => (BUILDING_BY_ID[m.m].module === 'tile' ? tileKey(m.x, m.z, m.lv) : edgeKey(m.x, m.z, m.side, m.lv));
export function touchedTiles(m) { return BUILDING_BY_ID[m.m].module === 'tile' ? [[m.x, m.z]] : edgeTiles(m.x, m.z, m.side); }

// Spatial index over pieces: slot keys, touched tiles, ground-floor blockers.
export class ModuleIndex {
  constructor(W) { this.W = W; this.slots = new Map(); this.tiles = new Map(); }
  static build(W, list) { const ix = new ModuleIndex(W); for (const m of list) ix.add(m); return ix; }
  add(m) {
    this.slots.set(keyOf(m), m);
    for (const [x, z] of touchedTiles(m)) { const i = z * this.W + x; this.tiles.set(i, (this.tiles.get(i) || 0) + 1); }
  }
  remove(m) {
    if (this.slots.get(keyOf(m)) === m) this.slots.delete(keyOf(m));
    for (const [x, z] of touchedTiles(m)) { const i = z * this.W + x; const n = (this.tiles.get(i) || 0) - 1; if (n > 0) this.tiles.set(i, n); else this.tiles.delete(i); }
  }
  touches(x, z) { return this.tiles.has(z * this.W + x); }
  tile(x, z, lv) { return this.slots.get(tileKey(x, z, lv)) ?? null; }
  edge(x, z, side, lv) { return this.slots.get(edgeKey(x, z, side, lv)) ?? null; }
  // Does a ground-floor wall, window or rail stand between two adjacent tiles?
  blocked(ax, az, bx, bz) {
    const e = edgeBetween(ax, az, bx, bz);
    const m = this.edge(e.x, e.z, e.side, 0);
    return !!m && BLOCKS.has(roleOf(m));
  }
  floorAt(x, z) { return this.tile(x, z, 0)?.m === 'm_floor' ? this.tile(x, z, 0) : null; }
}

// Is a piece held up, given the index (which may exclude a piece being removed)?
export function supported(ix, m) {
  const role = roleOf(m), lv = m.lv;
  const wallish = (e, l) => { const p = ix.edge(e.x, e.z, e.side, l); return p && WALLISH.has(roleOf(p)) ? p : null; };
  if (role === 'floor') return lv === 0 || tileEdges(m.x, m.z).some((e) => wallish(e, lv - 1));
  if (role === 'roof') return lv >= 1 && tileEdges(m.x, m.z).some((e) => wallish(e, lv - 1));
  if (role === 'rail') return edgeTiles(m.x, m.z, m.side).some(([x, z]) => ix.tile(x, z, lv)?.m === 'm_floor');
  // walls, windows, doors
  return lv === 0 || !!wallish(m, lv - 1);
}

// Work out where a piece would go for a pointer on tile (x, z), side or dir.
// Returns { ok, reason, piece } – piece has its level and base height filled in.
export function planModule(game, id, x, z, sideOrDir, mat) {
  const def = BUILDING_BY_ID[id];
  if (!def?.module) return { ok: false, reason: 'Not a building piece' };
  const ix = game.modules;
  const piece = { m: id, x, z, mat: mat || def.slot.options[0], lv: 0 };
  if (def.module === 'edge') Object.assign(piece, canonEdge(x, z, sideOrDir));
  else if (def.role === 'roof') piece.dir = sideOrDir;

  // Auto level: walls stack, floors go on the lowest free supported storey,
  // roofs sit on top of the highest wall around the tile.
  if (def.role === 'roof') {
    let top = -1;
    for (const e of tileEdges(x, z)) for (let l = 0; l <= MAX_WALL_LV; l++) { const p = ix.edge(e.x, e.z, e.side, l); if (p && WALLISH.has(roleOf(p))) top = Math.max(top, l); }
    if (top < 0) return { ok: false, reason: 'A roof needs walls to rest on', piece };
    piece.lv = top + 1;
  } else {
    const max = def.role === 'floor' ? MAX_WALL_LV + 1 : MAX_WALL_LV;
    let found = -1;
    for (let l = 0; l <= max; l++) {
      const taken = def.module === 'tile' ? ix.tile(piece.x, piece.z, l) : ix.edge(piece.x, piece.z, piece.side, l);
      if (taken) continue;
      if (supported(ix, { ...piece, lv: l })) { found = l; break; }
    }
    if (found < 0) {
      if (def.role === 'rail') return { ok: false, reason: 'Rails go along the edge of a floor', piece };
      return { ok: false, reason: def.module === 'tile' ? 'This floor is full up' : 'This wall is as tall as it can go', piece };
    }
    piece.lv = found;
  }
  if (def.module === 'tile' && ix.tile(piece.x, piece.z, piece.lv)) return { ok: false, reason: 'Something is already built here', piece };
  if (def.module === 'edge' && ix.edge(piece.x, piece.z, piece.side, piece.lv)) return { ok: false, reason: 'Something is already built here', piece };

  // Ground checks for the tiles the piece touches.
  const t = game.terrain;
  const tiles = touchedTiles(piece);
  for (const [tx, tz] of tiles) {
    if (tx < 1 || tz < 1 || tx >= t.W - 1 || tz >= t.H - 1) return { ok: false, reason: 'Too close to the edge of the vale', piece };
    const i = tz * t.W + tx;
    if (piece.lv === 0) {
      if (t.tiles[i] === TILE.WATER) return { ok: false, reason: 'Needs dry ground', piece };
      if (game.reserved.has(i)) return { ok: false, reason: 'A landmark stands here', piece };
      if (game.index.buildings.has(i)) return { ok: false, reason: 'Something is already built here', piece };
      const tree = game.index.trees.get(i);
      if (tree) return { ok: false, reason: tree.stump ? 'Clear the stump first' : 'A tree is in the way', piece };
    }
  }
  // Base height: shared with any piece this one touches, so a house stays level.
  piece.y = baseHeight(game, piece, tiles);
  if (piece.y === null) return { ok: false, reason: 'The ground is too uneven here', piece };
  if (!isKnown(game.state, def)) return { ok: false, reason: 'Not yet discovered', piece };
  return { ok: true, piece };
}

function baseHeight(game, piece, tiles) {
  // Inherit from a neighbour: any piece touching these tiles or the tiles
  // right next to them, so a whole house (and its porch) stays level.
  for (const m of game.state.modules) {
    if (touchedTiles(m).some(([a, b]) => tiles.some(([c, d]) => Math.abs(a - c) <= 1 && Math.abs(b - d) <= 1))) return m.y;
  }
  let hi = -Infinity, lo = Infinity;
  for (const [x, z] of tiles) for (const [cx, cz] of [[x, z], [x + 1, z], [x, z + 1], [x + 1, z + 1]]) {
    const h = game.heightAt(cx, cz); hi = Math.max(hi, h); lo = Math.min(lo, h);
  }
  if (hi - lo > 1.2) return null;
  return Math.round((hi + 0.02) * 100) / 100;
}

export function placeModule(game, id, x, z, sideOrDir, mat) {
  const plan = planModule(game, id, x, z, sideOrDir, mat);
  if (!plan.ok) return plan;
  const def = BUILDING_BY_ID[id];
  const cost = buildingCost(def, plan.piece.mat);
  if (!hasAll(game.state, cost)) return { ok: false, reason: 'Not enough materials', piece: plan.piece };
  // Pieces on the ground can't sit lower than the terrain they cover.
  if (plan.piece.lv === 0) {
    for (const [tx, tz] of touchedTiles(plan.piece)) {
      const h = game.heightAt(tx + 0.5, tz + 0.5);
      if (h > plan.piece.y + 0.35) return { ok: false, reason: 'The ground rises too steeply here', piece: plan.piece };
      if (h < plan.piece.y - 1.6) return { ok: false, reason: 'The ground falls away too steeply here', piece: plan.piece };
    }
  }
  removeItems(game, cost);
  const s = game.state;
  const m = { id: s.nextId++, ...plan.piece, day: s.time.day };
  s.modules.push(m);
  game.modules.add(m);
  s.stats.built[id] = (s.stats.built[id] || 0) + 1;
  addXp(game, 'architecture', def.xp);
  discover(game, 'freebuild', { title: 'Free building', kind: 'building', xp: 8 });
  game.emit('moduleAdded', { module: m, def });
  return { ok: true, module: m };
}

// A piece can come down only if nothing it holds up would be left floating.
export function canRemoveModule(game, m) {
  const ix = game.modules;
  ix.remove(m);
  const orphan = game.state.modules.find((o) => o !== m && !supported(ix, o));
  ix.add(m);
  return orphan ? { ok: false, reason: `The ${BUILDING_BY_ID[orphan.m].name.toLowerCase()} above rests on it` } : { ok: true };
}

export function removeModule(game, id) {
  const s = game.state;
  const m = s.modules.find((x) => x.id === id);
  if (!m) return { ok: false, reason: 'Already gone' };
  const c = canRemoveModule(game, m);
  if (!c.ok) return c;
  s.modules.splice(s.modules.indexOf(m), 1);
  game.modules.remove(m);
  for (const [item, n] of Object.entries(buildingCost(BUILDING_BY_ID[m.m], m.mat))) addItem(game, item, n, 'refund');
  game.emit('moduleRemoved', { module: m });
  return { ok: true };
}

// World-space placement of a piece: centre position and rotation about y.
export function moduleTransform(m) {
  const def = BUILDING_BY_ID[m.m];
  const y = m.y + m.lv * LEVEL_H;
  if (def.module === 'tile') return { x: m.x + 0.5, y, z: m.z + 0.5, ry: def.role === 'roof' ? -(m.dir ?? 0) * Math.PI / 2 : 0 };
  return m.side === 0 ? { x: m.x + 0.5, y, z: m.z, ry: 0 } : { x: m.x, y, z: m.z + 0.5, ry: Math.PI / 2 };
}

