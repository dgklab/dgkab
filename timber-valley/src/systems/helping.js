// Neighbours who lend a hand when something large goes up (docs/DESIGN.md,
// “Many hands”). They come if they are near and have nothing in their hands,
// drive in the last nails, wave, and go back to what they did. The building is
// yours to use from the first moment, with them or without. Nothing is saved.
import { NEAR } from './raising.js';
import { SETTLERS } from '../data/settlers.js';

export const MOST = 3, HURRY = 1.55, NAILS = 4.2; // at most so many, how much faster they walk, and seconds they hammer
const FREE = new Set(['home', 'work']);
const free = (v) => FREE.has(v.state) && !(v.talk > 0) && !v.told && !v.later && !v.guest && !v.carry && !v.fells && !v.cuts && !v.task && !v.goal?.fells && !v.goal?.cuts && !['bed', 'fire', 'you', 'cut', 'rack', 'task', 'cook'].includes(v.goal?.kind);
export const awake = (s) => s.time.t > 0.23 && s.time.t < 0.83;

// The ground round it, a step out: where one can stand and reach.
export function standRound(game, tiles) {
  const own = new Set(tiles.map(([x, z]) => `${x},${z}`)), out = new Map(), p = game.state.player;
  for (const [x, z] of tiles) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const q = [x + a, z + b], k = q.join(); if (!own.has(k) && game.walkable(...q) && Math.hypot(q[0] + 0.5 - p.x, q[1] + 0.5 - p.z) > 0.9) out.set(k, q); }
  return [...out.values()];
}
// Send for those who can come. `at` = { x, z } is the middle of it. Returns them.
export function lendHands(game, at, tiles) {
  const s = game.state, folk = game.folk, across = game.across; if (game.guest || !folk || folk.party === 'on' || !awake(s)) return [];
  const all = [...folk.list.filter((v) => SETTLERS[v.patron]), ...(across?.a?.over && !across.busy ? across.people() : [])], far = (v) => Math.hypot(v.x - at.x, v.z - at.z);
  const spots = standRound(game, tiles), out = [];
  for (const v of all.filter((q) => free(q) && far(q) < NEAR).sort((a, b) => far(a) - far(b))) {
    if (out.length >= MOST) break;
    const open = spots.filter(([x, z]) => out.every((o) => Math.hypot(o.spot[0] - x, o.spot[1] - z) > 1.2)).sort((a, b) => Math.hypot(a[0] + 0.5 - v.x, a[1] + 0.5 - v.z) - Math.hypot(b[0] + 0.5 - v.x, b[1] + 0.5 - v.z)).slice(0, 4);
    const goal = { kind: 'work', at: [at.x, at.z], pose: 'raise', help: true }; v.pause = 0; v.watch = null; v.work = null;
    if (!(v.across ? across.go(open, goal) : folk.go(v, open, goal))) continue;
    const end = v.path.at(-1) ?? [v.x, v.z]; v.hurry = HURRY; v.greeted = true; v.helped = s.time.day; out.push({ v, spot: [Math.floor(end[0]), Math.floor(end[1])] });
  }
  return out.map((o) => o.v);
}
// They are there: a few nails, and then a wave.
export function nailing(v) { v.state = 'work'; v.pose = 'raise'; v.t = NAILS; v.hurry = 0; v.nails = true; }
export function nailed(v) { if (!v.nails) return; v.nails = false; v.wave = 1.6; }

// What they say about it, if one asks them the same day. Once.
export const SAYS = {
  tobben: 'I held the other end. If it leans, that was the end I was not holding.',
  isa: 'The bees came too, to see if it was for them. I told them to ask you.',
  raskin: 'Good timber. I knocked on it, and it answered. That is all one can ask.',
  solve: 'Did you see? I hit every nail! One of them twice, and my thumb once.',
  halvard: 'It would float, you know. I checked. One never knows with houses.',
};
export function helpLine(s, v) { if (v.helped !== s.time.day || v.nails || !Object.hasOwn(SAYS, v.patron)) return null; v.helped = null; return SAYS[v.patron]; }
