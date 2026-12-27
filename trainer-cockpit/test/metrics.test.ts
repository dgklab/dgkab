import { describe, expect, it } from 'vitest';
import { dn, isoWeek, dow, periodNext } from '../src/core/dates';
import { aggregate, buckets, conflicts, fillOf, intensive, matches, neededFor, noFilters, pct, planOf, rangeOf, signalOf, teaches, travels } from '../src/core/metrics';
import { link } from '../src/core/history';
import { actionsFor } from '../src/core/insights';
import { cleanSettings, makeBackup, readBackup } from '../src/core/backup';
import type { Course } from '../src/core/types';
import { D, H, parse, row, S, snap } from './helpers';

const today = dn('2027-01-10');
const one = (o: Parameters<typeof row>[1]) => parse([row('A', o)]).courses[0];
const all = rangeOf('all', today);
const HT = [...H, 'Start time', 'End time'];

describe('status', () => {
  const sig = (reg: number | null, max: number | null, days: number, s = S) => signalOf({ ...one({}), reg, max, start: new Date((today + days) * 864e5).toISOString().slice(0, 10), end: new Date((today + days) * 864e5).toISOString().slice(0, 10) } as Course, today, s);
  it('matches the example in the brief: 6 of 16, 12 days', () => {
    const c = { ...one({}), reg: 6, max: 16 }; expect(fillOf(c)).toBe(37.5); expect(neededFor(c, 70)).toBe(6); expect(sig(6, 16, 12)).toBe('critical');
  });
  it('applies the limits exactly at their edges', () => {
    expect(sig(4, 10, 14)).toBe('critical'); expect(sig(4, 10, 15)).toBe('warning'); expect(sig(5, 10, 14)).toBe('warning'); expect(sig(6, 10, 30)).toBe('warning'); expect(sig(6, 10, 31)).toBe('early');
    expect(sig(7, 10, 5)).toBe('healthy'); expect(sig(10, 10, 5)).toBe('full'); expect(sig(11, 10, 5)).toBe('over'); expect(sig(0, 10, 0)).toBe('critical'); expect(sig(null, 10, 5)).toBe('nodata'); expect(sig(5, null, 5)).toBe('nodata');
  });
  it('follows changed limits', () => { expect(sig(4, 10, 20, { ...S, criticalDays: 21 })).toBe('critical'); expect(sig(7, 10, 20, { ...S, warningFill: 80 })).toBe('warning'); });
  it('does not lose registrations needed to rounding', () => { for (let m = 1; m <= 200; m++) for (const p of [50, 70, 85]) { const n = neededFor({ reg: 0, max: m }, p)!; expect(n * 100 >= p * m && (n - 1) * 100 < p * m).toBe(true); } });
  it('does not round into a full course', () => { expect(pct(99.96)).toBe('99.9%'); expect(pct(100)).toBe('100%'); expect(pct(37.5)).toBe('37.5%'); });
  it('never suggests cancelling', () => { const l = link([snap([row('A', { reg: 0, start: '2027-01-14' })], '2027-01-05')], {})[0].courses[0]; const a = actionsFor(l, -2, today, S); expect(a.length).toBeGreaterThan(1); expect(a.join()).not.toMatch(/cancel/i); });
});

describe('training days and hours', () => {
  const p = (o: Parameters<typeof row>[1]) => { const pl = planOf(one(o), S); return { n: pl.load.length, h: pl.hours, src: pl.source }; };
  it('handles half days, several days and weekends', () => {
    expect(p({ h: 4 })).toEqual({ n: 1, h: 4, src: 'file' }); expect(p({ start: '2027-01-18', end: '2027-01-20', h: 24 })).toEqual({ n: 3, h: 24, src: 'file' });
    expect(p({ start: '2027-01-21', end: '2027-01-26', h: 32 }).n).toBe(4); // Thu–Tue without the weekend
    expect(p({ start: '2027-01-23', end: '2027-01-23', h: 8 }).n).toBe(1); // a Saturday course still counts
  });
  it('leaves unknown durations unknown', () => { const a = aggregate([one({ h: null })], all, null, today, S); expect(a.hours).toBe(0); expect(a.hoursUnknown).toBe(1); });
  it('converts stated days with the configured full day', () => {
    const c = parse([['A', 'x', D('2027-01-19'), D('2027-01-19'), 'T T', 0.5]], ['ID', 'Course', 'Start', 'End', 'Trainer', 'Days']).courses[0];
    expect(planOf(c, S).hours).toBe(4); expect(planOf(c, { ...S, fullDayHours: 7 }).hours).toBe(3.5);
  });
  it('counts two half-day courses on one date as one calendar day', () => {
    const cs = parse([row('A', { h: 4 }), row('B', { h: 4 })]).courses; const t = aggregate(cs, all, 'Anna Berg', today, S), team = aggregate(cs, all, null, today, S);
    expect([t.days, t.fullDays, t.hours]).toEqual([1, 1, 8]); expect(team.days).toBe(2); expect(team.trainerDays).toBe(1);
  });
  it('splits hours between periods and keeps totals consistent', () => {
    const cs = parse([row('A', { start: '2027-01-28', end: '2027-02-02', h: 32 })]).courses;
    const m = buckets(cs, all, 'month', null, S); expect(m.map(b => b.hours)).toEqual([16, 16]); expect(m.map(b => b.courses)).toEqual([1, 0]);
    expect(aggregate(cs, rangeOf('m:2027-02-01', today), null, today, S).hours).toBe(16);
  });
});

describe('several trainers', () => {
  const cs = parse([row('A', { tr: 'Anna Berg (6h); Erik Lind (2h)' }), row('B', { tr: 'Anna Berg / Erik Lind', start: '2027-01-21' })]).courses;
  it('counts courses and participants once for the team', () => { const a = aggregate(cs, all, null, today, S); expect([a.courses, a.reg, a.capacity, a.hours, a.trainerHours, a.assignments]).toEqual([2, 10, 20, 16, 24, 4]); });
  it('uses each trainer’s own hours', () => { expect(aggregate(cs, all, 'Anna Berg', today, S).hours).toBe(14); expect(aggregate(cs, all, 'erik lind', today, S).hours).toBe(10); });
});

describe('aggregates', () => {
  it('weights the overall fill rate by capacity', () => { const a = aggregate(parse([row('A', { reg: 1, max: 2 }), row('B', { reg: 98, max: 98 })]).courses, all, null, today, S); expect(a.fill).toBe(99); });
  it('leaves incomplete courses out of the fill rate only', () => { const a = aggregate(parse([row('A', { reg: 5, max: 10 }), row('B', { reg: 30, max: null })]).courses, all, null, today, S); expect(a.fill).toBe(50); expect(a.reg).toBe(35); expect(a.capUnknown).toBe(1); });
  it('does not let an overbooked course hide free places', () => { const a = aggregate(parse([row('A', { reg: 14 }), row('B', { reg: 6 })]).courses, all, null, today, S); expect([a.places, a.excess, a.fill]).toEqual([4, 4, 100]); });
  it('excludes cancelled courses', () => { const a = aggregate(parse([row('A', { st: 'Cancelled' }), row('B')]).courses, all, null, today, S); expect([a.courses, a.cancelled, a.reg, a.hours]).toEqual([1, 1, 5, 8]); });
  it('is empty without failing', () => { expect(aggregate([], all, null, today, S).fill).toBeNull(); expect(buckets([], all, 'month', null, S)).toEqual([]); });
  it('combines filters', () => {
    const cs = parse([row('A', { f: 'Online', loc: 'Online' }), row('B', { f: 'Online', tr: 'Erik Lind' }), row('C')]).courses;
    const f = { ...noFilters('upcoming'), format: ['Distance learning'], fillMin: 50, q: 'course' };
    expect(cs.filter(c => matches(c, f, 'Anna Berg', today, S)).map(c => c.id)).toEqual(['A']); expect(teaches(cs[1], 'ERIK LIND')).toBe(true);
    expect(cs.filter(c => matches(c, { ...f, period: 'next7' }, null, today, S))).toEqual([]);
  });
});

describe('conflicts and load', () => {
  const L = (rows: any[], head = H) => link([snap(rows, '2027-01-05', head)], {})[0].courses;
  it('confirms overlaps by time and accepts back-to-back courses', () => {
    expect(conflicts(L([[...row('A'), '09:00', '12:00'], [...row('B'), '11:00', '15:00']], HT), all, S)[0]).toMatchObject({ certain: true, trainer: 'Anna Berg' });
    expect(conflicts(L([[...row('A'), '09:00', '12:00'], [...row('B'), '12:00', '15:00']], HT), all, S)).toEqual([]);
  });
  it('only claims a possible overlap when times are missing', () => { expect(conflicts(L([row('A', { h: 4 }), row('B', { h: 4 })]), all, S)[0].certain).toBe(false); expect(conflicts(L([row('A'), row('B')]), all, S)[0].certain).toBe(true); });
  it('ignores cancelled courses and other trainers', () => { expect(conflicts(L([row('A'), row('B', { st: 'Inställd' }), row('C', { tr: 'Erik Lind' })]), all, S)).toEqual([]); });
  it('finds intensive weeks and travel between sites', () => {
    const cs = L([row('A', { start: '2027-01-18', end: '2027-01-20', h: 24 }), row('B', { start: '2027-01-21', h: 8, loc: 'Stockholm' }), row('C', { start: '2027-01-25', end: '2027-01-28', h: 32 })]);
    expect(intensive(cs, all, 'Anna Berg', S)).toMatchObject([{ weeks: 2, hours: 64 }]); expect(travels(cs, all, 'Anna Berg', S)).toHaveLength(1);
  });
});

it('has a sound calendar', () => {
  expect(isoWeek(dn('2027-01-01'))).toEqual({ y: 2026, w: 53 }); expect(isoWeek(dn('2027-01-04'))).toEqual({ y: 2027, w: 1 }); expect(dow(dn('2026-12-22'))).toBe(2); expect(periodNext(dn('2026-12-01'), 'month')).toBe(dn('2027-01-01'));
  expect(rangeOf('next14', today)).toMatchObject({ from: today, to: today + 14 }); expect(rangeOf('quarter', today)).toMatchObject({ from: dn('2027-01-01'), to: dn('2027-03-31') });
});
describe('backup', () => {
  it('restores exactly what was saved', () => { const s = snap([row('A')], '2027-01-05'); const b = readBackup(makeBackup([s], { ...S, me: 'Anna Berg' })); expect(b.snapshots).toEqual([s]); expect(b.settings.me).toBe('Anna Berg'); });
  it('refuses damaged or foreign files', () => {
    expect(() => readBackup('hello')).toThrow(/not a Trainer/); expect(() => readBackup('{"a":1}')).toThrow(/not a Trainer/);
    const s: any = structuredClone(snap([row('A')], '2027-01-05')); s.courses[0].start = '2027-02-31'; expect(() => readBackup(makeBackup([s], S))).toThrow(/damaged/);
    expect(cleanSettings({ criticalFill: 'x', fullDayHours: -3 })).toMatchObject({ criticalFill: 50, fullDayHours: 8 });
  });
});
