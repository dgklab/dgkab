// Crafting: recipes run as background jobs at stations. Each station building
// works one job at a time; two sawmills work two jobs side by side.
import { BUILDING_BY_ID } from '../data/buildings.js';
import { RECIPES, RECIPE_BY_ID } from '../data/recipes.js';
import { ITEM_BY_ID } from '../data/items.js';
import { craftHelp } from './turning.js';
import { stationPaired } from './neighbours.js';
import { hasAll, removeItems, addItem, addXp, level, isKnown } from './progress.js';

export const MAX_BATCH = 10;

export function stationCount(state, station) {
  if (station === 'hand') return 1;
  return state.buildings.filter((b) => BUILDING_BY_ID[b.type]?.station === station).length + (state.modules ?? []).filter((m) => BUILDING_BY_ID[m.m]?.station === station).length;
}

export function speedMultiplier(state) {
  const c = level(state, 'carpentry');
  return c >= 5 ? 0.7 : c >= 3 ? 0.8 : c >= 2 ? 0.9 : 1;
}

export function visibleRecipes(state) {
  return RECIPES.filter((r) => isKnown(state, r));
}

export function canCraft(state, recipe, times = 1) {
  if (!isKnown(state, recipe)) return { ok: false, reason: 'Not yet discovered' };
  if (stationCount(state, recipe.station) === 0) return { ok: false, reason: 'needs-station' };
  const need = needs(state, recipe, times);
  if (!hasAll(state, need.cost)) return { ok: false, reason: 'materials' };
  return { ok: true, ...need };
}

// What it takes to make this. A workshop beside a saw (data/neighbours.js:
// from_the_saw) can do with logs where boards are missing; the boards left over
// from the last log are kept.
const BOARDS = 4; // from a log, as at the sawmill
export function needs(state, recipe, times = 1) {
  const cost = scaled(recipe.in, times), left = {}, sawn = {};
  if (!['carpentry', 'carving'].includes(recipe.station) || !stationPaired(state, 'from_the_saw', recipe.station)) return { cost, left, sawn };
  for (const id of Object.keys(cost)) {
    const sp = id.match(/^(\w+)_plank$/)?.[1], short = cost[id] - (state.inventory[id] || 0);
    if (!sp || short <= 0) continue;
    const logs = Math.ceil(short / BOARDS), log = `${sp}_log`;
    if ((state.inventory[log] || 0) < logs + (cost[log] || 0)) continue;
    if (cost[id] === short) delete cost[id]; else cost[id] -= short;
    cost[log] = (cost[log] || 0) + logs; sawn[log] = logs;
    if (logs * BOARDS > short) left[id] = logs * BOARDS - short;
  }
  return { cost, left, sawn };
}

export function maxCraftable(state, recipe) {
  let n = 0;
  while (n < MAX_BATCH && hasAll(state, needs(state, recipe, n + 1).cost)) n++;
  return n;
}

export const scaled = (cost, times) => Object.fromEntries(Object.entries(cost).map(([k, v]) => [k, v * times]));

// The first of a batch takes its time; then the hands know how, and each of the
// others takes half as long.
export function jobSeconds(state, r, times = 1) {
  const mill = r.station === 'sawmill' && state.buildings.some((b) => b.type === 'watermill') ? 0.5 : 1; // the river helps
  const hand = ['workbench', 'sawmill'].includes(r.station) && stationPaired(state, 'at_hand', r.station) ? 0.75 : 1; // the logs are at hand
  return r.time * (1 + (times - 1) * 0.5) * speedMultiplier(state) * mill * hand * craftHelp(state, r.station);
}

export function enqueue(game, recipeId, times = 1) {
  const r = RECIPE_BY_ID[recipeId];
  if (!r) throw new Error(`Unknown recipe ${recipeId}`);
  const c = canCraft(game.state, r, times);
  if (!c.ok) return c;
  removeItems(game, c.cost);
  for (const [id, n] of Object.entries(c.left)) addItem(game, id, n, 'saw');
  const total = jobSeconds(game.state, r, times);
  const job = { id: game.state.nextId++, recipe: r.id, times, left: total, total };
  game.state.jobs.push(job);
  game.emit('jobStarted', { job, recipe: r });
  return { ok: true, job };
}

export function updateCrafting(game, dt) {
  const s = game.state;
  if (!s.jobs.length) return;
  const busy = {};
  const done = [];
  for (const job of s.jobs) {
    const r = RECIPE_BY_ID[job.recipe];
    if (!r) { done.push(job); continue; }
    const slots = stationCount(s, r.station);
    busy[r.station] = (busy[r.station] || 0);
    if (busy[r.station] >= slots) continue; // waiting for a free station
    busy[r.station]++;
    job.left -= dt;
    if (job.left <= 0) done.push(job);
  }
  for (const job of done) {
    s.jobs.splice(s.jobs.indexOf(job), 1);
    const r = RECIPE_BY_ID[job.recipe];
    if (!r) continue;
    complete(game, r, job.times);
  }
}

function complete(game, r, times) {
  const s = game.state;
  const c = level(s, 'carpentry');
  const bonusChance = c >= 6 ? 0.2 : c >= 4 ? 0.1 : 0; // perks at 4 and 6
  for (const [id, n] of Object.entries(r.out)) {
    let amount = n * times;
    if (bonusChance && !ITEM_BY_ID[id]?.tags.includes('food') && !/^mw_|felling_axe|bow_saw/.test(id)) for (let i = 0; i < times; i++) if (game.rnd.chance(bonusChance)) amount++;
    addItem(game, id, amount, 'craft');
  }
  if (r.station === 'sawmill' && stationPaired(s, 'nothing_wasted', 'sawmill')) addItem(game, 'branch', times, 'offcuts');
  s.stats.crafted[r.id] = (s.stats.crafted[r.id] || 0) + times;
  s.stats.craftedTotal += times;
  if (r.xp) addXp(game, 'carpentry', r.xp * times);
  game.emit('crafted', { recipe: r, times });
}

// Return a job's materials (used when cancelling).
export function cancelJob(game, jobId) {
  const s = game.state;
  const i = s.jobs.findIndex((j) => j.id === jobId);
  if (i < 0) return false;
  const job = s.jobs[i];
  s.jobs.splice(i, 1);
  const r = RECIPE_BY_ID[job.recipe];
  if (r) for (const [id, n] of Object.entries(r.in)) addItem(game, id, n * job.times, 'refund');
  game.emit('jobCancelled', { job });
  return true;
}
