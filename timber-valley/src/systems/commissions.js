// Commissions (pure; no DOM). The notice board holds up to BOARD_SIZE notes.
// New notes arrive slowly while there is room, including while you are away.
// Fulfilling one takes the wanted items (and graded timber, if asked) and
// gives mastery XP and a small gift; every GIFT_EVERY commissions a patron
// also sends a piece of figured timber, which leads on to a masterwork.
import { WHO } from '../data/across.js';
import { mulberry32, hashString } from '../core/rng.js';
import { TEMPLATES, TEMPLATE_BY_ID, PATRONS, BOARD_SIZE, NOTE_EVERY, GIFT_EVERY } from '../data/commissions.js';
import { handOver } from './uses.js';
import { hasAll, removeItems, addItem, addXp, checkUnlocks } from './progress.js';

export const hasBoard = (s) => s.buildings.some((b) => b.type === 'notice_board');

export function boardOf(s) {
  return (s.commissions ??= { open: [], done: 0, seq: 0, wait: 0 });
}

function rngFor(s, seq) { return mulberry32(hashString(`${s.seed}:note:${seq}`)); }

export const REMEMBER = 6; // how many errands back a note avoids repeating
const errandOf = (c) => `${c.patron}:${Object.keys(c.wants).join('+')}`;

// Write the next note, from a patron who has none on the board already. It is
// not on the board until pinned.
export function draftNote(game) {
  const s = game.state, b = boardOf(s);
  if (b.open.length >= BOARD_SIZE) return null;
  const r = rngFor(s, b.seq);
  const busy = new Set(b.open.map((c) => c.patron));
  let may = TEMPLATES.filter((t) => t.needs(s));
  // Somebody on the other side of the stream has no way here yet (systems/across.js).
  if (game.across?.on && !s.across.over) { const near = may.filter((t) => t.patron !== WHO); if (near.length) may = near; }
  const others = may.filter((t) => !busy.has(t.patron)), pool = others.length ? others : may;
  if (!pool.length) return null;
  // Nobody asks for the same thing twice in a short while, if it can be helped.
  let draft = null;
  for (let i = 0; i < 6; i++) {
    const t = r.pick(pool);
    draft = { t: t.id, patron: t.patron, ...t.make(r, s) };
    if (!(b.recent ?? []).includes(errandOf(draft))) break;
  }
  return draft;
}

export function pinNote(game, draft = draftNote(game)) {
  const s = game.state, b = boardOf(s);
  if (!draft || b.open.length >= BOARD_SIZE) return null;
  const note = { ...draft, id: ++b.seq, day: s.time.day };
  b.open.push(note);
  b.recent = [...(b.recent ?? []), errandOf(note)].slice(-REMEMBER);
  b.wait = 0;
  game.emit('note', { note });
  return note;
}

export function gradedOk(s, c) {
  if (!c.graded) return true;
  const [sp, min] = c.graded, st = s.graded?.[sp];
  if (!st) return false;
  return min <= 1 ? st[0] + st[1] > 0 : st[1] > 0;
}

export function canFulfil(s, c) { return hasAll(s, c.wants) && gradedOk(s, c); }

export function fulfil(game, id) {
  const s = game.state, b = boardOf(s);
  const c = b.open.find((x) => x.id === id);
  if (!c) return { ok: false, reason: 'gone' };
  if (!canFulfil(s, c)) return { ok: false, reason: 'missing' };
  removeItems(game, c.wants);
  if (c.graded) {
    // Use the humblest timber that satisfies the request.
    const [sp, min] = c.graded, st = s.graded[sp];
    if (min <= 1 && st[0] > 0) st[0]--; else st[1]--;
  }
  b.open = b.open.filter((x) => x !== c);
  b.done++;
  b.wait = 0;
  b.by = b.by ?? {};
  b.by[c.patron] = (b.by[c.patron] || 0) + 1;
  // What they will remember you by, next time they come past.
  b.last = b.last ?? {};
  b.last[c.patron] = { item: Object.keys(c.wants)[0], day: s.time.day };
  handOver(s, c.patron, Object.keys(c.wants)[0]); // and seen again (systems/uses.js)
  addXp(game, c.skill, c.xp);
  for (const [item, n] of Object.entries(c.gift || {})) addItem(game, item, n, 'gift');
  let rare = null;
  if (b.done % GIFT_EVERY === 0) {
    const woods = ['pine', 'birch', 'oak', 'cedar', 'silverwood', 'spruce', 'willow', 'cherry'].filter((sp) => s.seen[`${sp}_log`]);
    const sp = rngFor(s, 1000 + b.done).pick(woods.length ? woods : ['pine']);
    rare = `${sp}_figured`;
    addItem(game, rare, 1, 'gift');
  }
  s.stats.commissions = b.done;
  checkUnlocks(game); // a keepsake, perhaps
  game.emit('commission', { note: c, patron: PATRONS[c.patron], rare, done: b.done });
  return { ok: true, rare };
}

// Set a note aside: it leaves the board and a different one will come along.
export function setAside(game, id) {
  const b = boardOf(game.state);
  const before = b.open.length;
  b.open = b.open.filter((x) => x.id !== id);
  return b.open.length < before;
}

// With `game.visitors` (systems/visitors.js) the patron walks here with the
// note; without, or while you are away, it is simply there.
export function updateCommissions(game, dt, away = false) {
  const s = game.state;
  if (!hasBoard(s)) return;
  const b = boardOf(s);
  if (b.seq === 0) { pinNote(game); pinNote(game); return; } // a fresh board starts with two notes
  if (b.open.length >= BOARD_SIZE) { b.wait = 0; return; }
  b.wait += dt;
  // The emptier the board, the sooner somebody comes by.
  if (b.wait < NOTE_EVERY * (b.open.length ? 1 : 0.2)) return;
  if (!away && game.visitors) {
    if (game.visitors.now) return;
    const draft = draftNote(game);
    if (draft && game.visitors.call(draft)) return;
  }
  b.wait = 0; pinNote(game);
}

export { TEMPLATE_BY_ID, PATRONS };
