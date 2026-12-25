// Ice along the shores in the winter. It sings when it is touched, as lake ice
// does in the cold: the more water there is under it, the deeper. Nothing is
// counted, and nobody is told the rule; one can hear it by walking on.
import { TILE } from '../core/worldgen.js';

const wet = (t, x, z) => x >= 0 && z >= 0 && x < t.W && z < t.H && t.tiles[z * t.W + x] === TILE.WATER;
export const FROM = 0.6; // so much winter it takes (world.js seasonVals.snow)
export const NOTES = [38, 41, 45, 48, 50, 53]; // deep first; D minor with its seventh, whichever two are played
export function iceAt(game, x, z, snow = 1) {
  const t = game.terrain; x = Math.floor(x); z = Math.floor(z);
  if (snow < FROM || !wet(t, x, z)) return null;
  let land = false, n = 0; for (let b = -4; b <= 4; b++) for (let a = -4; a <= 4; a++) if (wet(t, x + a, z + b)) n++; else if (Math.abs(a) <= 1 && Math.abs(b) <= 1) land = true;
  return land ? { x, z, note: Math.max(0, Math.min(NOTES.length - 1, Math.floor((1 - n / 70) * NOTES.length))) } : null;
}
