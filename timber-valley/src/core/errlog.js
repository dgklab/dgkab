// A small local error log. Errors stay on this device: nothing is sent
// anywhere. A tester can copy the log from Settings and pass it on, which is
// how faults found in playtests reach the developer. Keeps the last 20.
const KEY = 'timbervalley.errors';
const MAX = 20;
let mem = [];

function store() { try { return globalThis.localStorage ?? null; } catch { return null; } }
function read() {
  try { const t = store()?.getItem(KEY); return t ? JSON.parse(t) : mem; } catch { return mem; }
}
function write(list) { mem = list; try { store()?.setItem(KEY, JSON.stringify(list)); } catch { /* full or private mode */ } }

export function logError(err, where = '') {
  const msg = String(err?.message ?? err).slice(0, 300);
  const stack = String(err?.stack ?? '').split('\n').slice(0, 4).join(' | ').slice(0, 500);
  const list = read();
  const last = list[list.length - 1];
  // The game loop can hit the same fault every frame; count repeats instead.
  if (last && last.msg === msg && last.where === where) { last.n = (last.n || 1) + 1; last.at = Date.now(); }
  else list.push({ at: Date.now(), where, msg, stack });
  write(list.slice(-MAX));
}
export function errorLog() { return read(); }
export function clearErrors() { write([]); }
export function errorReport(meta = {}) {
  const lines = [`Stillwood Valley error log · ${new Date().toISOString()}`, ...Object.entries(meta).map(([k, v]) => `${k}: ${v}`), ''];
  for (const e of read()) lines.push(`[${new Date(e.at).toISOString()}] ${e.where}${e.n > 1 ? ` ×${e.n}` : ''}: ${e.msg}`, e.stack ? `   ${e.stack}` : '');
  return lines.join('\n');
}
// Catch what nobody else catches.
export function installErrorLog() {
  globalThis.addEventListener?.('error', (e) => logError(e.error ?? e.message, 'window'));
  globalThis.addEventListener?.('unhandledrejection', (e) => logError(e.reason, 'promise'));
}
