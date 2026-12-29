// A local game server for people playing Kinwood, independent of Playwright.
// Only serve the game's offline file list. The facilitator's form is PC-only.
import { execFile } from 'node:child_process';
import { once } from 'node:events';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { isIPv4 } from 'node:net';
import { networkInterfaces } from 'node:os';
import { extname } from 'node:path';
import { createInterface } from 'node:readline/promises';
import { pathToFileURL } from 'node:url';
import { promisify } from 'node:util';
import { gzip } from 'node:zlib';
import { buildOf, filesFor } from './offline.mjs';
import { VERSION } from '../src/data/version.js';

const types = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.png': 'image/png', '.woff2': 'font/woff2',
  '.webmanifest': 'application/manifest+json',
};

// Keep the same origin between sessions. Changing the port or hostname would
// make saved worlds look as if they were gone.
const port = 8080;
const compress = promisify(gzip);
const privateAddress = (ip) => isIPv4(ip) && /^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(ip);

export function addresses(adapters) {
  return Object.entries(adapters).flatMap(([name, list]) => (list ?? [])
    .filter((a) => !a.internal && privateAddress(a.address))
    .map(({ address }) => ({ name, address })));
}

async function chooseAddress() {
  const choices = addresses(networkInterfaces());
  if (!choices.length) throw Error('Ingen privat nätverksadress hittades. Anslut datorn till samma hemnät som din iPhone.');
  if (choices.length === 1) return choices[0].address;
  console.log('Välj datorns anslutning till samma privata nätverk som telefonen.');
  choices.forEach(({ name, address }, i) => console.log(`  ${i + 1}. ${name}  ${address}`));
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  try {
    const n = Number(await rl.question('Ange nummer eller tryck Enter för att avbryta: '));
    if (!choices[n - 1]) throw Error('Ingen anslutning vald. Spelet delas inte.');
    return choices[n - 1].address;
  } finally { rl.close(); }
}

export async function playServer(host = 'localhost', listenPort = port) {
  if (host !== 'localhost' && !privateAddress(host)) throw Error('Använd localhost eller datorns privata IPv4-adress.');
  const files = new Set([...filesFor(), 'sw.js']);
  if (host === 'localhost') files.add('docs/playtest/index.html');
  const server = createServer(async (req, res) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'no-store');
    if (req.headers.host !== `${host}:${server.address().port}`) return res.writeHead(403).end();
    if (req.method !== 'GET' && req.method !== 'HEAD') return res.writeHead(405, { Allow: 'GET, HEAD' }).end();
    const path = req.url.split('?')[0];
    if (host === 'localhost' && path === '/docs/playtest') return res.writeHead(302, { Location: '/docs/playtest/' }).end();
    const file = path.slice(1) + (path.endsWith('/') ? 'index.html' : '');
    if (!path.startsWith('/') || !files.has(file)) return res.writeHead(404).end();
    try {
      let body = await readFile(new URL('../' + file, import.meta.url));
      const type = types[extname(file)];
      if (type?.startsWith('text/') && body.length >= 1024) {
        res.setHeader('Vary', 'Accept-Encoding');
        if (req.headers['accept-encoding']?.split(',').some(name => name.trim() === 'gzip')) {
          body = await compress(body, { level: 4 });
          res.setHeader('Content-Encoding', 'gzip');
        }
      }
      res.writeHead(200, { 'Content-Type': type, 'Content-Length': body.length });
      res.end(req.method === 'HEAD' ? undefined : body);
    } catch { res.writeHead(404).end(); }
  });
  server.listen(listenPort, host);
  await once(server, 'listening');
  return server;
}

async function main(args) {
  const wifi = args.includes('--wifi');
  if (args.some((arg) => !['--open', '--wifi'].includes(arg))) {
    throw Error('Starta med node tools/play.mjs på datorn eller lägg till --wifi för iPhone.');
  }
  if (wifi) console.log('Använd bara ett betrott hemnät. Spelets filer blir tillgängliga för andra på nätet.');
  const host = wifi ? await chooseAddress() : 'localhost';
  const url = `http://${host}:${port}/`;
  await playServer(host);
  console.log(`\nKinwood ${VERSION} · Bygge ${buildOf()}\n`);
  if (wifi) {
    console.log(`Öppna Safari på din iPhone på samma wifi och skriv hela adressen:\n\n  ${url}\n`);
    console.log('Tillåt bara privata nätverk om Windows frågar. Spela med fönstret öppet.');
    console.log('Sparade världar hör till webbläsaren och adressen. Använd samma adress nästa gång.');
  } else {
    console.log(`Spela på datorn: ${url}\nSpeltestprotokoll: ${url}docs/playtest/`);
    if (args.includes('--open') && process.platform === 'win32') {
      execFile('explorer.exe', [url], { windowsHide: true }, (err) => {
        if (err) console.log('Öppna speladressen själv om webbläsaren inte startade.');
      });
    }
  }
  console.log('\nStäng fönstret eller tryck Ctrl+C när du spelat klart.');
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  main(process.argv.slice(2)).catch((err) => {
    console.error(err.code === 'EADDRINUSE'
      ? 'Port 8080 används redan. Stäng det tidigare serverfönstret om du vill starta om.'
      : err.message);
    process.exitCode = 1;
  });
}
