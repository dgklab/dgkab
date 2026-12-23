// Colour (data/paint.js). Pure; no DOM.
//   state.paint – { pots: [{ c, of: [ids] }], last: colour | null, day, told, n }
//     last: the colour the others answer to, and since when
//   building.paint, module.paint – '#rrggbb'; building.by – who painted it
import { DYES, HANDFULS, POTS, FULL, PALE, PAINTABLE, PAINTED_PARTS, ANSWERS, KNOWN } from '../data/paint.js';
import { removeItems } from './progress.js';
import { houseOf } from './blueprints.js';

const DYE = Object.fromEntries(DYES.map((d) => [d.id, d])), HEX = /^#[0-9a-f]{6}$/;
export const isColour = (c) => typeof c === 'string' && HEX.test(c);
const int = (n) => (Number.isFinite(n) && n >= 0 ? Math.floor(n) : 0);
export function readPaint(o) {
  const pots = (Array.isArray(o?.pots) ? o.pots : []).filter((q) => q && isColour(q.c)).slice(-POTS).map((q) => ({ c: q.c, of: (Array.isArray(q.of) ? q.of : []).filter((id) => Object.hasOwn(DYE, id)).slice(0, HANDFULS) }));
  return { pots, last: isColour(o?.last) ? o.last : null, day: int(o?.day), known: o?.known === true, on: int(o?.on ?? 0) };
}
export function cleanPaint(list) { for (const b of list) { if (b.paint !== undefined && !isColour(b.paint)) delete b.paint; if (b.by !== undefined && b.by !== 'you' && !Object.hasOwn(ANSWERS, b.by)) delete b.by; } }

// ---------- Mixing, the way eyes do it (OKLab)
const lin = (v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4), gam = (v) => { const c = Math.max(0, Math.min(1, v)); return c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055; };
export function labOf(hex) {
  const [r, g, b] = [1, 3, 5].map((i) => lin(parseInt(hex.slice(i, i + 2), 16) / 255));
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b), m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b), s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s];
}
export function hexOf([L, a, b]) {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3, m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3, s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return '#' + [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s].map((v) => Math.round(gam(v) * 255).toString(16).padStart(2, '0')).join('');
}
export const between = (a, b, k) => { const p = labOf(a), q = labOf(b); return hexOf(p.map((v, i) => v + (q[i] - v) * k)); };

// ---------- The pot
export const dyesFor = (s) => DYES.filter((d) => s.inventory[d.id] > 0);
export const newPot = () => ({ of: [], turns: 0 });
export function putIn(game, pot, id) {
  if (game.guest || !DYE[id] || pot.of.length >= HANDFULS || !(game.state.inventory[id] > 0)) return false;
  removeItems(game, { [id]: 1 }); pot.of.push(id); return true;
}
// Pale at first, stronger for every turn; go on, and it goes dark.
export function colourOf(pot) {
  if (!pot.of.length) return PALE; const labs = pot.of.map((id) => labOf(DYE[id].c)), mean = [0, 1, 2].map((i) => labs.reduce((n, l) => n + l[i], 0) / labs.length);
  // Mixed colours keep some of their strength; mud is no fun.
  const had = labs.reduce((n, l) => n + Math.hypot(l[1], l[2]), 0) / labs.length, has = Math.hypot(mean[1], mean[2]), lift = has > 0.02 ? Math.min(1.5, 1 + (had / has - 1) * 0.45) : 1;
  const strong = [mean[0], mean[1] * lift, mean[2] * lift], k = Math.min(1, 0.12 + 0.88 * pot.turns / FULL), more = Math.max(0, Math.min(1, (pot.turns - FULL) / (FULL * 2))), pale = labOf(PALE);
  const c = pale.map((v, i) => v + (strong[i] - v) * k); return hexOf([c[0] * (1 - more * 0.34), c[1], c[2]]);
}
export const stirred = (pot) => pot.of.length > 0 && pot.turns >= 0.5;
export const nameOf = (q) => { const n = [...new Set(q.of.map((id) => DYE[id].name))]; return n.length ? (n.length > 1 ? `${n.slice(0, -1).join(', ')} and ${n.at(-1)}` : n[0]) : 'paint'; };
export function keepPot(game, pot) {
  if (game.guest || !stirred(pot)) return null; const s = game.state, q = { c: colourOf(pot), of: [...pot.of] };
  s.paint.pots = [...s.paint.pots.filter((o) => o.c !== q.c), q].slice(-POTS); s.journal.boiled ??= s.time.day; return q;
}

// ---------- The brush
export const matOf = (b) => (b.paint ? `~${b.paint}` : b.mat);
// All that is painted in one go: a house of your own is many pieces, and a fence is a row.
export function reachOf(s, what, piece) {
  if (piece) return houseOf(s, what).filter((m) => PAINTED_PARTS.includes(m.m));
  if (what.type !== 'fence') return PAINTABLE.includes(what.type) ? [what] : [];
  const row = [what], all = s.buildings.filter((b) => b.type === 'fence' && b !== what); for (let i = 0; i < row.length; i++) for (let k = all.length - 1; k >= 0; k--) if (Math.abs(all[k].x - row[i].x) + Math.abs(all[k].z - row[i].z) === 1) row.push(...all.splice(k, 1)); return row;
}
// `c`: a colour, or null for bare wood. Returns how it was, for undo, or null.
export function paint(game, what, piece, c, by = 'you') {
  const s = game.state, all = reachOf(s, what, piece); if (game.guest || !all.length || (c !== null && !isColour(c)) || all.every((b) => (b.paint ?? null) === c)) return null;
  const was = { all, piece, had: all.map((b) => [b.paint, b.by]), last: s.paint.last, day: s.paint.day };
  for (const b of all) { if (c) { b.paint = c; if (!piece) b.by = by; } else { delete b.paint; delete b.by; } }
  if (c && by === 'you') { if (s.paint.last !== c) { s.paint.last = c; s.paint.day = s.time.day; } s.journal.painted ??= s.time.day; s.stats.painted = (s.stats.painted || 0) + 1; }
  redraw(game, was); return was;
}
export function unpaint(game, was) {
  was.all.forEach((b, i) => { const [c, by] = was.had[i]; if (c) b.paint = c; else delete b.paint; if (by) b.by = by; else delete b.by; }); game.state.paint.last = was.last; game.state.paint.day = was.day; redraw(game, was);
}
function redraw(game, { all, piece }) { if (piece) game.emit('moduleTurned', { module: all[0] }); else for (const b of all) game.emit('rebuilt', { building: b }); }

// ---------- What the others do
export const whoLivesIn = (s, b) => Object.keys(s.folk.who).find((id) => s.folk.who[id].b === b.id) ?? null;
// Each morning one of them has answered your latest colour. A house you have
// painted for somebody stays as you painted it.
export function updatePaint(game) {
  const s = game.state, p = s.paint; if (game.guest || !p.last || (s.place ?? 'vale') !== 'vale' || s.time.t < 0.27 || s.time.day <= p.day || p.on === s.time.day) return false;
  p.on = s.time.day; const homes = Object.keys(s.folk.who).filter((id) => ANSWERS[id]).map((id) => [id, s.buildings.find((b) => b.id === s.folk.who[id].b)]).filter(([, b]) => b);
  for (const [who, b] of homes) {
    const c = between(p.last, ANSWERS[who].c, 0.45); if (b.by === 'you' || b.paint === c) continue;
    paint(game, b, false, c, who); s.journal[`answered:${who}`] ??= s.time.day; game.emit('paintedToo', { who, building: b, line: ANSWERS[who].line }); return true;
  }
  if (homes.length < 3 || p.known) return false;
  p.known = true; s.journal.known_by ??= s.time.day; game.emit('knownBy', { word: wordFor(s) }); return true;
}
export function wordFor(s) {
  const all = s.buildings.filter((b) => b.paint).map((b) => labOf(b.paint)); if (!all.length) return 'grey';
  const [L, a, b] = [0, 1, 2].map((i) => all.reduce((n, l) => n + l[i], 0) / all.length), C = Math.hypot(a, b), h = (Math.atan2(b, a) * 180 / Math.PI + 360) % 360;
  if (C < 0.035) return L > 0.82 ? 'white' : L < 0.42 ? 'dark' : 'grey'; if (h > 25 && h < 85 && L < 0.52 && C < 0.1) return 'brown';
  return KNOWN.words[h < 14 || h >= 345 ? 'pink' : h < 42 ? 'red' : h < 75 ? 'orange' : h < 115 ? 'yellow' : h < 195 ? 'green' : h < 275 ? 'blue' : 'violet'];
}
