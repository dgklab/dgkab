// When things are told. Without this every day had the same timetable: the
// day’s happening at half past six, a story at twenty to eight, a tale at
// noon (docs/DESIGN.md, “A valley, not a timetable”). Pure; no DOM.
import { mulberry32, hashString } from '../core/rng.js';

export const HOURS = [0.28, 0.38, 0.49, 0.6, 0.71]; // parts of a day
export const ROOM = 75;                             // seconds between two things that want something of you
export const WANTS = ['today', 'arc', 'tale', 'asks', 'sky', 'door', 'letters', 'omen', 'inUse', 'yardAsks'];
// The hours of one day: { today, arc, tale, asks }, all different; null: not that day.
export function shapeOf(seed, day) {
  const r = mulberry32(hashString(`${seed}:shape:${day}`)), left = [...HOURS], take = (last = 1) => { const could = left.filter((h) => h <= last), h = could[Math.floor(r() * could.length)]; left.splice(left.indexOf(h), 1); return h; };
  const none = r(), today = take(0.6), arc = take(), tale = take(), asks = take(); // what is going on today wants daylight
  // Now and then nothing happens. That is also a kind of day.
  return { today: none < 0.12 ? null : today, arc, tale: none > 0.68 ? null : tale, asks };
}
export const room = (game) => game.state.playTime - (game.folk?.toldAt ?? -1e9) >= ROOM;
// Is it time for it, and has it been quiet for a while?
export function may(game, kind) {
  const s = game.state, t = s.time.t; if (!room(game) || t > 0.86) return false;
  const h = shapeOf(s.seed, s.time.day)[kind]; return h !== null && t >= h;
}
