// The play about your valley (data/play.js). Pure; no DOM.
//   state.folk.play – { n, day, seen: [scenes], end, up, told } or null
//     n: how many have been played; day: the latest; up: a new one is waiting
import { PLAY, LEAST, SCENES, AGAIN, ALWAYS, SCENE, END } from '../data/play.js';
import { PATRONS } from '../data/commissions.js';
import { PURPOSE_BY_ID } from '../data/purposes.js';
import { MOMENT_BY_ID } from '../data/moments.js';
import { TAKERS } from '../data/lathe.js';
import { mulberry32, hashString } from '../core/rng.js';
import { wordFor } from './paint.js';
import { inUseNow } from './lathe.js';

const int = (n) => (Number.isFinite(n) && n >= 0 ? Math.floor(n) : 0), IDS = SCENE.map((q) => q.id);
export function readPlay(f) { const q = f.play; return { play: q && typeof q === 'object' ? { n: int(q.n), day: int(q.day), seen: (Array.isArray(q.seen) ? q.seen : []).filter((id) => IDS.includes(id)), end: END.ways.some((w) => w.id === q.end) ? q.end : null, up: q.up === true, on: (Array.isArray(q.on) ? q.on : []).filter((id) => IDS.includes(id)).slice(0, SCENES) } : null }; }
const sum = (o) => Object.values(o ?? {}).reduce((n, v) => n + (Number(v) || 0), 0), cap = (t) => t[0].toUpperCase() + t.slice(1), first = (id) => PATRONS[id].name.replace('Old ', '');
// What is true here, for the scenes that can be played; null if one cannot be.
const FACTS = {
  trees: (s) => sum(s.stats.felled) >= 5 && s.stats.planted >= 2 && { felled: sum(s.stats.felled), planted: s.stats.planted },
  cat: (s) => s.cat?.name && { cat: s.cat.name },
  water: (s) => s.brook?.links.length > 0 && {},
  tune: (s) => Object.keys(s.brook?.bells ?? {}).length >= 3 && { notes: ['three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'][Object.keys(s.brook.bells).length - 3] ?? 'a great many' },
  wheel: (s) => s.folk.what && { purpose: PURPOSE_BY_ID[s.folk.what.id].name },
  given: (s) => { const q = s.turned.findLast((o) => inUseNow(s, o)); return q && { who: first(q.who), took: TAKERS[q.who].took }; },
  colour: (s) => s.paint.last && { colour: wordFor({ buildings: [{ paint: s.paint.last }] }) },
  pair: (s) => s.pairs.some((q) => q.at !== 'away' && q.parts.length > 1) && {},
  advice: (s) => { const l = Object.entries(s.folk.done ?? {}).map(([id, v]) => MOMENT_BY_ID[id]?.ways[v?.[0]]?.says).filter(Boolean); return l.length && { says: l.at(-1) }; },
  fish: (s) => s.fishing?.n > 0 && {},
  night: () => ({}),
};
const facts = (s, id) => { try { return FACTS[id](s) || null; } catch { return null; } };
export const canPlayNow = (s) => SCENE.filter((q) => facts(s, q.id));
const fill = (t, f) => t.replace(/\{(\w+)\}/g, (m, k) => (f[k] !== undefined ? f[k] : f[k.toLowerCase()] !== undefined ? cap(String(f[k.toLowerCase()])) : m));

export function playDue(s) {
  if ((s.place ?? 'vale') !== 'vale' || Object.keys(s.folk?.who ?? {}).length < 3 || !s.buildings.some((b) => b.type === 'cabin')) return false;
  const q = s.folk.play, can = canPlayNow(s); if (!q) return can.length >= LEAST;
  return !q.up && s.time.day >= q.day + AGAIN && can.filter((o) => !q.seen.includes(o.id)).length >= 2;
}
// Which scenes: those not played before come first, in the order things happened.
function choose(s, seen) {
  const r = mulberry32(hashString(`${s.seed}:play:${seen.length}`)), can = canPlayNow(s).map((q) => [seen.includes(q.id) ? 1 + r() : q.id === 'night' ? 0.9 : r() * 0.8, q.id]).sort((a, b) => a[0] - b[0]).slice(0, SCENES).map((q) => q[1]);
  return IDS.filter((id) => can.includes(id));
}
export function updatePlay(game) {
  const s = game.state; if (game.guest || s.time.t < 0.27 || s.time.t > 0.75 || !playDue(s)) return false; const q = s.folk.play;
  s.folk.play = { n: q?.n ?? 0, day: s.time.day, seen: q?.seen ?? [], end: q?.end ?? null, up: true, on: choose(s, q?.seen ?? []) }; s.journal.stage ??= s.time.day; game.emit('stageUp', { again: !!q }); return true;
}
// The whole play as it will be: [{ id, prop, a, b, facts }], and then the end.
export function script(s) {
  const q = s.folk.play; if (!q) return []; return [{ ...ALWAYS, facts: {} }, ...q.on.map((id) => { const o = SCENE.find((e) => e.id === id), f = facts(s, id); return f && { id, prop: o.prop, a: fill(o.a, f), b: fill(o.b, f), facts: f }; }).filter(Boolean)];
}
export function endPlay(game, id) {
  const s = game.state, q = s.folk.play, w = END.ways.find((o) => o.id === id); if (!q || !w || game.guest) return null;
  if (q.up) { q.n++; q.day = s.time.day; q.seen = [...new Set([...q.seen, ...q.on])]; q.up = false; } q.end = id; s.journal.played ??= s.time.day; s.journal[`ended:${id}`] ??= s.time.day;
  if (game.folk) game.folk.stale = true; game.emit('played', { end: id }); return w.line;
}
// Something they say about it when one stops to talk, from the day after.
export const playWord = (s) => { const q = s.folk?.play; return q?.end && s.time.day > q.day ? END.ways.find((w) => w.id === q.end).later : null; };
export function playTouches(s) {
  if ((s.place ?? 'vale') !== 'vale' || !s.folk?.play) return [];
  return [{ key: 'stage', id: 'stage', stage: true, model: 't_stage', kind: 'solid', where: 'cabin', f: 0.5, says: PLAY.title, opts: { c: s.paint.last } }];
}
