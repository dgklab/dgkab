import { describe, expect, it } from 'vitest';
import { dn } from '../src/core/dates';
import { decisionKey, diff, historyOf, link, nextImport, previousOf, workloadChanges, type ChangeType } from '../src/core/history';
import { insights } from '../src/core/insights';
import { matches, noFilters, rangeOf } from '../src/core/metrics';
import { row, S, snap } from './helpers';

const run = (a: any[], b: any[], dec = {}) => { const l = link([snap(a, '2027-01-05'), snap(b, '2027-01-12')], dec); return { l, d: diff(l[0], l[1], dn('2027-01-12'), S) }; };
const types = (d: ReturnType<typeof diff>, id?: string) => d.filter(x => !id || x.course.id === id).map(x => x.type as ChangeType).sort();
const F = { start: '2027-03-02' };

describe('week-on-week changes', () => {
  it('reports each kind of change with before, after and difference', () => {
    const { d } = run([row('A', F), row('B', F), row('C', F), row('D', F), row('E', F), row('G', F)], [row('A', { ...F, reg: 9 }), row('B', { ...F, reg: 2 }), row('C', { start: '2027-03-09' }), row('D', { ...F, tr: 'Erik Lind' }), row('E', { ...F, max: 14 }), row('G', { ...F, st: 'Cancelled' }), row('N', F)]);
    expect(types(d)).toEqual(['added', 'cancelled', 'capacity', 'regDown', 'regUp', 'rescheduled', 'trainer']);
    expect(d.find(x => x.type === 'regUp')).toMatchObject({ before: '5', after: '9', delta: 4 }); expect(d.find(x => x.type === 'rescheduled')!.delta).toBe(7);
  });
  it('does not call a missing course cancelled', () => { const { d } = run([row('A', F), row('B', F)], [row('A', F)]); expect(types(d)).toEqual(['missing']); expect(d[0].note).toMatch(/Not marked as cancelled/); });
  it('separates finished and unreadable courses from missing ones', () => {
    const { d } = run([row('A', { start: '2027-01-07' }), row('B', F), row('C', F)], [row('C', F), ['B', 'Course B', '31.02.2027', null, 'Anna Berg', 10, 5, 8]]);
    expect(types(d)).toEqual(['finished', 'unreadable']);
  });
  it('detects courses entering and leaving critical, including through time alone', () => {
    const x = run([row('A', { start: '2027-01-22', reg: 3 }), row('B', { start: '2027-01-15', reg: 3 })], [row('A', { start: '2027-01-22', reg: 3 }), row('B', { start: '2027-01-15', reg: 8 })]).d;
    expect(types(x, 'A')).toEqual(['critical']); expect(x.find(c => c.type === 'critical')!.note).toMatch(/within 14 days/); expect(types(x, 'B')).toEqual(['regUp', 'uncritical']);
  });
  it('does not report missing numbers as a change to zero', () => { const { d } = run([row('A', F)], [row('A', { ...F, reg: null })]); expect(types(d)).toEqual(['details']); });
  it('finds nothing when nothing changed', () => { expect(run([row('A', F)], [row('A', F)]).d).toEqual([]); });
});

describe('identity', () => {
  it('follows a rescheduled run that shares its course code', () => {
    const a = [row('K', { start: '2027-02-02', reg: 3 }), row('K', { start: '2027-04-06', reg: 1 })], b = [row('K', { start: '2027-02-09', reg: 4 }), row('K', { start: '2027-04-06', reg: 1 })];
    const { d, l } = run(a, b); expect(types(d)).toEqual(['regUp', 'rescheduled']); expect(l[1].courses[0].match).toBe('probable');
  });
  it('does not turn a finished run into the next one', () => { const { d } = run([row('K', { start: '2027-01-07', reg: 9 }), row('K', { start: '2027-04-06', reg: 1 })], [row('K', { start: '2027-04-06', reg: 1 }), row('K', { start: '2027-01-20', reg: 2 })]); expect(types(d)).not.toContain('rescheduled'); });
  it('matches without IDs, and leaves doubtful matches to the user', () => {
    const p = [row(null, { name: 'X', start: '2027-02-02' })], c = [row(null, { name: 'X', start: '2027-02-04' })]; expect(types(run(p, c).d)).toEqual(['rescheduled']);
    const far = [row(null, { name: 'X', start: '2027-03-10' })]; const s1 = snap(p, '2027-01-05'), s2 = snap(far, '2027-01-12');
    const l = link([s1, s2], {}); expect(types(diff(l[0], l[1], dn('2027-01-12'), S))).toEqual(['added', 'missing']);
    const y = link([s1, s2], { [decisionKey(s2.id, s2.courses[0].key, s1.courses[0].key)]: true }); expect(types(diff(y[0], y[1], dn('2027-01-12'), S))).toEqual(['rescheduled']);
  });
  it('keeps history through a gap and when imports arrive out of order', () => {
    const s = [snap([row('A', { ...F, reg: 4 })], '2027-01-19'), snap([row('A', { ...F, reg: 1 })], '2027-01-05'), snap([row('Z', F)], '2027-01-12')];
    const l = link(s, {}); expect(l.map(x => x.asOf)).toEqual(['2027-01-05', '2027-01-12', '2027-01-19']); expect(historyOf(l, 'A').map(p => p.reg)).toEqual([1, 4]);
  });
});

it('compares with the previous week, not with a correction from the same week', () => {
  const l = link([snap([row('A', { ...F, reg: 1 })], '2027-01-05'), snap([row('A', { ...F, reg: 2 })], '2027-01-12'), snap([row('A', { ...F, reg: 3 })], '2027-01-13')], {});
  expect(previousOf(l, l[2], S)!.asOf).toBe('2027-01-05'); expect(previousOf(l, l[0], S)).toBeNull();
});
it('knows when the next import is due', () => {
  const s = snap([row('A')], '2027-01-05'); // a Tuesday
  expect(nextImport(s, dn('2027-01-08'), S)).toEqual({ due: dn('2027-01-12'), late: false }); expect(nextImport(s, dn('2027-01-12'), S)).toEqual({ due: dn('2027-01-12'), late: false }); expect(nextImport(s, dn('2027-01-14'), S)).toEqual({ due: dn('2027-01-12'), late: true });
});
it('compares workload over the same future dates', () => {
  const l = link([snap([row('A', { start: '2027-01-07' }), row('B', F)], '2027-01-05'), snap([row('B', F), row('C', F)], '2027-01-12')], {});
  expect(workloadChanges(l[0], l[1], dn('2027-01-12'), S)).toEqual([{ trainer: 'Anna Berg', before: 8, after: 16, coursesBefore: 1, coursesAfter: 2 }]);
});
it('ranks insights by urgency and stays silent without data', () => {
  const { l, d } = run([row('A', { start: '2027-01-20', reg: 3 })], [row('A', { start: '2027-01-20', reg: 2 }), row('B', { start: '2027-01-20', reg: 1 })]);
  const today = dn('2027-01-12'), base = { range: rangeOf('upcoming', today), trainer: 'Anna Berg', today, s: S, cur: l[1], prev: l[0] };
  const i = insights({ ...base, list: l[1].courses.filter(c => matches(c, noFilters('upcoming'), 'Anna Berg', today, S)), changes: d });
  expect(i[0].tone).toBe('critical'); expect(i.map(x => x.id)).toEqual(expect.arrayContaining(['clash', 'crit', 'near', 'down']));
  expect(insights({ ...base, list: [], changes: [], prev: null })).toEqual([]);
});
