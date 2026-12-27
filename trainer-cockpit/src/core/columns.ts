import type { Cell, Sheet } from './xlsx-read';
import type { SavedMapping } from './types';

export type FieldKey =
  | 'id' | 'name' | 'start' | 'end' | 'startTime' | 'endTime' | 'trainer' | 'trainer2' | 'trainer3' | 'trainerHours'
  | 'location' | 'format' | 'hours' | 'days' | 'max' | 'reg' | 'free' | 'status' | 'category' | 'brand';

export interface FieldDef { key: FieldKey; label: string; need: 'required' | 'recommended' | 'optional'; help: string; syn: string[] }

/** Header names recognised automatically (English, Swedish and German). */
export const FIELDS: FieldDef[] = [
  { key: 'name', label: 'Course name', need: 'required', help: 'Title of the course', syn: ['course name', 'course', 'course title', 'title', 'training', 'training name', 'training title', 'name', 'kursnamn', 'kurs', 'kurstitel', 'utbildning', 'utbildningsnamn', 'benämning', 'titel', 'kursbezeichnung', 'kursname', 'schulung', 'seminar', 'trainingstitel', 'veranstaltung', 'event name', 'activity', 'aktivitet'] },
  { key: 'start', label: 'Start date', need: 'required', help: 'First day of training', syn: ['start date', 'start', 'date', 'from', 'from date', 'course start', 'begin', 'begin date', 'startdatum', 'datum', 'från', 'från datum', 'kursstart', 'beginn', 'von', 'startdate', 'starts'] },
  { key: 'end', label: 'End date', need: 'recommended', help: 'Last day of training', syn: ['end date', 'end', 'to', 'to date', 'until', 'course end', 'finish date', 'slutdatum', 'slut', 'till', 'till datum', 'enddatum', 'ende', 'bis', 'enddate', 'ends'] },
  { key: 'reg', label: 'Registered participants', need: 'recommended', help: 'Current number of registrations', syn: ['registered participants', 'registered', 'registrations', 'current participants', 'current registrations', 'participants', 'no of participants', 'number of participants', 'enrolled', 'enrolments', 'enrollments', 'booked', 'bookings', 'anmälda', 'antal anmälda', 'anmälningar', 'deltagare', 'antal deltagare', 'bokade', 'bokade platser', 'antal bokade', 'teilnehmer', 'anzahl teilnehmer', 'teilnehmerzahl', 'anmeldungen', 'gebucht', 'angemeldet', 'ist teilnehmer'] },
  { key: 'max', label: 'Maximum participants', need: 'recommended', help: 'Capacity of the course', syn: ['maximum participants', 'max participants', 'max', 'maximum', 'capacity', 'max capacity', 'maximum capacity', 'maximum participant capacity', 'seats', 'total seats', 'places', 'total places', 'max antal', 'max deltagare', 'max antal deltagare', 'maxantal', 'platser', 'antal platser', 'kapacitet', 'max teilnehmer', 'maximale teilnehmerzahl', 'max teilnehmerzahl', 'plätze', 'kapazität'] },
  { key: 'trainer', label: 'Trainer', need: 'recommended', help: 'One or several names. Separate names with ; or /', syn: ['trainer', 'trainers', 'assigned trainer', 'assigned trainers', 'trainer name', 'lead trainer', 'instructor', 'instructors', 'teacher', 'facilitator', 'tränare', 'utbildare', 'lärare', 'instruktör', 'kursledare', 'ansvarig utbildare', 'referent', 'dozent', 'trainer 1', 'utbildare 1', 'instructor 1'] },
  { key: 'id', label: 'Course ID', need: 'recommended', help: 'Stable number used to follow a course from week to week', syn: ['course id', 'id', 'course identification number', 'course number', 'course no', 'course code', 'session id', 'event id', 'activity id', 'class id', 'kurs id', 'kursid', 'kursnummer', 'kursnr', 'kurskod', 'tillfälle id', 'tillfällesid', 'aktivitets id', 'kurs nr', 'kursnr', 'seminarnummer', 'veranstaltungsnummer', 'schulungsnummer', 'booking code'] },
  { key: 'hours', label: 'Duration in hours', need: 'recommended', help: 'Training hours for the whole course', syn: ['training hours', 'hours', 'duration hours', 'duration h', 'duration', 'total hours', 'scheduled hours', 'course duration', 'training duration', 'timmar', 'antal timmar', 'kurslängd', 'längd', 'längd timmar', 'utbildningstimmar', 'stunden', 'anzahl stunden', 'dauer', 'dauer stunden', 'dauer h', 'kurslängd timmar'] },
  { key: 'days', label: 'Duration in days', need: 'optional', help: 'Training days for the whole course; 0.5 is a half day', syn: ['training days', 'days', 'duration days', 'duration d', 'number of days', 'course days', 'dagar', 'antal dagar', 'utbildningsdagar', 'kursdagar', 'längd dagar', 'kurslängd dagar', 'tage', 'anzahl tage', 'schulungstage', 'dauer tage'] },
  { key: 'format', label: 'Delivery format', need: 'recommended', help: 'Distance learning, face-to-face, hybrid …', syn: ['delivery format', 'format', 'delivery', 'delivery mode', 'delivery method', 'delivery type', 'mode', 'training format', 'training type', 'type', 'course type', 'kursform', 'utbildningsform', 'form', 'leveransform', 'typ', 'kurstyp', 'schulungsform', 'durchführungsform', 'lernform', 'modality'] },
  { key: 'location', label: 'Location', need: 'optional', help: 'Training centre, city or room', syn: ['location', 'training location', 'venue', 'place', 'city', 'site', 'room', 'plats', 'ort', 'kursort', 'lokal', 'anläggning', 'standort', 'schulungsort', 'veranstaltungsort', 'raum', 'training centre', 'training center'] },
  { key: 'status', label: 'Status', need: 'optional', help: 'Planned, confirmed, cancelled …', syn: ['status', 'course status', 'state', 'kursstatus', 'läge', 'event status'] },
  { key: 'category', label: 'Course category', need: 'optional', help: 'Subject area', syn: ['category', 'course category', 'subject', 'area', 'topic', 'kategori', 'kurskategori', 'område', 'ämne', 'kategorie', 'bereich', 'themengebiet', 'curriculum', 'programme', 'program'] },
  { key: 'brand', label: 'Brand', need: 'optional', help: 'Volkswagen, Audi, Škoda …', syn: ['brand', 'brands', 'märke', 'varumärke', 'marke', 'make'] },
  { key: 'startTime', label: 'Start time', need: 'optional', help: 'Daily start time. Lets the cockpit confirm overlaps', syn: ['start time', 'time from', 'from time', 'starttid', 'tid från', 'startzeit', 'uhrzeit von', 'beginn uhrzeit', 'time'] },
  { key: 'endTime', label: 'End time', need: 'optional', help: 'Daily end time', syn: ['end time', 'time to', 'to time', 'sluttid', 'tid till', 'endzeit', 'uhrzeit bis', 'ende uhrzeit'] },
  { key: 'trainer2', label: 'Second trainer', need: 'optional', help: 'If co-trainers have their own column', syn: ['trainer 2', 'co trainer', 'cotrainer', 'second trainer', 'assistant trainer', 'utbildare 2', 'medutbildare', 'instructor 2', 'trainer2', 'zweiter trainer'] },
  { key: 'trainer3', label: 'Third trainer', need: 'optional', help: 'If there is a third trainer column', syn: ['trainer 3', 'third trainer', 'utbildare 3', 'instructor 3', 'trainer3'] },
  { key: 'trainerHours', label: 'Hours per trainer', need: 'optional', help: 'Hours the trainer on the row delivers, when it differs from the course', syn: ['trainer hours', 'hours per trainer', 'assigned hours', 'assigned trainer hours', 'utbildartimmar', 'timmar per utbildare', 'trainerstunden', 'instructor hours'] },
  { key: 'free', label: 'Available places', need: 'optional', help: 'Used only to cross-check capacity and registrations', syn: ['available places', 'available', 'free places', 'free seats', 'available seats', 'seats left', 'lediga platser', 'antal lediga', 'lediga', 'freie plätze', 'verfügbar', 'open seats'] },
];

export const norm = (s: string) =>
  s.toLowerCase().normalize('NFC').replace(/[^\p{L}\p{N}]+/gu, ' ').trim().replace(/\s+/g, ' ');

const EXACT = new Map<string, FieldKey>();
for (const f of FIELDS) for (const s of f.syn) if (!EXACT.has(norm(s))) EXACT.set(norm(s), f.key);

/** Columns that could identify individual participants are never read into the cockpit. */
export const looksPersonal = (h: string) => {
  const n = norm(h);
  if (/(e ?mail|e ?post|epost|personnummer|personal ?nummer|social security|birth|födelse|geburt|phone|telefon|mobil|employee (id|no|number)|anställningsnummer)/.test(n)) return true;
  return /(participants?|deltagar(e|n)?|deltagarnas?|teilnehmer|attendees?|learners?|students?)/.test(n) && /(names?|namn|namen|lists?|lista|liste|first|last|förnamn|efternamn)/.test(n);
};

export const cellText = (c: Cell | null | undefined): string => (c ? (c.t === 'b' ? (c.v ? 'TRUE' : 'FALSE') : String(c.v)).trim() : '');

export interface Header { index: number; text: string; norm: string; personal: boolean }
export const headersAt = (s: Sheet, row: number): Header[] => {
  const seen = new Map<string, number>();
  return (s.rows[row] ?? []).flatMap((c, index) => {
    const text = cellText(c).replace(/\s+/g, ' ');
    if (!text) return [];
    let n = norm(text) || text;
    const k = (seen.get(n) ?? 0) + 1; seen.set(n, k);
    if (k > 1) n += ` #${k}`;
    return [{ index, text, norm: n, personal: looksPersonal(text) }];
  });
};
const headerScore = (s: Sheet, row: number) => {
  const found = new Set<FieldKey>();
  for (const h of headersAt(s, row)) { const f = EXACT.get(h.norm); if (f) found.add(f); }
  return found.size + (found.has('name') ? 1 : 0) + (found.has('start') ? 1 : 0);
};
/** Finds the worksheet and row that most look like a course list. */
export function locateTable(sheets: Sheet[]): { sheet: number; header: number; score: number } {
  let best = { sheet: 0, header: 0, score: -1 };
  sheets.forEach((s, sheet) => {
    for (let r = 0; r < Math.min(s.rows.length, 30); r++) {
      const score = headerScore(s, r) - (s.hidden ? 0.5 : 0) + (s.rows.length > r + 1 ? 0.1 : -1);
      if (score > best.score) best = { sheet, header: r, score };
    }
  });
  return best;
}
export const guessHeader = (s: Sheet): number => locateTable([s]).header;

/** Unrecognised columns are only read when the user ticks them. These headings cannot hold a person's name, so they start ticked. */
const HARMLESS = new Set(['language', 'språk', 'sprache', 'week', 'vecka', 'woche', 'calendar week', 'region', 'country', 'land', 'level', 'nivå', 'niveau', 'stufe', 'target group', 'målgrupp', 'zielgruppe', 'module', 'modul', 'waiting list', 'väntelista', 'warteliste', 'min participants', 'minimum participants']);

export type Confidence = 'remembered' | 'exact' | 'guess' | 'manual';
export type Mapping = Partial<Record<FieldKey, { col: number; how: Confidence }>>;
export const signature = (hs: Header[]) => hs.map(h => h.norm).sort().join('|');

export function autoMap(headers: Header[], saved: SavedMapping[]): { mapping: Mapping; remembered: SavedMapping | null; extras: string[] } {
  const m: Mapping = {};
  const usable = headers.filter(h => !h.personal);
  const sig = signature(headers);
  const used = new Set<number>();
  const set = (k: FieldKey, h: Header, how: Confidence) => { m[k] = { col: h.index, how }; used.add(h.index); };
  const same = saved.find(s => s.signature === sig) ?? null;
  const isExact = !!same;
  // Columns the user confirmed before are reused by name, even when others were added or moved.
  const recent = same ? [same] : [...saved].sort((a, b) => b.savedAt.localeCompare(a.savedAt));
  for (const s of recent) for (const [k, n] of Object.entries(s.columns)) {
    const h = usable.find(x => x.norm === n);
    if (h && !m[k as FieldKey] && !used.has(h.index)) set(k as FieldKey, h, 'remembered');
  }
  const chosen = new Set(recent.flatMap(s => s.extras ?? []));
  const extras = usable.map(h => h.norm).filter(n => (same?.extras ? same.extras.includes(n) : chosen.has(n) || HARMLESS.has(n)));
  if (isExact) return { mapping: m, remembered: same, extras };
  for (const f of FIELDS) if (!m[f.key]) {
    for (const s of f.syn) { const h = usable.find(x => !used.has(x.index) && x.norm === norm(s)); if (h) { set(f.key, h, 'exact'); break; } }
  }
  for (const f of FIELDS) if (!m[f.key]) {
    const multi = f.syn.map(norm).filter(s => s.length >= 6).sort((a, b) => b.length - a.length);
    const h = usable.find(x => !used.has(x.index) && multi.some(s => ` ${x.norm} `.includes(` ${s} `)));
    if (h) set(f.key, h, 'guess');
  }
  return { mapping: m, remembered: null, extras };
}
export const toSaved = (m: Mapping, headers: Header[], repeat: SavedMapping['repeat'], dateOrder: SavedMapping['dateOrder'], extras: string[] = []): SavedMapping => ({
  signature: signature(headers), repeat, dateOrder, extras, savedAt: new Date().toISOString(),
  columns: Object.fromEntries(Object.entries(m).map(([k, v]) => [k, headers.find(h => h.index === v!.col)!.norm])),
});
