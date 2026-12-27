import { Fragment } from 'preact';
import { useState } from 'preact/hooks';
import { dn, fmtRange, iso } from '../core/dates';
import { daysUntil, f1, fillOf, formatLabel, pct, placesLeft, planOf, plural, signalOf, SIGNALS } from '../core/metrics';
import type { Linked } from '../core/types';
import { useApp } from './state';
import { CourseDetail, Delta, durationText, Fmt, Head, Meter, NoMatch, Panel, Seg, startsText, Status, useDelta } from './parts';
import { Calendar, TimelineView } from './Timeline';
import { exportCourses } from './exports';

type Key = 'name' | 'start' | 'left' | 'trainer' | 'location' | 'format' | 'hours' | 'fill' | 'places' | 'delta' | 'status';
const COLS: [Key, string, string?][] = [['name', 'Course'], ['start', 'Dates'], ['left', 'Starts in', 'r'], ['trainer', 'Trainer'], ['location', 'Location'], ['hours', 'Duration', 'r'], ['fill', 'Participants'], ['places', 'Left', 'r'], ['delta', 'Change', 'r'], ['status', 'Status']];

export function CourseTable({ list, initial = 'start', dir: d0 = 1, page = 50 }: { list: Linked[]; initial?: Key; dir?: 1 | -1; page?: number }) {
  const { today, s, prev } = useApp(); const delta = useDelta();
  const [sort, setSort] = useState<Key>(initial); const [dir, setDir] = useState<1 | -1>(d0); const [exp, setExp] = useState<string | null>(null); const [n, setN] = useState(page);
  const val = (c: Linked): string | number | null => ({ name: c.name, start: c.start, left: daysUntil(c, today), trainer: c.trainers[0]?.name ?? null, location: c.location, format: formatLabel(c.format), hours: planOf(c, s).hours, fill: fillOf(c), places: placesLeft(c), delta: delta(c), status: SIGNALS[signalOf(c, today, s)].rank })[sort];
  // Missing values always go last, whichever way the column is sorted.
  const rows = [...list].sort((a, b) => { const x = val(a), y = val(b); if (x === null || y === null) return x === y ? a.start.localeCompare(b.start) : x === null ? 1 : -1; return (typeof x === 'number' ? x - (y as number) : x.localeCompare(y as string)) * dir || a.start.localeCompare(b.start); });
  const by = (k: Key, l: string) => <button type="button" class={sort === k ? 'on' : ''} onClick={() => { if (sort === k) setDir(dir === 1 ? -1 : 1); else { setSort(k); setDir(k === 'delta' ? -1 : 1); } }} data-tip={k === 'delta' ? (prev ? 'Registrations compared with the previous import' : 'Available after the second import') : k === 'places' ? 'Places still available' : undefined}>{l}{sort === k && <i aria-hidden="true">{dir === 1 ? '↑' : '↓'}</i>}</button>;
  return <><div class="scroll"><table class="grid acttab"><thead><tr>{COLS.map(([k, l, r]) => <th key={k} class={r} aria-sort={sort === k || (k === 'location' && sort === 'format') ? (dir === 1 ? 'ascending' : 'descending') : 'none'}>{by(k, l)}{k === 'location' && <>, {by('format', 'format')}</>}</th>)}</tr></thead>
    <tbody>{rows.slice(0, n).map(c => { const sig = signalOf(c, today, s), open = exp === c.uid; const flip = () => setExp(open ? null : c.uid);
      return <Fragment key={c.uid}><tr class={`${open ? 'open ' : ''}${sig === 'cancelled' || sig === 'done' ? 'dim' : ''}`} onClick={flip}>
        <td class="cn"><button type="button" class="course" aria-expanded={open} onClick={e => { e.stopPropagation(); flip(); }}><span>{c.name}</span><small>{[c.id, c.brand].filter(Boolean).join(' · ')}</small></button></td>
        <td class="nw">{fmtRange(dn(c.start), dn(c.end))}{c.start.slice(0, 4) !== iso(today).slice(0, 4) && <small>{c.start.slice(0, 4)}</small>}</td><td class="r nw">{startsText(c, today)}</td><td>{c.trainers.length ? c.trainers.map(t => <div class="nw" key={t.name}>{t.name}</div>) : <span class="mute">Not assigned</span>}</td><td>{c.location ?? <span class="mute">No location</span>}<div class="mute"><Fmt c={c} /></div></td>
        <td class="r nw">{durationText(c, s)}</td><td class="nw"><div class="occ-c"><span>{c.reg ?? '–'}/{c.max ?? '–'}</span><Meter c={c} sig={sig} /><span class="p">{fillOf(c) === null ? '' : pct(Math.round(fillOf(c)!))}</span></div></td>
        <td class="r">{placesLeft(c) ?? '–'}</td><td class="r"><Delta n={delta(c)} blank={c.match === 'new' && prev ? 'New' : '–'} /></td><td><Status s={sig} /></td></tr>
        {open && <tr class="exp"><td colSpan={COLS.length}><CourseDetail c={c} /></td></tr>}</Fragment>; })}</tbody></table></div>
    {rows.length > n && <div class="more"><button type="button" class="btn quiet" onClick={() => setN(n + 100)}>Show more ({rows.length - n} left)</button></div>}</>;
}
export function Activities() {
  const a = useApp(); const { list, s, save, range, today } = a; const v = s.activityView;
  const h = list.filter(c => c.status !== 'cancelled').reduce((x, c) => x + (planOf(c, s).hours ?? 0), 0);
  return <><Head title={range.from < today ? 'Training activities' : 'Upcoming activities'} right={<><Seg label="View" v={v} on={x => save({ activityView: x })} opts={[['table', 'Table'], ['calendar', 'Calendar'], ['timeline', 'Timeline']]} /><button type="button" class="btn quiet" disabled={!list.length} onClick={() => exportCourses(a)}>Export to Excel</button></>}>{range.label}: {plural(list.length, 'course')}, {f1(h)} course hours</Head>
    {!list.length ? <NoMatch /> : v === 'table' ? <Panel flush title="Courses" sub="Select a row to see details, history and next steps"><CourseTable list={list} /></Panel> : <Panel title={v === 'calendar' ? 'Calendar' : 'Timeline'}>{v === 'calendar' ? <Calendar list={list} /> : <TimelineView list={list} />}</Panel>}</>;
}
