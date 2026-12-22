// Restoring worn places (data/restoration.js). Pure.
//
// Each world has up to four, chosen from its seed the first time it is loaded:
// open grass, away from the start, the landmarks and each other, and never
// where the player has built. `state.sites` = [{ id, x, z, heal, done }].
// `heal` only ever rises, so felling a tree later undoes nothing.
import { TILE } from '../core/worldgen.js';
import { mulberry32 } from '../core/rng.js';
import { SITES, SITE_BY_ID, SITE_R } from '../data/restoration.js';
import { placeOf } from './travel.js';
import { addXp, discover } from './progress.js';

const WEIGHT = [0.3, 0.55, 0.8, 1, 1]; // how much a tree of each stage gives the ground
const REACH = Math.ceil(SITE_R);
const tiles = (x, z, r = SITE_R) => { const out = []; for (let dz = -REACH; dz <= REACH; dz++) for (let dx = -REACH; dx <= REACH; dx++) if (Math.hypot(dx, dz) <= r) out.push([x + dx, z + dz]); return out; };

export function chooseSites(game) {
  const s = game.state, t = game.terrain, rnd = mulberry32(s.seed ^ 0x51ce5);
  const untouched = !s.playTime && !s.buildings.length;
  const pois = Object.values(t.pois), chosen = [];
  for (const def of SITES.filter((d) => (d.place ?? 'vale') === placeOf(s).id)) {
    let best = null;
    for (let z = 5; z < t.H - 5; z++) for (let x = 5; x < t.W - 5; x++) {
      const luck = rnd() * 3; // drawn for every tile, so the choice depends on the seed alone
      if (Math.hypot(x - t.start.x, z - t.start.z) < 9.5) continue;
      if (pois.some((p) => Math.hypot(x - p.x, z - p.z) < 6) || chosen.some((c) => Math.hypot(x - c.x, z - c.z) < 9)) continue;
      let trees = 0, ok = true;
      for (const [tx, tz] of tiles(x, z)) {
        const i = tz * t.W + tx;
        if (t.tiles[i] !== TILE.GRASS || t.region[i] !== def.region || t.elevTile[i] > t.treeLine || game.index.buildings.has(i) || game.modules.tiles.has(i)) { ok = false; break; }
        if (game.index.trees.has(i)) trees++;
      }
      if (ok && (!best || trees + luck < best.score)) best = { x, z, score: trees + luck };
    }
    if (best) chosen.push({ id: def.id, x: best.x, z: best.z, heal: 0, done: false });
  }
  // A new world has bare ground there. In an older one nothing is taken away:
  // the trees that already stand simply count.
  if (untouched) for (const c of chosen) for (const [x, z] of tiles(c.x, c.z)) {
    const tree = game.treeAt(x, z);
    if (tree) { s.trees.splice(s.trees.indexOf(tree), 1); game.index.trees.delete(z * t.W + x); }
  }
  return chosen;
}

export const siteAt = (state, x, z, r = SITE_R) => state.sites?.find((c) => Math.hypot(x - c.x - 0.5, z - c.z - 0.5) <= r + 0.3) ?? null;
// Wild seeds do not take in worn ground.
export const isWorn = (state, x, z) => { const c = siteAt(state, x + 0.5, z + 0.5); return !!c && !c.done; };

// What grows on a site now: { trees, kinds, grown } and what it asks for.
export function siteStatus(game, c) {
  const def = SITE_BY_ID[c.id], kinds = new Set();
  let trees = 0, grown = 0;
  for (const [x, z] of tiles(c.x, c.z)) {
    const t = game.treeAt(x, z);
    if (!t || t.stump) continue;
    trees++; grown += WEIGHT[t.stage]; kinds.add(t.sp);
  }
  // Too few kinds, and it stops just short of healed.
  const k = Math.min(1, grown / def.trees);
  return { trees, kinds: kinds.size, needTrees: def.trees, needKinds: def.kinds, heal: kinds.size >= def.kinds ? k : Math.min(0.8, k) };
}

export function updateRestoration(game, dt) {
  game.siteTimer = (game.siteTimer || 0) - dt;
  if (game.siteTimer > 0) return;
  game.siteTimer = 1;
  const s = game.state, p = s.player;
  for (const c of s.sites ?? []) {
    if (c.done) continue;
    const def = SITE_BY_ID[c.id];
    if (Math.hypot(p.x - c.x - 0.5, p.z - c.z - 0.5) < SITE_R + 1) discover(game, `site:${c.id}`, { title: def.name, kind: 'site', xp: 8 });
    const heal = Math.max(c.heal, siteStatus(game, c).heal);
    if (heal > c.heal) { c.heal = heal; game.emit('healing', { site: c }); }
    if (c.heal >= 1) {
      c.done = true; c.day = s.time.day;
      discover(game, `site:${c.id}`, { title: def.name, kind: 'site', xp: 8 });
      addXp(game, 'cultivation', 40);
      s.stats.restored = (s.stats.restored || 0) + 1;
      game.emit('restored', { site: c, def });
    }
  }
}
