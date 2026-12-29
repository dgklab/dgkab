// Is it clear what to do next? Eleven moments a new player comes to, on four
// screens and in two text sizes, judged by where things are and what they say:
//
//   1. The label at the top names the wood, and the thing to make or build.
//   2. The old stones name what will stand there, and what it saves.
//   3. The dot that marks something never lies on a number.
//   4. What is marked in a panel is seen whole when the panel opens: the card,
//      or at least its button where the card is taller than the panel.
//   5. The label can be read with every panel open.
//   6. Ember’s cabin does not ask for one thing while the goal is another.
//   7. The open card has one step to a row, told apart by shape, and its buttons
//      can be seen and tapped.
//   8. A tap on the brambles as they are seen opens their card, whatever the goal.
//   9. Until the roof is up only the next thing is marked: no dot on the journal, no
//      NEW, and Photo is in the menu. Then what was new is marked after all.
//  10. Copy report never says it is copied when it is not: without a clipboard the
//      text is in view, selected, and stays so.
//
//   npm run clear         (needs Playwright with Chromium)
//   OUT=folder            a picture of every moment · ROOT=folder  another copy of the game
//   ONLY=375x667          one screen
import { join } from 'node:path';
import { openWorld, startBrowser } from './test-browser.mjs';

const OUT = process.env.OUT;
const { server, browser } = await startBrowser({ root: process.env.ROOT });
const SCREENS = [[375, 667], [390, 844], [667, 375], [820, 1180]].filter(([w, h]) => !process.env.ONLY || process.env.ONLY === `${w}x${h}`);
let bad = 0;

async function look([width, height], size) {
  const name = `${width}x${height}${size > 1 ? ' large' : ''}`, said = [], page = await browser.newPage({ viewport: { width, height }, hasTouch: true, isMobile: true });
  const fail = (t) => { bad++; said.push(`FAIL  ${name}: ${t}`); }, note = (t) => said.push(`      ${name}: ${t}`);
  page.setDefaultTimeout(60000); page.on('pageerror', (e) => fail(e.message));
  await page.addInitScript((n) => localStorage.setItem('timbervalley.settings', JSON.stringify({ textSize: n, reducedMotion: true })), size);
  await openWorld(page, `http://localhost:${server.address().port}/?autostart&fresh&seed=12345`);
  const nap = (ms) => page.waitForTimeout(ms / 2);
  // The woods are drawn small, or the frames are so slow here that nothing keeps time. A picture gets one good frame.
  const sharp = (k) => page.evaluate((n) => { const r = window.__timberValley.world.renderer; r.setPixelRatio(n); r.shadowMap.enabled = n >= 1; }, k), shot = async (n) => { if (!OUT) return; await sharp(1); await page.evaluate(() => document.querySelectorAll('.banner, .toast, .find').forEach((e) => e.remove())); await page.waitForTimeout(700); await page.screenshot({ path: join(OUT, `${n}-${name.replace(' ', '-')}.png`) }); await sharp(0.2); }; await sharp(0.2);
  await page.evaluate(async () => {
    const a = window.__timberValley, g = a.game, s = g.state, { GOALS } = await import('/src/data/goals.js'), C = await import('/src/systems/construction.js'), N = await import('/src/systems/spots.js'), B = await import('/src/data/buildings.js');
    const { RUINS } = await import('/src/data/oldyard.js'), { layOld } = await import('/src/systems/oldyard.js'), { CHAPTERS } = await import('/src/data/chapters.js');
    document.querySelector('.modal .btn-primary')?.click(); for (const c of CHAPTERS) s.shown[c.id] = 1; s.shown.night = s.shown.dusk = 1; a.big?.close?.(false); a.ui.big?.close(false);
    // The goal one is at: everything before it is done. The bag holds only what is given.
    window.scene = { g, s, a, C,
      at(id, bag = {}) { a.ui.close(); a.ui.hideContext(); a.asked = null; s.goalsDone = {}; for (const q of GOALS) { if (q.id === id) break; s.goalsDone[q.id] = 1; } for (const k of Object.keys(s.inventory)) delete s.inventory[k]; Object.assign(s.inventory, bag); s.time.t = 0.4; s.weather.type = 'clear'; document.querySelectorAll('.banner, .toast, .find, .modal').forEach((e) => e.remove()); a.ui.refreshGoal(); a.ui.refreshStep(); a.hintTimer = 0; },
      put(type, where) { const c = where ?? g.terrain.pois.old_cabin; s.known[type] = true; for (const [k, n] of Object.entries(B.buildingCost(B.BUILDING_BY_ID[type], 'pine'))) s.inventory[k] = (s.inventory[k] || 0) + n; const p = N.nearestSpot((x, z, r) => C.canPlace(g, type, x, z, r).ok, c.x + 3, c.z + 3, [0, 1], 60); C.place(g, type, p.x, p.z, p.rot, 'pine'); },
      down(...ids) { for (const r of RUINS) if (ids.includes(r.id)) s.old.at[r.id] = 2; layOld(g); g.folk.stale = true; },
    };
    g.checkGoals = () => {}; s.poi.old_cabin = { day: 0 }; s.seen.old_axe_head = 1;
  });
  // What the label says, and whether it can be read: not under a panel, not cut off.
  // A panel can make the name of the valley taller, and the label moves down with it when
  // the next frame is laid out. Measure what is drawn, not the moment before.
  const label = () => page.evaluate(async () => {
    await new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(ok)));
    const el = document.querySelector('.goal'), r = el.getBoundingClientRect(), now = el.querySelector('.goal-now span'), sheet = document.querySelector('.sheet')?.getBoundingClientRect(), hud = document.querySelector('.hud-tl .chip')?.getBoundingClientRect(), W = innerWidth;
    const range = document.createRange(); let cut = false; for (const q of [now, el.querySelector('.goal-c')]) { range.selectNodeContents(q); for (const b of range.getClientRects()) if (b.right > r.right + 1 || b.bottom > r.bottom + 1 || b.right > W) cut = true; }
    const meets = (a, b) => b && Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1;
    return { say: now.textContent.trim(), title: el.querySelector('.goal-c').textContent, seen: r.width > 0 && getComputedStyle(el).visibility !== 'hidden' && !meets(r, sheet) && !cut && !meets(r, hud), box: [r.left, r.right, r.top, r.bottom].map(Math.round), sheet: sheet && [sheet.left, sheet.top].map(Math.round) };
  });
  const says = async (want, never = /^Ready to (build|make)$|^\d+ (of|\/) ?\d+ (planks|beams|logs)$/) => { const q = await label(); (want.test(q.say) && !never.test(q.say) ? note : fail)(`the label says “${q.say}”`); };
  const readable = async (what) => { const q = await label(); if (!q.seen) fail(`the label is hidden with ${what} open: ${q.box}, the panel begins at ${q.sheet}`); };
  const marked = async (what, button) => {
    const q = await page.evaluate((sel) => { const el = document.querySelector('.sheet-b .hint'), v = document.querySelector('.sheet-b').getBoundingClientRect(); if (!el) return null; const r = el.getBoundingClientRect(), b = el.querySelector(sel)?.getBoundingClientRect() ?? r, sees = (x) => x.top >= v.top - 1 && x.bottom <= v.bottom + 1; return { card: sees(r), button: sees(b), tall: r.height > v.height - 1, r: [r.top, r.bottom].map(Math.round), v: [v.top, v.bottom].map(Math.round) }; }, button);
    if (!q) fail(`nothing is marked in ${what}`); else if (q.card || q.tall && q.button) note(`${what}: seen ${q.card ? 'whole' : 'with its button; it is taller than the panel'}`); else fail(`${what}: the marked card is at ${q.r} and the panel shows ${q.v}${q.button ? '' : ', so its button is not seen'}`);
  };
  // The dot against every number near it.
  const dots = async (what, must) => {
    const q = await page.evaluate(() => [...document.querySelectorAll('.hint')].flatMap((el) => { const c = getComputedStyle(el, '::after'); if (c.content === 'none' || !el.getClientRects().length) return []; const r = el.getBoundingClientRect(), bw = parseFloat(getComputedStyle(el).borderLeftWidth) || 0, x = r.left + bw + parseFloat(c.left) - 2, y = r.top + bw + parseFloat(c.top) - 2, d = parseFloat(c.width) + 4;
      return [...el.querySelectorAll('.ct, .n, .badge, b, .new, .nm')].flatMap((n) => { const range = document.createRange(); range.selectNodeContents(n); return [...range.getClientRects()].filter((b) => Math.min(b.right, x + d) - Math.max(b.left, x) > 0.5 && Math.min(b.bottom, y + d) - Math.max(b.top, y) > 0.5).map(() => `${el.className} “${n.textContent}”`); }); }));
    if (must && !(await page.$('.slot.hint'))) fail(`${what}: nothing is marked`); else if (q.length) fail(`${what}: the dot lies on ${q.join(', ')}`); else note(`${what}: no number is covered`);
  };
  const open = async (id) => {
    // scene.at resets hintTimer. Wait for the game to process the new goal before
    // opening a panel, since the current dock hint determines the starting tab.
    await page.waitForFunction(() => scene.a.hintTimer > 0);
    await page.evaluate((k) => scene.a.ui.open(k), id); await nap(1500);
  };
  const scene = (f, arg) => page.evaluate(f, arg);

  // The brambles, tapped where one sees them: the middle, the top, both sides.
  await scene(() => scene.at('g_fell_pine')); await nap(600);
  for (const id of ['bench', 'rack', 'saw', 'house']) {
    const spots = await scene(async (k) => { const { a, g } = scene, r = a.world.folk.standing().find((q) => q.t.old === k); if (!r) return null; a.ui.hideContext(); a.path = null; a.world.lookAt(r.t.mid[0], r.t.mid[1]); /* until the camera stands still, however slowly it is drawn */ for (let was = null, i = 0, still = 0; i < 120 && still < 3; i++) { await new Promise((ok) => requestAnimationFrame(ok)); const p = a.world.project(r.box.min), v = Math.round(p.x) + ',' + Math.round(p.y); still = v === was ? still + 1 : 0; was = v; } const m = r.box.getCenter(r.box.min.clone()), at = (x, y, z) => { const v = m.clone(); v.set(x, y, z); const p = a.world.project(v); return [p.x, p.y]; }; const w = r.t.size[0] / 2, d = r.t.size[1] / 2; return [at(m.x, m.y, m.z), at(m.x, r.box.max.y - 0.15, m.z), at(m.x - w * 0.7, m.y * 0.6 + r.box.min.y * 0.4, m.z + d * 0.7), at(m.x + w * 0.7, m.y * 0.6 + r.box.min.y * 0.4, m.z - d * 0.7)]; }, id);
    if (!spots) { fail(`the ${id} is not under any brambles`); continue; } let n = 0;
    for (const [x, y] of spots) if (await scene(([a, b, k]) => { const h = scene.a.world.pick(a, b); return h.kind === 'touch' && h.touch.old === k; }, [x, y, id])) n++;
    await page.touchscreen.tap(...spots[0]); await page.waitForSelector('.ctx', { timeout: 4000 }).catch(() => {}); const card = await scene(() => document.querySelector('.ctx')?.innerText ?? ''); if (id === 'bench') await shot('0-brambles');
    if (n < 4 || !/Brambles/.test(card)) fail(`brambles (${id}): ${n} of 4 taps hit them, and the card says “${card.slice(0, 30)}”`); else note(`brambles (${id}): every tap hits them`);
  }
  await scene(() => { scene.a.exitMode?.(); scene.a.ui.hideContext(); scene.a.path = null; scene.a.world.follow = true; });
  // Ember’s cabin, with a pine to fell.
  await scene(() => { scene.at('g_fell_pine'); }); await nap(900); await scene(() => scene.a.ui.showContext('poi', 'old_cabin')); await nap(300); await shot('7a-roof');
  const asks = () => scene(() => [...document.querySelectorAll('.ctx .mendway')].length);
  if (await asks()) fail(`the cabin asks for ${await asks()} things while the goal is to fell a pine`);
  // The stones of the workbench.
  await scene(() => { scene.s.known.workbench = true; scene.down('bench'); scene.at('g_workbench', { pine_log: 3 }); }); await nap(900); await says(/Workbench/);
  await scene(() => scene.a.ui.showContext('old', 'bench')); await nap(400); await shot('3a-stones-bench');
  const stones = async (what, saves) => { const t = await scene(() => document.querySelector('.ctx')?.innerText ?? ''); if (!what.test(t)) fail(`the stones do not say ${what}`); if (!saves.test(t)) fail(`the stones do not say what is saved: ${saves}`); }; await stones(/Workbench/, /1 Pine Log/);
  // Only the next thing is marked, until the roof is up.
  const marks = () => scene(() => { const v = (e) => !!e?.getClientRects().length, s = document.querySelector('.hud-tr [data-act=journal]'); return { dot: v(s.querySelector('.dot')), says: s.getAttribute('aria-label'), photo: v(document.querySelector('.dock [data-act=photo]')), news: [...document.querySelectorAll('.new-tag')].filter(v).length, lit: [...document.querySelectorAll('.dock .hint, .sheet .hint')].filter(v).length }; });
  await scene(() => { scene.put('workbench'); scene.at('g_planks', { pine_log: 4 }); scene.s.known.wb_pine_plank = true; scene.a.ui.fresh.add('wb_pine_plank'); scene.a.ui.markJournal(true); scene.a.ui.refreshHud(); }); await nap(900); await open('craft'); await shot('9-quiet');
  const calm = await marks(); if (calm.dot || calm.photo || calm.news || !calm.lit) fail(`before the roof something else is marked: ${JSON.stringify(calm)}`);
  await open('menu'); if (!(await scene(() => !!document.querySelector('.sheet [data-a=photo]')))) fail('Photo is not in the menu before the roof'); await page.tap('.sheet [data-a=photo]'); await nap(500); if (await scene(() => scene.a.mode) !== 'photo') fail('Take a picture in the menu does nothing'); await scene(() => scene.a.exitMode());
  await scene(() => { scene.at('g_light', { pine_log: 4 }); scene.a.ui.refreshHud(); }); await nap(600); await open('craft'); const later = await marks(); if (!later.dot || !later.photo || !later.news || !/new/.test(later.says)) fail(`with the roof up what is new is not marked: ${JSON.stringify(later)}`); else note('one thing marked before the roof, and the rest after it');
  await scene(() => { scene.a.ui.close(); scene.a.ui.fresh.clear(); scene.a.ui.markJournal(false); for (const b of [...scene.s.buildings]) scene.C.demolish(scene.g, b.id); });
  // The report of the speed, where there is no clipboard.
  await scene(() => { Object.defineProperty(navigator, 'clipboard', { value: undefined, configurable: true }); document.execCommand = () => false; }); await open('settings'); await page.locator('[data-a=speed]').scrollIntoViewIfNeeded(); await page.tap('[data-a=speed]'); await nap(600); await scene(() => scene.g.emit('inventory', {}));
  const report = await scene(() => { const b = document.querySelector('.out-box'), v = document.querySelector('.sheet-b').getBoundingClientRect(), r = b?.getBoundingClientRect(); return b && { chosen: b.selectionEnd - b.selectionStart === b.value.length && b.value.length > 100, seen: r.top >= v.top - 2 && r.top < v.bottom - 60, says: document.querySelector('.toasts').textContent }; }); await shot('10-report'); if (!report?.chosen || !report.seen || /copied/i.test(report.says) || !/to copy it/.test(report.says)) fail(`the report cannot be copied by hand: ${JSON.stringify(report)}`); await scene(() => scene.a.ui.close());
  // The lamp hangs, and the next thing is the log rack.
  await scene(() => { const { s, g, a } = scene; scene.put('workbench'); scene.at('g_near', { pine_log: 6, branch: 6 }); s.known.log_rack = true; const c = g.terrain.pois.old_cabin, m = { w: 0, day: 0 }; s.mend = { x: c.x, z: c.z, roof: m, lamp: m }; a.world.buildings.remake('old_cabin'); }); await nap(900); await says(/Log Rack/);
  await scene(() => scene.a.ui.showContext('poi', 'old_cabin')); await nap(300); await shot('7b-door'); if (await asks()) fail(`the cabin asks for ${await asks()} things while the goal is the log rack`);
  // It is one tap away.
  if (await scene(() => { document.querySelector('.ctx [data-ctx=mendways]')?.click(); return [...document.querySelectorAll('.ctx .mendway')].length; }) !== 2) fail('the two doors cannot be asked for'); await nap(200); await shot('7c-door-asked');
  // The open card, with something done, something now and something to come.
  await scene(() => { scene.a.ui.hideContext(); scene.s.focus = 'people'; scene.at('g_board'); }); await nap(900); await page.tap('.goal-b'); await nap(400); await shot('8-steps');
  const steps = await scene(() => { const g = document.querySelector('.goal'), li = [...g.querySelectorAll('.goal-steps li')], r = li.map((e) => e.getBoundingClientRect()), look = (c) => { const e = g.querySelector(`.goal-steps .${c} i`); if (!e) return null; const s = getComputedStyle(e); return [e.textContent, s.backgroundColor === 'rgba(0, 0, 0, 0)', s.borderTopWidth].join(); }; return { n: li.length, rows: r.every((q, i) => q.height > 0 && (!i || q.top >= r[i - 1].bottom - 1 && Math.abs(q.left - r[0].left) < 1)), marks: ['did', 'now', 'to'].map(look), h: g.scrollHeight - g.clientHeight }; });
  if (steps.n < 3 || !steps.rows) fail(`the steps are not one to a row: ${JSON.stringify(steps)}`); if (steps.marks.includes(null) || new Set(steps.marks).size < 3) fail(`the steps look the same without colour: ${steps.marks.join(' | ')}`); else note(`${steps.n} steps, one to a row${steps.h > 1 ? `, and ${steps.h} px to scroll` : ''}`);
  const pills = await scene(() => [...document.querySelectorAll('.goal .goal-more:not(.hidden)')].map((b) => { b.scrollIntoView({ block: 'nearest' }); const r = b.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2; return [b.textContent, r.bottom <= innerHeight && r.right <= innerWidth && b.contains(document.elementFromPoint(x, y))]; })); if (!pills.length || pills.some((p) => !p[1])) fail(`a button on the open card cannot be tapped: ${JSON.stringify(pills)}`);
  else { await page.tap('.goal .goal-more:has-text("Show me")'); await nap(300); if (!(await scene(() => scene.a.asked))) fail('a tap on Show me does nothing'); }
  await scene(() => { document.querySelector('.goal').classList.remove('open'); scene.a.asked = scene.s.focus = null; });
  // Seeds.
  for (const n of [1, 9, 10, 100]) { await scene((k) => { scene.at('g_plant', { pine_seed: k }); }, n); await nap(500); await open('plant'); await dots(`${n} seeds`, true); if (n === 10) await shot('4-seeds'); if (n === 1) await readable('Plant'); }
  // Planks for the axe.
  await scene(() => { scene.at('g_axe', { pine_log: 6, birch_log: 2, old_axe_head: 1, branch: 6, bark: 6, cord: 2 }); scene.s.known.felling_axe = true; }); await nap(900); await says(/^0\/2 Birch Planks$/); await shot('1a-planks-label');
  await open('craft'); await marked('birch planks in Craft', '[data-a=craft]'); await dots('Craft'); await readable('Craft'); await shot('1b-planks');
  // Beams at the sawmill, and then one short.
  await scene(() => { scene.put('sawmill'); scene.at('g_beams', { oak_log: 5 }); }); await nap(900); await says(/^Make (an )?Oak Beam/); await open('craft'); await marked('oak beams in Craft', '[data-a=craft]'); await shot('2-beams');
  await scene(() => { scene.at('g_bridge', { oak_beam: 1, cord: 2 }); scene.s.known.bridge = true; }); await nap(900); await says(/^1\/\d Oak Beams$/); await shot('1c-beams-label');
  // The bridge.
  await scene(async () => { const B = await import('/src/data/buildings.js'); scene.at('g_bridge', { ...B.buildingCost(B.BUILDING_BY_ID.bridge, 'pine'), pine_plank: 8 }); }); await nap(900); await says(/Footbridge/); await open('build'); await marked('the bridge in Build', '[data-a=place]'); await shot('5-bridge'); await dots('Build');
  if (width > height) {
    const bridge = await scene(() => {
      const button = document.querySelector('.bcard.hint [data-a=place][data-id=bridge]:enabled');
      if (!button) return null;
      const r = button.getBoundingClientRect(), panel = button.closest('.sheet-b').getBoundingClientRect();
      // Measure the actual lines. The invisible touch target extends beyond the pill.
      const range = document.createRange(); range.selectNodeContents(button);
      const lines = [...range.getClientRects()].filter(line => line.width > 0);
      return { text: button.innerText, margins: [r.top - panel.top, panel.bottom - r.bottom, r.left - panel.left, panel.right - r.right],
        fits: lines.length > 0 && lines.every(line => line.left >= r.left && line.right <= r.right && line.top >= r.top && line.bottom <= r.bottom) };
    });
    if (!bridge || !/^Build\s+Footbridge$/.test(bridge.text) || bridge.margins.some(n => n < -1) || !bridge.fits)
      fail(`the active Build button must visibly name the Footbridge and fit in the panel: ${JSON.stringify(bridge)}`);
    else note('Build Footbridge: full name and button visible');
  }
  // The house, on its own stones, and every panel.
  await scene(() => { scene.put('carpentry'); scene.at('g_furniture', { birch_log: 6 }); scene.s.known.cabin = true; }); await nap(900);
  for (const id of ['craft', 'build', 'bag', 'plant', 'journal', 'settings', 'menu']) { await open(id); await readable(id); if (['craft', 'build', 'journal'].includes(id)) await shot(`6-${id}`); }
  await scene(() => { scene.down('house'); scene.at('g_cabin', { oak_beam: 2, cedar_shingle: 2, furniture_set: 1, window_frame: 1, birch_plank: 6 }); }); await nap(900);
  // The room for the card follows the goal label, one frame after a panel closes. On
  // a slow machine 400 ms can pass without that frame: wait for two, as label() does.
  await scene(() => scene.a.ui.showContext('old', 'house')); await nap(400); await scene(() => new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(ok)))); await shot('3b-stones-house'); await stones(/Forest Cabin/, /2 Oak Beams/);
  const spill = await scene(() => { const r = document.querySelector('.ctx').getBoundingClientRect(), g = document.querySelector('.goal').getBoundingClientRect(); return r.top < g.bottom && r.left < g.right ? [r.top, g.bottom].map(Math.round) : null; }); if (spill) fail(`the card of the stones reaches the label: ${spill}`);
  // With Trade there are six buttons, and the card still leaves the one that is asked for free.
  if (width > height) { const under = await scene(() => { const d = document.querySelector('.dock'), t = d.querySelector('[data-panel=trade]'), had = [...d.children].map((b) => b.className); for (const b of d.children) b.classList.remove('hidden'); t.classList.remove('hidden'); d.classList.add('six'); const r = d.querySelector('[data-panel=craft]').getBoundingClientRect(), top = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); [...d.children].forEach((b, i) => { b.className = had[i]; }); d.classList.remove('six'); return top?.closest('[data-panel=craft]') ? null : top?.className ?? 'nothing'; }); if (under) fail(`Craft lies under ${under} with six buttons and the card of the house open`); }
  const cut = await scene(() => { const c = document.querySelector('.ctx'), b = c.querySelector('.mendway > span').getBoundingClientRect(), r = c.getBoundingClientRect(); return b.bottom > r.bottom || c.scrollHeight > c.clientHeight + 40; }); if (cut) fail('the card of the stones hides most of what it takes');
  await page.close(); console.log(said.join('\n'));
}
const all = SCREENS.flatMap((s) => [[s, 1], [s, 1.3]]); const next = async () => { for (let q = all.shift(); q; q = all.shift()) await look(...q); };
await Promise.all([next(), next(), next(), next()]); await browser.close(); server.close();
console.log(bad ? `${bad} things are not clear` : 'ok    clear on every screen, in both text sizes'); process.exit(bad ? 1 : 0);
