// A greeting from a guest: a painted stone, left where they stood. Pure.
//
// The guest picks one of the lines below and sends a short code back; the host
// opens it, and the stone lies there. There is nothing to write by hand, so
// nothing unkind can be written. The code holds the seed of the valley it
// belongs to, the place, the line, and the guest's looks and forest name.
import { W, H } from '../core/worldgen.js';
import { lookOf, LOOK_KEYS } from '../data/look.js';
import { PLACE_BY_ID } from '../data/places.js';
import { LEAST } from '../data/hums.js';
import { readTune, keepTune } from './hums.js';

export const GREETINGS = [
  'I sat here for a while. It was just right.',
  'I would know this valley anywhere now.',
  'Everything here looks as if it had always been here.',
  'I counted the lights in your windows.',
  'Your trees say hello. So do I.',
  'This is where I would put a bench.',
  'I took a picture here to remember it by.',
  'You have made a kind place.',
  'I shall go home and build something, I think.',
  'Come and see mine some day.',
];
export const MAX_STONES = 12;

const clean = (n) => String(n ?? '').replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2060-\u2069]/g, '').trim().slice(0, 40) || 'Stillwood Valley';
const toText = (o) => btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(o)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const fromText = (t) => JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(t.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0))));

export const isGreeting = (code) => /^\s*TVG\d/.test(String(code ?? ''));

// `tune`: what hangs over the guest's own brook, if anything does.
export function writeGreeting(there, line, home, settings, tune = []) {
  const look = lookOf(settings), p = there.player;
  return `TVG1.${toText([there.seed, there.place ?? 'vale', Math.floor(p.x), Math.floor(p.z), line, home, LOOK_KEYS.map((k) => look[k]), ...(tune.length >= LEAST ? [tune.flat()] : [])])}`;
}

// A stone from a save or a code, or null if it is not one.
export function stoneFrom(o) {
  if (!o || typeof o !== 'object' || !Object.hasOwn(PLACE_BY_ID, String(o.p)) || !Number.isInteger(o.x) || !Number.isInteger(o.z) || o.x < 1 || o.z < 1 || o.x > W - 2 || o.z > H - 2 || !GREETINGS[o.line] || !Number.isInteger(o.line)) return null;
  const tune = readTune(o.tune);
  return { p: o.p, x: o.x, z: o.z, line: o.line, name: clean(o.name), look: lookOf(o.look && typeof o.look === 'object' ? o.look : {}), day: Number.isInteger(o.day) ? o.day : 0, ...(tune.length >= LEAST ? { tune } : {}) };
}

// The open tile nearest to where the guest stood.
function restingPlace(game, x, z) {
  const taken = new Set(stonesHere(game.state).map((c) => c.z * W + c.x));
  let best = null, bd = Infinity;
  for (let dz = -6; dz <= 6; dz++) for (let dx = -6; dx <= 6; dx++) {
    const d = Math.hypot(dx, dz), a = x + dx, b = z + dz;
    if (d < bd && game.walkable(a, b) && !game.isOccupied(a, b) && !taken.has(b * W + a)) { bd = d; best = [a, b]; }
  }
  return best;
}

// Lay the stone of a greeting. Returns { ok, stone } or { ok: false, reason }.
export function layGreeting(game, code) {
  const no = (reason) => ({ ok: false, reason }), s = game.state, text = String(code ?? '').replace(/\s+/g, '');
  const m = text.match(/^TVG1\.([\w-]{8,1200})$/);
  if (!m) return no(/^TVG[2-9]/.test(text) ? 'This greeting is from a newer version' : 'Part of the greeting is missing');
  let a; try { a = fromText(m[1]); } catch { return no('Part of the greeting is missing'); }
  if (!Array.isArray(a) || a.length < 7) return no('Part of the greeting is missing');
  const [seed, p, x, z, line, name, look, notes] = a, tune = Array.isArray(notes) && notes.length <= 60 ? notes.flatMap((g, k) => (k % 2 ? [] : [[g, notes[k + 1]]])) : [];
  if (seed !== s.seed) return no('That greeting was left in another valley');
  const stone = stoneFrom({ p, x, z, line, name, look: Object.fromEntries(LOOK_KEYS.map((k, i) => [k, Array.isArray(look) ? look[i] : undefined])), day: s.time.day, tune });
  if (!stone) return no('Part of the greeting is missing');
  if (stone.p !== (s.place ?? 'vale')) return no(`It was left in ${PLACE_BY_ID[stone.p].name.replace(/^The /, 'the ')}. Open it there`);
  if (s.greetings.some((c) => c.p === stone.p && c.name === stone.name && c.line === stone.line)) return no('You have that greeting already');
  if (s.greetings.length >= MAX_STONES) return no(`There is room for ${MAX_STONES} stones · let one go first`);
  const at = restingPlace(game, x, z);
  if (!at) return no('There is no open ground where they stood');
  [stone.x, stone.z] = at;
  s.greetings.push(stone); if (stone.tune) keepTune(s, stone.name, stone.tune); game.emit('greetings', { stone });
  return { ok: true, stone };
}
// Something was built or planted on a stone: it is set beside it.
export function clearStones(game) {
  let moved = false;
  for (const c of stonesHere(game.state)) {
    if (!game.isOccupied(c.x, c.z)) continue;
    const at = restingPlace(game, c.x, c.z);
    if (at) { [c.x, c.z] = at; moved = true; }
  }
  if (moved) game.emit('greetings', {});
}
export function letGo(game, stone) { const l = game.state.greetings, i = l.indexOf(stone); if (i >= 0) l.splice(i, 1); game.emit('greetings', {}); }
export function stonesHere(s) { return (s.greetings ?? []).filter((c) => c.p === (s.place ?? 'vale')); }
export function stoneAt(s, x, z) { return stonesHere(s).find((c) => Math.hypot(c.x + 0.5 - x, c.z + 0.5 - z) < 0.6) ?? null; }
