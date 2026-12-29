// Moderator form smoke test. Playwright's temporary context contains only
// synthetic answers. Run separately from the WebGL commands.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { StartMeter } from '../src/core/pace.js';
import { GOALS } from '../src/data/goals.js';
import { startBrowser } from './test-browser.mjs';

const { server, browser } = await startBrowser({ webgl: false });
try {
  const url = `http://localhost:${server.address().port}/docs/playtest/`;
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.clock.install();
  await page.goto(url);
  const slot = name => page.getByRole('button', { name, exact: true }).click();
  const value = id => page.locator('#' + id).inputValue();
  const summary = async label => page.locator('#summary li').filter({ hasText: label }).locator('strong').innerText();
  const key = 'timbervalley-playtest-v1';
  const capture = async name => {
    if (process.env.OUT) await page.screenshot({ path: join(process.env.OUT, name + '.png') });
  };
  await capture('form');
  // A record saved with the original, one-person form.
  await page.evaluate(k => localStorage.setItem(k, JSON.stringify({
    tid: 'T1', tva_minuter: 'Titta i skogen', t_tall: '00:23', t_tall_hjalp: true, p_ny: true,
  })), key);
  await page.reload();
  assert.equal(await value('tva_minuter'), 'Titta i skogen');
  assert.ok(await page.isChecked('#t_tall_hjalp'));
  assert.ok(await page.isChecked('#p_ny'));
  await page.fill('#mal', String(GOALS.length));
  assert.ok(await page.locator('#mal').evaluate(e => e.validity.valid));
  await page.selectOption('#r_mer', '5');
  await page.selectOption('#cabin_result', 'Byggd med hjälp');
  await page.fill('#krasch', '0');
  await page.fill('#t_slut', '30:00');
  await page.fill('#q_bast', '<b>Skogen</b>');
  assert.equal(await page.locator('#preview b').count(), 0);
  console.log('ok   existing interview and valid goal count');

  await slot('T2');
  assert.equal(await value('tva_minuter'), '');
  assert.equal(await value('tid'), 'T2');
  await page.click('#startBtn');
  await page.clock.fastForward(121000);
  await page.locator('#clockNote a[href="#tva_minuter"]').click();
  await page.fill('#tva_minuter', 'Laga taket');
  await page.click('[data-stamp="t_bank"]');
  assert.match(await value('t_bank'), /^02:/);
  await page.click('#stopBtn');
  const paused = await page.innerText('#elapsed');
  await page.clock.fastForward(60000);
  assert.equal(await page.innerText('#elapsed'), paused);
  await page.click('#startBtn');
  await page.clock.fastForward(480000);
  await page.locator('#clockNote a[href="#q_mot"]').click();
  await page.fill('#q_mot', 'Hitta ved');
  await page.click('[data-stamp="t_slut"]');
  assert.match(await value('t_slut'), /^10:/);
  assert.ok(await page.isDisabled('#stopBtn'));
  await page.fill('#t_slut', '20:00');
  await page.selectOption('#cabin_result', 'Byggd utan hjälp');
  await page.selectOption('#r_mer', '3');
  await page.reload();
  assert.equal(await value('tid'), 'T2');
  assert.equal(await value('q_mot'), 'Hitta ved');
  await page.selectOption('#d2_open', 'Ja, utan påminnelse');
  assert.equal(await summary('stugan utan hjälp'), '1 av 2');
  assert.equal(await summary('Speltid, median'), '25:00');
  assert.equal(await summary('Vill fortsätta'), '1 av 2');
  assert.equal(await summary('krasch eller omladdning'), '0 av 1');
  assert.equal(await summary('Kom tillbaka'), '1 av 1');
  console.log('ok   timestamps, prompts at two and ten minutes, pause and second day');

  for (const [id, width, height] of [['T3', 320, 568], ['T4', 667, 375], ['T5', 1024, 768]]) {
    await page.setViewportSize({ width, height });
    await slot(id);
    await page.fill('#tva_minuter', 'Svar ' + id);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), id);
    assert.ok(await page.evaluate(() => [...document.querySelectorAll('button,input,textarea,select')].every(e => {
      const b = e.getBoundingClientRect();
      return b.left >= 0 && b.right <= innerWidth + 1;
    })), id + ' controls');
  }
  await slot('Eget prov');
  assert.equal(await page.isVisible('#startBtn'), false);
  assert.equal(await page.isVisible('#version'), true);
  assert.equal(await page.isVisible('#speed_report'), true);
  assert.equal(await page.isVisible('#downloadBtn'), false);
  assert.equal(await page.isVisible('#q_mot'), false);
  await capture('practice');
  const meter = new StartMeter();
  meter.took.wait = 2450;
  meter.frame(125, 1);
  meter.frame(20, 12);
  await page.fill('#speed_report', meter.lines().join('\n'));
  const note = () => page.innerText('#speedNote');
  assert.match(await note(), /tidsintervall saknas/);
  meter.frame(50, 37);
  const sample = meter.lines().join('\n');
  await page.fill('#speed_report', sample);
  assert.ok((await note()).includes((meter.took.wait / 1000).toFixed(1).replace('.', ',') + ' sekunder'));
  assert.match(await note(), /0–10 s · 8 bilder\/s · 1 stopp över 0,1 s · längsta bildtid 125 ms/);
  assert.match(await note(), /30–60 s · 20 bilder\/s · 0 stopp/);
  assert.doesNotMatch(await note(), /saknas/);
  await page.fill('#speed_report', sample + '\n' + sample);
  assert.match(await note(), /en rapport i taget/);
  await page.fill('#speed_report', 'Private test');
  assert.match(await note(), /inga startvärden/);
  assert.equal(Number(await page.getAttribute('#mal', 'max')), GOALS.length);
  console.log('ok   first-minute readings from the game, partial and duplicate reports');
  await page.click('#toggleBrief');
  assert.equal(await page.isVisible('#q_mot'), true);
  assert.equal(await value('speed_report'), 'Private test');
  await page.selectOption('#r_mer', '5');
  await page.fill('#t_slut', '05:00');
  assert.equal(await summary('Speltid, median'), '25:00');
  assert.equal(await summary('Vill fortsätta'), '1 av 2');
  await page.locator('a[href="#group"]').click();
  await capture('summary');
  const download = page.waitForEvent('download');
  await page.click('#downloadBtn');
  const text = await readFile(await (await download).path(), 'utf8');
  for (const s of ['Titta i skogen', '00:23 (behövde hjälp)', 'Laga taket', 'Svar T3', 'Svar T4', 'Svar T5']) {
    assert.ok(text.includes(s), s);
  }
  assert.ok(!text.includes('Private test'));
  console.log('ok   five interviews, separate practice, group results and text export');

  // Switching people must cancel a pending erase and preserve other answers.
  await page.click('#resetBtn');
  await slot('T2');
  assert.equal(await page.isVisible('#practice'), false);
  await page.click('#resetBtn');
  assert.equal(await value('q_mot'), 'Hitta ved');
  await page.click('#resetBtn');
  assert.equal(await value('q_mot'), '');
  assert.equal(await summary('Kom tillbaka'), 'Saknar svar');
  await slot('T1');
  assert.equal(await value('tva_minuter'), 'Titta i skogen');
  await page.evaluate(() => {
    Object.defineProperty(navigator, 'clipboard', { value: undefined });
    Storage.prototype.setItem = () => { throw new Error('test: storage unavailable'); };
  });
  await page.fill('#q_mot', 'Kopiera för hand');
  assert.ok(await page.isVisible('#warning'));
  await page.click('#copyBtn');
  assert.ok(await page.evaluate(() => getSelection().toString().includes('Kopiera för hand')));
  assert.deepEqual(errors, []);
  console.log('ok   scoped reset, warning on storage failure and manual copy');
} finally {
  await browser.close();
  server.close();
}
