// Kitchen beds (data/garden.js). Pure. A bed remembers its crop and for how
// long it has grown; ripe is as far as it goes, for as long as you like.
import { livesHere, homeOf } from './folk.js';
import { CROP_BY_ID, GROW, PICK } from '../data/garden.js';
import { waterHelp } from './turning.js';
import { addItem, addXp } from './progress.js';
import { neighboursOf } from './neighbours.js';

export const isBedOfEarth = (b) => b?.type === 'garden_bed';
export const stageOf = (b) => (!isBedOfEarth(b) || !Object.hasOwn(CROP_BY_ID, b.crop ?? '') ? -1 : b.grown >= GROW ? 3 : Math.floor((b.grown || 0) / GROW * 3));

export function sow(game, b, crop) {
  if (!isBedOfEarth(b) || !CROP_BY_ID[crop] || game.guest || b.crop === crop) return false;
  b.crop = crop; b.grown = 0;
  game.emit('rebuilt', { building: b }); game.emit('sown', { building: b });
  return true;
}
export function pickBed(game, b) {
  if (stageOf(b) !== 3 || game.guest) return 0;
  b.grown = 0;
  const n = PICK + (neighboursOf(game.state, b).some((q) => q.pair.id === 'bees') || beesNear(game.state, b) ? 1 : 0);
  addItem(game, b.crop, n, 'gather'); addXp(game, 'cultivation', 4);
  game.emit('rebuilt', { building: b }); game.emit('gardenPicked', { crop: b.crop, n });
  return n;
}
// One basket for the whole garden: every ripe bed within a few steps of `b`.
export function pickAround(game, b, reach = 5) {
  return game.state.buildings.filter((q) => stageOf(q) === 3 && Math.hypot(q.x - b.x, q.z - b.z) <= reach).reduce((n, q) => n + pickBed(game, q), 0);
}
export function updateGarden(game, dt) {
  for (const b of game.state.buildings) {
    if (b.type !== 'garden_bed' || !b.crop || b.grown >= GROW) continue;
    const was = stageOf(b);
    b.grown = Math.min(GROW, (Number.isFinite(b.grown) ? b.grown : 0) + dt * waterHelp(game.state, b, game.terrain.W));
    if (stageOf(b) !== was) game.emit('rebuilt', { building: b });
  }
}

// Isa's bees come to every bed within a good flight of the house.
export const beesNear = (s, b) => { if (!livesHere(s, 'isa')) return false; const h = homeOf(s, 'isa'); return !!h && Math.hypot(h.x - b.x, h.z - b.z) < 12; };
