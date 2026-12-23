// What happens to a boat that has sailed out on the lake (data/downstream.js).
// Pure; no DOM. state.brook also holds
//   song    – what the latest boat had with it: { day, notes } | null
//   mail    – the boat in the spring: { k: letter, day, mine, theirs, quiet,
//             read, was: chimes as they hung before | null, sent } | null
//   letters – how many have come; mute – was the first tune silence?; told – 'tell' | 'keep' | null
// Notes are [steps since the one before, tile, chime].
import { TILE } from '../core/worldgen.js';
import { STRINGS } from '../data/strings.js';
import { LETTERS, QUIET, AGAIN, REST } from '../data/downstream.js';
import { bedOf } from './brook.js';

const TOP = STRINGS.length - 1, MOST_NOTES = 24;
const isNote = (q) => Array.isArray(q) && q.length === 3 && q.every((n) => Number.isInteger(n) && n >= 0) && q[2] <= TOP;
const readNotes = (o) => (Array.isArray(o) ? o.filter(isNote).slice(0, MOST_NOTES + 4).map((q) => [...q]) : []);
const int = (v) => (Number.isInteger(v) && v >= 0 ? v : 0);
const readBells = (o) => (o && typeof o === 'object' ? Object.fromEntries(Object.entries(o).filter(([k, n]) => /^\d+$/.test(k) && Number.isInteger(n) && n >= 0 && n <= TOP)) : null);
export function readMail(o) {
  const m = o.mail && typeof o.mail === 'object' ? o.mail : null, theirs = readNotes(m?.theirs);
  return { song: o.song && typeof o.song === 'object' ? { day: int(o.song.day), notes: readNotes(o.song.notes) } : null,
    mail: m && theirs.length ? { k: int(m.k), day: int(m.day), mine: readNotes(m.mine), theirs, quiet: m.quiet === true, read: m.read === true, was: readBells(m.was), sent: m.sent === true } : null,
    letters: int(o.letters), mute: o.mute === true, told: ['tell', 'keep'].includes(o.told) ? o.told : null };
}

// ---------- What somebody does with a tune
const clamp = (n) => Math.max(0, Math.min(TOP, n));
const pitch = (notes, f) => notes.map(([g, i, n], k) => [g, i, clamp(f(n, k))]);
const HOW = {
  last: (q) => pitch(q, (n, k) => (k === q.length - 1 ? (n + 2 <= TOP ? n + 2 : n - 2) : n)),
  home: (q) => pitch(q, (n, k) => (k === q.length - 1 ? 0 : n)),
  back: (q) => pitch(q, (n, k) => q[q.length - 1 - k][2]),
  up: (q) => (q.some(([, , n]) => n === TOP) ? pitch(q, (n) => n - 1) : pitch(q, (n) => n + 1)),
  mirror: (q) => { const all = q.map(([, , n]) => n), m = Math.max(...all) + Math.min(...all); return pitch(q, (n) => m - n); },
  swap: (q) => pitch(q, (n, k) => q[k ^ 1]?.[2] ?? n),
  less: (q) => { const out = []; let g = 0; q.forEach(([d, i, n], k) => { g += d; if (k % 2 === 0) { out.push([g, i, n]); g = 0; } }); return q.length > 2 ? out : q; },
  more: (q, free) => { const n = q.at(-1)[2], add = [clamp(n + 1), clamp(n - 1), clamp(n - 3)]; return [...q, ...free.slice(0, 3).map(([g, i], k) => [g, i, add[k]])]; },
};
const same = (a, b) => a.length === b.length && a.every((q, k) => q[1] === b[k][1] && q[2] === b[k][2]);
export function changed(notes, how, free = []) {
  for (const h of [how, 'last']) { const out = HOW[h](notes, free); if (!same(out, notes)) return out; }
  return notes;
}
// Tiles down the brook from `from`, where nothing hangs yet: [steps, tile], every other one.
function freeAfter(game, from) {
  const b = game.state.brook, bed = bedOf(b), out = [], seen = new Set([from]); let i = from, g = 0;
  while (out.length < 6) {
    i = bed.get(i)?.outs[0]; if (i === undefined || seen.has(i) || game.terrain.tiles[i] === TILE.WATER) break;
    seen.add(i); g++; if (b.bells[i] === undefined && g >= 2) { out.push([g, i]); g = 0; }
  }
  return out;
}

// ---------- Coming and going
export const letterOf = (m, told) => { const l = LETTERS[m.k] ?? AGAIN[(m.k - LETTERS.length) % AGAIN.length], t = m.quiet && m.k === 0 ? QUIET : l.text; return { ...l, text: typeof t === 'string' ? t : t[told ?? 'keep'] }; };
export const mailNow = (s) => { const m = s.brook?.mail; return m && !m.sent ? m : null; };
export function carried(game, notes) { const b = game.state.brook; b.song = { day: game.state.time.day, notes: notes.slice(0, MOST_NOTES) }; }
// The morning after. Something unread or not sent on yet waits, and so does what comes after it.
export function arrive(game) {
  const s = game.state, b = s.brook, t = s.time.t; if (game.guest || !b?.song || mailNow(s) || t < 0.27 || t > 0.85 || s.time.day <= b.song.day) return false;
  if (b.letters >= LETTERS.length && b.mail && s.time.day < b.mail.day + REST) return false;
  const mine = b.song.notes, k = b.letters, quiet = !mine.length, l = LETTERS[k] ?? AGAIN[(k - LETTERS.length) % AGAIN.length];
  const theirs = quiet ? freeAfter(game, b.spring).slice(0, 3).map(([g, i], n) => [g, i, [2, 4, 3][n]]) : changed(mine, l.how, freeAfter(game, mine.at(-1)[1]));
  b.song = null; if (!theirs.length) return false;
  b.mail = { k, day: s.time.day, mine, theirs, quiet, read: false, was: null, sent: false }; b.letters = k + 1; if (!k) b.mute = quiet;
  s.journal.brook_mail ??= s.time.day; game.emit('mail', { first: k === 0 }); return true;
}
export function readIt(game) {
  const s = game.state, m = mailNow(s); if (!m || m.read) return false;
  m.read = true; if (LETTERS[m.k]?.round) s.journal.brook_round ??= s.time.day; game.emit('mailRead', {}); return true;
}
// Hang it as they had it, or as it was before.
export function hangTheirs(game) {
  const b = game.state.brook, m = mailNow(game.state); if (!m || game.guest) return false;
  if (m.was) { const bed = bedOf(b); b.bells = Object.fromEntries(Object.entries(m.was).filter(([i]) => bed.has(+i))); m.was = null; game.emit('brook', {}); return true; }
  const bed = bedOf(b), was = { ...b.bells };
  for (const [, i] of m.mine) delete b.bells[i];
  for (const [, i, n] of m.theirs) if (bed.has(i) && game.terrain.tiles[i] !== TILE.WATER && i !== b.spring) b.bells[i] = n;
  m.was = was; game.emit('brook', {}); return true;
}
export function answerMail(game, id) {
  const b = game.state.brook, m = mailNow(game.state), w = m && letterOf(m).ways?.find((q) => q.id === id); if (!w || game.guest) return null;
  b.told = id; return w.line;
}
// The boat itself goes on, down the brook.
export function sendOn(game) { const m = mailNow(game.state); if (!m || !m.read) return false; m.sent = true; return true; }
// Those that have come, for the journal.
export function lettersSoFar(s) {
  const b = s.brook; if (!b?.letters) return [];
  return LETTERS.slice(0, b.letters - (b.mail && !b.mail.read ? 1 : 0)).map((l, k) => ({ id: l.id, text: letterOf({ k, quiet: k === 0 && b.mute }, b.told).text, told: l.ways?.find((w) => w.id === b.told)?.say ?? null }));
}
export const knowsRound = (s) => s.journal.brook_round !== undefined;
