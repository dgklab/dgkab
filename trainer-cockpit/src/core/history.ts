import { dn, dow, fmtRange, fmtTime, type Day } from './dates';
import { norm } from './columns';
import { f1, FAR, fillOf, formatLabel, loadFor, pct, signalOf, trainersIn } from './metrics';
import type { Course, Linked, LinkedSnapshot, Settings, Snapshot } from './types';

// ---------------------------------------------------------------- matching courses between imports
export interface Match { cur: Course; prev: Course; how: 'id' | 'exact' | 'probable' | 'uncertain'; score: number; why: string }
const PROBABLE = 65, POSSIBLE = 45;
export function score(p: Course, c: Course): { score: number; why: string } {
  const sameName = norm(p.name) === norm(c.name), gap = Math.abs(dn(p.start) - dn(c.start));
  const sameLoc = norm(p.location ?? '') === norm(c.location ?? '');
  let n = 0; const why: string[] = [];
  if (p.id && c.id) {
    if (p.id === c.id) { n += 60; why.push('same ID'); }
    else if (sameName && gap === 0 && sameLoc) { return { score: 55, why: 'same name, date and place, but the ID has changed' }; }
    else return { score: 0, why: '' };
  } else if (!sameName) return { score: 0, why: '' };
  if (sameName) { n += 35; why.push('same name'); }
  if (gap === 0) { n += 25; why.push('same date'); }
  else if (gap <= 14) { n += 15; why.push(`dates ${gap} days apart`); }
  else if (gap <= 60) { n += 5; why.push(`dates ${gap} days apart`); }
  else { n -= 45; why.push(`dates ${gap} days apart`); }
  if (sameLoc && p.location) { n += 8; why.push('same place'); }
  if (p.trainers.some(t => c.trainers.some(u => norm(t.name) === norm(u.name)))) { n += 10; why.push('same trainer'); }
  if (p.max !== null && p.max === c.max) n += 4;
  return { score: n, why: why.join(', ') };
}
export function matchCourses(prev: Course[], cur: Course[], curAsOf: Day): Match[] {
  const out: Match[] = [];
  const byKey = new Map(prev.map(p => [p.key, p]));
  const freeP = new Set(prev), freeC = new Set(cur);
  for (const c of cur) { const p = byKey.get(c.key); if (p) { out.push({ cur: c, prev: p, how: c.id ? 'id' : 'exact', score: 100, why: c.id ? 'same ID' : 'same name, date and place' }); freeP.delete(p); freeC.delete(c); } }
  const cand: Match[] = [];
  for (const c of freeC) for (const p of freeP) {
    if (dn(p.end) < curAsOf && p.start !== c.start) continue; // a finished run is not "rescheduled" into the next one
    const s = score(p, c);
    if (s.score >= POSSIBLE) cand.push({ cur: c, prev: p, how: s.score >= PROBABLE ? 'probable' : 'uncertain', score: s.score, why: s.why });
  }
  cand.sort((a, b) => b.score - a.score || Math.abs(dn(a.cur.start) - dn(a.prev.start)) - Math.abs(dn(b.cur.start) - dn(b.prev.start)));
  for (const m of cand) {
    if (!freeP.has(m.prev) || !freeC.has(m.cur)) continue;
    const rival = cand.some(x => x !== m && x.score === m.score && ((x.cur === m.cur && freeP.has(x.prev)) || (x.prev === m.prev && freeC.has(x.cur))));
    out.push(rival && m.how === 'probable' ? { ...m, how: 'uncertain', why: m.why + '; another course fits equally well' } : m);
    freeP.delete(m.prev); freeC.delete(m.cur);
  }
  return out;
}
export const decisionKey = (snapId: string, curKey: string, prevKey: string) => `${snapId}|${curKey}|${prevKey}`;
export const sortSnapshots = <T extends { asOf: string; importedAt: string }>(l: T[]) => [...l].sort((a, b) => a.asOf.localeCompare(b.asOf) || a.importedAt.localeCompare(b.importedAt));

/** Resolves each course's identity through the whole chain of imports. Pure: re-run after any import, deletion or decision. */
export function link(snaps: Snapshot[], decisions: Record<string, boolean>): LinkedSnapshot[] {
  const out: LinkedSnapshot[] = [];
  const everUsed = new Map<string, string>(); // course key -> uid when last seen
  const uids = new Set<string>();
  for (const s of sortSnapshots(snaps)) {
    const prev = out[out.length - 1];
    const ms = new Map((prev ? matchCourses(prev.courses, s.courses, dn(s.asOf)) : []).map(m => [m.cur, m]));
    const taken = new Set<string>();
    const first = s.courses.map((c): Linked => {
      const m = ms.get(c);
      const ok = m && (decisions[decisionKey(s.id, c.key, m.prev.key)] ?? m.how !== 'uncertain');
      if (ok) { const uid = (m.prev as Linked).uid; taken.add(uid); return { ...c, uid, match: m.how, matchedKey: m.prev.key }; }
      return { ...c, uid: '', match: 'new', matchedKey: null };
    });
    for (const c of first) if (!c.uid) {
      let uid = everUsed.get(c.key) ?? c.key; // a course that comes back after a gap keeps its history
      if (taken.has(uid) || (!everUsed.has(c.key) && uids.has(uid))) uid = `${c.key}~${s.asOf}~${s.id}`;
      c.uid = uid; taken.add(uid);
    }
    for (const c of first) { everUsed.set(c.key, c.uid); uids.add(c.uid); }
    out.push({ ...s, courses: first });
  }
  return out;
}

// ---------------------------------------------------------------- import rhythm
/** The import weekday that opens the reporting week a date belongs to. */
export const importWeek = (d: Day, dowStart: number): Day => d - ((dow(d) - dowStart + 7) % 7);
/** Compares with the last import of an earlier week, so a corrected file uploaded the same week does not hide the weekly change. */
export function previousOf(all: LinkedSnapshot[], cur: LinkedSnapshot | undefined, s: Settings): LinkedSnapshot | null {
  if (!cur) return null;
  const i = all.indexOf(cur); const w = importWeek(dn(cur.asOf), s.importDow);
  for (let j = i - 1; j >= 0; j--) if (importWeek(dn(all[j].asOf), s.importDow) < w) return all[j];
  return i > 0 ? all[i - 1] : null;
}
export function nextImport(latest: Snapshot | undefined, today: Day, s: Settings): { due: Day; late: boolean } {
  const thisWeek = importWeek(today, s.importDow);
  if (!latest || dn(latest.asOf) < thisWeek) return { due: thisWeek, late: thisWeek < today };
  return { due: thisWeek + 7, late: false };
}

// ---------------------------------------------------------------- week-on-week comparison
export type ChangeType = 'critical' | 'uncritical' | 'cancelled' | 'reinstated' | 'rescheduled' | 'trainer' | 'regDown' | 'regUp' | 'capacity' | 'added' | 'missing' | 'unreadable' | 'finished' | 'details';
export const CHANGE_LABEL: Record<ChangeType, string> = {
  critical: 'Became critical', cancelled: 'Cancelled', missing: 'No longer in the file', unreadable: 'Row could not be read', rescheduled: 'Rescheduled', trainer: 'Trainer changed', capacity: 'Capacity changed', added: 'New course',
  uncritical: 'No longer critical', reinstated: 'No longer cancelled', regDown: 'Registrations down', regUp: 'Registrations up', details: 'Other details', finished: 'Finished and dropped off',
};
/** Most consequential first. */
export const CHANGE_ORDER = Object.keys(CHANGE_LABEL) as ChangeType[];
export interface Change { type: ChangeType; course: Linked; before: string; after: string; delta: number | null; note: string }
const names = (c: Course) => c.trainers.map(t => t.name).sort().join(', ') || 'None';
const when = (c: Course) => fmtRange(dn(c.start), dn(c.end), true) + (c.startTime !== null ? ` ${fmtTime(c.startTime)}` : '');
const occText = (c: Course) => (c.reg === null || !c.max ? 'not known' : `${c.reg} of ${c.max} (${pct(fillOf(c))})`);

export function diff(prev: LinkedSnapshot, cur: LinkedSnapshot, curDay: Day, s: Settings): Change[] {
  const out: Change[] = [];
  const P = new Map(prev.courses.map(c => [c.uid, c]));
  const C = new Set(cur.courses.map(c => c.uid));
  const pDay = dn(prev.asOf);
  const add = (type: ChangeType, course: Linked, before: string, after: string, delta: number | null = null, note = '') => out.push({ type, course, before, after, delta, note });
  for (const c of cur.courses) {
    const p = P.get(c.uid);
    const now = signalOf(c, curDay, s);
    if (!p) {
      if (dn(c.end) >= pDay) add('added', c, '–', c.status === 'cancelled' ? 'Listed as cancelled' : when(c), null, c.status === 'cancelled' ? '' : occText(c));
      if (now === 'critical') add('critical', c, 'Not listed', occText(c), null, 'New in the file and already critical');
      continue;
    }
    const was = signalOf(p, pDay, s);
    if (c.status === 'cancelled' && p.status !== 'cancelled') add('cancelled', c, p.statusRaw ?? 'Active', c.statusRaw ?? 'Cancelled', null, p.reg ? `${p.reg} participants were registered` : '');
    if (p.status === 'cancelled' && c.status !== 'cancelled') add('reinstated', c, p.statusRaw ?? 'Cancelled', c.statusRaw ?? 'Active');
    if (p.start !== c.start || p.end !== c.end || (p.startTime !== c.startTime && p.startTime !== null && c.startTime !== null)) add('rescheduled', c, when(p), when(c), dn(c.start) - dn(p.start), c.match === 'probable' ? 'Matched by similarity' : '');
    if (names(p) !== names(c)) add('trainer', c, names(p), names(c));
    if (p.reg !== null && c.reg !== null && p.reg !== c.reg) add(c.reg > p.reg ? 'regUp' : 'regDown', c, String(p.reg), String(c.reg), c.reg - p.reg, c.max ? `Now ${pct(fillOf(c))} full` : '');
    else if ((p.reg === null) !== (c.reg === null)) add('details', c, `Registrations: ${p.reg ?? 'missing'}`, `Registrations: ${c.reg ?? 'missing'}`);
    if (p.max !== c.max) { if (p.max !== null && c.max !== null) add('capacity', c, String(p.max), String(c.max), c.max - p.max); else add('details', c, `Capacity: ${p.max ?? 'missing'}`, `Capacity: ${c.max ?? 'missing'}`); }
    if (now === 'critical' && was !== 'critical') {
      const fell = p.reg !== null && c.reg !== null && c.reg < p.reg;
      const why = fell ? `Lost ${p.reg! - c.reg!} registration${p.reg! - c.reg! > 1 ? 's' : ''}` : p.start > c.start ? 'Moved to an earlier date' : p.max !== null && c.max !== null && c.max > p.max ? 'Capacity was raised' : `The start is now within ${s.criticalDays} days`;
      add('critical', c, occText(p), occText(c), null, why);
    }
    if (was === 'critical' && now !== 'critical') add('uncritical', c, occText(p), occText(c), null, now === 'cancelled' ? 'Cancelled' : now === 'running' ? 'Started' : now === 'done' ? 'Finished' : p.start < c.start && (c.reg ?? 0) <= (p.reg ?? 0) ? 'Moved to a later date' : 'More places filled');
    const det: [string, string, string][] = [];
    const cmp = (l: string, a: string | null, b: string | null) => { if ((a ?? '–') !== (b ?? '–')) det.push([l, a ?? 'not stated', b ?? 'not stated']); };
    cmp('Name', p.name, c.name); cmp('Location', p.location, c.location); cmp('Format', formatLabel(p.format), formatLabel(c.format));
    cmp('Hours', p.hours === null ? null : f1(p.hours), c.hours === null ? null : f1(c.hours)); cmp('Days', p.days === null ? null : f1(p.days), c.days === null ? null : f1(c.days));
    if (c.status !== 'cancelled' && p.status !== 'cancelled') cmp('Status', p.statusRaw, c.statusRaw);
    for (const [l, a, b] of det) add('details', c, `${l}: ${a}`, `${l}: ${b}`);
  }
  const rej = new Set(cur.rejected);
  for (const p of prev.courses) if (!C.has(p.uid)) {
    if (p.id ? rej.has(p.id) : rej.has(`name:${norm(p.name)}`)) add('unreadable', p, when(p), 'In the file, but not readable', null, 'See the data checks for the latest import');
    else if (dn(p.end) < curDay) add('finished', p, when(p), 'Not listed');
    else if (p.status === 'cancelled' || p.status === 'completed') add('finished', p, p.statusRaw ?? '', 'Not listed', null, `Was already marked as ${p.status}`);
    else add('missing', p, when(p), 'Not listed', null, 'Not marked as cancelled. Check with the course administration');
  }
  return out.sort((a, b) => CHANGE_ORDER.indexOf(a.type) - CHANGE_ORDER.indexOf(b.type) || Math.abs(b.delta ?? 0) - Math.abs(a.delta ?? 0) || a.course.start.localeCompare(b.course.start));
}
export interface WorkloadChange { trainer: string; before: number; after: number; coursesBefore: number; coursesAfter: number }
/** Compares both plans over the same future dates, so elapsed training days do not look like reduced workload. */
export function workloadChanges(prev: LinkedSnapshot, cur: LinkedSnapshot, from: Day, s: Settings, to: Day = FAR): WorkloadChange[] {
  const sum = (list: Course[], t: string) => {
    let h = 0, n = 0;
    for (const c of list) if (c.status !== 'cancelled') { const l = loadFor(c, s, t).filter(x => x.d >= from && x.d <= to); if (l.length) { n++; h += l.reduce((a, x) => a + (x.h ?? 0), 0); } }
    return [h, n] as const;
  };
  return trainersIn([...prev.courses, ...cur.courses]).map(trainer => {
    const [before, coursesBefore] = sum(prev.courses, trainer), [after, coursesAfter] = sum(cur.courses, trainer);
    return { trainer, before, after, coursesBefore, coursesAfter };
  });
}

export interface Point { asOf: string; reg: number | null; max: number | null; start: string }
export const historyOf = (all: LinkedSnapshot[], uid: string): Point[] =>
  all.flatMap(s => { const c = s.courses.find(x => x.uid === uid); return c ? [{ asOf: s.asOf, reg: c.reg, max: c.max, start: c.start }] : []; });
