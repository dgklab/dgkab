// Mending Ember’s cabin (data/ember.js). Pure; no DOM.
//
// state.mend = null, or { x, z, roof, lamp, door, hearth, lit }: where it stands and
// what has been done, in that order, each { w: which way, day }. `lit` is the
// day somebody saw the light. Worlds from before 2.13 have found the axe head
// already: they can mend it too, and only find what they have not got.
import { MENDS, LIT, HOME } from '../data/ember.js';
import { NOTCH } from '../data/horse.js';
import { POIS, DAYS_PER_SEASON } from '../data/world.js';
import { count, hasAll, removeItems, addItem } from './progress.js';

export const EMBER = -13; // the cabin, where a building’s id is asked for
const HEAD = 'old_axe_head';
export function readMend(o) {
  if (!o || typeof o !== 'object' || ![o.x, o.z].every(Number.isInteger)) return null;
  const out = { x: o.x, z: o.z };
  for (const { id, ways } of MENDS) { const m = o[id]; if (!m || !ways[m.w]) { if (id === 'lamp') continue; break; } out[id] = { w: m.w, day: Number.isFinite(m.day) ? m.day : 0, ...(m.had && id === 'roof' ? { had: 1 } : {}) }; }
  if ((out.door || out.lamp) && Number.isFinite(o.lit)) out.lit = o.lit;
  if (out.door && Array.isArray(o.notch)) { const l = o.notch.filter((d) => Number.isInteger(d) && d >= 0).slice(0, 400); if (l.length) out.notch = l; }
  return out.roof ? out : null;
}
export const mended = (s, id) => !!s.mend?.[id];
export const headFound = (s) => mended(s, 'roof') || !!s.seen?.[HEAD];
// What there is to do now, or null: nothing left, or it has to get dark first.
export function nextMend(s) {
  if (!s.poi.old_cabin || (s.place ?? 'vale') !== 'vale') return null;
  const m = MENDS.find((q) => !mended(s, q.id) && !(q.id === 'lamp' && mended(s, 'door'))) ?? null;
  if (m?.id === 'hearth') return s.mend.lit === undefined ? null : s.supper ? { ...m, told: m.quiet } : m; return m?.known && s.seen?.[HEAD] ? { ...m, ...m.known } : m;
}
export const waitsForDark = (s) => (mended(s, 'door') || mended(s, 'lamp')) && s.mend.lit === undefined;
// The lamp takes resin, which not every tree has: the next pine always does then.
export const wantsResin = (s) => mended(s, 'roof') && !mended(s, 'lamp') && !mended(s, 'door') && (s.place ?? 'vale') === 'vale' && !count(s, 'resin');
// The way that is closest at hand.
export function likelyWay(s) {
  const m = nextMend(s); if (!m) return null;
  const short = (w) => Object.entries(w.cost).reduce((n, [id, q]) => n + Math.max(0, q - count(s, id)), 0);
  return [...m.ways].sort((a, b) => short(a) - short(b))[0];
}
// Below Ember’s forty notches there is room for one’s own (`mend.notch`: the
// days they were cut). The first whenever one likes, and then one every spring.
const YEAR = DAYS_PER_SEASON * 4;
export function mayNotch(s) {
  if (!mended(s, 'door') || (s.place ?? 'vale') !== 'vale') return false; const l = s.mend.notch ?? [], day = s.time.day;
  return !l.length || (day % YEAR < DAYS_PER_SEASON && Math.floor(l.at(-1) / YEAR) < Math.floor(day / YEAR));
}
export function notch(game) {
  const s = game.state; if (game.guest || !mayNotch(s)) return null;
  s.mend.notch = [...(s.mend.notch ?? []), s.time.day]; const n = s.mend.notch.length; game.emit('notched', { n }); return n === 1 ? NOTCH.first : NOTCH.next(40 + n);
}
export function mend(game, i) {
  const s = game.state, m = game.guest ? null : nextMend(s), w = m?.ways[i], at = game.terrain.pois.old_cabin;
  if (!w || !at || !hasAll(s, w.cost)) return null;
  removeItems(game, w.cost);
  const head = !s.seen[HEAD]; s.mend = { ...(s.mend ?? { x: at.x, z: at.z }), [m.id]: { w: i, day: s.time.day, ...(m.id === 'roof' && !head ? { had: 1 } : {}) } };
  if (m.id === 'roof' && head) addItem(game, HEAD, 1, 'poi');
  game.emit('mended', { mend: m, way: i }); game.yards?.look();
  return m;
}
// How a landmark is spoken of: only this one changes.
export function placeText(s, id) {
  const p = POIS.find((q) => q.id === id); if (id !== 'old_cabin' || !s.mend?.roof) return p;
  return { ...p, name: 'Ember’s cabin', desc: s.mend.hearth ? HOME : 'A forester’s cabin, with a roof again. Somebody loved this place once.', found: MENDS.filter((m) => s.mend[m.id]).map((m) => (s.mend[m.id].had ? m.known.told : m.id === 'hearth' && s.supper && !s.supper.day ? m.quiet : m.told)).concat(s.mend.notch ? NOTCH.first.told : []) };
}
// Is it evening, with a light in the window for the first time? Says who sees it.
export function lightSeen(game) {
  const s = game.state; if (game.guest || !waitsForDark(s) || (s.place ?? 'vale') !== 'vale' || (s.time.t < 0.8 && s.time.t > 0.2)) return null;
  s.mend.lit = s.time.day; const by = s.across?.over ? 'tobben' : 'far'; game.emit('lightSeen', { by });
  return { by, line: LIT[by] };
}
// Once there is a fire, the cabin can be the heart of a homestead, as a building can.
export const asBuilding = (s) => (mended(s, 'hearth') ? { id: EMBER, type: 'cabin', x: s.mend.x - 0.5, z: s.mend.z - 1, rot: 0, day: s.mend.hearth.day, ember: true } : null);
