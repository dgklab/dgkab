// The lathe (data/lathe.js). Pure; no DOM.
//   state.turned – [{ w: kind of wood, p: its shape, who: patron | null, day, seen }]
// A shape is sixteen thicknesses from the foot to the top, one character each.
import { PLACES, THIN, THICK, KEPT, EACH, TAKERS } from '../data/lathe.js';
import { SPECIES, SPECIES_BY_ID } from '../data/species.js';
import { removeItems, addXp } from './progress.js';

const DIGITS = '0123456789a';
export const codeOf = (r) => r.map((v) => DIGITS[Math.max(THIN, Math.min(THICK, Math.round(v)))]).join('');
export const shapeFrom = (p) => [...p].map((c) => DIGITS.indexOf(c));
export const good = (p) => typeof p === 'string' && p.length === PLACES && [...p].every((c) => DIGITS.indexOf(c) >= THIN);
export const readTurned = (l) => trim((Array.isArray(l) ? l : []).filter((q) => q && good(q.p) && Object.hasOwn(SPECIES_BY_ID, q.w)).map((q) => ({ w: q.w, p: q.p, who: Object.hasOwn(TAKERS, String(q.who)) ? q.who : null, day: Number.isFinite(q.day) && q.day >= 0 ? Math.floor(q.day) : 0, seen: q.seen === true })));
// The newest stay out; the older ones have found a place indoors.
function trim(l) { const n = {}; return l.toReversed().filter((q) => (n[q.who] = (n[q.who] ?? 0) + 1) <= (q.who ? EACH : KEPT)).reverse(); }

export const logsFor = (s) => SPECIES.filter((q) => s.inventory[`${q.id}_log`] > 0).map((q) => q.id);
export const begin = (w) => ({ w, r: Array(PLACES).fill(THICK), off: 0 });
// A sharp edge held at `to` from the middle, by place `i`, for `dt` seconds.
// Returns how much came off. What is gone is gone, but nothing ever breaks.
export function cut(piece, i, to, dt, pace = 9) {
  let off = 0; const r = piece.r;
  for (const [k, more] of [[i, 0], [i - 1, 0.9], [i + 1, 0.9]]) {
    if (r[k] === undefined) continue; const goal = Math.max(THIN, to) + more, next = Math.max(goal, r[k] - pace * dt * (more ? 0.7 : 1));
    if (next < r[k]) { off += r[k] - next; r[k] = next; }
  }
  piece.off += off; return off;
}
export const begun = (piece) => piece.off > 3;

export function shapeOf(p) {
  const r = shapeFrom(p), mean = (a, b) => r.slice(a, b).reduce((n, v) => n + v, 0) / (b - a), foot = mean(0, 5), top = mean(PLACES - 5, PLACES);
  for (let i = 3; i < PLACES - 3; i++) { const side = Math.min(Math.max(...r.slice(0, i)), Math.max(...r.slice(i + 1))); if (side >= 5.5 && r[i] <= side * 0.6) return 'waist'; }
  if (mean(0, PLACES) <= 4.6) return 'thin';
  return top >= foot * 1.3 ? 'bowl' : foot >= top * 1.3 ? 'bell' : 'block';
}

// Done, for somebody who lives here or for yourself. It takes the log.
export function finish(game, piece, who = null) {
  const s = game.state, log = `${piece.w}_log`; if (game.guest || !begun(piece) || !(s.inventory[log] > 0) || (who && !(TAKERS[who] && s.folk.who[who]))) return null;
  removeItems(game, { [log]: 1 }); addXp(game, 'carpentry', 6);
  const q = { w: piece.w, p: codeOf(piece.r), who, day: s.time.day, seen: !who }; s.turned = trim([...s.turned, q]); s.journal[who ? `given:${who}` : 'turnedown'] ??= s.time.day; s.stats.turned = (s.stats.turned || 0) + 1;
  if (game.folk) game.folk.stale = true; game.emit('turnedOut', q); return q;
}
export const inUseNow = (s, q) => !!q.who && s.time.day > q.day;
export const wordOf = (q) => TAKERS[q.who].lines[shapeOf(q.p)];
// Those that stand about: by your cabin, or with whoever has them.
export function turnedTouches(s) {
  if ((s.place ?? 'vale') !== 'vale') return [];
  const n = {}; return s.turned.map((q) => {
    const k = n[q.who] = (n[q.who] ?? 0) + 1, used = inUseNow(s, q), t = TAKERS[q.who], wood = SPECIES_BY_ID[q.w].short.toLowerCase();
    return { key: `turned:${q.day}:${q.p}:${q.w}`, id: 'turned', with: q.who, turned: q, slim: true, model: 't_turned', kind: 'solid', where: q.who ? 'with' : 'cabin', f: k / 5, says: used ? t.took : `something turned, of ${wood}`, opts: { p: q.p, w: q.w, as: used ? t.as : null } };
  });
}
// In the morning somebody has found out what it is. Told once.
export function updateTurned(game) {
  const s = game.state; if (s.time.t < 0.27) return false; const q = s.turned.find((o) => !o.seen && inUseNow(s, o)); if (!q) return false;
  q.seen = true; game.emit('turnedUsed', { q, who: q.who, took: TAKERS[q.who].took, line: wordOf(q) }); return true;
}
