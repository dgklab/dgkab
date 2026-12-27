import type { ComponentChildren } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import { fmtDay, fmtPeriod, type Day, type Grain } from '../core/dates';
import { daysUntil, f0, f1, fillOf, GROUP_LABEL, GROUPS, pct, signalOf, type ByFormat } from '../core/metrics';
import type { Linked } from '../core/types';
import { useApp } from './state';
import { FMT_VAR } from './parts';

export function useWidth(): [{ current: HTMLDivElement | null }, number] {
  const r = useRef<HTMLDivElement>(null); const [w, setW] = useState(0);
  useEffect(() => { const el = r.current!; const o = new ResizeObserver(e => setW(Math.floor(e[0].contentRect.width))); o.observe(el); return () => o.disconnect(); }, []);
  return [r, w];
}
/** Clean axis steps from zero. Whole numbers only when the data is counted in units. */
export const ticks = (max: number, n = 4, whole = false): number[] => {
  if (max <= 0) return [0, 1];
  const raw = max / n, p = 10 ** Math.floor(Math.log10(raw)); let st = [1, 2, 2.5, 5, 10].map(k => k * p).find(k => k >= raw - 1e-9)!;
  if (whole) st = Math.max(1, Math.ceil(st));
  const out = [0]; while (out[out.length - 1] < max - 1e-9) out.push(Math.round((out[out.length - 1] + st) * 1e6) / 1e6);
  return out;
};
const topRound = (x: number, y: number, w: number, h: number, r: number) => { const q = Math.min(r, h, w / 2); return `M${x},${y + h}V${y + q}q0,${-q} ${q},${-q}h${w - 2 * q}q${q},0 ${q},${q}V${y + h}Z`; };

export interface Col { start: Day; by: ByFormat; total: number; tip?: string }
/** Columns stacked by delivery format, with an optional limit line. */
export function Columns({ data, grain, unit, limit, height = 220, onPick, whole, label }: { data: Col[]; grain: Grain; unit: string; limit?: { v: number; name: string }; height?: number; onPick?(d: Day): void; whole?: boolean; label: string }) {
  const [ref, W] = useWidth();
  const L = 38, B = grain === 'week' ? 36 : 24, T = 20;
  const max = Math.max(...data.map(d => d.total), limit ? limit.v * 1.08 : 0, 0.001);
  const tk = ticks(max, 4, whole), top = tk[tk.length - 1], H = height - T - B, y = (v: number) => T + H - (v / top) * H;
  const band = (W - L) / Math.max(1, data.length), bw = Math.min(24, Math.max(3, band * 0.62));
  const every = Math.max(1, Math.ceil((grain === 'week' ? 30 : 52) / band));
  const best = data.reduce((a, d, i) => (d.total > data[a].total ? i : a), 0);
  return <div ref={ref} class="chart" style={{ height }}>{W > 0 && <svg width={W} height={height} role="group" aria-label={label}>
    {tk.map(t => <g key={t}><line x1={L} x2={W} y1={y(t)} y2={y(t)} class={t ? 'grid' : 'axis'} /><text x={L - 8} y={y(t) + 4} class="tk" text-anchor="end">{f1(t)}</text></g>)}
    {data.map((d, i) => {
      const cx = L + band * i + band / 2; let acc = 0; const parts = GROUPS.filter(g => d.by[g] > 0);
      const shown = i % every === 0; const newMonth = grain === 'week' && shown && (i === 0 || fmtDay(d.start).split(' ')[1] !== fmtDay(data[Math.max(0, i - every)].start).split(' ')[1]);
      return <g key={d.start}>
        {parts.map((g, k) => { const h = (d.by[g] / top) * H, y1 = y(acc + d.by[g]); acc += d.by[g]; const gap = k < parts.length - 1 ? 2 : 0; const hh = Math.max(1, h - (k ? 2 : 0)); return gap || parts.length === 0 ? <rect key={g} x={cx - bw / 2} y={y1} width={bw} height={hh} fill={FMT_VAR[g]} /> : <path key={g} d={topRound(cx - bw / 2, y1, bw, hh, 4)} fill={FMT_VAR[g]} />; })}
        {i === best && d.total > 0 && <text x={cx} y={y(d.total) - 5} class="lb" text-anchor="middle">{f0(d.total)}</text>}
        {shown && <text x={cx} y={height - B + 15} class="tk" text-anchor="middle">{fmtPeriod(d.start, grain)}</text>}
        {newMonth && <text x={cx} y={height - 5} class="tk mo" text-anchor="middle">{fmtDay(d.start).split(' ')[1]}</text>}
        <rect x={L + band * i} y={T} width={band} height={H + B} class={`hit${onPick ? ' pick' : ''}`} tabIndex={0} role={onPick ? 'button' : 'img'} aria-label={`${fmtPeriod(d.start, grain)}: ${f1(d.total)} ${unit}`} onClick={() => onPick?.(d.start)} onKeyDown={e => { if (onPick && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); onPick(d.start); } }}
          data-tip={`${grain === 'week' ? `${fmtPeriod(d.start, grain)}, from ${fmtDay(d.start)}` : fmtPeriod(d.start, grain)}\n${f1(d.total)} ${unit}${parts.length > 1 || (parts.length === 1 && d.total === d.by[parts[0]]) ? parts.map(g => `\n${GROUP_LABEL[g]}: ${f1(d.by[g])}`).join('') : ''}${d.tip ? '\n' + d.tip : ''}`} />
      </g>;
    })}
    {limit && limit.v <= top && <g><line x1={L} x2={W} y1={y(limit.v)} y2={y(limit.v)} class="ref" /><text x={W} y={y(limit.v) - 5} class="lb halo" text-anchor="end">{limit.name}</text></g>}
  </svg>}</div>;
}
export function LineChart({ pts, cap, height = 190, unit }: { pts: { d: Day; v: number; tip?: string }[]; cap?: number | null; height?: number; unit: string }) {
  const [ref, W] = useWidth(); const L = 38, R = 34, T = 16, B = 22;
  const tk = ticks(Math.max(...pts.map(p => p.v), cap ?? 0), 4, true), top = tk[tk.length - 1], H = height - T - B;
  const d0 = pts[0].d, d1 = pts[pts.length - 1].d; const x = (d: Day) => L + 6 + ((d - d0) / Math.max(1, d1 - d0)) * (W - L - R - 6), y = (v: number) => T + H - (v / top) * H;
  const every = Math.max(1, Math.ceil(pts.length / Math.max(1, Math.floor((W - L - R) / 56)))); const last = pts[pts.length - 1];
  return <div ref={ref} class="chart" style={{ height }}>{W > 0 && <svg width={W} height={height} role="group" aria-label={`${unit} by import`}>
    {tk.map(t => <g key={t}><line x1={L} x2={W - R} y1={y(t)} y2={y(t)} class={t ? 'grid' : 'axis'} /><text x={L - 8} y={y(t) + 4} class="tk" text-anchor="end">{f0(t)}</text></g>)}
    {cap && <g><line x1={L} x2={W - R} y1={y(cap)} y2={y(cap)} class="ref" /><text x={L + 6} y={y(cap) - 5} class="lb halo">Capacity {cap}</text></g>}
    <polyline points={pts.map(p => `${x(p.d)},${y(p.v)}`).join(' ')} class="line" />
    {pts.map((p, i) => <g key={p.d + '-' + i}><circle cx={x(p.d)} cy={y(p.v)} r="4" class="dot" /><circle cx={x(p.d)} cy={y(p.v)} r="13" class="hit" tabIndex={0} role="img" aria-label={`${fmtDay(p.d)}: ${p.v} ${unit}`} data-tip={`File of ${fmtDay(p.d, { y: true })}\n${f0(p.v)} ${unit}${p.tip ? '\n' + p.tip : ''}`} />{(pts.length - 1 - i) % every === 0 && <text x={x(p.d)} y={height - 5} class="tk" text-anchor="middle">{fmtDay(p.d)}</text>}</g>)}
    <text x={x(last.d) + 9} y={y(last.v) + 4} class="lb">{f0(last.v)}</text>
  </svg>}</div>;
}
/** Occupancy against time left. The shaded areas are the warning rules themselves. */
export function RiskMap({ list, height = 300 }: { list: Linked[]; height?: number }) {
  const { today, s, open } = useApp(); const [ref, W] = useWidth(); const L = 44, B = 38, T = 10, R = 8, H = height - T - B;
  const span = Math.max(45, Math.ceil((Math.max(s.warningDays, s.criticalDays) * 1.5) / 5) * 5);
  const data = list.map(c => ({ c, f: fillOf(c), d: daysUntil(c, today), g: signalOf(c, today, s) })).filter(x => x.f !== null && x.d >= 0 && x.d <= span && x.g !== 'cancelled' && x.g !== 'done');
  const top = Math.max(100, ...data.map(x => Math.ceil(x.f! / 10) * 10)); const x = (d: number) => L + 8 + (d / span) * (W - L - R - 16), y = (f: number) => T + H - (f / top) * H;
  const seen = new Map<string, number>();
  const zone = (d: number, f: number, k: string) => <rect x={L} y={y(Math.min(f, top))} width={Math.max(0, x(Math.min(d, span)) - L)} height={T + H - y(Math.min(f, top))} class={k} />;
  return <div ref={ref} class="chart" style={{ height }}>{W > 0 && <svg width={W} height={height} role="group" aria-label="Occupancy and days until start for each course">
    {zone(s.warningDays, s.warningFill, 'z-warning')}{zone(s.criticalDays, s.criticalFill, 'z-clear')}{zone(s.criticalDays, s.criticalFill, 'z-critical')}
    {[0, 25, 50, 75, 100].map(t => <g key={t}><line x1={L} x2={W - R} y1={y(t)} y2={y(t)} class={t ? 'grid' : 'axis'} /><text x={L - 8} y={y(t) + 4} class="tk" text-anchor="end">{t}%</text></g>)}
    {Array.from({ length: Math.floor(span / 7) + 1 }, (_, i) => i * 7).filter((_, i) => W > 480 || i % 2 === 0).map(d => <text key={d} x={x(d)} y={height - B + 15} class="tk" text-anchor="middle">{d === 0 ? 'Today' : d}</text>)}
    <text x={(W + L) / 2} y={height - 4} class="tk" text-anchor="middle">Days until the course starts</text>
    <text x={L + 6} y={y(s.criticalFill) + 14} class="lb z">Critical</text>{y(s.criticalFill) - y(s.warningFill) > 18 && <text x={L + 6} y={y(s.warningFill) + 14} class="lb z">Warning</text>}
    {data.map(({ c, f, d, g }) => { const k = `${d}|${Math.round(f! / 4)}`, n = seen.get(k) ?? 0; seen.set(k, n + 1); const cx = x(d) + n * 7, cy = y(f!);
      return <g key={c.uid} class={`pt sig-${g}`} tabIndex={0} role="button" aria-label={`${c.name}: ${pct(f)} full, ${d} days left`} onClick={() => open(c.uid)} onKeyDown={e => { if (e.key === 'Enter') open(c.uid); }} data-tip={`${c.name}\n${c.reg} of ${c.max} places, ${pct(f)}\n${d === 0 ? 'Starts today' : `Starts in ${d} days`}`}>
        <circle cx={cx} cy={cy} r="12" class="hit" />{g === 'critical' ? <path d={`M${cx},${cy - 7}l7,7l-7,7l-7,-7Z`} /> : g === 'warning' ? <path d={`M${cx},${cy - 7}l7,12h-14Z`} /> : g === 'over' ? <rect x={cx - 5} y={cy - 5} width="10" height="10" rx="1" /> : <circle cx={cx} cy={cy} r="5" />}</g>; })}
  </svg>}</div>;
}
export const TableAlt = ({ children, label = 'Show as table' }: { children: ComponentChildren; label?: string }) => <details class="alt"><summary>{label}</summary><div class="scroll">{children}</div></details>;
