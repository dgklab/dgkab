// Guidance, shown in the world rather than in text: a soft light on the tree
// to fell or the place to visit, a pulse on the dock button to open, and a
// highlight on the card or recipe to choose. Goals up to the forest cabin are
// guided; after that the player has the rhythm and discovery is theirs, and the
// light only comes when it is asked for (for wishes: systems/wishing.js).
//
// For a goal the guide works out the next concrete step: what the goal needs,
// what is missing, and how to get it (a tree to fell, a recipe to make, a
// building to place), following recipes a few levels down. Pure: no DOM.
import { DAYS_PER_SEASON } from '../data/world.js';
import { SPECIES_BY_ID } from '../data/species.js';
import { RECIPES } from '../data/recipes.js';
import { BUILDINGS, BUILDING_BY_ID, buildingCost } from '../data/buildings.js';
import { canMove } from './construction.js';
import { canFell, canPlant } from './forest.js';
import { boardOf, canFulfil, gradedOk } from './commissions.js';
import { placeOf } from './travel.js';
import { siteStatus } from './restoration.js';
import { SITE_R } from '../data/restoration.js';
import { isKnown, hasAll } from './progress.js';
import { stationCount } from './crafting.js';
import { WAYS } from './wishing.js';
import { POI_BY_ID } from '../data/world.js';
import { PLACE_BY_ID } from '../data/places.js';
import { headFound, likelyWay } from './ember.js';
import { oldOf, duskNow, placeOfOld, less } from './oldyard.js';
import { tableOf } from './supper.js';
import { SEASONAL } from '../data/seasonal.js';
import { ITEM_BY_ID, aName } from '../data/items.js';
import { piecesLeft, frameStatus } from './outline.js';
import { supported } from './modules.js';
import { moduleCost } from './perks.js';

const TARGETS = {
  g_cabin_ruin: { poi: 'old_cabin' },
  g_fell_pine: { fell: 'pine' },
  g_old: { old: 'workbench' },
  g_workbench: { build: 'workbench' },
  g_planks: { planks: true },
  g_roof: { mend: true },
  g_light: { hang: true },
  g_near: { near: ['log_rack', 'workbench'] },
  g_plant: { plant: true },
  g_axe: { make: 'felling_axe' },
  g_oak: { fell: 'oak' },
  g_sawmill: { build: 'sawmill' },
  g_beams: { make: 'oak_beam' },
  g_bridge: { build: 'bridge' },
  g_tobben: { person: 'tobben' },
  g_workshop_ruin: { poi: 'workshop_ruin' },
  g_carpentry: { build: 'carpentry' },
  g_furniture: { make: 'furniture_set' },
  g_cabin: { build: 'cabin' },
};
export const GUIDED_GOALS = Object.keys(TARGETS);
// After the cabin the light only comes when it is asked for (“Show me”).
const ASKED = {
  g_yard: { yard: true },
  g_settler: { settler: true },
  g_saw: { make: 'bow_saw' },
  g_silverwood: { fell: 'silverwood' },
  g_carving: { build: 'carving' },
  g_pavilion: { build: 'pavilion' },
  g_board: { build: 'notice_board' },
  g_supper: { supper: true },
  g_commission: { board: true },
  g_sail: { sail: true },
  g_restore: { heal: true },
  g_commissions: { board: true },
};
// Is the goal one is at about Ember’s cabin? Otherwise it does not ask for anything by itself (ui.js, emberCard).
export function aboutCabin(id) { const t = TARGETS[id] ?? ASKED[id] ?? {}; return !!(t.mend || t.hang || t.supper || t.poi === 'old_cabin'); }
export const canAsk = (goalId) => goalId.startsWith('build:') || Object.hasOwn(ASKED, goalId) || Object.hasOwn(WAYS, goalId);

const inv = (s, id) => s.inventory[id] || 0;
// Raw materials and the tree that gives them.
const SOURCE = { bark: ['pine', 'birch', 'oak', 'cedar'], branch: ['pine', 'birch', 'oak', 'cedar'], resin: ['pine', 'cedar'] };

// The nearest standing tree of a species the player can fell and get to. If
// every one of them stands behind other trees, one that can be cleared the way to.
// Some trees of one kind, the closest first: what is shown when a new kind is wanted.
export function someOf(game, spId, n = 7, maxDist = 13) {
  const p = game.state.player, far = (t) => Math.hypot(t.x + 0.5 - p.x, t.z + 0.5 - p.z);
  return game.state.trees.filter((t) => t.sp === spId && !t.stump && t.stage >= 3 && far(t) <= maxDist).sort((a, b) => far(a) - far(b)).slice(0, n);
}
export function nearestFellable(game, spId, maxDist = 18) {
  const s = game.state, p = s.player;
  let best = null, bd = maxDist, behind = null, hd = maxDist;
  for (const t of s.trees) {
    if (t.stump || t.kept || t.wait || t.sp !== spId || t.stage < 3 || !canFell(s, t).ok) continue;
    const d = Math.hypot(t.x + 0.5 - p.x, t.z + 0.5 - p.z);
    if (d >= bd) continue;
    if (game.canStandBy(t.x, t.z)) { bd = d; best = t; } else if (d < hd) { hd = d; behind = t; }
  }
  return best ?? (behind && game.treeInTheWay(p.x, p.z, [[0, 1], [1, 0], [0, -1], [-1, 0]].map(([x, z]) => [behind.x + x, behind.z + z]))) ?? behind;
}

// The best recipe for an item the player can use now (most output first).
function recipeFor(s, id) {
  return RECIPES.filter((r) => r.out[id] && isKnown(s, r) && stationCount(s, r.station) > 0).sort((a, b) => b.out[id] - a.out[id])[0] ?? null;
}

// What the goal one is at takes, and what is said when one has all of it.
export function costOfGoal(game, id) {
  const s = game.state, t = TARGETS[id] ?? ASKED[id] ?? {}, of = (type) => { const def = BUILDING_BY_ID[type]; return isKnown(s, def) ? { cost: buildingCost(def, likelyMaterial(s, def)), ready: `Build ${aName(def.name)}` } : null; };
  if (t.build) { const o = oldOf(game, t.build), c = of(t.build); return c && o?.down ? { cost: less(c.cost), ready: hasAll(s, c.cost) ? c.ready : `${c.ready} on the stones` } : c; }
  if (t.hang && s.mend?.lamp) return null; // done: it is only not noticed yet
  if (t.mend || t.hang || t.supper) { const w = likelyWay(s); return w ? { cost: w.cost, ready: 'Ready: tap the cabin' } : null; }
  if (t.near) { const none = t.near.find((k) => !s.buildings.some((b) => b.type === k)); return none ? of(none) : null; }
  if (t.make) { const r = recipeFor(s, t.make); return r ? { cost: r.in, ready: `Make ${aName(ITEM_BY_ID[t.make].name)}` } : null; }
  return null;
}

// The nearest place to pick this season's plant, if it is the one wanted.
function patchNear(game, id) {
  const p = game.state.player;
  if (SEASONAL[Math.floor(game.state.time.day / DAYS_PER_SEASON) % 4].plant !== id) return null;
  return (game.openPatches ?? []).filter((q) => game.canStandBy(q.x, q.z)).sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z))[0] ?? null;
}

// The next step towards having everything in `wants`: { fell }, { poi } or
// { recipe } and so on, or null when the guide does not know (it then stays quiet).
export function nextStep(game, wants, depth = 0) {
  const s = game.state;
  if (depth > 4) return null;
  for (const [id, n] of Object.entries(wants)) {
    if (inv(s, id) >= n) continue;
    const log = id.match(/^(\w+)_(log|seed)$/);
    const from = SOURCE[id], sp = log ? log[1] : from?.find((k) => nearestFellable(game, k, 80)) ?? from?.[0];
    if (sp) {
      if (nearestFellable(game, sp, 80)) return { fell: sp };
      const home = SPECIES_BY_ID[sp]?.place ?? 'vale'; // it grows in another valley
      if (home !== placeOf(s).id && !s.trees.some((t) => t.sp === sp && !t.stump)) return { sail: home };
      continue;
    }
    if (SEASONAL.some((q) => q.plant === id)) { if (patchNear(game, id)) return { gather: id }; continue; }
    if (id === 'old_axe_head') { if (!s.poi.old_cabin || headFound(s)) return { poi: 'old_cabin' }; const w = likelyWay(s); return !w || hasAll(s, w.cost) ? { poi: 'old_cabin' } : nextStep(game, w.cost, depth + 1); }
    if (id === 'saw_blade' && !s.poi.workshop_ruin) return { poi: 'workshop_ruin' };
    const r = recipeFor(s, id);
    if (!r) {
      // A recipe still hidden behind an item (cedar shingles behind a cedar
      // log): getting that item is the step.
      const drawn = RECIPES.find((x) => x.out[id] && x.unlock?.poi && !s.poi[x.unlock.poi]);
      if (drawn) return { poi: drawn.unlock.poi };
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
  const needs = (c) => { const q = siteStatus(game, c); return q.trees < q.needTrees || q.kinds < q.needKinds; }; // else it only takes time
  const site = (s.sites ?? []).filter((c) => !c.done && needs(c) && game.canStandBy(c.x, c.z)).sort((a, b) => b.heal - a.heal || far(a) - far(b))[0];
  if (!site) return;
  const st = siteStatus(game, site), here = s.trees.filter((t) => !t.stump && Math.hypot(t.x - site.x, t.z - site.z) <= SITE_R);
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
  const none = { tree: null, dock: null, card: null, plan: null, recipe: null, seed: null, say: null };
  const s = game.state;
  const goal = game.aim(), asked = !!goal && ctx.ask === goal.id;
  // A building of your own choosing is guided as the goals are: from the start
  // while those are, and after that when asked.
  const targets = goal && (goal.build ? (asked || GUIDED_GOALS.includes(game.currentGoal()?.id) ? { build: goal.build } : null) : TARGETS[goal.id] ?? (asked ? ASKED[goal.id] ?? WAYS[goal.id]?.(game) : null));
  if (!targets) return none;
  const out = { ...none };
  const busy = ctx.choppingId || ctx.panel || ctx.mode === 'place' || ctx.mode === 'plant';
  // A place shut in by trees: first the tree that is in the way.
  const at = (q) => {
    if (busy || !q) return;
    const x = Math.floor(q.x), z = Math.floor(q.z);
    out.tree = game.canStandBy(x, z) && !game.hemmedIn ? q : game.treeInTheWay(s.player.x, s.player.z, [[0, 1], [1, 0], [0, -1], [-1, 0]].map(([dx, dz]) => [x + dx, z + dz])) ?? q;
  };
  const light = (sp) => {
    if (busy) return;
    const prev = ctx.prevTree;
    // Keep pointing at the same tree while it stands, so the light doesn't hop around.
    out.tree = prev && !prev.stump && prev.sp === sp && s.trees.includes(prev) && game.canStandBy(prev.x, prev.z) ? prev : nearestFellable(game, sp, 80);
    if (out.tree && game.hemmedIn) at(out.tree);
  };
  // Over the water: the boat at the landing or your dock, or a dock to build.
  const sail = (to, depth = 0) => {
    if (to === placeOf(s).id) return;
    const boat = placeOf(s).landing, dock = s.buildings.find((b) => b.type === 'dock');
    if (boat) at(game.terrain.pois[boat]); else if (dock) at(dock); else raise('dock', depth + 1);
  };
  const visit = (id) => { const home = POI_BY_ID[id]?.place ?? 'vale'; if (home === placeOf(s).id) at(game.terrain.pois[id]); else sail(PLACE_BY_ID[home].id); };
  // Not something one knows how to build yet: how one gets to know it.
  const learn = (u, depth) => {
    if (u.poi) visit(u.poi);
    else if (u.built) raise(u.built, depth + 1);
    else if (u.floor) raise('m_floor', depth + 1);
    else if (u.anyItem) {
      // Figured timber may be in any tree, so when nothing else is known: the next one.
      const sp = u.anyItem.map((id) => id.match(/^(\w+)_figured$/)?.[1]).find((k) => k && nearestFellable(game, k, 80));
      apply(u.anyItem.map((id) => nextStep(game, { [id]: 1 })).find(Boolean) ?? (sp && { fell: sp }), depth + 1);
    }
    else if (u.item) apply(nextStep(game, { [u.item]: 1 }), depth + 1);
  };
  const raise = (id, depth = 0, by = null) => {
    const def = BUILDING_BY_ID[id];
    // One lies under the brambles, or its stones do.
    const was = isKnown(s, def) && !busy && goal.build !== id ? oldOf(game, id) : null; if (was && (!was.down || !by || Math.hypot(was.x - by.x - 0.5, was.z - by.z - 0.5) < 2.5) && (!was.down || hasAll(s, less(buildingCost(def, likelyMaterial(s, def)))))) { at(was); return; }
    if (!isKnown(s, def)) { if (depth < 3) learn(def.unlock, depth); if (depth >= 3 || Object.values(out).some(Boolean)) return; }
    const cost = buildingCost(def, likelyMaterial(s, def));
    if (hasAll(s, cost)) {
      if (ctx.mode !== 'place') { if (ctx.panel === 'build') out.card = id; else out.dock = 'build'; }
    } else if (depth < 3) apply(nextStep(game, cost), depth + 1);
  };
  const apply = (step, depth = 0) => {
    if (!step) return;
    if (step.build) return raise(step.build, depth);
    if (step.fell) light(step.fell);
    else if (step.poi) visit(step.poi);
    else if (step.sail) sail(step.sail, depth);
    else if (step.gather) { if (!busy) out.tree = patchNear(game, step.gather); }
    else if (step.recipe) { if (ctx.panel === 'craft') out.recipe = step.recipe; else if (!ctx.mode || ctx.mode === 'normal') out.dock = 'craft'; }
  };

  const follow = (target) => {
    if (target.old) { const q = oldOf(game, target.old); if (q && !q.down) at(q); }
    else if (target.fell) light(target.fell);
    else if (target.person && s.across && !s.across.over && game.across?.stray) raise('bridge'); // the one there is does not lead across
    else if (target.person && game.across?.shut) { const v = game.across.v; if (!busy && v) out.tree = game.treeInTheWay(s.player.x, s.player.z, [[Math.floor(v.x), Math.floor(v.z)]]) ?? v; } // it does, but for a tree
    else if (target.person) at(game.visitors?.people().find((v) => v.patron === target.person));
    else if (target.poi) visit(target.poi);
    else if (target.at) at(target.at);
    else if (target.mend) apply(nextStep(game, { old_axe_head: 1 }));
    else if (target.hang) { const w = likelyWay(s); if (w && !hasAll(s, w.cost)) apply(nextStep(game, w.cost)); else visit('old_cabin'); }
    else if (target.supper) { const w = likelyWay(s), q = tableOf(s); if (q) at({ ...q, x: q.x + 0.5, z: q.z + 0.5 }); else if (w && !hasAll(s, w.cost)) apply(nextStep(game, w.cost)); else visit('old_cabin'); }
    else if (target.want) apply(nextStep(game, target.want));
    else if (typeof target.sail === 'string') sail(target.sail);
    else if (target.say) out.say = target.say;
    else if (target.plan) { if (ctx.panel === 'build') out.plan = target.plan; else if (!ctx.mode || ctx.mode === 'normal') { if (s.known.m_floor) out.dock = 'build'; else raise('m_floor'); } }
    else if (target.frame) {
      const ready = piecesLeft(game).find((m) => supported(game.modules, m) && hasAll(s, moduleCost(s, BUILDING_BY_ID[m.m], m.mat).cost));
      if (ready) { if (!busy) out.tree = { x: ready.x, z: ready.z, frame: true }; } else apply(nextStep(game, frameStatus(game).cost));
    }
    else if (target.planks) {
      const r = ['wb_pine_plank', 'wb_birch_plank'].map((id) => RECIPES.find((x) => x.id === id)).find((x) => x && hasAll(s, x.in));
      if (r) apply({ recipe: r.id }); else light('pine');
    } else if (target.plant) {
      const seed = Object.keys(SPECIES_BY_ID).find((sp) => inv(s, `${sp}_seed`) > 0);
      if (seed && ctx.mode !== 'plant') { if (ctx.panel === 'plant') out.seed = seed; else out.dock = 'plant'; }
      else if (!seed) for (const sp of Object.keys(SPECIES_BY_ID)) { light(sp); if (out.tree) break; } // no seed yet: the next tree may have one
    } else if (target.make) {
      const r = recipeFor(s, target.make);
      if (r && hasAll(s, r.in)) apply({ recipe: r.id });
      else apply(r ? nextStep(game, r.in) : nextStep(game, { [target.make]: 1 }));
    } else if (target.near) {
      // One of them is missing, or it stands too far away: its card can move it.
      const missing = target.near.find((t) => !s.buildings.some((b) => b.type === t));
      if (missing) raise(missing, 0, s.buildings.find((b) => target.near.includes(b.type))); else at(s.buildings.find((b) => b.type === target.near[0]));
    } else if (target.settler) {
      const f = s.folk;
      if (f.next) raise(`home_${f.next}`);
      else { const home = s.buildings.find((b) => b.type === 'cabin'); if (home && f.offer.length) at(home); }
    } else if (target.yard) {
      at(s.buildings.filter((b) => canMove(BUILDING_BY_ID[b.type])).sort((a, b) => Math.hypot(a.x - s.player.x, a.z - s.player.z) - Math.hypot(b.x - s.player.x, b.z - s.player.z))[0]);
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
      // Timber of a certain grade comes from another tree of that kind, felled with care.
      else for (const c of notes) { apply(nextStep(game, c.wants) ?? (!gradedOk(s, c) && hasAll(s, c.wants) && nearestFellable(game, c.graded[0], 80) ? { fell: c.graded[0] } : null)); if (Object.values(out).some(Boolean)) break; }
    } else if (target.heal) heal(game, ctx, out, light);
  };
  if (duskNow(game)) { const f = placeOfOld(game, 'fire'); if (Math.hypot(f.x - s.player.x, f.z - s.player.z) < 16) at(f); } // if one is about: the first evening there is something to burn
  if (!out.tree) for (const t of [targets].flat()) { follow(t); if (Object.values(out).some(Boolean)) break; }
  // The same place as a moment ago is the same light, or it would flicker.
  const was = ctx.prevTree, q = out.tree;
  if (q && was && !q.sp && !was.sp && q !== was && q.x === was.x && q.z === was.z && !q.frame === !was.frame && !q.type && !q.patron) out.tree = was;
  return out;
}
