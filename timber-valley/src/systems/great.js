// Building out, the great orders and the exhibitions (data/great.js), and the
// clothes that come with a trade. Pure: no DOM.
import { GROW, ORDERS, SHOWS, EARNED, SEASON_ORDERS, SEASON_SHOWS } from '../data/great.js';
import { DAYS_PER_SEASON } from '../data/world.js';
import { FORMS } from '../data/artisan.js';
import { BUILDING_BY_ID } from '../data/buildings.js';
import { hasAll, removeItems, addXp } from './progress.js';
import { earn, inTrade, reached, tradeOf } from './trade.js';
import { isPiece, voiceOf, worth } from './artisan.js';
import { split, traitOf } from './producer.js';

// ---------- Buildings
export const growable = (s) => s.buildings.filter((b) => GROW[b.type]);
export const nextStep = (b) => { const q = GROW[b.type]?.[b.up || 0]; return q ? { cost: q[0], name: q[1], gives: q[2], up: (b.up || 0) + 1 } : null; };
export function grow(game, id) {
  const s = game.state, b = s.buildings.find((q) => q.id === id), n = b && nextStep(b); if (!n || !hasAll(s, n.cost)) return false;
  removeItems(game, n.cost); b.up = n.up; addXp(game, 'architecture', 25); game.emit('rebuilt', { building: b, def: BUILDING_BY_ID[b.type] }); game.emit('grown', { building: b, name: n.name }); return true;
}

// ---------- Great orders
export const greatOf = (s) => (tradeOf(s).great ??= { given: {}, done: {} });
// One with each season once the steps are taken. The list is gone through in
// an order of the valley's own; after a whole round it begins again, larger.
const LAST = 5, seasonAt = (day) => Math.floor(day / DAYS_PER_SEASON);
const ofSeason = (s, way, k) => {
  const list = way === 'timber' ? SEASON_ORDERS : SEASON_SHOWS, n = list.length, i = (((s.seed >>> 0) % n) + k * 5) % n, round = Math.floor(k / n), q = list[i], id = `${way === 'timber' ? 't' : 'a'}${k}`;
  if (way === 'timber') { const parts = q[4].map(([kind, m, t, min]) => [kind, Math.round(m * (1 + Math.min(round, 3) * 0.25)), t, min]); return { id, season: true, rank: LAST, name: q[0], by: q[1], text: q[2], done: q[3], parts, pay: parts.reduce((a, [kind, m]) => a + m * { log: 6, plank: 4, beam: 14, dry: 8, floor: 10, treated: 10, frame: 40 }[kind], 0) }; }
  return { id, season: true, rank: LAST, name: q[0], voices: q[1], voice: null, n: Math.min(8, q[2] + round), pay: 90 * (q[2] + round), rule: 'both', needs: 'Both should be heard, at least twice each', text: q[3], done: q[4] };
};
const seasonal = (s, way) => {
  if (tradeOf(s).rank[way] < LAST) return []; const g = greatOf(s), out = []; let k = 0;
  for (; g.done[`${way === 'timber' ? 't' : 'a'}${k}`]; k++) out.push(ofSeason(s, way, k));
  const last = k ? g.done[out[k - 1].id] - 1 : -1; if (!k || seasonAt(s.time.day) > seasonAt(last)) out.push(ofSeason(s, way, k)); return out;
};
export const ordersNow = (s) => (inTrade(s, 'timber') ? [...ORDERS.filter((o) => o.rank <= tradeOf(s).rank.timber), ...seasonal(s, 'timber')] : []);
export const partsOf = (s, o) => o.parts.map(([kind, n, trait, min], i) => { const got = greatOf(s).done[o.id] ? n : greatOf(s).given[o.id]?.[i] || 0, here = Object.entries(tradeOf(s).timber.yard).filter(([k]) => split(k).kind === kind && traitOf(k, trait) >= min); return { i, kind, n, trait, min, got, here: Math.min(n - got, here.reduce((a, [, q]) => a + q, 0)), keys: here.map(([k]) => k) }; });
// `gift`: what is sent last may be sent without a bill. It is said, once, and that is all.
export function giveGreat(game, id, gift = false) {
  const s = game.state, o = ordersNow(s).find((q) => q.id === id), g = greatOf(s); if (!o || g.done[id]) return 0;
  const yard = tradeOf(s).timber.yard, given = (g.given[id] ??= o.parts.map(() => 0)); let sum = 0;
  for (const p of partsOf(s, o)) for (const k of p.keys) { const n = Math.min(yard[k], p.n - given[p.i]); if (n <= 0) continue; yard[k] -= n; if (!yard[k]) delete yard[k]; given[p.i] += n; sum += n; }
  if (!sum) return 0; tradeOf(s).timber.stats.units += sum;
  if (o.parts.every((p, i) => given[i] >= p[1])) { g.done[id] = s.time.day + 1; delete g.given[id]; if (gift) (g.gifts ??= {})[id] = 1; else earn(game, o.pay, 'timber'); addXp(game, 'forestry', 80); game.emit('great', { name: o.name, line: o.done }); }
  game.emit('yard', {}); return sum;
}

// ---------- Exhibitions
export const showsNow = (s) => (inTrade(s, 'artisan') ? [...SHOWS.filter((o) => o.rank <= tradeOf(s).rank.artisan), ...seasonal(s, 'artisan')] : []);
export const speaks = (p, v) => !v || voiceOf(p).some((q) => q.v === v);
// What is still wrong with a choice, in words, or null when it can be hung.
export const fits = (p, show) => (show.voices ? show.voices.some((v) => speaks(p, v)) : speaks(p, show.voice));
export function amiss(show, list) {
  if (show.voices) { if (list.some((p) => !fits(p, show))) return `Everything should be ${show.voices.join(' or ')}`; if (list.length < show.n) return `${show.n - list.length} more to choose`; const quiet = show.voices.find((v) => list.filter((p) => speaks(p, v)).length < 2); return quiet ? `More of what is ${quiet}` : null; }
  if (list.some((p) => !speaks(p, show.voice))) return `Everything should be ${show.voice}`;
  if (show.rule === 'sorts' && list.some((p) => !show.of.includes(FORMS[p.form].sort))) return 'Only things for a kitchen';
  if ((show.rule === 'forms' || show.all) && new Set(list.map((p) => p.form)).size < list.length) return 'Two are of the same kind';
  if (show.rule === 'quality' && list.some((p) => p.q < show.of)) return 'One is not of the very best make';
  if (list.length < show.n) return `${show.n - list.length} more to choose`;
  if (show.rule === 'woods' && new Set(list.map((p) => p.wood)).size < show.of) return `At least ${show.of} different woods`;
  return null;
}
export function hang(game, id, ids, gift = false) {
  const s = game.state, show = showsNow(s).find((q) => q.id === id), c = tradeOf(s).craft, g = greatOf(s), list = ids.map((i) => c.pieces.find((p) => p.id === i)).filter(Boolean); if (!show || g.done[id] || list.length !== show.n || amiss(show, list)) return false;
  c.pieces = c.pieces.filter((p) => !list.includes(p)); g.done[id] = s.time.day + 1; (g.hung ??= {})[id] = list; if (gift) (g.gifts ??= {})[id] = 1; else earn(game, show.pay + list.reduce((a, p) => a + worth(p), 0), 'artisan'); addXp(game, 'carpentry', 80); game.emit('great', { name: show.name, line: show.done }); return true;
}

// ---------- Clothes
export const mayWear = (s, key, id) => { const q = EARNED[key]?.[id]; return !q || Object.entries(q).some(([way, n]) => reached(s, way, n)); };

export function readGreat(o) {
  const g = o && typeof o === 'object' ? o : {}, ids = new Set([...ORDERS, ...SHOWS].map((q) => q.id)), known = { has: (k) => ids.has(k) || /^[ta]\d{1,4}$/.test(k) }, sizes = (k) => ORDERS.find((q) => q.id === k)?.parts.length ?? (/^t\d{1,4}$/.test(k) ? null : 0);
  return { given: Object.fromEntries(Object.entries(g.given ?? {}).filter(([k, l]) => Array.isArray(l) && (sizes(k) === null ? l.length > 0 && l.length < 5 : l.length === sizes(k))).map(([k, l]) => [k, l.map((n) => Math.max(0, Math.floor(+n) || 0))])), done: Object.fromEntries(Object.entries(g.done ?? {}).filter(([k, v]) => known.has(k) && +v > 0)), gifts: Object.fromEntries(Object.keys(g.gifts ?? {}).filter((k) => known.has(k)).map((k) => [k, 1])), hung: Object.fromEntries(Object.entries(g.hung ?? {}).filter(([k, l]) => known.has(k) && Array.isArray(l)).map(([k, l]) => [k, l.filter(isPiece)])) };
}
