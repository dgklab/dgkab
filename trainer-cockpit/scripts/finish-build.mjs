// Turns the bundle into the deliverable: one file, with network access removed from its security policy.
import { readFileSync, writeFileSync, statSync } from 'node:fs';
let h = readFileSync('dist/index.html', 'utf8');
h = h.replace("connect-src 'self'", "connect-src 'none'").replace("script-src 'unsafe-inline' 'self'", "script-src 'unsafe-inline'").replace("style-src 'unsafe-inline' 'self'", "style-src 'unsafe-inline'").replace("font-src data: 'self'", 'font-src data:').replace("img-src data: 'self'", 'img-src data:');
const outside = [...h.matchAll(/(?:src|href)="(?!data:|#)([^"]+)"/g)].map(m => m[1]).filter(x => /^(https?:)?\/\/|^\.?\//.test(x));
if (outside.length) { console.error('The build refers to external files:', outside); process.exit(1); }
writeFileSync('Trainer-Cockpit.html', h);
console.log(`Trainer-Cockpit.html  ${(statSync('Trainer-Cockpit.html').size / 1024).toFixed(0)} kB`);
