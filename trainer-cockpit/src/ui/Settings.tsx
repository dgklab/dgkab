import { useState } from 'preact/hooks';
import { fmtDay, localToday, WEEKDAYS } from '../core/dates';
import { FIELDS } from '../core/columns';
import { fillOf, neededFor, pct, PRESETS } from '../core/metrics';
import { DEFAULTS } from '../core/types';
import { signalOf } from '../core/metrics';
import { iso } from '../core/dates';
import type { Course } from '../core/types';
import { useApp, VIEWS } from './state';
import { Head, Meter, Num, Panel, Status } from './parts';
import { Limits } from './Analysis';

function Try() {
  const { s, today } = useApp(); const [m, setM] = useState(16), [r, setR] = useState(6), [d, setD] = useState(12);
  const c = { reg: r, max: m, start: iso(today + d), end: iso(today + d), status: 'planned' } as Course; const sig = signalOf(c, today, s), n = neededFor(c, s.warningFill)!;
  return <div class="try"><h4>Try the limits</h4><div class="limits"><Num id="tm" label="Maximum participants" min={1} max={500} v={m} on={setM} /><Num id="tr" label="Registered" min={0} max={500} v={r} on={setR} /><Num id="td" label="Days until start" min={0} max={365} v={d} on={setD} /></div><div class="res"><Status s={sig} /><Meter c={c} sig={sig} wide /><b>{pct(fillOf(c))}</b><span>{n ? `${n} more needed to reach ${s.warningFill}%` : 'Target reached'}</span></div></div>;
}
const DEFS = (s: { fullDayHours: number; warningFill: number; intensiveHours: number; countWeekends: boolean }): [string, string][] => [
  ['Upcoming course', 'A course whose last day is today or later. Cancelled courses are listed but never counted in any figure.'],
  ['Registered participants', 'The number in the file, each course once. A missing number stays missing; it is never read as zero.'],
  ['Course fill rate', 'Registered ÷ maximum participants × 100. Not available when either figure is missing.'],
  ['Average or overall fill rate', 'All registered participants ÷ all places, for courses where both are known. Large courses therefore weigh more than small ones.'],
  ['Places left', 'Maximum − registered for each course, never below zero, then added up.'],
  ['Needed to reach the target', `The smallest whole number of extra registrations that brings the course to ${s.warningFill}%.`],
  ['Below target, early', 'Under the target but too far from the start for a warning. Shown separately from Healthy so that a nearly empty course never looks fine.'],
  ['Calendar days', `Dates with training. ${s.countWeekends ? 'Weekends inside a course count.' : 'Weekends inside a longer course do not count.'} For one trainer, two courses on the same date are one day. For the team, course days are added up with each course once.`],
  ['Full training days', `Training hours ÷ ${s.fullDayHours}. A four-hour course is ${(4 / s.fullDayHours).toFixed(1).replace('.0', '')} of a full day.`],
  ['Training hours', 'The duration in the file, spread evenly over the course’s training days, so that a period only includes hours inside it. If only days are stated, they are converted; if only times are stated, the span between them is used. Otherwise the duration is unknown and left out, and the number of such courses is shown.'],
  ['A trainer’s hours', 'The hours stated for that trainer. If the file does not say, each trainer on a course is assumed to teach all of it.'],
  ['Team hours', 'Course hours count each course once. Trainer hours add up every trainer’s time, so a course with two trainers counts twice there, and only there.'],
  ['Intensive week', `A week with ${s.intensiveHours} training hours or more for one trainer.`],
  ['Scheduling conflict', 'Certain when times overlap, or when the hours on one day exceed a full day by more than an hour. Otherwise shown as something to check.'],
  ['Previous import', 'The latest file from an earlier week. A corrected file uploaded in the same week is compared with the week before, not with the first version.'],
  ['No longer in the file', 'The course was listed last week and is absent now. This is never treated as a cancellation.'],
];
export function SettingsView() {
  const { s, save, trainers, setWho, raw, wipe, say, mode, go } = useApp(); const [sure, setSure] = useState(false); const last = raw.length;
  return <><Head title="Settings">Saved in this browser. Changes take effect at once, in every view.</Head>
    <Panel title="Start page and scope"><div class="limits">
      <div class="ctl"><label for="s-me">I am</label><select id="s-me" value={s.me ?? ''} onChange={e => { const v = e.currentTarget.value || null; save({ me: v }); setWho(s.scope === 'me' ? v : null); }}><option value="">Not chosen</option>{s.me && !trainers.includes(s.me) && <option>{s.me}</option>}{trainers.map(t => <option key={t}>{t}</option>)}</select></div>
      <div class="ctl"><label for="s-sc">Open with</label><select id="s-sc" value={s.scope} onChange={e => { const v = e.currentTarget.value as 'me' | 'team'; save({ scope: v }); setWho(v === 'me' ? s.me : null); }}><option value="me">My courses</option><option value="team">Whole team</option></select></div>
      <div class="ctl"><label for="s-la">First page</label><select id="s-la" value={s.landing} onChange={e => save({ landing: e.currentTarget.value })}>{VIEWS.slice(0, 7).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></div>
      <div class="ctl"><label for="s-pe">Default period</label><select id="s-pe" value={s.period} onChange={e => save({ period: e.currentTarget.value })}>{PRESETS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></div>
      <div class="ctl"><label for="s-dw">Import day</label><select id="s-dw" value={s.importDow} onChange={e => save({ importDow: +e.currentTarget.value })}>{WEEKDAYS.slice(1).map((d, i) => <option key={d} value={i + 1}>{d}</option>)}</select></div></div></Panel>
    <Panel title="Early-warning limits" sub="Proposed defaults, not established Academy rules" right={<button type="button" class="btn quiet" onClick={() => save({ criticalFill: DEFAULTS.criticalFill, criticalDays: DEFAULTS.criticalDays, warningFill: DEFAULTS.warningFill, warningDays: DEFAULTS.warningDays })}>Restore defaults</button>}><Limits s={s} save={save} /><Try /></Panel>
    <Panel title="Workload"><div class="limits"><Num id="fd" label="A full training day is" unit="hours" min={1} max={24} step={0.5} v={s.fullDayHours} on={n => save({ fullDayHours: n })} /><Num id="ih" label="An intensive week has at least" unit="hours" min={1} max={100} v={s.intensiveHours} on={n => save({ intensiveHours: n })} /><label class="check"><input type="checkbox" checked={s.countWeekends} onChange={e => save({ countWeekends: e.currentTarget.checked })} /><span>Count weekends inside longer courses as training days</span></label></div></Panel>
    <Panel id="definitions" title="How the figures are defined"><dl class="defs">{DEFS(s).map(([t, d]) => <div key={t}><dt>{t}</dt><dd>{d}</dd></div>)}</dl></Panel>
    <Panel title="Remembered columns" sub="Used automatically when the next file has the same headings">{s.mappings.length ? <ul class="lines">{s.mappings.map(m => <li key={m.signature}><b>{fmtDay(localToday(new Date(m.savedAt)), { y: true })}</b><span>{Object.entries(m.columns).map(([k, v]) => `${FIELDS.find(f => f.key === k)?.label ?? k} = ${v}`).join('; ')}</span><button type="button" class="link" onClick={() => save({ mappings: s.mappings.filter(x => x !== m) })}>Forget</button></li>)}</ul> : <p class="mute">None yet. They are saved when you confirm an import.</p>}</Panel>
    <Panel title="Data and privacy"><dl class="defs"><div><dt>Where the data is</dt><dd>{mode === 'browser' ? 'In this browser’s own storage (IndexedDB) on this computer, for this Windows or macOS user.' : 'In memory only: this browser does not allow saving.'} {last} {last === 1 ? 'import is' : 'imports are'} stored.</dd></div><div><dt>Who can see it</dt><dd>Anyone who can use this browser profile. There is no login, so lock your computer as usual. Colleagues do not see your imports unless you give them a file.</dd></div><div><dt>What is sent</dt><dd>Nothing. The page is technically blocked from contacting any server.</dd></div><div><dt>What is left out</dt><dd>Columns that look like participant names, e-mail addresses, phone or personal numbers are never read. Other columns the cockpit does not recognise are read only if you tick them at import. Trainer names are stored, because the workload views need them.</dd></div><div><dt>How long</dt><dd>Until you delete it. Clearing the browser’s site data also deletes it, so keep a backup.</dd></div></dl>
      <div class="row"><button type="button" class="btn quiet" onClick={() => go('import')}>Backup and export</button>{sure ? <><button type="button" class="btn danger" onClick={async () => { await wipe(); setSure(false); say('All data and settings were deleted.'); }}>Delete {last} imports and all settings</button><button type="button" class="btn quiet" onClick={() => setSure(false)}>Keep everything</button></> : <button type="button" class="btn quiet" onClick={() => setSure(true)}>Delete all data</button>}</div></Panel></>;
}
