// Something between two (data/pair.js). Pure; no DOM.
//   state.pairs – [{ parts: [{ w, p, by: 'you' | 'they' }], day, first, at, as, seen }]
//     at: 'away' down the brook, 'home' your turn, 'up' for good; the last one
//     may be under way. day: when it last changed hands.
import { PLACES, THIN, THICK } from '../data/lathe.js';
import { MOST_PARTS, STANDING, NOTES, BECAME } from '../data/pair.js';
import { begun, codeOf, shapeFrom, shapeOf, readTurned } from './lathe.js';
import { removeItems, addXp } from './progress.js';
import { reachesLake } from './brook.js';

const int = (n) => (Number.isFinite(n) && n >= 0 ? Math.floor(n) : 0);
const part = (q) => { const [ok] = readTurned([q]); return ok ? { w: ok.w, p: ok.p, by: q.by === 'they' ? 'they' : 'you' } : null; };
export function readPairs(l) {
  const all = (Array.isArray(l) ? l : []).map((q) => {
    const parts = (Array.isArray(q?.parts) ? q.parts : []).map(part).filter(Boolean).slice(0, MOST_PARTS); if (!parts.length) return null;
    let at = ['away', 'home', 'up'].includes(q.at) ? q.at : 'up'; if (at === 'away' && parts.at(-1).by !== 'you') at = 'home';
    return { parts, day: int(q.day), first: int(q.first), at, as: at === 'up' ? (Object.hasOwn(BECAME, String(q.as)) ? q.as : endsAs(parts)) : null, seen: q.seen === true };
  }).filter(Boolean);
  const now = all.findLast((q) => q.at !== 'up'); return [...all.filter((q) => q.at === 'up').slice(-STANDING), ...(now ? [now] : [])];
}
export const pairNow = (s) => s.pairs.find((q) => q.at !== 'up') ?? null;
// May a part from the lathe go down the brook now? 'new', 'on' or null.
export function maySend(game) {
  const s = game.state, q = pairNow(s); if (game.guest || !s.brook?.letters || !reachesLake(game)) return null;
  return !q ? 'new' : q.at === 'home' && q.parts.length < MOST_PARTS ? 'on' : null;
}
export function sendPart(game, piece) {
  const s = game.state, may = maySend(game), log = `${piece.w}_log`; if (!may || !begun(piece) || !(s.inventory[log] > 0)) return null;
  removeItems(game, { [log]: 1 }); addXp(game, 'carpentry', 6); let q = pairNow(s);
  if (!q) { q = { parts: [], day: 0, first: s.time.day, at: 'home', as: null, seen: false }; s.pairs = [...s.pairs, q]; }
  q.parts.push({ w: piece.w, p: codeOf(piece.r), by: 'you' }); q.day = s.time.day; q.at = 'away'; s.stats.turned = (s.stats.turned || 0) + 1; s.journal.pair_sent ??= s.time.day;
  if (game.folk) game.folk.stale = true; return q;
}

// The part from downstream begins as wide as yours ended, and then does what
// yours did not.
const WOODS = ['cherry', 'oak', 'birch', 'maple', 'cedar', 'pine'];
const GOES = {
  waist: (u) => 5 + Math.sin(u * Math.PI) * 5,
  thin: (u) => (u < 0.25 ? 3.5 : 10 - (u - 0.25) * 9),
  bowl: (u) => 6.5 + Math.cos(u * Math.PI * 3) * 2.6,
  bell: (u) => 4 + u * u * 6,
  block: (u) => (Math.floor(u * 5) % 2 ? 4 : 8.5 - u * 2),
};
// Never the same idea twice in one thing, nor the same wood while there is another.
const IDEAS = Object.keys(GOES);
function ideas(parts) {
  const out = []; parts.forEach((q) => { if (q.by !== 'you') return; let k = IDEAS.indexOf(shapeOf(q.p)); while (out.includes(IDEAS[k])) k = (k + 1) % IDEAS.length; out.push(IDEAS[k]); }); return out;
}
export function answerTo(parts) {
  const last = parts.at(-1), r = shapeFrom(last.p), end = (r.at(-1) + r.at(-2)) / 2, round = parts.filter((q) => q.by === 'they').length, f = GOES[ideas(parts).at(-1)];
  const out = Array.from({ length: PLACES }, (_, i) => { const u = i / (PLACES - 1), k = Math.min(1, u * 5); return Math.max(THIN, Math.min(THICK, end * (1 - k) + f(round % 2 ? 1 - u : u) * k)); });
  const used = new Set(parts.map((q) => q.w)), woods = WOODS.filter((w) => !used.has(w)); return { w: woods[r[4] % woods.length] ?? 'willow', p: codeOf(out), by: 'they' };
}
export function noteOf(q) {
  const mine = q.parts.filter((o) => o.by === 'you'), k = shapeOf(mine.at(-1).p), n = mine.filter((o) => shapeOf(o.p) === k).length - 1; return NOTES[k][n % NOTES[k].length];
}
export function endsAs(parts) { const r = shapeFrom(parts.at(-1).p).slice(-3), m = r.reduce((a, b) => a + b, 0) / 3; return m >= 7 ? 'nest' : m <= 4.5 ? 'light' : 'vane'; }
export const canStand = (q) => q?.at === 'home' && q.parts.length > 1;
export function letStand(game) {
  const s = game.state, q = pairNow(s); if (game.guest || !canStand(q)) return null;
  q.at = 'up'; q.day = s.time.day; q.as = endsAs(q.parts); q.seen = false; s.pairs = readPairs(s.pairs); if (game.folk) game.folk.stale = true; return q;
}
export const became = (s, q) => (q.at === 'up' && s.time.day > q.day ? BECAME[q.as] : null);
// The morning after: it is back, or something has become of it.
export function updatePair(game) {
  const s = game.state; if (game.guest || s.time.t < 0.27) return false;
  const now = pairNow(s);
  if (now?.at === 'away' && s.time.day > now.day) { now.parts.push(answerTo(now.parts)); now.at = 'home'; now.day = s.time.day; game.emit('pairBack', { q: now }); return true; }
  const done = s.pairs.find((q) => !q.seen && became(s, q)); if (!done) return false;
  done.seen = true; s.journal[`pair:${done.as}`] ??= s.time.day; game.emit('pairBecame', { q: done, as: done.as }); return true;
}
export function pairTouches(s) {
  if ((s.place ?? 'vale') !== 'vale') return [];
  return s.pairs.filter((q) => q.at !== 'away').map((q) => { const b = became(s, q); return { key: `pair:${q.first}`, id: 'pair', pair: q, slim: true, model: 't_pair', kind: 'solid', where: 'spring', f: 0.5, says: b?.says ?? 'something between two', opts: { parts: q.parts.map((o) => [o.p, o.w]), as: b ? q.as : null } }; });
}
