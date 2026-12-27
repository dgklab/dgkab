import { dow, fromYMD, iso, ymd, type Day } from './dates';
import type { Out, OutSheet } from './xlsx-write';
import { importWeek } from './history';

/** Fictional demonstration data, generated around today's date so that it never goes stale.
 *  It is written as real Excel files and goes through the same import as operational data. */
const rng = (seed: number) => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
export const DEMO_TRAINER = 'Anna Lindqvist';
const TRAINERS = [DEMO_TRAINER, 'Jonas Weber', 'Maria Ekström', 'Peter Novák', 'Sofia Brandt', 'Erik Dahl', 'Lena Fischer', 'Oskar Nyman'];
type Tpl = [name: string, category: string, days: number, hours: number, fmt: string, max: number, brands: string[]];
const T: Tpl[] = [
  ['High-voltage systems, level 2', 'Technical', 3, 24, 'Face-to-face', 10, ['Volkswagen', 'Audi', 'Škoda']],
  ['High-voltage awareness', 'Technical', 1, 3.5, 'Distance learning', 20, ['All brands']],
  ['Battery diagnostics and repair', 'Technical', 2, 16, 'Face-to-face', 8, ['Volkswagen', 'Audi']],
  ['Driver assistance calibration', 'Technical', 2, 14, 'Face-to-face', 10, ['Volkswagen', 'Škoda', 'CUPRA']],
  ['Diagnostic methods, foundation', 'Technical', 4, 32, 'Face-to-face', 12, ['Volkswagen', 'Commercial Vehicles']],
  ['Service advisor: customer dialogue', 'Service', 2, 14, 'Hybrid', 14, ['All brands']],
  ['Warranty and claims handling', 'Service', 1, 4, 'Distance learning', 18, ['All brands']],
  ['Workshop planning in practice', 'Service', 1, 8, 'Face-to-face', 14, ['Volkswagen', 'Škoda']],
  ['Electric range: product update', 'Sales', 1, 3, 'Distance learning', 30, ['Volkswagen', 'Audi', 'CUPRA']],
  ['Consultative sales, step 1', 'Sales', 2, 16, 'Face-to-face', 16, ['All brands']],
  ['Leasing and finance essentials', 'Sales', 1, 4, 'Distance learning', 24, ['All brands']],
  ['Leading a service team', 'Leadership', 3, 21, 'Hybrid', 12, ['All brands']],
  ['Coaching conversations', 'Leadership', 1, 7, 'Face-to-face', 12, ['All brands']],
];
const SITES = ['Stockholm', 'Göteborg', 'Malmö'];
interface D { id: string; t: Tpl; brand: string; start: Day; days: number; hours: number; tr: string; loc: string; st: number; final: number; max: number; status: string; lang: string; over?: (r: D, week: number, reg: number) => { reg?: Out; row?: Partial<D>; gone?: boolean } }

/** Weekdays, avoiding the days around Christmas and New Year. */
const off = (d: Day) => { const { m, d: x } = ymd(d); return dow(d) > 5 || (m === 12 && x > 22) || (m === 1 && x < 4) || (m === 1 && x === 6); };
const wd = (d: Day) => { while (off(d)) d++; return d; };
const addWork = (d: Day, n: number) => { while (n > 0) { d++; if (!off(d)) n--; } return d; };
const HEAD = ['Course ID', 'Course name', 'Category', 'Brand', 'Start date', 'End date', 'Start time', 'End time', 'Training hours', 'Trainer', 'Location', 'Delivery format', 'Max participants', 'Registered participants', 'Status', 'Language'];
export interface DemoFile { asOf: string; filename: string; sheets: OutSheet[] }

export function demoFiles(today: Day, weeks = 8): DemoFile[] {
  const R = rng(4711);
  const ri = (a: number, b: number) => a + Math.floor(R() * (b - a + 1));
  const lastTue = importWeek(today, 2);
  const list: D[] = [];
  const busy = new Map(TRAINERS.map(t => [t, new Set<Day>()])); const load = new Map(TRAINERS.map(t => [t, 0]));
  let no = 26100;
  const make = (t: Tpl, start: Day, tr: string[], o: Partial<D> = {}): D => {
    const loc = t[4] === 'Distance learning' ? 'Online' : SITES[ri(0, 2)];
    const d: D = { id: `TA-${++no}`, t, brand: t[6][ri(0, t[6].length - 1)], start, days: t[2], hours: t[3], tr: tr.join('; '), loc, st: t[3] <= 4 && R() > 0.5 ? 780 : 540, final: Math.min(1.1, 0.5 + R() * 0.55), max: t[5], status: 'Planned', lang: R() > 0.8 ? 'English' : 'Swedish', ...o };
    for (let i = 0, x = start; i < d.days; i++, x = addWork(x, 1)) tr.forEach(n => busy.get(n)!.add(x));
    tr.forEach(n => load.set(n, load.get(n)! + d.hours));
    list.push(d); return d;
  };
  const A = DEMO_TRAINER;
  // Scripted situations, so that every feature has something to show.
  const mon = importWeek(today, 1);
  make(T[9], wd(today + 12), [A], { max: 16, final: 0, loc: 'Göteborg', over: (_d, w) => ({ reg: [3, 4, 5, 5, 6, 7, 7, 6][w] ?? 6 }) });
  make(T[5], wd(today + 5), [A], { days: 1, hours: 7, max: 14, loc: 'Stockholm', over: (_d, w) => ({ reg: [4, 6, 7, 9, 10, 12, 13, 14][w] ?? 14 }) });
  const clash = wd(mon + 23);
  make(T[7], clash, [A], { st: 540, max: 14, loc: 'Stockholm', over: (_d, w) => ({ reg: Math.min(9, 2 + w) }) });
  make(T[6], clash, [A], { st: 780, max: 18, over: (_d, w) => ({ reg: Math.min(15, 5 + w * 2), row: w < weeks - 1 ? { start: addWork(clash, 3) } : {} }) });
  make(T[11], wd(mon + 36), [A, 'Oskar Nyman'], { tr: `${A} (14h); Oskar Nyman (7h)`, max: 12, over: (_d, w) => ({ reg: Math.min(10, 1 + w) }) });
  make(T[8], wd(today + 3), ['Jonas Weber'], { max: 30, over: (_d, w) => ({ reg: Math.min(33, 12 + w * 3) }) });
  make(T[12], wd(today + 9), ['Sofia Brandt'], { max: 12, over: () => ({ reg: 0 }) });
  make(T[2], wd(today + 16), ['Maria Ekström'], { max: 8, over: (_d, w) => ({ reg: w === weeks - 1 ? 4 : 5, row: { status: w === weeks - 1 ? 'Cancelled' : 'Planned' } }) });
  make(T[3], wd(today + 27), ['Peter Novák'], { over: (_d, w) => ({ row: w === weeks - 1 ? { tr: 'Erik Dahl' } : {} }) });
  make(T[1], wd(today + 40), ['Lena Fischer'], { over: (_d, w) => ({ gone: w === weeks - 1 }) });
  make(T[10], wd(today + 33), ['Lena Fischer'], { over: (_d, w) => ({ gone: w < weeks - 1 }), final: 0.8 });
  const heavy = importWeek(wd(mon + 49), 1);
  make(T[0], heavy, [A], { loc: 'Stockholm', over: (_d, w) => ({ reg: Math.min(8, 1 + w) }) });
  make(T[3], heavy + 3, [A], { loc: 'Malmö', over: (_d, w) => ({ reg: Math.min(7, w) }) });
  // The wider programme: past, present and the coming months.
  for (let i = 0; i < 92; i++) {
    const t = T[ri(0, T.length - 1)];
    let start = wd(today - 75 + ri(0, 260));
    if (dow(start) + t[2] - 1 > 5) start = importWeek(start, 1);
    if (off(start)) continue;
    const need = Array.from({ length: t[2] }, (_, k) => addWork(start, k));
    const free = TRAINERS.filter(n => need.every(x => !busy.get(n)!.has(x))).sort((a, b) => load.get(a)! - load.get(b)! + (R() - 0.5) * 30);
    if (!free.length) continue;
    make(t, start, R() > 0.88 && free[1] ? free.slice(0, 2) : free.slice(0, 1));
  }
  list.sort((a, b) => a.start - b.start || a.id.localeCompare(b.id));
  const opened = new Map(list.map(d => [d.id, d.over ? 200 : ri(70, 190)]));
  return Array.from({ length: weeks }, (_, w) => {
    const day = lastTue - 7 * (weeks - 1 - w);
    const rows: Out[][] = [];
    for (const d0 of list) {
      const lead = d0.start - day;
      if (lead > opened.get(d0.id)!) continue;
      const curve = Math.max(0, Math.min(1, 1 - Math.max(0, lead - 4) / opened.get(d0.id)!));
      let reg: Out = Math.round(d0.max * d0.final * curve ** 1.6);
      const x = d0.over?.(d0, w, reg);
      if (x?.gone) continue;
      if (x?.reg !== undefined) reg = x.reg;
      const d = { ...d0, ...x?.row };
      const end = addWork(d.start, d.days - 1);
      const perDay = (d.hours / d.days) * 60 + (d.hours / d.days > 5 ? 60 : 0);
      const time = (m: number) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(Math.round(m % 60)).padStart(2, '0')}`;
      const status = d.status !== 'Planned' ? d.status : end < day ? 'Completed' : lead < 10 && (reg as number) / d.max >= 0.5 ? 'Confirmed' : 'Planned';
      rows.push([d.id, d.t[0], d.t[1], d.brand, { date: iso(d.start) }, { date: iso(end) }, time(d.st), time(d.st + perDay), d.hours, d.tr, d.loc, d.t[4], d.max, reg, status, d.lang]);
    }
    if (w === weeks - 1) {
      // Typical imperfections, so the data checks can be seen working.
      const future = rows.filter(r => (r[4] as { date: string }).date > iso(today + 45));
      if (future[0]) future[0][12] = null;
      if (future[1]) future[1][13] = 'tbc by phone';
      if (future[2]) future[2][8] = null;
      if (future[3]) rows.push([...future[3]]);
      const y = ymd(today + 60);
      rows.push([`TA-${no + 1}`, 'Workshop planning in practice', 'Service', 'Volkswagen', `31.02.${fromYMD(y.y, 2, 1)! < today ? y.y + 1 : y.y}`, null, null, null, 8, 'Erik Dahl', 'Malmö', 'Face-to-face', 14, 5, 'Planned', 'Swedish']);
    }
    const date = iso(day);
    return { asOf: date, filename: `DEMO_course_plan_${date}.xlsx`, sheets: [{ name: 'Course plan', header: 2, widths: [11, 36, 12, 20, 12, 12, 10, 10, 14, 34, 12, 18, 16, 22, 12, 10], rows: [[`DEMONSTRATION DATA – fictional courses and trainers – export of ${date}`], [], HEAD, ...rows] }] };
  });
}
