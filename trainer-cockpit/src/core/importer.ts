import { iso, localToday, fromYMD, type Day } from './dates';
import { autoMap, headersAt, locateTable } from './columns';
import { contentHash, fileHash, parseSheet, type ParseOptions, type ParseResult } from './parse';
import { readXlsx, type Sheet } from './xlsx-read';
import type { Settings, Snapshot } from './types';

export interface Draft { filename: string; hash: string; sheets: Sheet[]; sheet: number; opts: ParseOptions; asOf: string; asOfFromName: boolean; remembered: boolean }

/** "Kursplan 2027-01-05.xlsx" or "plan_20270105.xlsx" -> 5 January 2027. Only plausible past dates are used. */
export function dateFromName(name: string, today: Day): string | null {
  for (const m of name.matchAll(/(?<!\d)(20\d\d)[-_. ]?(\d\d)[-_. ]?(\d\d)(?!\d)/g)) { const d = fromYMD(+m[1], +m[2], +m[3]); if (d !== null && d <= today && d > today - 1100) return iso(d); }
  return null;
}
export function openDraft(bytes: Uint8Array, filename: string, s: Settings, today = localToday()): Draft {
  const sheets = readXlsx(bytes);
  const t = locateTable(sheets);
  const named = dateFromName(filename, today);
  return withTable({ filename, hash: fileHash(bytes), sheets, sheet: t.sheet, opts: { mapping: {}, header: t.header, repeat: 'auto', dateOrder: 'auto' }, asOf: named ?? iso(today), asOfFromName: !!named, remembered: false }, t.sheet, t.header, s);
}
export function withTable(d: Draft, sheet: number, header: number, s: Settings): Draft {
  const { mapping, remembered, extras } = autoMap(d.sheets[sheet] ? headersAt(d.sheets[sheet], header) : [], s.mappings);
  return { ...d, sheet, remembered: !!remembered, opts: { mapping, extras, header, repeat: remembered?.repeat ?? 'auto', dateOrder: remembered?.dateOrder ?? 'auto' } };
}
export const parseDraft = (d: Draft): ParseResult => parseSheet(d.sheets[d.sheet], d.opts);
export const toSnapshot = (d: Draft, r: ParseResult, demo: boolean, now = new Date()): Snapshot => ({
  id: `${now.getTime().toString(36)}-${d.hash.slice(0, 8)}`, asOf: d.asOf, importedAt: now.toISOString(), filename: d.filename, sheet: d.sheets[d.sheet].name, fileHash: d.hash, contentHash: contentHash(r.courses),
  demo, rowCount: r.rowCount, courses: r.courses, issues: r.issues, rejected: r.rejected,
});
/** The import that already holds this file or exactly the same data for the same date. */
export const duplicateOf = (snap: Pick<Snapshot, 'fileHash' | 'contentHash' | 'asOf'>, all: Snapshot[]): { snap: Snapshot; same: 'file' | 'data' } | null => {
  const f = all.find(x => x.fileHash === snap.fileHash); if (f) return { snap: f, same: 'file' };
  const c = all.find(x => x.contentHash === snap.contentHash && x.asOf === snap.asOf); if (c) return { snap: c, same: 'data' };
  return null;
};
