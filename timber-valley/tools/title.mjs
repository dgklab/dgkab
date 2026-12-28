// Goes through the title screen the way people do, in a real browser: a first
// visit, a second world, back and forth, a copy, a world from elsewhere, the
// same game in two windows, and the way in from the picture to the forester.
// `npm run title`.
import { startBrowser } from './test-browser.mjs';

const { server, browser } = await startBrowser();
const url = `http://localhost:${server.address().port}/`;
let failed = false;
const check = (what, ok, more = '') => { failed ||= !ok; console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}${more && !ok ? `: ${more}` : ''}`); };
const WAIT = +(process.env.WAIT ?? 90000);
const open = new Set(); // so that a failure can say how things stood
const stood = async () => { for (const p of open) if (!p.isClosed()) console.log('      then:', await p.evaluate(() => { const a = window.__timberValley; return JSON.stringify({ boot: document.querySelector('#boot')?.className, busy: a && { coming: a.coming?.t, moment: !!a.moment, ending: !!a.ending, hidden: document.hidden }, ui: document.querySelector('#ui')?.className, says: document.querySelector('.modal, .still, .banner')?.textContent.slice(0, 80) }); }).catch((e) => e.message)); };
const watch = (page) => { open.add(page); page.setDefaultTimeout(WAIT); page.setDefaultNavigationTimeout(90000); page.on('pageerror', (e) => check('no errors', false, e.message)); page.on('console', (m) => { if (m.type() === 'error') check('nothing in the error log', false, m.text().slice(0, 300)); }); };
const playing = async (page) => {
  await page.waitForFunction(() => window.__timberValley?.world && !document.querySelector('#boot'), null, { timeout: 90000 });
  await page.waitForFunction(() => !window.__timberValley.coming); // the way in
  const letter = page.locator('.modal.modal .post button'); if (await letter.count()) await letter.click(); // waits for whoever left before the first tree
};
const title = async (page) => { await page.waitForSelector('#boot .title-form [data-go]', { timeout: 90000 }); await page.waitForFunction(() => !document.querySelector('#loading'), null, { timeout: 90000 }); };
const name = (page) => page.evaluate(() => window.__timberValley.game.state.forestName);
// Out through the button in Settings, as a player would.
const out = async (page, to) => { await page.evaluate(() => { const a = window.__timberValley; a.world.renderer.setPixelRatio(0.2); a.ui.open('settings'); }); await page.click(`.sheet [data-a=${to}]`); await page.waitForFunction(() => !window.__timberValley); await title(page); };
const worlds = (page) => page.$$eval('.world b', (l) => l.map((x) => x.textContent));

async function story() {
  const ctx = await browser.newContext({ viewport: { width: 320, height: 568 } }), page = await ctx.newPage(); watch(page);
  await page.goto(`${url}css/style.css`); await page.evaluate(() => localStorage.setItem('timbervalley.settings', JSON.stringify({ quality: 'low' })));
  await page.goto(url); await page.waitForSelector('#boot .title-form [data-go]', { state: 'attached', timeout: 90000 });
  check('the loading screen covers a title that is not finished', await page.evaluate(() => { const l = document.querySelector('#loading'), on = document.querySelector('.title-scene.on'); return !!on || (!!l && !l.classList.contains('away') && getComputedStyle(l).opacity === '1' && document.querySelector('.boot-inner').inert); }));
  await page.waitForSelector('.title-scene.on canvas', { timeout: 90000 }); await page.waitForFunction(() => !document.querySelector('#loading')); check('and is gone when all of it is there', await page.evaluate(() => !document.querySelector('.boot-inner').inert && document.fonts.check('16px "Chelsea Market"')));
  check('a first visit asks for a name', await page.isVisible('#forest-name'));
  await page.click('.boot-head');
  // The suggestion changes partway through an animation. Let it settle before
  // Playwright selects the text and replaces it with the player's own name.
  const firstName = await page.inputValue('#forest-name');
  await page.click('[data-go=name]');
  await page.waitForFunction((previous) => document.querySelector('#forest-name')?.value !== previous, firstName);
  check('another name is suggested', (await page.inputValue('#forest-name')) !== 'Kinwood');
  await page.waitForFunction(() => document.querySelector('#world canvas'), null, { timeout: 90000 }); check('the forest grows while the title screen is up', true); await page.fill('#forest-name', 'First <b>wood'); await page.click('[data-go=who]');
  await page.waitForSelector('.who-stage canvas'); check('two to choose between, and one of them stands in front', await page.evaluate(() => document.querySelectorAll('[data-go=pick]').length === 2 && document.querySelectorAll('[data-go=pick][aria-pressed=true]').length === 1));
  await page.click('[data-go=back]'); await page.click('[data-go=who]'); await page.click('[data-go=pick]:has(b:text-is("Birk"))'); await page.click('[data-go=pick]:has(b:text-is("Tuva"))'); check('the choice is seen', await page.evaluate(() => /plait/.test(document.querySelector('.who-line').textContent)));
  check('and has a name to begin with', await page.getAttribute('#forester-name', 'placeholder') === 'Tuva');
  await page.fill('#forester-name', 'Al<i>ma'); await page.click('[data-go=begin]'); await playing(page);
  check('the one chosen walks in, and is remembered', await page.evaluate(() => { const a = window.__timberValley; return a.world.character.look.figure === 'woman' && JSON.parse(localStorage.getItem('timbervalley.settings')).figure === 'woman'; }));
  check('the first world has begun', (await name(page)) === 'First <b>wood');
  check('the forester has a name', await page.evaluate(() => window.__timberValley.game.state.forester === 'Al<i>ma'));
  await page.waitForTimeout(1800); check('the picture has been put away', await page.evaluate(() => document.querySelectorAll('canvas').length === 1));
  await page.evaluate(() => { const a = window.__timberValley; a.game.state.inventory.pine_log = 77; a.ui.open('settings'); });
  await page.click('.sheet [data-a=savenow]'); check('Save now has saved', await page.evaluate(() => JSON.parse(localStorage.getItem('timbervalley.save')).inventory.pine_log === 77));
  await page.click('.sheet [data-a=savecopy]');
  await out(page, 'newworld'); check('New world asks for a name before anything else', await page.isVisible('#forest-name'));
  await page.fill('#forest-name', 'Second'); await page.press('#forest-name', 'Enter'); await page.waitForSelector('.who-stage canvas'); check('the one you have is offered first', await page.evaluate(() => document.querySelectorAll('[data-go=pick]').length === 3 && document.querySelector('[data-go=pick]').getAttribute('aria-pressed') === 'true')); await page.press('#forester-name', 'Enter'); await playing(page);
  check('and is as they were', await page.evaluate(() => window.__timberValley.world.character.look.figure === 'woman'));
  check('the second world is new', await page.evaluate(() => window.__timberValley.game.state.forestName === 'Second' && !window.__timberValley.game.state.inventory.pine_log));
  await out(page, 'worlds'); check('all three are in the list', [...await worlds(page)].sort().join() === 'First <b>wood,First <b>wood (copy),Second', (await worlds(page)).join());
  await page.click('.world:has(b:text-is("First <b>wood")) .play'); await playing(page);
  check('the first world is as it was left', await page.evaluate(() => window.__timberValley.game.state.inventory.pine_log === 77));
  const text = await page.evaluate(async () => (await import('/src/core/state.js')).exportSave({ ...window.__timberValley.game.state, forestName: 'From elsewhere' }));

  // The same game in another window.
  const two = await ctx.newPage(); watch(two); await two.goto(url); await title(two); await two.click('[data-go=continue]'); await playing(two);
  check('the first window has stopped saving', await page.evaluate(() => window.__timberValley.save() === false)); check('and says so', await page.evaluate(() => /another window/i.test(document.querySelector('#ui').textContent)));
  check('the other one saves', await two.evaluate(() => window.__timberValley.save() === true));
  await page.close();

  await two.evaluate(() => window.__timberValley.world.renderer.setPixelRatio(0.2)); await two.click('[data-act=menu]'); await two.click('.sheet [data-a=totitle]'); await two.waitForFunction(() => !window.__timberValley); await title(two); check('the menu button leads to the main menu', true); await two.click('[data-id=list]'); await two.click('.title-card [data-id=bring]');
  await two.fill('#bring-box', 'nonsense'); await two.click('[data-go=bringit]'); check('nonsense is turned away kindly', /not a save/.test(await two.textContent('.title-card')));
  await two.fill('#bring-box', text); await two.click('[data-go=bringit]'); check('a world from elsewhere joins the others', (await worlds(two)).includes('From elsewhere') && (await worlds(two)).length === 4);
  const gone = '.world:has(b:text-is("From elsewhere")) [data-go=remove]';
  await two.click(gone); check('Remove asks first', (await worlds(two)).length === 4); await two.click(gone); check('and then removes', (await worlds(two)).length === 3);
  await two.reload(); await title(two); await two.click('[data-go=continue]'); await playing(two); check('and Continue still goes on', (await name(two)) === 'First <b>wood');
  await ctx.close();
}

// Everything can be read and reached on small screens and with large text.
async function sizes() {
  for (const [width, height, size] of [[320, 568, 1.3], [390, 760, 1], [568, 320, 1.3], [667, 375, 1], [1024, 768, 1]]) {
    const page = await browser.newPage({ viewport: { width, height } }); watch(page); await page.goto(`${url}css/style.css`);
    await page.evaluate((size) => localStorage.setItem('timbervalley.settings', JSON.stringify({ textSize: size, reducedMotion: true, quality: 'low' })), size);
    const bad = [];
    for (const view of ['first', 'who', 'home', 'list', 'new', 'who again', 'bring']) {
      if (view === 'home') await page.evaluate(async () => {
        const { createNewState, serialize } = await import('/src/core/state.js'), one = createNewState({ seed: 5, forestName: 'A valley with quite a long name to it' });
        localStorage.setItem('timbervalley.save', serialize(one)); for (let i = 0; i < 5; i++) if (i !== 1) localStorage.setItem(`timbervalley.world.${i}`, i === 3 ? '{' : serialize({ ...one, forestName: `World ${i}` }));
      });
      if (view === 'first' || view === 'home') { await page.goto(url); await title(page); }
      if (view.startsWith('who')) await page.click('[data-go=who]');
      if (view === 'list') await page.click('[data-id=list]');
      if (view === 'bring') { await page.click('[data-go=back]'); if (await page.$('[data-go=back]')) await page.click('[data-go=back]'); await page.click('[data-id=list]'); await page.click('.title-card [data-id=bring]'); }
      if (view === 'new') { await page.click('[data-go=back]'); await page.click('[data-go=new]'); }
      bad.push(...await page.evaluate((v) => {
        const out = [], W = innerWidth, H = innerHeight, note = (s) => out.push(`${v}: ${s}`);
        for (const el of document.querySelectorAll('#boot button, #boot input, #boot textarea')) {
          el.scrollIntoView({ block: 'nearest' }); const r = el.getBoundingClientRect(), what = el.textContent.trim().slice(0, 20) || el.id;
          if (r.height < 43.5 || r.width < 43.5) note(`${what} is only ${Math.round(r.width)} × ${Math.round(r.height)}`);
          if (r.left < 0 || r.right > W + 0.5 || r.top < -0.5 || r.bottom > H + 0.5) note(`${what} is off the screen`);
          const at = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); if (at && at !== el && !el.contains(at)) note(`${what} is covered`);
          if (el.scrollWidth > el.clientWidth + 1 && el.tagName === 'BUTTON') note(`${what} is cut off`);
        }
        const h1 = document.querySelector('.boot h1'), sign = document.querySelector('.sign').getBoundingClientRect();
        if (h1.offsetParent && (sign.right > W - 6 || sign.left < 6 || sign.top < 0 || sign.width < 190)) note('the sign with the name of the game does not fit');
        const head = document.querySelector('.boot-head').getBoundingClientRect(), form = document.querySelector('.title-form').getBoundingClientRect();
        if (head.height && head.bottom > form.top + 1 && head.left < form.right) note('the name of the game runs into the menu');
        return out;
      }, view));
    }
    // A play that somebody has sent: it opens, can be played, and fits.
    const sent = 'TVP1.' + Buffer.from(JSON.stringify({ n: 'A valley with quite a long n', m: ['birch', '4555554444566654'], h: '#b5563f', c: ['#445566'], k: 0, t: [], e: 'thanks', s: [['pair'], ['night']] })).toString('base64url');
    await page.goto('about:blank'); await page.goto(`${url}#play=${sent}`); await page.waitForSelector('.tour'); await page.waitForFunction(() => !document.querySelector('#loading'));
    const fits = async (when) => bad.push(...await page.evaluate((v) => [...document.querySelectorAll('.tour button, .tour canvas')].flatMap((el) => { el.scrollIntoView({ block: 'nearest' }); const r = el.getBoundingClientRect(); return r.height < 43.5 || r.width < 43.5 || r.left < 0 || r.right > innerWidth + 0.5 || r.top < -0.5 || r.bottom > innerHeight + 0.5 || el.scrollWidth > el.clientWidth + 1 ? [`the play, ${v}: ${el.textContent || 'the stage'} ${Math.round(r.width)} × ${Math.round(r.height)}`] : []; }), when));
    await fits('before'); await page.click('.tour .go');
    for (let i = 0; i < 3; i++) { for (let k = 0; k < 9 && await page.$('.tour .go[disabled]'); k++) { await page.focus('.tour canvas'); await page.keyboard.press(i % 2 ? 'ArrowLeft' : 'ArrowRight'); await page.waitForTimeout(250); } await page.click('.tour .go', { timeout: 40000 }); }
    await fits('the last line'); await page.click('.tour-acts .pill'); await fits('after'); if (!await page.$('.tour-tell')) bad.push('there is no way to answer'); await page.click('.tour .go'); if (await page.$('.tour')) bad.push('the play does not end');
    check(`${width} × ${height}, text ${size * 100} %`, !bad.length, bad.slice(0, 6).join('; ')); await page.close();
  }
}
// From the picture into the woods: words, the letter, the card of the first goal, and a hint.
async function wayIn() {
  const visit = async (settings, save) => {
    const page = await browser.newPage({ viewport: { width: 320, height: 568 } }); watch(page); await page.goto(`${url}css/style.css`);
    // The line on the way in is short: it is written down the moment it comes, however slow the machine is.
    await page.addInitScript(() => new MutationObserver(() => { if (!window.SAID && /begins with a single tree/.test(document.querySelector('#ui')?.textContent ?? '')) window.SAID = { quiet: !!document.querySelector('#ui.quiet'), modal: !!document.querySelector('.modal') }; }).observe(document, { childList: true, subtree: true, characterData: true }));
    await page.evaluate(async ([settings, save]) => {
      localStorage.setItem('timbervalley.settings', JSON.stringify({ quality: 'low', ...settings }));
      if (save) { const { createNewState, serialize } = await import('/src/core/state.js'), one = createNewState({ seed: 5, forestName: 'Old friend' }); one.stats.felled = { pine: 9 }; one.legend.letter = 1; localStorage.setItem('timbervalley.save', serialize(one)); }
    }, [settings, save]);
    await page.goto(url); await title(page); await page.waitForSelector('.title-scene.on canvas'); return page;
  };
  const begin = async (page) => { await page.click('[data-go=name]'); await page.click('[data-go=who]'); await page.waitForSelector('.who-stage canvas, .who-two.plain'); await page.click('[data-go=begin]'); await page.waitForFunction(() => window.__timberValley?.world); };
  const words = (page) => page.waitForFunction(() => window.SAID);
  // A rare find in the first tree has a card to close first, as for anybody.
  const letter = (page) => page.waitForFunction(() => { document.querySelector('[data-find=ok]')?.click(); return document.querySelector('.modal .post'); }, null, { polling: 300 });
  const free = (page) => page.waitForFunction(() => !window.__timberValley.quiet && !document.querySelector('#ui.quiet') && !document.querySelector('#boot'));

  let page = await visit({});
  check('a name is there from the start, and it is not the name of the game', await page.evaluate(() => { const v = document.querySelector('#forest-name').value; return v.length > 2 && !['Kinwood', 'Stillwood Valley'].includes(v); }));
  check('the game says its name', await page.title() === 'Kinwood' && await page.getAttribute('.sign', 'aria-label') === 'Kinwood');
  check('no instructions before the game', await page.evaluate(() => !/pinch|drag|tap /i.test(document.querySelector('#boot').textContent)));
  check('a name one writes is never replaced by a suggestion', await page.evaluate(async () => {
    const i = document.querySelector('#forest-name'); document.querySelector('[data-go=name]').click(); i.value = 'My own'; i.dispatchEvent(new Event('input', { bubbles: true })); // before the other has come
    const kept = !i.classList.contains('goes'); await new Promise((r) => setTimeout(r, 400)); return kept && i.value === 'My own';
  }));
  await begin(page); await words(page); check('a line is said on the way in, with nothing else on the screen', await page.evaluate(() => window.SAID.quiet && !window.SAID.modal));
  await free(page); await letter(page); check('then the letter, before anything is asked, and no goal yet', await page.evaluate(() => /Ember/.test(document.querySelector('.modal .post').textContent) && !document.querySelector('.g-card, .find, .lesson:not(.out)') && document.querySelector('.goal').classList.contains('hidden')));
  // Open the card sideways, then turn the phone without dismissing it.
  await page.setViewportSize({ width: 667, height: 375 });
  await page.click('.modal .post button'); await page.waitForSelector('.g-card.first'); await page.waitForSelector('.g-ring.on');
  for (const [width, height] of [[667, 375], [375, 667], [667, 375], [568, 320], [320, 568]]) {
    await page.setViewportSize({ width, height });
    await page.waitForFunction(([w, h]) => {
      const world = window.__timberValley.world;
      return innerWidth === w && innerHeight === h && world.target.distanceTo(world.targetGoal) < 0.02;
    }, [width, height]);
    // Let the renderer project the new camera position onto the next frame.
    const box = await page.evaluate(async () => {
      await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      const ring = document.querySelector('.g-ring.on').getBoundingClientRect();
      const card = document.querySelector('.g-card.first').getBoundingClientRect();
      const { world, game } = window.__timberValley, cabin = game.terrain.pois.old_cabin;
      const x = cabin.x + 0.5, z = cabin.z + 0.5;
      const p = world.project(world.target.clone().set(x, world.heightAt(x, z) + 0.7, z));
      const centred = Math.hypot(p.x - ring.left - ring.width / 2, p.y - ring.top - ring.height / 2) < 3;
      const clear = innerHeight <= 480 ? ring.right < card.left : ring.bottom < card.top;
      const sight = world.glance?.x === x && world.glance.z === z;
      return { x: ring.left, y: ring.top, centred, clear, sight, inside: ring.left >= 0 && ring.top >= 0 && ring.right <= innerWidth && ring.bottom <= innerHeight };
    });
    check(`cabin ring after rotation to ${width} × ${height}`, box.centred && box.clear && box.inside && box.sight, JSON.stringify(box));
    if (process.env.OUT) await page.screenshot({ path: `${process.env.OUT}/ring-${width}x${height}.png` });
  }
  await page.waitForFunction(() => { const r = document.querySelector('.g-ring').getBoundingClientRect(), k = `${Math.round(r.x)} ${Math.round(r.y)}`, same = window.K === k; window.K = k; return same; }, null, { polling: 700 });
  check('the first goal comes as a card, and the cabin stands clear of it, in a ring of light', await page.evaluate(() => {
    const c = document.querySelector('.g-card').getBoundingClientRect(), r = document.querySelector('.g-ring').getBoundingClientRect(), x = r.x + r.width / 2, y = r.y + r.height / 2;
    return /roof before nightfall/.test(document.querySelector('.g-card').textContent) && x > 40 && x < innerWidth - 40 && y > 40 && y < c.top - 30 && c.left >= 0 && c.right <= innerWidth && c.bottom <= innerHeight;
  }));
  await page.click('.g-card [data-g=go]'); await page.waitForFunction(() => !document.querySelector('.g-card, .g-ring')); check('and folds up into the label', await page.evaluate(() => /roof before nightfall/.test(document.querySelector('.goal:not(.hidden) .goal-c').textContent) && !document.querySelector('.goal-pic').hidden));
  await page.waitForSelector('.lesson:not(.out)'); check('a hint, that is no box to close', await page.evaluate(() => { const e = document.querySelector('.lesson'), r = e.getBoundingClientRect(); return /cabin/.test(e.textContent) && getComputedStyle(e).pointerEvents === 'none' && r.left >= 0 && r.right <= innerWidth && r.bottom <= innerHeight; }));
  await page.waitForFunction(() => { const a = window.__timberValley, o = a.game.terrain.pois.old_cabin, V = a.world.camera.position.constructor, see = (x, z) => { const p = a.world.project(new V(x, 1, z)); return p.x > 0 && p.y > 0 && p.x < innerWidth && p.y < innerHeight; }; return see(o.x + 0.5, o.z + 0.5) && see(a.game.state.player.x, a.game.state.player.z); }); check('with the cabin and oneself in one picture', true);
  await page.close();

  page = await visit({ showGoals: false }); await begin(page); await page.waitForFunction(() => window.__timberValley.coming); await page.waitForTimeout(400); await page.mouse.click(160, 280); check('one tap and you are there', await page.evaluate(() => !window.__timberValley.coming && !window.__timberValley.quiet));
  await letter(page); await page.click('.modal .post button'); await page.waitForTimeout(3500); check('without hints the letter comes all the same, and no hint or card does', await page.evaluate(() => !document.querySelector('.lesson:not(.out), .g-card'))); await page.close();

  page = await visit({ reducedMotion: true }); await begin(page); await words(page); check('with less motion the camera does not move, and the line is said', await page.evaluate(() => !window.__timberValley.coming && !document.querySelector('#boot.leaving'))); await page.close();

  page = await visit({}, true); check('whoever comes back sees their own name and one way on', await page.evaluate(() => /Old friend/.test(document.querySelector('#boot').textContent) && /Continue your story/.test(document.querySelector('[data-go=continue]').textContent)));
  const from = Date.now(); await page.click('[data-go=continue]'); await page.waitForFunction(() => window.__timberValley?.world); await free(page); check(`and is home without words or hints (${Math.round((Date.now() - from) / 100) / 10} s here)`, await page.evaluate(() => !document.querySelector('.lesson:not(.out)')?.textContent && !/single tree/.test(document.querySelector('#ui').textContent) && !document.querySelector('.modal'))); await page.close();

  // The day after: one's own tree, one thread, no numbers, and nothing on top of it.
  page = await visit({});
  await page.evaluate(async () => {
    const { createNewState, serialize } = await import('/src/core/state.js'), { Game } = await import('/src/core/game.js'), { GOALS } = await import('/src/data/goals.js'), s = createNewState({ seed: 12345, forestName: 'Day two' }); new Game(s, { dayLength: 720 });
    for (const g of GOALS.slice(0, 16)) s.goalsDone[g.id] = 1; s.legend.letter = 0; s.stats.felled.pine = 6; const x = Math.floor(s.player.x), z = Math.floor(s.player.z);
    s.buildings.push({ id: 900, type: 'cabin', x: x - 5, z: z + 1, rot: 0, mat: 'pine' }); Object.assign(s.trees.find((t) => t.stage === 3), { planted: true, day: 0, stage: 0, g: 0 });
    localStorage.setItem('timbervalley.save', JSON.stringify({ ...JSON.parse(serialize(s)), savedAt: Date.now() - 14 * 3600e3 }));
  });
  await page.goto('about:blank'); await page.goto(url); await title(page); check('the front page has a thread to pick up', (await page.textContent('.title-go .next')).length > 12);
  await page.click('[data-go=continue]'); await page.waitForSelector('.modal.back');
  // The card comes up from below: it is measured when it has come to rest,
  // however long that takes. (GitHub's machine was still on its way after 900 ms.)
  const back = async (when) => { const came = await page.evaluate(async () => { const c = document.querySelector('.modal.back .modal-card'), first = Math.round(c.getBoundingClientRect().bottom - innerHeight); await Promise.allSettled([c, c.parentNode].flatMap((e) => e.getAnimations()).map((a) => a.finished)); return first; }); if (process.env.SLOW) console.log(`      ${came} px below the edge when it was first seen`); await page.waitForTimeout(300); const r = await page.evaluate(() => { const c = document.querySelector('.modal.back .modal-card'), b = c.getBoundingClientRect(); return { text: c.innerText, on: !!document.querySelector('.banner'), fits: b.left >= 0 && b.right <= innerWidth && b.top >= innerHeight * 0.3 && b.bottom <= innerHeight }; }); check(`${when}: a greeting without numbers, with the valley over it`, !/\d/.test(r.text) && r.fits && !r.on, JSON.stringify(r)); return r.text; };
  check('one’s own tree is told of', /you planted/.test(await back('the day after'))); await page.click('.modal.back .btn-primary');
  // Put away without being closed, as one does with a phone.
  await page.evaluate(() => { const a = window.__timberValley; a.DAY = a.game.state.time.day; Object.defineProperty(document, 'hidden', { value: true, configurable: true }); window.dispatchEvent(new Event('visibilitychange')); a.put -= 9 * 3600e3; Object.defineProperty(document, 'hidden', { value: false, configurable: true }); window.dispatchEvent(new Event('visibilitychange')); });
  await page.waitForSelector('.modal.back'); await back('put away and taken out'); check('and a new day has come', await page.evaluate(() => window.__timberValley.game.state.time.day > window.__timberValley.DAY));
  // Fewer pictures while nothing happens, and all of them again at the first touch.
  await page.click('.modal.back .btn-primary');
  const drawn = await page.evaluate(async () => {
    const a = window.__timberValley, loop = Object.getPrototypeOf(a).loop; a.loop = () => {}; await new Promise((r) => setTimeout(r, 300)); a.world.endGlide(); a.exitMode();
    const was = a.world.update; let n = 0; a.world.update = () => { n++; }; let now = performance.now(); a.last = now; a.touched = now;
    const count = (hz) => { n = 0; for (let i = 0; i < hz; i++) loop.call(a, now += 1000 / hz); return n; }, out = { sixty: count(60), fast: count(120) };
    a.ui.open('menu'); out.panel = count(60); a.ui.close(true); out.shut = count(60); a.touched = now - 30000; out.idle = count(60); a.touched = now; out.touched = count(60);
    a.world.update = was; return out;
  });
  check('half the pictures behind a panel and when nobody touches it, and never more than sixty', drawn.sixty >= 58 && drawn.fast <= 62 && drawn.panel <= 32 && drawn.panel >= 28 && drawn.shut >= 58 && drawn.idle <= 32 && drawn.touched >= 58, JSON.stringify(drawn)); await page.close();
}
const only = process.env.ONLY; // ONLY=story, sizes or way for one part
await Promise.all([(only && only !== 'story') || story().catch((e) => { check('the story', false, e.stack.slice(0, 700)); return stood(); }), (only && only !== 'sizes') || sizes().catch((e) => check('the sizes', false, e.message.slice(0, 500))), (only && only !== 'way') || wayIn().catch((e) => { check('the way in', false, e.stack.slice(0, 700)); return stood(); })]);
await browser.close(); server.close(); process.exit(failed ? 1 : 0);
