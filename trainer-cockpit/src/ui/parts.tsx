import type { ComponentChildren, JSX } from 'preact';
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { dn, fmtDay, fmtRange, fmtTime, type Day } from '../core/dates';
import { daysUntil, f1, fillOf, formatGroup, formatLabel, GROUP_LABEL, GROUPS, loadFor, neededFor, pct, placesLeft, planOf, plural, signalOf, SIGNALS, signed, type ByFormat, type FormatGroup, type Signal } from '../core/metrics';
import { historyOf } from '../core/history';
import { actionsFor, reasonFor } from '../core/insights';
import type { Course, Linked, Settings } from '../core/types';
import { useApp } from './state';
import { LineChart } from './charts';

// ---------- status ----------
const SHAPE: Record<Signal, JSX.Element> = {
  critical: <><path d="M8 .8 15.2 8 8 15.2.8 8Z" fill="currentColor" /><path d="M8 4.6v4M8 10.6v.9" stroke="#fff" stroke-width="1.6" /></>,
  warning: <><path d="M8 1.4 15.2 14.4H.8Z" fill="currentColor" /><path d="M8 6v4M8 11.6v1.1" stroke="#fff" stroke-width="1.5" /></>,
  over: <><rect x="1" y="1" width="14" height="14" rx="2" fill="currentColor" /><path d="M8 12V4.6M4.9 7.4 8 4.3l3.1 3.1" stroke="#fff" stroke-width="1.6" fill="none" /></>,
  full: <><circle cx="8" cy="8" r="7" fill="currentColor" /><circle cx="8" cy="8" r="2.6" fill="#fff" /></>,
  healthy: <><circle cx="8" cy="8" r="7" fill="currentColor" /><path d="m4.9 8.2 2.2 2.2 4-4.4" stroke="#fff" stroke-width="1.6" fill="none" /></>,
  early: <circle cx="8" cy="8" r="6" stroke="currentColor" stroke-width="1.8" fill="none" />,
  nodata: <><circle cx="8" cy="8" r="6" stroke="currentColor" stroke-width="1.6" stroke-dasharray="2.6 2.1" fill="none" /></>,
  running: <><circle cx="8" cy="8" r="6.2" stroke="currentColor" stroke-width="1.6" fill="none" /><path d="M6.4 5.2v5.6L11 8Z" fill="currentColor" /></>,
  done: <path d="m2.6 8.4 3.6 3.6 7.2-8" stroke="currentColor" stroke-width="1.8" fill="none" />,
  cancelled: <><circle cx="8" cy="8" r="6.2" stroke="currentColor" stroke-width="1.6" fill="none" /><path d="m3.8 12.2 8.4-8.4" stroke="currentColor" stroke-width="1.6" /></>,
};
export const Icon = ({ s, label }: { s: Signal; label?: boolean }) => (
  <svg class={`ico sig-${s}`} viewBox="0 0 16 16" width="14" height="14" role={label ? 'img' : undefined} aria-label={label ? SIGNALS[s].label : undefined} aria-hidden={label ? undefined : true}>{SHAPE[s]}</svg>
);
export const Status = ({ s }: { s: Signal }) => <span class={`status sig-${s}`} data-tip={SIGNALS[s].help}><Icon s={s} />{SIGNALS[s].label}</span>;

/** Occupancy bar with a notch at the target. The same reading everywhere in the cockpit. */
export function Meter({ c, sig, wide }: { c: Pick<Course, 'reg' | 'max'>; sig: Signal; wide?: boolean }) {
  const { s } = useApp(); const f = fillOf(c);
  if (f === null) return <span class="meter none" data-tip={c.max === null ? 'Capacity is missing in the file' : 'Registrations are missing in the file'} />;
  return <span class={`meter m-${sig}${wide ? ' wide' : ''}`} data-tip={`${c.reg} of ${c.max} places taken\nTarget ${s.warningFill}%`}><i style={{ width: `${Math.min(100, f)}%` }} /><b style={{ left: `${s.warningFill}%` }} /></span>;
}
export const Delta = ({ n, blank }: { n: number | null; blank?: string }) => n === null ? <span class="mute">{blank ?? '–'}</span> : <span class={n > 0 ? 'up' : n < 0 ? 'down' : 'mute'}>{signed(n)}</span>;

export const FMT_VAR: Record<FormatGroup, string> = { face: 'var(--face)', distance: 'var(--dist)', hybrid: 'var(--hyb)', other: 'var(--oth)' };
export const Fmt = ({ c }: { c: Course }) => <span class="fmt"><i style={{ background: FMT_VAR[formatGroup(c.format)] }} />{formatLabel(c.format)}</span>;
export const FmtLegend = ({ of }: { of: ByFormat }) => <div class="legend">{GROUPS.filter(g => of[g] > 0).map(g => <span key={g}><i style={{ background: FMT_VAR[g] }} />{GROUP_LABEL[g]}</span>)}</div>;
export function Split({ v, unit, tall }: { v: ByFormat; unit: string; tall?: boolean }) {
  const t = GROUPS.reduce((a, g) => a + v[g], 0);
  if (!t) return <span class="mute">–</span>;
  return <span class={`split${tall ? ' tall' : ''}`}>{GROUPS.filter(g => v[g] > 0).map(g => { const p = (v[g] / t) * 100; return <i key={g} style={{ flexGrow: p, background: FMT_VAR[g] }} data-tip={`${GROUP_LABEL[g]}\n${f1(v[g])} ${unit}, ${Math.round(p)}%`}>{tall && p > 7 ? `${Math.round(p)}%` : ''}</i>; })}</span>;
}

// ---------- layout ----------
export const Panel = ({ title, sub, right, children, flush, id }: { title: string; sub?: ComponentChildren; right?: ComponentChildren; children: ComponentChildren; flush?: boolean; id?: string }) => (
  <section class={`panel${flush ? ' flush' : ''}`} id={id}><header><div><h2>{title}</h2>{sub && <p>{sub}</p>}</div>{right && <div class="right">{right}</div>}</header>{children}</section>
);
export const Head = ({ title, children, right }: { title: string; children?: ComponentChildren; right?: ComponentChildren }) => (
  <div class="head"><div><h1>{title}</h1>{children && <p>{children}</p>}</div>{right && <div class="right">{right}</div>}</div>
);
export function Seg<T extends string>({ v, on, opts, label }: { v: T; on: (v: NoInfer<T>) => void; opts: [NoInfer<T>, string][]; label: string }) {
  return <div class="seg" role="group" aria-label={label}>{opts.map(([k, l]) => <button key={k} type="button" aria-pressed={k === v} onClick={() => on(k)}>{l}</button>)}</div>;
}
export interface Fig { label: string; value: ComponentChildren; sub?: ComponentChildren; tip?: string; tone?: 'critical'; on?(): void }
export const Figures = ({ items }: { items: Fig[] }) => (
  <div class={`figs n${items.length}`}>{items.map(i => {
    const inner = <><span class="l" data-tip={i.tip}>{i.label}</span><span class={`v${i.tone ? ' ' + i.tone : ''}`}>{i.value}</span><span class="s">{i.sub ?? '\u00a0'}</span></>;
    return i.on ? <button type="button" key={i.label} onClick={i.on}>{inner}</button> : <div key={i.label}>{inner}</div>;
  })}</div>
);
export const Empty = ({ title, children }: { title: string; children?: ComponentChildren }) => <div class="empty"><strong>{title}</strong>{children && <p>{children}</p>}</div>;
export function NoMatch() {
  const { resetF, setWho, who } = useApp();
  return <Empty title="No courses match the current selection"><span class="row">Try a longer period or fewer filters. <button class="link" onClick={resetF}>Reset filters</button>{who && <button class="link" onClick={() => setWho(null)}>Show the whole team</button>}</span></Empty>;
}
export const Num = ({ v, on, min, max, step = 1, unit, id, label }: { v: number; on(n: number): void; min: number; max: number; step?: number; unit?: string; id: string; label: string }) => {
  const [t, setT] = useState(String(v));
  useEffect(() => setT(String(v)), [v]);
  const n = t.trim() === '' ? NaN : Number(t.replace(',', '.')); const ok = Number.isFinite(n) && n >= min && n <= max;
  return <label class="num" for={id}><span>{label}</span><span class="in"><input id={id} type="number" min={min} max={max} step={step} value={t} aria-invalid={!ok} onInput={e => { const x = e.currentTarget.value; setT(x); const k = Number(x); if (x.trim() !== '' && Number.isFinite(k) && k >= min && k <= max) on(k); }} onBlur={() => { if (!ok) setT(String(v)); }} />{unit}</span>{!ok && <em>Between {min} and {max}</em>}</label>;
};

/** Shared tooltip: any element with data-tip, by mouse or keyboard. */
export function Tooltip() {
  const ref = useRef<HTMLDivElement>(null);
  const [t, setT] = useState<{ text: string; r: DOMRect } | null>(null);
  useEffect(() => {
    const on = (e: Event) => { const el = (e.target as Element | null)?.closest?.('[data-tip]'); const text = el?.getAttribute('data-tip'); setT(el && text ? { text, r: el.getBoundingClientRect() } : null); };
    const off = () => setT(null);
    document.addEventListener('pointerover', on); document.addEventListener('focusin', on); document.addEventListener('focusout', off); addEventListener('scroll', off, true); document.addEventListener('keydown', e => { if (e.key === 'Escape') off(); });
    return () => { document.removeEventListener('pointerover', on); document.removeEventListener('focusin', on); document.removeEventListener('focusout', off); removeEventListener('scroll', off, true); };
  }, []);
  useLayoutEffect(() => {
    const d = ref.current; if (!d || !t) return;
    const w = d.offsetWidth, h = d.offsetHeight;
    d.style.left = `${Math.max(8, Math.min(innerWidth - w - 8, t.r.left + t.r.width / 2 - w / 2))}px`;
    d.style.top = `${t.r.top - h - 8 > 4 ? t.r.top - h - 8 : t.r.bottom + 8}px`;
  });
  return t ? <div class="tip" role="tooltip" ref={ref}>{t.text.split('\n').map((l, i) => i ? <span key={i}>{l}</span> : <strong key={i}>{l}</strong>)}</div> : null;
}

// ---------- course ----------
export const startsText = (c: Course, today: Day) => { const d = daysUntil(c, today); return dn(c.end) < today ? 'Finished' : d < 0 ? 'In progress' : d === 0 ? 'Today' : d === 1 ? 'Tomorrow' : `${d} days`; };
export const durationText = (c: Course, s: Settings) => { const p = planOf(c, s); return p.hours === null ? 'Not stated' : `${f1(p.hours)} h`; };
export function useDelta() {
  const { prev } = useApp();
  const m = new Map(prev?.courses.map(c => [c.uid, c]));
  return (c: Linked): number | null => { const p = m.get(c.uid); return !p || p.reg === null || c.reg === null ? null : c.reg - p.reg; };
}
export const CourseLink = ({ c, sub = true }: { c: Linked; sub?: boolean }) => { const { open } = useApp(); return <button type="button" class="course" onClick={e => { e.stopPropagation(); open(c.uid); }}><span>{c.name}</span>{sub && <small>{[c.id, c.brand].filter(Boolean).join(' · ') || '\u00a0'}</small>}</button>; };

export function CourseDetail({ c }: { c: Linked }) {
  const { today, s, snaps, cur, prev } = useApp(); const d = useDelta()(c);
  const live = !!cur?.courses.some(x => x.uid === c.uid);
  const sig = signalOf(c, today, s), need = neededFor(c, s.warningFill), p = planOf(c, s), h = historyOf(snaps, c.uid), acts = live ? actionsFor(c, d, today, s) : [], why = reasonFor(c, today, s);
  const pts = h.filter(x => x.reg !== null);
  const src = p.source === 'days' ? `Converted from ${plural(c.days!, 'day')} at ${f1(s.fullDayHours)} h` : p.source === 'times' ? 'From start and end times, breaks included' : '';
  return <div class="detail">
    {!live && <p class="note">This course is not in the latest file. The details are from an earlier import.</p>}
    <div class="occ"><div><span class="big">{c.reg ?? '–'}<small> of {c.max ?? '–'}</small></span><span class="mute">{fillOf(c) === null ? 'Occupancy not known' : `${pct(fillOf(c))} occupancy`}</span></div><Meter c={c} sig={sig} wide /><div class="occ3"><span>{placesLeft(c) === null ? '–' : plural(placesLeft(c)!, 'place')} left</span><span>{need === null ? '' : need ? `${need} more to reach ${s.warningFill}%` : `Target of ${s.warningFill}% reached`}</span><span><Delta n={d} blank="New or not known" /> {prev ? `since ${fmtDay(dn(prev.asOf))}` : ''}</span></div></div>
    {live && (why || acts.length > 0) && <div class={`why w-${sig}`}><Status s={sig} />{why && <p>{why}</p>}{acts.length > 0 && <><h4>Suggested next steps</h4><ul>{acts.map(a => <li key={a}>{a}</li>)}</ul></>}</div>}
    <dl>
      <dt>Dates</dt><dd>{fmtRange(dn(c.start), dn(c.end), true)}{c.startTime !== null && `, ${fmtTime(c.startTime)}${c.endTime !== null ? `–${fmtTime(c.endTime)}` : ''}`}</dd>
      <dt>Starts in</dt><dd>{startsText(c, today)}</dd>
      <dt>Trainer</dt><dd>{c.trainers.length ? c.trainers.map(t => <div key={t.name}>{t.name}{c.trainers.length > 1 || t.hours !== null ? <span class="mute"> {f1(loadFor(c, s, t.name).reduce((a, l) => a + (l.h ?? 0), 0))} h</span> : null}</div>) : 'Not assigned'}</dd>
      <dt>Location</dt><dd>{c.location ?? 'Not stated'}</dd>
      <dt>Delivery format</dt><dd><Fmt c={c} /></dd>
      <dt>Duration</dt><dd>{p.hours === null ? 'Not stated in the file' : <>{f1(p.hours)} h over {plural(p.spread ? Math.ceil(c.days!) : p.load.length, 'calendar day')}<span class="mute"> = {f1(p.hours / s.fullDayHours)} full days</span></>}{src && <div class="mute">{src}</div>}</dd>
      <dt>Category</dt><dd>{c.category ?? 'Not stated'}</dd>
      <dt>Status in the file</dt><dd>{c.statusRaw ?? 'Not stated'}</dd>
      {Object.entries(c.extra).map(([k, v]) => <><dt key={k}>{k}</dt><dd>{v}</dd></>)}
    </dl>
    {c.sessions.length > 0 && <div><h4>Sessions</h4><ul class="plain">{c.sessions.map((x, i) => <li key={i}>{fmtRange(dn(x.start), dn(x.end), true)}{x.startTime !== null ? `, ${fmtTime(x.startTime)}${x.endTime !== null ? `–${fmtTime(x.endTime)}` : ''}` : ''}</li>)}</ul></div>}
    <div class="hist"><h4>Registrations by import</h4>{pts.length > 1 ? <LineChart pts={pts.map(x => ({ d: dn(x.asOf), v: x.reg! }))} cap={c.max} height={150} unit="registered" /> : <p class="mute">Builds up from the second import onwards.</p>}</div>
  </div>;
}
export function Drawer() {
  const { openUid, open, snaps, cur, today, s } = useApp(); const ref = useRef<HTMLDialogElement>(null);
  const c = openUid ? cur?.courses.find(x => x.uid === openUid) ?? [...snaps].reverse().flatMap(x => x.courses).find(x => x.uid === openUid) : undefined;
  useEffect(() => { const d = ref.current; if (c && d && !d.open) d.showModal(); }, [c]);
  if (!c) return null;
  return <dialog ref={ref} class="drawer" aria-label={c.name} onClose={() => open(null)} onClick={e => { if (e.target === ref.current) ref.current!.close(); }}>
    <div class="inner"><header><div><Status s={signalOf(c, today, s)} /><h2>{c.name}</h2><p class="mute">{[c.id, c.brand].filter(Boolean).join(' · ')}</p></div><button type="button" class="btn quiet" onClick={() => ref.current!.close()}>Close</button></header><CourseDetail c={c} /></div>
  </dialog>;
}
