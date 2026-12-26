// Small moments of life for the forester, with no effect on play:
// carrying a freshly felled log home, and sitting down to rest.
//
// Carrying: after a tree comes down, the forester shoulders a log and walks
// with it until they stop in the yard (near a woodpile, log rack, cabin or
// workshop), start on another tree, or a minute has passed.
//
// Resting: left alone for a few seconds near a garden bench or a campfire,
// the forester sits down: on the bench, facing the way it faces, or on the
// ground, facing the fire. Any instruction gets them up again.

import { BUILDING_BY_ID } from '../data/buildings.js';
import { LEVEL_H, FLOOR_T } from './modules.js';
import { fireAt } from './oldyard.js';

export const REST_AFTER = 8;       // seconds of stillness before sitting down
export const CARRY_FOR = 60;       // seconds before a carried log is set down anyway
const BENCH_REACH = 2.2;           // from the forester to the bench's centre
const FIRE_REACH = 3;
const CHAIR_REACH = 1.6, STOVE_REACH = 1.8;
const YARD = ['woodpile', 'log_rack', 'cabin', 'workbench', 'sawmill', 'carpentry'];
const YARD_REACH = 2.5;

const centre = (b) => {
  const [sw, sd] = BUILDING_BY_ID[b.type]?.size ?? [1, 1];
  const [w, d] = b.rot % 2 ? [sd, sw] : [sw, sd];
  return { x: b.x + w / 2, z: b.z + d / 2, r: Math.max(w, d) / 2 };
};

// The nearest place to rest from (x, z), or null. A bench beats a fire.
// `taken`: the chairs guests are sitting in.
export function restSpot(state, x, z, lv = 0, taken = []) {
  const used = [].concat(taken);
  let best = null;
  // A chair in a house of your own, on the storey you are on.
  for (const m of state.modules ?? []) {
    if (m.m !== 'f_chair' || m.lv !== lv || used.includes(m)) continue;
    const d = Math.hypot(m.x + 0.5 - x, m.z + 0.5 - z);
    if (d > CHAIR_REACH || (best && best.rank <= d)) continue;
    best = { kind: 'bench', x: m.x + 0.5, z: m.z + 0.5, y: m.y + m.lv * LEVEL_H + FLOOR_T, heading: -(m.dir ?? 0) * Math.PI / 2, rank: d };
  }
  // Or on the floor in front of a stove.
  for (const m of state.modules ?? []) {
    if (m.m !== 'f_stove' || m.lv !== lv) continue;
    const dx = m.x + 0.5 - x, dz = m.z + 0.5 - z, d = Math.hypot(dx, dz);
    if (d <= STOVE_REACH && !(best && best.rank <= 10 + d)) best = { kind: 'fire', x, z, heading: Math.atan2(dx, dz), rank: 10 + d };
  }
  if (!lv) for (const b of state.buildings) {
    const seat = b.type === 'bench' || BUILDING_BY_ID[b.type]?.seat;
    if (!seat && b.type !== 'campfire') continue;
    const c = centre(b);
    const d = Math.hypot(c.x - x, c.z - z);
    const reach = seat ? BENCH_REACH : FIRE_REACH;
    if (d > reach) continue;
    const rank = (seat ? 0 : 10) + d;
    if (best && best.rank <= rank) continue;
    const side = b.type === 'bench_two' ? 0.42 : 0; // one end is somebody else's
    best = seat
      // A bench model faces +z; the building turns by -rot quarter turns.
      ? { kind: 'bench', x: c.x + Math.cos(-(b.rot || 0) * Math.PI / 2) * side, z: c.z - Math.sin(-(b.rot || 0) * Math.PI / 2) * side, heading: -(b.rot || 0) * Math.PI / 2, rank }
      : { kind: 'fire', x, z, heading: Math.atan2(c.x - x, c.z - z), rank };
  }
  const own = lv ? null : fireAt(state); // the bonfire in the old yard
  if (own) { const dx = own.x + 0.5 - x, dz = own.z + 0.5 - z, d = Math.hypot(dx, dz); if (d <= FIRE_REACH && !(best && best.rank <= 10 + d)) best = { kind: 'fire', x, z, heading: Math.atan2(dx, dz), rank: 10 + d }; }
  if (best) delete best.rank;
  return best;
}

// Whether (x, z) is in the yard, where a carried log is set down.
export function inYard(state, x, z) {
  return state.buildings.some((b) => {
    if (!YARD.includes(b.type)) return false;
    const c = centre(b);
    return Math.hypot(c.x - x, c.z - z) <= YARD_REACH + c.r;
  });
}
