// The same view: once every season the valley is photographed from the same
// spot, by itself, so that one day you can see what it was like then. Kept
// like the album (core/album.js), beside the save. Pure, but for the store.
import { Album, openStore } from './album.js';
import { skyNow } from '../systems/skies.js';
import { SEASONS, DAYS_PER_SEASON } from '../data/world.js';

export const VIEW_HOUR = 0.42, VIEW_SIDE = 640, VIEWS = 14; // the same hour, pixels, and how many of a valley
const seasonOf = (day) => Math.floor(day / DAYS_PER_SEASON);
export const viewKey = (s) => `${s.seed}:${s.forestName}`;

// Is it time for another? { x, z } to look at, or null. The first when there is
// a cabin, or the very first thing that was built; then when a season has got its colours; never in the rain.
export function viewDue(s, list) {
  if ((s.place ?? 'vale') !== 'vale' || s.weather.type === 'rain' || skyNow(s)) return null;
  const first = list.at(-1), last = list[0], b = s.buildings.find((q) => q.type === 'cabin') ?? s.buildings[0];
  if (!first) return b ? { x: b.x + 1, z: b.z + 1 } : null;
  const into = (s.time.day % DAYS_PER_SEASON + s.time.t) / DAYS_PER_SEASON;
  return seasonOf(s.time.day) > seasonOf(last.day) && into > 0.45 ? { x: first.x, z: first.z } : null;
}
export const viewName = (v) => `${SEASONS[seasonOf(v.day) % 4].name}, day ${v.day + 1}`;

export class Views {
  constructor(album = new Album(openStore('timbervalley.views'), 90)) { this.album = album; this.ready = album.load(); }
  // Of this valley, newest first. A copy that has gone back in time does not
  // see what has not happened yet.
  of(s) { const k = viewKey(s); return this.album.list.filter((v) => v.name === k && Number.isInteger(v.day) && v.day <= s.time.day && Number.isFinite(v.x) && Number.isFinite(v.z)).sort((a, b) => b.day - a.day || b.id - a.id); }
  add(s, at, src) {
    const mine = this.of(s);
    // The first one stays for good, and the latest ones.
    if (mine.length >= VIEWS) this.album.remove(mine.at(-2).id);
    if (this.album.full) this.album.remove(this.album.list.at(-1).id);
    return this.album.add({ src, name: viewKey(s), day: s.time.day, x: at.x, z: at.z });
  }
}
