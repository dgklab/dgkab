// The one clue on a page of the notebook (data/clues.js): about somebody who is
// about just now, if there is one; else of the day, so that it stays the same
// until tomorrow. null when there is nothing left to wonder about.
import { CLUES } from '../data/clues.js';
import { SPECIES } from '../data/species.js';
import { WILDLIFE, SEASONS, DAYS_PER_SEASON } from '../data/world.js';
import { FISH } from '../data/fish.js';

const RANGE = { chamois: 'alpine', eagle: 'alpine', heron: 'meadow', swan: 'meadow', dragonfly: 'meadow' };
export const about = (s, w) => { const t = s.time.t, night = t > 0.86 || t < 0.2; return { any: true, day: !night, night, dusk: t > 0.68 && t < 0.84, wet: s.weather.type === 'rain' }[w.when] ?? false; };
const pick = (s, list, now, near) => {
  if (!list.length) return null;
  const here = list.filter(near), from = here.length ? here : list, best = from.filter(now), of = best.length ? best : from;
  return of[s.time.day % of.length];
};
export function clueFor(s, page) {
  const here = s.place ?? 'vale', J = s.journal;
  if (page === 'wildlife') {
    const w = pick(s, WILDLIFE.filter((q) => J[`wildlife:${q.id}`] === undefined && q.when !== 'healed'), (q) => about(s, q), (q) => (RANGE[q.id] ?? here) === here);
    return w ? CLUES.wildlife[w.id] : WILDLIFE.some((q) => J[`wildlife:${q.id}`] === undefined) ? CLUES.wildlife.healed : null;
  }
  // The trees come in the order one is likely to meet them.
  if (page === 'species') { const l = SPECIES.filter((q) => q.inSlice && J[`species:${q.id}`] === undefined), t = l.find((q) => (q.place ?? 'vale') === here) ?? l[0]; return t ? CLUES.species[t.id] : null; }
  if (page === 'fish') {
    const season = SEASONS[Math.floor(s.time.day / DAYS_PER_SEASON) % SEASONS.length].id, night = s.time.t > 0.86 || s.time.t < 0.2;
    const f = pick(s, FISH.filter((q) => !s.fishing?.kinds?.[q.id]), (q) => (!q.seasons || q.seasons.includes(season)) && (!q.when || (q.when === 'night') === night), (q) => !q.places || q.places.includes(here));
    return f ? CLUES.fish[f.id] : null;
  }
  return null;
}
// “since the second spring”
const NTH = ['first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth', 'tenth'];
export function since(day) { const n = Math.floor(day / DAYS_PER_SEASON), y = Math.floor(n / SEASONS.length); return `${NTH[y] ? `the ${NTH[y]}` : 'a later'} ${SEASONS[n % SEASONS.length].name.toLowerCase()}`; }
