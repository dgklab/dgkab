// The photo album: pictures kept on this device, beside the save and never in
// it, so that a world stays small however many pictures are taken. They live
// in IndexedDB; where that is not allowed they last until the page closes.
export const ALBUM_SIZE = 30;
export const PICTURE_SIDE = 1600; // pixels, the longer side

// The largest size with the same shape that fits. Never enlarges.
export function fitWithin(w, h, side) {
  const k = Math.min(1, side / Math.max(w, h));
  return [Math.max(1, Math.round(w * k)), Math.max(1, Math.round(h * k))];
}

export function hourName(t) { return t < 0.2 || t > 0.86 ? 'night' : t < 0.32 ? 'early morning' : t < 0.46 ? 'morning' : t < 0.6 ? 'midday' : t < 0.72 ? 'afternoon' : 'evening'; }

// What is written under a picture.
export function captionOf(p) { return `${p.place && !['Stillwood Valley', 'Timber Valley'].includes(p.place) ? `${p.place} · ` : ''}${p.season}, day ${p.day} · ${hourName(p.t)}`; }

const sound = (p) => p && Number.isFinite(p.id) && typeof p.src === 'string' && /^data:image\/(jpeg|png);base64,/.test(p.src) && typeof p.name === 'string';

export class Album {
  constructor(store = openStore(), size = ALBUM_SIZE) { this.store = store; this.size = size; this.list = []; this.kept = true; }
  // Newest first.
  async load() {
    try { this.list = (await this.store.all()).filter(sound).sort((a, b) => b.id - a.id); }
    catch { this.kept = false; }
    return this;
  }
  get full() { return this.list.length >= this.size; }
  // Returns the picture, or null when the album is full: nothing is thrown
  // out to make room.
  add(picture, now = Date.now()) {
    if (this.full) return null;
    const p = { ...picture, id: Math.max(now, (this.list[0]?.id ?? 0) + 1) };
    this.list.unshift(p);
    this.saving = Promise.resolve().then(() => this.store.put(p)).catch(() => { this.kept = false; });
    return p;
  }
  remove(id) {
    this.list = this.list.filter((p) => p.id !== id);
    this.saving = Promise.resolve().then(() => this.store.remove(id)).catch(() => {});
  }
  get(id) { return this.list.find((p) => p.id === id) ?? null; }
}

export function openStore(name = 'timbervalley.album') {
  let db = null;
  const open = () => (db ??= new Promise((res, rej) => {
    const r = indexedDB.open(name, 1);
    r.onupgradeneeded = () => r.result.createObjectStore('pictures', { keyPath: 'id' });
    r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); r.onblocked = () => rej(new Error('blocked'));
  }));
  const run = async (mode, fn) => {
    const d = await open();
    return new Promise((res, rej) => { const tx = d.transaction('pictures', mode), q = fn(tx.objectStore('pictures')); tx.oncomplete = () => res(q.result); tx.onerror = tx.onabort = () => rej(tx.error); });
  };
  return { all: () => run('readonly', (s) => s.getAll()), put: (p) => run('readwrite', (s) => s.put(p)), remove: (id) => run('readwrite', (s) => s.delete(id)) };
}
