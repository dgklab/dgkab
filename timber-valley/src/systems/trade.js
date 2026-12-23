// The trade: which of the two ways one has taken, how far along it one is, and
// the coins that come of it. Coins come only from the trade and are asked for
// only by the trade; nothing that was free before has a price. Pure: no DOM.
import { WAYS, WAY_IDS, RANKS, CUSTOMERS } from '../data/trade.js';
import { addItem, removeItems, count, addXp, checkUnlocks } from './progress.js';
import { freshTimber, readTimber, updateTimber, timberCount } from './producer.js';
import { readGreat } from './great.js';
import { freshCraft, readCraft, craftCount } from './artisan.js';

export const BOTH_FROM = 4; // the step from which one may take up the other way as well
export const tradeOf = (s) => (s.trade ??= { offered: false, way: null, both: false, rank: { timber: 0, artisan: 0 }, was: 0, timber: freshTimber(), craft: freshCraft() });
export const inTrade = (s, way) => !!s.trade?.way && (s.trade.way === way || s.trade.both);
export const rankOf = (s, way) => (inTrade(s, way) ? s.trade.rank[way] : -1);
// Reached before is reached: what one has built stays known after a change.
export const reached = (s, way, n) => !!s.trade && (s.trade.taken?.[way] ?? false) && s.trade.rank[way] >= n;
export const coins = (s) => count(s, 'coin');
export const pay = (game, n) => { if (coins(game.state) < n) return false; if (n) removeItems(game, { coin: n }); return true; };
export const earn = (game, n, way) => { const t = tradeOf(game.state); t.was += n; addItem(game, 'coin', n); game.emit('earned', { n, way }); };

// The two letters come once one can saw and make things, and in a quiet moment.
export const readyForOffer = (s) => !tradeOf(s).offered && s.place === 'vale' && s.buildings.some((b) => b.type === 'sawmill') && s.buildings.some((b) => b.type === 'carpentry');
export function offer(game) { const s = game.state; if (!readyForOffer(s)) return false; tradeOf(s).offered = true; game.emit('offer', {}); return true; }

export function choose(game, way) {
  const s = game.state, t = tradeOf(s); if (!WAYS[way] || !t.offered || (t.way === way && !t.both)) return false;
  const first = !t.taken?.[way]; t.way = way; t.both = false; t.taken = { ...t.taken, [way]: true };
  checkUnlocks(game); game.emit('way', { way, first }); checkRank(game); return true;
}
export const other = (way) => WAY_IDS.find((w) => w !== way);
export const canBoth = (s) => { const t = tradeOf(s); return !!t.way && !t.both && t.rank[t.way] >= BOTH_FROM; };
// Both at once: a decision, not the best of everything. Each half is smaller:
// one customer and two visitors fewer at a time (producer.js, artisan.js).
export function takeBoth(game) {
  const s = game.state, t = tradeOf(s); if (!canBoth(s)) return false;
  t.both = true; t.taken = { ...t.taken, [other(t.way)]: true }; checkUnlocks(game); game.emit('way', { way: other(t.way), both: true, first: false }); return true;
}
export function justOne(game, way) { const t = tradeOf(game.state); if (!t.both) return false; t.both = false; t.way = way; game.emit('way', { way, first: false }); return true; }

const counted = (s, way, what) => (way === 'timber' ? timberCount(s, what) : craftCount(s, what));
export function nextRank(s, way) {
  const t = tradeOf(s), n = t.rank[way] + 1, r = RANKS[way][n]; if (!r) return null;
  const ask = r.ask.map(([what, of, words]) => ({ words, n: Math.min(of, counted(s, way, what)), of }));
  return { n, name: r.name, gives: r.gives, ask, ready: ask.every((a) => a.n >= a.of) };
}
export function checkRank(game) {
  const s = game.state, t = tradeOf(s); if (!t.way) return null;
  for (const way of WAY_IDS) {
    if (!inTrade(s, way)) continue; const r = nextRank(s, way); if (!r?.ready) continue;
    t.rank[way] = r.n; addXp(game, way === 'timber' ? 'forestry' : 'carpentry', 30); checkUnlocks(game); game.emit('rank', { way, n: r.n, rank: r }); return r;
  }
  return null;
}
export function updateTrade(game, dt) {
  const s = game.state; if (!s.trade?.way || game.guest) return;
  if (inTrade(s, 'timber') || s.trade.timber.trips.length || s.trade.timber.racks.length) updateTimber(game, dt);
}

export function readTrade(o) {
  const t = o && typeof o === 'object' ? o : {}, way = WAYS[t.way] ? t.way : null, taken = Object.fromEntries(WAY_IDS.filter((w) => t.taken?.[w] || w === way).map((w) => [w, true]));
  const rank = (w) => Math.max(0, Math.min(RANKS[w].length - 1, Math.floor(t.rank?.[w]) || 0));
  return { offered: !!t.offered || !!way, way, both: !!t.both && !!way, taken, rank: { timber: rank('timber'), artisan: rank('artisan') }, was: Math.max(0, +t.was || 0), timber: readTimber(t.timber), craft: readCraft(t.craft), great: readGreat(t.great) };
}
export { CUSTOMERS };
