// Sleeping until morning, in a bed of your own or in the cabin. Pure.
//
// Only from dusk to dawn, and never needed: it is for those who would rather
// not work in the dark. The night passes as it would have done anyway, for the
// woods and the workshops, here and in the other valleys.
import { BUILDING_BY_ID } from '../data/buildings.js';
import { updateForest } from './forest.js';
import { updateCrafting } from './crafting.js';
import { updateCommissions } from './commissions.js';
import { updateRestoration } from './restoration.js';
import { updateGarden } from './garden.js';
import { updateSeasonal } from './seasonal.js';

export const BEDTIME = 0.76, MORNING = 0.26;
export const isBed = (type) => !!BUILDING_BY_ID[type]?.bed;
export const bedtime = (state) => state.time.t >= BEDTIME || state.time.t < MORNING - 0.04;

// Returns { day, rain, grown } or null if it is not the hour for it.
export function sleep(game) {
  const s = game.state;
  if (game.guest || !bedtime(s)) return null;
  const tall = () => s.trees.filter((t) => t.stage >= 3 && !t.stump).length, before = tall(), v = game.visitors;
  v?.clear(); // whoever was here has gone home to bed too
  let left = ((MORNING - s.time.t + 1) % 1) * (game.settings.dayLength || 720), rain = false;
  while (left > 0) {
    const dt = Math.min(5, left); left -= dt;
    s.playTime += dt; game.updateTime(dt);
    if (['rain', 'snow'].includes(s.weather.type)) rain = s.weather.type;
    updateForest(game, dt); updateCrafting(game, dt); updateCommissions(game, dt, true); updateRestoration(game, dt); updateSeasonal(game, dt); updateGarden(game, dt);
  }
  s.stats.nights = (s.stats.nights || 0) + 1;
  return { day: s.time.day, rain, grown: Math.max(0, tall() - before) };
}

export function morningWords({ rain, grown }) {
  if (rain === 'snow') return 'It snowed while you slept, without a sound.';
  if (rain) return 'There was rain on the roof in the night.';
  if (grown > 12) return 'The young trees have grown in the night.';
  if (grown > 0) return grown === 1 ? 'A tree has grown tall in the night.' : `${grown} trees have grown tall in the night.`;
  return 'You slept like a log.';
}
