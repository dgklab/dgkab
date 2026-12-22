// Seasonal plants and the tree in its glory (data/seasonal.js). Pure.
//
// Where the plants grow depends only on the world's seed and which season it
// is, counted from the first. A picked plant is back the next day.
// `state.forage` = { n, picked: { patch: day }, tree, met }.
import { SEASONAL, PATCHES, PER_PATCH } from '../data/seasonal.js';
import { seasonCount } from '../data/world.js';
import { SPECIES_BY_ID } from '../data/species.js';
import { TILE } from '../core/worldgen.js';
import { mulberry32 } from '../core/rng.js';
import { addItem, addXp, discover } from './progress.js';

export const seasonalNow = (state) => SEASONAL[seasonCount(state.time.day) % 4];

function patchesFor(game, n) {
  const t = game.terrain, r = mulberry32((game.state.seed ^ (n * 7919 + 0xf0a6)) >>> 0), out = [];
  for (let guard = 0; guard < 4000 && out.length < PATCHES; guard++) {
    const x = r.int(2, t.W - 3), z = r.int(2, t.H - 3), i = z * t.W + x;
    if (t.tiles[i] !== TILE.GRASS || game.reserved.has(i) || Math.hypot(x - t.start.x, z - t.start.z) < 4) continue;
    if (out.some((p) => Math.hypot(p.x - x, p.z - z) < 3)) continue;
    out.push({ id: out.length, x, z, n: r.int(PER_PATCH[0], PER_PATCH[1]) });
  }
  return out;
}
// One grown tree of the season's kind; which one is new every year.
function chooseGlory(game, n) {
  const s = game.state, sp = SEASONAL[n % 4].sp, st = game.terrain.start, r = mulberry32((s.seed ^ (n * 104729 + 7)) >>> 0);
  const list = s.trees.filter((t) => t.sp === sp && t.stage === 3 && !t.stump && game.regionAt(t.x, t.z) === 0);
  const far = list.filter((t) => Math.hypot(t.x - st.x, t.z - st.z) > 9);
  return (far.length ? r.pick(far) : list.length ? r.pick(list) : null)?.id ?? null;
}

export function updateSeasonal(game, dt) {
  game.seasonalTimer = (game.seasonalTimer || 0) - dt;
  if (game.seasonalTimer > 0) return;
  game.seasonalTimer = 0.5;
  const s = game.state, n = seasonCount(s.time.day);
  if (s.forage?.n !== n) s.forage = { n, picked: {}, tree: chooseGlory(game, n), met: false };
  if (game.patchSeason !== n) { game.patchSeason = n; game.patches = patchesFor(game, n); }
  // What can be seen and picked right now.
  const open = game.patches.filter((p) => !(s.forage.picked[p.id] >= s.time.day) && !game.isOccupied(p.x, p.z));
  const key = `${n}:${open.map((p) => p.id)}`;
  if (key !== game.forageKey) { game.forageKey = key; game.openPatches = open; game.emit('forage', { open, season: SEASONAL[n % 4] }); }
  // The tree in its glory.
  const tree = s.trees.find((t) => t.id === s.forage.tree && !t.stump) ?? null;
  if (tree !== (game.glory?.tree ?? null)) {
    const before = game.glory?.tree ?? null;
    game.glory = tree ? { tree, def: SEASONAL[n % 4] } : null;
    game.emit('glory', { before, tree });
  } else if (tree && game.glory.def !== SEASONAL[n % 4]) game.glory.def = SEASONAL[n % 4];
  if (tree && !s.forage.met && Math.hypot(s.player.x - tree.x - 0.5, s.player.z - tree.z - 0.5) < 4.5) meet(game);
}

// Coming near it for the first time this year. It has shed one branch.
function meet(game) {
  const s = game.state, { def, tree } = game.glory, id = `${def.sp}_figured`;
  s.forage.met = true;
  const first = s.journal[`glory:${def.season}`] === undefined;
  discover(game, `glory:${def.season}`, { title: def.tree.name, kind: 'glory', xp: 20 });
  addItem(game, id, 1, 'glory');
  discover(game, `figured:${def.sp}`, { title: SPECIES_BY_ID[def.sp].figured.name, kind: 'figured', xp: 0 });
  game.emit('gloryMet', { def, tree, first, gift: id });
}

export const patchAt = (game, x, z, r = 0.75) => {
  let best = null, bd = r;
  for (const p of game.openPatches ?? []) { const d = Math.hypot(p.x + 0.5 - x, p.z + 0.5 - z); if (d < bd) { bd = d; best = p; } }
  return best;
};
export function gather(game, patch) {
  const s = game.state;
  if (!game.openPatches?.includes(patch)) return false;
  const def = SEASONAL[s.forage.n % 4];
  s.forage.picked[patch.id] = s.time.day;
  addItem(game, def.plant, patch.n, 'gather');
  addXp(game, 'cultivation', 3);
  s.stats.gathered = (s.stats.gathered || 0) + patch.n;
  discover(game, `plant:${def.plant}`, { title: def.plant, kind: 'plant', xp: 8 });
  game.emit('gathered', { patch, def });
  game.seasonalTimer = 0; updateSeasonal(game, 0);
  return true;
}
