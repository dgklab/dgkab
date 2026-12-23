// The green door, and what has been left on its step (data/door.js). Pure; no DOM.
//
// state.folk also holds
//   door – null, or { day: when it came, n: knocks, last: day of the latest,
//          out: { id: item, day } | null, had: [ids of SWAPS], more: things left
//          again, open: day | null, call: callers answered, called: day,
//          star: 0, 1 you have been asked for it, 2 on the step, 3 on the roof,
//          mine: once it is open, you take turns; is it yours to leave something }
import { SWAPS, KNOCKS, KNOCK_SKY, AGAIN_NOTES, AGAIN_GIFTS, STAR, OPEN, INSIDE, CALLERS } from '../data/door.js';
import { ITEM_BY_ID } from '../data/items.js';
import { addItem } from './progress.js';
import { skyNow, skyYesterday } from './skies.js';

export const DOOR_AFTER = 2, OPEN_AFTER = 6, OPEN_KNOCKS = 5, CALL_REST = 2; // days unlike the others; kinds of things left; knocks; days
const num = (v, d = 0) => (Number.isFinite(v) && v >= 0 ? Math.floor(v) : d);
const matches = (item, key) => (key.startsWith('kind:') ? item.kind === key.slice(5) : key.startsWith('tag:') ? !!item.tags?.includes(key.slice(4)) : item.id === key);
const swapOf = (id) => { const it = Object.hasOwn(ITEM_BY_ID, id) && ITEM_BY_ID[id]; return (it && SWAPS.find((w) => w.of.some((k) => matches(it, k)))) || null; };
export function readDoor(f) {
  const d = f.door; if (!d || typeof d !== 'object' || !Number.isFinite(d.day)) return { door: null };
  return { door: { day: num(d.day), n: num(d.n), last: Number.isFinite(d.last) ? Math.floor(d.last) : -1, out: d.out && (d.out.id === 'star' || swapOf(d.out.id)) && Number.isFinite(d.out.day) ? { id: d.out.id, day: num(d.out.day) } : null,
    had: Array.isArray(d.had) ? [...new Set(d.had.filter((id) => SWAPS.some((w) => w.id === id)))] : [], more: num(d.more), open: Number.isFinite(d.open) ? num(d.open) : null, call: num(d.call), called: num(d.called), mine: d.mine === true, star: Math.min(3, num(d.star)) } };
}
export function updateDoor(game) {
  const s = game.state, f = s.folk; if (game.guest || f.door || (s.place ?? 'vale') !== 'vale' || !Object.keys(f.who).length) return false;
  if (Object.keys(f.skies).length < DOOR_AFTER || !skyYesterday(s) || s.time.t < 0.262 || s.time.t > 0.7 || (f.feast && !f.feast.held)) return false;
  f.door = { day: s.time.day, n: 0, last: -1, out: null, had: [], more: 0, open: null, call: 0, called: s.time.day, mine: false, star: 0 }; game.folk?.layout();
  if (!game.folk?.touches.some((t) => t.door)) { f.door = null; return false; } // no water to lie on
  s.journal.green_door ??= s.time.day; game.emit('door', { known: f.days.wind_pages !== undefined }); return true;
}
const back = (s) => { const d = s.folk?.door; return !!d?.out && s.time.day > d.out.day; };
const caller = (s) => { const d = s.folk?.door; return d && d.open !== null && !d.out && s.time.day >= Math.max(d.called, d.open) + CALL_REST ? CALLERS[d.call % CALLERS.length] : null; };
// Is there something on the step for you?
export const onStep = (s) => (back(s) ? 'back' : caller(s) ? 'call' : null);
// The same, and whether it has come and you have not been there yet.
export const doorNews = (s) => { const d = s.folk?.door; return onStep(s) ?? (d && d.last < 0 && !d.out && !d.had.length ? 'new' : null); };
export const doorWord = (s) => ({ new: 'There is a green door by the shore', back: 'There is something on the step of the green door', call: 'Somebody has been at the green door' }[doorNews(s)] ?? null);
const myStar = (s) => !!s.folk.kept?.fallen_star;
// What you could leave, new kinds of things first; one of each kind.
export function couldLeave(s, max = 6) {
  const d = s.folk.door, out = []; if (!d || d.out || caller(s) || (d.open !== null && !d.mine)) return out;
  for (const w of SWAPS) { const id = Object.keys(s.inventory).filter((k) => s.inventory[k] > 0 && swapOf(k) === w).sort((a, b) => s.inventory[b] - s.inventory[a])[0]; if (id) out.push({ id, fresh: !d.had.includes(w.id) }); }
  out.sort((a, b) => b.fresh - a.fresh); if (d.star === 1 && myStar(s)) out.unshift({ id: 'star', fresh: true });
  return out.slice(0, max);
}
export function leave(game, id) {
  const s = game.state, d = s.folk.door; if (game.guest || !couldLeave(s, 99).some((o) => o.id === id)) return false;
  if (id === 'star') { delete s.folk.kept.fallen_star; d.star = 2; } else { s.inventory[id]--; if (!s.inventory[id]) delete s.inventory[id]; } d.out = { id, day: s.time.day }; d.mine = false; game.emit('inventory', {}); game.folk?.layout(); return true;
}
// Take what stands there instead. Returns { note, gift } or null.
export function takeBack(game) {
  const s = game.state, d = s.folk.door; if (game.guest || !back(s)) return null;
  if (d.out.id === 'star') {
    d.out = null; d.star = 3; if (d.open !== null) d.called = s.time.day; s.journal.door_star ??= s.time.day; for (const [id, n] of Object.entries(STAR.gift)) addItem(game, id, n, 'gift');
    game.folk?.layout(); game.emit('swapped', { id: 'star', first: true }); return { note: s.journal['sky:stars'] === 0 ? STAR.first : STAR.later, gift: STAR.gift, star: true };
  }
  const w = swapOf(d.out.id), first = !d.had.includes(w.id), i = d.more, note = first ? w.note : AGAIN_NOTES[i % AGAIN_NOTES.length], gift = first ? w.gift : AGAIN_GIFTS[i % AGAIN_GIFTS.length];
  if (first) d.had.push(w.id); else d.more++;
  d.out = null; if (d.open !== null) d.called = s.time.day; s.stats.swaps = (s.stats.swaps || 0) + 1; for (const [id, n] of Object.entries(gift)) addItem(game, id, n, 'gift');
  game.folk?.layout(); game.emit('swapped', { id: w.id, first }); return { note, gift };
}
export const mayKnock = (s) => { const d = s.folk?.door; return !!d && d.last !== s.time.day; };
export function knock(game) {
  const s = game.state, d = s.folk.door; if (game.guest || !mayKnock(s)) return null; d.last = s.time.day;
  if (d.open !== null) return { line: INSIDE[d.n++ % INSIDE.length] };
  if (d.had.length >= OPEN_AFTER && d.n >= OPEN_KNOCKS && !d.out) { d.open = d.called = s.time.day; d.n = 0; s.journal.door_open ??= s.time.day; game.folk?.layout(); game.emit('doorOpen', {}); return { line: OPEN.line, note: d.star === 1 && myStar(s) ? `${OPEN.note} ${STAR.keep}` : OPEN.note, open: true }; }
  if (d.star === 0 && d.n > 0 && myStar(s)) { d.star = 1; d.n++; return { line: STAR.ask }; }
  const sky = skyNow(s); if (sky) return { line: KNOCK_SKY[sky.id] };
  const i = d.n++, late = KNOCKS.length - 4; return { line: KNOCKS[i < KNOCKS.length ? i : late + (i - late) % 4] };
}
export const callNow = caller;
export function answerCall(game, i) {
  const s = game.state, d = s.folk.door, c = caller(s), w = c?.ways[i]; if (!w || game.guest) return null;
  d.call++; d.called = s.time.day; d.mine = true; for (const [id, n] of Object.entries(c.gift)) addItem(game, id, n, 'gift'); game.folk?.layout(); game.emit('called', { id: c.id }); return { line: w.line, gift: c.gift };
}
export function doorTouches(s) {
  const d = s.folk?.door, id = Object.keys(s.folk?.who ?? {})[0]; if (!d || !id || (s.place ?? 'vale') !== 'vale') return [];
  return [{ key: 'door', door: true, id, model: 't_door', kind: 'water', where: 'ferry', f: 0.5, says: 'the green door', opts: { open: d.open !== null, star: d.star === 3, step: onStep(s) ?? (d.out ? 'out' : null) } }];
}
