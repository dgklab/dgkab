// Who has come to the brook today (data/gathers.js). Pure; no DOM. Nothing is
// kept but what has been met: the shape of the water, the hour and the day
// give the rest, so it is the same if you leave and come back.
import { GATHERS, AT_ONCE, QUIET_RUN, FALL, FLOWERS } from '../data/gathers.js';
import { TILE } from '../core/worldgen.js';
import { discover } from './progress.js';

// What the brook looked like when the day began: news gets about overnight.
function settled(b, day) {
  const bed = new Map([[b.spring, { outs: [], ins: [] }]]), at = (i) => { if (!bed.has(i)) bed.set(i, { outs: [], ins: [] }); return bed.get(i); };
  for (const [a, c, d] of b.links) if ((d ?? -1) < day) { at(a).outs.push(c); at(c).ins.push(a); }
  return bed;
}
// Each finds { at: tile, path: tiles } or null.
const FIND = {
  pool: ({ bed, b, lake }) => { for (const [i, q] of bed) if (i !== b.spring && !q.outs.length && !lake(i)) return { at: i }; return null; },
  fork: ({ bed, b }) => { for (const [i, q] of bed) if (q.outs.length > 1) return { at: i === b.spring ? q.outs[0] : i }; return null; },
  // Follows the water until it comes to where it has been.
  ring: ({ bed, b }) => {
    const done = new Set();
    const go = (i, way) => { const k = way.indexOf(i); if (k >= 0) return way.slice(k); if (done.has(i) || way.length > 260) return null; for (const n of bed.get(i)?.outs ?? []) { const r = go(n, [...way, i]); if (r) return r; } done.add(i); return null; };
    const path = go(b.spring, []); return path && path.length >= 4 ? { at: path[0], path } : null;
  },
  irises: ({ bed, b, lake, day }) => { const old = b.links.filter(([, i, d]) => day - (d ?? 0) >= 2 && bed.has(i) && !lake(i)); return old.length >= FLOWERS ? { at: old[old.length >> 1][1] } : null; },
  quiet: ({ bed, b, lake }) => { let run = []; for (const [i] of bed) { if (b.bells[i] !== undefined || lake(i) || i === b.spring) { run = []; continue; } run.push(i); if (run.length >= QUIET_RUN) return { at: run[run.length >> 1] }; } return null; },
  fall: ({ bed, b, height }) => {
    const all = [...bed].flatMap(([i, q]) => q.outs.map((o) => [height(i) - height(o), i, o])).sort((x, y) => y[0] - x[0])[0]; if (!all || all[0] < FALL) return null;
    const path = [all[1], all[2]], back = () => bed.get(path[0])?.ins[0], on = () => bed.get(path.at(-1))?.outs[0];
    for (let k = 0; k < 3; k++) { const i = back(); if (i === undefined || path.includes(i) || i === b.spring) break; path.unshift(i); }
    for (let k = 0; k < 2; k++) { const i = on(); if (i === undefined || path.includes(i)) break; path.push(i); }
    return { at: all[1], path };
  },
  ice: ({ bed, lake, b }) => { const all = [...bed.keys()].filter((i) => !lake(i) && i !== b.spring); return all.length > 3 ? { at: all[Math.floor(all.length / 3)] } : null; },
};
export const likes = (game, what) => {
  const s = game.state, b = s.brook, W = game.terrain.W; if (!b) return null;
  return FIND[what]({ bed: settled(b, s.time.day), b, day: s.time.day, lake: (i) => game.terrain.tiles[i] === TILE.WATER, height: (i) => game.heightAt(i % W + 0.5, Math.floor(i / W) + 0.5) });
};
const whim = (day, id) => { let h = day * 7919 + 13; for (const c of id) h = (h * 31 + c.charCodeAt(0)) >>> 0; h ^= h >>> 13; h = Math.imul(h, 0x5bd1e995) >>> 0; return (h >>> 8) % 1000; };
export const metBy = (s, id) => s.journal[`by:${id}`] !== undefined;
// Who is there now: at most two, those you have not met before the others.
export function gathering(game) {
  const s = game.state, t = s.time.t, season = game.season.id; if (!s.brook?.links.length || (s.place ?? 'vale') !== 'vale' || game.guest || game.folk?.party === 'on') return []; // a feast is too loud for them
  return GATHERS.filter((q) => q.seasons.includes(season) && t >= q.from && t <= q.to).map((q) => ({ q, spot: likes(game, q.likes) })).filter((o) => o.spot)
    .sort((a, b) => metBy(s, a.q.id) - metBy(s, b.q.id) || whim(s.time.day, a.q.id) - whim(s.time.day, b.q.id)).slice(0, AT_ONCE).map(({ q, spot }) => ({ id: q.id, ...spot }));
}
export const meet = (game, id) => { const q = GATHERS.find((o) => o.id === id); return !!q && !game.guest && discover(game, `by:${id}`, { kind: 'by', title: q.name, xp: 4 }); };
export const metAll = (s) => GATHERS.filter((q) => metBy(s, q.id));
