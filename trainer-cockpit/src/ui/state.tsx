import { createContext } from 'preact';
import { useContext, useEffect, useMemo, useRef, useState } from 'preact/hooks';
import type { ComponentChildren } from 'preact';
import { dn, localToday, type Day } from '../core/dates';
import { matches, noFilters, rangeOf, teaches, trainersIn, type Filters, type Range } from '../core/metrics';
import { diff, link, nextImport, previousOf, type Change } from '../core/history';
import { DEFAULTS, type Linked, type LinkedSnapshot, type Settings, type Snapshot } from '../core/types';
import { openDb, type Db } from '../core/store';
import { cleanSettings } from '../core/backup';

export const VIEWS = [
  ['overview', 'My Overview'], ['activities', 'Upcoming Activities'], ['occupancy', 'Course Occupancy'], ['critical', 'Critical Courses'],
  ['workload', 'Trainer Workload'], ['formats', 'Delivery Formats'], ['changes', 'Weekly Changes'], ['import', 'Data Import'], ['settings', 'Settings'],
] as const;
export type View = (typeof VIEWS)[number][0];
const viewFromHash = (): View | null => { const h = location.hash.replace(/^#\/?/, ''); return VIEWS.some(v => v[0] === h) ? (h as View) : null; };

export interface App {
  ready: boolean; mode: Db['mode']; today: Day;
  raw: Snapshot[]; snaps: LinkedSnapshot[]; cur: LinkedSnapshot | undefined; prev: LinkedSnapshot | null; changes: Change[];
  s: Settings; save(p: Partial<Settings>): void;
  /** null = whole team */
  who: string | null; setWho(w: string | null): void; isMe: boolean;
  f: Filters; setF(p: Partial<Filters>): void; resetF(): void; range: Range;
  /** Courses in the latest import that match every active filter. */
  list: Linked[]; trainers: string[];
  view: View; go(v: View, p?: { signal?: string[]; uid?: string; changeType?: string; keep?: boolean }): void; changeType: string | null; setChangeType(t: string | null): void;
  openUid: string | null; open(uid: string | null): void;
  say(text: string): void; toast: string | null;
  commit(add: Snapshot[], remove: string[], p?: Partial<Settings>): Promise<void>; wipe(): Promise<void>;
  demo: boolean; next: { due: Day; late: boolean };
}
const Ctx = createContext<App>(null as unknown as App);
export const useApp = () => useContext(Ctx);

export function AppProvider({ children }: { children: ComponentChildren }) {
  const db = useRef<Db | undefined>(undefined);
  const [ready, setReady] = useState(false);
  const [raw, setRaw] = useState<Snapshot[]>([]);
  const [s, setS] = useState<Settings>(DEFAULTS);
  const [who, setWhoState] = useState<string | null>(null);
  const [f, setFState] = useState<Filters>(noFilters('upcoming'));
  const [view, setView] = useState<View>('overview');
  const [changeType, setChangeType] = useState<string | null>(null);
  const [openUid, setOpenUid] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [today, setToday] = useState(localToday());
  const chan = useRef<BroadcastChannel | undefined>(undefined);
  const latest = useRef(s); latest.current = s;

  useEffect(() => {
    let alive = true;
    const load = async (first: boolean) => {
      if (first) db.current = await openDb();
      const d = await db.current!.load();
      if (!alive) return;
      const set = cleanSettings(d.settings);
      setRaw(d.snapshots); setS(set);
      if (first) {
        setWhoState(set.scope === 'me' ? set.me : null); setFState(noFilters(set.period));
        setView(viewFromHash() ?? (VIEWS.find(v => v[0] === set.landing)?.[0] ?? 'overview')); setReady(true);
      }
    };
    void load(true);
    const onHash = () => { const v = viewFromHash(); if (v) { setView(v); setOpenUid(null); window.scrollTo(0, 0); } };
    addEventListener('hashchange', onHash);
    // A tab left open overnight must not show yesterday's countdowns.
    const tick = setInterval(() => setToday(localToday()), 60_000);
    try { chan.current = new BroadcastChannel('trainer-cockpit'); chan.current.onmessage = () => void load(false); } catch { /* single tab only */ }
    return () => { alive = false; removeEventListener('hashchange', onHash); clearInterval(tick); chan.current?.close(); };
  }, []);

  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const say = (t: string) => { setToast(t); clearTimeout(timer.current); timer.current = setTimeout(() => setToast(null), 5000); };
  const save = (p: Partial<Settings>) => {
    const n = { ...latest.current, ...p }; latest.current = n; setS(n);
    db.current!.putSettings(n).then(() => chan.current?.postMessage(1), () => say('The setting could not be saved in this browser.'));
  };
  const snaps = useMemo(() => link(raw, s.decisions), [raw, s.decisions]);
  const cur = snaps[snaps.length - 1];
  const prev = useMemo(() => previousOf(snaps, cur, s), [snaps, s.importDow]);
  const trainers = useMemo(() => (cur ? trainersIn(snaps.flatMap(x => x.courses)) : []), [snaps]);
  const range = useMemo(() => rangeOf(f.period, today), [f.period, today]);
  const list = useMemo(() => (cur ? cur.courses.filter(c => matches(c, f, who, today, s)).sort((a, b) => a.start.localeCompare(b.start) || (a.startTime ?? 0) - (b.startTime ?? 0)) : []), [cur, f, who, today, s]);
  const changes = useMemo(() => (cur && prev ? scopeChanges(diff(prev, cur, today, s), who) : []), [cur, prev, today, s, who]);

  const app: App = {
    ready, mode: db.current?.mode ?? 'browser', today, raw, snaps, cur, prev, changes, s, save, who, isMe: who !== null && who === s.me,
    setWho: w => { setWhoState(w); }, f, setF: p => setFState(o => ({ ...o, ...p })), resetF: () => setFState(noFilters(s.period)), range, list, trainers,
    view, changeType, setChangeType,
    go: (v, p = {}) => {
      if (p.signal) setFState(o => ({ ...o, signal: p.signal! }));
      setChangeType(p.changeType ?? null);
      if (location.hash !== '#/' + v) location.hash = '/' + v; else setView(v);
      setTimeout(() => setOpenUid(p.uid ?? null), 0);
    },
    openUid, open: setOpenUid, say, toast,
    commit: async (add, remove, p) => {
      await db.current!.putSnapshots(add, remove);
      setRaw(o => [...o.filter(x => !remove.includes(x.id) && !add.some(a => a.id === x.id)), ...add]);
      if (p) save(p); else chan.current?.postMessage(1);
      void navigator.storage?.persist?.().catch(() => {});
    },
    wipe: async () => { await db.current!.clear(); latest.current = DEFAULTS; setRaw([]); setS(DEFAULTS); setWhoState(null); setFState(noFilters('upcoming')); chan.current?.postMessage(1); },
    demo: raw.some(x => x.demo), next: nextImport(cur, today, s),
  };
  return <Ctx.Provider value={app}>{children}</Ctx.Provider>;
}
/** A trainer also sees courses that were handed over from them to someone else. */
export const scopeChanges = (l: Change[], who: string | null) =>
  who === null ? l : l.filter(c => teaches(c.course, who) || (c.type === 'trainer' && c.before.split(', ').includes(who)));
export const dataDay = (x: { asOf: string }) => dn(x.asOf);
