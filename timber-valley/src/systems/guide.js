// Guidance, shown in the world rather than in text: a soft light on the tree
// to fell or the place to visit, a pulse on the dock button to open, and a
// highlight on the card or recipe to choose. Goals up to the forest cabin are
// guided; after that the player has the rhythm and discovery is theirs.
//
// For a goal the guide works out the next concrete step: what the goal needs,
// what is missing, and how to get it (a tree to fell, a recipe to make, a
// building to place), following recipes a few levels down. Pure: no DOM.
import { SPECIES_BY_ID } from '../data/species.js';
import { RECIPES } from '../data/recipes.js';
import { BUILDINGS, BUILDING_BY_ID, buildingCost } from '../data/buildings.js';
import { canFell, canPlant } from './forest.js';
import { boardOf, canFulfil } from './commissions.js';
import { placeOf } from './travel.js';
import { siteStatus } from './restoration.js';
import { SITE_R } from '../data/restoration.js';
import { isKnown, hasAll } from './progress.js';
import { stationCount } from './crafting.js';

const TARGETS = {
  g_fell_pine: { fell: 'pine' },
  g_workbench: { build: 'workbench' },
  g_planks: { planks: true },
  g_plant: { plant: true },
  g_cabin_ruin: { poi: 'old_cabin' },
  g_axe: { make: 'felling_axe' },
  g_oak: { fell: 'oak' },
  g_sawmill: { build: 'sawmill' },
  g_beams: { make: 'oak_beam' },
  g_carpentry: { build: 'carpentry' },
  g_furniture: { make: 'furniture_set' },
  g_cabin: { build: 'cabin' },
};
export const GUIDED_GOALS = Object.keys(TARGETS);
// After the cabin the light only comes when it is asked for (“Show me”).
const ASKED = {
  g_bridge: { build: 'bridge' },
  g_workshop_ruin: { poi: 'workshop_ruin' },
  g_saw: { make: 'bow_saw' },
  g_silverwood: { fell: 'silverwood' },
  g_carving: { build: 'carving' },
  g_pavilion: { build: 'pavilion' },
  g_board: { build: 'notice_board' },
  g_commission: { board: true },
  g_sail: { sail: true },
  g_restore: { heal: true },
  g_commissions: { board: true },
};
export const canAsk = (goalId) => !!ASKED[goalId];

const inv = (s, id) => s.inventory[id] || 0;
// Raw materials and the tree that gives them.
const SOURCE = { bark: 'pine', branch: 'pine', resin: 'pine' };

// The nearest standing tree of a species the player can fell and get to. If
// every one of them stands behind other trees, one that can be cleared the way to.
export function nearestFellable(game, spId, maxDist = 18) {
  const s = game.state, p = s.player;
  let best = null, bd = maxDist, behind = null, hd = maxDist;
  for (const t of s.trees) {
    if (t.stump || t.sp !== spId || t.stage < 3 || !canFell(s, t).ok) continue;
    const d = Math.hypot(t.x + 0.5 - p.x, t.z + 0.5 - p.z);
    if (d >= bd) continue;
    if (game.canStandBy(t.x, t.z)) { bd = d; best = t; } else if (d < hd) { hd = d; behind = t; }
  }
  return best ?? (behind && game.treeInTheWay(p.x, p.z, [[0, 1], [1, 0], [0, -1], [-1, 0]].map(([x, z]) => [behind.x + x, behind.z + z])));
}

// The best recipe for an item the player can use now (most output first).
function recipeFor(s, id) {
  return RECIPES.filter((r) => r.out[id] && isKnown(s, r) && stationCount(s, r.station) > 0).sort((a, b) => b.out[id] - a.out[id])[0] ?? null;
}

// The next step towards having everything in `wants`: { fell }, { poi } or
// { recipe }, or null when the guide does not know (it then stays quiet).
export function nextStep(game, wants, depth = 0) {
  const s = game.state;
  if (depth > 4) return null;
  for (const [id, n] of Object.entries(wants)) {
    if (inv(s, id) >= n) continue;
    const log = id.match(/^(\w+)_(log|seed)$/);
    const sp = log ? log[1] : SOURCE[id];
    if (sp) { if (nearestFellable(game, sp, 80)) return { fell: sp }; continue; }
    if (id === 'old_axe_head' && !s.poi.old_cabin) return { poi: 'old_cabin' };
    if (id === 'saw_blade' && !s.poi.workshop_ruin) return { poi: 'workshop_ruin' };
    const r = recipeFor(s, id);
    if (!r) {
      // A recipe still hidden behind an item (cedar shingles behind a cedar
      // log): getting that item is the step.
      const hidden = RECIPES.find((x) => x.out[id] && x.unlock?.item && !s.seen[x.unlock.item]);
      const via = hidden && nextStep(game, { [hidden.unlock.item]: 1 }, depth + 1);
      if (via) return via;
      // Known, but there is nowhere to make it yet.
      const idle = RECIPES.find((x) => x.out[id] && isKnown(s, x) && !stationCount(s, x.station)), at = idle && BUILDINGS.find((b) => b.station === idle.station && !b.place);
      if (at) return { build: at.id };
      continue;
    }
    if (hasAll(s, r.in)) return { recipe: r.id };
    const deeper = nextStep(game, r.in, depth + 1);
    if (deeper) return deeper;
  }
  return null;
}

// The timber a building would most likely be built in: one the player can
// afford, else the one they hold most planks of.
export function likelyMaterial(s, def) {
  if (!def.slot) return null;
  const opts = def.slot.options.filter((sp) => s.seen[`${sp}_log`]);
  if (!opts.length) return def.slot.options[0];
  return opts.find((sp) => hasAll(s, buildingCost(def, sp))) ?? opts.slice().sort((a, b) => inv(s, `${b}_${def.slot.tag}`) - inv(s, `${a}_${def.slot.tag}`))[0];
}

// A worn place: go there, plant what it lacks, and fetch seeds in between.
function heal(game, ctx, out, light) {
  const s = game.state, p = s.player, far = (c) => Math.hypot(c.x + 0.5 - p.x, c.z + 0.5 - p.z);
  const site = (s.sites ?? []).filter((c) => !c.done && game.canStandBy(c.x, c.z)).sort((a, b) => b.heal - a.heal || far(a) - far(b))[0];
  if (!site) return;
  const st = siteStatus(game, site), here = s.trees.filter((t) => !t.stump && Math.hypot(t.x - site.x, t.z - site.z) <= SITE_R);
  if (st.trees >= st.needTrees && st.kinds >= st.needKinds) return; // now it only takes time
  const lacks = (sp) => st.kinds >= st.needKinds || !here.some((t) => t.sp === sp);
  const kinds = Object.keys(SPECIES_BY_ID), seed = kinds.find((sp) => inv(s, `${sp}_seed`) > 0 && lacks(sp)) ?? (st.trees < st.needTrees - (st.needKinds - st.kinds) ? kinds.find((sp) => inv(s, `${sp}_seed`) > 0) : null);
  if (!seed) { const t = kinds.filter(lacks).map((sp) => nearestFellable(game, sp, 80)).filter(Boolean).sort((a, b) => far(a) - far(b))[0]; if (t) light(t.sp); return; }
  if (ctx.panel === 'plant') { out.seed = seed; return; }
  if (ctx.panel || ctx.choppingId || ctx.mode === 'place') return;
  if (far(site) > 5) { out.tree = { x: site.x, z: site.z }; return; }
  if (ctx.mode !== 'plant' || (ctx.seed && ctx.seed !== seed)) { out.dock = 'plant'; return; }
  const spots = []; const r = Math.floor(SITE_R);
  for (let dz = -r; dz <= r; dz++) for (let dx = -r; dx <= r; dx++) if (Math.hypot(dx, dz) <= SITE_R && canPlant(game, site.x + dx, site.z + dz).ok) spots.push({ x: site.x + dx, z: site.z + dz });
  out.tree = spots.sort((a, b) => far(a) - far(b))[0] ?? null;
}

// Returns { tree, dock, card, recipe, seed } (any may be null). `tree` is any
// { x, z } to light: a tree or a landmark. `ctx` tells what the player is doing
// now: { panel, mode, choppingId, prevTree }.
export function guideFor(game, ctx = {}) {
  const none = { tree: null, dock: null, card: null, recipe: null, seed: null };
  const s = game.state;
  const goal = game.currentGoal();
  const target = goal && (TARGETS[goal.id] ?? (ctx.ask === goal.id ? ASKED[goal.id] : null));
  if (!target) return none;
  const out = { ...none };
  const busy = ctx.choppingId || ctx.panel || ctx.mode === 'place' || ctx.mode === 'plant';
  // A place shut in by trees: first the tree that is in the way.
  const at = (q) => {
    if (busy || !q) return;
    const x = Math.floor(q.x), z = Math.floor(q.z);
    out.tree = game.canStandBy(x, z) ? q : game.treeInTheWay(s.player.x, s.player.z, [[0, 1], [1, 0], [0, -1], [-1, 0]].map(([dx, dz]) => [x + dx, z + dz])) ?? q;
  };
  const light = (sp) => {
    if (busy) return;
    const prev = ctx.prevTree;
    // Keep pointing at the same tree while it stands, so the light doesn't hop around.
    out.tree = prev && !prev.stump && prev.sp === sp && s.trees.includes(prev) && game.canStandBy(prev.x, prev.z) ? prev : nearestFellable(game, sp, 80);
  };
  const raise = (id, depth = 0) => {
    const def = BUILDING_BY_ID[id], cost = buildingCost(def, likelyMaterial(s, def));
    if (hasAll(s, cost)) {
      if (ctx.mode !== 'place') { if (ctx.panel === 'build') out.card = id; else out.dock = 'build'; }
    } else if (depth < 3) apply(nextStep(game, cost), depth + 1);
  };
  const apply = (step, depth = 0) => {
    if (!step) return;
    if (step.build) return raise(step.build, depth);
    if (step.fell) light(step.fell);
    else if (step.poi) at(game.terrain.pois[step.poi]);
    else if (step.recipe) { if (ctx.panel === 'craft') out.recipe = step.recipe; else if (!ctx.mode || ctx.mode === 'normal') out.dock = 'craft'; }
  };

  if (target.fell) light(target.fell);
  else if (target.poi) apply({ poi: target.poi });
  else if (target.planks) {
    const r = ['wb_pine_plank', 'wb_birch_plank'].map((id) => RECIPES.find((x) => x.id === id)).find((x) => x && hasAll(s, x.in));
    if (r) apply({ recipe: r.id }); else light('pine');
  } else if (target.plant) {
    const seed = Object.keys(SPECIES_BY_ID).find((sp) => inv(s, `${sp}_seed`) > 0);
    if (seed && ctx.mode !== 'plant') { if (ctx.panel === 'plant') out.seed = seed; else out.dock = 'plant'; }
    else if (!seed) light('pine'); // no seed yet: the next pine may have one
  } else if (target.make) {
    const r = recipeFor(s, target.make);
    if (r && hasAll(s, r.in)) apply({ recipe: r.id });
    else apply(r ? nextStep(game, r.in) : nextStep(game, { [target.make]: 1 }));
  } else if (target.build) {
    raise(target.build);
  } else if (target.sail) {
    const dock = s.buildings.find((b) => b.type === 'dock');
    if (game.terrain.pois.alpine_landing) apply({ poi: 'alpine_landing' }); // there already, a few steps from it
    else if (dock) at(dock); else raise('dock');
  } else if (target.board) {
    // A note that can be answered, or the first one we know how to answer.
    const board = s.buildings.find((b) => b.type === 'notice_board'), notes = boardOf(s).open;
    const boat = placeOf(s).landing;
    if (!board && boat) apply({ poi: boat }); // the board is at home
    else if (!board) raise('notice_board');
    else if (notes.some((c) => canFulfil(s, c))) at(board);
    else for (const c of notes) { apply(nextStep(game, c.wants)); if (Object.values(out).some(Boolean)) break; }
  } else if (target.heal) heal(game, ctx, out, light);
  return out;
}
