// The wood by the houses (data/clearing.js). Pure; no DOM.
//
// state.folk.clear = { way, day, on, n, sum } or null: your answer and when; n
// trees taken on day `on`, and all in all. What you planted and golden trees are
// never touched, whatever the answer was, and an ancient one only where it stands
// right in front of a house.
import { CLEAR, CLEAR_BY_ID } from '../data/clearing.js';
import { BUILDING_BY_ID } from '../data/buildings.js';
import { SEASONS, DAYS_PER_SEASON } from '../data/world.js';
import { addItem } from './progress.js';

const YEAR = SEASONS.length * DAYS_PER_SEASON, OFTEN = 8; // so many in the way before anybody mentions it
export const THIN_LOGS = 2, SHARED = 6; // logs of a tree for you; so many trees a day, the rest is everybody's firewood
const num = (v) => (Number.isFinite(v) && v >= 0 ? Math.floor(v) : 0);
export function readClear(f) {
  const c = f.clear; return { clear: c && typeof c === 'object' && Object.hasOwn(CLEAR_BY_ID, c.way) ? { way: c.way, day: num(c.day), on: num(c.on), n: num(c.n), sum: num(c.sum) } : null };
}
// Where people live and work: [x, z, half its width, how much of the clearing it
// gets, whether it is your own house]. Yours is seen to first.
const HOMES = new Set(['cabin', 'workbench', 'sawmill', 'carpentry', 'carving', 'pavilion', 'notice_board', 'campfire']);
export function yards(game) {
  const out = [];
  for (const b of game.state.buildings) { const d = BUILDING_BY_ID[b.type]; if (!d || !(HOMES.has(b.type) || d.settler)) continue; const [w, h] = b.rot % 2 ? [d.size[1], d.size[0]] : d.size; out.push([b.x + w / 2, b.z + h / 2, Math.max(w, h) / 2, b.type === 'cabin' || d.settler ? 1 : 0.4, b.type === 'cabin' ? 6 : 0]); }
  for (const t of game.folk?.touches ?? []) if ((t.work || t.use || t.arc) && t.kind === 'solid') out.push([t.x + 0.5, t.z + 0.5, t.work ? 1.5 : 0.8, 0.3, 0]);
  return out;
}
// How much a tile is in the way: more than 0 in front of a house, as one
// looks at the valley from the south-east; `near`: also all round it. An
// ancient tree is `tall` and hides what stands further behind it.
export function inTheWay(list, x, z, near = 0, tall = false) {
  let most = 0;
  for (const [cx, cz, r, wide, first] of list) {
    const dx = x + 0.5 - cx, dz = z + 0.5 - cz, along = (dx + dz) * 0.707, side = Math.abs(dx - dz) * 0.707, d = Math.hypot(dx, dz);
    if (along > 0 && along < r + (tall ? 7 : 5.2) && side < r + (tall ? 1.8 : 1.2)) most = Math.max(most, 22 + first - along - side);
    else if (near && d < r + near * wide) most = Math.max(most, 8 + first - d * 0.6);
  }
  return most;
}
const mine = (t) => t.planted || t.golden || t.kept || t.wait;
export function nextTrees(game, way) {
  const list = yards(game), near = CLEAR_BY_ID[way]?.near ?? 0;
  return game.state.trees.filter((t) => !t.stump && !mine(t) && !game.chop.has(t.id)).map((t) => [inTheWay(list, t.x, t.z, near, t.stage >= 4), t]).filter((e) => e[0] > (e[1].stage >= 4 ? 11 : 0)).sort((a, b) => b[0] - a[0] || a[1].id - b[1].id).map((e) => e[1]);
}
export function clearDue(game) {
  const s = game.state, f = s.folk; if (!Object.keys(f.who).length) return false;
  if (f.clear) return s.time.day >= f.clear.day + YEAR;
  return Object.keys(f.done).length >= 1 && nextTrees(game, 'few').length >= OFTEN;
}
export function clearQuestion(s) { return { title: CLEAR.title, ask: s.folk.clear ? CLEAR.again : CLEAR.ask, ways: CLEAR.ways }; }
export function setClear(s, way) { s.folk.clear = { way, day: s.time.day, on: s.time.day, n: 0, sum: s.folk.clear?.sum ?? 0 }; }

// The next tree that somebody could see to today, or null.
export function treeToday(game) {
  const s = game.state, c = s.folk?.clear, w = c && CLEAR_BY_ID[c.way]; if (!w?.each || game.guest) return null;
  if (c.on !== s.time.day) { c.on = s.time.day; c.n = 0; }
  return c.n < w.each ? nextTrees(game, c.way)[0] ?? null : null;
}
// Down it comes, and the logs are carried to your wall. No sprout follows.
export function thin(game, tree, by = null) {
  const s = game.state, c = s.folk.clear; if (!c || tree.stump || mine(tree) || !s.trees.includes(tree)) return false;
  c.n++; c.sum++; const small = tree.stage < 3;
  const logs = small || c.n > SHARED ? 0 : THIN_LOGS;
  if (logs) addItem(game, `${tree.sp}_log`, logs, 'thinned');
  tree.stump = small ? 1 : 150; tree.quiet = true;
  game.emit('thinned', { tree, by, n: c.n, logs });
  return true;
}
// At nightfall whatever was left of the day's work is done where you do not see it.
export function updateClearing(game) {
  const s = game.state, p = s.player; if (s.time.t < 0.8 || !s.folk?.clear) return 0;
  let n = 0; for (let t = treeToday(game); t && n < 26; t = treeToday(game)) { if (Math.hypot(t.x - p.x, t.z - p.z) < 9 && s.time.t < 0.9) break; thin(game, t); n++; }
  return n;
}
// Do wild seeds keep off this tile?
export function keepsOff(game, x, z) {
  const c = game.state.folk?.clear, w = c && CLEAR_BY_ID[c.way]; if (w && w.id === 'wild') return false;
  return inTheWay(yards(game), x, z, w?.near ?? 0) > 0;
}
export function clearTouches(s) {
  const c = s.folk?.clear, w = c && CLEAR_BY_ID[c.way], homes = Object.keys(s.folk?.who ?? {}); if (!w || !homes.length || s.time.day <= c.day) return [];
  return w.put.flatMap((p) => Array.from({ length: p.n }, (_, i) => ({ key: `clear:${w.id}:${i}`, clear: true, id: homes[i % homes.length], model: p.model, kind: p.kind, where: p.where ?? (i % 3 ? 'home' : 'cabin'), f: 0.5, says: p.says, said: w.say, day: c.day, opts: { c: i, i } })));
}
export const clearWord = (s, n) => { const c = s.folk?.clear, w = c && CLEAR_BY_ID[c.way]; return w && s.time.day > c.day ? w.later[n % w.later.length] : null; };
