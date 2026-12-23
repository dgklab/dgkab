// Inventory, mastery, unlocks and journal – the small shared systems that the
// bigger ones (forest, crafting, construction) build on.
import { wholeNotebook } from '../data/notebook.js';
import { ITEM_BY_ID } from '../data/items.js';
import { RECIPES } from '../data/recipes.js';
import { BUILDINGS } from '../data/buildings.js';
import { SKILLS, xpForLevel } from '../data/world.js';

// ---------- Inventory
export function count(state, id) { return state.inventory[id] || 0; }

export function hasAll(state, cost) {
  return Object.entries(cost).every(([id, n]) => count(state, id) >= n);
}

export function missing(state, cost) {
  return Object.entries(cost).filter(([id, n]) => count(state, id) < n).map(([id, n]) => ({ id, need: n, have: count(state, id) }));
}

export function addItem(game, id, n = 1, source = null) {
  if (!ITEM_BY_ID[id]) throw new Error(`Unknown item ${id}`);
  if (n <= 0) return;
  const s = game.state;
  s.inventory[id] = count(s, id) + n;
  const first = !s.seen[id];
  s.seen[id] = true;
  if (source !== 'refund') s.got[id] = (s.got[id] || 0) + n; // in all, over the years (Journal › Materials)
  game.emit('item', { id, n, first, source });
  if (first) checkUnlocks(game);
}

export function removeItems(game, cost) {
  const s = game.state;
  if (!hasAll(s, cost)) return false;
  for (const [id, n] of Object.entries(cost)) {
    s.inventory[id] -= n;
    if (s.inventory[id] <= 0) delete s.inventory[id];
  }
  game.emit('inventory', {});
  return true;
}

// ---------- Mastery
export function levelOf(xp) {
  let n = 1;
  while (xp >= xpForLevel(n + 1)) n++;
  return n;
}
export function level(state, skill) { return levelOf(state.mastery[skill] || 0); }
export function levelProgress(state, skill) {
  const xp = state.mastery[skill] || 0, n = levelOf(xp);
  const a = xpForLevel(n), b = xpForLevel(n + 1);
  return { level: n, xp, into: xp - a, span: b - a, frac: (xp - a) / (b - a) };
}

export function addXp(game, skill, amount) {
  if (!amount) return;
  const s = game.state;
  const before = level(s, skill);
  s.mastery[skill] = (s.mastery[skill] || 0) + amount;
  const after = level(s, skill);
  game.emit('xp', { skill, amount });
  if (after > before) {
    const def = SKILLS.find((k) => k.id === skill);
    game.emit('levelup', { skill, level: after, perk: def?.perks[after - 1] || '' });
    checkUnlocks(game);
  }
}

// ---------- Unlocks (recipes & buildings that start hidden)
export function conditionMet(state, u) {
  if (!u) return true;
  if (u.item) return !!state.seen[u.item];
  if (u.trade) return Object.entries(u.trade).some(([way, n]) => !!state.trade?.taken?.[way] && state.trade.rank[way] >= n);
  if (u.anyItem) return u.anyItem.some((id) => state.seen[id]);
  if (u.poi) return !!state.poi[u.poi];
  if (u.mastery) return level(state, u.mastery[0]) >= u.mastery[1];
  if (u.friend) return (state.commissions?.by?.[u.friend[0]] || 0) >= u.friend[1];
  if (u.floor) return state.modules.some((m) => m.m === 'm_floor');
  if (u.cat) return !!state.cat?.name;
  // An animal met, once there is a home to put it in.
  if (u.met) return `wildlife:${u.met}` in state.journal && (state.buildings.some((b) => b.type === 'cabin') || !!state.goalsDone.g_cabin);
  if (u.notebook) return wholeNotebook(state);
  if (u.cook) return !!state.seen[u.cook] && (state.buildings.some((b) => b.type === 'campfire') || state.modules.some((m) => m.m === 'f_stove'));
  if (u.built) return state.buildings.some((b) => b.type === u.built);
  if (u.neighbours) return Object.keys(state.folk?.who ?? {}).length >= u.neighbours;
  if (u.turns) return Object.keys(state.journal).filter((k) => k.startsWith('turns:')).length >= u.turns;
  if (u.flows) return state.journal.brook_lake !== undefined && state.time.day > state.journal.brook_lake;
  return false;
}

export function isKnown(state, def) { if (def.settler) return state.folk?.next === def.settler; return !def.unlock || !!state.known[def.id]; }

export function checkUnlocks(game) {
  const s = game.state;
  for (const list of [RECIPES, BUILDINGS]) {
    for (const def of list) {
      if (!def.unlock || s.known[def.id]) continue;
      if (conditionMet(s, def.unlock)) {
        s.known[def.id] = true;
        game.emit('unlock', { kind: list === RECIPES ? 'recipe' : 'building', id: def.id, name: def.name, from: def.from });
      }
    }
  }
}

// ---------- Journal
export function discover(game, key, info = {}) {
  const s = game.state;
  if (s.journal[key] !== undefined) return false;
  s.journal[key] = s.time.day;
  game.emit('journal', { key, ...info });
  addXp(game, 'exploration', info.xp ?? 6);
  return true;
}
