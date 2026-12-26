// Accessibility check in headless Chromium, on an iPhone SE-sized screen
// (375 × 667) with the largest text size (130 %):
//
//   1. Nothing spills off the side of the screen, in the HUD or any panel tab.
//   2. Every piece of text on a panel has a contrast of at least 4.5:1 against
//      what is behind it (3:1 for large text), as WCAG 2.2 AA asks. Text that
//      sits straight on the 3D world, and greyed-out items that cannot be
//      used yet, are listed but not judged.
//   3. Reduced motion: a strike gives no hit-stop or camera nudge, and the
//      camera turns in one cut rather than a sweep.
//
//   4. Everything that can be pressed or filled in has a name, focus moves into
//      a panel and back out of it, and stays put when the panel is redrawn.
//   5. The first tree can be felled from the "Around you" list alone, with the
//      keyboard, and what happens is put into words for a screen reader.
//
//   6. Everything that can be pressed takes a finger within 44 × 44 px, and no
//      two buttons claim the same spot.
//
//   npm run a11y          (needs Playwright with Chromium; SIDEWAYS=1 turns the phone)
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png' };
const server = createServer(async (req, res) => {
  const path = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname)).replace(/^(\.\.[/\\])+/, '');
  const file = path.endsWith('/') ? `${path}index.html` : path;
  try { const body = await readFile(join(ROOT, file)); res.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream' }); res.end(body); }
  catch { res.writeHead(404); res.end(); }
}).listen(0);
let pw;
try { pw = await import('playwright'); } catch { pw = createRequire(join(execSync('npm root -g').toString().trim(), 'x.js'))('playwright'); }

const browser = await pw.chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: process.env.SIDEWAYS ? { width: 667, height: 375 } : { width: 375, height: 667 }, hasTouch: true, isMobile: true });
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
await page.addInitScript(() => localStorage.setItem('timbervalley.settings', JSON.stringify({ textSize: 1.3 })));
// If nothing happens for a minute and a half, say what the page was doing and stop:
// a check that waits for ever tells nobody anything.
let at = 'the start', since = Date.now(); const cdp = await page.context().newCDPSession(page); await cdp.send('Debugger.enable');
setInterval(async () => {
  if (Date.now() - since < 90000) return; since = Infinity;
  console.log(`FAIL stood still at “${at}”`); cdp.on('Debugger.paused', (e) => console.log(e.callFrames.slice(0, 14).map((f) => `       ${f.functionName || '(no name)'} ${f.url.split('/').pop()}:${f.location.lineNumber + 1}`).join('\n')));
  cdp.send('Debugger.pause').catch(() => {}); setTimeout(() => process.exit(1), 5000);
}, 3000).unref();
await page.goto(`http://localhost:${server.address().port}/?autostart&fresh&seed=12345`);
await page.waitForFunction(() => window.__timberValley?.world);
await page.waitForTimeout(1500);

// Fill the bag a little so the panels have something to lay out.
await page.evaluate(() => {
  const inv = window.__timberValley.game.state.inventory;
  window.__timberValley.game.state.journal['site:burnt'] = 0;
  window.__timberValley.game.state.commissions.by = { isa: 3, tobben: 6 };
  Object.assign(inv, { pine_log: 6, oak_log: 3, plank: 8, branch: 12, bark: 5, resin: 2, cord: 2 });
});

const inspect = () => page.evaluate(() => {
  const vw = innerWidth;
  const parse = (c) => { const m = c.match(/[\d.]+/g); return m ? m.map(Number).concat(m.length === 3 ? [1] : []) : [0, 0, 0, 0]; };
  const lum = ([r, g, b]) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
  const over = (top, under) => [0, 1, 2].map((i) => top[i] * top[3] + under[i] * (1 - top[3])).concat([1]);
  const scrollsX = (el) => { for (let e = el.parentElement; e; e = e.parentElement) { const o = getComputedStyle(e).overflowX; if (o === 'auto' || o === 'scroll') return true; } return false; };
  const out = { spills: [], low: [], onWorld: 0, inactive: 0, checked: 0, sheet: 0 };
  for (const el of document.querySelectorAll('body *')) {
    if (el.closest('#world, canvas, svg, .sr-only')) continue; // drawn, or only read out
    // A picture cropped by its frame is only as wide as the frame.
    const cs = getComputedStyle(el), r = (el.tagName === 'IMG' && getComputedStyle(el.parentElement).overflowX === 'hidden' ? el.parentElement : el).getBoundingClientRect();
    if (cs.visibility === 'hidden' || cs.display === 'none' || r.width === 0 || r.height === 0) continue;
    if (el.closest('[hidden], [aria-hidden="true"]')) continue;
    let opacity = 1; for (let e = el; e; e = e.parentElement) opacity *= Number(getComputedStyle(e).opacity);
    if (opacity < 0.05) continue;
    const label = `${el.tagName.toLowerCase()}${el.className && typeof el.className === 'string' ? '.' + el.className.trim().split(/\s+/).join('.') : ''} "${(el.textContent || '').trim().slice(0, 30)}"`;
    if ((r.right > vw + 1 || r.left < -1) && !scrollsX(el) && cs.position !== 'fixed') out.spills.push(`${label} (${Math.round(r.left)}–${Math.round(r.right)} of ${vw})`);
    const own = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
    if (!own) continue;
    // What is behind the text: blend backgrounds upwards until opaque.
    let bg = [0, 0, 0, 0], e = el, image = false;
    const layers = [];
    for (; e; e = e.parentElement) {
      const s = getComputedStyle(e);
      if (s.backgroundImage !== 'none' && !s.backgroundImage.includes('gradient')) image = true;
      const c = parse(s.backgroundColor);
      if (s.backgroundImage.includes('gradient')) {
        // Use the lightest stop for dark text, the darkest for light text: the worst case.
        const stops = [...s.backgroundImage.matchAll(/rgba?\([^)]*\)|#[0-9a-f]{3,8}/gi)].map((m) => parse(m[0])).filter((x) => x[3] > 0.5);
        if (stops.length) { layers.push({ stops }); break; }
      }
      if (c[3] > 0) { layers.push({ c }); if (c[3] >= 0.85) break; }
    }
    if (!e || image) { out.onWorld++; continue; }
    if (opacity < 0.9) { out.inactive++; continue; }
    const fg0 = parse(cs.color);
    const worst = (bgc) => {
      let b = bgc;
      for (let i = layers.length - 2; i >= 0; i--) if (layers[i].c) b = over(layers[i].c, b);
      const fg = over([fg0[0], fg0[1], fg0[2], fg0[3]], b);
      const [L1, L2] = [lum(fg), lum(b)].sort((x, y) => y - x);
      return (L1 + 0.05) / (L2 + 0.05);
    };
    const base = layers[layers.length - 1];
    const ratio = Math.min(...(base.stops ? base.stops : [base.c]).map((c) => worst(over(c, [250, 246, 237, 1]))));
    const size = parseFloat(cs.fontSize), bold = Number(cs.fontWeight) >= 700;
    const need = size >= 24 || (bold && size >= 18.66) ? 3 : 4.5;
    out.checked++;
    if (el.closest('.sheet')) out.sheet++;
    if (ratio < need) out.low.push(`${label} ${ratio.toFixed(2)}:1 (needs ${need})`);
  }
  for (const el of document.querySelectorAll('button, input, textarea, [role=button], [role=tab], [role=switch]')) {
    if (getComputedStyle(el).display === 'none' || !el.getClientRects().length) continue;
    const named = el.getAttribute('aria-label') || el.labels?.[0]?.textContent.trim() || (el.innerText || '').trim() || el.title;
    if (!named) out.low.push(`no name for ${el.outerHTML.slice(0, 80)}`);
  }
  // Room for a finger: the button, and the margin (::before) that belongs to it.
  const room = [];
  for (const el of document.querySelectorAll('.fair button, .sheet button, .sheet input, .sheet summary, .ctx button, .modebar button, .cam-ctrl button')) {
    const r = el.getBoundingClientRect(), b = getComputedStyle(el, '::before');
    if (!r.width || el.closest('.sr-only') || getComputedStyle(el).visibility === 'hidden' || r.width < 2 || el.closest('.strings')) continue; // eight strings side by side are one thing to play on
    const extra = b.content !== 'none' && b.position === 'absolute', bw = parseFloat(getComputedStyle(el).borderLeftWidth) || 0;
    const y = extra ? Math.min(0, (parseFloat(b.top) || 0) + bw) : 0, x = extra ? Math.min(0, (parseFloat(b.left) || 0) + bw) : 0;
    const q = { el, l: r.left + x, r: r.right - x, t: r.top + y, b: r.bottom - y, row: el.closest('.scrollrow, .tabs, .sheet-b, .sheet-h, .cam-ctrl, .ctx, .modebar') };
    if (q.r - q.l < 43.5 || q.b - q.t < 43.5) out.low.push(`small to press: ${el.className || el.tagName} "${(el.textContent || el.getAttribute('aria-label') || '').trim().slice(0, 20)}" ${Math.round(q.r - q.l)} × ${Math.round(q.b - q.t)}`);
    for (const o of room.slice(-14)) if (o.row === q.row && Math.min(o.r, q.r) - Math.max(o.l, q.l) > 1.5 && Math.min(o.b, q.b) - Math.max(o.t, q.t) > 1.5) out.low.push(`two buttons share a spot: "${(o.el.textContent.trim() || o.el.getAttribute('aria-label')).slice(0, 16)}" and "${(el.textContent.trim() || el.getAttribute('aria-label')).slice(0, 16)}"`);
    room.push(q);
  }
  // What stands round the edge of the picture never covers another part of it.
  if (!document.querySelector('.sheet, .ctx, .modebar')) {
    const parts = ['.hud-tl > *', '.hud-tr', '.goal:not(.open)', '.dock', '.cam-ctrl'].flatMap((s) => [...document.querySelectorAll(s)]).filter((e) => e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden' && Number(getComputedStyle(e).opacity) > 0.05).map((e) => [e, e.getBoundingClientRect()]);
    parts.forEach(([e, a], i) => parts.slice(0, i).forEach(([f, b]) => { if (Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1.5 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1.5) out.low.push(`one covers the other: ${f.className} and ${e.className}`); }));
  }
  // Words with a button on top of them.
  for (const card of document.querySelectorAll('.ctx')) {
    const over = [...card.querySelectorAll('button')].map((b) => [b, b.getBoundingClientRect()]);
    for (const el of card.querySelectorAll('.ctx-t, .ctx-s, .ctx-say')) {
      const range = document.createRange(); range.selectNodeContents(el);
      for (const r of range.getClientRects()) for (const [b, q] of over) if (!el.contains(b) && Math.min(r.right, q.right) - Math.max(r.left, q.left) > 1 && Math.min(r.bottom, q.bottom) - Math.max(r.top, q.top) > 1) out.spills.push(`"${el.textContent.slice(0, 24)}" lies under the button "${b.textContent || b.getAttribute('aria-label')}"`);
    }
  }
  return out;
});

const views = [['hud', null, null], ['hud with every tool', 'tools', null]];
const tabs = await page.evaluate(async () => {
  const { RECIPES } = await import('/src/data/recipes.js');
  const { BUILDINGS } = await import('/src/data/buildings.js');
  // Everything discovered, and one house plan of the player's own.
  const { READY_PLANS, encodePlan } = await import('/src/systems/blueprints.js');
  const s = window.__timberValley.game.state;
  for (const d of [...RECIPES, ...BUILDINGS]) if (d.unlock) s.known[d.id] = true;
  window.__timberValley.enterPhoto(); window.__timberValley.snap(); window.__timberValley.exitMode();
  s.forester = 'Alma'; for (const id of ['letter', 'pines', 'axe', 'oak', 'workshop', 'moon', 'home', 'boat', 'child', 'door', 'you']) s.legend[id] = 1;
  s.plans = [{ code: encodePlan(READY_PLANS[1].plan) }];
  return { craft: [...new Set(RECIPES.map((r) => r.station))], build: [...new Set(BUILDINGS.filter((b) => b.category).map((b) => b.category))] };
});
for (const p of ['near', 'bag', 'plant', 'journal', 'settings', 'menu', 'board']) views.push([p, p, null]);
for (const t of ['species', 'timber', 'places', 'people', 'wildlife', 'seasons', 'mastery', 'stats', 'album', 'friends']) views.push([`journal › ${t}`, 'journal', t]);
views.push(['talk to a visitor', 'card', null], ['a painted stone', 'stone', null], ['setting something out', 'setout', null], ['set sail', 'dock', null], ['a marked-out house', 'frame', null]);
for (const c of ['brambles', 'a ruin', 'what it gave', 'old stones', 'the pile', 'the fire', 'a call across the water', 'over the bridge', 'something else to do', 'a pot over the fire', 'cat', 'naming the cat', 'water', 'waiting for a bite', 'a bite', 'a catch', 'a note', 'the green door', 'a spring', 'the brook', 'leading the water', 'chimes', 'a little wheel', 'a lathe', 'on the lathe', 'for whom', 'between two', 'the dye pot', 'with the brush', 'on the stage', 'the last line', 'somebody has been here', 'was it you', 'on the sail', 'a question on the sail', 'an answer to it', 'a letter', 'an empty bed', 'what to sow', 'a ripe bed', 'a sawmill', 'something to offer', 'asking over', 'playing', 'two by the fire', 'letters', 'whom you asked', 'a question', 'an answer', 'logs in the grass', 'a place of its own', 'naming the place', 'something that stands there', 'the timber stack', 'the bag, at home', 'a leg for the horse', 'the horse', 'a notch', 'today', 'take one', 'a tale', 'something large', 'its colour', 'up in it', 'in use', 'dancing']) views.push([c, 'newer', c]);
for (const t of tabs.craft) views.push([`craft › ${t}`, 'craft', t]);
for (const t of [...tabs.build, 'plans']) views.push([`build › ${t}`, 'build', t]);
for (const t of ['letters', 'letter', 'orders', 'terms', 'yard', 'roads', 'customers', 'great orders', 'exhibitions', 'path', 'bench', 'turn', 'fairs', 'folk', 'at the fair', 'a price']) views.push([`trade › ${t}`, `trade:${t}`, null]);
views.push(['a chapter', 'chapter', null], ['a chapter, small', 'chapter', 'small'], ['journal › chapter', 'chapter', 'journal'], ['two ways', 'ways', null], ['journal › two ways', 'ways', 'journal']);
for (const c of ['a table in the grass', 'somebody is on the way', 'the host speaks', 'the guest speaks', 'in the second cup', 'the table afterwards']) views.push([c, 'supper', c]);
views.push(['the first card', 'bigcard', 'start'], ['a later card', 'bigcard', 'smoke']);
views.push(['journal › rings', 'rings', null]);
views.push(['a wish', 'wish', null], ['journal › wishes', 'journal', 'goals']); // last: the goals are done from here on

let failed = false;
const seen = new Set();
for (const [name, panel, tab] of views) {
  at = name; since = Date.now();
  await page.evaluate(async ([panel, tab]) => {
    const ui = window.__timberValley.ui;
    document.querySelector('.ctx')?.remove(); if (['dig', 'chime'].includes(window.__timberValley.mode)) window.__timberValley.exitMode();
    if (!panel) { ui.close(true); return; }
    if (panel === 'card') { ui.close(true); ui.showContext('person', { patron: 'raskin', line: 'In a hundred years somebody will rest in that shade and never know our names. Good.' }); return; }
    if (panel.startsWith('trade:')) {
      const what = panel.slice(6), a = window.__timberValley, s = a.game.state, t = s.trade; a.fair?.close(); ui.close(true); t.offered = true;
      for (const sp of ['pine', 'birch', 'oak', 'cedar']) for (const k of ['log', 'plank', 'beam']) { s.inventory[`${sp}_${k}`] = 30; s.seen[`${sp}_${k}`] = true; } Object.assign(s.inventory, { resin: 20, coin: 240 });
      if (['letters', 'letter'].includes(what)) { t.way = null; ui.trade = { look: what === 'letter' ? 'timber' : null }; ui.open('trade'); return; }
      const maker = ['bench', 'turn', 'fairs', 'folk', 'exhibitions', 'at the fair', 'a price'].includes(what); t.way = maker ? 'artisan' : 'timber'; t.taken = { timber: true, artisan: true }; t.rank = /great|exhib/.test(what) ? { timber: 5, artisan: 5 } : { timber: 3, artisan: 3 }; if (!s.buildings.some((b) => b.id === 7701)) s.buildings.push({ id: 7701, type: 'storage_yard', x: 90, z: 90, rot: 0, mat: 'pine' }); t.great = { given: { school: [40, 58] }, done: { jetty: 2, kitchen: 2 }, gifts: { jetty: 1 }, hung: { kitchen: [{ id: 80, form: 'bowl', wood: 'oak', finish: 'wax', touch: 'plain', q: 3, grade: 0, turn: null }] } }; ui.trade = { turning: what === 'turn', show: 'a0', hang: [1] };
      const o = (id, c, kind, n, trait, min, text) => ({ id, c, kind, n, trait, min, text, days: 3 });
      t.timber.offers = [o(1, 'nord', 'beam', 4, 'strong', 5, 0), o(2, 'lund', 'plank', 9, 'beauty', 2, 0)]; t.timber.orders = [{ ...o(3, 'berit', 'plank', 8, 'ease', 3, 0), left: 5, terms: 'asked', pay: 20, by: s.time.day + 2, best: 0 }]; t.timber.yard = { 'pine:plank': 12, 'oak:log': 4, 'pine:dry': 6 }; t.timber.trust = { berit: 3.5, nord: 1 }; t.timber.racks = [{ id: 9, sp: 'pine', kind: 'dry', n: 12, left: 90 }];
      const p = (id, form, wood, finish, touch) => ({ id, form, wood, finish, touch, turn: ['knot', 0], q: 4, grade: 0 }); Object.assign(t.craft, { pieces: [p(1, 'spoon', 'pine', 'wax', 'plain'), p(2, 'chair', 'oak', 'smoked', 'plain'), p(3, 'bird', 'birch', 'varnish', 'carved'), p(4, 'board', 'cedar', 'bare', 'bark')], days: {}, folk: { mira: { glad: 3, met: 3, back: true, has: 'box' } }, asks: [{ g: 'mira', form: 'spoon', text: 0, likes: ['quiet', 'warm'] }], designs: { 'warm:spoon': 1, 'dark:chair': 2 }, voices: { warm: 9 } });
      if (what === 'at the fair' || what === 'a price') { a.goToFair('winter', [1, 2, 3, 4]); a.fair.press('start'); if (what === 'a price') { a.fair.day.shown = a.fair.day.table[0]; a.fair.line = 'I like it. I do like it.'; a.fair.phase = 'like'; a.fair.draw(); } return; }
      if (what === 'terms') ui.trade.offer = 2; ui.open('trade'); ui.tab.trade = { terms: 'orders', turn: 'bench', 'great orders': 'great', exhibitions: 'great' }[what] ?? what; ui.rerender(); return;
    }
    if (window.__timberValley.fair) window.__timberValley.fair.close();
    if (panel === 'tools') { const a = window.__timberValley; ui.close(true); a.game.state.playTime = 3600; ui.refreshHud(); a.game.state.lately = [{ k: 'New plans', t: 'Carving Studio', go: ['build', 'craft'] }, { k: 'New species', t: 'Scots Pine', go: ['journal', 'species'] }]; return; }
    if (panel === 'bigcard') { const a = window.__timberValley, { GoalCard } = await import('/src/ui/goalCard.js'), { CHAPTER_BY_ID } = await import('/src/data/chapters.js'), c = CHAPTER_BY_ID[tab]; ui.close(true); ui.hideContext(); a.exitMode(); ui.big?.close(false); ui.big = new GoalCard(ui, { id: c.id, title: c.title, line: c.card, first: tab === 'start', at: a.game.terrain.pois.old_cabin, pic: c.pic, go: 'Show me' }); return; }
    window.__timberValley.ui.big?.close(false);
    if (panel === 'chapter' || panel === 'ways') {
      const a = window.__timberValley, s = a.game.state; ui.close(true); ui.hideContext(); a.settings.showGoals = true; const { CHAPTERS } = await import('/src/data/chapters.js'); s.goalsDone = {}; s.focus = null;
      for (const c of CHAPTERS.slice(0, panel === 'ways' ? 3 : 1)) for (const id of Object.keys(c.steps)) s.goalsDone[id] = 1; if (panel === 'chapter') s.goalsDone.g_cabin_ruin = s.goalsDone.g_axe = 1; ui.refreshGoal(); ui.goal.classList.toggle('open', tab === null);
      if (tab === 'journal') { ui.tab.journal = 'goals'; ui.open('journal'); } return;
    }
    if (panel === 'rings') { const { RINGS } = await import('/src/data/rings.js'); ui.close(true); window.__timberValley.game.state.rings = Object.fromEntries(RINGS.map((r, i) => [r.id, i + 1])); ui.ringAt = 14; ui.tab.journal = 'goals'; ui.open('journal'); document.querySelector('.trunk').scrollIntoView({ block: 'center' }); return; }
    if (panel === 'supper') { // the table by Ember's cabin, whoever sits there
      const a = window.__timberValley, s = a.game.state, i = ['somebody is on the way', 'a table in the grass', 'the host speaks', 'the guest speaks', 'in the second cup', 'the table afterwards'].indexOf(tab), c = a.game.terrain.pois.old_cabin; ui.close(true); ui.hideContext(); a.exitMode();
      s.supper = { at: [c.x + 3, c.z + 3], told: 1, ...(i === 5 ? { day: 1 } : {}) }; s.folk.who.raskin ??= { day: 0, b: 0, n: 1, g: 0, spots: {} };
      ui.showContext('supper', { step: Math.max(0, i - 1) % 4 });
      if (i === 1) { const p = document.querySelector('.ctx .ctx-say'); p.textContent = 'Three bowls, and three places. One of them is empty.'; p.insertAdjacentHTML('afterend', '<div class="ctx-actions"><button class="pill go" data-ctx="supper" data-to="1">Sit down</button></div>'); }
      return;
    }
    if (panel === 'wish') { const a = window.__timberValley; ui.close(true); a.settings.showGoals = true; while (a.game.currentGoal()) a.game.state.goalsDone[a.game.currentGoal().id] = 1; ui.refreshGoal(); document.querySelector('.goal').classList.add('open'); return; }
    if (panel === 'frame') {
      const a = window.__timberValley; ui.close(true);
      a.game.state.known.m_floor = a.game.state.known.m_wall = a.game.state.known.m_roof = a.game.state.known.m_door = a.game.state.known.m_window = a.game.state.known.m_rail = a.game.state.known.m_stairs = true;
      a.startHouse(ui.planBy('cottage'), 'silverwood'); a.markHouse(); return;
    }
    if (panel === 'newer') {
      const a = window.__timberValley, s = a.game.state; ui.close(true);
      s.cat = { coat: 'calico', day: 2, name: null }; s.commissions.by = { isa: 3, tobben: 6, maren: 3 };
      Object.assign(s.inventory, { pea_soup: 1, baked_potatoes: 1, rhubarb_crumble: 1, roast_squash: 1 });
      const fish = { id: 'pike', name: 'Pike', desc: 'Long, patient and full of opinions. It looks at you for a while before it goes.' }, bed = { id: 1, type: 'garden_bed', x: 30, z: 30, rot: 0, mat: 'silverwood', grade: 2, day: 0 }, line = 'The last crossing of the day is mine, and nobody is ever in a hurry on it.';
      s.fishing.kinds.pike = [3, 88]; s.inventory.kantele = 1; for (const w of ['robin', 'deer', 'hedgehog', 'heron']) s.inventory[`w_${w}`] = 1; s.gifts.maren = ['swan', 'fox', 'hare'];
      ({
        'cat': () => ui.showContext('cat', { line: 'It looks at you as if you were the one who had moved in.' }),
        'naming the cat': () => ui.showContext('cat', { line: '' }, { naming: true }),
        'water': () => { let at = null; const t = a.game.terrain; for (let i = 0; i < t.tiles.length && !at; i++) if (t.tiles[i] === 2) at = [i % t.W, Math.floor(i / t.W)]; ui.showContext('water', at); },
        'waiting for a bite': () => ui.showContext('fishing', { phase: 'wait', water: 'lake' }),
        'a bite': () => ui.showContext('fishing', { phase: 'bite', water: 'lake' }),
        'a catch': () => ui.showContext('fishing', { phase: 'show', water: 'lake', catch: { fish, cm: 88, first: true } }),
        'a letter': () => ui.showContext('fishing', { phase: 'show', water: 'lake', catch: { letter: 1 } }),
        'an empty bed': () => ui.showContext('building', bed),
        'what to sow': () => ui.showContext('building', bed, { sow: true }),
        'a ripe bed': () => ui.showContext('building', { ...bed, crop: 'potatoes', grown: 600 }),
        'a sawmill': () => ui.showContext('building', { ...bed, type: 'sawmill' }),
        'something to offer': () => ui.showContext('person', { patron: 'maren', line, v: { patron: 'maren', state: 'sit', evening: true } }, { offer: true }),
        'letters': () => { s.folk.offer = ['tobben', 'raskin', 'solve']; s.folk.next = null; ui.open('letters'); },
        'about a building': () => { ui.open('build', 'sawmill'); },
        'about one further on': () => { ui.open('build', 'notice_board'); },
        'whom you asked': () => { s.folk.offer = ['tobben']; s.folk.next = 'tobben'; ui.open('letters'); s.folk.next = null; s.folk.offer = []; },
        'a question': () => ui.showContext('person', { patron: 'halvard', line: 'Tobben and I have some timber over, and we have come as far as this: it is to stand by the water. No further.', v: { patron: 'halvard', state: 'home' }, q: { ways: [{ say: 'A smokehouse, for the nets that come up empty' }, { say: 'A long bench for everybody' }, { say: 'A fire on the shore' }] } }),
        'an answer': () => ui.showContext('person', { patron: 'halvard', line, v: { patron: 'halvard', state: 'home' }, said: { at: [30, 30] } }),
        'brambles': () => { const game = window.__timberValley.game; s.old ??= { at: {}, x: 9, z: 9, pile: 0, fire: null, fires: 0 }; game.terrain.yard ??= Object.fromEntries(['bench', 'rack', 'saw', 'house', 'fire'].map((k, i) => [k, { x: 6 + i * 4, z: 9 }])); s.old.at = {}; ui.showContext('old', 'house'); },
        'a ruin': () => { s.old.at = { bench: 1 }; ui.showContext('old', 'bench'); },
        'what it gave': () => { ui.showContext('old', 'saw', { told: { title: 'Down', told: 'Nobody stops there.', gives: { pine_plank: 4, oak_log: 2 } } }); },
        'old stones': () => { s.old.at = { house: 2 }; s.known.cabin = true; ui.showContext('old', 'house'); },
        'the pile': () => { s.old.pile = 6; s.old.fire = null; s.time.t = 0.78; ui.showContext('old', 'fire'); },
        'the fire': () => { s.old.fire = { night: s.time.day, n: 4 }; ui.showContext('old', 'fire'); s.old.pile = 0; s.old.fire = null; s.time.t = 0.4; },
        'the timber stack': () => { for (const sp of ['pine', 'birch', 'oak', 'cedar']) for (const k of ['log', 'plank']) s.inventory[`${sp}_${k}`] = 30; ui.showContext('touch', { id: 'home', stack: true, says: 'your timber stack', opts: {} }); },
        'the bag, at home': () => { ui.tab.bag = 'timber'; ui.open('bag'); ui.tab.bag = 'all'; },
        'a leg for the horse': () => { s.horse = null; s.poi.workshop_ruin = 1; ui.showContext('poi', 'workshop_ruin'); },
        'the horse': () => ui.showContext('touch', { id: 'home', horse: true, says: 'the wooden horse', opts: { sp: 'silverwood' } }),
        'a notch': () => { s.poi.old_cabin = 1; s.mend = { x: 1, z: 1, roof: { w: 0, day: 0 }, door: { w: 0, day: 0 }, lit: 1, hearth: { w: 0, day: 0 } }; ui.showContext('poi', 'old_cabin'); },
        'something that stands there': () => ui.showContext('touch', { id: 'solve', mark: 'signpost', day: 3, said: '“You are nearly there”', says: 'a sign says “You are nearly there”', opts: { words: 'You are nearly there' } }),
        'today': () => ui.showContext('today', { t: { key: 'x', says: 'Somebody has walked here in the night' }, r: { done: true, line: 'The tracks stop at a tin box under a stone. In it: three buttons, a blue feather and a note. “For whoever looks. Put something in for the next one.” You put in a pine cone.' } }),
        'logs in the grass': () => { s.yards.timber ??= { b: s.buildings[0]?.id ?? 1, n: 9, step: 2, day: 1, ways: [], on: 0, out: true, name: null, line: null }; Object.assign(s.yards.timber, { ways: [], out: true }); ui.showContext('yard', { yard: 'timber', ask: true, says: 'logs lying in the wet grass', line: 'They were laid down for a moment. The grass is growing over them.' }); },
        'a place of its own': () => { Object.assign(s.yards.timber, { step: 3, ways: [0, 1], out: false, name: 'Tobben’s Landing', line: 'The first logs Tobben carried over were put down here.' }); ui.showContext('yard', { yard: 'timber', sign: true, says: 'a sign' }); },
        'naming the place': () => ui.showContext('yard', { yard: 'timber', sign: true, says: 'a sign' }, { naming: true }),
        'take one': () => ui.showContext('today', { t: { key: 'x', says: 'A table with a sign' }, r: { line: '“Take one. Leave a good word.”', ways: [{ say: 'The jar of varnish' }, { say: 'The bag of seeds' }, { say: 'The ball of cord' }] } }),
        'a note': () => ui.showContext('note', { t: { says: 'you wrote: “Take what you like”' }, r: { line: 'On the paper it says: “I took the good feeling. Here is something for it.”', gift: { resin: 3 } } }),
        'a spring': () => { const a = window.__timberValley, s2 = a.game.state, at = a.game.terrain.start; s2.brook = { spring: (at.z + 2) * a.game.terrain.W + at.x + 3, day: 0, links: [], bells: {}, sent: 0, away: 0, met: false }; ui.showContext('brook', { i: s2.brook.spring }); },
        'the brook': () => { const a = window.__timberValley, b = a.game.state.brook, i = b.spring; b.links = [[i, i + 1, 0], [i + 1, i + 2, 0], [i + 2, i + 3, 0]]; b.bells = { [i + 1]: 2 }; b.away = 3; b.met = true; a.game.emit('brook', {}); ui.showContext('brook', { i }); },
        'leading the water': () => { const a = window.__timberValley; a.startLeading(); a.past = [{}]; a.renderDigBar(); },
        'tunes': () => {
          const a = window.__timberValley, s = a.game.state; a.startChimes();
          for (const [id, n] of [['isa', 4], ['solve', 9]]) s.hums[id] = { notes: Array.from({ length: n }, (_, k) => [k ? 1 : 0, k % 8]), src: [], from: null, day: 1, heard: true, said: true };
          a.renderChimeBar(); document.querySelector('[data-m=tunes]').click();
        },
        'chimes': () => { const a = window.__timberValley; a.startChimes(); },
        'a little wheel': () => { const a = window.__timberValley, g = a.game, s = g.state, w = { id: s.nextId++, type: 'little_wheel', x: 3, z: 3, rot: 0, mat: 'pine', day: 0 }, b = { id: s.nextId++, type: 'cog', x: 3, z: 2, rot: 0, mat: 'pine', day: 0 }; const old = g.machine; g.machine = { wheels: [w], cogs: [b], things: [{ b: { type: 'wicker_goose' }, by: w, speed: 1 }], speed: new Map([[w.id, 1], [b.id, -1]]) }; ui.showContext('building', w); g.machine = old; },
        'a lathe': () => { const a = window.__timberValley, s = a.game.state, b = { id: s.nextId++, type: 'lathe', x: 3, z: 3, rot: 0, mat: 'pine', day: 0 }; for (const k of ['pine', 'birch', 'oak', 'cedar', 'spruce']) s.inventory[`${k}_log`] = 3; a.startLathe(b); },
        'on the lathe': () => { const a = window.__timberValley; if (!a.lathe) a.startLathe({ type: 'lathe', x: 3, z: 3, rot: 0 }); a.latheDo('wood', 'birch'); a.lathe.piece.r = [9, 8, 7, 6, 5, 4, 4, 5, 6, 7, 8, 8, 7, 6, 6, 7]; a.lathe.piece.off = 30; a.updateLathe(0.02); a.latheReady(); },
        'for whom': () => { const a = window.__timberValley; if (!a.lathe) { a.startLathe({ type: 'lathe', x: 3, z: 3, rot: 0 }); a.latheDo('wood', 'birch'); a.lathe.piece.off = 30; } a.latheDo('ready'); a.updateLathe(0.02); },
        'between two': () => { const a = window.__timberValley, parts = ['8998754445678876', '767899aaaa998765', '9876544333334455', '5569988776655443'].map((p, i) => ({ w: ['birch', 'cherry', 'oak', 'maple'][i], p, by: i % 2 ? 'they' : 'you' })); a.stopLathe(); a.ui.showContext('touch', { pair: { parts, day: 1, first: 1, at: 'home', as: null, seen: false }, says: 'something', x: 3, z: 3, kind: 'solid' }); },
        'the dye pot': () => { const a = window.__timberValley, s = a.game.state; for (const k of ['bark', 'resin', 'blueberry', 'juniper', 'branch', 'birch_seed']) s.inventory[k] = 3; a.startPot({ type: 'dye_pot', x: 3, z: 3, rot: 0 }); a.potDo('put', 'blueberry'); a.pot.pot.turns = 3; a.ui.showContext('pot', a.pot); a.updatePot(0.02); },
        'with the brush': () => { const a = window.__timberValley, p = a.game.state.paint; a.stopPot(); p.pots = ['#93352a', '#85a3b2', '#e2a02c', '#4f7a4b', '#f6f1e4', '#3b3d44'].map((c) => ({ c, of: ['bark'] })); a.startPainting('#93352a'); a.renderPaintBar('Tobben: “I went to work, and when I came back I walked past my own house. Twice. It is beautiful.”'); },
        'on the stage': () => { const a = window.__timberValley, s = a.game.state; a.exitMode(); s.stats.felled = { pine: 40 }; s.stats.planted = 9; s.folk.play = { n: 0, day: 1, seen: [], end: null, up: true, on: ['trees', 'night'] }; a.openStage({ x: 3, z: 3 }); a.stageDo('begin'); a.puppets.want = a.puppets.scene.x; for (let i = 0; i < 40; i++) a.updateStage(0.03); },
        'the last line': () => { const a = window.__timberValley, s = a.game.state; s.folk.play ??= { n: 0, day: 1, seen: [], end: null, up: true, on: ['trees', 'night'] }; if (!a.puppets) a.openStage({ x: 3, z: 3 }); a.puppets.i = a.puppets.list.length - 1; a.stageDo('next'); for (let i = 0; i < 9; i++) a.updateStage(0.03); },
        'somebody has been here': () => { const a = window.__timberValley, s = a.game.state; a.stopStage(); s.folk.trace = { id: 'picnic', by: 'halvard', day: s.time.day, seen: true, heard: ['isa', 'solve', 'tobben'], done: false, had: ['picnic'], n: 1 }; ui.showContext('trace', { q: s.folk.trace }); },
        'was it you': () => { const a = window.__timberValley, s = a.game.state; s.folk.trace = { id: 'picnic', by: 'halvard', day: s.time.day, seen: true, heard: [], done: false, had: ['picnic'], n: 1 }; s.folk.who.isa ??= { day: 0, b: 0, n: 1, g: 0, spots: {} }; ui.showContext('person', { patron: 'isa', line: 'Walk slowly and they never mind you.', v: { patron: 'isa', talk: 5, x: 0, z: 0 } }); },
        'on the sail': () => { const a = window.__timberValley, b = a.game.state.brook, i = b.spring; b.letters = 1; b.mail = { k: 0, day: 1, mine: [[1, i + 1, 2], [1, i + 2, 5], [1, i + 3, 7]], theirs: [[1, i + 1, 2], [1, i + 2, 5], [1, i + 3, 5]], quiet: false, read: false, was: null, sent: false }; ui.showContext('brook', { i }); },
        'a question on the sail': () => { const b = window.__timberValley.game.state.brook; b.letters = 7; b.mail.k = 6; ui.showContext('brook', { i: b.spring }); },
        'an answer to it': () => { window.__timberValley.mailDo('say', 'tell'); },
        'the green door': () => (s.folk.door = { day: 1, n: 1, last: 1, out: null, had: [], more: 0, open: null, call: 0, called: 1, mine: false }) && ui.showContext('door', { t: { key: 'door' }, r: { line: 'On the step lies a note, and something beside it.', note: '“Thank you. I have built a very small fire, and told it about you.”', gift: { resin: 3 } }, step: null }),
        'a story': () => ui.showContext('person', { patron: 'raskin', tale: 'arc', v: { patron: 'raskin', state: 'home' }, line: 'It was a thrush. A very old one. It must have learned the tune from somebody who used to whistle on the way home, and never got further than the gate. There has been nobody here to finish it for a great many years. I think we both know who.', q: { ways: [{ say: 'Put two of them side by side' }, { say: 'Let them live by the water' }] } }),
        'a tree you do not know': () => { const a = window.__timberValley, s = a.game.state; ui.showContext('tree', s.trees.find((t) => t.sp === 'silverwood' && t.stage === 3)); },
        'a tree up close': () => { const a = window.__timberValley, s = a.game.state, t = s.trees.find((q) => q.sp === 'cedar' && q.stage === 3); t.near = true; ui.showContext('tree', t, { near: true }); },
        'a tree you know': () => { const a = window.__timberValley, s = a.game.state; for (const k of ['pine', 'birch', 'oak', 'cedar']) s.stats.felled[k] = 9; s.inventory.bow_saw = 1; ui.showContext('tree', s.trees.find((t) => t.sp === 'cedar' && t.stage === 3 && !t.kept)); },
        'what a tree gave': () => ui.harvest.sum({ pine_log: 14, branch: 6, bark: 7, resin: 2, pine_seed: 4, pine_figured: 1 }, '5 trees felled, 2 still marked'),
        'something new': () => { ui.harvest.end(); ui.hideContext(); ui.finds.show(ui.finds.sample('resin')); },
        'a rare find': () => { ui.finds.close(); ui.finds.line = []; ui.finds.show(ui.finds.sample('oak_figured')); },
        'marking': () => { const a = window.__timberValley; ui.finds.close(); a.startMarking(); a.counted(3); a.exitMode; },
        'a tale': () => ui.showContext('person', { patron: 'tobben', tale: true, v: { patron: 'tobben', state: 'home' }, line: 'I heard this at the kiln, at three in the morning, so it is as true as anything. They say that you did not fell 63 trees at all. You asked them, politely, and they lay down.', q: { ways: [{ say: 'That is exactly how it was' }, { say: 'It was not quite like that' }, { say: 'Say nothing, and smile' }] } }),
        'something large': () => ui.showContext('large', { t: { work: 'mill', says: 'the mill' }, part: { title: 'The sails of the mill', hint: 'Four of them. Everybody has wet a finger and is holding it up in the air.' } }),
        'its colour': () => ui.showContext('large', { t: { work: 'mill', says: 'the mill' }, part: { title: 'What is the mill to do?', hint: 'It does not have to do anything. But there is an axle sticking out at the bottom.', pick: [{ say: 'Drive a row of ducks' }, { say: 'Play a tune' }, { say: 'Nothing at all' }] } }),
        'up in it': () => ui.showContext('large', { t: { work: 'balloon', says: 'the balloon' }, up: true, line: 'One can see everything from up here. The path that you wore. The roofs. Somebody down there is waving with a tablecloth.' }),
        'in use': () => ui.showContext('use', { r: { who: 'isa', says: 'what you picked, hung up to dry', line: 'Do you see how they kept their colour? Put your nose there. That is the day you picked them.' } }),
        'dancing': () => { a.game.folk.party = 'on'; ui.showContext('person', { patron: 'maren', line, v: { patron: 'maren', state: 'dance' } }); a.game.folk.party = null; },
        'playing': () => ui.showContext('playing', { pluck() {}, toggle() {} }),
        'a call across the water': () => ui.showContext('person', { patron: 'tobben', line: 'Hello over there! I have two good hands, and nobody to lend them to! If only one could get across!' }),
        'over the bridge': () => { s.across.over = 1; s.across.job = null; ui.showContext('person', { patron: 'tobben', line: 'Both feet dry! I have two good hands. What do you need most?', v: { patron: 'tobben', across: true, state: 'home' } }); },
        'something else to do': () => { s.across.over = 1; s.across.job = 'gather'; ui.showContext('person', { patron: 'tobben', line: 'Of course. What shall it be?', jobs: true, v: { patron: 'tobben', across: true, state: 'home' } }); },
        'a pot over the fire': () => { s.across.over = 1; s.across.job = 'fell'; s.across.bowl = 0; s.across.pot = { at: [0, 0], b: -1, mid: [0, 0] }; ui.showContext('person', { patron: 'tobben', line: 'Fish today. Yesterday was also fish. I am working on it.', v: { patron: 'tobben', across: true, state: 'sit' } }); delete s.across.pot; },
        'asking over': () => ui.showContext('person', { patron: 'maren', line, v: { patron: 'maren', state: 'look' } }),
        'two by the fire': () => ui.showContext('person', { patron: 'maren', line, answer: { patron: 'tobben', line }, v: { patron: 'maren', state: 'sit', evening: true } }),
      })[tab]();
      return;
    }
    if (panel === 'stone') { ui.close(true); ui.showContext('stone', { p: 'vale', x: 30, z: 30, line: 2, name: 'A Forest With Quite A Long Name', look: {} }); return; }
    if (panel === 'setout') { ui.close(true); Object.assign(ui.game.state.inventory, { carved_owl: 1, wreath_spring: 1, anemone: 3, mw_amber_fox: 1 }); ui.showContext('module', { m: 'f_table', x: 30, z: 30, lv: 0, mat: 'oak', y: 0, dir: 0, on: 'silver_chime' }, { choose: true }); return; }
    if (panel === 'dock') { ui.close(true); ui.showContext('building', { type: 'dock', day: 0 }); return; }
    ui.moreCraft = true; ui.open(panel); // the fold is open, so that all of it is looked at
    if (tab) { ui.tab[panel] = tab; ui.rerender(); }
  }, [panel, tab]);
  // Wait for the panel to finish sliding in, however slow the machine is:
  // text measured half-way through a fade is judged wrongly or skipped.
  await page.evaluate(async () => {
    const frame = () => new Promise((r) => requestAnimationFrame(r));
    await frame(); await frame();
    for (;;) {
      const live = document.getAnimations().filter((a) => a.playState === 'running' && a.effect.getComputedTiming().iterations !== Infinity && a.effect.target?.closest('.sheet, .scrim, .dock, .goal, .ctx, .g-card, .cam-ctrl, .toasts'));
      if (!live.length) return;
      // Look again each second: a glow that ends can become a pulse that never does (.goal.lands, .goal.nudge), and is then not waited for.
      await Promise.race([Promise.allSettled(live.map((a) => a.finished)), new Promise((r) => setTimeout(r, 1000))]);
    }
  });
  const r = await inspect();
  // Rows that all say the same thing tell nothing: gather them in one.
  const same = await page.evaluate(() => { const n = {}; for (const e of document.querySelectorAll('.sheet .jentry')) { const t = e.textContent.replace(/\s+/g, ' ').trim(); if (t) n[t] = (n[t] ?? 0) + 1; } return Object.entries(n).filter(([, k]) => k > 2).map(([t, k]) => `${k} rows say the same: “${t.slice(0, 50)}”`); });
  r.spills.push(...same);
  if (panel && !/fair|price/.test(panel) && !['bigcard', 'supper', 'card', 'stone', 'setout', 'dock', 'frame', 'wish', 'ways', 'tools', 'newer'].includes(panel) && !(panel === 'chapter' && tab !== 'journal') && r.sheet < 2) r.spills.push(`the panel itself was not measured (${r.sheet} of its texts read)`);
  const fresh = [...r.spills.map((x) => x.startsWith('the panel') ? x : `spills off screen: ${x}`), ...r.low.map((x) => `low contrast: ${x}`)].filter((x) => !seen.has(x));
  fresh.forEach((x) => seen.add(x));
  failed ||= r.spills.length > 0 || r.low.length > 0;
  console.log(`${r.spills.length || r.low.length ? 'FAIL' : 'ok  '} ${name.padEnd(22)} ${String(r.checked).padStart(3)} texts checked, ${r.onWorld} on the world, ${r.inactive} greyed out`);
  for (const x of fresh) console.log(`       ${x}`);
}

// Reduced motion.
const motion = await page.evaluate(async () => {
  const a = window.__timberValley, w = a.world, g = a.game;
  a.ui.close(true);
  a.settings.reducedMotion = true; a.applySettings();
  const tree = g.state.trees.find((t) => !t.felled) ?? g.state.trees[0];
  w.nudgeV = null;
  g.emit('strike', { tree, clean: true, tool: { motion: 'axe', sound: 'steel' } });
  const shake = !!w.nudgeV;
  w.rotate(1);
  await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  const cut = Math.abs(w.azimuth - w.azimuthTarget) < 1e-6;
  return { shake, cut, bodyClass: document.body.classList.contains('reduced') };
});
const motionOk = !motion.shake && motion.cut && motion.bodyClass;
failed ||= !motionOk;
console.log(`${motionOk ? 'ok  ' : 'FAIL'} reduced motion         strike shake: ${motion.shake ? 'yes' : 'none'}, camera turn: ${motion.cut ? 'one cut' : 'sweeps'}`);

// Keyboard and screen reader.
const reach = await page.evaluate(async () => {
  const a = window.__timberValley, ui = a.ui, g = a.game, out = {};
  const frame = () => new Promise((r) => requestAnimationFrame(r));
  a.exitMode(); ui.close(true);
  Object.assign(g.state.player, { x: g.terrain.start.x + 0.5, z: g.terrain.start.z + 0.5, lv: 0 });
  const opener = document.querySelector('.near-btn'); opener.focus(); opener.click();
  out['focus enters the panel'] = document.activeElement.closest('.sheet') === ui.sheet;
  ui.open('settings');
  const sw = ui.sheet.querySelector('[data-a="toggle"][data-id="showGoals"]'); sw.focus(); sw.click(); 
  out['focus survives a redraw'] = document.activeElement.dataset.id === 'showGoals' && document.activeElement !== sw;
  document.activeElement.click(); ui.close();
  opener.focus(); opener.click(); ui.close();
  out['focus returns when it closes'] = document.activeElement === opener;
  const trees = g.state.trees.length, felled = () => Object.values(g.state.stats.felled).reduce((x, y) => x + y, 0), before = felled();
  opener.click();
  const go = [...ui.sheet.querySelectorAll('[data-a="near"]')].find((b) => b.textContent === 'Look' && /pine|birch/i.test(b.getAttribute('aria-label') ?? b.closest('div').textContent));
  out['the list offers a tree to fell'] = !!go;
  go?.focus(); go?.click();
  out['the tree is described'] = /pine|birch/i.test(ui.live.textContent);
  out['Fell is under the finger'] = document.activeElement?.dataset.ctx === 'fell'; document.activeElement.click();
  // Walk and chop at speed: the game's own steps, without drawing.
  for (let i = 0; i < 4000 && felled() === before; i++) { a.game.update(0.05); a.updateMovement(0.05); a.updateChopping(0.05); if (i % 400 === 399) await frame(); }
  out['the tree is felled'] = felled() > before && trees > 0;
  // Building: Enter, or two taps in the same place.
  const s = g.state, canvas = a.world.renderer.domElement, built = () => s.buildings.length;
  a.ui.hideContext(); s.known.workbench = 1; Object.assign(s.inventory, { pine_log: 60 });
  let n = built(); a.startPlacement('workbench', 'pine');
  document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
  out['Enter builds'] = built() === n + 1 && a.mode === 'normal';
  n = built(); a.startPlacement('workbench', 'pine'); a.world.follow = false; a.world.targetGoal.set(a.placing.x + 0.5, 0, a.placing.z + 0.5); a.world.target.copy(a.world.targetGoal); a.world.updateCamera();
  const V = a.world.character.group.position.constructor, q = a.placing, at = a.world.project(new V(q.x + 0.5, g.heightAt(q.x + 0.5, q.z + 0.5), q.z + 0.5));
  a.tap(at.x, at.y); const one = built(); a.tap(at.x + 2, at.y);
  out['one tap moves, two taps build'] = one === n && built() === n + 1;
  a.exitMode();
  // Whoever orders something made walks to the bench and works there.
  const { enqueue } = await import('/src/systems/crafting.js');
  a.path = a.action = a.carry = null; a.stopChopping(); s.jobs = []; enqueue(g, 'wb_pine_plank', 3);
  const c = a.world.character, bench = () => s.buildings.filter((b) => b.type === 'workbench').some((b) => Math.max(Math.abs(b.x + 0.5 - s.player.x), Math.abs(b.z + 0.5 - s.player.z)) < 1.6);
  for (let i = 0; i < 400 && !c.work; i++) { a.updateMovement(0.05); a.updateLife(0.05); }
  out['the forester works at the bench'] = c.work === 'bench' && bench();
  // With a log rack beside the bench, the next log is fetched from it.
  const { place, canPlace } = await import('/src/systems/construction.js'), { nearestSpot } = await import('/src/systems/spots.js'), { neighboursOf } = await import('/src/systems/neighbours.js');
  const mine = s.buildings.filter((b) => b.type === 'workbench').sort((x, y) => Math.hypot(x.x - s.player.x, x.z - s.player.z) - Math.hypot(y.x - s.player.x, y.z - s.player.z))[0];
  const spot = nearestSpot((x, z) => canPlace(g, 'log_rack', x, z, 0).ok && !(Math.floor(s.player.x) === x && Math.floor(s.player.z) === z) && neighboursOf(s, { type: 'log_rack', x, z, rot: 0 }).some((q) => q.other === mine), mine.x, mine.z, [0], 4);
  const rack = place(g, 'log_rack', spot.x, spot.z, 0, 'pine').building; s.jobs[0].left = s.jobs[0].total = 500;
  let fetched = false; for (let i = 0; i < 600 && !(fetched && c.work); i++) { a.updateMovement(0.05); a.updateLife(0.05); fetched ||= !!a.carry; }
  out['they fetch the next log from the rack, and go back to work'] = fetched && c.work === 'bench' && !a.carry;
  s.jobs[0].left = 20;
  // Moving: taken up, turned, and set down, or put back as it was.
  a.startMoving(rack); a.exitMode(); const same = a.world.buildings.items.get(rack.id).group.visible;
  a.startMoving(rack); a.placeRotate(); a.confirmPlace();
  out['a building can be moved, and a move called off'] = same && rack.rot === 1 && s.stats.moved === 1 && a.mode === 'normal' && a.world.buildings.items.get(rack.id).group.visible;
  a.ui.hideContext();
  // Leaving does not hold the work up.
  a.walkTo(Math.floor(s.player.x) + 4, Math.floor(s.player.z)); a.updateLife(0.05);
  for (let i = 0; i < 2000 && s.jobs.length; i++) g.update(0.05);
  a.updateLife(0.05);
  out['work goes on without them'] = !c.work && !s.jobs.length;
  // Small things stay small. (Nothing left over from the views above; a long title in large letters may take two lines.)
  s.folk.today = null; s.folk.trace = null; delete s.folk.who.isa; ui.refreshGoal();
  a.path = null; const known = s.trees.find((t) => t.sp === 'pine' && t.stage === 3 && !t.stump); s.stats.felled.pine = s.stats.felled.birch = 9; let card = { width: 0, height: 0 };
  // In a wide typeface too: phones have their own.
  const wide = document.createElement('style'); wide.textContent = '.ctx-t { font-family: "DejaVu Serif", Georgia, serif !important; } .ctx-s { font-family: "DejaVu Sans", Verdana, sans-serif !important; }'; document.head.append(wide);
  // The largest there is, whatever there is to say about it: not the one that happens to stand first.
  for (const t of s.trees.filter((q) => ['pine', 'birch'].includes(q.sp) && q.stage >= 3 && !q.stump)) for (const near of [undefined, true]) { const was = [t.near, t.kept]; t.near = near; t.kept = undefined; ui.showContext('tree', t); const r = ui.ctx.getBoundingClientRect(); if (r.height > card.height) card = r; [t.near, t.kept] = was; }
  wide.remove(); known.near = known.kept = undefined; ui.showContext('tree', known); ui.goal.classList.remove('open', 'hidden');
  const goal = ui.goal.getBoundingClientRect();

  { // In the thick of the woods one can still see oneself.
    const { hides } = await import('/src/core/yard.js'), s = g.state, w = a.world, was = [s.player.x, s.player.z, w.follow], trees = s.trees.filter((t) => !t.stump), least = (q) => hides(trees, q, w.azimuth);
    let deep = null, bare = null; for (let x = 6; x < g.terrain.W - 6; x++) for (let z = 6; z < g.terrain.H - 6; z++) if (g.walkable(x, z)) { const q = { x: x + 0.5, z: z + 0.5 }, h = least(q); if (h > (deep?.h ?? 1.5)) deep = { ...q, h }; if (h === 0) bare ??= q; }
    const open = async (q) => { Object.assign(s.player, q ? { x: q.x, z: q.z } : {}); w.follow = true; w.hidden = 0; for (let i = 0; i < 24; i++) { w.seen(s.player); await new Promise((ok) => setTimeout(ok, 60)); } return w.opened; };
    out['the woods open where they hide the forester, and only there'] = !!deep && !!bare && await open(deep) > 0.9 && await open(bare) < 0.1; [s.player.x, s.player.z, w.follow] = was;
  }
  { // A house comes together from its pieces, and is itself again afterwards; with reduced motion it is just there.
    const { Raising } = await import('/src/world/raising.js'), { buildModel } = await import('/src/world/buildingModels.js'), kit = buildModel('cabin', 'pine', 0, {}), own = []; kit.group.traverse((o) => { if (o.isMesh) own.push([o, o.geometry]); });
    const r = new Raising(kit.group), began = own.some(([o, q]) => o.geometry !== q); let landed = 0, n = 0; while (!r.over && n++ < 400) landed += r.step(1 / 30);
    out['a house is put together piece by piece, and is itself again when it stands'] = began && r.pieces.length > 20 && landed === r.pieces.length && n / 30 < 5 && own.every(([o, q]) => o.geometry === q && o.visible);
  }
  { // What stands already stays put when something is added, and a talk or a tap can never leave a house half made.
    const { Raising, standing } = await import('/src/world/raising.js'), { buildModel } = await import('/src/world/buildingModels.js'), two = [buildModel('cabin', 'pine', 0, {}).group, buildModel('cabin', 'pine', 0, {}).group], same = new Raising(two[1], { was: standing(two[0]) });
    const m = window.__timberValley.world.modules, before = m.meshes.length; m.rebuild(true, false); const quiet = !m.raising; m.rebuild();
    out['what stands already stays put when something is added'] = same.over && same.pieces.length === 0 && same.old > 20 && quiet && m.meshes.length === before;
  }
  { // What a tree gives can be asked for wherever it is needed, and is put out again by a tap. The tree one fells is never see-through.
    const a = window.__timberValley, w = a.world, s = a.game.state, { uniforms } = await import('/src/world/materials.js'), wait = (n) => new Promise((r) => setTimeout(r, n));
    a.showGiving('birch_veneer'); await wait(300); const lit = [...w.forest.lit], pill = document.querySelector('.lit-pill'), shown = !pill.classList.contains('hidden') && pill.offsetHeight >= 44; pill.click(); await wait(100);
    out['a tap on what is needed lights up the trees that give it'] = lit.length > 0 && lit.every((t) => t.sp === 'birch') && shown && !w.forest.lit.size && pill.classList.contains('hidden');
    const t = s.trees.find((q) => q.stage === 3 && !q.stump), was = w.atWork; w.atWork = t; w.makeWay(); out['the tree one is felling is never see-through'] = uniforms.uSolid.value.x === t.x + 0.5 && uniforms.uSolid.value.y === t.z + 0.5; w.atWork = was;
    const old = s.trees.find((q) => q.stage === 4 && !q.stump); out['every ancient tree is golden'] = !old || w.forest.geometryFor(old) !== w.forest.geometryFor({ ...old, stage: 3, golden: false });
  }
  { // Turned soil lies where one planted, and is gone after a while.
    const w = window.__timberValley.world, soil = w.soil; soil.list = []; for (let i = 0; i < 20; i++) soil.turn(i, 3); soil.turn(19, 3); soil.update(1); const many = soil.mesh.count, seen = soil.mesh.visible; for (let i = 0; i < 40; i++) soil.update(3); soil.update(0.1);
    out['turned soil lies where one planted, sixteen places at most, and is gone after a while'] = many === 16 && seen && !soil.mesh.visible && !soil.list.length;
  }
  { // The view leans in over the work and back again; with reduced motion it stays, and never while one looks around.
    const w = a.world, was = [w.follow, w.settings.reducedMotion, w.zoom], lean = (busy, n = 200) => { for (let i = 0; i < n; i++) w.updateLean(0.05, busy); return w.leaning; }, at = { near: 1.34 };
    w.follow = true; w.zoom = 0.7; w.settings.reducedMotion = false; const near = lean(at), back = lean(null); w.settings.reducedMotion = true; const still = lean(at); lean(null); w.settings.reducedMotion = false; w.follow = false; const away = lean(at); w.follow = true; w.zoom = 2; const own = lean(at); lean(null);
    out['the view leans in over the work, and never with reduced motion or closer than chosen'] = near > 1.5 && back === 1 && still === 1 && away === 1 && own === 1; [w.follow, w.settings.reducedMotion, w.zoom] = was;
  }
  { // Ember’s cabin: both ways can be seen whole and pressed, whichever way the phone is held.
    const s = g.state, was = [s.poi.old_cabin, s.mend]; let fits = true;
    for (const mend of [null, { x: 1, z: 1, roof: { w: 0, day: 0 } }, { x: 1, z: 1, roof: { w: 0, day: 0 }, door: { w: 0, day: 0 }, lit: 0 }]) {
      s.poi.old_cabin = { day: 0 }; s.mend = mend; ui.showContext('poi', 'old_cabin'); const c = ui.ctx, w = [...c.querySelectorAll('.mendway')];
      fits &&= w.length === (mend?.roof && !mend.door ? 1 : 2) && c.scrollHeight <= c.clientHeight + 1 && c.scrollWidth <= c.clientWidth + 1 && w.every((b) => b.getBoundingClientRect().height >= 44 && b.getAttribute('aria-disabled'));
    }
    ui.hideContext(); [s.poi.old_cabin, s.mend] = was; if (!was[0]) delete s.poi.old_cabin; out['both ways to mend the cabin are seen whole'] = fits;
  }
  { // Told apart by their outline alone: each kind drawn as a shadow on squares, and no two kinds too much alike.
    const { treeGeometry } = await import('/src/world/treeModels.js'), N = 28, shadow = (sp, v) => {
      const p = treeGeometry(sp, v, 3).attributes.position, c = Object.assign(document.createElement('canvas'), { width: N, height: N }), x = c.getContext('2d', { willReadFrequently: true });
      for (let i = 0; i < p.count; i += 3) { x.beginPath(); for (let j = i; j < i + 3; j++) x.lineTo((p.getX(j) / 4.2 + 0.5) * N, (1 - p.getY(j) / 4.2) * N); x.fill(); }
      return [...x.getImageData(0, 0, N, N).data].filter((_, i) => i % 4 === 3).map((a) => a > 127);
    }, like = (a, b) => a.reduce((n, q, i) => n + (q && b[i]), 0) / a.reduce((n, q, i) => n + (q || b[i]), 0);
    const kinds = ['pine', 'oak', 'birch', 'cedar'], all = Object.fromEntries(kinds.map((k) => [k, [0, 1, 2].map((v) => shadow(k, v))])), pairs = [];
    kinds.forEach((a, i) => kinds.slice(i + 1).forEach((b) => pairs.push([`${a} and ${b}`, all[a].reduce((n, p) => n + all[b].reduce((m, q) => m + like(p, q), 0), 0) / 9])));
    const most = pairs.sort((a, b) => b[1] - a[1])[0]; out[`the kinds differ in outline (most alike: ${most[0]}, ${Math.round(most[1] * 100)} %)`] = most[1] < 0.5;
  }
  { // Tobben and the neighbours fell trees too, also the one you are looking at.
    const t = s.trees.find((q) => q.sp === 'pine' && q.stage >= 3 && !q.stump), was = t.stump; a.select(t); ui.showContext('tree', t); ui.tick(); const there = !!ui.ctx; t.stump = 150; ui.tick(); out['a card goes when somebody else has felled its tree'] = there && !ui.ctx; if (was === undefined) delete t.stump; else t.stump = was;
  }
  out[`a tree's card is slim (${Math.round(card.width)} × ${Math.round(card.height)})`] = card.height <= 76 && card.width <= 351;
  out[`the goal is a small tag (${Math.round(goal.width)} × ${Math.round(goal.height)}): ${ui.goal.querySelector(".goal-t").textContent}`] = goal.height <= 44 && goal.width <= 300;
  { // A new ring is shown on the label for a moment, the way the game does it: seen on a plain label too, and the label must not jump.
    const g = ui.goal, pic = g.querySelector('.goal-pic'), { RINGS } = await import('/src/data/rings.js'); s.rings = Object.fromEntries(RINGS.slice(0, 3).map((r, i) => [r.id, i + 1]));
    clearTimeout(ui.ringing); ui.ringing = null; pic.classList.remove('ring'); ui.close(true); ui.hideContext(); ui.big?.close(false); ui.refreshGoal(); g.classList.remove('open'); const plain = !g.classList.contains('chapter'), before = [g.offsetWidth, g.offsetHeight];
    ui.showRing(RINGS[2]); for (let i = 0; i < 60 && !pic.classList.contains('ring'); i++) await new Promise((r) => setTimeout(r, 200));
    const during = [g.offsetWidth, g.offsetHeight];
    out[`a new ring is seen on a plain label, which keeps its height (${before.join(' × ')} becomes ${during.join(' × ')}, the ring ${pic.offsetWidth})`] = plain && pic.offsetWidth >= 24 && Math.abs(during[1] - before[1]) <= 2 && during[1] <= 44;
  }
  return out;
});
for (const [what, ok] of Object.entries(reach)) { failed ||= !ok; console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`); }
if (errors.length) { failed = true; console.log('FAIL page errors:', errors); }

await browser.close();
server.close();
process.exit(failed ? 1 : 0);
