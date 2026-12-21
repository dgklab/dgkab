// Minimal event bus. Game systems emit, renderer / audio / UI listen.
export class Emitter {
  constructor() { this.map = new Map(); }
  on(type, fn) { if (!this.map.has(type)) this.map.set(type, new Set()); this.map.get(type).add(fn); return () => this.off(type, fn); }
  off(type, fn) { this.map.get(type)?.delete(fn); }
  emit(type, payload) {
    for (const fn of this.map.get(type) ?? []) {
      try { fn(payload); } catch (e) { console.error(`[event ${type}]`, e); }
    }
  }
}
