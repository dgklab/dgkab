import { useState } from 'preact/hooks';
import { dn, dow, fmtDay, fmtRange, isoWeek, mondayOf, MONTHS, monthStart, addMonths, WD, ymd, type Day } from '../core/dates';
import { conflicts, f1, FAR, formatGroup, formatLabel, loadFor, pct, fillOf, plural, signalOf, SIGNALS, teaches, trainersIn } from '../core/metrics';
import type { Linked, Settings } from '../core/types';
import { useApp } from './state';
import { CourseLink, Empty, Fmt, FMT_VAR, FmtLegend, Icon, startsText } from './parts';
import { zeroFormat } from '../core/metrics';

const legendOf = (l: Linked[]) => { const z = zeroFormat(); l.forEach(c => z[formatGroup(c.format)]++); return z; };
function Scale({ from, weeks }: { from: Day; weeks: number }) {
  return <div class="tl-head"><span /><div class="tl-track">{Array.from({ length: weeks }, (_, i) => <span key={i} style={{ width: `${100 / weeks}%` }}><b>W{isoWeek(from + i * 7).w}</b><small>{fmtDay(from + i * 7)}</small></span>)}</div></div>;
}
/** Position on a track. Weekends take no space unless there is training on one. */
const place = (d: Day, from: Day, wk: 5 | 7) => { const i = d - from, w = Math.floor(i / 7); return w * wk + Math.min(i - w * 7, wk); };
const weekLen = (cs: Linked[], from: Day, weeks: number, s: Settings): 5 | 7 => (cs.some(c => loadFor(c, s, null).some(l => dow(l.d) > 5 && l.d >= from && l.d < from + weeks * 7)) ? 7 : 5);
function Bars({ c, from, weeks, trainer, wk, lane = 0 }: { c: Linked; wk: 5 | 7; from: Day; weeks: number; trainer: string | null; lane?: number }) {
  const { s, today, open } = useApp(); const n = weeks * wk; const ds = loadFor(c, s, trainer).map(l => l.d).filter(d => d >= from && d < from + weeks * 7);
  const runs: [Day, Day][] = []; for (const d of ds) { const r = runs[runs.length - 1]; if (r && place(d, from, wk) === place(r[1], from, wk) + 1) r[1] = d; else runs.push([d, d]); }
  const sig = signalOf(c, today, s);
  return <>{runs.map(([a, b]) => <button type="button" key={a} class={`tl-bar${sig === 'cancelled' ? ' off' : ''}`} style={{ left: `calc(${(place(a, from, wk) / n) * 100}% + 1px)`, width: `max(7px, calc(${((place(b, from, wk) - place(a, from, wk) + 1) / n) * 100}% - 2px))`, top: `${lane * 18}px`, background: FMT_VAR[formatGroup(c.format)] }} onClick={() => open(c.uid)} aria-label={`${c.name}, ${fmtRange(a, b)}`} data-tip={`${c.name}\n${fmtRange(dn(c.start), dn(c.end))}${c.location ? `, ${c.location}` : ''}\n${c.reg ?? '–'} of ${c.max ?? '–'} places, ${SIGNALS[sig].label.toLowerCase()}`} />)}</>;
}
const Grid = ({ from, weeks, today, wk }: { from: Day; weeks: number; today: Day; wk: 5 | 7 }) => <>{Array.from({ length: weeks }, (_, i) => <i key={i} class="tl-week" style={{ left: `${(i / weeks) * 100}%` }} />)}{today >= from && today < from + weeks * 7 && <i class="tl-now" style={{ left: `${(place(today, from, wk) / (weeks * wk)) * 100}%` }} />}</>;

/** One row per course, in order of start date. */
export function Timeline({ list, weeks, from: f0, limit }: { list: Linked[]; weeks: number; from?: Day; limit?: number }) {
  const { today, s, who } = useApp(); const from = f0 ?? mondayOf(today);
  const rows = list.filter(c => loadFor(c, s, who).some(l => l.d >= from && l.d < from + weeks * 7)).sort((a, b) => a.start.localeCompare(b.start));
  if (!rows.length) return <Empty title={`No training in these ${weeks} weeks`} />;
  const show = limit ? rows.slice(0, limit) : rows; const wk = weekLen(rows, from, weeks, s);
  return <div class="scroll"><div class="tl"><Scale from={from} weeks={weeks} />{show.map(c => <div class="tl-row" key={c.uid}><div class="tl-name"><Icon s={signalOf(c, today, s)} label /><CourseLink c={c} sub={false} /><small>{fmtRange(dn(c.start), dn(c.end))}</small></div><div class="tl-track"><Grid from={from} weeks={weeks} today={today} wk={wk} /><Bars c={c} from={from} weeks={weeks} trainer={who} wk={wk} /></div></div>)}</div>
    <div class="tl-foot"><FmtLegend of={legendOf(show)} />{rows.length > show.length && <span class="mute">{rows.length - show.length} more in these weeks</span>}</div></div>;
}
/** One row per trainer; overlapping courses are stacked so that they stay visible. */
export function TeamTimeline({ list, weeks }: { list: Linked[]; weeks: number }) {
  const { today, s, setWho } = useApp(); const from = mondayOf(today), to = from + weeks * 7 - 1;
  const act = list.filter(c => c.status !== 'cancelled'); const wk = weekLen(act, from, weeks, s); const clash = conflicts(act, { from, to, label: '' }, s).filter(c => c.certain);
  return <div class="scroll"><div class="tl"><Scale from={from} weeks={weeks} />{trainersIn(act).map(t => {
    const cs = act.filter(c => teaches(c, t)).map(c => ({ c, ds: loadFor(c, s, t).map(l => l.d).filter(d => d >= from && d <= to) })).filter(x => x.ds.length).sort((a, b) => a.ds[0] - b.ds[0]);
    const lanes: Day[] = []; const at = cs.map(x => { let i = lanes.findIndex(e => e < x.ds[0]); if (i < 0) i = lanes.length; lanes[i] = x.ds[x.ds.length - 1]; return i; });
    const h = cs.reduce((a, x) => a + loadFor(x.c, s, t).filter(l => l.d >= from && l.d <= to).reduce((p, l) => p + (l.h ?? 0), 0), 0), bad = clash.filter(x => x.trainer === t).length;
    return <div class="tl-row" key={t}><div class="tl-name"><button type="button" class="course" onClick={() => setWho(t)}><span>{t}</span></button><small>{bad ? <><Icon s="critical" /> {plural(bad, 'overlap')}</> : `${f1(h)} h`}</small></div><div class="tl-track" style={{ height: `${Math.max(1, lanes.length) * 18}px` }}><Grid from={from} weeks={weeks} today={today} wk={wk} />{cs.map((x, i) => <Bars key={x.c.uid} c={x.c} from={from} weeks={weeks} trainer={t} lane={at[i]} wk={wk} />)}</div></div>;
  })}</div><div class="tl-foot"><FmtLegend of={legendOf(act)} /></div></div>;
}
export function TimelineView({ list }: { list: Linked[] }) {
  const { today, range } = useApp(); const W = 8;
  const base = mondayOf(range.from > today - 800 && range.from > 0 ? range.from : list[0] ? Math.min(dn(list[0].start), today) : today);
  const [off, setOff] = useState(0); const from = base + off * 7;
  return <><div class="pager"><button type="button" class="btn quiet" onClick={() => setOff(off - W)}>Earlier</button><strong>{fmtRange(from, from + W * 7 - 1, true)}</strong><button type="button" class="btn quiet" onClick={() => setOff(off + W)}>Later</button>{off !== 0 && <button type="button" class="link" onClick={() => setOff(0)}>Back to start</button>}</div><Timeline key={from} list={list} weeks={W} from={from} /></>;
}

export function Calendar({ list }: { list: Linked[] }) {
  const { today, s, who, open, range } = useApp();
  const [m, setM] = useState(() => { const lo = range.from > 0 && range.from < FAR ? range.from : today; const first = list.flatMap(c => loadFor(c, s, who).map(l => l.d)).filter(d => d >= lo).reduce((a, b) => Math.min(a, b), FAR); return monthStart(first < FAR ? first : lo); }); const [exp, setExp] = useState<Day | null>(null); const [sel, setSel] = useState<Day | null>(null);
  const weeks: Day[] = []; for (let w = mondayOf(m); w < addMonths(m, 1); w += 7) weeks.push(w);
  const items = list.map(c => ({ c, ds: new Set(loadFor(c, s, who).map(l => l.d)) }));
  const weekend = items.some(x => [...x.ds].some(d => dow(d) > 5 && d >= weeks[0] && d < weeks[0] + weeks.length * 7)); const D = weekend ? 7 : 5; const CAP = 4;
  const day = sel !== null ? items.filter(x => x.ds.has(sel)).map(x => x.c) : [];
  return <><div class="pager"><button type="button" class="btn quiet" onClick={() => { setM(addMonths(m, -1)); setSel(null); }}>Previous</button><strong>{MONTHS[ymd(m).m - 1]} {ymd(m).y}</strong><button type="button" class="btn quiet" onClick={() => { setM(addMonths(m, 1)); setSel(null); }}>Next</button><button type="button" class="link" onClick={() => setM(monthStart(today))}>This month</button><FmtLegend of={legendOf(list)} /></div>
    {range.from > addMonths(m, 1) - 1 || range.to < m ? <p class="note">This month is outside the selected period ({range.label}), so its courses are not shown.</p> : m < range.from && range.from > 0 ? <p class="note">Courses that ended before {fmtDay(range.from)} are outside the selected period.</p> : null}
    <div class="scroll"><div class="cal" style={{ '--d': D }}><div class="cal-h"><span />{WD.slice(1, D + 1).map(d => <span key={d}>{d}</span>)}</div>{weeks.map(w => {
      const seg = items.flatMap(x => { const out: { c: Linked; a: number; b: number }[] = []; for (let i = 0; i < D; i++) if (x.ds.has(w + i)) { const l = out[out.length - 1]; if (l && l.b === i - 1) l.b = i; else out.push({ c: x.c, a: i, b: i }); } return out; }).sort((x, y) => x.a - y.a || y.b - x.b);
      const lanes: number[] = []; const pos = seg.map(x => { let i = lanes.findIndex(e => e < x.a); if (i < 0) i = lanes.length; lanes[i] = x.b; return i; });
      const all = exp === w || lanes.length <= CAP + 1; const vis = all ? lanes.length : CAP; const hidden = seg.filter((_, i) => pos[i] >= vis).length;
      return <div class="cal-w" key={w}><span class="wk">W{isoWeek(w).w}</span>{Array.from({ length: D }, (_, i) => <button type="button" key={i} class={`cal-d${w + i === today ? ' now' : ''}${ymd(w + i).m !== ymd(m).m ? ' out' : ''}${sel === w + i ? ' sel' : ''}`} style={{ gridColumn: i + 2 }} aria-label={fmtDay(w + i, { wd: true, y: true })} onClick={() => setSel(sel === w + i ? null : w + i)}><span>{ymd(w + i).d}</span></button>)}
        {seg.map((x, i) => pos[i] < vis && <button type="button" key={x.c.uid + x.a} class={`cal-b${x.c.status === 'cancelled' ? ' off' : ''}`} style={{ gridColumn: `${x.a + 2} / ${x.b + 3}`, gridRow: pos[i] + 2, borderColor: FMT_VAR[formatGroup(x.c.format)] }} onClick={() => open(x.c.uid)} data-tip={`${x.c.name}\n${fmtRange(dn(x.c.start), dn(x.c.end))}, ${formatLabel(x.c.format)}\n${x.c.reg ?? '–'} of ${x.c.max ?? '–'} places (${pct(fillOf(x.c))})\n${x.c.trainers.map(t => t.name).join(', ')}`}><Icon s={signalOf(x.c, today, s)} /><span>{x.c.name}</span></button>)}
        {(hidden > 0 || exp === w) && <button type="button" class="cal-more link" style={{ gridRow: vis + 2 }} onClick={() => setExp(exp === w ? null : w)}>{hidden > 0 ? `Show ${hidden} more this week` : 'Show fewer'}</button>}</div>;
    })}</div></div>
    {sel !== null && <div class="dayp"><h3>{fmtDay(sel, { wd: true, y: true })}</h3>{day.length ? <ul class="plain">{day.map(c => <li key={c.uid}><Icon s={signalOf(c, today, s)} label /> <CourseLink c={c} sub={false} /> <Fmt c={c} /> <span class="mute">{c.trainers.map(t => t.name).join(', ')} · {startsText(c, today)}</span></li>)}</ul> : <p class="mute">No training scheduled in this selection. Holidays and other work are not part of the file, so this does not mean the day is free.</p>}</div>}</>;
}
