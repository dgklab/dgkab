// What you are met by when you come back: at the most two things that have
// happened, and one thread to pick up. Yours first, never a number, and never a
// word about how long it was (docs/DESIGN.md, “Coming back”). Pure; no DOM.
import { THREADS, WHEN_ALL_IS_DONE, NIGHT, MINE } from '../data/threads.js';
import { SPECIES_BY_ID } from '../data/species.js';
import { RECIPE_BY_ID } from '../data/recipes.js';
import { ITEM_BY_ID } from '../data/items.js';
import { BUILDINGS } from '../data/buildings.js';
import { PATRONS } from '../data/commissions.js';
import { nextStep } from './chapters.js';
import { underway } from './underway.js';

// The one thing to wonder about, at every step of the way.
export function threadOf(s) {
  const u = underway(s); if (u && !/ at home$/.test(u)) return u;
  return THREADS[nextStep(s)] ?? u ?? WHEN_ALL_IS_DONE;
}
const mine = (t) => t.planted && !t.stump;
export const heights = (s) => new Map(s.trees.filter(mine).map((t) => [t.id, t.stage + t.g]));
// The tree of yours that has grown the most since `was`, if one can see it.
export function myTree(s, was) {
  let best = null, most = 0;
  for (const t of s.trees) { if (!mine(t) || !was.has(t.id)) continue; const d = t.stage + t.g - was.get(t.id); if (t.stage > Math.floor(was.get(t.id)) && d > most) { most = d; best = t; } }
  return best;
}
export const treeWords = (t) => MINE[Math.min(MINE.length - 1, t.stage)].replace('{tree}', SPECIES_BY_ID[t.sp].short.toLowerCase());
// What was in the making and is done: said by name.
function madeWords(r) { const id = Object.keys(RECIPE_BY_ID[r].out)[0], n = RECIPE_BY_ID[r].out[id], name = ITEM_BY_ID[id].name.toLowerCase(); return n > 1 ? `The ${name}${/s$/.test(name) ? '' : 's'} you left in the making are done.` : `The ${name} you left in the making is done.`; }

// summary: what Game.catchUp returns. { lines, thread, at: { x, z } | null }
export function homecoming(s, summary) {
  const lines = [], home = (s.place ?? 'vale') === 'vale'; let at = null; const look = (x, z) => { at ??= { x, z }; };
  const t = s.trees.find((q) => q.id === summary.mine); if (t) { lines.push({ says: treeWords(t) }); look(t.x + 0.5, t.z + 0.5); }
  for (const { id, says } of summary.settled ?? []) lines.push({ says: `At ${PATRONS[id].name.replace('Old ', '')}’s: ${says}.` });
  if (summary.did) lines.push({ wrote: summary.did.wrote ?? null, says: summary.did.line });
  if (summary.made) { lines.push({ says: madeWords(summary.made) }); const type = BUILDINGS.find((b) => b.station && b.station === RECIPE_BY_ID[summary.made].station)?.id, b = s.buildings.find((q) => q.type === type); if (b) look(b.x + 0.5, b.z + 0.5); }
  if (summary.night && lines.length < 2 && home && !Object.keys(s.folk?.who ?? {}).length) lines.push({ says: NIGHT[s.time.day % NIGHT.length] });
  return { lines: lines.slice(0, 2), thread: threadOf(s), at };
}
