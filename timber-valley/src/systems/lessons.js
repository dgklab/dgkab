// The few things nobody can guess, said in one line when they are of use and
// not before: to tap a place or a tree, to tap the ground, to drag the view, where things
// go, and how to put a building down. Whoever has already done it is never
// told. Each is said once on a device (`settings.learnt`). Pure: no DOM.
//
// `c`: { felled, built, placing, canBuild, light, touch, did } where `did` holds
// what one has done by oneself: tree, walk, look, bag, build.
export const LESSONS = [
  { id: 'cabin', after: 2.5, when: (c) => c.place, say: () => 'Tap the cabin in the light' },
  { id: 'tree', after: 2.5, when: (c) => c.felled === 0 && c.light, say: () => 'Tap the tree in the light' },
  { id: 'walk', after: 5, when: (c) => c.felled > 0, say: () => 'Tap the ground to walk there' },
  { id: 'look', after: 9, when: (c) => c.felled > 0, say: (c) => (c.touch ? 'Drag to look around, pinch to come closer' : 'Drag to look around, scroll to come closer') },
  { id: 'bag', after: 12, when: (c) => c.felled > 0, say: () => 'Logs lie at home. The rest is in your Bag' },
  { id: 'build', after: 4, when: (c) => c.built === 0 && c.canBuild, say: () => 'You have enough to build. Open Build' },
  { id: 'place', after: 1.2, when: (c) => c.placing, say: () => 'Move it where you like it, then build it there' },
];
export const STAYS = 9; // seconds a line is there at most
export const readLearnt = (o) => (o && typeof o === 'object' ? Object.fromEntries(LESSONS.filter((l) => o[l.id]).map((l) => [l.id, 1])) : {});
// Somebody who has played before these were written knows it all.
export const knowsAlready = (s) => Object.values(s.stats.felled).reduce((n, k) => n + k, 0) > 3 || s.buildings.length > 1;

export class Lessons {
  constructor(learnt = {}) { this.learnt = learnt; this.now = null; this.wait = 0; this.t = 0; this.rest = 0; }
  // Done by oneself, or after being told: either way it is known.
  did(id) { if (this.learnt[id]) return false; this.learnt[id] = 1; if (this.now?.id === id) { this.now = null; this.rest = 1.5; } return true; }
  // `free`: nothing else is asking to be read. Returns the line to show, or null.
  update(dt, c, free = true) {
    if (this.now) {
      this.t += dt; if (this.t > STAYS || !this.now.when(c)) { this.learnt[this.now.id] = 1; this.now = null; this.rest = 3; }
      return this.now && free ? this.now.say(c) : null;
    }
    if ((this.rest -= dt) > 0 || !free) return null;
    const next = LESSONS.find((l) => !this.learnt[l.id] && l.when(c)); if (next?.id !== this.next) { this.next = next?.id; this.wait = 0; }
    if (!next || (this.wait += dt) < next.after) return null;
    this.now = next; this.t = 0; return next.say(c);
  }
}

// Said once, on the way into a new world.
export const FIRST_WORDS = 'Every great woodland begins with a single tree. The rest is yours to discover.';
