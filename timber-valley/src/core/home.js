// The game as an app on the Home Screen: works without a network, fills the
// whole screen, and its saves are not cleared away by the browser.
export const onHomeScreen = () => navigator.standalone === true || !!globalThis.matchMedia?.('(display-mode: standalone)').matches;

// Only on a site of the game's own: not inside another page, and not on a
// developer's machine (unless asked), where old files would get in the way.
export function canKeep(loc = location, framed = window.top !== window) {
  if (framed || !('serviceWorker' in navigator)) return false;
  return loc.protocol === 'https:' || (['localhost', '127.0.0.1'].includes(loc.hostname) && loc.search.includes('offline'));
}
export function keepForOffline() {
  let can = false; try { can = canKeep(); } catch { /* a page around it from elsewhere */ }
  if (!can) return;
  // Not at once: it fetches everything, and the game itself comes first.
  setTimeout(() => navigator.serviceWorker.register('sw.js').catch(() => { /* it still plays, with a network */ }), 12000);
  // Ask the browser not to clear the saves when it is short of room.
  navigator.storage?.persist?.().catch(() => {});
}
