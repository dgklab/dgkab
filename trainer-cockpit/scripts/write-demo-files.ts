import { mkdirSync, writeFileSync } from 'node:fs';
import { demoFiles } from '../src/core/demo';
import { writeXlsx } from '../src/core/xlsx-write';
import { dn, localToday } from '../src/core/dates';
// Usage: npm run demo:files [-- YYYY-MM-DD]
const today = process.argv[2] ? dn(process.argv[2]) : localToday();
mkdirSync('demo', { recursive: true });
for (const f of demoFiles(today)) { writeFileSync(`demo/${f.filename}`, writeXlsx(f.sheets)); console.log(f.filename); }
