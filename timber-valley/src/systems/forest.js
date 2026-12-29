// The living forest: growth, natural regeneration, felling and planting.
import { onStones } from './oldyard.js';
import { wantsResin } from './ember.js';
import { SPECIES_BY_ID, STAGE_SPROUT, STAGE_MATURE, STAGE_ANCIENT } from '../data/species.js';
import { TOOLS } from '../data/tools.js';
import { makeTree, tooClose, TILE } from '../core/worldgen.js';
import { addItem, addXp, discover, level, count } from './progress.js';
import { GOLDEN_CHANCE } from './perks.js';
import { ANCIENT_AT, comeOfAge } from './waiting.js';
import { keepsOff } from './clearing.js';
import { inFrame } from './outline.js';
import { isWorn } from './restoration.js';
import { noteFelled } from './grown.js';
import { gradeFor, addGraded, GRADES } from './quality.js';
import { oneNewThing } from './materials.js';
import { ageOf, crowding, healthOf, isFigured, knows, noteKnown } from './reading.js';

export const STUMP_SECONDS = 360;      // stumps rot away after this long
const REGEN_INTERVAL = 14;             // seconds between natural seeding attempts
const MAX_TREES = 520;                 // keeps the vale lush but walkable
export const WILD_ANCIENTS = 36;       // wild trees that may be ancient at once: a find, not the rule
export const YOUNG_WANTED = 44;        // a full forest keeps about this many growing trees
const OUT_OF_SIGHT = 26;               // tiles from the player where an old tree may give way

export function bestTool(state) {
  let best = TOOLS[0];
  for (const t of TOOLS) if (count(state, t.id) > 0 && t.tier >= best.tier) best = t;
  return best;
}

export function treeHp(tree) {
  const sp = SPECIES_BY_ID[tree.sp];
  return sp.hardness * (tree.stage === STAGE_ANCIENT ? 2.2 : 1) * (0.85 + tree.scale * 0.15);
}

export function canFell(state, tree) {
  if (tree.stump) return { ok: false, reason: 'stump' };
  if (tree.stage < STAGE_MATURE) return { ok: false, reason: 'young' };
  const sp = SPECIES_BY_ID[tree.sp];
  const tool = bestTool(state);
  if (tool.tier < sp.tier) return { ok: false, reason: 'tool', need: TOOLS.find((t) => t.tier === sp.tier) };
  return { ok: true, tool };
}

// Width of the "clean strike" timing window, in fractions of a swing.
export function cleanWindow(state) {
  const f = level(state, 'forestry');
  return 0.16 + (f >= 2 ? 0.04 : 0) + (f >= 5 ? 0.05 : 0);
}

// One swing against a tree. Returns { felled, progress }.
export function strike(game, tree, clean) {
  const tool = bestTool(game.state);
  const chop = game.chop.get(tree.id) ?? { dmg: 0, hits: 0, clean: 0 };
  chop.dmg += tool.power * (clean ? 2 : 1);
  chop.hits++;
  if (clean) { chop.clean++; game.state.stats.cleanStrikes++; }
  game.chop.set(tree.id, chop);
  const progress = Math.min(1, chop.dmg / treeHp(tree));
  game.emit('strike', { tree, clean, progress, tool });
  if (progress >= 1) return { felled: true, progress, yields: fell(game, tree, chop) };
  return { felled: false, progress };
}

export function fell(game, tree, chop = { hits: 1, clean: 0 }) {
  const s = game.state, rnd = game.rnd;
  const sp = SPECIES_BY_ID[tree.sp];
  const ancient = tree.stage === STAGE_ANCIENT;
  const fl = level(s, 'forestry');
  const yields = {};
  const give = (id, n) => { if (n > 0) yields[id] = (yields[id] || 0) + n; };

  let logs = rnd.int(sp.logs[0], sp.logs[1]) + (ancient ? 1 : ageOf(tree).logs);
  if (ancient) logs *= 2;
  const bonus = fl >= 6 ? 0.3 : fl >= 3 ? 0.15 : 0;
  if (rnd.chance(bonus)) logs++;
  give(`${sp.id}_log`, logs); noteFelled(s, tree, logs);
  give('branch', rnd.int(1, 2));
  give('bark', rnd.int(1, 2));
  if (sp.resin && rnd.chance(sp.resin)) give('resin', rnd.int(1, 2));
  const seedChance = (sp.id === 'silverwood' ? 0.7 : 0.75) + (level(s, 'cultivation') >= 4 ? 0.2 : 0);
  if (rnd.chance(seedChance)) give(`${sp.id}_seed`, rnd.int(1, 2));

  const cleanRatio = chop.hits ? chop.clean / chop.hits : 0;
  const figured = isFigured(s, tree, cleanRatio); // it was there all along (systems/reading.js)
  if (figured) { give(`${sp.id}_figured`, 1); s.stats.figured++; }
  const grade = gradeFor(tree, chop);
  addGraded(s, sp.id, grade);
  s.stats.bestGrade = s.stats.bestGrade ?? {};
  if (grade > (s.stats.bestGrade[sp.id] || 0)) s.stats.bestGrade[sp.id] = grade;

  oneNewThing(s, sp, yields, (lo, hi) => rnd.int(lo, hi));
  if (sp.resin && wantsResin(s)) { yields.resin ??= 1; yields.branch ??= 1; } // for the first lamp
  // A kind you know, and nothing new or rare in it: told in passing.
  const plain = knows(s, sp.id) && !figured && !ancient && Object.keys(yields).every((id) => s.seen[id]);
  for (const [id, n] of Object.entries(yields)) addItem(game, id, n, 'fell');

  s.stats.felled[sp.id] = (s.stats.felled[sp.id] || 0) + 1;
  if (ancient) s.stats.ancientFelled++;
  addXp(game, 'forestry', Math.round(sp.hardness * (ancient ? 3 : 1)));
  discover(game, `species:${sp.id}`, { title: sp.name, kind: 'species' });
  if (figured) discover(game, `figured:${sp.id}`, { title: sp.figured.name, kind: 'figured', xp: 12 });
  if (ancient) discover(game, `ancient:${sp.id}`, { title: `Ancient ${sp.short}`, kind: 'ancient', xp: 20 });
  const firstExquisite = grade === 2 && discover(game, `exquisite:${sp.id}`, { title: `Exquisite ${sp.short}`, kind: 'grade', xp: 6 });

  noteKnown(game, sp.id);
  game.chop.delete(tree.id);
  tree.stump = STUMP_SECONDS; delete tree.mark; delete tree.kept; delete tree.wait;
  game.emit('felled', { tree, yields, figured, ancient, grade, gradeName: GRADES[grade], firstExquisite, plain });
  return yields;
}

export function clearStump(game, tree) {
  if (!tree.stump) return false;
  addItem(game, 'bark', 1, 'stump');
  addXp(game, 'forestry', 1);
  removeTree(game, tree);
  return true;
}

export function removeTree(game, tree) {
  const s = game.state;
  const i = s.trees.indexOf(tree);
  if (i >= 0) s.trees.splice(i, 1);
  game.index.trees.delete(tree.z * game.terrain.W + tree.x);
  game.emit('treeRemoved', { tree });
}

export function canPlant(game, x, z) {
  const t = game.terrain;
  if (x < 1 || z < 1 || x >= t.W - 1 || z >= t.H - 1) return { ok: false, reason: 'Too close to the edge' };
  const tile = t.tiles[z * t.W + x];
  if (tile === TILE.WATER) return { ok: false, reason: 'Seeds won’t grow in water' };
  if (tile === TILE.ROCK) return { ok: false, reason: 'Too rocky here' };
  if (game.isOccupied(x, z)) return { ok: false, reason: 'Something is already here' };
  const p = game.state.player;
  if (Math.floor(p.x) === x && Math.floor(p.z) === z) return { ok: false, reason: 'You are standing there' };
  return { ok: true };
}

export function plant(game, spId, x, z) {
  const seed = `${spId}_seed`;
  if (count(game.state, seed) <= 0) return { ok: false, reason: 'No seeds' };
  const c = canPlant(game, x, z);
  if (!c.ok) return c;
  game.state.inventory[seed]--;
  if (game.state.inventory[seed] <= 0) delete game.state.inventory[seed];
  const tree = makeTree(game.state.nextId++, spId, x, z, STAGE_SPROUT, game.rnd);
  tree.g = 0; tree.planted = true; tree.day = game.state.time.day;
  addTree(game, tree);
  game.state.stats.planted++;
  addXp(game, 'cultivation', 4);
  game.emit('planted', { tree });
  game.emit('inventory', {});
  return { ok: true, tree };
}

// Somebody else puts a seedling in the ground (systems/folk.js).
export function plantFor(game, spId, x, z) {
  if (!canPlant(game, x, z).ok || onStones(game, x, z)) return null;
  const tree = makeTree(game.state.nextId++, spId, x, z, STAGE_SPROUT, game.rnd);
  tree.g = 0; tree.planted = true;
  addTree(game, tree);
  return tree;
}

export function addTree(game, tree) {
  game.state.trees.push(tree);
  game.index.trees.set(tree.z * game.terrain.W + tree.x, tree);
  game.emit('treeAdded', { tree });
}

function growthMultiplier(game, tree) {
  let m = 1;
  if (tree.planted) {
    if (isWorn(game.state, tree.x, tree.z)) m *= 2; // rested ground, and nobody to share it with
    const c = level(game.state, 'cultivation');
    m *= 1 + (c >= 5 ? 0.3 : c >= 3 ? 0.2 : c >= 2 ? 0.1 : 0);
  }
  for (const b of game.state.buildings) {
    if (b.type === 'nursery' && Math.hypot(b.x + 1 - tree.x, b.z + 1 - tree.z) < 5) { m *= 2; break; }
  }
  const eo = game.terrain.pois.elder_oak;
  if (eo && Math.hypot(eo.x - tree.x, eo.z - tree.z) < 6) m *= 1.5;
  return m;
}

// Advance the forest by dt seconds.
export function updateForest(game, dt) {
  const s = game.state, rnd = game.rnd;
  const removals = [];
  // How much room each tree has changes slowly: counted now and then.
  if (!game.room || (game.roomFor -= dt) <= 0) { game.roomFor = dt > 5 ? 120 : 12; game.room = new Map(); for (const t of s.trees) if (!t.stump) game.room.set(t.id, healthOf(crowding(game, t)).grow); }
  for (const tree of s.trees) {
    if (tree.stump) {
      tree.stump -= dt;
      if (tree.stump <= 0) removals.push(tree);
      continue;
    }
    const sp = SPECIES_BY_ID[tree.sp], room = game.room.get(tree.id) ?? 1;
    if (tree.stage < STAGE_MATURE) {
      tree.g += (dt * room * growthMultiplier(game, tree)) / (sp.growSec / 3);
      if (tree.g >= 1) {
        tree.stage++; tree.g = tree.stage >= STAGE_MATURE ? 1 : 0;
        game.emit('grown', { tree });
        if (tree.stage === STAGE_MATURE && tree.planted) {
          addXp(game, 'cultivation', 6);
          // Cultivation 6: now and then a planted tree grows golden. Its
          // timber is always figured.
          if (level(s, 'cultivation') >= 6 && rnd.chance(GOLDEN_CHANCE)) { tree.golden = true; game.emit('golden', { tree }); }
        }
      }
    } else if (tree.stage === STAGE_MATURE) {
      const was = tree.kept && ageOf(tree);
      tree.age += dt * room;
      if (was && ageOf(tree) !== was) game.emit('ripened', { tree, age: ageOf(tree) }); // one you left to grow
      // Very old, undisturbed trees occasionally become ancient.
      if (tree.age > sp.growSec * ANCIENT_AT && (tree.wait === 'ancient' || (rnd.chance(dt / 4000) && (tree.planted || wildAncients(s).length < WILD_ANCIENTS)))) {
        tree.stage = STAGE_ANCIENT;
        game.emit('grown', { tree }); if (tree.kept) game.emit('ripened', { tree, age: { id: 'ancient', name: 'Ancient' } });
        else if (Math.hypot(s.player.x - tree.x, s.player.z - tree.z) < 12) game.emit('notice', { text: `A ${sp.short.toLowerCase()} nearby has become ancient.` });
      }
      if (tree.wait) comeOfAge(game, tree);
    }
  }
  for (const tree of removals) {
    removeTree(game, tree);
    // Stumps sometimes sprout again: the forest heals itself.
    if (!tree.quiet && rnd.chance(0.45) && !game.isOccupied(tree.x, tree.z)) {
      const t = makeTree(s.nextId++, tree.sp, tree.x, tree.z, STAGE_SPROUT, rnd);
      t.g = 0; addTree(game, t);
    }
  }

  game.regenTimer = (game.regenTimer || 0) + dt;
  while (game.regenTimer >= REGEN_INTERVAL) {
    game.regenTimer -= REGEN_INTERVAL;
    naturalSeeding(game);
  }
}

const wildAncients = (s) => s.trees.filter((t) => t.stage === STAGE_ANCIENT && !t.stump && !t.planted);

// A forest that is full and grown would stand still. So now and then, out of
// sight, a wild old tree gives way to a seedling of its own kind. Never one
// the player planted, never a golden one, and an ancient one only when there
// are more of those than there should be.
function renew(game) {
  const s = game.state;
  if (s.trees.filter((t) => t.stump || t.stage < STAGE_MATURE).length >= YOUNG_WANTED) return;
  const far = (t) => Math.hypot(t.x - s.player.x, t.z - s.player.z) > OUT_OF_SIGHT;
  const ancients = wildAncients(s), old = ancients.length > WILD_ANCIENTS ? ancients : s.trees.filter((t) => t.stage === STAGE_MATURE && !t.planted && !t.stump);
  const pool = old.filter((t) => !t.golden && !t.kept && !t.mark && !t.wait && far(t) && !game.chop.has(t.id));
  if (!pool.length) return;
  const tree = game.rnd.pick(pool);
  removeTree(game, tree);
  const t = makeTree(s.nextId++, tree.sp, tree.x, tree.z, STAGE_SPROUT, game.rnd);
  t.g = 0; addTree(game, t);
}

function naturalSeeding(game) {
  const s = game.state, rnd = game.rnd;
  if (s.trees.length >= MAX_TREES) { renew(game); return; }
  const mature = s.trees.filter((t) => !t.stump && t.stage >= STAGE_MATURE);
  if (!mature.length) return;
  const parent = rnd.pick(mature);
  for (let attempt = 0; attempt < 6; attempt++) {
    const x = parent.x + rnd.int(-3, 3), z = parent.z + rnd.int(-3, 3);
    if (!canPlant(game, x, z).ok) continue;
    if (game.terrain.tiles[z * game.terrain.W + x] !== TILE.GRASS) continue;
    let neighbours = 0;
    for (let dz = -2; dz <= 2; dz++) for (let dx = -2; dx <= 2; dx++) if (game.index.trees.has((z + dz) * game.terrain.W + x + dx)) neighbours++;
    if (neighbours > 5) continue;
    if (game.nearBuilding(x, z, 1) || isWorn(s, x, z) || inFrame(game, x, z) || keepsOff(game, x, z) || onStones(game, x, z) || tooClose(game.terrain, s.trees, x, z)) continue;
    const t = makeTree(s.nextId++, parent.sp, x, z, STAGE_SPROUT, rnd);
    t.g = 0; addTree(game, t);
    return;
  }
}
