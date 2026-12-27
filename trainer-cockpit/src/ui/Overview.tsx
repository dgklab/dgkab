import { dn, fmtDay, fmtTime } from '../core/dates';
import { aggregate, conflicts, daysUntil, f0, f1, neededFor, pct, plural, signalOf, SIGNALS, signed, type Signal } from '../core/metrics';
import { CHANGE_LABEL, CHANGE_ORDER, workloadChanges } from '../core/history';
import { insights } from '../core/insights';
import { useApp } from './state';
import { CourseLink, Delta, Empty, Figures, Icon, Meter, NoMatch, Panel, startsText, useDelta } from './parts';
import { TeamTimeline, Timeline } from './Timeline';

export function Overview() {
  const a = useApp(); const { list, range, who, isMe, today, s, cur, prev, changes, go, open, save, trainers, setWho } = a;
  const delta = useDelta();
  const g = aggregate(list, range, who, today, s);
  const live = list.filter(c => !['cancelled', 'done', 'running'].includes(signalOf(c, today, s)));
  const clash = conflicts(list, { ...range, from: Math.max(range.from, today) }, s).filter(c => c.certain && (!who || c.trainer === who));
  const attention = live.map(c => ({ c, g: signalOf(c, today, s) })).filter(x => ['critical', 'warning', 'over', 'nodata'].includes(x.g)).sort((x, y) => SIGNALS[x.g].rank - SIGNALS[y.g].rank || x.c.start.localeCompare(y.c.start));
  const nCrit = g.signal.critical, nWarn = g.signal.warning; const next = live[0];
  const tips = cur ? insights({ list, range, trainer: who, today, s, cur, prev, changes }).filter(i => !['clash', 'over'].includes(i.id)) : [];
  const title = !list.length ? 'Nothing scheduled in this selection'
    : nCrit ? `${plural(nCrit, 'critical course')}${clash.length ? ` and ${plural(clash.length, 'double booking')}` : ''} to act on`
      : clash.length ? `${plural(clash.length, 'double booking')} to resolve` : nWarn ? `No critical courses, ${nWarn} to watch` : 'No courses need attention';
  const counts = CHANGE_ORDER.map(t => ({ t, l: changes.filter(c => c.type === t) })).filter(x => x.l.length && x.t !== 'details' && x.t !== 'finished');
  const w = prev && cur ? workloadChanges(prev, cur, today, s).filter(x => !who || x.trainer === who).reduce((x, y) => x + y.after - y.before, 0) : 0;
  const past = range.from < today; const hyb = g.hoursBy.hybrid, oth = g.hoursBy.other;
  const share = (h: number) => (g.hours ? `${Math.round((h / g.hours) * 100)}% of hours` : 'No hours');
  const max = who ? 7 : 9;
  return <>
    {!s.me && <div class="ask"><div><strong>Who are you?</strong><span>Choose your name once and the cockpit opens on your own courses.</span></div><select id="me-pick" aria-label="Your name" value="" onChange={e => { const v = e.currentTarget.value; save({ me: v, scope: 'me' }); setWho(v); }}><option value="" disabled>Choose your name</option>{trainers.map(t => <option key={t}>{t}</option>)}</select></div>}
    <div class="head over"><div><p class="who">{who ? (isMe ? `My overview: ${who}` : who) : 'Team overview'}</p><h1>{title}</h1>
      {next && <p>Next: <button type="button" class="link" onClick={() => open(next.uid)}>{next.name}</button>, {startsText(next, today).toLowerCase() === 'today' ? 'today' : `${fmtDay(dn(next.start), { wd: true })}${daysUntil(next, today) === 1 ? ' (tomorrow)' : ''}`}{next.startTime !== null && ` at ${fmtTime(next.startTime)}`}{next.location && `, ${next.location}`}. {next.reg === null ? '' : `${plural(next.reg, 'participant')}.`}</p>}</div></div>
    <Figures items={[
      { label: past ? 'Courses' : 'Upcoming courses', value: f0(g.courses), sub: past ? `${g.done} completed` : g.signal.running ? `${g.signal.running} in progress` : `${range.label.toLowerCase()}`, on: () => go('activities'), tip: 'Courses with training in the selected period.\nCancelled courses are not counted.' },
      { label: 'Participants', value: f0(g.reg), sub: g.regUnknown ? `${plural(g.regUnknown, 'course')} without data` : 'registered', on: () => go('occupancy'), tip: 'Registered participants.\nEach course is counted once.' },
      { label: 'Average fill rate', value: pct(g.fill === null ? null : Math.round(g.fill)), sub: g.capacity ? `${f0(g.fillReg)} of ${f0(g.capacity)} places` : 'No data', on: () => go('occupancy'), tip: `Weighted fill rate.\nAll registered participants divided by all places.${g.capUnknown ? `\n${plural(g.capUnknown, 'course')} with missing figures left out.` : ''}` },
      { label: 'Critical courses', value: <>{nCrit > 0 && <Icon s="critical" />}{nCrit}</>, tone: nCrit ? 'critical' : undefined, sub: `${plural(nWarn, 'warning')}`, on: () => go('critical'), tip: `Below ${s.criticalFill}% and starting within ${s.criticalDays} days.\nChange the limits under Settings.` },
      { label: 'Training days', value: f1(g.days), sub: `= ${f1(g.fullDays)} full days`, on: () => go('workload'), tip: who ? `Calendar days with training.\nTwo courses on one day count as one day. Full days are hours divided by ${s.fullDayHours}.` : 'Course days, each course once.\nA course with two trainers is not counted twice.' },
      { label: 'Training hours', value: f0(g.hours), sub: g.hoursUnknown ? `${plural(g.hoursUnknown, 'course')} without duration` : who ? 'scheduled' : 'each course once', on: () => go('workload'), tip: 'Scheduled hours that fall in the selected period.' },
      { label: 'Distance learning', value: `${f0(g.hoursBy.distance)} h`, sub: share(g.hoursBy.distance), on: () => go('formats'), tip: hyb || oth ? `Hybrid and other formats are not included.\nHybrid ${f0(hyb)} h, other ${f0(oth)} h` : 'Scheduled hours delivered remotely.' },
      { label: 'Face-to-face', value: `${f0(g.hoursBy.face)} h`, sub: share(g.hoursBy.face), on: () => go('formats'), tip: hyb || oth ? `Hybrid and other formats are not included.\nHybrid ${f0(hyb)} h, other ${f0(oth)} h` : 'Scheduled hours delivered in person.' },
    ]} />
    {!list.length ? <NoMatch /> : <>
      <div class="cols c74">
        <Panel flush title="Requires attention" right={attention.length > max && <a class="link" href="#/critical">Show all {attention.length}</a>}>
          {!clash.length && !attention.length ? <Empty title="Nothing to act on">Every upcoming course is on target, or far enough away.</Empty> : <ul class="att">
            {clash.slice(0, 3).map((c, i) => <li key={i} class="clash"><Icon s="critical" /><div class="what"><span class="t">Double booking on {fmtDay(c.days[0], { wd: true })}{!who && `: ${c.trainer}`}</span><small><button class="link" onClick={() => open(c.a.uid)}>{c.a.name}</button> and <button class="link" onClick={() => open(c.b.uid)}>{c.b.name}</button></small></div><span class="need">{c.why}</span></li>)}
            {attention.slice(0, max - Math.min(3, clash.length)).map(({ c, g: sig }) => { const n = neededFor(c, s.warningFill); const d = delta(c); return <li key={c.uid}><span data-tip={SIGNALS[sig].label}><Icon s={sig} label /></span><div class="what"><CourseLink c={c} sub={false} /><small>{fmtDay(dn(c.start), { wd: true })}, {startsText(c, today).toLowerCase()}{c.location && `, ${c.location}`}</small></div>
              <div class="occ-c"><span>{c.reg ?? '–'}/{c.max ?? '–'}</span><Meter c={c} sig={sig} /></div><span class="need">{sig === 'over' ? `${c.reg! - c.max!} over capacity` : sig === 'nodata' ? 'Fill rate not known' : `${n} more needed`}{d ? <small><Delta n={d} /> this week</small> : null}</span></li>; })}</ul>}
        </Panel>
        <Panel flush title={prev ? `Since ${fmtDay(dn(prev.asOf), { wd: true })}` : 'Weekly changes'} right={prev && <a class="link" href="#/changes">All changes</a>}>
          {!prev ? <Empty title="Available after the next import">The cockpit compares each file with the one from the week before.</Empty> : !counts.length && Math.abs(w) < 0.05 ? <Empty title="No changes">The two files agree for this selection.</Empty> : <ul class="chg">
            {counts.map(({ t, l }) => <li key={t}><button type="button" onClick={() => go('changes', { changeType: t })}><b>{l.length}</b><span>{CHANGE_LABEL[t]}<small>{l.length === 1 ? `${l[0].course.name}${l[0].delta && t !== 'rescheduled' ? ` (${signed(l[0].delta)})` : ''}` : t === 'regUp' || t === 'regDown' ? `${signed(l.reduce((x, y) => x + y.delta!, 0))} participants in total` : `${l[0].course.name} and ${l.length - 1} more`}</small></span></button></li>)}
            {Math.abs(w) >= 0.05 && <li><button type="button" onClick={() => go('changes')}><b>{signed(w, 1)}</b><span>Planned hours from today<small>{who ? `${isMe ? 'Your' : 'Their'} upcoming workload` : 'All trainers together'}</small></span></button></li>}</ul>}
        </Panel>
      </div>
      <Panel title="Coming weeks" sub={who ? 'Each course on its training days' : 'Each trainer’s courses'} right={<a class="link" href="#/activities">All activities</a>}>{who ? <Timeline list={live.concat(list.filter(c => signalOf(c, today, s) === 'running'))} weeks={8} limit={10} /> : <TeamTimeline list={list} weeks={8} />}</Panel>
      {tips.length > 0 && <Panel flush title="Worth knowing"><ul class="tips">{tips.slice(0, 6).map(i => <li key={i.id}><button type="button" onClick={() => go(i.go.view as never, i.go)}><Icon s={({ critical: 'critical', warning: 'warning', info: 'early', good: 'healthy' } as Record<string, Signal>)[i.tone]} /><span><strong>{i.text}</strong><small>{i.detail}</small></span></button></li>)}</ul></Panel>}
    </>}
  </>;
}
