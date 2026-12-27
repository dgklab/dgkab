import { isIso } from './dates';
import { DEFAULTS, type Course, type Settings, type Snapshot } from './types';

export const APP = 'trainer-cockpit', FORMAT = 1;
export const makeBackup = (snapshots: Snapshot[], settings: Settings) =>
  JSON.stringify({ app: APP, format: FORMAT, createdAt: new Date().toISOString(), settings, snapshots });

type R = Record<string, unknown>;
const obj = (v: unknown): v is R => typeof v === 'object' && v !== null && !Array.isArray(v);
const str = (v: unknown): v is string => typeof v === 'string';
const sn = (v: unknown) => v === null || str(v);
const nn = (v: unknown) => v === null || (typeof v === 'number' && Number.isFinite(v) && v >= 0);
const okCourse = (c: unknown): c is Course =>
  obj(c) && str(c.key) && str(c.name) && sn(c.id) && sn(c.category) && sn(c.brand) && sn(c.location) && str(c.format) && str(c.status) && sn(c.statusRaw)
  && isIso(c.start) && isIso(c.end) && c.end >= c.start && [c.startTime, c.endTime, c.hours, c.days, c.max, c.reg].every(nn)
  && Array.isArray(c.trainers) && c.trainers.every(t => obj(t) && str(t.name) && nn(t.hours))
  && Array.isArray(c.sessions) && c.sessions.every(s => obj(s) && isIso(s.start) && isIso(s.end) && [s.startTime, s.endTime, s.hours].every(nn) && Array.isArray(s.trainers) && s.trainers.every(str))
  && obj(c.extra) && Object.values(c.extra).every(str) && Array.isArray(c.rows);
const okSnapshot = (s: unknown): s is Snapshot =>
  obj(s) && ['id', 'filename', 'sheet', 'fileHash', 'contentHash', 'importedAt'].every(k => str(s[k])) && isIso(s.asOf) && !Number.isNaN(Date.parse(s.importedAt as string)) && typeof s.demo === 'boolean' && typeof s.rowCount === 'number'
  && Array.isArray(s.courses) && s.courses.every(okCourse) && Array.isArray(s.rejected) && s.rejected.every(str)
  && Array.isArray(s.issues) && s.issues.every(i => obj(i) && ['error', 'warning', 'info'].includes(i.sev as string) && str(i.msg) && nn(i.row) && sn(i.course) && sn(i.field) && sn(i.value));

const num = (v: unknown, lo: number, hi: number, d: number) => (typeof v === 'number' && v >= lo && v <= hi ? v : d);
export function cleanSettings(v: unknown): Settings {
  const s = obj(v) ? v : {};
  const D = DEFAULTS;
  return {
    me: str(s.me) ? s.me : null, scope: s.scope === 'team' ? 'team' : 'me', period: str(s.period) ? s.period : D.period, landing: str(s.landing) ? s.landing : D.landing,
    activityView: ['table', 'calendar', 'timeline'].includes(s.activityView as string) ? (s.activityView as Settings['activityView']) : D.activityView,
    criticalFill: num(s.criticalFill, 0, 100, D.criticalFill), criticalDays: num(s.criticalDays, 0, 365, D.criticalDays), warningFill: num(s.warningFill, 0, 100, D.warningFill), warningDays: num(s.warningDays, 0, 365, D.warningDays),
    fullDayHours: num(s.fullDayHours, 1, 24, D.fullDayHours), intensiveHours: num(s.intensiveHours, 1, 100, D.intensiveHours), countWeekends: s.countWeekends === true, importDow: num(s.importDow, 1, 7, D.importDow),
    mappings: Array.isArray(s.mappings) ? s.mappings.filter(m => obj(m) && str(m.signature) && str(m.savedAt) && obj(m.columns) && Object.values(m.columns).every(str)).map(m => ({ ...m, extras: Array.isArray(m.extras) ? m.extras.filter(str) : [] })) : [],
    decisions: obj(s.decisions) ? (Object.fromEntries(Object.entries(s.decisions).filter(([, x]) => typeof x === 'boolean')) as Record<string, boolean>) : {},
    lastBackup: str(s.lastBackup) ? s.lastBackup : null,
  };
}
export function readBackup(text: string): { snapshots: Snapshot[]; settings: Settings; createdAt: string } {
  let v: unknown;
  try { v = JSON.parse(text); } catch { throw new Error('This file is not a Trainer Cockpit backup, or it is damaged.'); }
  if (!obj(v) || v.app !== APP || !Array.isArray(v.snapshots)) throw new Error('This file is not a Trainer Cockpit backup.');
  if (typeof v.format !== 'number' || v.format > FORMAT) throw new Error('The backup was made by a newer version of the Trainer Cockpit.');
  const bad = v.snapshots.findIndex(s => !okSnapshot(s));
  if (bad >= 0) throw new Error(`Import number ${bad + 1} in the backup is damaged. Nothing was restored.`);
  return { snapshots: v.snapshots as Snapshot[], settings: cleanSettings(v.settings), createdAt: String(v.createdAt ?? '') };
}
