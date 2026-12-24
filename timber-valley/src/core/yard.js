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
  return {
    cabin: cabin ? cabin.mat || 'pine' : (at.modules?.length ?? 0) >= 20 ? 'pine' : null, // a house of one's own drawing counts as one
    work: WORKS.find(has) ?? null, small: SMALL.filter(has).slice(0, 3), homes: Math.min(3, all.filter((b) => b.type.startsWith('home_')).length),
    bench: has('bench') || has('bench_two'), lantern: has('lantern'), rack: has('log_rack'), dock: has('dock'), boat: has('rowboat'), tower: has('watchtower'), pavilion: has('pavilion'), notice: has('notice_board'),
  };
}
