import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { startServer } from '../tools/test-server.mjs';

test('browser tests serve the game at / with launch options and versioned assets', async (t) => {
  const server = await startServer();
  t.after(() => server.close());
  const url = `http://localhost:${server.address().port}`;
  for (const [path, file, type] of [
    ['/?autostart&fresh&seed=12345', 'index.html', 'text/html'],
    ['/src/main.js?v=1', 'src/main.js', 'text/javascript'],
  ]) {
    const response = await fetch(url + path);
    assert.equal(response.status, 200);
    assert.equal(response.headers.get('content-type'), type);
    assert.equal(await response.text(), await readFile(new URL('../' + file, import.meta.url), 'utf8'));
  }
});
