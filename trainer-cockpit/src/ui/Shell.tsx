import { useEffect, useRef, useState } from 'preact/hooks';
import { addMonths, dn, fmtDay, iso, monthStart, MONTHS, WD, dow, ymd } from '../core/dates';
import { formatLabel, NONE, PRESETS, signalOf, SIGNALS, type Filters, type Signal } from '../core/metrics';
import { useApp, VIEWS, type View } from './state';
import { Drawer, Icon, Tooltip } from './parts';
import { Overview } from './Overview';
import { Activities } from './Activities';
import { Changes, Critical, Formats, Occupancy, Workload } from './Analysis';
import { dropped, loadDemo, ImportView } from './Import';
import { SettingsView } from './Settings';

const STATUS_LABEL: Record<string, string> = { planned: 'Planned', confirmed: 'Confirmed', cancelled: 'Cancelled', completed: 'Completed', unknown: 'Other or not stated' };

function PeriodSelect() {
  const { f, setF, cur, today } = useApp();
  const custom = f.period.startsWith('c:'); const [, a = '', b = ''] = custom ? f.period.split(':') : [];
  const days = cur?.courses.flatMap(c => [dn(c.start), dn(c.end)]) ?? [today];
  const lo = days.reduce((x, y) => Math.min(x, y), today), hi = days.reduce((x, y) => Math.max(x, y), today);
  const months: number[] = []; for (let m = monthStart(lo); m <= hi; m = addMonths(m, 1)) months.push(m);
  const quarters = months.filter((m, i) => i === 0 || (ymd(m).m - 1) % 3 === 0).map(m => addMonths(m, -((ymd(m).m - 1) % 3)));
  const years = [...new Set(months.map(m => ymd(m).y))];
  return <div class="ctl"><label for="period">Period</label><select id="period" value={custom ? 'custom' : f.period} onChange={e => { const v = e.currentTarget.value; setF({ period: v === 'custom' ? `c:${iso(today)}:${iso(today + 60)}` : v }); }}>
    <optgroup label="Shortcuts">{PRESETS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}<option value="custom">Custom dates…</option></optgroup>
    <optgroup label="Month">{months.map(m => <option key={m} value={`m:${iso(m)}`}>{MONTHS[ymd(m).m - 1]} {ymd(m).y}</option>)}</optgroup>
    <optgroup label="Quarter">{quarters.map(m => <option key={m} value={`q:${iso(m)}`}>Q{(ymd(m).m + 2) / 3} {ymd(m).y}</option>)}</optgroup>
    <optgroup label="Year">{years.map(y => <option key={y} value={`y:${y}-01-01`}>{y}</option>)}</optgroup>
  </select>
  {custom && <span class="dates"><input type="date" aria-label="From" value={a} onChange={e => setF({ period: `c:${e.currentTarget.value}:${b}` })} />–<input type="date" aria-label="To" value={b} onChange={e => setF({ period: `c:${a}:${e.currentTarget.value}` })} /></span>}</div>;
}
type ListKey = 'category' | 'brand' | 'format' | 'location' | 'status' | 'signal';
const LISTS: [ListKey, string][] = [['signal', 'Criticality'], ['format', 'Delivery format'], ['category', 'Course category'], ['brand', 'Brand'], ['location', 'Location'], ['status', 'Course status']];
const optLabel = (k: ListKey, v: string) => (k === 'signal' ? SIGNALS[v as Signal].label : k === 'status' ? STATUS_LABEL[v] : v);

function FilterPanel({ close }: { close(): void }) {
  const { cur, f, setF, resetF, list, today, s } = useApp(); const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') close(); };
    const c = (e: PointerEvent) => { const t = e.target as Element; if (!ref.current?.contains(t) && !t.closest('#filter-btn')) close(); };
    document.addEventListener('keydown', k); document.addEventListener('pointerdown', c); ref.current?.querySelector('input')?.focus();
    return () => { document.removeEventListener('keydown', k); document.removeEventListener('pointerdown', c); };
  }, []);
  const vals = (k: ListKey): string[] => {
    const v = [...new Set((cur?.courses ?? []).map(c => (k === 'signal' ? signalOf(c, today, s) : k === 'format' ? formatLabel(c.format) : (c[k] ?? NONE))))];
    return k === 'signal' ? v.sort((a, b) => SIGNALS[a as Signal].rank - SIGNALS[b as Signal].rank) : v.sort((a, b) => Number(a === NONE) - Number(b === NONE) || a.localeCompare(b));
  };
  return <div class="fpanel" ref={ref} role="dialog" aria-label="Filters">
    <div class="fgrid">{LISTS.map(([k, l]) => { const v = vals(k); return <fieldset key={k}><legend>{l}</legend>{v.length === 1 && v[0] === NONE ? <p class="mute">Not in the file</p> : v.map(x => <label key={x} class="check"><input type="checkbox" checked={f[k].includes(x)} onChange={e => setF({ [k]: e.currentTarget.checked ? [...f[k], x] : f[k].filter(y => y !== x) } as Partial<Filters>)} />{k === 'signal' && <Icon s={x as Signal} />}<span>{optLabel(k, x)}</span></label>)}</fieldset>; })}
      <fieldset><legend>Fill rate</legend><div class="pair">{([['fillMin', 'From %', '0'], ['fillMax', 'To %', 'No limit']] as const).map(([k, l, ph]) => <div class="ctl" key={k}><label for={k}>{l}</label><input id={k} type="number" min={0} placeholder={ph} value={f[k] ?? ''} onInput={e => { const x = e.currentTarget.value; setF({ [k]: x === '' || !(+x >= 0) ? null : +x } as Partial<Filters>); }} /></div>)}</div></fieldset></div>
    <footer><span>{list.length} courses match</span><button type="button" class="btn quiet" onClick={resetF}>Reset all</button><button type="button" class="btn" onClick={close}>Done</button></footer>
  </div>;
}
function Chips() {
  const { f, setF, resetF, s, view, range } = useApp();
  const chips: [string, () => void][] = [];
  if (f.period !== s.period) chips.push([`Period: ${range.label}`, () => setF({ period: s.period })]);
  if (f.q) chips.push([`Search: ${f.q}`, () => setF({ q: '' })]);
  for (const [k, l] of LISTS) for (const v of f[k]) chips.push([`${l}: ${optLabel(k, v)}`, () => setF({ [k]: f[k].filter(x => x !== v) } as Partial<Filters>)]);
  if (f.fillMin !== null || f.fillMax !== null) chips.push([`Fill rate: ${f.fillMin ?? 0}–${f.fillMax ?? '∞'}%`, () => setF({ fillMin: null, fillMax: null })]);
  if (!chips.length) return null;
  return <div class="chips"><span>Active filters</span>{chips.map(([t, off]) => <button key={t} type="button" onClick={off} aria-label={`Remove filter ${t}`}>{t}<b aria-hidden="true">×</b></button>)}<button type="button" class="link" onClick={resetF}>Reset filters</button>{view === 'changes' && f.period !== s.period && <em>The period does not limit weekly changes.</em>}</div>;
}
function WhoSelect() {
  const { who, setWho, trainers, s } = useApp();
  return <div class="ctl"><label for="who">Showing</label><select id="who" value={who ?? ''} onChange={e => setWho(e.currentTarget.value || null)}>
    {s.me && <option value={s.me}>{s.me} (me)</option>}<option value="">Whole team</option><optgroup label="Trainers">{trainers.filter(t => t !== s.me).map(t => <option key={t} value={t}>{t}</option>)}</optgroup></select></div>;
}
function Top() {
  const { f, setF, cur, next } = useApp(); const [open, setOpen] = useState(false);
  const n = LISTS.reduce((a, [k]) => a + f[k].length, 0) + (f.fillMin !== null || f.fillMax !== null ? 1 : 0);
  return <div class="top"><div class="bar"><WhoSelect /><PeriodSelect />
    <div class="ctl grow"><label for="q">Find course</label><input id="q" type="search" placeholder="Name, ID or place" value={f.q} onInput={e => setF({ q: e.currentTarget.value })} /></div>
    <button type="button" id="filter-btn" class={`btn quiet${n ? ' on' : ''}`} aria-expanded={open} onClick={() => setOpen(!open)}>Filters{n ? ` (${n})` : ''}</button>
    <a class={`fresh${next.late ? ' late' : ''}`} href="#/import"><span>Data from</span><strong>{fmtDay(dn(cur!.asOf), { wd: true, y: true })}</strong></a>
    {open && <FilterPanel close={() => setOpen(false)} />}</div><Chips /></div>;
}
function Nav() {
  const { view, cur, next, list, today, s, demo } = useApp(); const [open, setOpen] = useState(false);
  const crit = list.filter(c => signalOf(c, today, s) === 'critical').length;
  const link = ([k, l]: readonly [View, string]) => <a key={k} href={`#/${k}`} aria-current={view === k ? 'page' : undefined} onClick={() => setOpen(false)}>{l}{k === 'critical' && crit > 0 && <span class="badge" aria-label={`${crit} critical`}>{crit}</span>}</a>;
  return <nav class={`rail${open ? ' open' : ''}`} aria-label="Main">
    <div class="brand"><strong>Trainer Cockpit</strong><span>Volkswagen Group Training Academy</span><button type="button" class="menu" aria-expanded={open} onClick={() => setOpen(!open)}>{open ? 'Close' : 'Menu'}</button></div>
    <div class="links">{VIEWS.slice(0, 7).map(link)}<hr />{VIEWS.slice(7).map(link)}</div>
    {cur && <div class="foot"><span>{next.late ? 'Import overdue since' : next.due === today ? 'Import due' : 'Next import'}</span><strong>{next.due === today ? 'Today' : `${WD[dow(next.due)]} ${fmtDay(next.due)}`}</strong>{demo && <em>Demonstration data</em>}</div>}
  </nav>;
}
function DemoBar() {
  const { raw, commit, save, setWho, say, go } = useApp();
  const remove = async () => { await commit([], raw.filter(x => x.demo).map(x => x.id)); save({ me: null }); setWho(null); go('import'); say('Demonstration data removed.'); };
  return <div class="demobar"><strong>Demonstration data</strong><span>Courses and trainers are fictional.</span><button type="button" class="link" onClick={remove}>Remove and start with your own file</button></div>;
}
function Welcome() {
  const a = useApp(); const [busy, setBusy] = useState(false);
  return <div class="welcome"><h1>Start with this week’s course plan</h1><p>Import the Excel export you receive on Tuesdays. The cockpit shows which courses need attention, how your training days are spread, and from the second week what has changed.</p>
    <div class="row"><button type="button" class="btn" onClick={() => a.go('import')}>Import an Excel file</button><button type="button" class="btn quiet" disabled={busy} onClick={async () => { setBusy(true); await loadDemo(a); setBusy(false); }}>Explore with demonstration data</button></div>
    <p class="mute">Files are read on this computer and stored in this browser only. Nothing is uploaded.</p></div>;
}
export function Shell() {
  const a = useApp(); const { ready, view, cur, demo, toast, mode } = a; const main = useRef<HTMLElement>(null);
  useEffect(() => { document.title = `${VIEWS.find(v => v[0] === view)![1]} | Trainer Cockpit`; }, [view]);
  // A file dropped anywhere is imported; without this the browser would leave the page and open the file.
  useEffect(() => {
    const files = (e: DragEvent) => !!e.dataTransfer?.types.includes('Files');
    const over = (e: DragEvent) => { if (files(e)) e.preventDefault(); };
    const drop = (e: DragEvent) => { if (!files(e)) return; e.preventDefault(); if (view !== 'import') { dropped.files = [...e.dataTransfer!.files]; a.go('import'); } };
    addEventListener('dragover', over); addEventListener('drop', drop);
    return () => { removeEventListener('dragover', over); removeEventListener('drop', drop); };
  }, [view]);
  if (!ready) return <p class="loading">Opening your data…</p>;
  const free = view === 'import' || view === 'settings';
  const V = { overview: Overview, activities: Activities, occupancy: Occupancy, critical: Critical, workload: Workload, formats: Formats, changes: Changes, import: ImportView, settings: SettingsView }[view];
  return <div class="app"><a class="skip" href="#main" onClick={e => { e.preventDefault(); main.current?.focus(); }}>Skip to content</a><Nav /><div class="page">
    {demo && <DemoBar />}{mode === 'memory' && <div class="demobar bad"><strong>This browser does not allow saving.</strong><span>Your import disappears when the page is closed. Download a backup, or open the cockpit in a normal window.</span></div>}
    {cur && !free && <Top />}<main id="main" ref={main} tabIndex={-1}>{cur || free ? <V /> : <Welcome />}</main></div><Drawer /><Tooltip /><div class="toasts" role="status">{toast && <div>{toast}</div>}</div></div>;
}
