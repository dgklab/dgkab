// Construction: placement rules, costs, building and demolishing.
import { BUILDING_BY_ID, BUILDINGS, buildingCost, footprint } from '../data/buildings.js';
import { TILE } from '../core/worldgen.js';
import { hasAll, removeItems, addItem, addXp, isKnown, discover, checkUnlocks } from './progress.js';
import { moveIn } from './folk.js';
import { offcuts } from './perks.js';
import { takeBest, addGraded } from './quality.js';
import { takeGrown } from './grown.js';
import { noteNeighbours } from './neighbours.js';
import { hasBrook, bedOf } from './brook.js';
import { frontOf } from './turning.js';
import { costOn, stonesAt, less } from './oldyard.js';

export function visibleBuildings(state) { return BUILDINGS.filter((b) => isKnown(state, b)); }

// Tiles covered by a building whose min corner is (x, z).
export function tilesOf(def, x, z, rot) {
  const [w, d] = footprint(def, rot);
  const out = [];
  for (let dz = 0; dz < d; dz++) for (let dx = 0; dx < w; dx++) out.push([x + dx, z + dz]);
  return out;
}

export function canPlace(game, defId, x, z, rot = 0, ignoreId = null) {
  const def = BUILDING_BY_ID[defId];
  const t = game.terrain;
  const tiles = tilesOf(def, x, z, rot);
  const mode = def.place || 'land';
  let water = 0;
  for (const [tx, tz] of tiles) {
    if (tx < 1 || tz < 1 || tx >= t.W - 1 || tz >= t.H - 1) return { ok: false, reason: 'Too close to the edge of the vale' };
    const tile = t.tiles[tz * t.W + tx];
    if (tile === TILE.WATER) water++;
    if (game.reserved.has(tz * t.W + tx)) return { ok: false, reason: 'A landmark stands here' };
    if (game.index.trees.has(tz * t.W + tx)) return { ok: false, reason: 'A tree is in the way' };
    const b = game.buildingAt(tx, tz);
    if (b && b.id !== ignoreId) return { ok: false, reason: 'Something is already built here' };
    if (game.modules?.touches(tx, tz)) return { ok: false, reason: 'Something is already built here' };
    if (hasBrook(game, tx, tz)) return { ok: false, reason: 'The brook runs here' };
  }
  if (mode === 'land') {
    if (water) return { ok: false, reason: 'Needs dry ground' };
    for (const [tx, tz] of tiles) if (t.tiles[tz * t.W + tx] === TILE.ROCK && def.size[0] * def.size[1] > 1) return { ok: false, reason: 'Too rocky to build on' };
    const hs = tiles.flatMap(([tx, tz]) => [game.heightAt(tx, tz), game.heightAt(tx + 1, tz + 1), game.heightAt(tx + 1, tz), game.heightAt(tx, tz + 1)]);
    if (Math.max(...hs) - Math.min(...hs) > 1.4) return { ok: false, reason: 'The ground is too steep' };
  } else if (mode === 'waterside') {
    if (water) return { ok: false, reason: 'The house itself needs dry ground' };
    const a = -rot * Math.PI / 2, fx = Math.round(Math.sin(a)), fz = Math.round(Math.cos(a)), own = new Set(tiles.map(([tx, tz]) => tz * t.W + tx));
    const front = tiles.filter(([tx, tz]) => !own.has((tz + fz) * t.W + tx + fx)).filter(([tx, tz]) => t.tiles[(tz + fz) * t.W + tx + fx] === TILE.WATER);
    if (!front.length) return { ok: false, reason: def.effect === 'mill' ? 'Turn the wheel towards water' : 'Turn the front towards water' };
  } else if (mode === 'brookside') {
    if (water) return { ok: false, reason: 'Needs dry ground' };
    const [fx, fz] = frontOf(rot), i = (z + fz) * t.W + x + fx;
    if (!hasBrook(game, x + fx, z + fz)) return { ok: false, reason: 'Beside the brook, with the wheel in the water' };
    if (i === game.state.brook.spring || !bedOf(game.state.brook).get(i).outs.length) return { ok: false, reason: 'The water stands still here' };
  } else if (mode === 'bridge') {
    const ends = [tiles[0], tiles[tiles.length - 1]];
    if (ends.some(([tx, tz]) => t.tiles[tz * t.W + tx] === TILE.WATER)) return { ok: false, reason: 'Both ends must rest on land' };
    if (!water) return { ok: false, reason: 'A bridge must cross water' };
  } else if (mode === 'dock') {
    const [fx, fz] = tiles[0];
    if (t.tiles[fz * t.W + fx] === TILE.WATER) return { ok: false, reason: 'The dock must start on the shore' };
    if (water < 2) return { ok: false, reason: 'A dock must reach out over the water' };
  }
  return { ok: true };
}

// Which piece of dry land every tile belongs to, trees or no trees, and how
// big each piece is. The ground never changes, so it is worked out once.
export function lands(game) {
  if (game.lands) return game.lands;
  const t = game.terrain, of = new Int32Array(t.W * t.H).fill(-1), sizes = [];
  const dry = (i) => t.tiles[i] !== TILE.WATER && !game.blockedPoi.has(i);
  for (let i = 0; i < of.length; i++) {
    if (of[i] >= 0 || !dry(i)) continue;
    const id = sizes.length, queue = [i]; of[i] = id;
    for (let k = 0; k < queue.length; k++) {
      const q = queue[k], x = q % t.W;
      for (const n of [x > 0 ? q - 1 : -1, x < t.W - 1 ? q + 1 : -1, q - t.W, q + t.W]) if (n >= 0 && n < of.length && of[n] < 0 && dry(n)) { of[n] = id; queue.push(n); }
    }
    sizes.push(queue.length);
  }
  return (game.lands = { of, sizes });
}
// Does a bridge here lead somewhere new, or only across a pond to where you
// could have walked? Both ends must be on land worth the name.
export function leadsAcross(game, x, z, rot) {
  const { of, sizes } = lands(game), tiles = tilesOf(BUILDING_BY_ID.bridge, x, z, rot), W = game.terrain.W;
  const [a, b] = [tiles[0], tiles.at(-1)].map(([tx, tz]) => of[tz * W + tx]);
  return a >= 0 && b >= 0 && a !== b && Math.min(sizes[a], sizes[b]) >= 40;
}

export function place(game, defId, x, z, rot = 0, slotSpecies = null) {
  const def = BUILDING_BY_ID[defId];
  if (!def) throw new Error(`Unknown building ${defId}`);
  if (!isKnown(game.state, def)) return { ok: false, reason: 'Not yet discovered' };
  const sp = def.slot ? (slotSpecies || def.slot.options[0]) : null;
  const cost = costOn(game, def, sp, x, z, rot); // less on old stones (systems/oldyard.js)
  if (!hasAll(game.state, cost)) return { ok: false, reason: 'Not enough materials' };
  const c = canPlace(game, defId, x, z, rot);
  if (!c.ok) return c;
  removeItems(game, cost);
  const s = game.state;
  const b = { id: s.nextId++, type: defId, x, z, rot, mat: sp, day: s.time.day };
  // The finest timber set aside for this species goes into the build.
  if (sp) { const g = takeBest(s, sp); if (g) b.grade = g; const day = takeGrown(s, sp, def.slot.count); if (day !== null) b.sown = day; }
  s.buildings.push(b);
  game.indexBuilding(b); if (stonesAt(game, defId, x, z, rot)) b.less = 1; // taken down again it gives back what it took
  const n = (s.stats.built[defId] || 0);
  s.stats.built[defId] = n + 1;
  // Full mastery for the first few of each kind, then a trickle – rewards
  // variety and beautiful layouts rather than spamming one object.
  addXp(game, 'architecture', n < 3 ? def.xp : Math.ceil(def.xp * 0.1));
  discover(game, `building:${defId}`, { title: def.name, kind: 'building', xp: 3 });
  const kindling = offcuts(s, def);
  if (kindling) addItem(game, 'kindling', kindling, 'offcuts');
  game.emit('built', { building: b, def });
  if (b.sown !== undefined && !s.stats.ownTimber) { s.stats.ownTimber = 1; game.emit('ownTimber', { building: b, def }); }
  noteNeighbours(game, b);
  if (def.settler) moveIn(game, b);
  checkUnlocks(game); // e.g. free building opens up with the first workshop
  return { ok: true, building: b };
}

export function demolish(game, buildingId) {
  const s = game.state;
  const i = s.buildings.findIndex((b) => b.id === buildingId);
  if (i < 0) return false;
  const b = s.buildings[i];
  const def = BUILDING_BY_ID[b.type];
  if (def.settler) return false; // somebody lives there; it can be moved
  s.buildings.splice(i, 1);
  game.unindexBuilding(b);
  for (const [id, n] of Object.entries(b.less ? less(buildingCost(def, b.mat)) : buildingCost(def, b.mat))) addItem(game, id, n, 'refund');
  if (b.grade) addGraded(s, b.mat, b.grade);
  game.emit('demolished', { building: b, def });
  return true;
}

export function rotateBuilding(game, buildingId) {
  const b = game.state.buildings.find((x) => x.id === buildingId);
  if (!b) return false;
  const def = BUILDING_BY_ID[b.type];
  const rot = (b.rot + 1) % 4;
  if (!canPlace(game, b.type, b.x, b.z, rot, b.id).ok) return false;
  game.unindexBuilding(b); b.rot = rot; game.indexBuilding(b);
  game.emit('rebuilt', { building: b, def });
  return true;
}

// Take it up and set it down somewhere else, as it is. It costs nothing: trying
// things out is the point. What reaches into the water stays where it is.
export const canMove = (def) => !!def && !def.module && !['bridge', 'dock'].includes(def.place);
export function moveBuilding(game, buildingId, x, z, rot = 0) {
  const b = game.state.buildings.find((q) => q.id === buildingId), def = BUILDING_BY_ID[b?.type];
  if (!b || !canMove(def)) return { ok: false, reason: 'It stays where it is' };
  const c = canPlace(game, b.type, x, z, rot, b.id);
  if (!c.ok) return c;
  const from = { x: b.x, z: b.z, rot: b.rot };
  game.unindexBuilding(b); game.emit('lifted', { building: b, def });
  Object.assign(b, { x, z, rot }); game.indexBuilding(b);
  if (from.x !== x || from.z !== z || from.rot !== rot) game.state.stats.moved = (game.state.stats.moved || 0) + 1;
  game.emit('moved', { building: b, def, from });
  noteNeighbours(game, b);
  return { ok: true, building: b };
}
