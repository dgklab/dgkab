import { dn, dow, fmtDay, localToday, MONTHS, periodNext, periodStart, ymd, type Day, type Grain } from './dates';
import { norm } from './columns';
import type { Course, Format, Linked, Settings } from './types';

// ---------------------------------------------------------------- status
export type Signal = 'critical' | 'warning' | 'over' | 'full' | 'healthy' | 'early' | 'nodata' | 'running' | 'done' | 'cancelled';
export const SIGNALS: Record<Signal, { label: string; rank: number; help: string }> = {
  critical: { label: 'Critical', rank: 0, help: 'Below the critical occupancy limit and starting soon' },
  warning: { label: 'Warning', rank: 1, help: 'Below the occupancy target and starting within the warning window' },
  over: { label: 'Overbooked', rank: 2, help: 'More participants than places' },
  nodata: { label: 'No fill data', rank: 3, help: 'Capacity or registrations are missing in the file' },
  early: { label: 'Below target, early', rank: 4, help: 'Below the occupancy target, but too far from the start to raise a warning' },
  healthy: { label: 'Healthy', rank: 5, help: 'At or above the occupancy target' },
  full: { label: 'Fully booked', rank: 6, help: 'Every place is taken' },
  running: { label: 'In progress', rank: 7, help: 'Started and not finished' },
  done: { label: 'Completed', rank: 8, help: 'The end date has passed' },
  cancelled: { label: 'Cancelled', rank: 9, help: 'Marked as cancelled in the file' },
};
export const fillOf = (c: Pick<Course, 'reg' | 'max'>): number | null => (c.reg === null || !c.max ? null : (c.reg / c.max) * 100);
export const daysUntil = (c: Course, today: Day) => dn(c.start) - today;
export function signalOf(c: Course, today: Day, s: Settings): Signal {
  if (c.status === 'cancelled') return 'cancelled';
  if (c.status === 'completed' || dn(c.end) < today) return 'done';
  const left = daysUntil(c, today);
  if (left < 0) return 'running';
  const f = fillOf(c);
  if (f === null) return 'nodata';
  if (f > 100) return 'over';
  if (f === 100) return 'full';
  if (f < s.criticalFill && left <= s.criticalDays) return 'critical';
  if (f < s.warningFill && left <= s.warningDays) return 'warning';
  return f >= s.warningFill ? 'healthy' : 'early';
}
/** Registrations still needed to reach the occupancy target. */
export const neededFor = (c: Pick<Course, 'reg' | 'max'>, targetPct: number): number | null =>
  c.reg === null || !c.max ? null : Math.max(0, Math.ceil((c.max * targetPct) / 100 - 1e-9) - c.reg);
export const placesLeft = (c: Pick<Course, 'reg' | 'max'>): number | null => (c.reg === null || !c.max ? null : Math.max(0, c.max - c.reg));

// ---------------------------------------------------------------- delivery formats
export type FormatGroup = 'face' | 'distance' | 'hybrid' | 'other';
export const GROUPS: FormatGroup[] = ['face', 'distance', 'hybrid', 'other'];
export const GROUP_LABEL: Record<FormatGroup, string> = { face: 'Face-to-face', distance: 'Distance learning', hybrid: 'Hybrid', other: 'Other or not stated' };
export const formatGroup = (f: Format): FormatGroup => (f === 'face' || f === 'distance' || f === 'hybrid' ? f : 'other');
export const formatLabel = (f: Format): string => (f === 'unknown' ? 'Not stated' : f.startsWith('raw:') ? f.slice(4) : GROUP_LABEL[f as FormatGroup]);
export type ByFormat = Record<FormatGroup, number>;
export const zeroFormat = (): ByFormat => ({ face: 0, distance: 0, hybrid: 0, other: 0 });

// ---------------------------------------------------------------- duration and load
export type HoursSource = 'file' | 'days' | 'times' | null;
/** One calendar day of training. `w` is 1 unless the file gives fewer training days than the date span. */
export interface Load { d: Day; w: number; h: number | null }
interface Plan { load: Load[]; hours: number | null; source: HoursSource; spread: boolean; byTrainer: Map<string, Load[]> }

const spanDays = (a: Day, b: Day, weekends: boolean): Day[] => {
  const out: Day[] = [];
  for (let d = a; d <= b; d++) if (weekends || dow(d) < 6 || d === a || d === b) out.push(d);
  return out;
};
const cache = new WeakMap<Course, { k: string; p: Plan }>();
export function planOf(c: Course, s: Settings): Plan {
  const k = `${s.fullDayHours}|${s.countWeekends}`;
  const hit = cache.get(c);
  if (hit?.k === k) return hit.p;
  const slots = c.sessions.length ? c.sessions : [{ start: c.start, end: c.end, startTime: c.startTime, endTime: c.endTime, hours: null, trainers: [] as string[] }];
  const perDay = new Map<Day, { h: number | null; tr: Set<string> }>();
  const days = slots.map(x => spanDays(dn(x.start), dn(x.end), s.countWeekends));
  const all = [...new Set(days.flat())].sort((a, b) => a - b);

  let hours = c.hours, source: HoursSource = hours === null ? null : 'file';
  if (hours === null && c.days !== null) { hours = c.days * s.fullDayHours; source = 'days'; }
  if (hours === null && slots.every(x => x.startTime !== null && x.endTime !== null)) {
    hours = slots.reduce((a, x, i) => a + ((x.endTime! - x.startTime!) / 60) * days[i].length, 0); source = 'times';
  }
  const known = c.sessions.length > 0 && c.hours !== null && slots.every(x => x.hours !== null);
  slots.forEach((x, i) => days[i].forEach(d => {
    const e = perDay.get(d) ?? { h: null, tr: new Set<string>() };
    if (known) e.h = (e.h ?? 0) + x.hours! / days[i].length;
    x.trainers.forEach(t => e.tr.add(norm(t)));
    perDay.set(d, e);
  }));
  const stated = c.days !== null ? Math.ceil(c.days) : null;
  const spread = !c.sessions.length && stated !== null && stated > 0 && stated < all.length;
  const w = spread ? stated! / all.length : 1;
  const load = all.map(d => ({ d, w, h: known ? perDay.get(d)!.h : hours === null ? null : hours / all.length }));
  const byTrainer = new Map<string, Load[]>();
  for (const t of c.trainers) {
    const k2 = norm(t.name);
    const own = c.sessions.length ? load.filter(l => { const tr = perDay.get(l.d)!.tr; return !tr.size || tr.has(k2); }) : load;
    if (t.hours !== null) {
      const base = own.reduce((a, l) => a + (l.h ?? 0), 0);
      byTrainer.set(k2, own.map(l => ({ ...l, h: base > 0 ? ((l.h ?? 0) / base) * t.hours! : t.hours! / own.length })));
    } else byTrainer.set(k2, own);
  }
  const p = { load, hours, source, spread, byTrainer };
  cache.set(c, { k, p });
  return p;
}
export const loadFor = (c: Course, s: Settings, trainer: string | null): Load[] => {
  const p = planOf(c, s);
  return trainer === null ? p.load : p.byTrainer.get(norm(trainer)) ?? [];
};
export const teaches = (c: Course, trainer: string) => c.trainers.some(t => norm(t.name) === norm(trainer));

// ---------------------------------------------------------------- periods and filters
export interface Range { from: Day; to: Day; label: string }
export const PRESETS: [string, string][] = [
  ['upcoming', 'All upcoming'], ['next7', 'Next 7 days'], ['next14', 'Next 14 days'], ['next30', 'Next 30 days'], ['next90', 'Next 90 days'],
  ['month', 'Current month'], ['quarter', 'Current quarter'], ['year', 'Current year'], ['all', 'Everything in the file'],
];
export const FAR = 60000, PAST = 0;
export function rangeOf(p: string, today: Day = localToday()): Range {
  const label = PRESETS.find(x => x[0] === p)?.[1] ?? '';
  const n = /^next(\d+)$/.exec(p);
  if (n) return { from: today, to: today + +n[1], label };
  if (p === 'all') return { from: PAST, to: FAR, label };
  for (const [k, g] of [['month', 'month'], ['quarter', 'quarter'], ['year', 'year']] as [string, Grain][])
    if (p === k) { const a = periodStart(today, g); return { from: a, to: periodNext(a, g) - 1, label }; }
  const x = /^([mqy]):(\d{4}-\d\d-\d\d)$/.exec(p);
  if (x) {
    const a = dn(x[2]), g: Grain = x[1] === 'm' ? 'month' : x[1] === 'q' ? 'quarter' : 'year';
    const { y, m } = ymd(a);
    return { from: a, to: periodNext(a, g) - 1, label: g === 'month' ? `${MONTHS[m - 1]} ${y}` : g === 'quarter' ? `Q${Math.floor((m - 1) / 3) + 1} ${y}` : `Year ${y}` };
  }
  const c = /^c:(\d{4}-\d\d-\d\d)?:(\d{4}-\d\d-\d\d)?$/.exec(p);
  if (c) {
    const a = c[1] ? dn(c[1]) : PAST, b = c[2] ? dn(c[2]) : FAR;
    return { from: Math.min(a, b), to: Math.max(a, b), label: `${c[1] ? fmtDay(a, { y: true }) : 'Start'} – ${c[2] ? fmtDay(b, { y: true }) : 'onwards'}` };
  }
  return { from: today, to: FAR, label: 'All upcoming' };
}
export interface Filters {
  period: string; q: string;
  category: string[]; brand: string[]; format: string[]; location: string[]; status: string[]; signal: string[];
  fillMin: number | null; fillMax: number | null;
}
export const noFilters = (period: string): Filters => ({ period, q: '', category: [], brand: [], format: [], location: [], status: [], signal: [], fillMin: null, fillMax: null });
export const NONE = 'Not stated';
export function matches(c: Course, f: Filters, trainer: string | null, today: Day, s: Settings): boolean {
  const r = rangeOf(f.period, today);
  if (dn(c.end) < r.from || dn(c.start) > r.to) return false;
  // A long course only counts in a period when at least one of its known training days falls inside it.
  if (c.sessions.length && !planOf(c, s).load.some(l => l.d >= r.from && l.d <= r.to)) return false;
  return matchesAttributes(c, f, trainer, today, s);
}
/** Every filter except the period. Used where the period does not apply, such as the change log. */
export function matchesAttributes(c: Course, f: Filters, trainer: string | null, today: Day, s: Settings): boolean {
  if (trainer !== null && !teaches(c, trainer)) return false;
  if (f.q) { const hay = norm([c.name, c.id, c.location, c.brand, c.category, ...c.trainers.map(t => t.name)].filter(Boolean).join(' ')); if (!norm(f.q).split(' ').every(w => hay.includes(w))) return false; }
  const inList = (l: string[], v: string | null) => !l.length || l.includes(v ?? NONE);
  if (!inList(f.category, c.category) || !inList(f.brand, c.brand) || !inList(f.location, c.location) || !inList(f.format, formatLabel(c.format)) || !inList(f.status, c.status)) return false;
  if (f.signal.length && !f.signal.includes(signalOf(c, today, s))) return false;
  if (f.fillMin !== null || f.fillMax !== null) { const v = fillOf(c); if (v === null || v < (f.fillMin ?? 0) || v > (f.fillMax ?? Infinity)) return false; }
  return true;
}

// ---------------------------------------------------------------- aggregates
export interface Agg {
  courses: number; upcoming: number; done: number; cancelled: number;
  reg: number; regUnknown: number;
  /** Fill rate is only built from courses where both figures are known. */
  fillReg: number; capacity: number; capUnknown: number; fill: number | null; places: number; excess: number;
  signal: Record<Signal, number>;
  /** Hours in the period. Trainer scope: that trainer's hours. Team scope: each course once. */
  hours: number; hoursBy: ByFormat; hoursUnknown: number; hoursDerived: number;
  /** Trainer scope: distinct calendar days. Team scope: each course's training days, added up. */
  days: number; daysBy: ByFormat;
  fullDays: number;
  /** Every trainer's own days/hours added up, so a course with two trainers counts twice here only. */
  trainerDays: number; trainerHours: number; assignments: number;
  coursesBy: ByFormat; regBy: ByFormat;
}
const inR = (r: Range) => (l: Load) => l.d >= r.from && l.d <= r.to;
/** Distinct days: two courses on the same day count as one day. */
export function distinctDays(loads: Load[]): number {
  const m = new Map<Day, number>();
  for (const l of loads) m.set(l.d, Math.max(m.get(l.d) ?? 0, l.w));
  return Math.round([...m.values()].reduce((a, b) => a + b, 0) * 10) / 10;
}
export function aggregate(list: Course[], r: Range, trainer: string | null, today: Day, s: Settings): Agg {
  const a: Agg = {
    courses: 0, upcoming: 0, done: 0, cancelled: 0, reg: 0, regUnknown: 0, fillReg: 0, capacity: 0, capUnknown: 0, fill: null, places: 0, excess: 0,
    signal: Object.fromEntries(Object.keys(SIGNALS).map(k => [k, 0])) as Record<Signal, number>,
    hours: 0, hoursBy: zeroFormat(), hoursUnknown: 0, hoursDerived: 0, days: 0, daysBy: zeroFormat(), fullDays: 0,
    trainerDays: 0, trainerHours: 0, assignments: 0, coursesBy: zeroFormat(), regBy: zeroFormat(),
  };
  const f = inR(r);
  const mine: Load[] = []; const mineBy: Record<FormatGroup, Load[]> = { face: [], distance: [], hybrid: [], other: [] };
  const perTrainer = new Map<string, Load[]>();
  for (const c of list) {
    const sig = signalOf(c, today, s);
    a.signal[sig]++;
    if (sig === 'cancelled') { a.cancelled++; continue; }
    const g = formatGroup(c.format);
    a.courses++; a.coursesBy[g]++;
    if (sig === 'done') a.done++; else a.upcoming++;
    if (c.reg === null) a.regUnknown++; else { a.reg += c.reg; a.regBy[g] += c.reg; }
    if (fillOf(c) === null) a.capUnknown++;
    else { a.fillReg += c.reg!; a.capacity += c.max!; a.places += placesLeft(c)!; a.excess += Math.max(0, c.reg! - c.max!); }
    const p = planOf(c, s);
    const own = loadFor(c, s, trainer).filter(f);
    if (own.some(l => l.h === null)) a.hoursUnknown++;
    if (p.source === 'days' || p.source === 'times') a.hoursDerived++;
    const h = own.reduce((x, l) => x + (l.h ?? 0), 0);
    a.hours += h; a.hoursBy[g] += h;
    if (trainer !== null) { mine.push(...own); mineBy[g].push(...own); }
    else { const d = distinctDays(own); a.days += d; a.daysBy[g] += d; }
    for (const t of c.trainers) {
      const k = norm(t.name); const l = loadFor(c, s, t.name).filter(f);
      a.assignments++; a.trainerHours += l.reduce((x, y) => x + (y.h ?? 0), 0);
      perTrainer.set(k, [...(perTrainer.get(k) ?? []), ...l]);
    }
  }
  if (trainer !== null) { a.days = distinctDays(mine); for (const g of GROUPS) a.daysBy[g] = distinctDays(mineBy[g]); }
  for (const l of perTrainer.values()) a.trainerDays += distinctDays(l);
  a.fullDays = a.hours / s.fullDayHours;
  a.fill = a.capacity ? (a.fillReg / a.capacity) * 100 : null;
  return a;
}

export interface Bucket { start: Day; hours: number; hoursBy: ByFormat; days: number; daysBy: ByFormat; courses: number; coursesBy: ByFormat; reg: number; regBy: ByFormat }
/** Splits a period into weeks, months, quarters or years. Hours and days land where the training
 *  takes place; a course and its participants are counted once, in the bucket of its first day in the period. */
export function buckets(list: Course[], r: Range, g: Grain, trainer: string | null, s: Settings): Bucket[] {
  const f = inR(r);
  const items = list.filter(c => c.status !== 'cancelled').map(c => ({ c, l: loadFor(c, s, trainer).filter(f) })).filter(x => x.l.length);
  if (!items.length) return [];
  let lo = Infinity, hi = -Infinity;
  for (const { l } of items) { lo = Math.min(lo, l[0].d); hi = Math.max(hi, l[l.length - 1].d); }
  if (r.from > PAST) lo = r.from;
  if (r.to < FAR) hi = r.to;
  const out: Bucket[] = []; const idx = new Map<Day, number>();
  for (let p = periodStart(lo, g); p <= hi; p = periodNext(p, g)) { idx.set(p, out.length); out.push({ start: p, hours: 0, hoursBy: zeroFormat(), days: 0, daysBy: zeroFormat(), courses: 0, coursesBy: zeroFormat(), reg: 0, regBy: zeroFormat() }); }
  const dayLoads: Load[][] = out.map(() => []); const dayLoadsBy = out.map(() => ({ face: [], distance: [], hybrid: [], other: [] }) as Record<FormatGroup, Load[]>);
  for (const { c, l } of items) {
    const fg = formatGroup(c.format);
    const first = out[idx.get(periodStart(l[0].d, g))!];
    first.courses++; first.coursesBy[fg]++; first.reg += c.reg ?? 0; first.regBy[fg] += c.reg ?? 0;
    const per = new Map<number, Load[]>();
    for (const x of l) { const i = idx.get(periodStart(x.d, g))!; out[i].hours += x.h ?? 0; out[i].hoursBy[fg] += x.h ?? 0; per.set(i, [...(per.get(i) ?? []), x]); }
    for (const [i, xs] of per) {
      if (trainer !== null) { dayLoads[i].push(...xs); dayLoadsBy[i][fg].push(...xs); }
      else { const d = distinctDays(xs); out[i].days += d; out[i].daysBy[fg] += d; }
    }
  }
  if (trainer !== null) out.forEach((b, i) => { b.days = distinctDays(dayLoads[i]); for (const x of GROUPS) b.daysBy[x] = distinctDays(dayLoadsBy[i][x]); });
  return out;
}
export const trainersIn = (list: Course[]): string[] => {
  const m = new Map<string, string>();
  for (const c of list) for (const t of c.trainers) if (!m.has(norm(t.name))) m.set(norm(t.name), t.name);
  return [...m.values()].sort((a, b) => a.localeCompare(b));
};

// ---------------------------------------------------------------- conflicts, travel and intensive weeks
export interface Conflict { trainer: string; a: Linked; b: Linked; days: Day[]; certain: boolean; why: string }
export function conflicts(list: Linked[], r: Range, s: Settings): Conflict[] {
  const out: Conflict[] = [];
  const act = list.filter(c => c.status !== 'cancelled');
  for (const t of trainersIn(act)) {
    const cs = act.filter(c => teaches(c, t)).map(c => ({ c, l: loadFor(c, s, t).filter(inR(r)) })).filter(x => x.l.length).sort((x, y) => x.l[0].d - y.l[0].d);
    for (let i = 0; i < cs.length; i++) for (let j = i + 1; j < cs.length; j++) {
      const [x, y] = [cs[i], cs[j]];
      const yd = new Map(y.l.map(l => [l.d, l]));
      const shared = x.l.filter(l => yd.has(l.d));
      if (!shared.length) continue;
      const timed = [x.c, y.c].every(c => (c.sessions.length ? c.sessions.every(z => z.startTime !== null && z.endTime !== null) : c.startTime !== null && c.endTime !== null));
      const slot = (c: Course, d: Day): [number, number][] => (c.sessions.length ? c.sessions.filter(z => dn(z.start) <= d && dn(z.end) >= d).map(z => [z.startTime!, z.endTime!] as [number, number]) : [[c.startTime!, c.endTime!]]);
      let days = shared.map(l => l.d), certain: boolean, why: string;
      const spread = planOf(x.c, s).spread || planOf(y.c, s).spread;
      if (timed) {
        days = days.filter(d => slot(x.c, d).some(([a, b]) => slot(y.c, d).some(([p, q]) => a < q && p < b)));
        if (!days.length) continue;
        certain = !spread; why = 'The scheduled times overlap';
      } else {
        const both = Math.max(...shared.map(l => (l.h ?? 0) + (yd.get(l.d)!.h ?? 0)));
        const known = shared.every(l => l.h !== null && yd.get(l.d)!.h !== null);
        certain = known && both > s.fullDayHours + 1 && !spread;
        why = certain ? `Together ${Math.round(both * 10) / 10} h on one day` : 'Same day, but the file has no times to confirm an overlap';
      }
      if (spread) why = 'Exact training days are not stated for one of the courses';
      out.push({ trainer: t, a: x.c, b: y.c, days, certain, why });
    }
  }
  return out.sort((a, b) => Number(b.certain) - Number(a.certain) || a.days[0] - b.days[0]);
}
export interface Travel { trainer: string; a: Linked; b: Linked; day: Day }
/** Face-to-face courses on consecutive days in different places. */
export function travels(list: Linked[], r: Range, trainer: string, s: Settings): Travel[] {
  const cs = list.filter(c => c.status !== 'cancelled' && teaches(c, trainer) && c.format === 'face' && c.location).map(c => ({ c, l: loadFor(c, s, trainer).filter(inR(r)) })).filter(x => x.l.length && !planOf(x.c, s).spread);
  return cs.flatMap(x => cs.filter(y => y.l[0].d === x.l[x.l.length - 1].d + 1 && norm(y.c.location!) !== norm(x.c.location!)).map(y => ({ trainer, a: x.c, b: y.c, day: y.l[0].d })));
}
export interface Peak { from: Day; to: Day; hours: number; weeks: number }
/** Consecutive weeks at or above the intensive-week limit. */
export function intensive(list: Course[], r: Range, trainer: string, s: Settings): Peak[] {
  const out: Peak[] = [];
  for (const b of buckets(list, r, 'week', trainer, s)) if (b.hours >= s.intensiveHours - 1e-9) {
    const p = out[out.length - 1];
    if (p && p.to + 1 === b.start) { p.to += 7; p.hours += b.hours; p.weeks++; } else out.push({ from: b.start, to: b.start + 6, hours: b.hours, weeks: 1 });
  }
  return out;
}

// ---------------------------------------------------------------- number formatting
export const f0 = (n: number) => Math.round(n).toLocaleString('en-GB');
export const f1 = (n: number) => (Math.round(n * 10) / 10).toLocaleString('en-GB', { maximumFractionDigits: 1 });
/** Never rounds 99.6 % up to a "full" 100 %, or 100.4 % down to it. */
export const pct = (n: number | null): string => { if (n === null) return '–'; const v = Math.round(n * 10) / 10; if (v === 100 && n !== 100) return n < 100 ? '99.9%' : '100.1%'; return (v % 1 ? v.toFixed(1) : String(v)) + '%'; };
export const signed = (n: number, d = 0) => { const v = d ? f1(Math.abs(n)) : f0(Math.abs(n)); return n > 0 ? `+${v}` : n < 0 ? `−${v}` : '±0'; };
export const plural = (n: number, w: string, p = w + 's') => `${typeof n === 'number' ? f1(n) : n} ${n === 1 ? w : p}`;
