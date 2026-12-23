import test from 'node:test';
import assert from 'node:assert/strict';
import { newGame } from './helpers.js';
import * as gr from '../src/systems/great.js';
import * as tr from '../src/systems/trade.js';
import * as pr from '../src/systems/producer.js';
import * as ar from '../src/systems/artisan.js';
import { GROW, ORDERS, SHOWS } from '../src/data/great.js';
import { CUSTOMERS, GOODS } from '../src/data/trade.js';
import { FORMS } from '../src/data/artisan.js';
import { BUILDINGS } from '../src/data/buildings.js';
import { ITEM_BY_ID } from '../src/data/items.js';
import { addItem } from '../src/systems/progress.js';
import { serialize, deserialize } from '../src/core/state.js';

const start = (way, rank = 5) => { const g = newGame(7); g.state.trade.offered = true; tr.choose(g, way); g.state.trade.rank[way] = rank; return g; };

test('every building of a trade can grow twice, and what it asks for exists', () => {
  assert.deepEqual(Object.keys(GROW).sort(), BUILDINGS.filter((b) => b.category === 'trade').map((b) => b.id).sort());
  for (const [id, steps] of Object.entries(GROW)) { assert.equal(steps.length, 2, id); for (const [cost] of steps) for (const k of Object.keys(cost)) assert.ok(ITEM_BY_ID[k], `${id}: ${k}`); }
});
test('growing takes what it costs, does what it says, and stops at two', () => {
  const g = start('timber'), s = g.state; s.buildings.push({ id: 801, type: 'storage_yard', x: 3, z: 3, rot: 0 }); assert.equal(gr.grow(g, 801), false);
  addItem(g, 'pine_plank', 400); const before = pr.toYard(g, 'pine:plank', 400);
  for (const [cost] of GROW.storage_yard) for (const [k, n] of Object.entries(cost)) addItem(g, k, n);
  assert.ok(gr.grow(g, 801)); assert.ok(pr.toYard(g, 'pine:plank', 400) > 0 || before === 400, 'more room'); assert.ok(gr.grow(g, 801)); assert.equal(gr.nextStep(s.buildings.at(-1)), null); assert.equal(gr.grow(g, 801), false); assert.equal(tr.coins(s), 0);
  assert.equal(deserialize(serialize(s)).buildings.find((b) => b.id === 801).up, 2);
});
test('a great order is filled a little at a time, with timber that is good enough, and paid once', () => {
  for (const o of ORDERS) { assert.ok(CUSTOMERS[o.by], o.id); for (const [kind, , trait, min] of o.parts) assert.ok(GOODS[kind] && ['pine', 'birch', 'oak', 'cedar'].some((sp) => pr.traitOf(`${sp}:${kind}`, trait) >= min), `${o.id}: ${kind}`); }
  const g = start('timber'), s = g.state, yard = s.trade.timber.yard, o = ORDERS[0]; assert.equal(gr.giveGreat(g, o.id), 0);
  const sp = (kind, trait, min) => ['pine', 'birch', 'oak', 'cedar'].find((q) => pr.traitOf(`${q}:${kind}`, trait) >= min);
  o.parts.forEach(([kind, , trait, min]) => { yard[`${sp(kind, trait, min)}:${kind}`] = 5; }); assert.equal(gr.giveGreat(g, o.id), 5 * o.parts.length); assert.deepEqual(yard, {}); assert.equal(tr.coins(s), 0);
  assert.deepEqual(deserialize(serialize(s)).trade.great.given[o.id], o.parts.map(() => 5));
  o.parts.forEach(([kind, n, trait, min]) => { yard[`${sp(kind, trait, min)}:${kind}`] = n; }); gr.giveGreat(g, o.id); assert.equal(tr.coins(s), o.pay); assert.ok(gr.greatOf(s).done[o.id]); assert.equal(gr.giveGreat(g, o.id), 0); assert.ok(Object.values(yard).every((n) => n === 5), 'takes no more than it needs');
});
test('every exhibition can be filled with woods from home, and keeps its pieces', () => {
  const woods = ['pine', 'birch', 'oak', 'cedar'], all = [];
  for (const form of Object.keys(FORMS)) for (const wood of woods) for (const finish of ['bare', 'wax', 'smoked', 'varnish']) for (const touch of ['plain', 'bark', 'carved']) all.push({ form, wood, finish, touch, q: 4, grade: 0, turn: null });
  for (const show of SHOWS) {
    const g = start('artisan'), s = g.state, c = s.trade.craft, pick = [];
    for (const p of [...all, ...all].filter((q) => gr.speaks(q, show.voice))) { const needWood = show.rule === 'woods' && new Set(pick.map((q) => q.wood)).size < show.of; if (pick.length < show.n && (show.rule === 'sorts' || !pick.some((q) => q.form === p.form)) && (!show.of?.includes || show.of.includes(FORMS[p.form].sort)) && (!needWood || !pick.some((q) => q.wood === p.wood))) pick.push({ ...p, id: pick.length + 1 }); }
    assert.equal(gr.amiss(show, pick), null, `${show.id}: ${pick.length}`); c.pieces = [...pick]; assert.equal(gr.hang(g, show.id, pick.slice(1).map((p) => p.id)), false); assert.ok(gr.hang(g, show.id, pick.map((p) => p.id))); assert.equal(c.pieces.length, 0); assert.ok(tr.coins(s) > show.pay); assert.equal(deserialize(serialize(s)).trade.great.hung[show.id].length, show.n); assert.equal(gr.hang(g, show.id, pick.map((p) => p.id)), false);
  }
});
test('clothes come with the steps, stay when one changes trade, and nothing else is held back', () => {
  const g = start('timber', 2), s = g.state; assert.equal(gr.mayWear(s, 'coat', 'merchant'), false); assert.ok(gr.mayWear(s, 'coat', 'apron')); s.trade.rank.timber = 5; assert.ok(gr.mayWear(s, 'coat', 'merchant') && gr.mayWear(s, 'hatStyle', 'tall')); tr.choose(g, 'artisan'); assert.ok(gr.mayWear(s, 'hatStyle', 'tall')); assert.equal(gr.mayWear(s, 'hatStyle', 'beret'), false);
});
test('visitors come to the showroom when there is one', () => {
  const g = start('artisan', 4), s = g.state; assert.ok(!ar.fairsNow(s).some((f) => f.id === 'home')); s.buildings.push({ id: 802, type: 'showroom', x: 3, z: 3, rot: 0 }); assert.ok(ar.fairsNow(s).some((f) => f.id === 'home'));
  s.trade.craft.pieces.push({ id: 1, form: 'chair', wood: 'oak', finish: 'wax', touch: 'plain', q: 3, grade: 0, turn: null }); assert.ok(new ar.FairDay(g, 'home', [1]).guest);
});
test('a broken save of great works is no trouble', () => { for (const bad of [null, 4, { given: { school: 'x', nope: [1] }, done: { school: -1, zip: 3 }, hung: { quiet: [null, { id: 1 }] } }]) { const q = gr.readGreat(bad); assert.deepEqual(q.given, {}); assert.deepEqual(q.done, {}); assert.ok(Object.values(q.hung).every((l) => !l.length)); } });
test('after the last step a new work comes with each season, waits for ever, and can be given away', () => {
  const g = start('timber'), s = g.state, yard = s.trade.timber.yard, open = () => gr.ordersNow(s).filter((o) => o.season && !gr.greatOf(s).done[o.id]); const names = new Set();
  for (let k = 0; k < 14; k++) {
    assert.equal(open().length, 1); const o = open()[0]; names.add(o.name); if (k === 0) { s.time.day += 60; assert.equal(open()[0].id, o.id, 'it is still there'); }
    for (const [kind, n, trait, min] of o.parts) { const sp = ['pine', 'birch', 'oak', 'cedar'].find((q) => pr.traitOf(`${q}:${kind}`, trait) >= min); assert.ok(sp, `${o.name}: ${kind}`); yard[`${sp}:${kind}`] = (yard[`${sp}:${kind}`] || 0) + n; }
    const before = tr.coins(s); assert.ok(gr.giveGreat(g, o.id, k % 2 === 1)); assert.equal(tr.coins(s) - before, k % 2 ? 0 : o.pay); assert.equal(open().length, 0, 'one at a time'); s.time.day += 30;
  }
  assert.equal(names.size, 12); const back = deserialize(serialize(s)); assert.equal(Object.keys(back.trade.great.done).length, 14); assert.equal(Object.keys(back.trade.great.gifts).length, 7);
});
test('every pair of voices can be heard together, with things made at home', () => {
  const g = start('artisan'), s = g.state, c = s.trade.craft, all = [];
  for (const form of Object.keys(FORMS)) for (const wood of ['pine', 'birch', 'oak', 'cedar']) for (const finish of ['bare', 'wax', 'smoked', 'varnish', 'blue', 'pale']) for (const touch of ['plain', 'bark', 'carved']) all.push({ form, wood, finish, touch, q: 3, grade: 0, turn: null });
  for (let k = 0; k < 13; k++) { const show = gr.showsNow(s).find((o) => o.season && !gr.greatOf(s).done[o.id]), [a, b] = show.voices, list = []; for (const v of [a, b]) for (const p of all.filter((q) => gr.speaks(q, v)).slice(0, Math.ceil(show.n / 2))) if (list.length < show.n) list.push({ ...p, id: list.length + 1 }); assert.equal(gr.amiss(show, list), null, show.name); c.pieces = list; assert.ok(gr.hang(g, show.id, list.map((p) => p.id), k === 0)); s.time.day += 30; }
});
