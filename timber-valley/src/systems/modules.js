// Free building: floors, walls, windows, doors, roofs and rails that snap to
// the tile grid and stack in storeys. Pure rules; no DOM or rendering.
//
// A piece is saved as { id, m, x, z, side?, dir?, lv, y, mat }:
//   m     – piece id from data/buildings.js (module: 'tile' | 'edge')
//   x, z  – tile; for edges, the tile whose north (side 0) or west (side 3)
//           edge it sits on. Edges are stored in this canonical form so the
//           edge between two tiles has exactly one key.
//   dir   – roofs: the side the roof slopes down towards (0 N, 1 E, 2 S, 3 W);
//           stairs: the side they climb towards. Stairs on storey lv lead to
//           the tile beyond that side on storey lv + 1 (the landing).
//   lv    – storey (0 = ground)
//   y     – ground height of the structure, shared by connected pieces so
//           walls line up on sloping ground
import { BUILDING_BY_ID, buildingCost } from '../data/buildings.js';
import { TILE } from '../core/worldgen.js';
import { hasAll, removeItems, addItem, addXp, isKnown, discover } from './progress.js';
import { putAway } from './shelf.js';
import { maxWallLevel, moduleCost } from './perks.js';

export const LEVEL_H = 1.25;      // storey height, matching the cabin
export const FLOOR_T = 0.1;       // floor thickness
export const MAX_WALL_LV = 2;     // three storeys of walls (0, 1, 2); four with Architecture 5
const WALLISH = new Set(['wall', 'window', 'door']);
const BLOCKS = new Set(['wall', 'window', 'rail']);

export const isModule = (id) => !!BUILDING_BY_ID[id]?.module;
export const DIRS = [[0, -1], [1, 0], [0, 1], [-1, 0]]; // N, E, S, W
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
const furnitureKey = (x, z, lv) => `f${x},${z},${lv}`;
const edgeKey = (x, z, side, lv) => `e${x},${z},${side},${lv}`;
export const isFurniture = (m) => roleOf(m) === 'furniture';
export const keyOf = (m) => (isFurniture(m) ? furnitureKey(m.x, m.z, m.lv) : BUILDING_BY_ID[m.m].module === 'tile' ? tileKey(m.x, m.z, m.lv) : edgeKey(m.x, m.z, m.side, m.lv));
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
  furniture(x, z, lv) { return this.slots.get(furnitureKey(x, z, lv)) ?? null; }
  // Is something standing on this floor that one cannot walk through?
  furnished(x, z, lv) { const m = this.furniture(x, z, lv); return !!m && !BUILDING_BY_ID[m.m].flat; }
  // Does a ground-floor wall, window or rail stand between two adjacent tiles?
  blocked(ax, az, bx, bz) { return this.wallOn(ax, az, bx, bz, 0); }
  floorAt(x, z) { return this.tile(x, z, 0)?.m === 'm_floor' ? this.tile(x, z, 0) : null; }
  stairsAt(x, z, lv) { const m = this.tile(x, z, lv); return m?.m === 'm_stairs' ? m : null; }
  // A wall, window or rail on an edge at a given storey.
  wallOn(ax, az, bx, bz, lv) {
    const e = edgeBetween(ax, az, bx, bz);
    const m = this.edge(e.x, e.z, e.side, lv);
    return !!m && BLOCKS.has(roleOf(m));
  }
  get hasStairs() { for (const m of this.slots.values()) if (m.m === 'm_stairs') return true; return false; }
}

// Where stairs start (the tile behind them, same storey) and arrive (the
// landing, one storey up).
export function stairsEnds(s) {
  const [dx, dz] = DIRS[s.dir ?? 0];
  return { back: [s.x - dx, s.z - dz, s.lv], landing: [s.x + dx, s.z + dz, s.lv + 1] };
}

// Walking on several storeys. Storey 0 is the ground (with decks); higher
// storeys are floors and stairs only. Stairs are entered from behind and
// left at the landing, never from the side.
export function makeLevels(game) {
  const ix = game.modules;
  const passable = (x, z, lv) => {
    if (lv === 0) return game.walkable(x, z);
    const m = ix.tile(x, z, lv);
    return !!m && (m.m === 'm_floor' || m.m === 'm_stairs') && !ix.furnished(x, z, lv);
  };
  const step = (ax, az, bx, bz, lv) => {
    if (ix.wallOn(ax, az, bx, bz, lv)) return false;
    // In and out of stairs only along their run.
    for (const [sx, sz, ox, oz] of [[ax, az, bx, bz], [bx, bz, ax, az]]) {
      const s = ix.stairsAt(sx, sz, lv);
      if (s) { const [bkx, bkz] = stairsEnds(s).back; if (ox !== bkx || oz !== bkz) return false; }
    }
    return true;
  };
  const links = (x, z, lv) => {
    const out = [];
    const up = ix.stairsAt(x, z, lv);
    if (up) {
      const [lx, lz, ll] = stairsEnds(up).landing;
      if (passable(lx, lz, ll) && !ix.stairsAt(lx, lz, ll) && !ix.wallOn(x, z, lx, lz, ll)) out.push([lx, lz, ll]);
    }
    if (lv > 0) for (let d = 0; d < 4; d++) {
      const [dx, dz] = DIRS[d];
      const s = ix.stairsAt(x - dx, z - dz, lv - 1);
      if (s && (s.dir ?? 0) === d && !ix.wallOn(s.x, s.z, x, z, lv)) out.push([s.x, s.z, lv - 1]);
    }
    return out;
  };
  return { passable, step, links, stairs: (x, z, lv) => ix.stairsAt(x, z, lv) };
}

// Height the forester stands at, for a position and storey. On stairs the
// height follows the run, so walking up is a smooth climb.
export function standHeight(game, x, z, lv) {
  const ix = game.modules;
  const tx = Math.floor(x), tz = Math.floor(z);
  for (const l of [lv, lv - 1]) {
    const s = l >= 0 ? ix.stairsAt(tx, tz, l) : null;
    if (!s) continue;
    const fx = x - tx, fz = z - tz;
    const u = [1 - fz, fx, fz, 1 - fx][s.dir ?? 0];
    return s.y + s.lv * LEVEL_H + FLOOR_T + Math.min(1, Math.max(0, u)) * LEVEL_H;
  }
  if (lv > 0) {
    const m = ix.tile(tx, tz, lv);
    if (m) return m.y + lv * LEVEL_H + FLOOR_T;
  }
  return null; // the ground: the caller uses terrain, decks and bridges
}

// Is a piece held up, given the index (which may exclude a piece being removed)?
export function supported(ix, m) {
  const role = roleOf(m), lv = m.lv;
  const wallish = (e, l) => { const p = ix.edge(e.x, e.z, e.side, l); return p && WALLISH.has(roleOf(p)) ? p : null; };
  if (role === 'floor' || role === 'stairs') return lv === 0 || tileEdges(m.x, m.z).some((e) => wallish(e, lv - 1));
  if (role === 'furniture') return ix.tile(m.x, m.z, lv)?.m === 'm_floor';
  if (role === 'roof') return lv >= 1 && tileEdges(m.x, m.z).some((e) => wallish(e, lv - 1));
  if (role === 'rail') return edgeTiles(m.x, m.z, m.side).some(([x, z]) => ix.tile(x, z, lv)?.m === 'm_floor');
  // walls, windows, doors
  return lv === 0 || !!wallish(m, lv - 1);
}

// Work out where a piece would go for a pointer on tile (x, z), side or dir.
// Returns { ok, reason, piece, note, better } – piece has its level and base
// height filled in; `note` is advice, and `better` { x, z, dir } a spot for
// stairs that would otherwise be in the way of a door.
export function planModule(game, id, x, z, sideOrDir, mat, quiet = false) {
  const def = BUILDING_BY_ID[id];
  if (!def?.module) return { ok: false, reason: 'Not a building piece' };
  if (def.role === 'furniture') return planFurniture(game, def, x, z, sideOrDir, mat);
  const ix = game.modules;
  const top_lv = maxWallLevel(game.state);
  const piece = { m: id, x, z, mat: mat || def.slot.options[0], lv: 0 };
  if (def.module === 'edge') Object.assign(piece, canonEdge(x, z, sideOrDir));
  else if (def.role === 'roof') piece.dir = sideOrDir;

  // Auto level: walls stack, floors go on the lowest free supported storey,
  // roofs sit on top of the highest wall around the tile.
  if (def.role === 'roof') {
    let top = -1;
    for (const e of tileEdges(x, z)) for (let l = 0; l <= top_lv; l++) { const p = ix.edge(e.x, e.z, e.side, l); if (p && WALLISH.has(roleOf(p))) top = Math.max(top, l); }
    if (top < 0) return { ok: false, reason: 'A roof needs walls to rest on', piece };
    piece.lv = top + 1;
  } else {
    if (def.role === 'stairs') piece.dir = sideOrDir ?? 0;
    const max = def.role === 'floor' ? top_lv + 1 : top_lv;
    let found = -1;
    for (let l = 0; l <= max; l++) {
      const taken = def.module === 'tile' ? ix.tile(piece.x, piece.z, l) : ix.edge(piece.x, piece.z, piece.side, l);
      if (taken) continue;
      // The space over stairs stays open: no floor right above them, and
      // stairs need that space free when they go in.
      if (def.module === 'tile' && l > 0 && ix.stairsAt(piece.x, piece.z, l - 1)) continue;
      if (def.role === 'stairs' && ix.tile(piece.x, piece.z, l + 1)) continue;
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
  // Stairs may go in before the floor they reach, but say what they still need.
  let note = '', better = null;
  if (def.role === 'stairs') {
    const { back, landing } = stairsEnds(piece);
    const top = ix.tile(landing[0], landing[1], landing[2]);
    const door = doorTrouble(ix, piece);
    if (ix.wallOn(back[0], back[1], piece.x, piece.z, piece.lv)) note = 'A wall blocks the foot · turn them';
    else if (door) note = door === 'foot' ? 'The door would open straight onto the stairs' : 'The stairs would block a door';
    else if (top?.m !== 'm_floor') note = 'Needs a floor where they arrive';
    if (!note && [back, landing].some((a) => ix.furnished(...a))) note = 'Furniture stands in the way';
    if (door && !quiet) better = betterStairs(game, piece);
  } else if (def.role === 'door') {
    for (const [tx, tz] of tiles) {
      const st = ix.stairsAt(tx, tz, piece.lv);
      const trouble = st && doorTrouble(ix, st, piece);
      if (trouble) note = trouble === 'foot' ? 'Opens straight onto the stairs' : 'The stairs block this side';
      else if (ix.furnished(tx, tz, piece.lv)) note ||= 'Furniture stands in the way';
    }
  }
  return { ok: true, piece, note, better };
}

// Furniture goes on a floor of the storey the forester is on, and never where
// it would bar a door or the stairs, or on top of somebody.
function planFurniture(game, def, x, z, dir, mat) {
  const ix = game.modules, p = game.state.player, lv = p.lv || 0, floor = ix.tile(x, z, lv);
  const piece = { m: def.id, x, z, dir: (dir ?? 0) % 4, mat: mat || def.slot.options[0], lv };
  const no = (reason) => ({ ok: false, reason, piece });
  if (floor?.m !== 'm_floor') return no(lv ? 'Furniture needs a floor, on the storey you are on' : 'Furniture needs a floor to stand on');
  piece.y = floor.y;
  if (ix.furniture(x, z, lv)) return no('Something already stands here');
  if (!isKnown(game.state, def)) return no('Not yet discovered');
  if (def.flat) return { ok: true, piece, note: '', better: null };
  const people = game.visitors?.people() ?? [];
  if (Math.floor(p.x) === x && Math.floor(p.z) === z) return no('You are standing here');
  if (!lv && people.some((v) => Math.floor(v.x) === x && Math.floor(v.z) === z)) return no('Somebody is standing here');
  if (tileEdges(x, z).some((e) => { const m = ix.edge(e.x, e.z, e.side, lv); return m && roleOf(m) === 'door'; })) return no('Keep the doorway clear');
  for (const [dx, dz] of DIRS) for (const l of [lv, lv - 1]) {
    const st = l >= 0 && ix.stairsAt(x + dx, z + dz, l);
    if (st && Object.values(stairsEnds(st)).some(([a, b, c]) => a === x && b === z && c === lv)) return no('Keep the stairs clear');
  }
  return { ok: true, piece, note: '', better: null };
}
// The way a piece would naturally face here: chairs towards a table, shelves
// and beds with their back to a wall. Null if any way is as good.
export function wayToFace(game, id, x, z) {
  const ix = game.modules, lv = game.state.player.lv || 0;
  for (let d = 0; d < 4; d++) { // the back is towards DIRS[d]
    const [dx, dz] = DIRS[d];
    if (id === 'f_chair' && ix.furniture(x - dx, z - dz, lv)?.m === 'f_table') return d;
    if (['f_shelf', 'f_bed', 'f_stove'].includes(id) && ix.wallOn(x, z, x + dx, z + dz, lv)) return d;
  }
  return null;
}
// A quarter turn, where it stands.
export function turnFurniture(game, m) { m.dir = ((m.dir ?? 0) + 1) % 4; game.emit('moduleTurned', { module: m }); }

// The tiles of the room around (x, z): everything reachable on that storey
// without passing a wall, window, rail or door. Null when it is not closed in.
const ROOM_MAX = 80;
function roomAround(ix, x, z, lv, skip = null) {
  const seen = new Map([[`${x},${z}`, [x, z]]]), queue = [[x, z]];
  while (queue.length) {
    const [ax, az] = queue.pop();
    for (const [dx, dz] of DIRS) {
      const bx = ax + dx, bz = az + dz, k = `${bx},${bz}`;
      if (seen.has(k) || (skip && skip[0] === bx && skip[1] === bz)) continue;
      const e = edgeBetween(ax, az, bx, bz), m = ix.edge(e.x, e.z, e.side, lv);
      if (m) continue;
      seen.set(k, [bx, bz]); queue.push([bx, bz]);
      if (seen.size > ROOM_MAX) return null;
    }
  }
  return seen;
}

// Do these stairs get in the way of a door? 'foot': the door opens onto the
// first step, so the rest of the room is cut off. 'side': the door is blocked.
function doorTrouble(ix, stairs, extraDoor = null) {
  const { back } = stairsEnds(stairs);
  const isDoor = (e) => {
    if (extraDoor && extraDoor.lv === stairs.lv && e.x === extraDoor.x && e.z === extraDoor.z && e.side === extraDoor.side) return true;
    const m = ix.edge(e.x, e.z, e.side, stairs.lv); return !!m && roleOf(m) === 'door';
  };
  const foot = edgeBetween(back[0], back[1], stairs.x, stairs.z);
  for (const e of tileEdges(stairs.x, stairs.z)) {
    if (e.x === foot.x && e.z === foot.z && e.side === foot.side) continue;
    if (isDoor(e)) return 'side';
  }
  // Outside, stairs that start at a door are simply a way up.
  return isDoor(foot) && roomAround(ix, stairs.x, stairs.z, stairs.lv) ? 'foot' : null;
}

// A place for the stairs in the same room that keeps every door clear and as
// much of the floor in reach as possible; the nearest of the best.
function betterStairs(game, piece) {
  const ix = game.modules, room = roomAround(ix, piece.x, piece.z, piece.lv);
  if (!room) return null;
  let best = null;
  for (const [x, z] of room.values()) for (let dir = 0; dir < 4; dir++) {
    const plan = planModule(game, 'm_stairs', x, z, dir, piece.mat, true);
    if (!plan.ok || plan.piece.lv !== piece.lv || doorTrouble(ix, plan.piece)) continue;
    const { back, landing } = stairsEnds(plan.piece);
    if (!room.has(`${back[0]},${back[1]}`) || !room.has(`${landing[0]},${landing[1]}`) || ix.wallOn(x, z, landing[0], landing[1], piece.lv)) continue;
    const floor = ix.tile(...landing);
    if (floor ? floor.m !== 'm_floor' : !supported(ix, { m: 'm_floor', x: landing[0], z: landing[1], lv: landing[2] })) continue;
    const reach = roomAround(ix, back[0], back[1], piece.lv, [x, z])?.size ?? 0;
    const score = reach * 10 - Math.hypot(x - piece.x, z - piece.z);
    if (!best || score > best.score) best = { x, z, dir, score };
  }
  return best && { x: best.x, z: best.z, dir: best.dir };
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
  const { cost, saved } = moduleCost(game.state, def, plan.piece.mat);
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
  if (saved) m.saved = saved; // Architecture 4: one board fewer was used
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
  return orphan ? { ok: false, reason: isFurniture(orphan) ? `The ${BUILDING_BY_ID[orphan.m].name.toLowerCase()} stands on it` : `The ${BUILDING_BY_ID[orphan.m].name.toLowerCase()} above rests on it` } : { ok: true };
}

export function removeModule(game, id) {
  const s = game.state;
  const m = s.modules.find((x) => x.id === id);
  if (!m) return { ok: false, reason: 'Already gone' };
  const c = canRemoveModule(game, m);
  if (!c.ok) return c;
  s.modules.splice(s.modules.indexOf(m), 1);
  game.modules.remove(m);
  const def = BUILDING_BY_ID[m.m], back = buildingCost(def, m.mat);
  if (m.saved && def.slot) back[`${m.mat}_${def.slot.tag}`] -= m.saved;
  for (const [item, n] of Object.entries(back)) addItem(game, item, n, 'refund');
  if (m.on) putAway(game, m);
  game.emit('moduleRemoved', { module: m });
  return { ok: true };
}

// World-space placement of a piece: centre position and rotation about y.
// What a roof tile looks like among its neighbours; `at` finds the piece on a
// tile. A slope goes on climbing over the tiles behind it (`up`), and it is
// boarded up on the sides, and at its high back, where no roof goes on.
const STEPS = 4; // longer slopes begin again from the eaves
export function roofShape(m, at) {
  const d = m.dir ?? 0, dirOf = (o) => o.dir ?? 0;
  const roof = (p, dir, n) => { const [dx, dz] = DIRS[dir], o = at(p.x + dx * n, p.z + dz * n, m.lv); return o?.m === 'm_roof' && Math.abs((o.y ?? 0) - (m.y ?? 0)) < 0.01 ? o : null; };
  const up = (p) => { let n = 0; for (let o; (o = roof(p, dirOf(p), n + 1)) && dirOf(o) === dirOf(p);) n++; return n % STEPS; };
  const mine = up(m), open = (dir) => { const o = roof(m, dir, 1); return !(o && dirOf(o) === d && up(o) === mine); };
  const behind = roof(m, (d + 2) % 4, 1);
  const back = !behind || (dirOf(behind) === d ? mine === STEPS - 1 : dirOf(behind) !== (d + 2) % 4 || up(behind) < mine);
  return { up: mine, right: open((d + 1) % 4), left: open((d + 3) % 4), back };
}

export function moduleTransform(m) {
  const def = BUILDING_BY_ID[m.m];
  const y = m.y + m.lv * LEVEL_H;
  if (def.module === 'tile') return { x: m.x + 0.5, y, z: m.z + 0.5, ry: m.dir !== undefined ? -(m.dir ?? 0) * Math.PI / 2 : 0 };
  return m.side === 0 ? { x: m.x + 0.5, y, z: m.z, ry: 0 } : { x: m.x, y, z: m.z + 0.5, ry: Math.PI / 2 };
}

