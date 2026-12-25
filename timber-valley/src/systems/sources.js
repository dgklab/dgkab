// “What gives me this?” From anything that is needed, back through the recipes
// to the trees. Pure: no DOM.
import { ITEM_BY_ID } from '../data/items.js';
import { RECIPES } from '../data/recipes.js';
import { SPECIES_BY_ID, STAGE_MATURE, STAGE_ANCIENT } from '../data/species.js';
import { isKnown } from './progress.js';
import { kindOf, treesOf } from './materials.js';
import { canFell } from './forest.js';

export const MOST = 14, REACH = 20;
const RAW = ['log', 'seed', 'bark', 'branch', 'resin', 'figured'];
const from = (id) => RECIPES.filter((r) => r.out[id]);

// What has to come from the woods for `n` of `id`, less what one has: { id: n }.
export function rawFor(s, id, n = 1, left = { ...s.inventory }, out = {}, depth = 0) {
  const had = Math.min(n, left[id] || 0); n -= had; if (had) left[id] -= had; if (n <= 0 || depth > 6) return out;
  if (RAW.includes(kindOf(id))) { out[id] = (out[id] || 0) + n; return out; }
  const all = from(id), r = all.find((q) => isKnown(s, q)) ?? all[0]; if (!r) return out;
  const runs = Math.ceil(n / r.out[id]); for (const [k, m] of Object.entries(r.in)) rawFor(s, k, m * runs, left, out, depth + 1);
  return out;
}
// `need` in all, or null for somebody who only wonders: then what one has does not count.
export function sourceOf(s, id, need = null) {
  const raw = Object.keys(rawFor(s, id, need ?? 1, need === null ? {} : undefined)), sp = [...new Set(raw.flatMap((k) => treesOf(k).map((t) => t.id)))];
  return { id, need, raw, sp, rare: raw.length > 0 && raw.every((k) => kindOf(k) === 'figured') };
}
// Whether there is a tree at the end of it at all, whatever one knows yet.
export const fromTrees = (id, depth = 0) => (RAW.includes(kindOf(id)) ? treesOf(id).length > 0 : depth < 7 && from(id).some((r) => Object.keys(r.in).some((k) => fromTrees(k, depth + 1))));

// The trees that give it, the nearest first; and the nearest of all, if none is near.
export function treesGiving(game, src, reach = REACH) {
  const s = game.state, p = s.player, d = (t) => Math.hypot(t.x + 0.5 - p.x, t.z + 0.5 - p.z);
  let all = s.trees.filter((t) => src.sp.includes(t.sp) && !t.stump && t.stage >= STAGE_MATURE && !t.kept && !t.wait);
  // Ancient and golden trees always hold the rare grain. Any other only may.
  if (src.rare) { const sure = all.filter((t) => t.golden || t.stage === STAGE_ANCIENT); if (sure.length) all = sure; }
  const can = all.filter((t) => canFell(s, t).ok), list = (can.length ? can : all).sort((a, b) => d(a) - d(b)), near = list.filter((t) => d(t) <= reach).slice(0, MOST);
  return { near, first: list[0] ?? null, far: !near.length && list.length > 0, tooHard: !can.length && all.length > 0 };
}
export const thing = (id) => ITEM_BY_ID[id]?.name ?? id;
export function kindsSay(sp) { const n = sp.map((id) => SPECIES_BY_ID[id].short.toLowerCase()); return n.length > 4 ? 'every tree' : n.length > 1 ? `${n.slice(0, -1).join(', ')} and ${n.at(-1)}` : n[0]; }
