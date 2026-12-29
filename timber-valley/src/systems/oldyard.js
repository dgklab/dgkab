// Ember’s old yard (data/oldyard.js, docs/DESIGN.md, “Ember’s old yard”). Only
// in worlds begun from 2.26 on: `state.old` is null in every other. Pure: no DOM.
//
// state.old = { at: { bench: 0–2, … }, x, z, pile, fire, fires }: 1 is cleared
// of brambles and 2 taken down; where the fire is; how much lies on the pile;
// `fire` = { night, n } the last one lit; how many there have been.
// Where the ruins lie is in the land itself (core/worldgen.js, `terrain.yard`).
import { RUINS, RUIN_BY_ID, OVERGROWN, STONES, PILE } from '../data/oldyard.js';
import { BUILDING_BY_ID, buildingCost, footprint } from '../data/buildings.js';
import { countName, aName } from '../data/items.js';
import { yardRoom } from '../core/worldgen.js';
import { neighboursOf, isFound, TOLD } from './neighbours.js';
import { hasBrook } from './brook.js';
import { addItem, removeItems, count } from './progress.js';

const MOST = 14, DUSK = 0.74, DAWN = 0.26, FEED = 4;
const whole = (n, hi) => (Number.isInteger(n) && n > 0 ? Math.min(n, hi) : 0);
export const newOld = (yard) => ({ at: {}, x: yard.fire.x, z: yard.fire.z, pile: 0, fire: null, fires: 0 });
export function readOld(o, lay, yard) {
  if (lay < 3 || !yard) return null; const n = newOld(yard); if (!o || typeof o !== 'object') return n;
  for (const r of RUINS) { const k = whole(o.at?.[r.id], 2); if (k) n.at[r.id] = k; }
  return { ...n, pile: whole(o.pile, MOST), fires: whole(o.fires, 1e6), fire: o.fire && Number.isInteger(o.fire.night) ? { night: o.fire.night, n: whole(o.fire.n, 4) || 1 } : null };
}
const here = (g) => !g.guest && (g.state.place ?? 'vale') === 'vale' && !!g.state.old && !!g.terrain.yard;
export const stageOf = (s, id) => s.old?.at[id] ?? 0;
const tiles = (g, r) => { const p = g.terrain.yard[r.id], out = []; for (let b = 0; b < r.size[1]; b++) for (let a = 0; a < r.size[0]; a++) out.push([p.x + a, p.z + b]); return out; };
const middle = (g, r) => { const p = g.terrain.yard[r.id]; return { x: p.x + r.size[0] / 2, z: p.z + r.size[1] / 2 }; };
export const placeOfOld = (g, id) => (id === 'fire' ? { id, old: true, x: g.state.old.x + 0.5, z: g.state.old.z + 0.5 } : middle(g, RUIN_BY_ID[id]));

// What still stands is walked round and not built on; what is down is open ground.
export function layOld(g) {
  for (const i of g.oldTiles ?? []) { g.reserved.delete(i); g.blockedPoi.delete(i); } g.oldTiles = []; if (!here(g)) return;
  const W = g.terrain.W, take = ([x, z]) => { const i = z * W + x; if (g.index.buildings.has(i) || g.modules.tiles.has(i)) return; g.oldTiles.push(i); g.reserved.add(i); g.blockedPoi.add(i); };
  for (const r of RUINS) if (stageOf(g.state, r.id) < 2) tiles(g, r).forEach(take);
  take([g.state.old.x, g.state.old.z]);
}

// What nobody has cleared yet catches the light now and then when one is near,
// whatever the goal is: [{ x, z, kind }].
export function oldGlints(g, radius = 11) {
  if (!here(g)) return []; const p = g.state.player;
  return RUINS.filter((r) => !stageOf(g.state, r.id)).map((r) => ({ ...middle(g, r), kind: 'old' })).filter((q) => Math.hypot(q.x - p.x, q.z - p.z) < radius);
}
// The paths between what Ember had, as long as the land remembers them.
export const oldPaths = (g) => (here(g) ? yardRoom(g.terrain).paths : []);

// --- Evenings. A fire burns from when it is lit until the next morning.
export const isDusk = (s) => s.time.t >= DUSK || s.time.t < DAWN;
const night = (s) => (s.time.t < DAWN ? s.time.day - 1 : s.time.day);
export const burning = (s) => !!s.old?.fire && isDusk(s) && s.old.fire.night === night(s);
export const sizeOf = (n) => (n <= 3 ? 1 : n <= 6 ? 2 : n <= 9 ? 3 : 4);
export const mayLight = (s) => !!s.old && s.old.pile > 0 && isDusk(s) && !burning(s);
export const mayFeed = (s) => !!s.old && !s.old.pile && !burning(s) && count(s, 'branch') >= FEED;
export const FEED_COST = { branch: FEED };
export const fireAt = (s) => (burning(s) && (s.place ?? 'vale') === 'vale' ? { x: s.old.x, z: s.old.z, old: true } : null);
export const stillBurns = (s, fire) => (fire.old ? !!fireAt(s) : s.buildings.includes(fire));
// The first evening there is something to burn: said once.
export const duskNow = (g) => here(g) && !g.state.old.fires && g.state.old.pile > 0 && isDusk(g.state);

// What stands close enough to these stones to do well by it (of the pairs one knows).
const beside = (g, r) => neighboursOf(g.state, { type: r.type, ...g.terrain.yard[r.id], rot: 0 }).find((n) => n.pair.id === TOLD || isFound(g.state, n.pair.id))?.other ?? null;
// What can be raised on these stones, and for what: a third less than elsewhere.
export function stonesAt(g, type, x, z, rot = 0) {
  if (!here(g)) return null; const r = RUINS.find((q) => q.type === type); if (!r || stageOf(g.state, r.id) < 2) return null;
  const p = g.terrain.yard[r.id], [w, d] = footprint(BUILDING_BY_ID[type], rot); return x === p.x && z === p.z && w === r.size[0] && d === r.size[1] ? r : null;
}
export const less = (cost) => Object.fromEntries(Object.entries(cost).map(([id, n]) => [id, Math.ceil(n * 2 / 3)]));
// What one is spared by building there, and how that is said: “1 Pine Log”.
export const spared = (cost) => Object.fromEntries(Object.entries(cost).map(([id, n]) => [id, n - Math.ceil(n * 2 / 3)]).filter(([, n]) => n > 0));
export const inWords = (cost) => Object.entries(cost).map(([id, n]) => `${n} ${countName(id, n)}`).join(', ').replace(/, ([^,]*)$/, ' and $1');
export const costOn = (g, def, sp, x, z, rot) => { const c = buildingCost(def, sp); return stonesAt(g, def.id, x, z, rot) ? less(c) : c; };
export const bare = (g, id) => here(g) && stageOf(g.state, id) === 2 && tiles(g, RUIN_BY_ID[id]).every(([x, z]) => !g.buildingAt(x, z) && !g.modules.touches(x, z) && !g.index.trees.has(z * g.terrain.W + x) && !hasBrook(g, x, z));
// Seeds that fall, and other people's seedlings, keep off the stones. The
// player may plant there; then nothing is offered until the tree is gone.
export const onStones = (g, x, z) => here(g) && RUINS.some((r) => bare(g, r.id) && tiles(g, r).some(([a, b]) => a === x && b === z));
// Whoever wants to build one of the small ones begins on its stones, if they are
// near. It can be moved from there like anything else. (The house has a way of its own.)
export function startsOn(g, type, far = 20) {
  const r = RUINS.find((q) => q.type === type && q.id !== 'house'), p = g.state.player; if (!r || !bare(g, r.id)) return null;
  const { x, z } = g.terrain.yard[r.id]; return Math.hypot(x - p.x, z - p.z) <= far ? { x, z, rot: 0 } : null;
}
// Where to look when somebody wants to build this: the ruin of one, or its stones.
export function oldOf(g, type) {
  if (!here(g)) return null; const r = RUINS.find((q) => q.type === type); if (!r || g.state.buildings.some((b) => b.type === type)) return null;
  return stageOf(g.state, r.id) < 2 || bare(g, r.id) ? { id: r.id, old: true, down: stageOf(g.state, r.id) === 2, ...middle(g, r) } : null;
}

// --- What one does there. Each returns { title, told } or null.
export function workOld(g, id) {
  const s = g.state, r = RUIN_BY_ID[id]; if (!here(g) || !r || stageOf(s, id) > 1) return null;
  const o = s.old, n = o.at[id] = stageOf(s, id) + 1; o.pile = Math.min(MOST, o.pile + (n === 1 ? 1 : r.rot));
  if (n === 2) for (const [k, q] of Object.entries(r.gives)) addItem(g, k, q, 'old');
  layOld(g); if (g.folk) g.folk.stale = true; g.emit('oldYard', { id, stage: n });
  return n === 1 ? { title: r.name, told: r.found } : { title: 'Down', told: r.told, gives: r.gives };
}
export function lightFire(g) {
  const s = g.state; if (!here(g) || !mayLight(s)) return null; const o = s.old, n = sizeOf(o.pile);
  o.fire = { night: night(s), n }; o.pile = 0; o.fires++; if (g.folk) g.folk.stale = true; g.emit('oldFire', { n });
  return o.fires === 1 ? PILE.first : { title: 'It burns', told: PILE.burns[n - 1] };
}
export function feedFire(g) {
  const s = g.state; if (!here(g) || !mayFeed(s)) return null; removeItems(g, FEED_COST); s.old.pile = 2; if (g.folk) g.folk.stale = true; return true;
}

// --- How it stands in the world (systems/folk.js). Flat, because layOld() has
// already said what can be walked on.
export const oldKey = (s) => (s.old ? `${RUINS.map((r) => stageOf(s, r.id)).join('')}${sizeOf(s.old.pile)}${s.old.pile ? 1 : 0}${burning(s) ? s.old.fire.n : ''}` : '');
export function oldTouches(g) {
  if (!here(g)) return []; const s = g.state, o = s.old, on = burning(s);
  const one = (id, model, says, opts) => { const at = placeOfOld(g, id), x = Math.floor(at.x), z = Math.floor(at.z); return { key: `old:${id}`, id: 'home', model, kind: 'flat', says, old: id, fixed: [x, z], mid: [at.x, at.z], size: RUIN_BY_ID[id]?.size ?? [1, 1], wide: Math.max(...(RUIN_BY_ID[id]?.size ?? [1, 1])), opts }; };
  const out = RUINS.filter((r) => stageOf(s, r.id) < 2 || bare(g, r.id)).map((r) => one(r.id, 'o_ruin', stageOf(s, r.id) ? r.name.toLowerCase() : 'something under the brambles', { id: r.id, n: stageOf(s, r.id) }));
  if (!g.buildingAt(o.x, o.z)) out.push(one('fire', 'o_fire', on ? 'the fire' : 'the fire ring', { pile: o.pile ? sizeOf(o.pile) : 0, on: on ? o.fire.n : 0, ash: o.fires > 0 }));
  return out;
}
// What the card by it says: { name, line, do: [what, text] }, and on bare stones
// { up, act }: what can stand there. `full` is what that costs anywhere else.
export function cardOf(g, id, full = null) {
  const s = g.state;
  if (id === 'fire') {
    const on = burning(s), o = s.old;
    return { name: on ? 'The fire' : o.pile ? PILE.name : 'The fire ring', line: on ? PILE.burns[o.fire.n - 1] : o.pile ? (isDusk(s) ? PILE.dusk : PILE.day) : o.fires ? PILE.ash : PILE.none, do: mayLight(s) ? ['fire', PILE.light] : mayFeed(s) ? ['feed', PILE.feed] : null };
  }
  const r = RUIN_BY_ID[id], n = stageOf(s, id);
  return n === 0 ? { name: OVERGROWN.name, line: OVERGROWN.line, do: ['old', OVERGROWN.say] } : n === 1 ? { name: r.name, line: r.found, do: ['old', OVERGROWN.down] } : onItsStones(g, r, full);
}
function onItsStones(g, r, full) {
  const def = BUILDING_BY_ID[r.type], a = aName(def.name), by = beside(g, r);
  return { name: STONES.name, line: full ? STONES.line(a, inWords(spared(full))) + (by ? ` ${STONES.beside(BUILDING_BY_ID[by.type].name.toLowerCase())}` : '') : STONES.later(a), up: def.id, act: OVERGROWN.up(a) };
}
