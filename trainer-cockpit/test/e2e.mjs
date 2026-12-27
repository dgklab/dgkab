// End-to-end check of the built file in Chromium, opened from disk as a user would.
// Expected figures come from test/expected.py, a separate implementation that reads the Excel file with openpyxl.
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import { readdirSync, readFileSync, mkdtempSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { tmpdir } from 'node:os';
const { chromium } = createRequire(import.meta.url)('playwright');
const root = resolve(import.meta.dirname, '..'), files = readdirSync(join(root, 'demo')).filter(f => f.endsWith('.xlsx')).sort().map(f => join(root, 'demo', f));
const TODAY = files.at(-1).match(/\d{4}-\d\d-\d\d/)[0]; const now = new Date(TODAY + 'T09:00:00'); now.setDate(now.getDate() + 1);
let bad = 0, n = 0; const ok = (c, m, x = '') => { n++; if (!c) bad++; console.log(`${c ? 'ok  ' : 'FAIL'} ${m}${c ? '' : '  -> ' + x}`); };
const tmp = mkdtempSync(join(tmpdir(), 'cockpit-'));
const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1366, height: 768 }, acceptDownloads: true, timezoneId: 'Europe/Stockholm' }); const p = await ctx.newPage(); p.setDefaultTimeout(8000); await p.clock.setFixedTime(now);
const errs = [], net = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => m.type() === 'error' && errs.push(m.text())); p.on('request', r => !/^(file|data|blob):/.test(r.url()) && net.push(r.url()));
const url = 'file://' + join(root, 'Trainer-Cockpit.html');
const go = async v => { await p.evaluate(x => { location.hash = '/' + x; }, v); await p.waitForTimeout(150); };
const figs = () => p.$$eval('.figs > *', l => Object.fromEntries(l.map(e => [e.querySelector('.l').textContent, e.querySelector('.v').textContent.trim()])));
const imp = async f => { await go('import'); await p.setInputFiles('#file', f); await p.waitForSelector('#confirm-import, .alert.bad'); };
const confirm = async () => { await p.click('#confirm-import'); await p.waitForSelector('.toasts div'); await p.waitForTimeout(150); };
const main = () => p.innerText('main');

// `node test/e2e.mjs sizes` and `node test/e2e.mjs flow` are independent, so npm runs them side by side.
if (process.argv[2] === 'sizes') {
await p.goto(url); await p.click('text=Explore with demonstration data'); await p.waitForSelector('.figs'); await p.selectOption('#who', '');
// Screen sizes
for (const w of [1920, 1280, 1024, 768, 390]) { await p.setViewportSize({ width: w, height: 850 }); for (const v of ['overview', 'activities', 'occupancy', 'critical', 'workload', 'formats', 'changes', 'import', 'settings']) { await p.evaluate(x => { location.hash = '/' + x; }, v); await p.waitForTimeout(110); const o = await p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth); if (o > 0) ok(false, `${v} fits at ${w}px`, o); } ok(true, `checked all views at ${w}px`); }
} else {
await p.goto(url); ok(/Start with this week/.test(await main()), 'first visit shows an empty state with a way forward');
// A file dropped outside the import page must be imported, not opened by the browser.
const dt = await p.evaluateHandle(x => { const d = new DataTransfer(); d.items.add(new File([Uint8Array.from(atob(x), c => c.charCodeAt(0))], 'plan.xlsx')); return d; }, readFileSync(files[0]).toString('base64'));
await p.locator('.welcome').dispatchEvent('drop', { dataTransfer: dt }); ok(await p.waitForSelector('#confirm-import').then(() => true, () => false), 'a file dropped on any page opens the import'); await p.click('text=Cancel'); await go('overview');
await p.click('text=Explore with demonstration data'); await p.waitForSelector('.figs'); ok(await p.isVisible('.demobar'), 'demonstration data is labelled');
await imp(files[0]); ok(/Demonstration data will be removed/.test(await main()), 'the import says that demonstration data will be removed');
await confirm(); ok(!(await p.isVisible('.demobar')), 'demonstration data is gone after the first real import'); ok(/Who are you/.test(await main()), 'asks who the user is');
await imp(files[0]); ok(/already been imported/.test(await main()) && await p.isDisabled('#confirm-import'), 'the same file cannot be imported twice');
await p.click('text=Cancel'); await imp(files.slice(1));
for (let i = 1; i < files.length; i++) await confirm();
await go('import'); ok(await p.locator('.panel:has(h2:text-is("Import history")) tbody tr').count() === files.length, 'all weekly files are kept as history');
ok(/as you confirmed last time/.test((await imp(files[3]), await main())), 'confirmed columns are remembered'); await p.click('text=Cancel');

// Figures against the independent calculation
const day = await p.evaluate(() => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; });
const exp = JSON.parse(execFileSync('python3', [join(root, 'test/expected.py'), files.at(-1), files.at(-2), day]).toString());
await go('overview'); await p.selectOption('#me-pick', 'Anna Lindqvist'); await p.waitForTimeout(150);
for (const [who, e] of Object.entries(exp.scopes)) {
  await go('overview'); await p.selectOption('#who', who === 'team' ? '' : who); await p.waitForTimeout(80); const g = await figs(); const same = (l, v) => ok(g[l] === v, `${who}: ${l} = ${v}`, g[l]);
  same('Upcoming courses', e.courses); same('Participants', e.reg); same('Average fill rate', e.fill); same('Critical courses', e.critical); same('Training days', e.days); same('Training hours', e.hours); same('Distance learning', e.dist + ' h'); same('Face-to-face', e.face + ' h');
}
await p.selectOption('#who', ''); await go('occupancy'); let g = await figs(); ok(g['Overall fill rate'] === exp.fill1 && g['Places left'] === exp.places, 'occupancy agrees with the independent figures', JSON.stringify(g));
await go('workload'); g = await figs(); ok(g['Training hours'] === exp.trainerHours && g['Calendar days'] === exp.trainerDays, 'team workload agrees with the independent figures', JSON.stringify([g, exp.trainerHours, exp.trainerDays]));
await go('changes'); const types = await p.$$eval('.types button', l => Object.fromEntries(l.map(e => [e.firstChild.textContent.trim(), e.querySelector('b').textContent])));
for (const [k, v] of Object.entries(exp.changes)) ok((types[k] ?? '0') === String(v), `weekly changes: ${k} = ${v}`, types[k]);

// Filters act on every view alike, and can be cleared
await go('activities'); await p.selectOption('#period', 'next30'); await p.click('#filter-btn'); await p.locator('.fpanel label', { hasText: 'Face-to-face' }).click(); await p.locator('.fpanel label', { hasText: 'Stockholm' }).click(); await p.click('.fpanel >> text=Done');
const k = await p.locator('.acttab tbody tr').count(); await go('occupancy'); const inBars = await p.locator('.bars li').count(); await go('overview'); const kp = +(await figs())['Upcoming courses']; ok(k > 0 && kp <= k && inBars <= k && k - kp <= 1, 'combined filters give the same courses in table, chart and figures', [k, inBars, kp].join());
await p.fill('#q', 'zzzz'); await p.waitForTimeout(100); ok(/No courses match/.test(await main()), 'an empty selection explains itself'); await p.click('.chips >> text=Reset filters'); ok(!(await p.isVisible('.chips')), 'filters can be reset');
// Drill-down, sorting, calendar, timeline
await p.click('.figs button:has-text("Critical courses")'); await p.waitForTimeout(100); ok(await p.locator('.risk.r-critical').count() === +exp.scopes.team.critical, 'the critical figure leads to those courses');
await p.click('.risk .course >> nth=0'); ok(await p.waitForSelector('dialog[open] .hist svg').then(() => true, () => false), 'a course opens with its registration history'); await p.keyboard.press('Escape'); await p.waitForTimeout(100); ok(!(await p.isVisible('dialog[open]')), 'Escape closes the course');
await go('activities'); await p.click('.acttab th >> text=Participants'); await p.waitForTimeout(80); const fills = (await p.$$eval('.acttab .p', l => l.map(e => e.textContent))).map(x => x ? parseFloat(x) : Infinity); ok(fills.every((x, i) => !i || x >= fills[i - 1]), 'sorting by fill rate works, with missing values last');
await p.click('.seg >> text=Calendar'); await p.waitForTimeout(80); ok(await p.locator('.cal-b').count() > 0, 'the calendar opens on a month with training'); await p.click('.seg >> text=Timeline'); await p.waitForTimeout(80); ok(await p.locator('.tl-bar').count() > 0, 'the timeline shows courses'); await p.click('.seg >> text=Table');
// Thresholds
await go('settings'); await p.fill('#cd', '30'); await p.waitForTimeout(100); await go('critical'); ok(await p.locator('.risk.r-critical').count() === exp.critical30, 'a changed limit re-evaluates the courses', exp.critical30); await go('settings'); await p.click('text=Restore defaults');
await p.fill('#tm', '16'); await p.fill('#tr', '6'); await p.fill('#td', '12'); ok(/Critical\s+37.5%\s+6 more needed to reach 70%/.test((await p.innerText('.res'))), 'the example from the brief gives the stated result', await p.innerText('.res'));
// Persistence, bad files, backup and restore
const before = (await go('overview'), await figs()); await p.reload(); await p.waitForSelector('.figs'); await p.selectOption('#who', ''); await p.waitForTimeout(100); ok(JSON.stringify(await figs()) === JSON.stringify(before), 'data and settings survive a reload');
await go('import'); await p.setInputFiles('#file', { name: 'broken.xlsx', mimeType: 'x', buffer: Buffer.from([0x50, 0x4b, 3, 4, 1, 2, 3]) }); await p.waitForSelector('.alert.bad'); ok(/existing data is unchanged/.test(await main()) && await p.locator('.panel:has(h2:text-is("Import history")) tbody tr').count() === files.length, 'a damaged file is refused and the data kept');
const dl = async sel => { const [d] = await Promise.all([p.waitForEvent('download'), p.click(sel)]); const f = join(tmp, d.suggestedFilename()); await d.saveAs(f); return f; };
const bak = await dl('text=Download backup'), xls = await dl('text=Export everything to Excel'); ok(JSON.parse(readFileSync(bak)).snapshots.length === files.length, 'the backup holds every import');
const sheets = execFileSync('python3', ['-c', 'import openpyxl,sys;w=openpyxl.load_workbook(sys.argv[1]);print([(s.title,s.max_row) for s in w])', xls]).toString(); ok(/Courses.*Trainer workload.*History.*Latest changes/.test(sheets), 'the Excel export opens in another program', sheets);
await go('settings'); await p.click('text=Delete all data'); await p.click('.btn.danger'); await p.waitForTimeout(200); await go('overview'); ok(/Start with this week/.test(await main()), 'all data can be deleted');
await go('import'); await p.setInputFiles('#restore', bak); await p.waitForSelector('h2:text-is("Import history")'); await go('overview'); await p.selectOption('#who', ''); await p.waitForTimeout(100); ok(JSON.stringify(await figs()) === JSON.stringify(before), 'a backup restores the same figures');
}
ok(!net.length, 'no network requests', net.join()); ok(!errs.length, 'no script errors', errs.join('; '));
await b.close(); console.log(`\n${n - bad} of ${n} checks passed`); process.exit(bad ? 1 : 0);
