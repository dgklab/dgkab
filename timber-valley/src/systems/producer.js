// The timber producer: a yard with room for so much, sheds that make better
// timber of it, customers with a use in mind, and roads. The choices are which
// wood, how much, on what terms, and what goes on the same cart. Nothing is
// lost by being slow: a late order is paid like any other, it only makes
// nobody trust you more. Pure: no DOM.
import { CUSTOMERS, GOODS, CARTS, RARE, ROADS, TERMS } from '../data/trade.js';
import { WOOD } from '../data/wood.js';
import { SPECIES_BY_ID } from '../data/species.js';
import { mulberry32, hashString } from '../core/rng.js';
import { count, removeItems, addItem } from './progress.js';
import { earn, inTrade, pay, tradeOf } from './trade.js';

export const freshTimber = () => ({ yard: {}, offers: [], orders: [], racks: [], trips: [], carts: { handcart: true }, trust: {}, done: {}, standing: [], seq: 0, day: null, stats: { loads: 0, units: 0, ontime: 0, roads: {}, kinds: {} } });
const T = (s) => tradeOf(s).timber, rank = (s) => tradeOf(s).rank.timber;
const today = (s) => s.time.day;
const built = (s, type) => [...s.buildings, ...Object.values(s.elsewhere ?? {}).flatMap((p) => p.buildings ?? [])].filter((b) => b.type === type);
export const hasShed = (s, type) => built(s, type).length > 0;
export const shedLevel = (s, type) => level(s, type);
const level = (s, type) => Math.max(0, ...built(s, type).map((b) => 1 + (b.up || 0)));

// ---------- What a wood can do, once it has been through the sheds
export const keyOf = (sp, kind) => `${sp}:${kind}`;
export const split = (key) => { const [sp, kind] = key.split(':'); return { sp, kind }; };
export const traitOf = (key, trait) => { const { sp, kind } = split(key); return Math.min(5, (WOOD[sp]?.[trait] ?? 1) + (GOODS[kind].plus?.[trait] ?? 0)); };
export const priceOf = (key) => { const { sp, kind } = split(key); return GOODS[kind].price * (RARE[SPECIES_BY_ID[sp].rarity] ?? 1); };

// ---------- The yard
export const roomIn = (s) => 40 + level(s, 'storage_yard') * 60 + level(s, 'warehouse') * 120;
export const filled = (s) => Object.entries(T(s).yard).reduce((a, [k, n]) => a + n * GOODS[split(k).kind].space, 0);
const free = (s) => Math.max(0, roomIn(s) - filled(s));
const put = (s, key, n) => { const y = T(s).yard; y[key] = (y[key] || 0) + n; if (y[key] <= 0) delete y[key]; };
export const bagStock = (s) => ['log', 'plank', 'beam'].flatMap((kind) => Object.keys(WOOD).map((sp) => ({ key: keyOf(sp, kind), item: `${sp}_${kind}`, n: count(s, `${sp}_${kind}`) }))).filter((q) => q.n > 0);
export function toYard(game, key, want = Infinity) {
  const s = game.state, { sp, kind } = split(key); if (!GOODS[kind]?.item || !WOOD[sp]) return 0;
  const n = Math.min(want, count(s, `${sp}_${kind}`), Math.floor(free(s) / GOODS[kind].space)); if (n <= 0) return 0;
  removeItems(game, { [`${sp}_${kind}`]: n }); put(s, key, n); game.emit('yard', { key, n }); return n;
}
// What there is in the bag for an order that the yard does not have.
export function bagFor(s, o) {
  const lacks = o.left - suits(s, o).reduce((a, q) => a + q.n, 0) - T(s).trips.reduce((a, q) => a + q.goods.reduce((b, g) => b + (g.o === o.id ? g.n : 0), 0), 0); if (lacks <= 0) return null;
  const q = bagStock(s).filter((b) => split(b.key).kind === o.kind && traitOf(b.key, o.trait) >= o.min).sort((a, b) => Math.min(b.n, lacks) - Math.min(a.n, lacks) || priceOf(a.key) - priceOf(b.key))[0]; return q ? { key: q.key, n: Math.min(q.n, lacks) } : null;
}
export function fromYard(game, key, want = Infinity) {
  const s = game.state, { sp, kind } = split(key), n = Math.min(want, T(s).yard[key] || 0); if (n <= 0 || !GOODS[kind].item) return 0;
  put(s, key, -n); addItem(game, `${sp}_${kind}`, n); game.emit('yard', { key, n: -n }); return n;
}

// ---------- The sheds. A rack holds one batch, and there are only so many:
// what to put in them is the plan for the days ahead.
export const RACK = 12, BATCH_SEC = 150;
export const racksIn = (s, shed) => level(s, shed) * (shed === 'warehouse' ? 1 : 2);
const used = (s, shed) => T(s).racks.filter((r) => GOODS[r.kind].shed === shed).length;
export const makeable = (s) => Object.keys(GOODS).filter((k) => GOODS[k].from && hasShed(s, GOODS[k].shed));
export function canBatch(s, sp, kind) {
  const g = GOODS[kind]; if (!g?.from) return { ok: false, why: 'Not something one makes in a shed' };
  if (!hasShed(s, g.shed)) return { ok: false, why: 'There is no shed for it yet' };
  if (used(s, g.shed) >= racksIn(s, g.shed)) return { ok: false, why: 'All the racks are in use' };
  const have = T(s).yard[keyOf(sp, g.from)] || 0, per = g.per ?? 1, res = g.extra?.resin ? count(s, 'resin') * 6 : Infinity, out = Math.min(Math.floor(have / per), g.per ? 3 : RACK, res);
  return out > 0 ? { ok: true, n: out } : { ok: false, why: have < per ? `No ${SPECIES_BY_ID[sp].short.toLowerCase()} ${GOODS[g.from].name} in the yard` : 'It takes resin, one for every six' };
}
export function startBatch(game, sp, kind, again = false) {
  const s = game.state, c = canBatch(s, sp, kind); if (!c.ok) return c;
  const g = GOODS[kind]; put(s, keyOf(sp, g.from), -c.n * (g.per ?? 1)); if (g.extra) removeItems(game, { resin: Math.ceil(c.n / 6) });
  T(s).racks.push({ id: ++T(s).seq, sp, kind, n: c.n, left: BATCH_SEC, again }); game.emit('batch', { sp, kind, n: c.n }); return c;
}
export function keepGoing(game, id) { const r = T(game.state).racks.find((q) => q.id === id); if (r) r.again = !r.again; return r?.again; }

// ---------- Customers and what they write
export const customersNow = (s) => Object.keys(CUSTOMERS).filter((c) => CUSTOMERS[c].rank <= rank(s));
export const trustOf = (s, c) => Math.min(5, T(s).trust[c] || 0);
const trustStep = (s, c) => { const t = T(s).trust[c] || 0; return t; };
export const offersAt = (s) => (tradeOf(s).both ? 2 : 3);
// Is there any way at all to make this now, from woods one has met?
const possible = (s, [kind, , , trait, min]) => rank(s) >= (GOODS[kind].rank ?? 0) && (!GOODS[kind].shed || hasShed(s, GOODS[kind].shed)) && Object.keys(WOOD).some((sp) => s.seen[`${sp}_log`] && (GOODS[kind].item !== 'beam' || s.seen[`${sp}_beam`] || !['birch', 'silverwood', 'willow'].includes(sp)) && traitOf(keyOf(sp, kind), trait) >= min);
export function fillOffers(game) {
  const s = game.state, t = T(s); if (!inTrade(s, 'timber')) return;
  for (let guard = 0; t.offers.length < offersAt(s) && guard < 12; guard++) {
    const r = mulberry32(hashString(`${s.seed}:order:${++t.seq}`)), busy = new Set([...t.offers, ...t.orders].map((o) => o.c));
    const list = customersNow(s).filter((c) => !busy.has(c) && c !== t.last && CUSTOMERS[c].asks.some((a) => possible(s, a))); if (!list.length) { if (t.last) { t.last = null; continue; } return; }
    const c = r.pick(list), a = r.pick(CUSTOMERS[c].asks.filter((q) => possible(s, q))), grow = 1 + trustOf(s, c) * 0.12;
    const n = Math.round(r.int(a[1], a[2]) * grow); if (a[0] === 'frame' && n < 1) continue;
    t.offers.push({ id: t.seq, c, kind: a[0], n, trait: a[3], min: a[4], text: CUSTOMERS[c].asks.indexOf(a), days: 2 + Math.ceil(n * GOODS[a[0]].space / 24) }); game.emit('order', { c });
  }
}
export const wordsOf = (o) => CUSTOMERS[o.c].asks[o.text]?.[5] ?? '';
const each = (o, terms) => { const woods = Object.keys(WOOD).filter((sp) => traitOf(keyOf(sp, o.kind), o.trait) >= o.min && SPECIES_BY_ID[sp].rarity !== 'rare'); const base = Math.min(...(woods.length ? woods : ['silverwood']).map((sp) => priceOf(keyOf(sp, o.kind)))); return base * (1 + (o.min - 2) * 0.08) * (CUSTOMERS[o.c].bulk ?? 1) * TERMS[terms].pay; };
export const offerPay = (o, terms = 'asked') => Math.max(1, Math.round(each(o, terms) * o.n * (TERMS[terms].times ?? 1)));
export const willing = (s, o, terms) => trustOf(s, o.c) >= (TERMS[terms].need ?? 0);
export function accept(game, id, terms = 'asked') {
  const s = game.state, t = T(s), o = t.offers.find((q) => q.id === id); if (!o || !TERMS[terms] || !willing(s, o, terms)) return null;
  const n = o.n * (TERMS[terms].times ?? 1), order = { ...o, n, left: n, terms, pay: offerPay(o, terms), by: today(s) + o.days, best: 0 };
  t.offers = t.offers.filter((q) => q !== o); t.orders.push(order); game.emit('order', { c: o.c, taken: true }); fillOffers(game); return order;
}
// Turned down in a friendly way. They write again another time.
export function decline(game, id) { const t = T(game.state), o = t.offers.find((q) => q.id === id); if (!o) return false; t.offers = t.offers.filter((q) => q !== o); t.last = o.c; fillOffers(game); return true; }
export function handBack(game, id) { const t = T(game.state), o = t.orders.find((q) => q.id === id); if (!o || o.left < o.n || t.trips.some((q) => q.goods.some((g) => g.o === id))) return false; t.orders = t.orders.filter((q) => q !== o); t.last = o.c; fillOffers(game); return true; }

// ---------- Loading. Which wood goes to whom, and who shares a cart.
export const suits = (s, o) => Object.entries(T(s).yard).filter(([k]) => split(k).kind === o.kind && traitOf(k, o.trait) >= o.min).map(([key, n]) => ({ key, n, over: traitOf(key, o.trait) - o.min, cares: traitOf(key, CUSTOMERS[o.c].cares) >= 4 })).sort((a, b) => priceOf(a.key) - priceOf(b.key));
// Why not, for each wood of the right kind that is there but will not do.
export const wontDo = (s, o) => Object.keys(T(s).yard).filter((k) => split(k).kind === o.kind && traitOf(k, o.trait) < o.min);
export const cartsHere = (s) => Object.keys(CARTS).filter((c) => T(s).carts[c]).map((id) => ({ id, ...CARTS[id], out: T(s).trips.find((q) => q.cart === id) ?? null }));
const quick = (s) => 1 - 0.2 * level(s, 'loading_station');
export const roomOn = (s, cart) => CARTS[cart].room + level(s, 'loading_station') * 6;
// What would go: { goods: [{ o, key, n, space }], space, room }. `picks` is
// { orderId: key }; what does not fit stays, and goes with the next cart.
export function plan(s, cart, road, picks) {
  const goods = [], room = roomOn(s, cart), stock = { ...T(s).yard }; let space = 0;
  for (const o of T(s).orders) {
    const key = picks[o.id]; if (!key || CUSTOMERS[o.c].road !== road || !suits(s, o).some((q) => q.key === key)) continue;
    const per = GOODS[o.kind].space, on = T(s).trips.reduce((a, q) => a + q.goods.reduce((b, g) => b + (g.o === o.id ? g.n : 0), 0), 0), n = Math.min(o.left - on, stock[key] || 0, Math.floor((room - space) / per)); if (n <= 0) continue;
    goods.push({ o: o.id, key, n, space: n * per }); stock[key] -= n; space += n * per;
  }
  return { goods, space, room, hire: CARTS[cart].hire, sec: Math.round(CARTS[cart].sec * quick(s)) };
}
export function send(game, cart, road, picks) {
  const s = game.state, t = T(s), c = cartsHere(s).find((q) => q.id === cart); if (!c || c.out || !c.roads.includes(road) || ROADS[road].rank > rank(s)) return { ok: false, why: 'That cart cannot go there now' };
  const p = plan(s, cart, road, picks); if (!p.goods.length) return { ok: false, why: 'Nothing to load yet' };
  if (!pay(game, p.hire)) return { ok: false, why: 'Not enough coins for the hire. The handcart is free' };
  for (const g of p.goods) put(s, g.key, -g.n);
  t.trips.push({ id: ++t.seq, cart, road, left: p.sec, sec: p.sec, goods: p.goods.map(({ o, key, n }) => ({ o, key, n })) }); game.emit('sent', { cart, road, ...p }); return { ok: true, ...p };
}
function arrive(game, trip) {
  const s = game.state, t = T(s), done = []; let sum = 0;
  t.stats.loads++; t.stats.roads[trip.road] = true;
  for (const g of trip.goods) {
    const o = t.orders.find((q) => q.id === g.o); if (!o) continue;
    const { kind } = split(g.key); o.left -= g.n; t.stats.units += g.n; t.stats.kinds[kind] = (t.stats.kinds[kind] || 0) + g.n; o.best = Math.max(o.best, traitOf(g.key, CUSTOMERS[o.c].cares) >= 4 ? 1 : 0);
    const part = Math.round(o.pay * g.n / o.n); o.paid = (o.paid || 0) + part; sum += part;
    if (o.left > 0) continue;
    sum += o.pay - o.paid; const ontime = today(s) <= o.by, up = (ontime ? TERMS[o.terms].trust : 0) + o.best * 0.5; if (ontime) t.stats.ontime++;
    t.trust[o.c] = Math.min(5, trustStep(s, o.c) + up * 0.35); t.done[o.c] = (t.done[o.c] || 0) + 1; t.orders = t.orders.filter((q) => q !== o); t.last = null;
    done.push({ c: o.c, ontime, pleased: !!o.best, trust: trustOf(s, o.c) });
  }
  if (sum) earn(game, sum, 'timber'); game.emit('delivered', { trip, coins: sum, done }); fillOffers(game);
}
export function buyCart(game, id) { const s = game.state, c = CARTS[id]; if (!c || T(s).carts[id] || rank(s) < c.rank || !pay(game, c.cost)) return false; T(s).carts[id] = true; game.emit('cart', { id }); return true; }

// ---------- Standing agreements: they fetch it themselves every morning. When
// there is not enough they take what they need elsewhere, that day.
export const agreementsAt = (s) => (rank(s) >= 3 ? (rank(s) >= 4 ? 4 : 2) - (tradeOf(s).both ? 1 : 0) : 0);
export const mayAgree = (s) => customersNow(s).filter((c) => trustOf(s, c) >= 3 && !T(s).standing.some((q) => q.c === c));
export function agree(game, c, key) {
  const s = game.state, t = T(s), { kind } = split(key); if (!mayAgree(s).includes(c) || t.standing.length >= agreementsAt(s) || !CUSTOMERS[c].asks.some((a) => a[0] === kind && traitOf(key, a[3]) >= a[4])) return false;
  t.standing.push({ c, key, n: Math.max(1, Math.round(12 / GOODS[kind].space)), got: 0 }); game.emit('agreed', { c, key }); return true;
}
export const canAgreeOn = (s, c) => Object.keys(T(s).yard).filter((k) => CUSTOMERS[c].asks.some((a) => a[0] === split(k).kind && traitOf(k, a[3]) >= a[4]));
export function endAgreement(game, c) { const t = T(game.state); t.standing = t.standing.filter((q) => q.c !== c); game.emit('agreed', { c, ended: true }); }
// People who thin the stands: a few trunks each morning from every grown tree
// that is still standing. A forest left to grow is worth something every day.
export const crewLogs = (s) => (rank(s) >= 2 ? Math.min(12, Math.floor(s.trees.filter((t) => t.stage >= 3).length / 60)) : 0);
function morning(game) {
  const s = game.state, t = T(s); let sum = 0; const went = [];
  for (const q of t.standing) { if ((t.yard[q.key] || 0) < q.n) continue; put(s, q.key, -q.n); q.got++; sum += Math.round(priceOf(q.key) * q.n * 1.1); went.push(q.c); const { kind } = split(q.key); t.stats.units += q.n; t.stats.kinds[kind] = (t.stats.kinds[kind] || 0) + q.n; }
  if (sum) earn(game, sum, 'timber');
  const trees = {}; for (const q of s.trees) if (q.stage >= 3 && SPECIES_BY_ID[q.sp]?.rarity !== 'rare') trees[q.sp] = (trees[q.sp] || 0) + 1;
  const sp = Object.keys(trees).sort((a, b) => trees[b] - trees[a])[0], n = sp ? Math.min(crewLogs(s), Math.floor(free(s) / GOODS.log.space)) : 0; if (n) put(s, keyOf(sp, 'log'), n);
  if (sum || n) game.emit('tradeMorning', { coins: sum, went, sp, logs: n });
}
// The saw takes trunks from the yard too, when the sawmill stands.
export function sawInYard(game, sp, kind = 'plank') {
  const s = game.state, have = T(s).yard[keyOf(sp, 'log')] || 0; if (!hasShed(s, 'sawmill') || have < (kind === 'beam' ? 2 : 1)) return 0;
  const logs = kind === 'beam' ? Math.min(12, have - (have % 2)) : Math.min(12, have), out = kind === 'beam' ? logs / 2 : logs * 4;
  put(s, keyOf(sp, 'log'), -logs); const n = Math.min(out, Math.floor(free(s) / GOODS[kind].space)); put(s, keyOf(sp, kind), n); game.emit('yard', { key: keyOf(sp, kind), n, sawn: true }); return n;
}

export function updateTimber(game, dt) {
  const s = game.state, t = T(s);
  if (t.day === null) t.day = today(s);
  for (let i = 0; t.day < today(s) && i < 5; i++) { t.day++; if (inTrade(s, 'timber')) morning(game); } t.day = today(s);
  for (const r of [...t.racks]) {
    r.left -= dt; if (r.left > 0) continue;
    t.racks = t.racks.filter((q) => q !== r); put(s, keyOf(r.sp, r.kind), r.n); game.emit('batchDone', { sp: r.sp, kind: r.kind, n: r.n });
    if (r.again) startBatch(game, r.sp, r.kind, true);
  }
  for (const q of [...t.trips]) { q.left -= dt; if (q.left <= 0) { t.trips = t.trips.filter((x) => x !== q); arrive(game, q); } }
  if (t.offers.length < offersAt(s)) fillOffers(game);
}

export function timberCount(s, what) {
  const t = T(s), trusts = Object.keys(CUSTOMERS).map((c) => trustOf(s, c));
  return { loads: t.stats.loads, units: t.stats.units, ontime: t.stats.ontime, yard: hasShed(s, 'storage_yard') ? 1 : 0, kinds: Object.keys(t.stats.kinds).length, roads: Object.keys(t.stats.roads).length, trusted: trusts.filter((n) => n >= 2).length, friends: trusts.filter((n) => n >= 4.5).length, standing: t.standing.length }[what] ?? 0;
}

export function readTimber(o) {
  const t = o && typeof o === 'object' ? o : {}, f = freshTimber(), num = (v) => Math.max(0, Math.floor(+v) || 0), good = (k) => typeof k === 'string' && !!WOOD[split(k).sp] && !!GOODS[split(k).kind], list = (l, ok) => (Array.isArray(l) ? l.filter((q) => q && typeof q === 'object' && ok(q)) : []);
  const order = (q) => CUSTOMERS[q.c] && GOODS[q.kind] && q.n > 0 && Number.isInteger(q.id) && WOOD.pine[q.trait] !== undefined;
  const map = (m, ok) => Object.fromEntries(Object.entries(m && typeof m === 'object' ? m : {}).filter(([k, v]) => ok(k) && +v > 0).map(([k, v]) => [k, +v]));
  return { yard: map(t.yard, good), offers: list(t.offers, order), orders: list(t.orders, (q) => order(q) && TERMS[q.terms] && q.left > 0 && q.pay > 0), racks: list(t.racks, (q) => WOOD[q.sp] && GOODS[q.kind]?.from && q.n > 0 && Number.isFinite(q.left)), trips: list(t.trips, (q) => CARTS[q.cart] && ROADS[q.road] && Number.isFinite(q.left) && Array.isArray(q.goods) && q.goods.every((g) => good(g?.key) && g.n > 0)),
    carts: { handcart: true, ...Object.fromEntries(Object.keys(CARTS).filter((c) => t.carts?.[c]).map((c) => [c, true])) }, trust: map(t.trust, (k) => CUSTOMERS[k]), done: map(t.done, (k) => CUSTOMERS[k]), standing: list(t.standing, (q) => CUSTOMERS[q.c] && good(q.key) && q.n > 0), seq: num(t.seq), day: Number.isFinite(t.day) ? t.day : null, last: CUSTOMERS[t.last] ? t.last : null,
    stats: { loads: num(t.stats?.loads), units: num(t.stats?.units), ontime: num(t.stats?.ontime), roads: Object.fromEntries(Object.keys(ROADS).filter((r) => t.stats?.roads?.[r]).map((r) => [r, true])), kinds: map(t.stats?.kinds, (k) => GOODS[k]) } };
}
