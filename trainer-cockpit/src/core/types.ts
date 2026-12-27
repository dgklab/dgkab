/** Canonical delivery formats. Anything else found in the source is kept as `raw:<text>`. */
export type Format = 'distance' | 'face' | 'hybrid' | 'unknown' | `raw:${string}`;
export type CourseStatus = 'planned' | 'confirmed' | 'cancelled' | 'completed' | 'unknown';

export interface Assignment {
  name: string;
  /** Hours this trainer personally delivers. null = the file does not say. */
  hours: number | null;
}
export interface Session {
  start: string; end: string;
  startTime: number | null; endTime: number | null;
  hours: number | null;
  trainers: string[];
}
/** One course run exactly as understood from the file. null always means "not stated or invalid". */
export interface Course {
  key: string;
  id: string | null;
  name: string;
  category: string | null; brand: string | null; location: string | null;
  format: Format;
  start: string; end: string;
  startTime: number | null; endTime: number | null;
  hours: number | null; days: number | null;
  max: number | null; reg: number | null;
  status: CourseStatus; statusRaw: string | null;
  trainers: Assignment[];
  sessions: Session[];
  extra: Record<string, string>;
  rows: number[];
}
export type Severity = 'error' | 'warning' | 'info';
export interface Issue {
  sev: Severity;
  row: number | null;
  course: string | null;
  field: string | null;
  value: string | null;
  msg: string;
}
export interface Snapshot {
  id: string;
  /** The date the data describes. Drives ordering and week-on-week comparison. */
  asOf: string;
  importedAt: string;
  filename: string;
  sheet: string;
  fileHash: string;
  contentHash: string;
  demo: boolean;
  rowCount: number;
  courses: Course[];
  issues: Issue[];
  /** Keys of rows that were in the file but could not be used. */
  rejected: string[];
}
/** A course with its identity across imports resolved. */
export interface Linked extends Course {
  uid: string;
  /** How this course was matched to the preceding import. */
  match: 'id' | 'exact' | 'probable' | 'uncertain' | 'new';
  matchedKey: string | null;
}
export interface LinkedSnapshot extends Omit<Snapshot, 'courses'> { courses: Linked[] }

export interface Settings {
  me: string | null;
  scope: 'me' | 'team';
  period: string;
  landing: string;
  activityView: 'table' | 'calendar' | 'timeline';
  criticalFill: number; criticalDays: number;
  warningFill: number; warningDays: number;
  fullDayHours: number;
  intensiveHours: number;
  countWeekends: boolean;
  importDow: number;
  mappings: SavedMapping[];
  /** User decisions on uncertain matches: "<snapshotId>|<key>|<previousKey>" -> same course? */
  decisions: Record<string, boolean>;
  lastBackup: string | null;
}
export interface SavedMapping {
  signature: string;
  columns: Record<string, string>; // field -> normalised header
  /** Other headings (normalised) the user chose to show in course details. */
  extras?: string[];
  repeat: RepeatMode;
  dateOrder: DateOrder;
  savedAt: string;
}
export type RepeatMode = 'auto' | 'runs' | 'sessions';
export type DateOrder = 'auto' | 'dmy' | 'mdy';

export const DEFAULTS: Settings = {
  me: null, scope: 'me', period: 'upcoming', landing: 'overview', activityView: 'table',
  criticalFill: 50, criticalDays: 14, warningFill: 70, warningDays: 30,
  fullDayHours: 8, intensiveHours: 30, countWeekends: false, importDow: 2,
  mappings: [], decisions: {}, lastBackup: null,
};
