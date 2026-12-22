// Giving away a whittled animal. Pure. Nobody expects one, and nothing comes
// of it but that it stands in somebody's window from then on.
import { KEEPS, KEPT, WHITTLED, whittledId } from '../data/whittling.js';
import { discover, hasAll, removeItems } from './progress.js';

const BY_ID = Object.fromEntries(WHITTLED.map((w) => [whittledId(w.of), w]));
export const keptBy = (state, patron) => state.gifts?.[patron] ?? [];
// What there is to give this person: not another of one they have.
export const giftsFor = (state, patron) => (Object.hasOwn(KEEPS, patron ?? '') ? WHITTLED.filter((w) => (state.inventory[whittledId(w.of)] || 0) > 0 && !keptBy(state, patron).includes(w.of)) : []);
export const canGive = (game, v) => !game.guest && v?.state !== 'gone' && v?.given !== game.state.time.day && giftsFor(game.state, v?.patron).length > 0;

export function give(game, v, id) {
  const s = game.state, w = Object.hasOwn(BY_ID, id) ? BY_ID[id] : null;
  if (!w || !canGive(game, v) || !giftsFor(s, v.patron).includes(w) || !hasAll(s, { [id]: 1 })) return null;
  removeItems(game, { [id]: 1 });
  const kept = (s.gifts[v.patron] ??= []), dear = KEEPS[v.patron].of === w.of;
  kept.push(w.of); v.given = s.time.day; v.talk = Math.max(v.talk || 0, 14); v.wave = 1.6;
  if (dear) discover(game, `keeps:${v.patron}`, { kind: 'keeps', title: w.name, patron: v.patron });
  game.emit('given', { patron: v.patron, animal: w.of, dear });
  return dear ? KEEPS[v.patron].line : KEPT[(kept.length + s.time.day) % KEPT.length];
}

export const readGifts = (t) => Object.fromEntries(Object.entries(t && typeof t === 'object' && !Array.isArray(t) ? t : {})
  .filter(([k, l]) => Object.hasOwn(KEEPS, k) && Array.isArray(l)).map(([k, l]) => [k, [...new Set(l.filter((a) => WHITTLED.some((w) => w.of === a)))]]));
