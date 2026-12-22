// A house marked out on the ground and filled in as the timber comes. Pure.
//
// `state.frame` = { code, x, z, y }: a house plan (systems/blueprints.js) and
// where its north-west corner stands. One at a time in each valley. What is
// already built is simply whatever stands in the plan's places, so pieces set
// by hand count too, and nothing is lost if the marking is taken away.
import { BUILDING_BY_ID } from '../data/buildings.js';
import { decodePlan, encodePlan, planHouse } from './blueprints.js';
import { keyOf, supported, touchedTiles } from './modules.js';
import { hasAll, removeItems, addXp, discover } from './progress.js';
import { moduleCost } from './perks.js';

// The whole plan, standing where it was marked out; [] if there is none.
export function framePieces(game) {
  const f = game.state.frame;
  if (!f) return [];
  if (game.frameCache?.f !== f) {
    const d = decodePlan(f.code);
    game.frameCache = { f, name: d.plan?.name ?? '', pieces: d.ok ? d.plan.pieces.map((m) => ({ ...m, x: m.x + f.x, z: m.z + f.z, y: f.y })) : [] };
  }
  return game.frameCache.pieces;
}
export const piecesLeft = (game) => framePieces(game).filter((m) => !game.modules.slots.has(keyOf(m)));

export function markOut(game, plan, x, z) {
  const site = planHouse(game, plan, x, z);
  if (!site.ok) return site;
  game.state.frame = { code: encodePlan(plan), x, z, y: site.y };
  game.emit('frame', {});
  return { ok: true };
}
export function unmark(game) { game.state.frame = null; game.emit('frame', {}); }

// Whether a tile lies where the house will stand: wild seeds keep off it.
export const inFrame = (game, x, z) => framePieces(game).some((m) => touchedTiles(m).some(([tx, tz]) => tx === x && tz === z));

// { name, total, left, cost } – `cost` is what the rest will take.
export function frameStatus(game) {
  const all = framePieces(game), left = piecesLeft(game), cost = {};
  for (const m of left) for (const [k, n] of Object.entries(moduleCost(game.state, BUILDING_BY_ID[m.m], m.mat).cost)) cost[k] = (cost[k] || 0) + n;
  return { name: game.frameCache?.name ?? '', total: all.length, left: left.length, cost };
}

function blocked(game, m) {
  for (const [x, z] of touchedTiles(m)) {
    const i = z * game.terrain.W + x, t = game.index.trees.get(i);
    if (m.lv === 0 && t) return t.stump ? 'A stump is in the way' : 'A tree is in the way';
    if (game.index.buildings.has(i)) return 'Something else stands in the way';
  }
  return null;
}

// Set every piece there is timber for and something to stand on, from the
// ground up. Returns { ok, built, done, reason }.
export function buildOn(game) {
  const s = game.state, made = [];
  let reason = null, xp = 0;
  // The plan is in building order, but a wall may have to wait for a later one.
  for (let again = true; again;) {
    again = false;
    for (const p of piecesLeft(game)) {
      const def = BUILDING_BY_ID[p.m], { cost, saved } = moduleCost(s, def, p.mat);
      const why = blocked(game, p);
      if (why) { reason = why; continue; }
      if (!supported(game.modules, p)) continue;
      if (!hasAll(s, cost)) { reason ??= 'Not enough materials'; continue; }
      removeItems(game, cost);
      const m = { id: s.nextId++, ...p, day: s.time.day, ...(saved ? { saved } : {}) };
      s.modules.push(m); game.modules.add(m); made.push(m); again = true;
      s.stats.built[m.m] = (s.stats.built[m.m] || 0) + 1; xp += def.xp;
    }
  }
  const done = !piecesLeft(game).length, name = game.frameCache?.name ?? '';
  if (!made.length && !done) return { ok: false, built: 0, done, reason };
  addXp(game, 'architecture', xp);
  if (made.length) { discover(game, 'freebuild', { title: 'Free building', kind: 'building', xp: 8 }); game.emit('houseBuilt', { modules: made }); }
  if (done) { s.frame = null; game.emit('houseDone', { name }); }
  game.emit('frame', {});
  return { ok: true, built: made.length, done, reason };
}
