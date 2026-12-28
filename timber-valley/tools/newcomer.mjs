// A newcomer. Plays the first goals in a real browser, on a small phone, on the
// same phone held sideways and on an iPad, knowing nothing: it only touches what the game
// lights up, presses the button that stands out, and waits otherwise. If the
// guide points at something that cannot be seen or pressed, it gets stuck, and
// this fails. (tools/pacing.mjs plays by the rules; this one by the screen.)
//
//   npm run newcomer [seed …]        (needs Playwright with Chromium)
import { join } from 'node:path';
import { installClock, installReader, settlePanels } from './newcomer-page.mjs';
import { checkReader } from './newcomer-visibility.mjs';
import { openWorld, startBrowser } from './test-browser.mjs';

// VARIED keeps the original live clock and randomness, in the short and the long test.
// LUCK=n is another run of the same world: other chances, but the same ones each time.
// The long test uses 2 for every screen. In 0, 1 and 6 the woods shut in a neighbour in
// world 12, who never comes to supper: a fault in the game (docs/BACKLOG.md, 172).
const repeats = Number(process.env.REPEAT ?? 1);
// ALL=1 goes on to the last of the goals, asking “Show me” for each.
const ALL = !!process.env.ALL, UNTIL = ALL ? 'g_commissions' : 'g_cabin', LIMIT = (ALL ? 4 : 1) * 3600; // hours of play that would be far too long
const fixed = !process.env.VARIED, luck = Number(process.env.LUCK ?? (fixed && ALL ? 2 : 0));
if (!Number.isSafeInteger(repeats) || repeats < 1 || (!fixed && repeats > 1)) throw Error('REPEAT needs a positive integer, and cannot be combined with VARIED');
if (!Number.isSafeInteger(luck) || luck < 0 || (!fixed && luck)) throw Error('LUCK needs zero or a positive integer, and cannot be combined with VARIED');
const { server, browser } = await startBrowser();
// Do first, read later (docs/DESIGN.md): before 2.07 it was about 1300 words, 480 in the first minute, and 8 to 10 cards.
// A large screen shows more at once.
const MOST = { words: 1060, wide: 1200, early: 450, closed: 4 };
const seeds = process.argv.slice(2).map(Number).filter(Boolean);
if (!seeds.length) seeds.push(12345, 777, 12); // the last one gives no seed at first
const SHOT = process.env.SHOT; // a folder for a picture of where it got stuck

async function play(browser, seed, i) {
  const [width, height] = (process.env.SIZE ?? ['375x667', '667x375', '820x1180'][i % 3]).split('x').map(Number);
  const page = await browser.newPage({ viewport: { width, height }, hasTouch: true, isMobile: true }), errors = [];
  page.on('pageerror', (e) => errors.push(e.message)); page.on('console', (m) => { if (m.text().startsWith('[event')) errors.push(m.text().slice(0, 300)); if (m.text().startsWith('no lamp')) console.log(`      ${m.text()}`); });
  if (process.env.BIG) await page.addInitScript(() => localStorage.setItem('timbervalley.settings', JSON.stringify({ textSize: 1.3 }))); // the largest text
  if (fixed) await page.addInitScript(installClock, { seed, luck, observe: ALL });
  if (!ALL) await page.addInitScript(installReader);
  await openWorld(page, `http://localhost:${server.address().port}/?autostart&fresh&seed=${seed}`);
  if (!ALL || fixed) await settlePanels(page);
  if (!fixed) await page.waitForTimeout(500);
  const r = await page.evaluate(async ({ UNTIL, LIMIT, ALL }) => {
    const a = window.__timberValley; let g = a.game, w = a.world; const loop = Object.getPrototypeOf(a).loop, V = w.camera.position.constructor;
    // Time goes as fast as it can, and only the last picture is drawn.
    const clock = window.newcomerClock, wallTime = clock?.wallTime ?? performance.now.bind(performance);
    const wait = ms => clock ? Promise.resolve() : new Promise(ok => setTimeout(ok, ms));
    if (!clock) { a.loop = () => {}; await wait(100); }
    const draw = w.renderer.render; w.renderer.render = () => {}; w.renderer.domElement.setPointerCapture = () => {};
    let now = a.last, t = 0; const start = wallTime();
    const step = (sec) => {
      for (let i = 0; i < sec * 20; i++) {
        now += 50; t += 0.05;
        if (clock) clock.tick();
        else loop.call(a, now);
      }
    };
    const settle = () => { w.scene.updateMatrixWorld(); w.camera.updateMatrixWorld(); w.camera.matrixWorldInverse.copy(w.camera.matrixWorld).invert(); };
    const log = [], trace = [], trouble = {}, hist = []; let yarded = null, last = '', since = 0, waited = 0;
    const note = (what) => { trouble[what] = (trouble[what] || 0) + 1; };
    const at = (x, y) => document.elementFromPoint(x, y);
    const event = (...entry) => { if (clock) trace.push([Math.round(t * 1000), ...entry]); };
    const touch = (x, y) => {
      const el = at(x, y); if (!el) return false;
      event('tap', a.chopping ? 'strike' : last, Math.round(x), Math.round(y));
      const o = { clientX: x, clientY: y, pointerId: 1, pointerType: 'touch', bubbles: true, cancelable: true, isPrimary: true };
      el.dispatchEvent(new PointerEvent('pointerdown', o)); el.dispatchEvent(new PointerEvent('pointerup', o)); el.dispatchEvent(new MouseEvent('click', o)); return true;
    };
    // Presses a button where a finger would: scrolled into view, and not under anything else.
    const press = async (el, name) => {
      if (!el) return false;
      const look = () => { const b = el.getBoundingClientRect(), x = b.x + b.width / 2, y = b.y + b.height / 2, top = at(x, y); return { b, x, y, top }; };
      let { b, x, y, top } = look();
      if (!top || (top !== el && !el.contains(top))) { el.scrollIntoView({ block: 'nearest' }); await wait(450); ({ b, x, y, top } = look()); } // sheets slide in real time
      if (!el.isConnected) return false;
      if (!b.width || !top || (top !== el && !el.contains(top))) { note(`${name.replace(/\s+/g, ' ')} is covered by ${top?.className || top?.tagName}`); return false; }
      last = name; hist.push(`${(t/60).toFixed(1)} press ${name}`); touch(x, y); return true;
    };
    // What there is to read: every line the first time it is on the screen. In a sheet, only what shows without scrolling.
    const lines = [], closed = new Set(); let words = 0;
    const reads = () => {
      window.readNewWords(a.ui.root, (el, text, k) => {
        const from = el.closest('.sheet') ? `panel ${a.ui.panel}` : el.closest('.ctx') ? 'card by a thing' : el.closest('.find') ? 'find' : el.closest('.modal') ? 'letter' : 'rest';
        event('text', from, text);
        lines.push({ text, from, k, t }); words += k;
      });
      for (const el of a.ui.root.querySelectorAll('.modal, .find:not(.small), .g-card.first')) closed.add(el);
    };
    let canvas = w.renderer.domElement;
    // Looks for the light, the way one drags a map, and taps it.
    const reach = async (x, z, name) => {
      settle(); const y = w.heightAt(x, z);
      let p = w.project(new V(x, y + 0.3, z)), drags = 0;
      const shut = document.querySelector('.ctx-x'); if (shut && at(p.x, p.y) !== canvas) { await press(shut, 'Close the card'); step(0.2); }
      if (p.x < 0 || p.y < 0 || p.x > innerWidth || p.y > innerHeight - 90) {
        // The light fades out in one place before it comes up in the next: one looks for a second and a half.
        let lamp = document.querySelector('.toward:not([hidden])'); for (let i = 0; !lamp && !w.gliding && i < 5; i++) { step(0.3); settle(); lamp = document.querySelector('.toward:not([hidden])'); }
        if (!lamp && !w.gliding) { note('the light was outside the picture, and nothing said so'); const u = a.ui, k = u.ctx?.isConnected && !u.ctx.classList.contains('hidden') ? u.ctx.className : '-'; console.log(`no lamp: ${(t / 60).toFixed(1)} ${name}, at ${Math.round(p.x)},${Math.round(p.y)}, hint ${u.hint?.tree ? 'yes' : 'no'}, card ${k}, panel ${u.panel}, mode ${a.mode}, walking ${!!a.path}, felling ${!!a.chopping}, moment ${!!a.moment}, quiet ${!!a.quiet}, banner “${document.querySelector('.banner')?.textContent.trim().slice(0, 50) ?? ''}”`); }
        else if (lamp && await press(lamp, 'the lamp at the edge')) { note('followed the lamp at the edge (fine)'); step(1.5); settle(); p = w.project(new V(x, y + 0.3, z)); }
      }
      while (at(p.x, p.y) !== canvas && drags++ < 40) { w.pan(Math.max(-90, Math.min(90, innerWidth / 2 - p.x)), Math.max(-90, Math.min(90, innerHeight * 0.42 - p.y))); step(0.3); settle(); p = w.project(new V(x, y + 0.3, z)); }
      if (at(p.x, p.y) !== canvas) { note(`${name} could not be brought into view`); return; }
      last = `tapped ${name}`; hist.push(`${(t/60).toFixed(1)} ${name} light=${JSON.stringify(w.lightAt())} p=${Math.round(p.x)},${Math.round(p.y)}`); touch(p.x, p.y); hist.push(`  you ${g.state.player.x.toFixed(1)},${g.state.player.z.toFixed(1)} light ${x},${z} reachable ${g.canStandBy(Math.floor(x), Math.floor(z))} “${document.querySelector('.banner')?.textContent.trim().slice(0, 70) ?? ''}” path ${!!a.path} chop ${!!a.chopping} ctx ${a.ui.ctx?.textContent?.trim().slice(0,30)}`);
    };
    const swap = () => { if (w === a.world) return; g = a.game; w = a.world; w.renderer.render = () => {}; canvas = w.renderer.domElement; canvas.setPointerCapture = () => {}; }; // another valley
    let turned = false;
    while (t < LIMIT && !g.state.goalsDone[UNTIL] && wallTime() - start < (ALL ? 1200000 : 300000)) {
      const goal = g.currentGoal()?.id;
      if (yarded === null && (g.state.yards?.timber?.step ?? 0) >= 2) yarded = t / 60;
      if (goal !== log.at(-1)?.goal) { log.push({ goal, t }); event('goal', goal, g.state.time.day, +g.state.time.t.toFixed(5), +g.state.player.x.toFixed(2), +g.state.player.z.toFixed(2), g.state.trees.length); since = t; }
      if (t - since > (ALL ? 1800 : 900)) break;
      step(0.5); await wait(0);
      swap(); const h = a.hint, ui = a.ui;
      if (!ALL) reads();
      if (a.sailing || document.querySelector(".veil")) { await wait(200); continue; }
      if (a.chopping || a.path) { waited = 0; if (a.chopping) { while (a.chopping && !a.chopping.resolved && a.chopping.t < a.chopping.interval * 0.6) step(0.05); if (a.chopping && a.ringPos && at(a.ringPos.x, a.ringPos.y) === canvas) touch(a.ringPos.x, a.ringPos.y); } continue; }
      if (a.mode !== 'normal' && !ui.dock.classList.contains('hidden')) note('the dock shows under another bar');
      if (a.mode === 'place' && a.placing.moving && !turned) { turned = true; await press(document.querySelector('.modebar [data-m=rot]'), 'Rotate'); step(0.3); continue; }
      if (a.mode === 'place') { const go = document.querySelector('.modebar .go'); if (go?.disabled) await press(document.querySelector('.modebar [data-m=cancel]'), 'Cancel'); else await press(go, go?.textContent.trim()); step(1); continue; }
      if (a.mode === 'mark') { const b = document.querySelector('.modebar .hint') ?? document.querySelector('.modebar [data-m=done]'); await press(b, `Mark › ${b.textContent.trim()}`); step(0.6); continue; }
      if (a.mode === 'plant') { const near = document.querySelector('.modebar [data-m=here]'); if (h?.tree && goal !== 'g_plant') { await reach(h.tree.x + 0.5, h.tree.z + 0.5, 'a place to plant'); step(1); continue; } if (near && !near.disabled && goal === 'g_plant') await press(near, 'Plant near me'); else await press(document.querySelector('.modebar [data-m=done]'), 'Done'); step(1); continue; }
      if (ui.big) { step(1); if (ui.big) await press(ui.root.querySelector('.g-card .go'), 'the card of a goal'); step(2); await wait(620); continue; }
      if (ui.panel === 'letters') { await press(ui.layer.querySelector('[data-a=findplace]') ?? ui.layer.querySelector('[data-a=invite]') ?? ui.layer.querySelector('[data-close]'), 'Letters'); step(1); continue; }
      if (ui.panel) {
        const card = ui.layer.querySelector('.hint'), b = !card ? [...ui.layer.querySelectorAll('[data-a=deliver]:not(:disabled)')][0] : card && (card.matches('button') ? card : card.querySelector('button.go:not(:disabled)') ?? card.querySelector('button:not(:disabled)'));
        if (b) { await press(b, `${b.textContent.trim()} › ${(card ?? b).textContent.trim().slice(0, 24)}`); step(1); } else { step(0.6); if (!ui.layer.querySelector('.hint')) await press(ui.layer.querySelector('[data-close],.x,.close,[aria-label=Close]'), 'Close'); }
        continue;
      }
      if (ui.finds.el && !ui.finds.el.matches('.small')) { await press(ui.finds.el.querySelector('[data-find=ok]'), 'Good to know'); await wait(320); continue; }
      const axe = ui.ctx?.isConnected && ui.ctx.dataset.kind === 'tree' && ui.ctx.querySelector('[data-ctx=fell]');
      if (axe) { await press(axe, 'Fell'); step(0.5); continue; }
      if (g.aim()?.ways) { if (!ui.goal.classList.contains('open')) await press(ui.goal.querySelector('.goal-b'), 'Which way now?'); else await press(ui.goalWays.querySelector('.way'), 'A way'); step(0.4); continue; }
      if (ALL && a.asked !== goal && !ui.showMe.classList.contains('hidden')) { if (!ui.goal.classList.contains('open')) { await press(ui.goal.querySelector('.goal-b'), 'Something to do'); step(0.3); } await press(ui.showMe, 'Show me'); step(0.6); await press(ui.goal.querySelector('.goal-b'), 'fold the card'); continue; }
      // The buttons rest during a quiet moment, so the card may still be open: fold it, as it can lie over the very place.
      if (ALL && ui.goal.classList.contains('open')) { await press(ui.goal.querySelector('.goal-b'), 'fold the card'); step(0.5); continue; }
      const ask = ui.ctx?.isConnected && (goal === 'g_yard' ? ui.ctx.querySelector('[data-ctx=move]') : null) || ui.ctx?.isConnected && goal === 'g_tobben' && [...ui.ctx.querySelectorAll('[data-ctx=job]')][g.state.seed % 3] || ui.ctx?.isConnected && ui.ctx.querySelector('[data-ctx=supper],[data-ctx=mend]:not([aria-disabled=true]),[data-ctx=sail],[data-ctx=board],.mendway[aria-disabled=false],.go:not(:disabled)');
      if ((ALL || goal === 'g_tobben' || goal === 'g_roof' || goal === 'g_light' || ui.ctx?.dataset.kind === 'old') && ask && h?.tree && !h.tree.sp && Math.hypot(h.tree.x - g.state.player.x, h.tree.z - g.state.player.z) < 5) { await press(ask, ask.textContent.trim()); step(1); continue; }
      const lit = ui.dock.querySelector('.hint');
      if (lit) { await press(lit, `dock › ${lit.dataset.panel}`); step(0.6); continue; }
      if (h?.tree) { const tree = h.tree.sp ? h.tree : null, before = g.state.trees.length; await reach(h.tree.x + (tree ? 0.5 : 0), h.tree.z + (tree ? 0.5 : 0), tree ? `a ${tree.sp}` : goal); step(1); if (tree && !a.chopping && !a.path && !ui.ctx?.isConnected && before === g.state.trees.length) note(`nothing happened after tapping ${tree.sp}`); continue; }
      waited += 0.5; if (waited > 30) { note(`nothing lit for half a minute at ${goal}`); if (since < t - 120) hist.push(`  dark at ${goal}: asked ${a.asked}, room ${g.ground().reduce((n, q) => n + q, 0)}, you ${g.state.player.x.toFixed(1)},${g.state.player.z.toFixed(1)}, “${a.waiting || ''}”, has ${JSON.stringify(Object.fromEntries(Object.entries(g.state.inventory).filter(([, n]) => n)))}`); waited = 0; }
    }
    settle(); if (!ALL) w.renderer.render = draw;
    const yard = g.state.yards?.timber ?? {};
    // Neighbours who can reach only a few tiles from where they stand: whatever waits for them waits for ever.
    const roam = (x, z) => {
      const seen = new Set([`${x} ${z}`]), todo = [[x, z]];
      while (todo.length && seen.size < 12) { const [px, pz] = todo.pop(); for (const [nx, nz] of [[px + 1, pz], [px - 1, pz], [px, pz + 1], [px, pz - 1]]) if (!seen.has(`${nx} ${nz}`) && g.walkable(nx, nz)) { seen.add(`${nx} ${nz}`); todo.push([nx, nz]); } }
      return seen.size;
    };
    const shutIn = (g.folk?.list ?? []).map((v) => [v.patron, Math.floor(v.x), Math.floor(v.z)]).filter(([, x, z]) => roam(x, z) < 12).map(([who, x, z]) => `${who} at ${x},${z} (${roam(x, z)} tiles)`);
    return { shutIn, trace, yard: { step: yard.step ?? 0, at: yarded }, goals: (await import('/src/data/goals.js')).GOALS.length, words, closed: closed.size, lines: lines.map(l => `${(l.t / 60).toFixed(1)} ${l.from}: ${l.text}`), early: lines.reduce((q, l) => q + (l.t < 60 ? l.k : 0), 0), from: Object.fromEntries([...new Set(lines.map((l) => l.from))].map((f) => [f, lines.reduce((q, l) => q + (l.from === f ? l.k : 0), 0)])), hist, done: !!g.state.goalsDone[UNTIL], min: t / 60, log, trouble, last, mode: a.mode, panel: a.ui.panel, hint: a.hint && { dock: a.hint.dock, card: a.hint.card, recipe: a.hint.recipe, tree: a.hint.tree?.sp ?? !!a.hint.tree }, goal: g.currentGoal()?.id, real: (wallTime() - start) / 1000 };
  }, { UNTIL, LIMIT, ALL });
  if (SHOT) { await page.evaluate(() => { const a = window.__timberValley; a.world.renderer.render(a.world.scene, a.world.camera); }); await page.screenshot({ path: join(SHOT, `newcomer-${seed}.png`) }); }
  await page.close();
  return { ...r, errors, width, size: `${width} × ${height}` };
}

let bad = 0;
const baseline = [];
async function check(seed, i, run) {
  const r = await play(browser, seed, i), much = ALL || process.env.BIG ? '' : r.words > (r.width > 700 ? MOST.wide : MOST.words) ? `more than ${r.width > 700 ? MOST.wide : MOST.words} words to read` : r.early > MOST.early ? `more than ${MOST.early} words in the first minute` : r.closed > MOST.closed ? `more than ${MOST.closed} cards to close` : Object.keys(r.trouble).join().includes('nothing said so') ? 'nothing said where the light was' : r.yard.step < 2 ? 'no yard before the cabin' : '', ok = r.done && !r.errors.length && !much;
  if (!ok) bad++;
  if (repeats > 1) {
    const current = [...r.trace, ['totals', r.words, r.early, r.closed, r.done, r.min]];
    if (run === 1) baseline[i] = current;
    else {
      const first = baseline[i];
      let at = 0;
      while (at < first.length && JSON.stringify(first[at]) === JSON.stringify(current[at])) at++;
      if (at !== first.length || at !== current.length) {
        bad++;
        console.log(`DIFF seed ${seed}, run ${run}, event ${at + 1}: ${JSON.stringify(first[at])} vs ${JSON.stringify(current[at])}`);
      } else console.log(`PASS seed ${seed}, run ${run}: same goals, taps, texts and totals as run 1`);
    }
  }
  console.log(`${ok ? 'ok   ' : r.done ? 'FAIL ' : 'STUCK'} seed ${seed}, ${r.size}: ${r.done ? (ALL ? `all ${r.goals} goals` : 'a cabin') : `at ${r.goal}`} after ${r.min.toFixed(1)} min of play (${r.real.toFixed(0)} s)`);
  console.log(`      ${r.log.map((l) => `${l.goal?.slice(2)} ${(l.t / 60).toFixed(1)}`).join(' · ')}`);
  if (!ALL) console.log(`      to read: ${r.words} words, ${r.early} of them in the first minute; ${r.closed} cards to close; a yard after ${r.yard.at?.toFixed(1)} min (${Object.entries(r.from).sort((x, y) => y[1] - x[1]).map(([k, n]) => `${k} ${n}`).join(', ')})`);
  if (much) console.log(`      ${much}: LINES=1 shows them`);
  if (process.env.LINES) console.log(r.lines.map((l) => `        ${l}`).join('\n'));
  if (process.env.HIST && !ok) console.log(r.hist.slice(process.env.HIST === "all" ? 0 : -40).join('\n'));
  for (const [k, n] of Object.entries(r.trouble)) console.log(`      ${n} × ${k}`);
  if (!ok && !process.env.HIST) console.log(r.hist.slice(-8).map((l) => `      ${l.replace(/\s+/g, ' ').slice(0, 200)}`).join('\n'));
  if (!ok && r.shutIn.length) console.log(`      shut in, with no way out: ${r.shutIn.join(', ')}`);
  if (!ok) console.log(`      last: ${r.last}; mode ${r.mode}, panel ${r.panel}, lit ${JSON.stringify(r.hint)}${r.errors.length ? `, errors ${r.errors.slice(0, 3).join(' | ')}` : ''}`);
}
try {
  if (!ALL) {
    await checkReader(browser);
    console.log('PASS text visibility, scrolling and duplicate checks');
  }
  for (let run = 1; run <= repeats; run++) {
    if (repeats > 1) console.log(`REPEAT ${run}/${repeats}`);
    await Promise.all(seeds.map((seed, i) => check(seed, i, run)));
  }
} finally {
  await browser.close(); server.close();
}
process.exit(bad ? 1 : 0);
