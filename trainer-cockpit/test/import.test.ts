import { describe, expect, it } from 'vitest';
import ExcelJS from 'exceljs';
import { readXlsx } from '../src/core/xlsx-read';
import { autoMap, headersAt, looksPersonal, toSaved } from '../src/core/columns';
import { contentHash, readCount, readDate, readDuration, readFormat, readStatus, readTime, readTrainers } from '../src/core/parse';
import { dateFromName, duplicateOf, openDraft, parseDraft, toSnapshot } from '../src/core/importer';
import { demoFiles } from '../src/core/demo';
import { writeXlsx } from '../src/core/xlsx-write';
import { dn, iso } from '../src/core/dates';
import { book, D, draft, H, parse, row, S } from './helpers';

const s = (v: string) => ({ t: 's' as const, v });
const day = (v: string, o: 'dmy' | 'mdy' = 'dmy') => { const r = readDate(s(v), o); return r ? iso(r.day) : r; };

describe('reading workbooks', () => {
  it('reads a workbook written by another library: dates, times, shared strings, formulas, booleans, several sheets', async () => {
    const wb = new ExcelJS.Workbook();
    wb.addWorksheet('Read me').addRow(['Nothing here']);
    const ws = wb.addWorksheet('Kursplan');
    ws.addRow(['Kursplan vecka 1']); ws.addRow([]);
    ws.addRow(['Kursnr', 'Kursnamn', 'Startdatum', 'Slutdatum', 'Utbildare', 'Max antal', 'Antal anmälda', 'Antal dagar', 'Kursform', 'Starttid']);
    ws.addRow(['K1', 'Högvolt & säkerhet <steg 2>', new Date(Date.UTC(2027, 0, 18)), new Date(Date.UTC(2027, 0, 20)), 'Åsa Öberg', 12, { formula: '3+4', result: 7 }, 2.5, 'Klassrum', new Date(Date.UTC(1899, 11, 30, 9, 30))]);
    ws.getColumn(3).numFmt = 'dd.mm.yyyy'; ws.getColumn(10).numFmt = 'hh:mm';
    const d = openDraft(new Uint8Array(await wb.xlsx.writeBuffer() as ArrayBuffer), 'x.xlsx', S);
    expect(d.sheets[d.sheet].name).toBe('Kursplan');
    expect(d.sheets[d.sheet].rowNums[d.opts.header]).toBe(3);
    const r = parseDraft(d);
    expect(r.courses[0]).toMatchObject({ id: 'K1', name: 'Högvolt & säkerhet <steg 2>', start: '2027-01-18', end: '2027-01-20', max: 12, reg: 7, days: 2.5, hours: null, format: 'face', startTime: 570 });
    expect(r.issues).toEqual([]);
  });
  it('round-trips its own files', () => {
    const [sh] = readXlsx(writeXlsx([{ name: 'A', rows: [['h'], ['=1+1 & "x"'], [3.5], [D('2027-02-28')]] }]));
    expect(sh.rows.map(r => r[0])).toEqual([{ t: 's', v: 'h' }, { t: 's', v: '=1+1 & "x"' }, { t: 'n', v: 3.5 }, { t: 'd', v: dn('2027-02-28') + 25569 }]);
  });
  it.each([[new Uint8Array([]), /empty/], [new TextEncoder().encode('a;b;c;d'), /not an Excel/], [new Uint8Array([0xd0, 0xcf, 1, 1, 1]), /older \.xls/], [new Uint8Array([0x50, 0x4b, 3, 4, 9, 9]), /damaged/]])('explains unusable files', (b, m) => { expect(() => readXlsx(b)).toThrow(m); });
});

describe('values', () => {
  it('reads dates in the forms people type, and rejects impossible ones', () => {
    expect(day('2027-01-05')).toBe('2027-01-05'); expect(day('05.01.2027')).toBe('2027-01-05'); expect(day('5/1/2027')).toBe('2027-01-05'); expect(day('1/5/2027', 'mdy')).toBe('2027-01-05');
    expect(day('5 januari 2027')).toBe('2027-01-05'); expect(day('Tue 5 Jan 2027')).toBe('2027-01-05'); expect(day('5. März 2027')).toBe('2027-03-05'); expect(day('2027-01-05 08:30')).toBe('2027-01-05'); expect(day('20270105')).toBe('2027-01-05');
    for (const x of ['31.02.2027', '2027-13-01', 'next week', '99/99/2027']) expect(day(x)).toBeUndefined();
    expect(day('tbd')).toBeNull();
    expect(readDate({ t: 'e', v: '#REF!' })).toBeUndefined();
  });
  it('keeps zero, missing and invalid apart', () => {
    expect(readCount({ t: 'n', v: 0 })).toBe(0); expect(readCount(null)).toBeNull(); expect(readCount(s('n/a'))).toBeNull();
    for (const c of [s('many'), { t: 'n' as const, v: -2 }, { t: 'n' as const, v: 4.5 }]) expect(readCount(c)).toBeUndefined();
  });
  it('reads durations with units', () => {
    expect(readDuration(s('2 days'), 'h')).toEqual({ v: 2, unit: 'd' }); expect(readDuration(s('0,5 dag'), 'h')).toEqual({ v: .5, unit: 'd' }); expect(readDuration(s('7,5 tim'), 'd')).toEqual({ v: 7.5, unit: 'h' });
    expect(readDuration({ t: 'd', v: 1.5 }, 'h')).toEqual({ v: 36, unit: 'h' }); expect(readDuration(s('long'), 'h')).toBeUndefined(); expect(readTime(s('kl 13:15'))).toBe(795); expect(readTime(s('26:00'))).toBeUndefined();
  });
  it('recognises formats and status in three languages, and keeps unknown formats', () => {
    expect(['Distansutbildning', 'Virtuellt klassrum', 'Webinar', 'Live online'].map(readFormat)).toEqual(Array(4).fill('distance'));
    expect(['Präsenz', 'Classroom', 'Lärarledd', 'Face-to-face'].map(readFormat)).toEqual(Array(4).fill('face'));
    expect(readFormat('Blended')).toBe('hybrid'); expect(readFormat('Simulator')).toBe('raw:Simulator'); expect(readFormat('')).toBe('unknown');
    expect(['Inställd', 'Abgesagt', 'Canceled'].map(readStatus)).toEqual(Array(3).fill('cancelled')); expect(readStatus('Genomförs')).toBe('unknown'); expect(readStatus('Genomförd')).toBe('completed'); expect(readStatus('Unconfirmed')).toBe('planned');
  });
  it('splits trainers without breaking "Surname, First name"', () => {
    expect(readTrainers('Anna Berg (8h); Erik Lind').map(t => [t.name, t.hours])).toEqual([['Anna Berg', 8], ['Erik Lind', null]]);
    expect(readTrainers('Berg, Anna')).toHaveLength(1); expect(readTrainers('Anna Berg, Erik Lind')).toHaveLength(2); expect(readTrainers('Anna Berg och Erik Lind')).toHaveLength(2); expect(readTrainers('TBD')).toHaveLength(0);
  });
});

describe('columns', () => {
  it('follows confirmed columns when the layout changes', () => {
    const d1 = draft([row('A')], ['Nr X', 'Rubrik Y', ...H.slice(2)]);
    expect(d1.opts.mapping.name).toBeUndefined();
    const m = { ...d1.opts.mapping, id: { col: 0, how: 'manual' as const }, name: { col: 1, how: 'manual' as const } };
    const saved = toSaved(m, headersAt(d1.sheets[0], 0), 'auto', 'auto');
    const head2 = ['Comment', ...H.slice(2), 'Rubrik Y', 'Nr X'];
    const r2 = ['hello', ...row('A').slice(2), 'Title', 'A'];
    const d2 = draft([r2], head2, 'p.xlsx', { ...S, mappings: [saved] });
    expect(d2.opts.mapping.name).toEqual({ col: 10, how: 'remembered' }); expect(d2.opts.mapping.id).toEqual({ col: 11, how: 'remembered' });
    expect(parseDraft(d2).courses[0]).toMatchObject({ id: 'A', name: 'Title' });
  });
  it('never reads columns that identify participants', () => {
    expect(['Participant names', 'E-mail', 'Deltagarlista', 'Personnummer'].map(looksPersonal)).toEqual([true, true, true, true]);
    expect(['Participants', 'Max participants', 'Antal deltagare', 'Trainer name'].map(looksPersonal)).toEqual([false, false, false, false]);
    const c = parse([[...row('A'), 'Kim Doe', 'x@y.se']], [...H, 'Participant names', 'Notes']).courses[0];
    expect(c.extra).toEqual({});
  });
  it('does not take "Max participants" for registrations', () => {
    const { mapping } = autoMap(headersAt(readXlsx(book([], H))[0], 0), []);
    expect(mapping.max!.col).toBe(5); expect(mapping.reg!.col).toBe(6);
  });
});

describe('validation', () => {
  it('leaves out rows without a usable date and never invents values', () => {
    const r = parse([row('A'), ['B', 'Bad date', '31.02.2027', null, 'X Y', 10, 5, 8], ['C', 'No date', null, null, 'X Y', 10, 5, 8], row('D', { reg: 'many', max: 0, h: 'long' })]);
    expect(r.courses.map(c => c.id)).toEqual(['A', 'D']); expect(r.rejected).toContain('B'); expect(r.rejected).toContain('C');
    expect(r.courses[1]).toMatchObject({ reg: null, max: null, hours: null }); expect(r.issues.filter(i => i.sev === 'error')).toHaveLength(2);
  });
  it('keeps zero registrations as zero', () => { expect(parse([row('A', { reg: 0 })]).courses[0].reg).toBe(0); });
  it('ignores total lines and an end before the start', () => {
    const r = parse([row('A', { start: '2027-01-20', end: '2027-01-18' }), [null, 'Total', null, null, null, 10, 5]]);
    expect(r.courses).toHaveLength(1); expect(r.courses[0].end).toBe('2027-01-20'); expect(r.issues.some(i => i.field === 'End date' && i.sev === 'warning')).toBe(true);
  });
  it('decides day/month order from the whole file', () => {
    const f = (a: string, b: string) => parse([['A', 'x', a], ['B', 'y', b]]);
    expect(f('03/04/2027', '13/04/2027').courses[0].start).toBe('2027-04-03'); expect(f('03/04/2027', '04/13/2027').courses[0].start).toBe('2027-03-04');
    expect(f('03/04/2027', '05/06/2027').issues[0].msg).toMatch(/could be read/);
  });
});

describe('duplicates and combined rows', () => {
  it('counts an exact duplicate once', () => { const r = parse([row('A'), row('A')]); expect(r.courses).toHaveLength(1); expect(r.issues[0].msg).toMatch(/duplicate/); });
  it('combines one row per trainer into one course', () => {
    const r = parse([row('A', { tr: 'Anna Berg' }), row('A', { tr: 'Erik Lind' })]);
    expect(r.courses).toHaveLength(1); expect(r.courses[0].trainers.map(t => t.name)).toEqual(['Anna Berg', 'Erik Lind']); expect(r.courses[0].reg).toBe(5);
  });
  it('reports rows that disagree', () => { const r = parse([row('A', { reg: 5 }), row('A', { reg: 7 })]); expect(r.courses[0].reg).toBe(7); expect(r.issues.some(i => /disagree/.test(i.msg))).toBe(true); });
  it('tells several sessions from several runs of a course code', () => {
    const ses = parse([row('A', { start: '2027-01-19' }), row('A', { start: '2027-01-26' })]);
    expect(ses.courses).toHaveLength(1); expect(ses.courses[0]).toMatchObject({ hours: 16, start: '2027-01-19', end: '2027-01-26' });
    const runs = parse([row('A', { start: '2027-01-19', reg: 3 }), row('A', { start: '2027-03-02', reg: 9 })]);
    expect(runs.repeated).toEqual({ ids: 1, mode: 'runs' }); expect(runs.courses.map(c => c.key)).toEqual(['A@2027-01-19', 'A@2027-03-02']);
  });
  it('flags the same course under two IDs, and combines co-trainers without IDs', () => {
    expect(parse([row('A', { name: 'X' }), row('B', { name: 'X' })]).issues.some(i => /Possible duplicate/.test(i.msg))).toBe(true);
    expect(parse([row(null, { name: 'X', tr: 'Anna Berg' }), row(null, { name: 'X', tr: 'Erik Lind' })]).courses).toHaveLength(1);
    expect(parse([row(null, { name: 'X', reg: 1 }), row(null, { name: 'X', reg: 2 })]).courses).toHaveLength(2);
  });
  it('recognises the same file and the same data in another order', () => {
    const a = draft([row('A'), row('B')]), b = { ...draft([row('B'), row('A')], H, 'renamed.xlsx') };
    const sa = toSnapshot(a, parseDraft(a), false), sb = toSnapshot(b, parseDraft(b), false);
    expect(sa.fileHash).not.toBe(sb.fileHash); expect(contentHash(sa.courses)).toBe(contentHash(sb.courses));
    expect(duplicateOf(sa, [sa])?.same).toBe('file'); expect(duplicateOf(sb, [sa])?.same).toBe('data');
  });
});

it('reads the data date from the file name only when plausible', () => {
  const t = dn('2027-01-10');
  expect(dateFromName('Kursplan_2027-01-05.xlsx', t)).toBe('2027-01-05'); expect(dateFromName('plan20270105.xlsx', t)).toBe('2027-01-05');
  expect(dateFromName('plan 2027-02-05.xlsx', t)).toBeNull(); expect(dateFromName('report 12345678.xlsx', t)).toBeNull();
});
it('imports every demonstration file on any day of the year', () => {
  for (const d of ['2026-12-27', '2027-02-28', '2027-07-01', '2028-02-29', '2027-12-31']) for (const f of demoFiles(dn(d))) {
    const x = openDraft(writeXlsx(f.sheets), f.filename, S, dn(d)); const r = parseDraft(x);
    expect(r.courses.length).toBeGreaterThan(40); expect(x.asOf).toBe(f.asOf); expect(x.opts.mapping.reg && x.opts.mapping.max && x.opts.mapping.hours).toBeTruthy();
  }
});

describe('privacy', () => {
  const head = [...H, 'Comment', 'Language', 'Deltagare 1', 'Participant names'];
  const rows = [[...row('A', { reg: 'Eva Holm; Ali Khan' }), 'Eva Holm is ill', 'Swedish', 'Eva Holm', 'Eva Holm'], [...row('B', { reg: 'tbc' }), '', 'German', '', '']];
  it('never stores unrecognised columns, participant columns or names found in a number column', () => {
    const d = draft(rows, head); const r = parseDraft(d);
    expect(JSON.stringify(toSnapshot(d, r, false))).not.toMatch(/Eva|Holm|Khan/);
    expect(r.courses[0]).toMatchObject({ reg: null, extra: { Language: 'Swedish' } });
    expect(r.issues.map(i => i.value)).toEqual(['Text, not shown', 'tbc']);
  });
  it('reads another column only when chosen, and remembers the choice', () => {
    const d = draft(rows, head); const on = { ...d, opts: { ...d.opts, extras: ['comment'] } };
    expect(parseDraft(on).courses[0].extra).toEqual({ Comment: 'Eva Holm is ill' });
    const saved = toSaved(d.opts.mapping, headersAt(d.sheets[0], d.opts.header), 'auto', 'auto', ['comment']);
    expect(draft(rows, head, 'plan.xlsx', { ...S, mappings: [saved] }).opts.extras).toEqual(['comment']);
  });
});
