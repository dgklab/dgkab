import { iso } from '../core/dates';
import { distinctDays, fillOf, formatLabel, GROUP_LABEL, formatGroup, loadFor, neededFor, placesLeft, planOf, signalOf, SIGNALS, teaches, trainersIn } from '../core/metrics';
import { CHANGE_LABEL, diff } from '../core/history';
import { writeXlsx, type Out, type OutSheet } from '../core/xlsx-write';
import { makeBackup } from '../core/backup';
import type { Linked } from '../core/types';
import type { App } from './state';

export function download(data: Uint8Array | string, name: string, type: string) {
  const u = URL.createObjectURL(new Blob([data as BlobPart], { type })); const a = document.createElement('a'); a.href = u; a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(u), 10_000);
}
const XLSX = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
const r1 = (n: number | null) => (n === null ? null : Math.round(n * 10) / 10);
const courseSheet = (a: App, list: Linked[]): OutSheet => ({ name: 'Courses', widths: [14, 38, 14, 18, 12, 12, 30, 14, 18, 10, 8, 12, 8, 12, 18, 12], rows: [
  ['Course ID', 'Course name', 'Category', 'Brand', 'Start date', 'End date', 'Trainer', 'Location', 'Delivery format', 'Training hours', 'Max', 'Registered', 'Fill rate %', 'Places left', 'Assessment', `Needed for ${a.s.warningFill}%`, 'Status in file'],
  ...list.map((c): Out[] => [c.id, c.name, c.category, c.brand, { date: c.start }, { date: c.end }, c.trainers.map(t => t.name).join('; '), c.location, formatLabel(c.format), planOf(c, a.s).hours, c.max, c.reg, r1(fillOf(c)), placesLeft(c), SIGNALS[signalOf(c, a.today, a.s)].label, neededFor(c, a.s.warningFill), c.statusRaw])] });
export function exportCourses(a: App) { download(writeXlsx([courseSheet(a, a.list)]), `Trainer-Cockpit_courses_${iso(a.today)}.xlsx`, XLSX); a.say(`${a.list.length} courses exported.`); }
/** Everything the cockpit knows, independent of filters: for further analysis or to leave the tool with your data. */
export function exportAll(a: App) {
  const act = a.cur!.courses.filter(c => c.status !== 'cancelled');
  const sheets: OutSheet[] = [courseSheet(a, a.cur!.courses),
    { name: 'Trainer workload', widths: [24, 10, 14, 14, 14, 16, 16, 12, 12], rows: [['Trainer', 'Courses', 'Calendar days', 'Full days', 'Training hours', ...Object.values(GROUP_LABEL).map(l => l + ' h')], ...trainersIn(act).map((t): Out[] => { const cs = act.filter(c => teaches(c, t)), l = cs.flatMap(c => loadFor(c, a.s, t)), h = l.reduce((x, y) => x + (y.h ?? 0), 0); return [t, cs.length, distinctDays(l), r1(h / a.s.fullDayHours), r1(h), ...Object.keys(GROUP_LABEL).map(g => r1(cs.filter(c => formatGroup(c.format) === g).flatMap(c => loadFor(c, a.s, t)).reduce((x, y) => x + (y.h ?? 0), 0)))]; })] },
    { name: 'History', widths: [12, 14, 38, 12, 12, 12, 10, 18], rows: [['Data date', 'Course ID', 'Course name', 'Start date', 'End date', 'Registered', 'Max', 'Status in file', 'Trainer'], ...a.snaps.flatMap(s => s.courses.map((c): Out[] => [{ date: s.asOf }, c.id, c.name, { date: c.start }, { date: c.end }, c.reg, c.max, c.statusRaw, c.trainers.map(t => t.name).join('; ')]))] }];
  if (a.prev) sheets.push({ name: 'Latest changes', widths: [22, 14, 38, 26, 26, 10, 40], rows: [['Change', 'Course ID', 'Course name', 'Before', 'After', 'Difference', 'Note'], ...diff(a.prev, a.cur!, a.today, a.s).map((c): Out[] => [CHANGE_LABEL[c.type], c.course.id, c.course.name, c.before, c.after, c.delta, c.note])] });
  download(writeXlsx(sheets), `Trainer-Cockpit_export_${iso(a.today)}.xlsx`, XLSX); a.say('Export downloaded.');
}
export function backup(a: App) { download(makeBackup(a.raw, a.s), `Trainer-Cockpit_backup_${iso(a.today)}.json`, 'application/json'); a.save({ lastBackup: new Date().toISOString() }); a.say('Backup downloaded. Keep it in a protected folder.'); }
