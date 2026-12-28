// Installed by Playwright before autostart, in the repeatable tests.
// One tick drives the game's own animation frame and pending UI timeouts.
export function installClock({ seed, luck = 0, observe = false }) {
  // The game mixes the date into its chances, so another date is another run.
  const epoch = Date.UTC(2026, 0, 1) + luck * 1000, timers = new Map(), frames = new Map();
  let now = 0, id = 0, ticks = 0;
  seed += luck * 7919;
  const wallTime = performance.now.bind(performance);
  Date.now = () => epoch + now;
  performance.now = () => now;
  // Music scheduling consumes Math.random too. A real audio clock shifts
  // unrelated events such as wildlife sightings between otherwise equal runs.
  if (window.AudioContext) window.AudioContext = class extends AudioContext {
    get currentTime() { return now / 1000; }
  };
  Math.random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  window.requestAnimationFrame = fn => { frames.set(++id, fn); return id; };
  window.cancelAnimationFrame = key => frames.delete(key);
  window.setTimeout = (fn, delay = 0, ...args) => {
    timers.set(++id, { at: now + delay, fn, args });
    return id;
  };
  window.clearTimeout = key => timers.delete(key);
  // The page draws no frame while the test plays, so the browser never reports a new
  // size. In the long test look for one twice a second, as the layout follows from it.
  const watched = new Set();
  const sizeOf = el => `${el.offsetWidth} ${el.offsetHeight}`;
  if (observe) window.ResizeObserver = class {
    constructor(fn) { this.fn = fn; this.sizes = new Map(); }
    observe(el) { this.sizes.set(el, ''); watched.add(this); }
    unobserve(el) { this.sizes.delete(el); }
    disconnect() { this.sizes.clear(); watched.delete(this); }
    look() {
      let changed = false;
      for (const [el, size] of this.sizes) {
        if (!el.isConnected) { this.sizes.delete(el); continue; }
        const next = sizeOf(el);
        if (next !== size) { this.sizes.set(el, next); changed = true; }
      }
      if (changed) this.fn([], this); else if (!this.sizes.size) watched.delete(this);
    }
  };
  window.newcomerClock = {
    wallTime,
    tick() {
      now += 50;
      const due = [...timers].filter(([, timer]) => timer.at <= now).sort((a, b) => a[1].at - b[1].at);
      for (const [key, timer] of due) if (timers.delete(key)) timer.fn(...timer.args);
      for (const [key, frame] of [...frames]) if (frames.delete(key)) frame(now);
      if (++ticks % 10 === 0) for (const o of [...watched]) o.look();
    },
  };
}

// The bot can tap before a CSS entrance animation has painted its first frame.
// In both reading modes sample the final layout, including newly opened sheets.
export async function settlePanels(page) {
  await page.addStyleTag({ content: '* { animation: none !important; transition: none !important; scroll-behavior: auto !important; }' });
  await page.evaluate(() => document.fonts.ready);
}

// Keep the original text normalization and count each word position once,
// even if a wrapped line scrolls into view in several steps.
export function installReader() {
  const seen = new Map(), range = document.createRange();
  const hitText = (el, x, y) => {
    // Let the browser hit-test passive labels too, without changing how the bot taps.
    const passive = getComputedStyle(el).pointerEvents === 'none';
    const before = passive && el.getAttribute('style');
    if (passive) el.style.setProperty('pointer-events', 'auto', 'important');
    try {
      const hit = document.elementFromPoint(x, y);
      return hit === el || hit?.contains(el);
    } finally {
      if (passive) {
        if (before === null) el.removeAttribute('style');
        else el.setAttribute('style', before);
      }
    }
  };
  window.readNewWords = (root, record) => {
    const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    for (let node = walk.nextNode(); node; node = walk.nextNode()) {
      const text = node.data.replace(/[\d\s·/×–.,:]+/g, ' ').trim(), el = node.parentElement;
      if (text.length < 3 || seen.get(text) === true || el.closest('.sr-only, .hidden, [hidden], script')) continue;
      if (!el.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue;
      let left = 0, top = 0, right = innerWidth, bottom = innerHeight;
      for (let p = el; p; p = p.parentElement) {
        const style = getComputedStyle(p);
        if (style.overflowX === 'visible' && style.overflowY === 'visible') continue;
        const r = p.getBoundingClientRect(), x = r.left + p.clientLeft, y = r.top + p.clientTop;
        if (style.overflowX !== 'visible') { left = Math.max(left, x); right = Math.min(right, x + p.clientWidth); }
        if (style.overflowY !== 'visible') { top = Math.max(top, y); bottom = Math.min(bottom, y + p.clientHeight); }
      }
      const positions = seen.get(text) ?? new Set(), fresh = [];
      let i = 0;
      for (const word of node.data.matchAll(/[^\d\s·/×–.,:]+/g)) {
        const index = i++;
        if (positions.has(index)) continue;
        range.setStart(node, word.index); range.setEnd(node, word.index + word[0].length);
        // The middle of a word must be in the viewport and every clipping ancestor.
        const visible = [...range.getClientRects()].some(r => {
          const x = r.left + r.width / 2, y = r.top + r.height / 2;
          if (!r.width || !r.height || x < left || x >= right || y < top || y >= bottom) return false;
          // A button's enlarged touch target can sit over its own label.
          return hitText(el, x, y);
        });
        if (visible) { positions.add(index); fresh.push(word[0]); }
      }
      if (fresh.length) {
        seen.set(text, positions.size === i ? true : positions);
        record(el, fresh.join(' '), fresh.length);
      }
    }
  };
}
