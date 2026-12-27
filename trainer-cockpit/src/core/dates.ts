/** Calendar dates are handled as whole day numbers (days since 1970-01-01) so that
 *  time zones and daylight saving can never shift a course by a day. */
export type Day = number;
const MS = 86_400_000;

export const fromYMD = (y: number, m: number, d: number): Day | null => {
  const t = Date.UTC(y, m - 1, d);
  const x = new Date(t);
  if (x.getUTCFullYear() !== y || x.getUTCMonth() !== m - 1 || x.getUTCDate() !== d) return null;
  return t / MS;
};
export const ymd = (n: Day) => {
  const x = new Date(n * MS);
  return { y: x.getUTCFullYear(), m: x.getUTCMonth() + 1, d: x.getUTCDate() };
};
const p2 = (n: number) => String(n).padStart(2, '0');
export const iso = (n: Day): string => { const { y, m, d } = ymd(n); return `${y}-${p2(m)}-${p2(d)}`; };
const isoCache = new Map<string, Day>();
export const dn = (s: string): Day => {
  let v = isoCache.get(s);
  if (v === undefined) {
    const m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(s);
    const r = m && fromYMD(+m[1], +m[2], +m[3]);
    if (r === null) throw new Error(`Not a calendar date: ${s}`);
    isoCache.set(s, (v = r));
  }
  return v;
};
export const isIso = (s: unknown): s is string => {
  if (typeof s !== 'string') return false;
  const m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(s);
  return !!m && fromYMD(+m[1], +m[2], +m[3]) !== null;
};
/** Today in the user's local calendar. */
export const localToday = (now = new Date()): Day => fromYMD(now.getFullYear(), now.getMonth() + 1, now.getDate())!;

/** 1 = Monday … 7 = Sunday */
export const dow = (n: Day): number => ((((n + 3) % 7) + 7) % 7) + 1;
export const mondayOf = (n: Day): Day => n - (dow(n) - 1);
export const isoWeek = (n: Day): { y: number; w: number } => {
  const thu = mondayOf(n) + 3;
  const { y } = ymd(thu);
  return { y, w: Math.floor((thu - fromYMD(y, 1, 1)!) / 7) + 1 };
};
export const monthStart = (n: Day): Day => { const { y, m } = ymd(n); return fromYMD(y, m, 1)!; };
export const addMonths = (n: Day, k: number): Day => {
  const { y, m } = ymd(n);
  const i = y * 12 + (m - 1) + k;
  return fromYMD(Math.floor(i / 12), (((i % 12) + 12) % 12) + 1, 1)!;
};
export const quarterStart = (n: Day): Day => { const { y, m } = ymd(n); return fromYMD(y, Math.floor((m - 1) / 3) * 3 + 1, 1)!; };
export const yearStart = (n: Day): Day => fromYMD(ymd(n).y, 1, 1)!;

export type Grain = 'week' | 'month' | 'quarter' | 'year';
export const periodStart = (n: Day, g: Grain): Day =>
  g === 'week' ? mondayOf(n) : g === 'month' ? monthStart(n) : g === 'quarter' ? quarterStart(n) : yearStart(n);
export const periodNext = (s: Day, g: Grain): Day =>
  g === 'week' ? s + 7 : addMonths(s, g === 'month' ? 1 : g === 'quarter' ? 3 : 12);

export const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
export const WD = ['', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
export const WEEKDAYS = ['', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

export const fmtDay = (n: Day, o: { wd?: boolean; y?: boolean } = {}): string => {
  const { y, m, d } = ymd(n);
  return `${o.wd ? WD[dow(n)] + ' ' : ''}${d} ${MON[m - 1]}${o.y ? ' ' + y : ''}`;
};
export const fmtRange = (a: Day, b: Day, y = false): string => {
  if (a === b) return fmtDay(a, { y });
  const A = ymd(a), B = ymd(b);
  if (A.y !== B.y) return `${fmtDay(a, { y })} – ${fmtDay(b, { y })}`;
  if (A.m === B.m) return `${A.d}–${B.d} ${MON[B.m - 1]}${y ? ' ' + B.y : ''}`;
  return `${fmtDay(a)} – ${fmtDay(b, { y })}`;
};
export const fmtPeriod = (s: Day, g: Grain): string => {
  const { y, m } = ymd(s);
  if (g === 'week') return `W${isoWeek(s).w}`;
  if (g === 'month') return `${MON[m - 1]} ${String(y).slice(2)}`;
  if (g === 'quarter') return `Q${Math.floor((m - 1) / 3) + 1} ${y}`;
  return String(y);
};
export const fmtTime = (min: number): string => `${p2(Math.floor(min / 60))}:${p2(min % 60)}`;
