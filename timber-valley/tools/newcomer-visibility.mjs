import assert from 'node:assert/strict';
import { installReader, settlePanels } from './newcomer-page.mjs';

// Exercise the reader against Chromium layout, including words on opposite sides
// of the same scroll boundary. No game state, fonts or random events involved.
export async function checkReader(browser) {
  const page = await browser.newPage({ viewport: { width: 375, height: 667 } });
  try {
    await page.setContent(`<style>
      body { margin: 0; font: 16px/24px monospace; }
      @keyframes enter { from { opacity: 0; } }
      #box { position: absolute; top: 100px; left: 80px; width: 160px; height: 48px; overflow: auto; animation: enter 1s 60s backwards; }
      #box div { width: 400px; }
      #box span { display: inline-block; width: 90px; }
      #box span:last-child { margin-left: 90px; }
      .outside { position: absolute; }
      button { position: relative; }
      button::before { content: ''; position: absolute; inset: -4px 0; }
    </style>
    <div id="box">
      <div>Above</div>
      <div><span>Left</span><span>Middle</span><span>Right</span></div>
      <div style="width: 80px; margin-left: 90px">Visible Wrapped</div>
      <div style="padding-left: 90px">Below</div>
    </div>
    <div class="outside" style="top:-100px">North</div>
    <div class="outside" style="top:900px">South</div>
    <div class="outside" style="left:-100px">West</div>
    <div class="outside" style="left:600px">East</div>
    <div style="opacity:0">Transparent</div>
    <div style="visibility:hidden">Hidden</div>
    <button>Build <span>Footbridge</span></button>
    <div style="pointer-events:none">Notice</div>
    <div style="position:absolute;top:200px">Covered</div>
    <div style="position:absolute;top:200px;width:160px;height:40px;background:white"></div>`);
    await page.evaluate(installReader);
    await settlePanels(page);
    const readings = await page.evaluate(() => {
      const read = () => {
        const words = [];
        window.readNewWords(document.body, (_, text) => words.push(text));
        return words;
      };
      const box = document.querySelector('#box');
      box.scrollTo(90, 24);
      const first = read(), repeated = read();
      box.scrollTo(90, 72);
      const next = read();
      box.scrollTo(0, 0);
      return [first, repeated, next, read()];
    });
    assert.deepEqual(readings, [
      ['Middle', 'Visible', 'Build', 'Footbridge', 'Notice'], [],
      ['Wrapped', 'Below'], ['Above', 'Left'],
    ]);
  } finally { await page.close(); }
}
