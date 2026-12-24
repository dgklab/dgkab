// A world in a few words, for the lists of worlds to choose from.
import { SEASONS, DAYS_PER_SEASON } from '../data/world.js';
import { PLACE_BY_ID } from '../data/places.js';
import { yardOf } from './yard.js';
import { threadOf } from '../systems/homecoming.js';

export function summaryOf(s) {
  const places = [s, ...Object.values(s.elsewhere)], here = PLACE_BY_ID[s.place] ?? PLACE_BY_ID.vale;
  return {
    name: s.forestName, forester: s.forester, seed: s.seed, savedAt: s.savedAt || 0, day: s.time.day, t: s.time.t,
    season: SEASONS[Math.floor(s.time.day / DAYS_PER_SEASON) % 4].id, place: here.id, placeName: here.name,
    buildings: places.reduce((n, p) => n + p.buildings.length + p.modules.length, 0),
    trees: s.trees.filter((t) => !t.stump).length, cat: s.cat?.coat ?? null, playTime: s.playTime || 0, next: threadOf(s), rain: s.weather?.type === 'rain', yard: yardOf(s),
  };
}
export const wordsOf = (w) => [`Day ${w.day + 1}`, SEASONS.find((x) => x.id === w.season).name, w.buildings ? `${w.buildings} built` : 'just begun'].join(' · ');

// "just now", "3 hours ago", "yesterday", "12 June".
export function since(ms, now = Date.now()) {
  const m = Math.floor((now - ms) / 60000);
  if (!ms) return '';
  if (m < 2) return 'just now';
  if (m < 60) return `${m} minutes ago`;
  const a = new Date(now), b = new Date(ms), days = Math.round((new Date(a.getFullYear(), a.getMonth(), a.getDate()) - new Date(b.getFullYear(), b.getMonth(), b.getDate())) / 864e5);
  if (days <= 0) { const h = Math.floor(m / 60); return h === 1 ? 'an hour ago' : `${h} hours ago`; }
  if (days === 1) return 'yesterday';
  if (days < 7) return `${days} days ago`;
  return b.toLocaleDateString('en-GB', { day: 'numeric', month: 'long' });
}
