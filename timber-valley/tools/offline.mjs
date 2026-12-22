// Writes the list of files that sw.js keeps for playing without a network.
//   node tools/offline.mjs         (part of every release; a test checks it)
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
const root = new URL('../', import.meta.url);
const walk = (d) => readdirSync(new URL(d, root), { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(`${d}${e.name}/`) : [`${d}${e.name}`]));
export const filesFor = () => ['index.html', 'manifest.webmanifest', ...['css/', 'icons/', 'src/', 'vendor/'].flatMap(walk).filter((f) => /\.(js|css|png|woff2)$/.test(f))].sort();
export const buildOf = () => +readFileSync(new URL('index.html', root), 'utf8').match(/main\.js\?v=(\d+)/)[1];
if (process.argv[1]?.endsWith('offline.mjs')) {
  const at = new URL('sw.js', root), list = filesFor();
  writeFileSync(at, readFileSync(at, 'utf8').replace(/const BUILD = \d+;/, `const BUILD = ${buildOf()};`).replace(/const FILES = \[[^\]]*\];/, `const FILES = [\n${list.map((f) => `  '${f}',`).join('\n')}\n];`));
  // Tell the browser about every module at once: it would otherwise find them
  // a few at a time, each round costing a trip to the server.
  const page = new URL('index.html', root), mods = list.filter((f) => /^(src|vendor)\/.*\.js$/.test(f) && f !== 'src/main.js');
  writeFileSync(page, readFileSync(page, 'utf8').replace(/<!-- modules -->[^]*<!-- \/modules -->/, `<!-- modules -->\n${mods.map((f) => `  <link rel="modulepreload" href="${f}">`).join('\n')}\n  <!-- /modules -->`));
  console.log(`${list.length} files, build ${buildOf()}`);
}
