import type { Settings, Snapshot } from './types';
import { DEFAULTS } from './types';

/** Browser-local persistence. Nothing in this file, or anywhere in the application, contacts a server. */
export interface Db { mode: 'browser' | 'memory'; load(): Promise<{ snapshots: Snapshot[]; settings: Settings }>; putSnapshots(add: Snapshot[], removeIds: string[]): Promise<void>; putSettings(s: Settings): Promise<void>; clear(): Promise<void> }

const NAME = 'trainer-cockpit', VERSION = 1;
const req = <T,>(r: IDBRequest<T>) => new Promise<T>((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
const done = (t: IDBTransaction) => new Promise<void>((ok, no) => { t.oncomplete = () => ok(); t.onerror = t.onabort = () => no(t.error ?? new Error('The browser refused to save the data.')); });

export async function openDb(): Promise<Db> {
  try {
    const db = await new Promise<IDBDatabase>((ok, no) => {
      const r = indexedDB.open(NAME, VERSION);
      r.onupgradeneeded = () => { r.result.createObjectStore('snapshots', { keyPath: 'id' }); r.result.createObjectStore('kv'); };
      r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); r.onblocked = () => no(new Error('blocked'));
    });
    db.onversionchange = () => db.close();
    return {
      mode: 'browser',
      async load() {
        const t = db.transaction(['snapshots', 'kv']);
        const [snapshots, settings] = await Promise.all([req(t.objectStore('snapshots').getAll()), req(t.objectStore('kv').get('settings'))]);
        return { snapshots, settings: { ...DEFAULTS, ...settings } };
      },
      // One transaction: either every change is stored or none is, so a failed import cannot damage earlier data.
      async putSnapshots(add, removeIds) {
        const t = db.transaction('snapshots', 'readwrite'); const st = t.objectStore('snapshots');
        for (const id of removeIds) st.delete(id);
        for (const s of add) st.put(s);
        await done(t);
      },
      async putSettings(s) { const t = db.transaction('kv', 'readwrite'); t.objectStore('kv').put(s, 'settings'); await done(t); },
      async clear() { const t = db.transaction(['snapshots', 'kv'], 'readwrite'); t.objectStore('snapshots').clear(); t.objectStore('kv').clear(); await done(t); },
    };
  } catch {
    const mem = new Map<string, Snapshot>(); let set = DEFAULTS;
    return {
      mode: 'memory',
      async load() { return { snapshots: [...mem.values()], settings: set }; },
      async putSnapshots(add, rm) { rm.forEach(i => mem.delete(i)); add.forEach(s => mem.set(s.id, s)); },
      async putSettings(s) { set = s; }, async clear() { mem.clear(); set = DEFAULTS; },
    };
  }
}
