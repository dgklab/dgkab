import { unzipSync, strFromU8 } from 'fflate';

/** Minimal .xlsx reader. Reads values only: no macros, formulas or external links are ever executed. */
export type Cell =
  | { t: 'n'; v: number } | { t: 'd'; v: number } | { t: 's'; v: string }
  | { t: 'b'; v: boolean } | { t: 'e'; v: string };
export interface Sheet { name: string; hidden: boolean; rows: (Cell | null)[][]; /** 1-based Excel row numbers */ rowNums: number[] }

const MAX_UNZIPPED = 200 * 1024 * 1024;
const ENT: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" };
const unesc = (s: string) =>
  s.replace(/&(#x[0-9a-f]+|#\d+|\w+);/gi, (m, e: string) =>
    e[0] === '#' ? String.fromCodePoint(e[1] === 'x' || e[1] === 'X' ? parseInt(e.slice(2), 16) : +e.slice(1)) : ENT[e] ?? m)
    .replace(/_x([0-9A-F]{4})_/g, (_, h) => String.fromCharCode(parseInt(h, 16)));

type Attrs = Record<string, string>;
const attrs = (s: string): Attrs => {
  const o: Attrs = {};
  for (const m of s.matchAll(/([\w:.-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g)) o[m[1].replace(/^(?!r:).*:/, '')] = unesc(m[2] ?? m[3]);
  return o;
};
/** Streams through tags; namespace prefixes are dropped so any producer's output works. */
function scan(xml: string, on: { open?(n: string, a: string, empty: boolean): void; close?(n: string): void; text?(t: string): void }) {
  const re = /<(\/?)([\w.-]+:)?([\w.-]+)((?:\s+[\w:.-]+\s*=\s*(?:"[^"]*"|'[^']*'))*)\s*(\/?)>|<!--[\s\S]*?-->|<\?[\s\S]*?\?>|<!\[CDATA\[([\s\S]*?)\]\]>|([^<]+)/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(xml))) {
    if (m[3]) {
      if (m[1]) on.close?.(m[3]);
      else { on.open?.(m[3], m[4], !!m[5]); if (m[5]) on.close?.(m[3]); }
    } else if (m[6] !== undefined) on.text?.(m[6]);
    else if (m[7]) on.text?.(unesc(m[7]));
  }
}
const colIndex = (ref: string): number => {
  let n = 0;
  for (const ch of ref) { const c = ch.charCodeAt(0); if (c < 65 || c > 90) break; n = n * 26 + c - 64; }
  return n - 1;
};
const isDateFmt = (code: string) => /[ymdhs]/i.test(code.replace(/"[^"]*"|\\.|\[(?!h|m|s)[^\]]*\]|_.|\*./gi, '')) && !/^general$/i.test(code);
const BUILTIN_DATE = (id: number) => (id >= 14 && id <= 22) || (id >= 27 && id <= 36) || (id >= 45 && id <= 47) || (id >= 50 && id <= 58);

export class FileError extends Error {}

export function readXlsx(data: Uint8Array): Sheet[] {
  if (data.length < 4) throw new FileError('The file is empty.');
  if (data[0] === 0xd0 && data[1] === 0xcf)
    throw new FileError('This is an older .xls file or a password-protected workbook. Open it in Excel and choose Save As → Excel Workbook (.xlsx), without a password.');
  if (data[0] !== 0x50 || data[1] !== 0x4b) throw new FileError('This is not an Excel workbook. Choose a file ending in .xlsx.');
  let total = 0;
  let zip: Record<string, Uint8Array>;
  try {
    zip = unzipSync(data, {
      filter: f => {
        if (!/\.(xml|rels)$/i.test(f.name)) return false;
        total += f.originalSize;
        if (total > MAX_UNZIPPED) throw new FileError('The workbook is too large to open safely.');
        return true;
      },
    });
  } catch (e) {
    if (e instanceof FileError) throw e;
    throw new FileError('The file is damaged and cannot be opened. Export it again and retry.');
  }
  const files = new Map(Object.keys(zip).map(k => [k.toLowerCase().replace(/^\//, ''), zip[k]]));
  const get = (p: string) => { const f = files.get(p.toLowerCase().replace(/^\//, '')); return f ? strFromU8(f) : null; };

  const wb = get('xl/workbook.xml');
  if (!wb) throw new FileError('No worksheets were found. If this is a binary workbook (.xlsb), save it as .xlsx first.');
  const rels = new Map<string, string>();
  scan(get('xl/_rels/workbook.xml.rels') ?? '', { open(n, a) { if (n === 'Relationship') { const x = attrs(a); rels.set(x.Id, x.Target); } } });
  const list: { name: string; hidden: boolean; path: string }[] = [];
  let d1904 = false;
  scan(wb, {
    open(n, a) {
      if (n === 'workbookPr') d1904 = /^(1|true)$/.test(attrs(a).date1904 ?? '');
      if (n === 'sheet') {
        const x = attrs(a);
        const rid = x['r:id'] ?? x.id ?? Object.entries(x).find(([, v]) => rels.has(v))?.[1] ?? '';
        const t = rels.get(rid) ?? '';
        list.push({ name: x.name, hidden: !!x.state && x.state !== 'visible', path: t.startsWith('/') ? t.slice(1) : 'xl/' + t.replace(/^\.\//, '') });
      }
    },
  });

  const strings: string[] = [];
  { let buf = '', inT = false, ph = 0;
    scan(get('xl/sharedStrings.xml') ?? '', {
      open(n, _a, empty) { if (n === 'si') buf = ''; if (n === 'rPh' && !empty) ph++; if (n === 't') inT = !empty; },
      close(n) { if (n === 't') inT = false; if (n === 'rPh') ph = Math.max(0, ph - 1); if (n === 'si') strings.push(buf); },
      text(t) { if (inT && !ph) buf += t; },
    }); }

  const fmts = new Map<number, string>(); const xfDate: boolean[] = [];
  { let inXfs = false;
    scan(get('xl/styles.xml') ?? '', {
      open(n, a) {
        if (n === 'numFmt') { const x = attrs(a); fmts.set(+x.numFmtId, x.formatCode ?? ''); }
        if (n === 'cellXfs') inXfs = true;
        if (n === 'xf' && inXfs) { const id = +(attrs(a).numFmtId ?? 0); const c = fmts.get(id); xfDate.push(c !== undefined ? isDateFmt(c) : BUILTIN_DATE(id)); }
      },
      close(n) { if (n === 'cellXfs') inXfs = false; },
    }); }

  return list.filter(s => get(s.path)).map(s => {
    const rows: (Cell | null)[][] = []; const rowNums: number[] = [];
    let row: (Cell | null)[] = [], rowNo = 0, col = -1, type = 'n', style = 0, buf = '', cap = false;
    const merges: string[] = [];
    scan(get(s.path)!, {
      open(n, a, empty) {
        if (n === 'row') { const r = attrs(a).r; rowNo = r ? +r : rowNo + 1; row = []; col = -1; }
        else if (n === 'c') { const x = attrs(a); col = x.r ? colIndex(x.r) : col + 1; type = x.t ?? 'n'; style = +(x.s ?? 0); buf = ''; }
        else if (n === 'v' || n === 't') cap = !empty;
        else if (n === 'mergeCell') merges.push(attrs(a).ref ?? '');
      },
      text(t) { if (cap) buf += t; },
      close(n) {
        if (n === 'v' || n === 't') cap = false;
        else if (n === 'c') {
          if (buf === '' || col < 0 || col > 1000) return;
          let c: Cell | null;
          if (type === 's') c = { t: 's', v: strings[+buf] ?? '' };
          else if (type === 'str' || type === 'inlineStr') c = { t: 's', v: buf };
          else if (type === 'b') c = { t: 'b', v: buf === '1' };
          else if (type === 'e') c = { t: 'e', v: buf };
          else if (type === 'd') {
            const t = Date.parse(/T/.test(buf) ? (/Z|[+-]\d\d:?\d\d$/.test(buf) ? buf : buf + 'Z') : buf + 'T00:00:00Z');
            c = Number.isNaN(t) ? { t: 's', v: buf } : { t: 'd', v: t / 86_400_000 + 25569 };
          } else {
            const v = Number(buf);
            c = Number.isFinite(v) ? (xfDate[style] ? { t: 'd', v: v + (d1904 && v >= 1 ? 1462 : 0) } : { t: 'n', v }) : { t: 's', v: buf };
          }
          if (c.t === 's' && c.v.trim() === '') c = null;
          row[col] = c;
        } else if (n === 'row') { rows.push(Array.from(row, x => x ?? null)); rowNums.push(rowNo); }
      },
    });
    // A vertically merged cell holds its value only in the first row; Excel shows it for all of them.
    for (const ref of merges) {
      const m = /^([A-Z]+)(\d+):([A-Z]+)(\d+)$/.exec(ref);
      if (!m || m[2] === m[4]) continue;
      const c = colIndex(m[1]); const top = rowNums.indexOf(+m[2]);
      const v = top >= 0 ? rows[top][c] : null;
      if (v) for (let i = top + 1; i < rows.length && rowNums[i] <= +m[4]; i++) { while (rows[i].length <= c) rows[i].push(null); rows[i][c] ??= v; }
    }
    return { name: s.name, hidden: s.hidden, rows, rowNums };
  });
}
