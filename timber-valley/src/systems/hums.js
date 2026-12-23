// The tune of the brook, out among people (data/hums.js). Pure; no DOM.
//   state.hums – patron → { notes, src, from: patron | null, day, heard, said }
//   state.brook.own – the tune you had hung when you hung somebody else's
// Here a tune is [steps since the one before, chime], and `src` is what they heard.
import { TILE } from '../core/worldgen.js';
import { STRINGS } from '../data/strings.js';
import { HUMMERS, LEAST, LONGEST, TOLD_ON, BETWEEN } from '../data/hums.js';
import { PATRONS } from '../data/commissions.js';
import { bedOf } from './brook.js';

const TOP = STRINGS.length - 1, GAP = 6;
export const readTune = (o) => (Array.isArray(o) ? o.filter((q) => Array.isArray(q) && q.length === 2 && Number.isInteger(q[0]) && q[0] >= 0 && Number.isInteger(q[1]) && q[1] >= 0 && q[1] <= TOP).slice(0, LONGEST * 2).map(([g, n], k) => [k ? Math.max(1, Math.min(GAP, g)) : 0, n]) : []);
export const sameTune = (a, b) => !!a && !!b && a.length === b.length && a.every((q, k) => q[0] === b[k][0] && q[1] === b[k][1]);
export function readHums(o) {
  const out = {}; if (!o || typeof o !== 'object') return out;
  for (const id of Object.keys(HUMMERS)) {
    const h = Object.hasOwn(o, id) ? o[id] : null, notes = readTune(h?.notes); if (notes.length < 2) continue;
    out[id] = { notes, src: readTune(h.src), from: Object.hasOwn(HUMMERS, String(h.from)) ? h.from : null, day: Number.isInteger(h.day) ? h.day : 0, heard: h.heard === true, said: h.said === true, ...(h.mine === true ? { mine: true } : {}) };
  }
  return out;
}

// The way the water takes from the spring, turning neither back nor aside.
export function runOf(game) {
  const b = game.state.brook, out = [], seen = new Set(); if (!b) return out;
  const bed = bedOf(b); let i = b.spring;
  for (;;) { seen.add(i); i = bed.get(i)?.outs[0]; if (i === undefined || seen.has(i) || game.terrain.tiles[i] === TILE.WATER) return out; out.push(i); }
}
export function tuneOf(game) {
  const b = game.state.brook, out = []; let g = 0;
  for (const i of runOf(game)) { g++; const n = b.bells[i]; if (n !== undefined && out.length < LONGEST) { out.push([out.length ? Math.min(GAP, g) : 0, n]); g = 0; } }
  return out;
}

const lead = (q) => q.map(([g, n], k) => [k ? g : 0, n]);
const HOW = {
  slow: (q) => q.map(([g, n], k) => [k ? Math.min(GAP, g * 2) : 0, n]),
  double: (q) => q.flatMap(([g, n], k) => (k % 2 ? [[g, n]] : [[g, n], [1, n]])),
  short: (q) => q.slice(0, Math.max(2, Math.ceil(q.length * 0.6))),
  up: (q) => (Math.max(...q.map((e) => e[1])) < TOP ? q.map(([g, n]) => [g, n + 1]) : q.map(([g, n], k) => [g, k === q.length - 1 ? n - 1 : Math.min(TOP, n + 1)])),
  again: (q) => { const k = Math.max(2, q.length >> 1); return [...q.slice(0, k), [3, q[0][1]], ...q.slice(1)]; },
};
export const twist = (id, notes) => lead(HOW[HUMMERS[id].how](notes).slice(0, LONGEST + 2));

// Somebody stands by the brook and listens. What comes of it: 'new', 'mine' or null.
export function hears(game, id) {
  const s = game.state, tune = tuneOf(game), was = s.hums[id]; if (!HUMMERS[id] || tune.length < LEAST) return null;
  if (was && sameTune(was.notes, tune)) { if (was.mine) return null; was.mine = true; was.said = false; return 'mine'; }
  if (was && sameTune(was.src, tune)) return null;
  s.hums[id] = { notes: twist(id, tune), src: tune, from: null, day: s.time.day, heard: false, said: false }; return 'new';
}
// Would they walk over to the brook for it?
export const curious = (game, id) => { const t = tuneOf(game), h = game.state.hums[id]; return HUMMERS[id] && t.length >= LEAST ? (!h || (!sameTune(h.src, t) && !sameTune(h.notes, t)) ? 1 : 0.2) : 0; };

// In the morning: some have it from a neighbour, and it has changed again.
export function pass(game, ids) {
  const s = game.state, today = s.time.day; let n = 0;
  for (const id of ids) {
    const mine = s.hums[id]; if (!HUMMERS[id] || (mine && today - mine.day < 2)) continue;
    const by = ids.filter((k) => k !== id && s.hums[k] && s.hums[k].from !== id && s.hums[k].day < today && s.hums[k].day > (mine?.day ?? -1)); if (!by.length || game.rnd() > TOLD_ON) continue;
    const from = game.rnd.pick(by), src = s.hums[from].notes; s.hums[id] = { notes: twist(id, src), src, from, day: today, heard: false, said: false }; n++;
  }
  return n;
}

// Who hums, and when: one at a time, within hearing, and those not heard yet first.
export function updateHums(game, dt) {
  const s = game.state, f = game.folk, w = game.humming ??= { wait: 6, v: null, day: s.time.day }; if (game.guest || !f?.on) return;
  if (w.day !== s.time.day && s.time.t > 0.25) { w.day = s.time.day; pass(game, f.list.filter((v) => !v.guest).map((v) => v.patron)); }
  if (w.v) { w.v.humming = Math.max(0, (w.v.humming ?? 0) - dt); if (!w.v.humming) w.v = null; return; }
  if ((w.wait -= dt) > 0) return; w.wait = 1.5; if (f.party === 'on') return;
  const near = (v) => Math.hypot(v.x - s.player.x, v.z - s.player.z), can = f.list.filter((v) => !v.guest && s.hums[v.patron] && v.state !== 'in' && !(v.talk > 0) && near(v) < 8).sort((a, b) => s.hums[a.patron].heard - s.hums[b.patron].heard || near(a) - near(b))[0];
  if (!can) return;
  const h = s.hums[can.patron], first = s.journal.hummed === undefined; h.heard = true; hum(game, can, first); s.journal.hummed ??= s.time.day;
  w.wait = BETWEEN[0] + game.rnd() * (BETWEEN[1] - BETWEEN[0]);
}
export const lengthIn = (notes) => notes.reduce((n, [g]) => n + g, 0) + 2;
export function hum(game, v, first = false) {
  const h = game.state.hums[v.patron]; if (!h) return false;
  if (game.humming?.v) game.humming.v.humming = 0; // one at a time
  v.humming = lengthIn(h.notes) * (game.beat ?? 0.47); (game.humming ??= { wait: 20, day: game.state.time.day }).v = v;
  game.emit('hum', { v, notes: h.notes, low: HUMMERS[v.patron].low, first }); return true;
}
// What they say about it when you stop to talk, once for every change.
export function humWord(game, id) {
  const h = game.state.hums[id]; if (!h || h.said || game.guest) return null;
  h.said = true; h.heard = true; const w = HUMMERS[id];
  return h.mine ? w.mine : h.from ? w.from.replaceAll('{who}', PATRONS[h.from].name.replace('Old ', '')) : w.own;
}

// ---------- Tunes from other valleys: state.tunes – [{ name, notes }], the latest last
export const MAX_TUNES = 8;
const plain = (n) => String(n ?? '').replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2060-\u2069]/g, '').trim().slice(0, 40) || 'Stillwood Valley';
export const readTunes = (o) => (Array.isArray(o) ? o.map((t) => ({ name: plain(t?.name), notes: readTune(t?.notes) })).filter((t) => t.notes.length >= LEAST).slice(-MAX_TUNES) : []);
// One tune from each valley: the one you heard last.
export function keepTune(state, name, notes) {
  const [t] = readTunes([{ name, notes }]); if (!t) return false; const had = (state.tunes ?? []).find((q) => q.name === t.name); if (had && sameTune(had.notes, t.notes)) return false;
  state.tunes = [...(state.tunes ?? []).filter((q) => q !== had), t].slice(-MAX_TUNES); return true;
}

// ---------- Tunes you can hang
// Yours from before, and everybody's you have heard: [{ id, name, notes }].
export function tunesOf(game) {
  const s = game.state, b = s.brook, now = tuneOf(game), out = [];
  if (b?.own?.length && !sameTune(b.own, now)) out.push({ id: 'own', name: 'Yours', notes: b.own });
  for (const [id, h] of Object.entries(s.hums)) if (h.heard) out.push({ id, name: PATRONS[id].name.replace('Old ', ''), notes: h.notes });
  (s.tunes ?? []).forEach((t, k) => out.push({ id: `far${k}`, name: t.name, far: true, notes: t.notes }));
  return out;
}
// Hangs it along the brook, from the top. Returns how many notes found room.
export function hangTune(game, id) {
  const b = game.state.brook, t = tunesOf(game).find((q) => q.id === id), run = runOf(game); if (!t || !run.length) return 0;
  const long = t.notes.reduce((n, [g]) => n + g, 0) + 1, tight = long > run.length, theirs = tunesOf(game).some((q) => q.id !== 'own' && sameTune(q.notes, tuneOf(game)));
  // What you made yourself is kept, however many others are tried in between.
  const had = tuneOf(game); if (had.length && !theirs && id !== 'own') b.own = had;
  for (const i of run) delete b.bells[i];
  let at = tight || long + 1 > run.length ? 0 : 1, n = 0;
  t.notes.forEach(([g, c], k) => { if (k) at += tight ? 1 : g; if (run[at] !== undefined) { b.bells[run[at]] = c; n++; } });
  game.emit('brook', {}); return n;
}
