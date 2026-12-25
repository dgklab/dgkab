// What the title picture shows of a world: its light, and what has been built
// there. Pure, and worked out from the save, so that nothing new is saved.
const WORKS = ['carpentry', 'carving', 'sawmill', 'nursery', 'kiln', 'workbench'];
const SMALL = ['beehive', 'planter', 'birdhouse', 'woodpile', 'cairn'];

// The light to show for the hour a world was left at. No world yet: evening.
export const lightFor = (t) => (t === undefined || t === null ? 'dusk' : t < 0.2 || t >= 0.87 ? 'night' : t < 0.32 ? 'dawn' : t < 0.58 ? 'day' : t < 0.7 ? 'golden' : 'dusk');
export const LIGHTS = ['dawn', 'day', 'golden', 'dusk', 'night'];

// The yard somebody dreams of who has not begun: what the picture shows first.
export const DREAM = { cabin: 'pine', work: null, small: ['beehive'], homes: 2, bench: true, lantern: true, rack: true, dock: true, boat: false, tower: false, pavilion: false, notice: false };

export function yardOf(s) {
  const at = (s.place ?? 'vale') === 'vale' ? s : s.elsewhere?.vale ?? s, all = at.buildings ?? [], has = (t) => all.some((b) => b.type === t), cabin = all.find((b) => b.type === 'cabin');
  const m = at.mend, mend = m?.roof ? { mend: Object.fromEntries(['roof', 'lamp', 'door', 'hearth'].filter((k) => m[k]).map((k) => [k, m[k].w])) } : {}; // Ember’s cabin, as far as it is mended
  return {
    ...mend, cabin: cabin ? cabin.mat || 'pine' : (at.modules?.length ?? 0) >= 20 ? 'pine' : null, // a house of one's own drawing counts as one
    work: WORKS.find(has) ?? null, small: SMALL.filter(has).slice(0, 3), homes: Math.min(3, all.filter((b) => b.type.startsWith('home_')).length),
    bench: has('bench') || has('bench_two'), lantern: has('lantern'), rack: has('log_rack'), dock: has('dock'), boat: has('rowboat'), tower: has('watchtower'), pavilion: has('pavilion'), notice: has('notice_board'),
  };
}

// The way in begins close to the forester. From which side is the view clear?
// A small turn is best; trees between the camera and the forester weigh more.
export const TURNS = [-0.3, 0.3, -0.55, 0.55, -0.8, 0.8];
export function clearTurn(trees, me, azimuth, turns = TURNS) {
  let best = turns[0], least = Infinity;
  for (const turn of turns) {
    const cost = Math.abs(turn) * (turns === TURNS ? 1 : 0.5) + hides(trees, me, azimuth + turn);
    if (cost < least - 1e-9) { least = cost; best = turn; }
  }
  return best;
}
// How much stands between you and somebody looking from there: 0 is nothing.
export function hides(trees, me, azimuth) {
  const sx = Math.sin(azimuth), cz = Math.cos(azimuth); let much = 0;
  for (const t of trees) {
    const dx = t.x + 0.5 - me.x, dz = t.z + 0.5 - me.z, near = dx * sx + dz * cz, side = Math.abs(dx * cz - dz * sx);
    if (t.stage >= 2 && near > 0.2 && near < 7 && side < 2) much += (2 - side) * (near < 4 ? 2 : 1);
  }
  return much;
}
// The side the picture stays on once you are in: the usual one, unless you
// would stand behind a tree there. Then the nearest side where you do not.
export const restTurn = (trees, me, azimuth) => hides(trees, me, azimuth) < 1 ? 0 : clearTurn(trees, me, azimuth, [0, 0.4, -0.4, 0.8, -0.8, 1.2, -1.2, 1.6, -1.6, 2, -2, 2.4, -2.4, 2.8, -2.8]);
