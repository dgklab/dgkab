// One's own trunk: a ring for each new thing one can do, see or understand
// (data/rings.js, docs/DESIGN.md, “The rings”). `state.rings` = { id: day },
// counted from 1. A ring never goes away. Pure: no DOM.
import { RINGS, RING_BY_ID } from '../data/rings.js';

const earned = (s, r) => (r.of ? !!s.goalsDone?.[r.of] : !!r.check(s));
const today = (s) => (s.time?.day || 0) + 1;
const dayOf = (s, r) => { const n = s.goalsDone?.[r.of]; return Number.isInteger(n) && n >= 1 && n <= today(s) ? n : today(s); };
// On the way in. A world from before there were rings has those it has earned at
// once and in silence, on the day it happened where that is known. In any other
// a ring that has just been earned is left to grow where one can see it.
export function readRings(o, s) {
  if (!o || typeof o !== 'object' || Array.isArray(o)) return Object.fromEntries(RINGS.filter((r) => earned(s, r)).map((r) => [r.id, dayOf(s, r)]));
  const now = today(s); return Object.fromEntries(Object.keys(o).filter((id) => Object.hasOwn(RING_BY_ID, id)).map((id) => [id, Number.isInteger(o[id]) && o[id] >= 1 && o[id] <= now ? o[id] : now]));
}
// The new ones since last time.
export function growRings(s) { const fresh = RINGS.filter((r) => !s.rings[r.id] && earned(s, r)); for (const r of fresh) s.rings[r.id] = dayOf(s, r); return fresh; }
// From the pith and out: in the order they came.
export const trunk = (s) => Object.keys(s.rings ?? {}).filter((id) => Object.hasOwn(RING_BY_ID, id)).map((id, i) => ({ ...RING_BY_ID[id], day: s.rings[id], i })).sort((a, b) => a.day - b.day || a.i - b.i);

// The cross-section as a picture. It grows with the rings, and never shows room
// for more. `at` is the ring that is lit; `close` leaves no room round it.
const TONE = ['#e9cf9c', '#dfbd84'], LINE = '#a9743f', BARK = '#5b3d28';
export function trunkSvg(n, at = -1, { size = 132, close = false } = {}) {
  const c = 66, full = 58, out = n ? Math.min(full, 15 + n * 4.2) : 9, inner = 4, even = n ? (out - inner) / n : 0, lit = at >= 0 && at < n ? Math.min(out - inner, Math.max(even, 5)) : even, step = n > 1 ? (out - inner - lit) / (n - 1) : 0; // the lit one is wide enough to see
  // A tree is never quite round, and each ring follows the one inside it.
  const loop = (r) => { const p = []; for (let i = 0; i < 28; i++) { const a = i / 28 * Math.PI * 2, w = 1 + 0.045 * Math.sin(a * 2 + 0.7) + 0.025 * Math.sin(a * 5 + 2) * Math.min(1, r / 40); p.push(`${(c + Math.cos(a) * r * w).toFixed(1)} ${(c + Math.sin(a) * r * w).toFixed(1)}`); } return `M${p.join('L')}Z`; };
  const b = Math.max(0, Math.floor(c - out * 1.07 - 6));
  let g = `<path d="${loop(out + 4)}" fill="${BARK}" stroke="${BARK}" stroke-width="2" stroke-linejoin="round"/>`;
  for (let i = n - 1; i >= 0; i--) g += `<path d="${loop(inner + step * i + (at < 0 || i >= at ? lit : step))}" fill="${i === at ? '#ffe28a' : TONE[i % 2]}" stroke="${i === at ? '#c98a1e' : LINE}" stroke-width="${i === at ? 2 : 1}"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${close ? `${b} ${b} ${132 - 2 * b} ${132 - 2 * b}` : '0 0 132 132'}" width="${size}" height="${size}" aria-hidden="true">${g}<path d="${loop(n ? inner : 9)}" fill="#c99a5c"/></svg>`;
}
