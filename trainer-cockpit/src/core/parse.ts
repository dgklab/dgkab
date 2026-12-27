import { dn, fromYMD, iso, dow } from './dates';
import type { Cell, Sheet } from './xlsx-read';
import { cellText, headersAt, norm, type FieldKey, type Mapping } from './columns';
import type { Assignment, Course, CourseStatus, DateOrder, Format, Issue, RepeatMode, Session } from './types';

// ---------- value parsers: return undefined when a value is present but invalid ----------
const EMPTY = /^(|-|–|—|n\/?a|tbd|tba|null|none|\?|saknas|ej satt|k\.?a\.?|#n\/a)$/i;
const MONTH_WORDS: Record<string, number> = {};
[['jan', 'januari', 'january', 'januar'], ['feb', 'februari', 'february', 'februar'], ['mar', 'mars', 'march', 'märz', 'mär'], ['apr', 'april'], ['maj', 'may', 'mai'], ['jun', 'juni', 'june'], ['jul', 'juli', 'july'], ['aug', 'augusti', 'august'], ['sep', 'sept', 'september'], ['okt', 'oct', 'oktober', 'october'], ['nov', 'november'], ['dec', 'dez', 'december', 'dezember']]
  .forEach((ws, i) => ws.forEach(w => { MONTH_WORDS[w] = i + 1; }));

export interface DateRead { day: number; time: number | null; endDay?: number; ambiguous?: boolean; serial?: boolean }
export function readDate(c: Cell | null, order: 'dmy' | 'mdy' = 'dmy'): DateRead | null | undefined {
  if (!c) return null;
  if (c.t === 'd' || (c.t === 'n' && c.v >= 36526 && c.v < 73051)) {
    const day = Math.floor(c.v + 1e-9) - 25569;
    if (day < 10957 || day > 47482) return undefined; // outside 2000–2099
    const min = Math.round((c.v - Math.floor(c.v + 1e-9)) * 1440);
    return { day, time: min > 0 && min < 1440 ? min : null, serial: c.t === 'n' };
  }
  if (c.t === 'n' && c.v >= 20000101 && c.v <= 20991231) return readDate({ t: 's', v: String(c.v) }, order);
  if (c.t !== 's') return undefined;
  const s = c.v.trim();
  if (EMPTY.test(s)) return null;
  const range = /^(\d{4}-\d\d-\d\d)\s*(?:–|—|-|to|till|bis)\s*(\d{4}-\d\d-\d\d)$/i.exec(s);
  if (range) {
    const a = readDate({ t: 's', v: range[1] }), b = readDate({ t: 's', v: range[2] });
    return a && b ? { ...a, endDay: b.day } : undefined;
  }
  const tm = /[T\s,]+(\d{1,2})[:.](\d\d)(?::\d\d(?:\.\d+)?)?\s*(?:Z|[+-]\d\d:?\d\d)?$/.exec(s);
  const time = tm && +tm[1] < 24 && +tm[2] < 60 ? +tm[1] * 60 + +tm[2] : null;
  const body = (tm ? s.slice(0, tm.index) : s).replace(/^(?:mon|tue|wed|thu|fri|sat|sun|mån|tis|ons|tor|fre|lör|sön|mo|di|mi|do|fr|sa|so)\p{L}*\.?,?\s+/iu, '').trim();
  let m: RegExpExecArray | null, day: number | null = null, ambiguous = false;
  if ((m = /^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})$/.exec(body)) || (m = /^(\d{4})(\d\d)(\d\d)$/.exec(body))) day = fromYMD(+m[1], +m[2], +m[3]);
  else if ((m = /^(\d{1,2})([-/.])\s?(\d{1,2})\2\s?(\d{4}|\d\d)$/.exec(body))) {
    const y = m[4].length === 2 ? 2000 + +m[4] : +m[4];
    const mdy = order === 'mdy' && m[2] !== '.';
    day = mdy ? fromYMD(y, +m[1], +m[3]) : fromYMD(y, +m[3], +m[1]);
    ambiguous = m[2] !== '.' && +m[1] <= 12 && +m[3] <= 12 && m[1] !== m[3];
  } else if ((m = /^(\d{1,2})\.?\s+(\p{L}+)\.?,?\s+(\d{4})$/u.exec(body))) { const k = MONTH_WORDS[m[2].toLowerCase()]; day = k ? fromYMD(+m[3], k, +m[1]) : null; }
  else if ((m = /^(\p{L}+)\.?\s+(\d{1,2}),?\s+(\d{4})$/u.exec(body))) { const k = MONTH_WORDS[m[1].toLowerCase()]; day = k ? fromYMD(+m[3], k, +m[2]) : null; }
  if (day === null || day < 10957 || day > 47482) return undefined;
  return { day, time, ambiguous };
}
export function readTime(c: Cell | null): number | null | undefined {
  if (!c) return null;
  if (c.t === 'd' || (c.t === 'n' && c.v >= 0 && c.v < 1)) return Math.round((c.v - Math.floor(c.v)) * 1440) % 1440;
  if (c.t === 'n') return Number.isInteger(c.v) && c.v < 24 ? c.v * 60 : undefined;
  if (c.t !== 's') return undefined;
  if (EMPTY.test(c.v.trim())) return null;
  const m = /^(?:kl\.?\s*)?(\d{1,2})(?:[:.](\d\d))?(?::\d\d)?\s*(am|pm|uhr|h)?$/i.exec(c.v.trim());
  if (!m) return undefined;
  let h = +m[1]; const mi = +(m[2] ?? 0);
  if (/pm/i.test(m[3] ?? '') && h < 12) h += 12;
  if (/am/i.test(m[3] ?? '') && h === 12) h = 0;
  return h < 24 && mi < 60 ? h * 60 + mi : undefined;
}
const readTimeRange = (c: Cell | null): [number, number] | null => {
  if (c?.t !== 's') return null;
  const m = /^(\d{1,2}[:.]\d\d)\s*(?:–|—|-|to|till|bis)\s*(\d{1,2}[:.]\d\d)$/i.exec(c.v.trim());
  if (!m) return null;
  const a = readTime({ t: 's', v: m[1] }), b = readTime({ t: 's', v: m[2] });
  return a != null && b != null ? [a, b] : null;
};
const num = (s: string): number | undefined => {
  const t = s.replace(/[\s\u00a0]/g, '').replace(/^(\d+),(\d+)$/, '$1.$2');
  return /^-?\d+(\.\d+)?$/.test(t) ? +t : undefined;
};
export function readCount(c: Cell | null): number | null | undefined {
  if (!c) return null;
  const v = c.t === 'n' ? c.v : c.t === 's' ? (EMPTY.test(c.v.trim()) ? null : num(c.v)) : undefined;
  if (v === null) return null;
  return v !== undefined && Number.isInteger(v) && v >= 0 && v < 100_000 ? v : undefined;
}
/** Reads "16", "16 h", "2 days", "0,5 dag", "16:00" and Excel durations. */
export function readDuration(c: Cell | null, unit: 'h' | 'd'): { v: number; unit: 'h' | 'd' } | null | undefined {
  if (!c) return null;
  if (c.t === 'd') return unit === 'h' && c.v > 0 && c.v < 60 ? { v: Math.round(c.v * 24 * 100) / 100, unit: 'h' } : undefined;
  let v: number | undefined, u = unit;
  if (c.t === 'n') v = c.v;
  else if (c.t === 's') {
    const s = c.v.trim().toLowerCase();
    if (EMPTY.test(s)) return null;
    const hm = /^(\d{1,3}):(\d\d)$/.exec(s);
    const m = /^([\d.,]+)\s*(h|hrs?|hours?|tim|timmar|timme|t|std|stunden?|d|days?|dag|dagar|tage?|min|minutes?|minuter|minuten)?\.?$/.exec(s);
    if (hm) { v = +hm[1] + +hm[2] / 60; u = 'h'; }
    else if (m) {
      v = num(m[1]);
      if (m[2]) { if (/^m/.test(m[2])) { v = v === undefined ? v : v / 60; u = 'h'; } else u = /^(d|tag)/.test(m[2]) ? 'd' : 'h'; }
    }
  }
  if (v === undefined || v < 0 || (u === 'h' ? v > 2000 : v > 366)) return undefined;
  return { v, unit: u };
}
export function readFormat(raw: string): Format {
  const s = raw.trim();
  if (!s || EMPTY.test(s)) return 'unknown';
  const n = s.toLowerCase();
  if (/hybrid|blended|blandad|mixed/.test(n)) return 'hybrid';
  if (/distan[sc]|online|virtu|remote|web|e-?learn|e-?lärande|digital|teams|zoom|fern|vilt/.test(n)) return 'distance';
  if (/face|f2f|klassrum|class ?room|on-?site|på plats|präsenz|fysisk|physical|in.?person|lärarled|\bilt\b|presence|vor ort|verkstad|workshop/.test(n)) return 'face';
  return `raw:${s}`;
}
export function readStatus(raw: string): CourseStatus {
  const n = raw.toLowerCase().trim();
  if (!n) return 'unknown';
  if (/cancel|inställ|abgesagt|storn|avbok|annul/.test(n)) return 'cancelled';
  if (/not confirmed|unconfirmed|ej bekräft|nicht bestätigt/.test(n)) return 'planned';
  if (/complet|genomför[dt]|finished|slutför|avslut|closed|durchgeführt|abgeschlossen|^done/.test(n)) return 'completed';
  if (/confirm|bekräft|bestätigt|definit/.test(n)) return 'confirmed';
  if (/plan|open|öppen|schedul|offen|tentat|prel/.test(n)) return 'planned';
  return 'unknown';
}
/** "Anna Berg (8h); Erik Lind / Jo Ek" -> three assignments. "Berg, Anna" stays one person. */
export function readTrainers(raw: string): Assignment[] {
  const parts = raw.split(/\s*(?:[;\n|&+/]|\s(?:and|och|und)\s)\s*/i).flatMap(p => {
    const c = p.split(/\s*,\s*/).filter(Boolean);
    return c.length > 1 && c.every(x => /\S\s+\S/.test(x.replace(/\(.*?\)/, ''))) ? c : [p];
  });
  const out: Assignment[] = [];
  for (const p of parts) {
    const m = /^(.*?)\s*\(\s*([\d.,]+)\s*(?:h|hrs?|hours?|tim|timmar|std)\.?\s*\)$/i.exec(p.trim());
    const name = (m ? m[1] : p).replace(/\s+/g, ' ').trim();
    if (!name || EMPTY.test(name)) continue;
    if (!out.some(o => norm(o.name) === norm(name))) out.push({ name, hours: m ? num(m[2]) ?? null : null });
  }
  return out;
}

// ---------- rows -> courses ----------
interface Row {
  n: number; id: string | null; name: string; start: number; end: number; endStated: boolean;
  st: number | null; et: number | null; hours: number | null; days: number | null; max: number | null; reg: number | null;
  trainers: Assignment[]; location: string | null; format: Format; status: CourseStatus; statusRaw: string | null;
  category: string | null; brand: string | null; extra: Record<string, string>;
}
export interface ParseResult {
  courses: Course[]; issues: Issue[]; rejected: string[]; rowCount: number;
  /** IDs that occur with more than one start date, and how they were treated. */
  repeated: { ids: number; mode: 'runs' | 'sessions' } | null;
  dateOrder: 'dmy' | 'mdy';
  ambiguousDates: number;
}
export interface ParseOptions { mapping: Mapping; header: number; repeat: RepeatMode; dateOrder: DateOrder; /** Normalised headings of unrecognised columns the user wants in course details. All others are not read. */ extras?: string[] }

/** A wrongly filled column could hold participants' names. Such text is reported, never repeated or stored. */
const mayName = (v: string) => /@|\p{Lu}[\p{Ll}'’-]+/u.test(v);

const display = (c: Cell | null): string => {
  if (c?.t === 'd') {
    const r = readDate(c);
    if (r) return iso(r.day) + (r.time ? ` ${String(Math.floor(r.time / 60)).padStart(2, '0')}:${String(r.time % 60).padStart(2, '0')}` : '');
  }
  return cellText(c);
};
export const fallbackKey = (name: string, start: string, location: string | null) => `~${norm(name)}|${start}|${norm(location ?? '')}`;

export function parseSheet(sheet: Sheet, o: ParseOptions): ParseResult {
  const { mapping: m } = o;
  const issues: Issue[] = [];
  const headers = headersAt(sheet, o.header);
  const at = (r: (Cell | null)[], k: FieldKey) => (m[k] ? r[m[k]!.col] ?? null : null);
  const body = sheet.rows.map((r, i) => ({ r, n: sheet.rowNums[i] })).slice(o.header + 1).filter(x => x.r.some(c => cellText(c)));

  // Decide day/month order once for the entire file so rows are never read inconsistently.
  let order: 'dmy' | 'mdy' = o.dateOrder === 'mdy' ? 'mdy' : 'dmy';
  let ambiguousDates = 0;
  if (o.dateOrder === 'auto') {
    let dmy = 0, mdy = 0;
    for (const { r } of body) for (const k of ['start', 'end'] as const) {
      const p = /^(\d{1,2})[-/](\d{1,2})[-/]\d{2,4}/.exec(cellText(at(r, k)));
      if (p) { if (+p[1] > 12) dmy++; else if (+p[2] > 12) mdy++; }
    }
    if (mdy && !dmy) order = 'mdy';
    if (mdy || dmy) ambiguousDates = -1; // evidence found, order is certain
  }

  const rows: Row[] = [];
  const rejected = new Set<string>();
  const mappedCols = new Set(Object.values(m).map(x => x!.col));
  const extraCols = headers.filter(h => !mappedCols.has(h.index) && !h.personal && o.extras?.includes(h.norm));
  for (const { r, n } of body) {
    const name = cellText(at(r, 'name')).replace(/\s+/g, ' ');
    const id = display(at(r, 'id')) || null;
    const issue = (sev: Issue['sev'], field: string, value: string | null, msg: string) => issues.push({ sev, row: n, course: name || id, field, value, msg });
    const startCell = at(r, 'start');
    // Totals and footers: no date and nothing that identifies a course.
    if (!cellText(startCell) && (!name || /^(total|totalt|summa|sum|gesamt|summe|grand total)\b/i.test(name)) && !id) {
      if (name) issue('info', 'Row', name, 'Looks like a total line and was ignored.');
      continue;
    }
    const s = readDate(startCell, order);
    if (!name || !s) {
      if (!name) issue('error', 'Course name', null, 'The row has no course name, so it is left out.');
      if (!s) issue('error', 'Start date', display(startCell) || null, s === null ? 'The start date is missing, so the course cannot be placed in time. It is left out.' : 'This is not a valid date. The course is left out rather than guessed.');
      if (id) rejected.add(id);
      if (name) rejected.add(`name:${norm(name)}`);
      continue;
    }
    if (s.ambiguous && ambiguousDates >= 0) ambiguousDates++;
    const e = m.end ? readDate(at(r, 'end'), order) : null;
    let end = s.endDay ?? s.day, endStated = s.endDay !== undefined;
    if (e === undefined) issue('warning', 'End date', display(at(r, 'end')), 'Not a valid date. The course is shown on its start date only.');
    else if (e && e.day < s.day) issue('warning', 'End date', iso(e.day), 'The end date is before the start date. The course is shown on its start date only.');
    else if (e && e.day - s.day > 366) issue('warning', 'End date', iso(e.day), 'The course would last more than a year. The end date is ignored; please check it.');
    else if (e) { end = e.day; endStated = true; }

    const clean = <T,>(v: T | null | undefined, field: string, k: FieldKey, msg: string): T | null => {
      if (v === undefined) { const x = display(at(r, k)); issue('warning', field, mayName(x) ? 'Text, not shown' : x, msg); return null; }
      return v;
    };
    let regCell = at(r, 'reg'); let pairMax: number | null = null;
    const pair = regCell?.t === 's' ? /^\s*(\d+)\s*\/\s*(\d+)\s*$/.exec(regCell.v) : null;
    if (pair) { regCell = { t: 'n', v: +pair[1] }; pairMax = +pair[2]; }
    const reg = clean(readCount(regCell), 'Registered participants', 'reg', 'Not a valid number of participants. Treated as missing, not as zero.');
    let max = clean(readCount(at(r, 'max')), 'Maximum participants', 'max', 'Not a valid capacity. Treated as missing, not as zero.') ?? pairMax;
    if (max === 0) { issue('warning', 'Maximum participants', '0', 'A capacity of zero cannot give a fill rate. Treated as missing.'); max = null; }
    if (m.reg && reg === null && !issues.some(i => i.row === n && i.field === 'Registered participants')) issue('warning', 'Registered participants', null, 'Missing. No fill rate can be calculated.');
    if (m.max && max === null && !issues.some(i => i.row === n && i.field === 'Maximum participants')) issue('warning', 'Maximum participants', null, 'Missing. No fill rate can be calculated.');
    const free = readCount(at(r, 'free'));
    if (free != null && reg !== null && max !== null && free !== Math.max(0, max - reg)) issue('info', 'Available places', String(free), `The file says ${free}, but ${max} − ${reg} gives ${Math.max(0, max - reg)}. The calculated value is used.`);

    let hours: number | null = null, days: number | null = null;
    for (const [k, u, label] of [['hours', 'h', 'Duration in hours'], ['days', 'd', 'Duration in days']] as const) {
      const d = clean(readDuration(at(r, k), u), label, k, 'Not a valid duration. Treated as missing.');
      if (d && d.v === 0) issue('warning', label, '0', 'A duration of zero is treated as missing.');
      else if (d) { if (d.unit === 'h') hours ??= d.v; else days ??= d.v; }
    }
    const span = end - s.day + 1;
    const noDuration = (m.hours || m.days) && hours === null && days === null && !issues.some(i => i.row === n && i.field?.startsWith('Duration'));
    if (hours !== null && hours > span * 24) { issue('warning', 'Duration in hours', String(hours), `${hours} hours cannot fit in ${span} day${span > 1 ? 's' : ''}. Treated as missing.`); hours = null; }
    if (days !== null && Math.ceil(days) > span && endStated) issue('warning', 'Duration in days', String(days), `Longer than the ${span} calendar day${span > 1 ? 's' : ''} between start and end. Please check the dates.`);

    const tr = readTimeRange(at(r, 'startTime'));
    let st = tr ? tr[0] : clean(readTime(at(r, 'startTime')), 'Start time', 'startTime', 'Not a valid time. Ignored.') ?? s.time;
    let et = tr ? tr[1] : clean(readTime(at(r, 'endTime')), 'End time', 'endTime', 'Not a valid time. Ignored.') ?? (e ? e.time : null);
    if (st !== null && et !== null && et <= st) { issue('warning', 'End time', null, 'The end time is not after the start time. Both times are ignored.'); st = et = null; }

    if (noDuration) issue('warning', 'Duration', null, st !== null && et !== null ? 'Missing. Calculated from the start and end times, breaks included.' : 'Missing. The course is left out of training hours.');

    const trainers: Assignment[] = [];
    for (const k of ['trainer', 'trainer2', 'trainer3'] as const) for (const t of readTrainers(cellText(at(r, k)))) if (!trainers.some(x => norm(x.name) === norm(t.name))) trainers.push(t);
    const th = readDuration(at(r, 'trainerHours'), 'h');
    if (th === undefined) issue('warning', 'Hours per trainer', display(at(r, 'trainerHours')), 'Not a valid number of hours. Ignored.');
    else if (th && th.unit === 'h') {
      if (trainers.length === 1) trainers[0].hours ??= th.v;
      else if (trainers.length > 1) issue('info', 'Hours per trainer', String(th.v), 'Several trainers share this row, so the hours cannot be attributed to one of them. Course hours are used.');
    }
    for (const t of trainers) if (t.hours !== null && hours !== null && t.hours > hours) issue('info', 'Hours per trainer', String(t.hours), `${t.name} is assigned more hours than the course lasts. The stated hours are kept.`);
    if (m.trainer && !trainers.length) issue('warning', 'Trainer', null, 'No trainer is assigned.');

    const text = (k: FieldKey) => { const v = display(at(r, k)).replace(/\s+/g, ' '); return EMPTY.test(v) ? null : v; };
    const statusRaw = text('status');
    const status = readStatus(statusRaw ?? '');
    if (statusRaw && status === 'unknown') issue('info', 'Status', statusRaw, 'Unfamiliar status. Shown as written and treated as active.');
    const extra: Record<string, string> = {};
    for (const h of extraCols) { const v = display(r[h.index] ?? null); if (v && !/\S+@\S+\.\S+/.test(v)) extra[h.text] = v.slice(0, 300); }
    rows.push({ n, id, name, start: s.day, end, endStated, st, et, hours, days, max, reg, trainers, location: text('location'), format: readFormat(cellText(at(r, 'format'))), status, statusRaw, category: text('category'), brand: text('brand'), extra });
  }

  // ---------- combine rows that describe the same course ----------
  const note = (sev: Issue['sev'], r: Row, field: string, msg: string, value: string | null = null) => issues.push({ sev, row: r.n, course: r.name, field, value, msg });
  const seen = new Map<string, Row>();
  const unique = rows.filter(r => {
    const { n: _n, ...rest } = r;
    const k = JSON.stringify(rest);
    const first = seen.get(k);
    if (first) { note('warning', r, 'Row', `Exact duplicate of row ${first.n}. Counted once.`); return false; }
    seen.set(k, r); return true;
  });
  const byId = new Map<string, Row[]>();
  for (const r of unique) {
    const k = r.id ? r.id : fallbackKey(r.name, iso(r.start), r.location);
    byId.set(k, [...(byId.get(k) ?? []), r]);
  }
  const occ = (r: Row) => `${r.start}|${r.st ?? ''}`;
  const multi = [...byId.values()].filter(g => g[0].id && new Set(g.map(occ)).size > 1);
  let repeated: ParseResult['repeated'] = null;
  if (multi.length) {
    // A course split over several sessions repeats the same registrations on every row; separate runs rarely do.
    const alike = multi.filter(g => new Set(g.map(r => `${norm(r.name)}|${r.reg}|${r.max}`)).size === 1 && Math.max(...g.map(r => r.end)) - Math.min(...g.map(r => r.start)) <= 120).length;
    const mode = o.repeat !== 'auto' ? o.repeat : alike > multi.length / 2 ? 'sessions' : 'runs';
    repeated = { ids: multi.length, mode };
  }
  const groups: { key: string; rows: Row[] }[] = [];
  for (const [k, g] of byId) {
    if (!g[0].id) {
      // Without an ID, rows are only combined when they plainly describe one course with co-trainers.
      const parts: Row[][] = [];
      for (const r of g) {
        const p = parts.find(p => p[0].reg === r.reg && p[0].max === r.max && p[0].st === r.st && p[0].end === r.end && r.trainers.length && !p.some(x => x.trainers.some(t => r.trainers.some(u => norm(u.name) === norm(t.name)))));
        if (p) p.push(r); else parts.push([r]);
      }
      parts.forEach((p, i) => {
        if (p.length > 1) note('info', p[1], 'Row', `Same course, date and place as row ${p[0].n} with another trainer. Combined into one course with ${p.length} trainers.`);
        if (i) note('warning', p[0], 'Row', `Possible duplicate of row ${parts[0][0].n}: same course, date and place but different details. Kept as a separate course.`);
        groups.push({ key: i ? `${k}#${i + 1}` : k, rows: p });
      });
    } else if (repeated?.mode === 'runs' && new Set(g.map(occ)).size > 1) {
      for (const o of new Set(g.map(occ))) { const p = g.filter(r => occ(r) === o); const sameDay = g.some(r => r.start === p[0].start && occ(r) !== o); groups.push({ key: `${k}@${iso(p[0].start)}${sameDay ? `T${p[0].st}` : ''}`, rows: p }); }
    } else groups.push({ key: k, rows: g });
  }

  const courses = groups.map(({ key, rows: g }): Course => {
    const last = g[g.length - 1];
    const pick = <K extends keyof Row>(f: K, label: string): Row[K] => {
      const vals = g.filter(r => r[f] !== null && r[f] !== 'unknown').map(r => r[f]);
      if (new Set(vals.map(v => (typeof v === 'string' ? norm(v) : v))).size > 1) note('warning', last, label, `Rows ${g.map(r => r.n).join(', ')} describe the same course but disagree (${[...new Set(vals)].join(' / ')}). The last row is used.`);
      return vals.length ? vals[vals.length - 1] : last[f];
    };
    const slots = new Map<string, Row[]>();
    for (const r of g) slots.set(occ(r), [...(slots.get(occ(r)) ?? []), r]);
    const isSessions = slots.size > 1;
    const names = new Map<string, Assignment>();
    for (const r of g) for (const t of r.trainers) {
      const k = norm(t.name); const x = names.get(k);
      if (!x) names.set(k, { ...t });
      else if (t.hours !== null) x.hours = isSessions ? (x.hours ?? 0) + t.hours : t.hours;
    }
    let sessions: Session[] = [];
    let hours: number | null, days: number | null;
    const start = Math.min(...g.map(r => r.start)), end = Math.max(...g.map(r => r.end));
    if (isSessions) {
      const list = [...slots.values()].map(rs => rs[rs.length - 1]).sort((a, b) => a.start - b.start || (a.st ?? 0) - (b.st ?? 0));
      const hs = list.map(r => r.hours), ds = list.map(r => r.days);
      // Some exports repeat the course total on every session row.
      const repeatsTotal = hs[0] !== null && new Set(hs).size === 1 && list.some(r => r.hours! > 12 * (r.end - r.start + 1));
      hours = repeatsTotal ? hs[0] : hs.some(h => h === null) ? null : hs.reduce<number>((a, b) => a + b!, 0);
      const repeatsDays = ds[0] !== null && new Set(ds).size === 1 && list.some(r => r.days! > r.end - r.start + 1);
      days = repeatsDays ? ds[0] : ds.some(d => d === null) ? null : ds.reduce<number>((a, b) => a + b!, 0);
      sessions = list.map(r => ({ start: iso(r.start), end: iso(r.end), startTime: r.st, endTime: r.et, hours: repeatsTotal ? null : r.hours, trainers: [...new Set(slots.get(occ(r))!.flatMap(x => x.trainers.map(t => t.name)))] }));
      note('info', g[0], 'Course ID', `Rows ${g.map(r => r.n).join(', ')} are treated as ${list.length} sessions of one course.${repeatsTotal ? ' The repeated duration is taken as the course total.' : ''}`);
    } else {
      hours = pick('hours', 'Duration in hours'); days = pick('days', 'Duration in days');
      if (g.length > 1 && names.size > 1 && last.id) note('info', g[0], 'Trainer', `Rows ${g.map(r => r.n).join(', ')} are combined into one course with ${names.size} trainers. Participants are counted once.`);
    }
    return {
      key, id: last.id, name: last.name, category: pick('category', 'Course category'), brand: pick('brand', 'Brand'), location: pick('location', 'Location'),
      format: pick('format', 'Delivery format'), start: iso(start), end: iso(end), startTime: isSessions ? null : last.st, endTime: isSessions ? null : last.et,
      hours, days, max: pick('max', 'Maximum participants'), reg: pick('reg', 'Registered participants'), status: pick('status', 'Status'), statusRaw: last.statusRaw,
      trainers: [...names.values()], sessions, extra: Object.assign({}, ...g.map(r => r.extra)), rows: g.map(r => r.n),
    };
  });
  // Same course under two different IDs.
  const twins = new Map<string, Course>();
  for (const c of courses) {
    if (!c.id || c.status === 'cancelled') continue;
    const k = [norm(c.name), c.start, norm(c.location ?? ''), c.startTime ?? '', c.trainers.map(t => norm(t.name)).sort()].join('|');
    const t = twins.get(k);
    if (t && t.id !== c.id) issues.push({ sev: 'warning', row: c.rows[0], course: c.name, field: 'Course ID', value: c.id, msg: `Possible duplicate of ${t.id}: same course, date, place and trainer. Both are kept.` });
    else twins.set(k, c);
  }
  for (const c of courses) {
    if (dow(dn(c.start)) > 5) issues.push({ sev: 'info', row: c.rows[0], course: c.name, field: 'Start date', value: c.start, msg: 'Starts on a weekend. Please check the date.' });
  }
  if (ambiguousDates > 0) issues.unshift({ sev: 'warning', row: null, course: null, field: 'Dates', value: null, msg: `${ambiguousDates} text dates such as 03/04/2027 could be read as day/month or month/day. They are read as ${order === 'dmy' ? 'day/month' : 'month/day'}.` });
  const rank = { error: 0, warning: 1, info: 2 };
  issues.sort((a, b) => rank[a.sev] - rank[b.sev] || (a.row ?? 0) - (b.row ?? 0));
  return { courses, issues, rejected: [...rejected], rowCount: body.length, repeated, dateOrder: order, ambiguousDates: Math.max(0, ambiguousDates) };
}

/** Order-independent fingerprint of the data itself, so a renamed or re-sorted copy is still recognised. */
export function hashText(s: string): string {
  let a = 0xdeadbeef, b = 0x41c6ce57;
  for (let i = 0; i < s.length; i++) { const ch = s.charCodeAt(i); a = Math.imul(a ^ ch, 2654435761); b = Math.imul(b ^ ch, 1597334677); }
  a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909);
  b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909);
  return (b >>> 0).toString(16).padStart(8, '0') + (a >>> 0).toString(16).padStart(8, '0');
}
export const contentHash = (cs: Course[]) =>
  hashText(cs.map(({ rows: _r, extra: _e, ...c }) => JSON.stringify(c)).sort().join('\n'));
export const fileHash = (b: Uint8Array) => { let s = ''; for (let i = 0; i < b.length; i += 8192) s += hashText(String.fromCharCode(...b.subarray(i, i + 8192))); return hashText(s + b.length); };
