// The note on your door (data/note.js). Pure; no DOM.
//
// state.folk also holds
//   note  – what it says: an id of NOTES, or null
//   did   – what came of the last one: { id, by, day, got } or null
//   noted – { id of what somebody did: the day }, so that new things come first
import { NOTES, NOTE_BY_ID, DID_BY_ID, STAYS } from '../data/note.js';
import { PATRONS } from '../data/commissions.js';
import { mulberry32, hashString } from '../core/rng.js';
import { addItem } from './progress.js';

const num = (v) => (Number.isFinite(v) && v >= 0 ? Math.floor(v) : 0), own = (o, k) => typeof k === 'string' && Object.hasOwn(o, k);
const nick = (id) => PATRONS[id].name.replace('Old ', '');
export function readNote(f) {
  const d = f.did, noted = f.noted && typeof f.noted === 'object' ? f.noted : {};
  return { note: own(NOTE_BY_ID, f.note) ? f.note : null, did: d && typeof d === 'object' && own(DID_BY_ID, d.id) && own(PATRONS, d.by) ? { id: d.id, by: d.by, day: num(d.day), got: d.got === true } : null,
    noted: Object.fromEntries(Object.entries(noted).filter(([k]) => own(DID_BY_ID, k)).map(([k, v]) => [k, num(v)])) };
}
// Somebody has to be here to read it.
export const mayWrite = (s) => Object.keys(s.folk?.who ?? {}).length > 0;
export function write(game, id) {
  const s = game.state; if (game.guest || !mayWrite(s) || (id !== null && !own(NOTE_BY_ID, id))) return false;
  s.folk.note = id; return true;
}
// You have been gone for some hours: what has come of it? { id, line } or null.
export function answerNote(game) {
  const s = game.state, f = s.folk, n = NOTE_BY_ID[f.note], who = Object.keys(f.who); if (!n || !who.length) return null;
  const r = mulberry32(hashString(`${s.seed}:note:${s.time.day}:${n.id}`)), mix = n.did.map((d) => [f.noted[d.id] ?? -1, r(), d]).sort((a, b) => a[0] - b[0] || a[1] - b[1]), d = mix[0][2], by = who[Math.floor(r() * who.length)];
  f.did = { id: d.id, by, day: s.time.day, got: false }; f.noted[d.id] = s.time.day; f.note = null; game.folk.stale = true;
  return { id: by, line: d.home.replaceAll('{who}', nick(by)), wrote: n.say };
}
const now = (s) => { const d = s.folk?.did; return d && s.time.day < d.day + STAYS ? d : null; };
export function noteTouches(s) {
  const n = now(s); if (!n || (s.place ?? 'vale') !== 'vale' || !mayWrite(s)) return []; const d = DID_BY_ID[n.id];
  return [{ key: `note:${n.id}:${n.day}`, note: true, id: n.by, model: d.model, kind: d.kind, where: 'cabin', f: 0.5, says: `you wrote: “${NOTE_BY_ID[d.note].say}”`, opts: d.opts }];
}
// You look at it. The gift is there once.
export function lookNote(game) {
  const n = now(game.state); if (!n || game.guest) return null; const d = DID_BY_ID[n.id], fresh = !n.got; n.got = true;
  if (fresh && d.gift) for (const [id, k] of Object.entries(d.gift)) addItem(game, id, k, 'gift');
  return { line: d.line, by: n.by, fresh, gift: fresh ? d.gift : null };
}
export const noteNews = (s) => { const n = now(s); return !!n && !n.got; };
export { NOTES };
