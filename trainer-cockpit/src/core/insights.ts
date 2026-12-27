import { dn, fmtDay, fmtRange, monthStart, MONTHS, periodNext, ymd, type Day } from './dates';
import { aggregate, conflicts, daysUntil, f0, f1, fillOf, intensive, neededFor, pct, planOf, plural, signalOf, signed, travels, type Range } from './metrics';
import { workloadChanges, type Change } from './history';
import type { Linked, LinkedSnapshot, Settings } from './types';

export type Tone = 'critical' | 'warning' | 'info' | 'good';
export interface Insight { id: string; tone: Tone; text: string; detail: string; go: { view: string; uid?: string; signal?: string[] } }

/** Every statement is computed from the imported data. Nothing is shown when the data does not support it. */
export function insights(a: {
  list: Linked[]; range: Range; trainer: string | null; today: Day; s: Settings;
  cur: LinkedSnapshot; prev: LinkedSnapshot | null; changes: Change[];
}): Insight[] {
  const { list, range, trainer, today, s, cur, prev, changes } = a;
  const out: Insight[] = [];
  const you = trainer !== null;
  const push = (id: string, tone: Tone, text: string, detail: string, go: Insight['go']) => out.push({ id, tone, text, detail, go });
  const act = list.filter(c => c.status !== 'cancelled');
  const agg = aggregate(list, range, trainer, today, s);

  const clash = conflicts(list, range, s).filter(c => !you || c.trainer === trainer);
  const sure = clash.filter(c => c.certain);
  if (sure.length === 1) push('clash', 'critical', `${you ? 'You are' : sure[0].trainer + ' is'} booked on two courses on ${fmtDay(sure[0].days[0], { wd: true })}`, `${sure[0].a.name} and ${sure[0].b.name}. ${sure[0].why}.`, { view: 'workload' });
  else if (sure.length) push('clash', 'critical', `${sure.length} pairs of courses overlap for the same trainer`, `The first is on ${fmtDay(sure[0].days[0], { wd: true })}: ${sure[0].a.name} and ${sure[0].b.name}.`, { view: 'workload' });
  else if (clash.length) push('clash', 'warning', `${plural(clash.length, 'possible overlap')} to check`, `${clash[0].a.name} and ${clash[0].b.name}, ${fmtDay(clash[0].days[0], { wd: true })}. ${clash[0].why}.`, { view: 'workload' });

  const crit = act.filter(c => signalOf(c, today, s) === 'critical').sort((x, y) => x.start.localeCompare(y.start));
  if (crit.length > 1) push('crit', 'critical', `${crit.length} courses starting within ${s.criticalDays} days are below ${s.criticalFill}% occupancy`, `The first is ${crit[0].name}, ${startsIn(daysUntil(crit[0], today))}.`, { view: 'critical', signal: ['critical'] });
  const close = [...crit, ...act.filter(c => signalOf(c, today, s) === 'warning')].map(c => ({ c, n: neededFor(c, s.warningFill)! })).filter(x => x.n > 0).sort((x, y) => x.n - y.n || x.c.start.localeCompare(y.c.start))[0];
  if (close) push('near', signalOf(close.c, today, s) === 'critical' ? 'critical' : 'warning', `${close.c.name} needs ${plural(close.n, 'more registration')} to reach ${s.warningFill}%`, `${close.c.reg} of ${close.c.max} places taken, ${startsIn(daysUntil(close.c, today))}.`, { view: 'critical', uid: close.c.uid });

  const down = changes.filter(c => c.type === 'regDown')[0], up = changes.filter(c => c.type === 'regUp')[0];
  if (down && prev) push('down', 'warning', `${down.course.name} has lost ${plural(-down.delta!, 'registration')} since ${fmtDay(dn(prev.asOf))}`, `Now ${down.course.reg}${down.course.max ? ` of ${down.course.max}, ${pct(fillOf(down.course))} full` : ''}.`, { view: 'changes', uid: down.course.uid });
  const gone = changes.filter(c => c.type === 'missing');
  if (gone.length) push('gone', 'warning', `${plural(gone.length, 'course is', 'courses are')} no longer in the file, without being marked as cancelled`, gone.slice(0, 2).map(c => c.course.name).join('; ') + '.', { view: 'changes' });
  const over = act.filter(c => signalOf(c, today, s) === 'over');
  if (over.length) push('over', 'warning', `${plural(over.length, 'course is', 'courses are')} overbooked`, over.slice(0, 2).map(c => `${c.name}: ${c.reg} on ${c.max} places`).join('; ') + '.', { view: 'activities', signal: ['over'] });

  if (trainer) {
    const peak = intensive(list, { ...range, from: Math.max(range.from, today) }, trainer, s)[0];
    if (peak) push('peak', 'info', `An intensive period starts ${fmtDay(Math.max(peak.from, today), { wd: true })}`, `${f0(peak.hours)} training hours in ${plural(peak.weeks, 'week')}, ${fmtRange(peak.from, peak.to)}.`, { view: 'workload' });
    const tr = travels(act, { ...range, from: Math.max(range.from, today) }, trainer, s)[0];
    if (tr) push('travel', 'info', `Courses in ${tr.a.location} and ${tr.b.location} on consecutive days`, `You finish on ${fmtDay(tr.day - 1, { wd: true })} and start again on ${fmtDay(tr.day, { wd: true })}. Allow time to travel.`, { view: 'activities', uid: tr.b.uid });
  }
  if (prev) {
    const from = periodNext(monthStart(today), 'month'), to = periodNext(from, 'month') - 1;
    const w = workloadChanges(prev, cur, from, s, to).filter(x => !you || x.trainer === trainer);
    const b = w.reduce((x, y) => x + y.before, 0), n = w.reduce((x, y) => x + y.after, 0);
    if (Math.abs(n - b) >= 1) push('load', 'info', `${you ? 'Your' : 'The team’s'} workload in ${MONTHS[ymd(from).m - 1]} has ${n > b ? 'increased' : 'decreased'} by ${f1(Math.abs(n - b))} hours`, `${f1(b)} h in the file of ${fmtDay(dn(prev.asOf))}, ${f1(n)} h now (${signed(n - b, 1)} h).`, { view: 'changes' });
  }
  if (up && prev) push('up', 'good', `${up.course.name} has gained ${plural(up.delta!, 'registration')} since ${fmtDay(dn(prev.asOf))}`, `Now ${up.course.reg}${up.course.max ? ` of ${up.course.max}, ${pct(fillOf(up.course))} full` : ''}.`, { view: 'changes', uid: up.course.uid });
  if (agg.hours > 0 && agg.hoursBy.face > 0 && agg.hoursBy.face < agg.hours) push('mix', 'info', `Face-to-face training is ${Math.round((agg.hoursBy.face / agg.hours) * 100)}% of ${you ? 'your' : 'the'} scheduled hours`, `${f0(agg.hoursBy.face)} of ${f0(agg.hours)} hours in the selected period.`, { view: 'formats' });
  const rank: Record<Tone, number> = { critical: 0, warning: 1, info: 2, good: 3 };
  return out.sort((x, y) => rank[x.tone] - rank[y.tone]);
}
export const startsIn = (d: number) => (d === 0 ? 'starts today' : d === 1 ? 'starts tomorrow' : d < 0 ? 'has started' : `starts in ${d} days`);

export function reasonFor(c: Linked, today: Day, s: Settings): string {
  const sig = signalOf(c, today, s), left = daysUntil(c, today);
  if (sig === 'critical') return `${pct(fillOf(c))} occupancy is below the ${s.criticalFill}% limit and the course ${startsIn(left)} (limit: ${s.criticalDays} days).`;
  if (sig === 'warning') return `${pct(fillOf(c))} occupancy is below the ${s.warningFill}% target and the course ${startsIn(left)} (limit: ${s.warningDays} days).`;
  if (sig === 'early') return `Below the ${s.warningFill}% target, but more than ${s.warningDays} days remain. A warning is raised on ${fmtDay(dn(c.start) - s.warningDays)} if this does not change.`;
  if (sig === 'over') return `${c.reg! - c.max!} more registered than there are places.`;
  if (sig === 'nodata') return `${c.max === null ? 'Capacity' : 'The number of registrations'} is missing in the file, so occupancy cannot be judged.`;
  return '';
}
/** Suggestions only. The cockpit never recommends cancelling; it points to who should decide and when. */
export function actionsFor(c: Linked, delta: number | null, today: Day, s: Settings): string[] {
  const sig = signalOf(c, today, s), left = daysUntil(c, today), need = neededFor(c, s.warningFill), out: string[] = [];
  if (sig === 'critical' || sig === 'warning') {
    if (sig === 'critical' && left <= 7) out.push('Agree with the training coordinator this week whether the course goes ahead.');
    else if (sig === 'critical') out.push('Raise it with the training coordinator now, while there is still time to act.');
    if (need !== null && need <= 2) out.push(`Only ${plural(need, 'registration')} short: ask registered workshops and managers for a colleague.`);
    else if (left > 5) out.push('Ask for extra promotion to the target group.');
    if (delta !== null && delta < 0) out.push(`Find out why ${plural(-delta, 'participant')} left since the last import.`);
    else if (delta === 0 && left > 5) out.push('No movement since the last import: review whether date, place or format suits the demand.');
    else if (delta !== null && delta > 0) out.push('Registrations are rising. Check again after the next import.');
  }
  if (sig === 'over') out.push('Check room, equipment and group size, or offer the extra participants another date.');
  if (sig === 'nodata') out.push('Ask for capacity and registrations to be filled in before the next export.');
  if (planOf(c, s).hours === null) out.push('Duration is missing, so this course is not part of your training hours.');
  return out;
}
