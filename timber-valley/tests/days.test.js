import test from 'node:test';
import assert from 'node:assert/strict';
import { createNewState, validate } from '../src/core/state.js';
import { Game } from '../src/core/game.js';
import { DAYS, DAY_BY_ID } from '../src/data/days.js';
import { ITEM_BY_ID } from '../src/data/items.js';
import { SETTLER_IDS } from '../src/data/settlers.js';
import { begin, couldBe, touchToday, readDays, AGAIN } from '../src/systems/days.js';
import { GOALS } from '../src/data/goals.js';
import { invite } from '../src/systems/folk.js';
import { canPlace, place } from '../src/systems/construction.js';

const SEASON = { spring: 0, summer: 3, autumn: 6, winter: 9 };
function valley(seed = 5, who = ['solve', 'raskin', 'isa']) {
  const g = new Game(createNewState({ seed }), { dayLength: 720 }), s = g.state, st = g.terrain.start; s.forester = 'Signe';
  Object.assign(s.inventory, { oak_beam: 99, cedar_shingle: 99, pine_plank: 99 });
  for (const id of who) {
    s.folk.offer = [id]; s.folk.next = null; invite(g, id); let at = null;
    for (let z = 2; z < g.terrain.H - 3; z++) for (let x = 2; x < g.terrain.W - 3; x++) { const d = Math.hypot(x - st.x, z - st.z); if ((!at || d < at[0]) && canPlace(g, `home_${id}`, x, z, 0).ok) at = [d, x, z]; }
    assert.ok(place(g, `home_${id}`, at[1], at[2], 0, 'pine').ok);
  }
  return g;
}
const start = (g, d) => { const s = g.state, f = s.folk; s.time.day = SEASON[d.seasons?.[0] ?? 'summer'] + 12 * (s.time.day >= 12 ? Math.floor(s.time.day / 12) : 0); s.time.t = 0.4; if (d.who && !f.who[d.who]) return false; f.today = { day: s.time.day, id: d.id, n: 0, got: [], done: false, at: d.kind === 'trail' ? g.folk.trail(d.spots[0].n, d.id) : [] }; g.folk.quiet = s.time.day; g.folk.layout(); return true; };
// Touch things until it is done, as a person would. Returns every line.
function live(g) {
  const lines = [];
  for (let i = 0; i < 60 && !g.state.folk.today.done; i++) {
    const f = g.state.folk, d = DAY_BY_ID[f.today.id], list = g.folk.touches.filter((t) => t.today);
    if (d.kind === 'trail' && !list.some((t) => t.end)) { const t = list.at(-1); g.state.player.x = t.x + 0.5; g.state.player.z = t.z + 0.5; g.folk.update(0.1); g.folk.layout(); continue; }
    const t = list.find((q) => q.end) ?? list.find((q) => !f.today.got.includes(q.i)), r = touchToday(g, t, 0); lines.push(r.line);
  }
  return lines;
}

test('every kind of day has what it needs, and speaks plainly', () => {
  assert.ok(DAYS.length >= 24); assert.equal(new Set(DAYS.map((d) => d.id)).size, DAYS.length);
  for (const d of DAYS) {
    assert.ok(d.title && d.hint && d.done, d.id); assert.ok(d.title.length < 42, `${d.id}: ${d.title}`);
    if (d.who) assert.ok(SETTLER_IDS.includes(d.who), d.id);
    for (const id of Object.keys({ ...d.gift, ...Object.assign({}, ...(d.ways ?? []).map((w) => w.gift)) })) assert.ok(ITEM_BY_ID[id], `${d.id}: ${id}`);
    if (d.kind === 'collect') assert.equal(d.lines.length, d.spots[0].n - 1, d.id); if (d.kind === 'steps') assert.equal(d.lines.length, d.n - 1, d.id);
    if (d.id !== 'queen') assert.doesNotMatch([d.title, d.hint, d.done, ...(d.lines ?? [])].join(' '), /\b(he|she|his|her|him)\b/i, `${d.id}: nobody’s pronouns are guessed`);
  }
  for (const se of Object.keys(SEASON)) assert.ok(DAYS.filter((d) => !d.seasons || d.seasons.includes(se)).length >= 14, se);
});
test('each of them can be found, touched and finished, and says something every time', () => {
  for (const seed of [5, 8]) {
    const g = valley(seed);
    for (const d of DAYS) {
      if (!start(g, d)) continue;
      assert.ok(g.folk.touches.some((t) => t.today), `${d.id} is somewhere (seed ${seed})`);
      const lines = live(g), t = g.state.folk.today; assert.ok(t.done, `${d.id} can be finished (seed ${seed})`); assert.equal(lines.at(-1), d.done); assert.equal(new Set(lines).size, lines.length, d.id);
      assert.equal(g.state.folk.days[d.id], g.state.time.day); assert.ok(g.state.journal[`day:${d.id}`] !== undefined);
    }
  }
});
test('the first morning after somebody moved in there is something, once a day, never the same again soon', () => {
  const g = valley(8), s = g.state, had = []; g.on('today', ({ id }) => had.push([s.time.day, id])); s.folk.done = {}; s.folk.mw = 1e9;
  for (let day = 0; day < 30; day++) { s.time.day = day; s.time.t = 0.3; begin(g, g.folk); begin(g, g.folk); if (s.folk.today) live(g); }
  assert.ok(had.length >= 24, `${had.length} of 30 days`); assert.equal(new Set(had.map((e) => e[0])).size, had.length, 'one a day');
  const last = {}; for (const [day, id] of had) { if (id in last) assert.ok(day - last[id] >= AGAIN, id); last[id] = day; }
  const first12 = had.slice(0, 12).map((e) => e[1]); assert.equal(new Set(first12).size, first12.length, 'new ones first');
});
test('nothing before anybody lives here, nothing on the evening for everybody, and yesterday’s is cleared away', () => {
  const a = new Game(createNewState({ seed: 5 }), { dayLength: 720 }); a.state.time.t = 0.4; assert.equal(begin(a, a.folk), false);
  const g = valley(), s = g.state; s.time.day = 1; s.time.t = 0.4; s.folk.feast = { kind: 'dance', day: 1, n: 1, held: false }; assert.equal(begin(g, g.folk), false);
  s.folk.feast = null; s.time.day = 2; assert.equal(begin(g, g.folk), true); s.time.day = 3; s.time.t = 0.1; begin(g, g.folk); g.folk.layout(); assert.equal(s.folk.today, null); assert.ok(!g.folk.touches.some((t) => t.today));
});
test('what you did not get round to costs nothing, and comes back', () => {
  const g = valley(), s = g.state, inv = JSON.stringify(s.inventory); s.time.day = 4; s.time.t = 0.4; begin(g, g.folk); const id = s.folk.today.id; s.time.day = 5; s.time.t = 0.05; begin(g, g.folk);
  assert.equal(JSON.stringify(s.inventory), inv); assert.equal(s.folk.days[id], undefined); assert.ok(couldBe(s).length > 5);
});
test('some things are left standing for good, where they were, and are not offered again', () => {
  const g = valley(8), s = g.state; for (const id of ['cairn', 'swing', 'tiny_door']) { start(g, DAY_BY_ID[id]); live(g); }
  assert.deepEqual(Object.keys(s.folk.kept), ['cairn', 'swing', 'tiny_door']); const at = { ...s.folk.kept };
  s.time.day += 40; s.folk.today = null; g.folk.layout(); for (const [id, [x, z]] of Object.entries(at)) assert.ok(g.folk.touches.some((t) => t.keep && t.x === x && t.z === z), id);
  assert.ok(!couldBe(s).some((d) => at[d.id])); const again = new Game(validate(JSON.parse(JSON.stringify(s))), { dayLength: 720 });
  assert.deepEqual(again.state.folk.kept, at); assert.equal(again.folk.touches.filter((t) => t.keep).length, 3);
});
test('a day in the middle survives saving, and nonsense in a save does not', () => {
  const g = valley(8), s = g.state; start(g, DAY_BY_ID.hats); touchToday(g, g.folk.touches.find((t) => t.today)); const where = g.folk.touches.filter((t) => t.today).map((t) => [t.x, t.z]).sort().join(' ');
  const b = new Game(validate(JSON.parse(JSON.stringify(s))), { dayLength: 720 }); assert.deepEqual(b.state.folk.today.got, s.folk.today.got); assert.equal(b.folk.touches.filter((t) => t.today).length, 3); assert.equal(b.folk.touches.filter((t) => t.today).map((t) => [t.x, t.z]).sort().join(' '), where, 'and they have not moved');
  assert.deepEqual(readDays({ today: { id: 'constructor' }, days: { x: 1, hats: 'a' }, kept: { hats: [1, 2], cairn: ['a', 2] } }), { today: null, days: {}, kept: {} });
  assert.deepEqual(readDays({ today: { id: 'hats', got: 'x', at: 7, n: -4, day: NaN } }).today, { day: 0, id: 'hats', n: 0, got: [], done: false, at: [] });
});
test('it is what the suggestion says, until it is done or you would rather have another', () => {
  const g = valley(8), s = g.state; for (const q of GOALS) s.goalsDone[q.id] = true; start(g, DAY_BY_ID.hats); s.folk.ask = null; s.folk.offer = [];
  assert.equal(g.currentWish()?.id, 'today'); assert.equal(g.currentWish().title, DAY_BY_ID.hats.title); g.anotherWish(); assert.notEqual(g.currentWish()?.id, 'today');
  g.later.clear(); live(g); assert.notEqual(g.currentWish()?.id, 'today');
});
