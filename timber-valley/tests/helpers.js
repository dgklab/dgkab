import { layOld } from '../src/systems/oldyard.js';
import { createNewState } from '../src/core/state.js';
import { Game } from '../src/core/game.js';
import { strike } from '../src/systems/forest.js';
import { canPlace, place } from '../src/systems/construction.js';
import { BUILDING_BY_ID } from '../src/data/buildings.js';

import { mulberry32 } from '../src/core/rng.js';

export function newGame(seed = 12345) {
  const g = new Game(createNewState({ seed }), { dayLength: 720 });
  g.rnd = mulberry32(seed + 1); // deterministic tests
  return g;
}

// Fell one mature tree of a species, wherever it is. Returns yields or null.
export function fellOne(g, sp) {
  const tree = g.state.trees.find((t) => t.sp === sp && !t.stump && t.stage >= 3);
  if (!tree) return null;
  for (let i = 0; i < 200; i++) { const r = strike(g, tree, false); if (r.felled) return r.yields; }
  throw new Error('tree never fell');
}

// Find a spot the building can go (searching outward from the start).
export function findSpot(g, type, rot = 0, region = 0) {
  const t = g.terrain;
  const cands = [];
  for (let z = 1; z < t.H - 1; z++) for (let x = 1; x < t.W - 1; x++) cands.push([x, z]);
  cands.sort((a, b) => Math.hypot(a[0] - t.start.x, a[1] - t.start.z) - Math.hypot(b[0] - t.start.x, b[1] - t.start.z));
  for (const [x, z] of cands) {
    if (BUILDING_BY_ID[type].place !== 'bridge' && t.region[z * t.W + x] !== region) continue;
    if (canPlace(g, type, x, z, rot).ok) return [x, z];
  }
  return null;
}

export function build(g, type, mat) {
  for (const rot of [0, 1]) {
    const spot = findSpot(g, type, rot);
    if (spot) {
      const r = place(g, type, spot[0], spot[1], rot, mat);
      if (r.ok) return r.building;
      throw new Error(`could not build ${type}: ${r.reason}`);
    }
  }
  throw new Error(`no spot for ${type}`);
}

export function run(g, seconds, step = 1) { for (let t = 0; t < seconds; t += step) g.update(step); }

// A valley from before the old yard (systems/oldyard.js): for tests of what comes after it.
export function noYard(g) { g.state.old = null; g.state.goalsDone.g_old = 1; layOld(g); return g; }
