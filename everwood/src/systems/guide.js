// First-steps guidance, shown in the world rather than in text: a soft glow on
// the tree to fell, a pulse on the dock button to open, a highlight on the card
// or recipe to choose. Only the first few goals are guided; after that the
// player has the rhythm and discovery is theirs. Pure: no DOM, no rendering.
import { SPECIES_BY_ID } from '../data/species.js';
import { RECIPES } from '../data/recipes.js';
import { canFell } from './forest.js';

export const GUIDED_GOALS = ['g_fell_pine', 'g_workbench', 'g_planks', 'g_plant'];
const inv = (s, id) => s.inventory[id] || 0;

// Nearest standing tree of a species the player can fell, by straight distance.
export function nearestFellable(game, spId, maxDist = 18) {
  const s = game.state, p = s.player;
  let best = null, bd = maxDist;
  for (const t of s.trees) {
    if (t.stump || t.sp !== spId || t.stage < 3 || !canFell(s, t).ok) continue;
    const d = Math.hypot(t.x + 0.5 - p.x, t.z + 0.5 - p.z);
    if (d < bd) { bd = d; best = t; }
  }
  return best;
}

// Returns { tree, dock, card, recipe, seed } (any may be null).
// `ctx` tells what the player is doing now: { panel, mode, choppingId }.
export function guideFor(game, ctx = {}) {
  const none = { tree: null, dock: null, card: null, recipe: null, seed: null };
  const s = game.state;
  const goal = game.currentGoal();
  if (!goal || !GUIDED_GOALS.includes(goal.id)) return none;
  const out = { ...none };
  const pointAtPine = () => {
    if (ctx.choppingId) return; // already doing it
    if (ctx.panel || ctx.mode === 'place' || ctx.mode === 'plant') return;
    const prev = ctx.prevTree;
    // Keep pointing at the same tree while it stands, so the light doesn't hop around.
    out.tree = prev && !prev.stump && prev.sp === 'pine' && s.trees.includes(prev) ? prev : nearestFellable(game, 'pine');
  };
  switch (goal.id) {
    case 'g_fell_pine':
      pointAtPine();
      break;
    case 'g_workbench':
      if (inv(s, 'pine_log') < 4) { pointAtPine(); break; }
      if (ctx.mode === 'place') break;
      if (ctx.panel === 'build') out.card = 'workbench'; else out.dock = 'build';
      break;
    case 'g_planks': {
      const r = ['wb_pine_plank', 'wb_birch_plank'].map((id) => RECIPES.find((x) => x.id === id)).find((x) => x && Object.entries(x.in).every(([id, n]) => inv(s, id) >= n));
      if (!r) { pointAtPine(); break; }
      if (ctx.panel === 'craft') out.recipe = r.id; else out.dock = 'craft';
      break;
    }
    case 'g_plant': {
      const seed = Object.keys(SPECIES_BY_ID).find((sp) => inv(s, `${sp}_seed`) > 0);
      if (!seed || ctx.mode === 'plant') break;
      if (ctx.panel === 'plant') out.seed = seed; else out.dock = 'plant';
      break;
    }
  }
  return out;
}
