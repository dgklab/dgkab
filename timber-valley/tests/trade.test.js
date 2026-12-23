import test from 'node:test';
import assert from 'node:assert/strict';
import { newGame } from './helpers.js';
import * as tr from '../src/systems/trade.js';
import * as pr from '../src/systems/producer.js';
import * as ar from '../src/systems/artisan.js';
import { CUSTOMERS, GOODS, RANKS, TERMS, WAYS } from '../src/data/trade.js';
import { FAIRS, FINISHES, FORMS, GUESTS, TOUCHES, TURNS } from '../src/data/artisan.js';
import { WOOD, TRAITS, VOICES, OPPOSITE } from '../src/data/wood.js';
import { SPECIES } from '../src/data/species.js';
import { TRADE_LOOK } from '../src/data/tradeFolk.js';
import { BUILDINGS, BUILDING_BY_ID } from '../src/data/buildings.js';
import { addItem, isKnown } from '../src/systems/progress.js';
import { serialize, deserialize } from '../src/core/state.js';

const ready = (way) => { const g = newGame(7), s = g.state; s.trade.offered = true; for (const sp of ['pine', 'birch', 'oak', 'cedar']) for (const k of ['log', 'plank', 'beam']) s.seen[`${sp}_${k}`] = true; s.buildings.push({ id: 9001, type: 'sawmill', x: 1, z: 1, rot: 0 }); if (way) tr.choose(g, way); return g; };
const pass = (g, sec) => { for (let i = 0; i < sec; i++) tr.updateTrade(g, 1); };

test('the data holds together: every wood, customer, visitor and step', () => {
  for (const sp of SPECIES.filter((q) => q.inSlice)) for (const t of Object.keys(TRAITS)) assert.ok(WOOD[sp.id][t] >= 1 && WOOD[sp.id][t] <= 5, sp.id);
  for (const [id, c] of Object.entries(CUSTOMERS)) { assert.ok(TRADE_LOOK[id], id); for (const a of c.asks) { assert.ok(GOODS[a[0]] && TRAITS[a[3]] && a[1] <= a[2]); assert.ok(['pine', 'birch', 'oak', 'cedar', ...(id === 'halden' ? ['cherry'] : [])].some((sp) => pr.traitOf(`${sp}:${a[0]}`, a[3]) >= a[4]), `${id} asks for something one can have at home: ${a}`); } }
  for (const g of GUESTS) { assert.ok(TRADE_LOOK[g.id] && g.likes.every((v) => VOICES.includes(v))); assert.ok(OPPOSITE[g.likes[0]] !== g.likes[1]); }
  for (const list of [Object.values(FINISHES), Object.values(TOUCHES), Object.values(WOOD), TURNS.flatMap((t) => t.ways.map((w) => ({ voice: w[1] })))]) for (const q of list) assert.ok(q.voice.every((v) => VOICES.includes(v)));
  for (const way of Object.keys(WAYS)) assert.equal(RANKS[way].length, 6); assert.ok(BUILDINGS.filter((b) => b.category === 'trade').every((b) => b.cost.coin > 0 && b.unlock.trade));
  assert.ok(BUILDINGS.filter((b) => b.category !== 'trade').every((b) => !b.cost?.coin), 'nothing else in the valley has a price');
});
test('everybody at the markets can be made happy with woods from home', () => {
  for (const g of GUESTS) { let best = 0; for (const form of Object.keys(FORMS)) for (const wood of ['pine', 'birch', 'oak', 'cedar']) for (const finish of ['bare', 'wax', 'smoked', 'varnish']) for (const touch of ['plain', 'bark', 'carved']) for (const t of TURNS) for (const i of [0, 1]) best = Math.max(best, ar.feels(g, { form, wood, finish, touch, turn: [t.id, i], q: 3 })); assert.equal(best, 2, g.name); }
});
test('the letters come once one can saw and make, can be put off, and nothing is taken when one changes', () => {
  const g = newGame(7), s = g.state; assert.equal(tr.offer(g), false); s.buildings.push({ id: 9001, type: 'sawmill', x: 1, z: 1, rot: 0 }, { id: 9002, type: 'carpentry', x: 5, z: 1, rot: 0 }); assert.equal(tr.offer(g), true); assert.equal(s.trade.way, null); assert.equal(tr.offer(g), false, 'once');
  assert.ok(!isKnown(s, BUILDING_BY_ID.storage_yard)); tr.choose(g, 'timber'); s.trade.rank.timber = 2; addItem(g, 'coin', 50); tr.choose(g, 'artisan'); assert.ok(isKnown(s, BUILDING_BY_ID.storage_yard) && isKnown(s, BUILDING_BY_ID.drying_shed)); assert.equal(tr.coins(s), 50); assert.equal(s.trade.rank.timber, 2);
  tr.choose(g, 'timber'); assert.equal(s.trade.rank.timber, 2); assert.equal(tr.canBoth(s), false); s.trade.rank.timber = 4; assert.ok(tr.takeBoth(g)); assert.ok(tr.inTrade(s, 'artisan')); assert.equal(pr.offersAt(s), 2);
});
test('an order from the first letter to coins and trust, with the right wood only', () => {
  const g = ready('timber'), s = g.state, t = s.trade.timber; pass(g, 1); assert.ok(t.offers.length >= 2); const o = t.offers[0]; assert.equal(pr.accept(g, o.id, 'firm'), null, 'not before they know you');
  const order = pr.accept(g, o.id), item = GOODS[o.kind].item; addItem(g, `oak_${item}`, 30); addItem(g, `cedar_${item}`, 30); assert.ok(pr.bagFor(s, order)); pr.toYard(g, `oak:${o.kind}`, 12); const fit = pr.suits(s, order); assert.ok(fit.every((q) => pr.traitOf(q.key, order.trait) >= order.min));
  if (!fit.length) pr.toYard(g, pr.bagFor(s, order).key, 12);
  const key = pr.suits(s, order)[0].key; let left = order.left, trips = 0;
  while (left > 0 && trips++ < 8) { const fetch = pr.bagFor(s, order); if (fetch) pr.toYard(g, fetch.key, fetch.n); const r = pr.send(g, 'handcart', CUSTOMERS[o.c].road, { [order.id]: pr.suits(s, order)[0].key }); assert.ok(r.ok, r.why); assert.ok(r.space <= r.room); assert.equal(pr.send(g, 'handcart', 'road', {}).ok, false, 'it is out'); pass(g, 60); left = t.orders.find((q) => q.id === order.id)?.left ?? 0; }
  assert.ok(key); assert.equal(left, 0); assert.equal(tr.coins(s), order.pay, 'paid in full, over however many trips'); assert.ok(pr.trustOf(s, o.c) > 0); assert.equal(t.stats.ontime, 1);
});
test('late is paid the same; only the trust stays where it was', () => {
  const g = ready('timber'), s = g.state, t = s.trade.timber; pass(g, 1); const o = pr.accept(g, t.offers[0].id); s.time.day += 9; const { kind } = { kind: o.kind }; const sp = Object.keys(WOOD).find((w) => pr.traitOf(`${w}:${kind}`, o.trait) >= o.min && w === 'oak') ?? 'cedar'; t.yard[`${sp}:${kind}`] = 40;
  while (t.orders.length) { assert.ok(pr.send(g, 'handcart', CUSTOMERS[o.c].road, { [o.id]: `${sp}:${kind}` }).ok); pass(g, 60); } assert.equal(tr.coins(s), o.pay); assert.equal(t.stats.ontime, 0);
});
test('the yard has room for so much; sheds make better timber; agreements never punish', () => {
  const g = ready('timber'), s = g.state, t = s.trade.timber; addItem(g, 'pine_plank', 200); assert.equal(pr.toYard(g, 'pine:plank'), 40); assert.equal(pr.toYard(g, 'pine:plank'), 0);
  s.trade.rank.timber = 3; s.buildings.push({ id: 9005, type: 'treatment_shed', x: 9, z: 9, rot: 0 }); assert.equal(pr.startBatch(g, 'pine', 'treated').ok, false, 'no resin'); addItem(g, 'resin', 2); assert.ok(pr.startBatch(g, 'pine', 'treated').ok); pass(g, pr.BATCH_SEC + 1); assert.equal(t.yard['pine:treated'], 12); assert.equal(pr.traitOf('pine:treated', 'lasting'), 5);
  t.trust.ferry = 4; assert.ok(pr.agree(g, 'ferry', 'pine:treated')); const n = tr.coins(s); s.time.day++; pass(g, 1); assert.ok(tr.coins(s) > n); assert.ok(!t.yard['pine:treated']); s.time.day++; pass(g, 1); assert.equal(t.trust.ferry, 4); assert.equal(t.standing.length, 1);
});
test('a piece says what its wood, surface, touch and turn say, and a day at the market', () => {
  const g = ready('artisan'), s = g.state, c = s.trade.craft; assert.deepEqual(ar.voiceOf({ form: 'spoon', wood: 'pine', finish: 'wax', touch: 'plain' }).map((q) => q.v), ['warm', 'quiet', 'rustic']);
  for (const k of ['pine_plank', 'birch_plank', 'resin']) addItem(g, k, 12); for (const wood of ['pine', 'birch', 'pine', 'birch']) assert.ok(ar.make(g, { form: 'horse', wood, finish: 'bare', touch: 'plain', way: 0 }).ok); assert.equal(ar.make(g, { form: 'cabinet', wood: 'pine', finish: 'bare', touch: 'plain', way: 0 }).ok, false);
  const d = new ar.FairDay(g, 'farm', c.pieces.map((p) => p.id)); assert.ok(ar.fairsNow(s)[0].been); let guard = 0;
  while (!d.over && guard++ < 30) { const r = d.show(d.table[0].id); if (!r || (r.feel === 0 && r.last)) { d.next(); continue; } if (r.feel) { assert.equal(d.sell('kind').ok, true); } }
  assert.equal(c.pieces.length + d.sold.length, 4); assert.equal(tr.coins(s), d.coins); assert.equal(c.sold, d.sold.length); s.time.day++; assert.ok(!ar.fairsNow(s)[0].been); assert.equal(Object.values(FAIRS).filter((f) => f.season !== null).length, 4);
});
test('somebody who came back asks for something of their own', () => {
  const g = ready('artisan'), s = g.state, c = s.trade.craft; c.folk.mira = { glad: 2, met: 2, back: true }; c.asks.push({ g: 'mira', form: 'box', likes: ['quiet', 'warm'], text: 3 }); c.pieces.push({ id: 90, form: 'box', wood: 'pine', finish: 'wax', touch: 'plain', q: 4, grade: 0, turn: null }, { id: 91, form: 'spoon', wood: 'pine', finish: 'wax', touch: 'plain', q: 4, grade: 0, turn: null });
  assert.equal(ar.give(g, 'mira', 91), null); assert.equal(ar.give(g, 'mira', 90).right, 2); assert.equal(c.asks.length, 0); assert.equal(ar.craftCount(s, 'made'), 1);
});
test('the trade is kept in the save, and an older or broken save is no trouble', () => {
  const g = ready('timber'), s = g.state; pass(g, 1); pr.accept(g, s.trade.timber.offers[0].id); s.trade.craft.pieces.push({ id: 3, form: 'bowl', wood: 'oak', finish: 'wax', touch: 'plain', q: 3, grade: 1, turn: ['knot', 1] });
  const plain = (o) => JSON.parse(JSON.stringify(o)), back = deserialize(serialize(s)); assert.deepEqual(plain(back.trade.timber.orders), plain(s.trade.timber.orders)); assert.equal(back.trade.way, 'timber'); assert.equal(back.trade.craft.pieces.length, 1);
  const old = JSON.parse(serialize(s)); delete old.trade; assert.equal(deserialize(JSON.stringify(old)).trade.way, null); old.trade = { way: 'x', rank: { timber: 99 }, timber: { yard: { 'x:y': 3 }, orders: [null, {}], trust: 4 }, craft: { pieces: [{ id: 1 }], folk: { x: 1 } } }; const odd = deserialize(JSON.stringify(old)).trade; assert.equal(odd.way, null); assert.deepEqual(odd.timber.yard, {}); assert.deepEqual(odd.craft.pieces, []);
});
