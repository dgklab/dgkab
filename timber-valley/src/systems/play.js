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
import { inUseNow, good } from './lathe.js';
import { SPECIES_BY_ID } from '../data/species.js';
import { STRINGS } from '../data/strings.js';

const int = (n) => (Number.isFinite(n) && n >= 0 ? Math.floor(n) : 0), IDS = SCENE.map((q) => q.id);
export function readPlay(f) { const q = f.play; return { play: q && typeof q === 'object' ? { n: int(q.n), day: int(q.day), seen: (Array.isArray(q.seen) ? q.seen : []).filter((id) => IDS.includes(id)), end: END.ways.some((w) => w.id === q.end) ? q.end : null, up: q.up === true, on: (Array.isArray(q.on) ? q.on : []).filter((id) => IDS.includes(id)).slice(0, SCENES) } : null }; }
const sum = (o) => Object.values(o ?? {}).reduce((n, v) => n + (Number(v) || 0), 0), cap = (t) => t[0].toUpperCase() + t.slice(1), first = (id) => PATRONS[id].name.replace('Old ', '');
// What is true here, for the scenes that can be played, as something small
// enough to send; falsy if a scene cannot be played (yet).
const TRUE = {
  trees: (s) => sum(s.stats.felled) >= 5 && s.stats.planted >= 2 && [sum(s.stats.felled), s.stats.planted],
  cat: (s) => s.cat?.name && [s.cat.name],
  water: (s) => s.brook?.links.length > 0 && [],
  tune: (s) => Object.keys(s.brook?.bells ?? {}).length >= 3 && [Object.keys(s.brook.bells).length],
  wheel: (s) => s.folk.what && [s.folk.what.id],
  given: (s) => { const q = s.turned.findLast((o) => inUseNow(s, o)); return q && [q.who]; },
  colour: (s) => s.paint.last && [s.paint.last],
  pair: (s) => s.pairs.some((q) => q.at !== 'away' && q.parts.length > 1) && [],
  advice: (s) => { const l = Object.entries(s.folk.done ?? {}).map(([id, v]) => [id, v?.[0]]).filter(([id, k]) => MOMENT_BY_ID[id]?.ways[k]?.says); return l.at(-1); },
  fish: (s) => s.fishing?.n > 0 && [],
  night: () => [],
};
// And in words. It may have come from somebody else, so nothing is trusted.
const own = (o, k) => (typeof k === 'string' && Object.hasOwn(o, k) ? o[k] : null), whole = (n, min) => Number.isInteger(n) && n >= min && n < 1e6, COLOUR = /^#[0-9a-f]{6}$/;
const MANY = ['three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
const WORDS = {
  trees: ([a, b]) => whole(a, 1) && whole(b, 1) && { felled: a, planted: b },
  cat: ([n]) => typeof n === 'string' && n.trim() && { cat: n.trim().slice(0, 20) },
  tune: ([n]) => whole(n, 3) && { notes: MANY[n - 3] ?? 'a great many' },
  wheel: ([id]) => own(PURPOSE_BY_ID, id) && { purpose: PURPOSE_BY_ID[id].name },
  given: ([id]) => own(TAKERS, id) && { who: first(id), took: TAKERS[id].took },
  colour: ([c]) => typeof c === 'string' && COLOUR.test(c) && { colour: wordFor({ buildings: [{ paint: c }] }) },
  advice: ([id, k]) => { const w = Number.isInteger(k) && own(MOMENT_BY_ID, id)?.ways[k]; return w && w.says && { says: w.says }; },
};
const truth = (s, id) => { try { const q = TRUE[id](s); return Array.isArray(q) ? q : null; } catch { return null; } };
const inWords = (id, raw) => { if (!Array.isArray(raw)) return null; return WORDS[id] ? WORDS[id](raw) || null : {}; };
const facts = (s, id) => inWords(id, truth(s, id));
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
// The whole play as it will be: [{ id, prop, a, b }], and then the end.
const scene = (id, f) => { const o = SCENE.find((e) => e.id === id); return { id, prop: o.prop, a: fill(o.a, f), b: fill(o.b, f) }; };
export function script(s) {
  const q = s.folk.play; if (!q) return []; return [{ ...ALWAYS }, ...q.on.map((id) => { const f = facts(s, id); return f && scene(id, f); }).filter(Boolean)];
}

// --- On tour: the play as a text, for somebody else to put on. It holds what
// the scenes say, who plays the lead, and how it ended here; no more.
const MARK = 'TVP1.', b64 = (t) => btoa(String.fromCharCode(...new TextEncoder().encode(t))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
export function writePlay(s, { me, hat, crowd }) {
  const q = s.folk.play; if (!q) return null;
  return MARK + b64(JSON.stringify({ n: s.forestName, m: [me.w, me.p], h: hat, c: crowd, k: s.paint.last ?? 0, t: Object.values(s.brook?.bells ?? {}).slice(0, 8), e: q.end ?? 0, s: q.on.map((id) => [id, truth(s, id)]).filter((o) => o[1]).map(([id, f]) => [id, ...f]) }));
}
const found = (text) => (typeof text === 'string' && text.length < 20000 ? text.match(/TVP1\.([A-Za-z0-9_-]{8,6000})/)?.[1] ?? null : null);
export const isPlay = (text) => !!found(text);
export function openPlay(text) {
  const code = found(text); if (!code) return null;
  try {
    const o = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(code.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0)))), colour = (c, or) => (typeof c === 'string' && COLOUR.test(c) ? c : or), list = (l) => (Array.isArray(l) ? l : []);
    const seen = new Set(), scenes = list(o.s).slice(0, SCENES).map((q) => { if (!Array.isArray(q) || !IDS.includes(q[0]) || seen.has(q[0])) return null; seen.add(q[0]); const f = inWords(q[0], q.slice(1)); return f && scene(q[0], f); }).filter(Boolean);
    const [w, p] = list(o.m), paint = colour(o.k, null); if (!scenes.length) return null;
    return { name: (typeof o.n === 'string' ? o.n.replace(/\s+/g, ' ').trim().slice(0, 28) : '') || 'another valley', me: own(SPECIES_BY_ID, w) && good(p) ? { w, p } : { ...STICK }, hat: colour(o.h, '#b5563f'), crowd: list(o.c).filter((c) => colour(c)).slice(0, 9), paint, tune: list(o.t).filter((n) => Number.isInteger(n) && n >= 0 && n < STRINGS.length).slice(0, 8), end: END.ways.find((q) => q.id === o.e) ?? null, list: [{ ...ALWAYS }, ...scenes] };
  } catch { return null; }
}

// --- One evening at the theatre: `l` is what is on the stage right now.
export const STICK = { p: '4555554444566654', w: 'birch' };
export const curtainUp = (o) => ({ i: -1, k: 0, x: 0.2, y: 0, lean: 0, want: 0.2, open: 0, t: 0, done: false, said: null, clap: 0, ...o });
export function setScene(l) {
  const q = l.list[l.i], right = l.i % 2 === 0; l.k = 0;
  l.scene = q ? { ...q, x: right ? 0.74 : 0.27 } : { id: 'end', prop: END.prop, a: END.a, x: 0.5 }; l.want = q ? (right ? 0.17 : 0.83) : 0.24; l.done = !q;
}
// A little time passes. True the moment the forester gets to where it happens.
export function act(l, dt, calm) {
  l.t += calm ? dt * 0.3 : dt; l.open += ((l.i >= 0 ? 1 : 0.12) - l.open) * Math.min(1, dt * 3);
  const was = l.x; l.x += (l.want - l.x) * Math.min(1, dt * 7); const v = (l.x - was) / Math.max(dt, 0.001);
  if (l.hop) l.hop = Math.max(0, l.hop - dt * 2.2); const up = Math.max(l.held ? l.high ?? 0 : 0, l.hop ? Math.sin(l.hop * Math.PI) * 26 : 0, calm ? 0 : Math.abs(Math.sin(l.t * 11)) * Math.min(7, Math.abs(v) * 9)); l.y += (up - l.y) * Math.min(1, dt * 14); l.lean += (Math.max(-0.35, Math.min(0.35, v * 0.35)) - l.lean) * Math.min(1, dt * 9);
  const there = !!l.scene && !l.done && Math.abs(l.x - l.scene.x) < 0.24; if (there) l.done = true;
  if (l.done) l.k = Math.min(1, l.k + dt * (calm ? 4 : 1.3)); l.clap = Math.max(0, l.clap - dt); return there;
}
export function moveTo(l, box, x, y) { l.want = Math.max(0.08, Math.min(0.92, (x - box.left) / box.width)); l.high = Math.max(0, Math.min(box.height * 0.3, box.height * 0.45 - (y - box.top))); l.held = true; }
export function moveBy(l, key) {
  const d = { ArrowLeft: -0.12, ArrowRight: 0.12 }[key]; if (l.i < 0) return false; if (d) l.want = Math.max(0.08, Math.min(0.92, l.want + d)); else if (key === 'ArrowUp' || key === ' ') l.hop = 1; else return false; return true;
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
