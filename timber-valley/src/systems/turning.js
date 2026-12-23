// The wheel by the brook, the cogs, and what they turn (data/turning.js).
// Always worked out from where things stand and how the water runs, so nothing
// is saved but the day each thing was first seen to turn. Pure; no DOM.
import { TURNED, OTHERWISE, CRAFTS, WATERS, DRINKS } from '../data/turning.js';
import { BUILDING_BY_ID, footprint } from '../data/buildings.js';
import { TILE } from '../core/worldgen.js';
import { bedOf } from './brook.js';
import { discover } from './progress.js';

const SIDES = [[1, 0], [-1, 0], [0, 1], [0, -1]], NONE = { wheels: [], cogs: [], things: [], speed: new Map() };
export const isWheel = (b) => b.type === 'little_wheel', isCog = (b) => b.type === 'cog';
export const frontOf = (rot) => { const a = -rot * Math.PI / 2; return [Math.round(Math.sin(a)), Math.round(Math.cos(a))]; };

// How hard the water pushes at a tile: less after every fork, more downhill,
// and only half under the ice. Nothing where it stands still.
export function pushAt(game, i) {
  const b = game.state.brook, bed = bedOf(b), q = b && bed.get(i); if (!q || i === b.spring || game.terrain.tiles[i] === TILE.WATER || !q.outs.length) return 0;
  const W = game.terrain.W, h = (k) => game.heightAt(k % W + 0.5, Math.floor(k / W) + 0.5);
  let share = 1, at = i; for (const seen = new Set(); at !== b.spring && !seen.has(at);) { seen.add(at); at = bed.get(at)?.ins[0]; if (at === undefined) return 0; share /= Math.max(1, bed.get(at).outs.length); }
  const fall = h(q.ins[0] ?? i) - h(q.outs[0]);
  return Math.max(0.3, 1.05 + fall * 2.2) * (0.45 + share * 0.55) * (game.season?.id === 'winter' ? 0.5 : 1);
}
const wheelPush = (game, b) => { const [fx, fz] = frontOf(b.rot); return pushAt(game, (b.z + fz) * game.terrain.W + b.x + fx); };

// Everything that turns: { wheels, cogs, things: [{ b, by, speed }], speed: id → −3…3 }.
export function machine(game) {
  const s = game.state; if (!s.brook || !s.buildings.some(isWheel)) return NONE;
  const out = { wheels: [], cogs: [], things: [], speed: new Map() }, done = new Set();
  for (const w of s.buildings) {
    if (!isWheel(w) || done.has(w)) continue;
    // All that hangs together turns together, driven by all its wheels.
    const net = [w], things = new Map(); done.add(w);
    for (let k = 0; k < net.length; k++) for (const [dx, dz] of SIDES) {
      const o = game.buildingAt(net[k].x + dx, net[k].z + dz); if (!o || done.has(o)) continue;
      if (isWheel(o) || isCog(o)) { done.add(o); net.push(o); } else if (BUILDING_BY_ID[o.type] && !BUILDING_BY_ID[o.type].walkable && !things.has(o)) things.set(o, net[k]);
    }
    const push = net.filter(isWheel).reduce((n, q) => n + wheelPush(game, q), 0), v = push && Math.max(0.25, Math.min(2.6, push / (1 + things.size * 0.1 + net.filter(isCog).length * 0.02)));
    for (const q of net) { out.speed.set(q.id, v * ((q.x + q.z) % 2 ? -1 : 1)); (isWheel(q) ? out.wheels : out.cogs).push(q); }
    if (v) for (const [b, by] of things) if (!out.speed.has(b.id)) { out.speed.set(b.id, v); out.things.push({ b, by, speed: v }); }
  }
  return out;
}
export const paceOf = (v) => (!v ? 0 : Math.abs(v) < 0.6 ? 1 : Math.abs(v) < 1.25 ? 2 : 3);
export const turned = (type) => TURNED[type] ?? OTHERWISE;

// Kept with the game, and worked out again when something is moved or dug.
export function updateTurning(game) {
  const m = game.machine = machine(game); byState.set(game.state, new Set(m.things.map((t) => t.b)));
  if (game.guest) return m;
  game.turnMore = false; let n = 0;
  for (const { b } of m.things) if (s0(game, b) && n++) { game.turnMore = true; break; } else if (discover(game, `turns:${b.type}`, { kind: 'turns', title: BUILDING_BY_ID[b.type].name, text: turned(b.type).says, xp: 4 })) game.emit('turns', { b });
  return m;
}
const byState = new WeakMap(), s0 = (game, b) => game.state.journal[`turns:${b.type}`] === undefined;
export const isTurned = (state, b) => !!byState.get(state)?.has(b);
export const turnedKinds = (state) => [...new Set([...(byState.get(state) ?? [])].map((b) => b.type))];
export const craftHelp = (state, station) => { for (const b of byState.get(state) ?? []) if (BUILDING_BY_ID[b.type]?.station === station && turned(b.type).does === 'craft') return CRAFTS; return 1; };
// A bed right by the brook drinks from it by itself.
export function drinks(state, b, W) { const bed = state.brook && bedOf(state.brook); if (!bed?.size) return false; for (const [dx, dz] of [...SIDES, [1, 1], [1, -1], [-1, 1], [-1, -1]]) if (bed.has((b.z + dz) * W + b.x + dx)) return true; return false; }
export const waterHelp = (state, b, W) => (isTurned(state, b) ? WATERS : W && drinks(state, b, W) ? DRINKS : 1);
export const turnedSoFar = (s) => Object.keys(TURNED).filter((id) => s.journal[`turns:${id}`] !== undefined).map((id) => ({ id, name: BUILDING_BY_ID[id].name, says: TURNED[id].says }));

// Which way a wheel has to face at (x, z), or null: `ok` says whether a tile will do.
export const facing = (def, x, z, now, ok) => { for (let k = 0; k < 4; k++) { const rot = (now + k) % 4; if (ok(x, z, rot)) return rot; } return null; };
export const middle = (b) => { const [w, d] = footprint(BUILDING_BY_ID[b.type], b.rot || 0); return [b.x + w / 2, b.z + d / 2]; };
