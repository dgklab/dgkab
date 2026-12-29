// What is told, and when. The first evening would otherwise bring some fifty
// pieces of news in ten minutes, six of them in the same half minute. So
// until the first cabin stands, one thing is told at a time:
//   loud   – goals, landmarks, new ways to build: always told, one by one
//   soft   – species, animals, rare timber: told if nothing else is going on
//   quiet  – recipes, plans, mastery: never interrupt
// Nothing is lost: all of it is listed under Journal › Goals, "Lately".
// Pure: no DOM. The caller supplies the time in seconds.
export const GAP = 20;        // seconds between news on the first evening
export const LATER_GAP = 8;   // and after it
export const LANDMARK_GAP = 6; // a place you have just walked up to waits less
export const SOFT_WAIT = 5;   // how long soft news waits for its turn
export const SOFT_PAUSE = 1.5; // and before it is told, in case something louder comes along
export const LATELY = 12;     // how many are remembered

const SOFT = ['species', 'wildlife', 'figured', 'grade', 'plant', 'glory', 'ancient', 'season'];
const QUIET = ['recipe', 'plans', 'level'];
// Not worth remembering: replies to a tap, and goals (they have their own list).
const PASSING = ['answer', 'goal', 'arrival'];

export function firstEvening(s) {
  return !s.goalsDone.g_cabin && !s.buildings.some((b) => b.type === 'cabin') && s.playTime < 45 * 60;
}

// Until the old cabin has its roof, or for eight minutes, only the next thing to
// do is marked: no dot on the journal, no NEW, and Photo is in the menu. What is
// new is kept, and is marked as soon as the roof is up.
export const quietStart = (s) => firstEvening(s) && !s.goalsDone.g_roof && s.playTime <= 8 * 60;

// Which buttons the dock shows. They come one by one as there is a use for
// them, and all of them after a while, whatever the player chooses to do.
export function toolsReady(s) {
  const all = !firstEvening(s) || s.playTime > 8 * 60, bench = !!s.goalsDone.g_workbench || s.buildings.length > 0;
  const some = Object.keys(s.seen).some((id) => id.endsWith('_log')), made = (s.stats.craftedTotal || 0) > 0 || (s.stats.planted || 0) > 0;
  return { bag: all || some, build: all || some, craft: all || bench, plant: all || (made && Object.keys(s.seen).some((id) => id.endsWith('_seed'))), trade: !!s.trade?.offered, photo: !quietStart(s) };
}

export class News {
  constructor(state) { this.state = state; this.queue = []; this.last = -Infinity; }

  // item: { kind, k, t, s, go?, fold? }, fold = { group, k, s, name }: heading,
  // subtitle and short name for when several are folded into one.
  // Returns whether it will be told by itself.
  offer(item, now) {
    const s = this.state, early = firstEvening(s), kind = item.kind ?? 'answer', fold = item.fold;
    if (!PASSING.includes(kind)) {
      s.lately.unshift({ k: item.k, t: item.t, ...(item.go ? { go: item.go } : {}) });
      s.lately.length = Math.min(s.lately.length, LATELY);
    }
    if (early && QUIET.includes(kind)) return false;
    const waiting = fold?.group && this.queue.find((b) => b.fold?.group === fold.group);
    if (waiting) {
      waiting.names.push(fold.name ?? item.t);
      const n = waiting.names.length;
      waiting.k = fold.k;
      waiting.t = n <= 3 ? waiting.names.join(' · ') : `${waiting.names.slice(0, 2).join(' · ')} and ${n - 2} more`;
      waiting.s = fold.s ?? item.s;
      return false;
    }
    this.queue.push({ ...item, kind, at: now, names: [fold?.name ?? item.t] });
    return true;
  }

  // The next thing to tell now, or null.
  take(now) {
    const early = firstEvening(this.state), soft = (b) => SOFT.includes(b.kind), since = now - this.last;
    this.queue = this.queue.filter((b) => b.still?.() !== false); // no longer news
    if (early) this.queue = this.queue.filter((b) => !soft(b) || now - b.at <= SOFT_WAIT);
    const q = this.queue, find = (fn) => { const i = q.findIndex(fn); return i < 0 ? null : q.splice(i, 1)[0]; };
    const reply = find((b) => b.kind === 'answer' || b.kind === 'arrival');
    if (reply) return reply;
    const next = (since >= LANDMARK_GAP && find((b) => b.kind === 'poi' || b.kind === 'ember')) || (since >= (early ? GAP : LATER_GAP) && (find((b) => !soft(b) && !QUIET.includes(b.kind)) ?? find((b) => !soft(b) || now - b.at >= SOFT_PAUSE))) || null;
    if (next) this.last = now;
    return next;
  }
}
