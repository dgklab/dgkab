import test from 'node:test';
import assert from 'node:assert/strict';
import { get, Server } from 'node:http';
import { addresses, playServer } from '../tools/play.mjs';
import { filesFor } from '../tools/offline.mjs';
import { VERSION } from '../src/data/version.js';

async function local(t) {
  const server = await playServer('localhost', 0);
  t.after(() => server.close());
  const { address, port } = server.address();
  assert.ok(['::1', '127.0.0.1'].includes(address));
  return `http://localhost:${port}`;
}

test('play: game and observer form open locally with the expected MIME types', async (t) => {
  const url = await local(t);
  for (const [path, type, content] of [
    ['/?start', 'text/html', '<title>Kinwood</title>'],
    ['/src/data/version.js?v=1', 'text/javascript', VERSION],
    ['/css/style.css', 'text/css', '.goal'],
    ['/docs/playtest', 'text/html', 'speltestprotokoll'],
  ]) {
    const r = await fetch(url + path);
    assert.equal(r.status, 200, path);
    assert.equal(r.headers.get('content-type').split(';')[0], type);
    assert.ok((await r.text()).includes(content), path);
  }
});

test('play: all game assets are available, even with no Python or Playwright', async (t) => {
  const url = await local(t);
  for (const path of ['sw.js', ...filesFor()]) {
    const r = await fetch(url + '/' + path, { method: 'HEAD' });
    assert.equal(r.status, 200, path);
    assert.ok(+r.headers.get('content-length') > 0, path);
    assert.ok(r.headers.get('content-type'), path);
    assert.equal(await r.text(), '');
  }
});

test('play: compress large text assets for Wi-Fi when supported', async (t) => {
  const url = await local(t) + '/src/main.js';
  const read = encoding => fetch(url, { headers: { 'Accept-Encoding': encoding } });
  const plain = await read('gzip;q=0, identity');
  const zipped = await read('gzip, deflate');
  assert.equal(plain.headers.get('content-encoding'), null);
  assert.equal(zipped.headers.get('content-encoding'), 'gzip');
  assert.ok(+zipped.headers.get('content-length') < +plain.headers.get('content-length'));
  assert.equal(await zipped.text(), await plain.text());
});

test('play: do not serve development files, accept writes or answer other hostnames', async (t) => {
  const url = await local(t);
  for (const path of ['/.git/config', '/tools/play.mjs', '/docs/TEST_REPORT.md', '/package.json', '/src/', '/%FF']) {
    assert.equal((await fetch(url + path)).status, 404, path);
  }
  assert.equal((await fetch(url, { method: 'POST' })).status, 405);
  const status = await new Promise((resolve, reject) => {
    get(url, { headers: { Host: 'unrelated.invalid' } }, (res) => {
      res.resume();
      resolve(res.statusCode);
    }).on('error', reject);
  });
  assert.equal(status, 403);
});

test('play: the Wi-Fi choice only offers private IPv4 addresses of real interfaces', async () => {
  const sample = {
    loopback: [{ address: '127.0.0.1', internal: true }, { address: '10.0.0.1', internal: true }],
    wireless: [{ address: '192.168.10.5' }, { address: 'fe80::1' }, { address: '169.254.0.1' }],
    wired: [{ address: '172.16.0.8' }, { address: '172.32.0.1' }, { address: '10.42.0.3' }],
    empty: undefined,
  };
  assert.deepEqual(addresses(sample).map(a => a.address), ['192.168.10.5', '172.16.0.8', '10.42.0.3']);
  for (const addr of ['0.0.0.0', '::', '192.168.400.1', '203.0.113.1']) {
    await assert.rejects(playServer(addr, 0), /IPv4/);
  }
});

test('play: a phone can load the game but cannot open the observer form', async (t) => {
  // Use the real Wi-Fi route and Host header, but never open a LAN socket.
  const phoneHost = '192.168.10.5';
  const listen = Server.prototype.listen;
  t.mock.method(Server.prototype, 'listen', function (port, host) {
    assert.equal(host, phoneHost);
    return listen.call(this, port, '127.0.0.1');
  });
  const server = await playServer(phoneHost, 0);
  t.after(() => server.close());
  const { address, port } = server.address();
  const status = (path) => new Promise((resolve, reject) => {
    get({ host: address, port, path, headers: { Host: phoneHost + ':' + port } }, res => {
      res.resume();
      resolve(res.statusCode);
    }).on('error', reject);
  });
  assert.equal(await status('/'), 200);
  assert.equal(await status('/src/main.js?v=1'), 200);
  for (const path of ['/docs/playtest', '/docs/playtest/', '/docs/playtest/index.html', '/docs/TEST_REPORT.md']) {
    assert.equal(await status(path), 404, path);
  }
});
