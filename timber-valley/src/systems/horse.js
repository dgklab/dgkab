// The three-legged horse in the forgotten workshop (docs/DESIGN.md, “The fourth
// leg”). One gives it the leg it lacks, in a wood one chooses, and then it
// stands at home. `state.horse` = null or { sp, day }. Pure: no DOM.
import { SPECIES } from '../data/species.js';
import { HORSE } from '../data/horse.js';
import { count, removeItems } from './progress.js';

export const HORSE_AT = 'workshop_ruin';
export function readHorse(o) { return o && typeof o === 'object' && SPECIES.some((q) => q.id === o.sp) ? { sp: o.sp, day: Number.isFinite(o.day) && o.day >= 0 ? Math.floor(o.day) : 0 } : null; }
export const canMendHorse = (s) => !s.horse && !!s.poi?.[HORSE_AT] && (s.place ?? 'vale') === 'vale';
// The woods one has a plank of, at most four: the ones there are most of.
export const legWoods = (s) => SPECIES.map((q) => [q.id, count(s, `${q.id}_plank`)]).filter((e) => e[1] > 0).sort((a, b) => b[1] - a[1]).slice(0, 4).map((e) => e[0]);
export function mendHorse(game, sp) {
  const s = game.state; if (game.guest || !canMendHorse(s) || !legWoods(s).includes(sp)) return null;
  removeItems(game, { [`${sp}_plank`]: 1 }); s.horse = { sp, day: s.time.day }; if (game.folk) game.folk.stale = true; game.emit('horse', { sp }); return HORSE.done;
}
// It has a stump of its own to stand on, near where one lives.
export const horseTouches = (s) => (s.horse ? [{ key: 'home:horse', id: 'home', model: 'h_horse', kind: 'solid', says: 'the wooden horse', horse: true, where: 'cabin', slim: true, opts: { sp: s.horse.sp } }] : []);
