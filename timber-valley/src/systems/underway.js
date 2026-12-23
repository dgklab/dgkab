// What is under way in the valley: the one thing worth mentioning on the front
// page and when you come back. Always something to look forward to, never
// something that you are late for. Pure.
import { PATRONS } from '../data/commissions.js';
import { DAY_BY_ID } from '../data/days.js';
import { workWord } from './works.js';
import { skyNow, omenNow } from './skies.js';
import { traceWord } from './traces.js';
import { doorWord } from './door.js';
import { SKY_BY_ID } from '../data/skies.js';
import { arcNow, cliff } from './arcs.js';
import { asker, feastNow } from './moments.js';

const nick = (id) => PATRONS[id].name.replace('Old ', '');
export function underway(s) {
  const f = s.folk; if (!f) return null;
  const who = Object.keys(f.who ?? {}), feast = f.feast && !f.feast.held ? f.feast : null;
  if (feastNow(s) === 'on') return 'Everybody is by the fire';
  if (feast) return s.time.day >= feast.day ? 'This evening everybody comes' : 'Tomorrow evening everybody comes';
  const sky = skyNow(s); if (sky) return SKY_BY_ID[sky.id].title;
  if (f.next) return `${nick(f.next)} is waiting for a house to stand`;
  if (f.ask) return `${nick(asker(s))} has something to ask you`;
  if (f.tale) return `${nick(f.tale.by)} has heard something about you`;
  if (traceWord(s)) return traceWord(s);
  if (doorWord(s)) return doorWord(s);
  const arc = arcNow(s); if (arc) return arc.k ? `${nick(arc.by)} knows how “${arc.title}” goes on` : `Something has happened at ${nick(arc.by)}’s`;
  if (omenNow(s)) return SKY_BY_ID[f.sky.id].omen;
  if (cliff(s) && (!workWord(s) || s.time.day % 2)) return cliff(s);
  if (workWord(s)) return workWord(s);
  if (f.offer?.length) return 'There are letters by the cabin door';
  if (f.today && !f.today.done && f.today.day === s.time.day) return DAY_BY_ID[f.today.id].title;
  return who.length > 1 ? `${who.slice(0, -1).map(nick).join(', ')} and ${nick(who.at(-1))} are at home` : who.length ? `${nick(who[0])} is at home` : null;
}
