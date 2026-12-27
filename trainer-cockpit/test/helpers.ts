import { writeXlsx, type Out } from '../src/core/xlsx-write';
import { openDraft, parseDraft, toSnapshot, type Draft } from '../src/core/importer';
import { DEFAULTS, type Settings, type Snapshot } from '../src/core/types';
import { dn } from '../src/core/dates';
export const S: Settings = { ...DEFAULTS };
export const H = ['Course ID', 'Course name', 'Start date', 'End date', 'Trainer', 'Max participants', 'Registered', 'Hours', 'Delivery format', 'Location', 'Status'];
export const D = (date: string) => ({ date });
export const book = (rows: Out[][], head: Out[] = H, name = 'Plan') => writeXlsx([{ name, rows: [head, ...rows] }]);
export const draft = (rows: Out[][], head: Out[] = H, file = 'plan.xlsx', s = S): Draft => openDraft(book(rows, head), file, s, dn('2027-01-10'));
export const parse = (rows: Out[][], head: Out[] = H) => parseDraft(draft(rows, head));
let k = 0;
export const snap = (rows: Out[][], asOf: string, head: Out[] = H): Snapshot => { const d = { ...draft(rows, head), asOf }; return { ...toSnapshot(d, parseDraft(d), false), id: `s${++k}` }; };
export const row = (id: string | null, o: Partial<{ name: string; start: string; end: string; tr: string; max: Out; reg: Out; h: Out; f: string; loc: string; st: string }> = {}): Out[] =>
  [id, o.name ?? 'Course ' + id, D(o.start ?? '2027-01-19'), D(o.end ?? o.start ?? '2027-01-19'), o.tr ?? 'Anna Berg', 'max' in o ? o.max : 10, 'reg' in o ? o.reg : 5, 'h' in o ? o.h : 8, o.f ?? 'Classroom', o.loc ?? 'Malmö', o.st ?? 'Planned'];
