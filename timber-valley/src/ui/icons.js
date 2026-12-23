// Hand-drawn-style SVG illustrations for every item, generated from data so
// new species get matching icons automatically.
import { ITEM_BY_ID } from '../data/items.js';
import { SPECIES_BY_ID } from '../data/species.js';

const cache = new Map();
const darken = (hex, k) => {
  const n = parseInt(hex.slice(1), 16);
  const f = (v) => Math.max(0, Math.min(255, Math.round(v * k)));
  return `#${[(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => f(v).toString(16).padStart(2, '0')).join('')}`;
};
const OUT = '#3a2f26';

const rods = (d, c, w) => `<path d="${d}" fill="none" stroke="${OUT}" stroke-width="${w + 2.6}" stroke-linecap="round" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`; // sticks with an outline
const wreath = (leaf, dot) => () => `<circle cx="32" cy="33" r="16" fill="none" stroke="${OUT}" stroke-width="12"/><circle cx="32" cy="33" r="16" fill="none" stroke="${leaf}" stroke-width="9"/>
    <circle cx="32" cy="33" r="16" fill="none" stroke="${darken(leaf, 0.75)}" stroke-width="3" stroke-dasharray="4 5"/>${Array.from({ length: 8 }, (_, i) => `<circle cx="${(32 + Math.cos(i * 0.785) * 16).toFixed(1)}" cy="${(33 + Math.sin(i * 0.785) * 16).toFixed(1)}" r="3.4" fill="${dot}" stroke="${OUT}" stroke-width="1"/>`).join('')}`;

// Trees that carry neither cones, acorns nor birch seed.
const line = `stroke="${OUT}" stroke-width="1.5" stroke-linejoin="round" stroke-linecap="round"`;
const pod = (a, b) => `<path d="M32 8c13 6 17 18 13 32-2 8-7 14-13 16-6-2-11-8-13-16-4-14 0-26 13-32z" fill="${a}" ${line}/><path d="M32 10v44M24 18c-3 10-2 22 3 33M40 18c3 10 2 22-3 33" stroke="${b}" stroke-width="1.4" fill="none"/>`;
const SEEDS = {
  spruce: (sp) => `<path d="M32 6c8 6 11 18 10 32-1 10-5 17-10 20-5-3-9-10-10-20C21 24 24 12 32 6z" fill="${darken(sp.bark, 1.25)}" ${line}/>
    <path d="M25 18l7 5 7-5M23 27l9 6 9-6M22 36l10 7 10-7M24 46l8 6 8-6" stroke="${darken(sp.bark, 0.75)}" stroke-width="1.5" fill="none"/>`,
  willow: (sp) => `<path d="M20 56C22 40 28 24 42 10" stroke="${darken(sp.bark, 0.9)}" stroke-width="3" fill="none" stroke-linecap="round"/>
    ${[[35, 18, 40], [24, 27, -35], [35, 34, 45], [19, 42, -30]].map(([x, y, a]) => `<g transform="translate(${x} ${y}) rotate(${a})"><ellipse cx="0" cy="-5" rx="5.5" ry="8.5" fill="#eef0e4" ${line}/><path d="M-4.5 0c1 5 8 5 9 0z" fill="#8a6a3a" ${line}/></g>`).join('')}`,
  cherry: (sp) => `<path d="M23 40C25 26 32 16 44 10M43 42C43 30 43 20 44 10" stroke="#6f7f3e" stroke-width="2.4" fill="none" stroke-linecap="round"/>
    <path d="M44 11c-8-5-17-3-21 3 8 4 16 3 21-3z" fill="#7fa04a" ${line}/>
    <circle cx="22" cy="45" r="9.5" fill="#b8323c" ${line}/><circle cx="43" cy="47" r="9.5" fill="#9f2733" ${line}/><path d="M17 42c1-2 3-3 5-3M38 44c1-2 3-3 5-3" stroke="#f0b6b4" stroke-width="2" fill="none" stroke-linecap="round"/>`,
  maple: (sp) => `<path d="M31 24C22 22 12 30 8 44c10 2 20-6 25-17z" fill="#d79a5c" ${line}/><path d="M33 24c9-2 19 6 23 20-10 2-20-6-25-17z" fill="#c8874b" ${line}/>
    <path d="M28 28c-6 3-11 8-15 13M36 28c6 3 11 8 15 13" stroke="#94602f" stroke-width="1.2" fill="none"/><circle cx="28" cy="25" r="5.5" fill="#a5522f" ${line}/><circle cx="36" cy="25" r="5.5" fill="#a5522f" ${line}/><path d="M32 21v-9" ${line}/>`,
  walnut: (sp) => `<path d="M14 36c0-14 8-22 18-22s18 8 18 22-9 18-18 18-18-4-18-18z" fill="#b48a58" ${line}/><path d="M32 14c-3 12-3 28 0 40M22 21c5 5-4 9 1 14s-2 8 2 13M42 21c-5 5 4 9-1 14s2 8-2 13" stroke="#7d5a34" stroke-width="1.6" fill="none"/>`,
  mahogany: (sp) => pod('#8a5a3a', '#5e3a24'),
  teak: (sp) => `<circle cx="32" cy="35" r="17" fill="#c9ab79" ${line}/><path d="M32 18c-9 6-12 22-5 33M32 18c9 6 12 22 5 33M16 31c10 5 22 5 32 0" stroke="#967747" stroke-width="1.4" fill="none"/><path d="M27 18l5-7 5 7z" fill="#8a8a4a" ${line}/>`,
  ebony: (sp) => `<circle cx="32" cy="36" r="16" fill="#d9a441" ${line}/><path d="M32 22c-9-6-15-3-17 1 6 5 12 4 17-1zM32 22c9-6 15-3 17 1-6 5-12 4-17-1z" fill="#6f8a45" ${line}/><path d="M23 34c1-3 3-5 6-6" stroke="#f6dfa4" stroke-width="2.4" fill="none" stroke-linecap="round"/>`,
  heartwood: (sp) => `<path d="M32 54C16 42 12 32 15 24c3-7 13-8 17 1 4-9 14-8 17-1 3 8-1 18-17 30z" fill="${sp.glow ?? '#c8643c'}" ${line}/><path d="M32 25c-2 9-2 19 0 28M32 36c-4-2-7-5-9-9M32 40c4-2 7-5 9-9" stroke="#fff1cf" stroke-width="1.6" fill="none" stroke-linecap="round"/>`,
};

const draw = {
  anemone: () => [[22, 26], [42, 22], [34, 40]].map(([x, y]) => `<path d="M${x} ${y}q2 14 -2 ${56 - y}" stroke="#6f8f4a" stroke-width="2.5" fill="none"/>${[0, 1, 2, 3, 4, 5].map((i) => `<ellipse cx="${x}" cy="${y - 7}" rx="4" ry="7" fill="#fdfaf5" stroke="${OUT}" stroke-width="1.1" transform="rotate(${i * 60} ${x} ${y})"/>`).join('')}<circle cx="${x}" cy="${y}" r="3.4" fill="#f0c94a" stroke="${OUT}" stroke-width="1"/>`).join(''),
  blueberry: () => `<path d="M12 22c10-12 30-12 40-2-8 10-30 12-40 2z" fill="#6f9a52" stroke="${OUT}" stroke-width="1.5"/>${[[22, 38], [38, 36], [30, 48], [46, 46]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="9" fill="#4a66ae" stroke="${OUT}" stroke-width="1.5"/><path d="M${x - 3} ${y - 3}l3 2 3-2-1 4h-4z" fill="#2f4279"/>`).join('')}`,
  chanterelle: () => `${[[24, 0.9], [42, 0.75]].map(([x, k]) => `<g transform="translate(${x} 54) scale(${k})"><path d="M-5 0c1-12-1-18-14-32 8-6 30-6 38 0C6-18 4-12 5 0z" fill="#f4ae2c" stroke="${OUT}" stroke-width="1.7"/><path d="M-19-32c8 5 30 5 38 0M-10-27c5 7 7 14 7 22M0-28v22M10-27c-5 7-7 14-7 22" stroke="#c07e18" stroke-width="1.4" fill="none"/></g>`).join('')}`,
  juniper: () => `<path d="M32 56V12M32 44L18 32M32 44l14-12M32 32l-12-10M32 32l12-10M32 20l-8-8M32 20l8-8" stroke="#4d7a62" stroke-width="5" stroke-linecap="round"/><path d="M32 56V12" stroke="${OUT}" stroke-width="1" opacity=".4"/>${[[22, 38], [43, 38], [25, 25], [40, 24]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="4" fill="#6d82ba" stroke="${OUT}" stroke-width="1.2"/>`).join('')}`,
  wreath_spring: wreath('#7d9f55', '#fdfaf5'), wreath_summer: wreath('#5c8a4a', '#4a66ae'), wreath_autumn: wreath('#c2482c', '#f4ae2c'), wreath_winter: wreath('#3f6b57', '#a9c0dd'),
  log: (sp) => `
    <rect x="10" y="24" width="38" height="20" rx="4" fill="${sp.bark}" stroke="${OUT}" stroke-width="1.6"/>
    <path d="M14 29h20M18 36h24M13 40h14" stroke="${darken(sp.bark, 0.75)}" stroke-width="1.4" stroke-linecap="round"/>
    <ellipse cx="48" cy="34" rx="8" ry="10" fill="${sp.wood}" stroke="${OUT}" stroke-width="1.6"/>
    <ellipse cx="48" cy="34" rx="5" ry="6.5" fill="none" stroke="${darken(sp.wood, 0.8)}" stroke-width="1"/>
    <ellipse cx="48" cy="34" rx="2" ry="3" fill="none" stroke="${darken(sp.wood, 0.7)}" stroke-width="1"/>`,
  plank: (sp) => `
    <g transform="rotate(-18 32 32)">
      <rect x="6" y="22" width="52" height="9" rx="1.5" fill="${darken(sp.wood, 0.92)}" stroke="${OUT}" stroke-width="1.5"/>
      <rect x="6" y="33" width="52" height="9" rx="1.5" fill="${sp.wood}" stroke="${OUT}" stroke-width="1.5"/>
      <path d="M10 26c10-2 20 2 30 0s10-1 14 0M12 37c8 2 18-2 28 0s9 1 14-1" stroke="${darken(sp.wood, 0.75)}" stroke-width="1" fill="none"/>
    </g>`,
  beam: (sp) => `
    <path d="M8 30 L40 18 L56 24 L24 36 Z" fill="${sp.wood}" stroke="${OUT}" stroke-width="1.5" stroke-linejoin="round"/>
    <path d="M8 30 L24 36 L24 48 L8 42 Z" fill="${darken(sp.wood, 0.78)}" stroke="${OUT}" stroke-width="1.5" stroke-linejoin="round"/>
    <path d="M24 36 L56 24 L56 36 L24 48 Z" fill="${darken(sp.wood, 0.9)}" stroke="${OUT}" stroke-width="1.5" stroke-linejoin="round"/>
    <path d="M12 36l8 3M30 38l20-8" stroke="${darken(sp.wood, 0.7)}" stroke-width="1"/>`,
  seed: (sp) => {
    if (SEEDS[sp.id]) return SEEDS[sp.id](sp);
    if (['pine', 'cedar', 'spruce'].includes(sp.shape)) return `
      <path d="M32 10c10 6 14 18 10 30-2 6-6 10-10 12-4-2-8-6-10-12-4-12 0-24 10-30z" fill="${darken(sp.bark, 1.1)}" stroke="${OUT}" stroke-width="1.6"/>
      <path d="M24 24c5 3 11 3 16 0M22 32c6 4 14 4 20 0M24 40c5 3 11 3 16 0" stroke="${darken(sp.bark, 0.7)}" stroke-width="1.5" fill="none"/>`;
    if (sp.shape === 'oak') return `
      <path d="M20 26h24c0 14-5 24-12 26-7-2-12-12-12-26z" fill="#b98a4a" stroke="${OUT}" stroke-width="1.6"/>
      <path d="M17 26c2-8 28-8 30 0z" fill="#7a5a36" stroke="${OUT}" stroke-width="1.6"/>
      <path d="M32 18v-6" stroke="${OUT}" stroke-width="2" stroke-linecap="round"/>`;
    return `
      <path d="M30 36c-8-4-18-2-22 4 8 4 16 2 22-4z" fill="${sp.leaf}" stroke="${OUT}" stroke-width="1.4"/>
      <path d="M34 36c8-4 18-2 22 4-8 4-16 2-22-4z" fill="${sp.leaf}" stroke="${OUT}" stroke-width="1.4"/>
      <ellipse cx="32" cy="37" rx="5" ry="6" fill="${sp.id === 'silverwood' ? sp.glow : '#8a6a3a'}" stroke="${OUT}" stroke-width="1.5"/>`;
  },
  figured: (sp) => `
    <ellipse cx="32" cy="34" rx="20" ry="20" fill="${sp.wood}" stroke="${OUT}" stroke-width="1.8"/>
    <path d="M16 28c6 4 10-4 16 0s10 4 16 0M14 36c6 4 12-4 18 0s12 4 18 0M18 44c6 3 10-3 14 0s10 3 14 0" stroke="${darken(sp.wood, 0.7)}" stroke-width="1.4" fill="none"/>
    <circle cx="24" cy="24" r="2" fill="${darken(sp.wood, 0.65)}"/><circle cx="40" cy="42" r="1.6" fill="${darken(sp.wood, 0.65)}"/>
    <path d="M50 10l2 5 5 2-5 2-2 5-2-5-5-2 5-2z" fill="#ffe7a0" stroke="${OUT}" stroke-width="1"/>`,
  branch: () => `<path d="M10 46 L50 20 M28 34 L36 46 M40 27 L44 14 M20 40 L14 30" stroke="#7a5a3c" stroke-width="4" stroke-linecap="round"/><path d="M10 46 L50 20" stroke="${OUT}" stroke-width="1" opacity=".4"/>
    <ellipse cx="46" cy="13" rx="5" ry="3" fill="#6f8f4a" transform="rotate(-30 46 13)"/><ellipse cx="13" cy="28" rx="5" ry="3" fill="#6f8f4a" transform="rotate(40 13 28)"/>`,
  kindling: () => `<path d="M12 40 L52 24 M12 34 L52 30 M14 28 L50 38 M16 44 L48 20" stroke="#8a6a4a" stroke-width="4" stroke-linecap="round"/><path d="M30 22v22M34 22v22" stroke="#b08a5a" stroke-width="3.5"/><path d="M30 22v22M34 22v22" stroke="${OUT}" stroke-width="1" opacity=".5"/>`,
  basket: () => `<path d="M12 24h40l-5 26H17z" fill="#7a5a40" stroke="${OUT}" stroke-width="1.6"/><path d="M14 32h36M16 41h32" stroke="#5e4330" stroke-width="2"/><path d="M20 24c0-10 24-10 24 0" fill="none" stroke="#b08a5a" stroke-width="3.5"/>`,
  wicker: () => `<path d="M20 26c0-18 24-18 24 0" fill="none" stroke="#a87a42" stroke-width="4"/><path d="M10 26h44l-6 26H16z" fill="#d0a566" stroke="${OUT}" stroke-width="1.6"/><path d="M12 34h40M14 42h36M22 27l3 24M32 27v24M42 27l-3 24" stroke="#a87a42" stroke-width="2"/>`,
  withy: () => `<path d="M14 52C22 34 30 20 46 8M20 54C26 36 36 22 54 14M26 56C32 40 42 30 58 24" fill="none" stroke="#8f9f55" stroke-width="3.5" stroke-linecap="round"/><path d="M17 40l16 8M19 36l16 8" stroke="#a87a42" stroke-width="3" stroke-linecap="round"/><ellipse cx="44" cy="13" rx="5" ry="2" fill="#a5b96a" transform="rotate(-20 44 13)"/><ellipse cx="53" cy="20" rx="5" ry="2" fill="#a5b96a" transform="rotate(10 53 20)"/>`,
  cradle: (sp) => `<path d="M10 24h44c0 14-8 22-22 22S10 38 10 24z" fill="${sp.wood}" stroke="${OUT}" stroke-width="1.6"/><path d="M13 32h38M18 39h28M24 25l2 20M40 25l-2 20" stroke="${darken(sp.wood, 0.75)}" stroke-width="1.6"/><path d="M12 48c10 8 30 8 40 0" fill="none" stroke="${darken(sp.wood, 0.6)}" stroke-width="4" stroke-linecap="round"/>`,
  bark: () => `<path d="M14 18c10-4 26-4 36 2-2 10-2 20 0 28-10 4-24 4-36-2 3-10 3-18 0-28z" fill="#7a5a40" stroke="${OUT}" stroke-width="1.6"/>
    <path d="M20 24c2 6 1 12 2 20M30 22c-1 8 1 16 0 24M40 24c2 6 0 14 2 20" stroke="#5a4030" stroke-width="1.6" fill="none"/>`,
  coin: () => `<ellipse cx="32" cy="46" rx="17" ry="8" fill="#a87722"/><ellipse cx="32" cy="40" rx="17" ry="8" fill="#c9962f" stroke="${OUT}" stroke-width="1.4"/><circle cx="32" cy="26" r="15" fill="#e6b64c" stroke="${OUT}" stroke-width="1.6"/><path d="M32 17c5 5 6 9 0 17c-6-8-5-12 0-17z" fill="#a87722"/>`,
  resin: () => `<path d="M32 10c8 12 14 20 14 28a14 14 0 0 1-28 0c0-8 6-16 14-28z" fill="#e0a43a" stroke="${OUT}" stroke-width="1.6"/>
    <path d="M26 34c0-5 3-9 5-12" stroke="#fff3c4" stroke-width="3" stroke-linecap="round" opacity=".8"/>`,
  cord: () => `<ellipse cx="32" cy="34" rx="18" ry="14" fill="none" stroke="#b08a5a" stroke-width="6"/><ellipse cx="32" cy="34" rx="18" ry="14" fill="none" stroke="${OUT}" stroke-width="1" opacity=".5"/>
    <ellipse cx="32" cy="34" rx="10" ry="7" fill="none" stroke="#c69c66" stroke-width="5"/><path d="M48 40c6 4 8 10 4 14" stroke="#b08a5a" stroke-width="4" fill="none" stroke-linecap="round"/>`,
  shingle: (sp) => [0, 1, 2].map((i) => `<path d="M${10 + i * 4} ${18 + i * 10} h${40 - i * 2} l-4 12 h-${32 - i * 2} z" fill="${darken(sp.wood, 0.85 + i * 0.07)}" stroke="${OUT}" stroke-width="1.4"/>`).join(''),
  veneer: (sp) => [0, 1, 2].map((i) => `<rect x="${12 + i * 3}" y="${16 + i * 9}" width="36" height="22" rx="2" fill="${darken(sp.wood, 1 - i * 0.05)}" stroke="${OUT}" stroke-width="1.2" transform="rotate(${-8 + i * 6} 32 32)"/>`).join(''),
  varnish: () => `<rect x="18" y="22" width="28" height="30" rx="6" fill="#c98a2a" stroke="${OUT}" stroke-width="1.6"/><rect x="22" y="14" width="20" height="8" rx="2" fill="#7a5a3c" stroke="${OUT}" stroke-width="1.5"/>
    <rect x="22" y="30" width="20" height="12" rx="2" fill="#f1e3c4" stroke="${OUT}" stroke-width="1"/><path d="M26 26c0 6 0 18 0 22" stroke="#ffe3a0" stroke-width="3" opacity=".6"/>`,
  window: () => `<rect x="14" y="12" width="36" height="40" rx="2" fill="#a9cfe0" stroke="${OUT}" stroke-width="1.6"/><rect x="14" y="12" width="36" height="40" rx="2" fill="none" stroke="#d7b384" stroke-width="5"/>
    <path d="M32 14v36M16 32h32" stroke="#d7b384" stroke-width="4"/><path d="M20 20l8 0" stroke="#fff" stroke-width="2" opacity=".7"/>`,
  door: () => `<rect x="18" y="8" width="28" height="48" rx="3" fill="#b08355" stroke="${OUT}" stroke-width="1.6"/><path d="M25 10v44M32 10v44M39 10v44" stroke="#8a6340" stroke-width="1.4"/>
    <path d="M18 20h28M18 44h28" stroke="#5a4030" stroke-width="3"/><circle cx="40" cy="32" r="2.2" fill="#3a3a3a"/>`,
  chair: (sp) => `${rods('M21 9v47M43 9v47', darken(sp.wood, 0.88), 3.4)}${rods('M22 15h20M22 23h20', sp.wood, 3)}<path d="M17 33h30l3 7H14z" fill="${sp.wood}" ${line}/>`,
  table: (sp) => `${rods('M15 30v25M49 30v25M23 30v18M41 30v18', darken(sp.wood, 0.75), 3.4)}<path d="M12 20h40l6 9H6z" fill="${sp.wood}" ${line}/><path d="M6 29h52v4H6z" fill="${darken(sp.wood, 0.82)}" ${line}/>`,
  bed: (sp) => `<rect x="8" y="30" width="48" height="12" rx="2" fill="${sp.wood}" stroke="${OUT}" stroke-width="1.5"/><rect x="8" y="18" width="8" height="32" rx="2" fill="${darken(sp.wood, 0.85)}" stroke="${OUT}" stroke-width="1.4"/>
    <rect x="18" y="24" width="12" height="7" rx="3" fill="#f2ecdf" stroke="${OUT}" stroke-width="1.2"/><path d="M30 26h26v6H30z" fill="#7a8f6a" stroke="${OUT}" stroke-width="1.2"/>`,
  set: (sp) => `<rect x="6" y="14" width="22" height="34" rx="2" fill="${sp.wood}" stroke="${OUT}" stroke-width="1.4"/><path d="M8 26h18M8 37h18" stroke="${OUT}" stroke-width="1.2"/><circle cx="17" cy="20" r="1.4" fill="${OUT}"/><circle cx="17" cy="31" r="1.4" fill="${OUT}"/><circle cx="17" cy="42" r="1.4" fill="${OUT}"/>
    ${rods('M38 15v33M54 15v33', darken(sp.wood, 0.88), 2.8)}${rods('M39 20h14M39 26h14', sp.wood, 2.4)}<path d="M36 33h20l3 6H33z" fill="${sp.wood}" ${line}/>`,
  owl: (sp) => `<ellipse cx="32" cy="36" rx="15" ry="18" fill="${sp.wood}" stroke="${OUT}" stroke-width="1.6"/><path d="M20 22l4-8 4 6M44 22l-4-8-4 6" fill="${sp.wood}" stroke="${OUT}" stroke-width="1.4"/>
    <circle cx="26" cy="30" r="5" fill="#fff8e6" stroke="${OUT}" stroke-width="1.2"/><circle cx="38" cy="30" r="5" fill="#fff8e6" stroke="${OUT}" stroke-width="1.2"/><circle cx="26" cy="30" r="2" fill="${OUT}"/><circle cx="38" cy="30" r="2" fill="${OUT}"/>
    <path d="M30 36l2 4 2-4z" fill="#c98a3a"/><path d="M24 44c4 4 12 4 16 0" stroke="${darken(sp.wood, 0.75)}" stroke-width="1.4" fill="none"/>`,
  chime: (sp) => `<path d="M12 12h40" stroke="#8a6a4a" stroke-width="4" stroke-linecap="round"/>${[16, 26, 36, 46].map((x, i) => `<path d="M${x} 12v6" stroke="${OUT}" stroke-width="1"/><rect x="${x - 3}" y="18" width="6" height="${20 + i * 6}" rx="3" fill="${sp.wood}" stroke="${OUT}" stroke-width="1.2"/>`).join('')}
    <circle cx="50" cy="52" r="3" fill="${sp.glow || '#bdf5ea'}"/>`,
  axehead: () => `<path d="M14 22c10-6 18-6 22 0l0 20c-4 6-12 6-22 0 4-6 4-14 0-20z" fill="#7d8589" stroke="${OUT}" stroke-width="1.6"/><rect x="36" y="26" width="14" height="12" rx="2" fill="#6a7176" stroke="${OUT}" stroke-width="1.4"/>
    <path d="M18 26c2 4 2 8 0 12" stroke="#a9b0b4" stroke-width="2" fill="none"/><circle cx="28" cy="28" r="1.5" fill="#a45d3a"/><circle cx="24" cy="36" r="1.2" fill="#a45d3a"/>`,
  blade: () => `<path d="M6 30h52v8H6z" fill="#b7bec2" stroke="${OUT}" stroke-width="1.5"/><path d="M6 38${Array.from({ length: 13 }, (_, i) => `l2 4 2-4`).join('')}" fill="#9aa3a8" stroke="${OUT}" stroke-width="1"/><circle cx="10" cy="34" r="1.6" fill="${OUT}"/><circle cx="54" cy="34" r="1.6" fill="${OUT}"/>`,
  axe: () => `<path d="M16 54L44 14" stroke="#9a6a40" stroke-width="5" stroke-linecap="round"/><path d="M38 8c8 0 16 6 16 14-6 2-12 0-16-6z" fill="#a9b0b4" stroke="${OUT}" stroke-width="1.6"/><path d="M42 12c4 1 8 4 9 8" stroke="#e8eef0" stroke-width="1.5" fill="none"/>`,
  peas: () => `${[[0, 0], [6, 14]].map(([x, y]) => `<g transform="translate(${x} ${y})"><path d="M8 34C16 14 38 8 54 12 48 28 28 40 8 34z" fill="#8fb84e" stroke="${OUT}" stroke-width="1.6"/>${[[21, 28], [30, 23], [39, 18]].map(([a, b]) => `<circle cx="${a}" cy="${b}" r="4.4" fill="#c3dc7e" stroke="${OUT}" stroke-width="1"/>`).join('')}</g>`).join('')}`,
  potatoes: () => `${[[24, 38, 16, 12], [42, 30, 14, 11], [40, 46, 12, 9]].map(([x, y, a, b]) => `<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" fill="#bd9058" stroke="${OUT}" stroke-width="1.6"/><path d="M${x - 5} ${y - 3}h3M${x + 3} ${y + 2}h3" stroke="#7d5a34" stroke-width="2" stroke-linecap="round"/>`).join('')}`,
  rhubarb: () => `<path d="M24 58L30 28M32 58L34 24M40 58L38 30" stroke="#c64a5a" stroke-width="6" stroke-linecap="round"/><path d="M32 32C10 34 8 14 22 14 26 2 42 4 42 13 58 14 54 34 32 32z" fill="#6f9a4a" stroke="${OUT}" stroke-width="1.6"/>`,
  squash: () => `<ellipse cx="32" cy="38" rx="24" ry="18" fill="#e08b34" stroke="${OUT}" stroke-width="1.6"/><path d="M32 20c-8 6-8 30 0 36M32 20c8 6 8 30 0 36M18 26c-5 8-5 18 1 25M46 26c5 8 5 18-1 25" fill="none" stroke="#b5641e" stroke-width="2"/><path d="M32 21c0-6 3-9 7-11" stroke="#6b7d3e" stroke-width="5" stroke-linecap="round" fill="none"/>`,
  nuts: (sp) => `<path d="M8 32h48c0 12-10 20-24 20S8 44 8 32z" fill="#c8a36a" stroke="${OUT}" stroke-width="1.6"/>${[[18, 28], [27, 23], [37, 23], [46, 28], [32, 30], [23, 32], [41, 32]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="6" ry="4" fill="${sp.color}" stroke="${OUT}" stroke-width="1.2"/>`).join('')}`,
  soup: (sp) => `<path d="M8 30h48c0 14-10 22-24 22S8 44 8 30z" fill="#c8a36a" stroke="${OUT}" stroke-width="1.6"/><ellipse cx="32" cy="30" rx="24" ry="7" fill="${sp.color}" stroke="${OUT}" stroke-width="1.4"/><path d="M36 30L54 12" stroke="#8a5a34" stroke-width="4" stroke-linecap="round"/><path d="M20 18c4-4-4-6 0-10M30 18c4-4-4-6 0-10" fill="none" stroke="#a9a294" stroke-width="2" stroke-linecap="round"/>`,
  cup: (sp) => `<path d="M44 30c12-2 12 16-2 14" fill="none" stroke="${OUT}" stroke-width="4"/><path d="M14 26h32l-3 26H17z" fill="#efe6d2" stroke="${OUT}" stroke-width="1.6"/><ellipse cx="30" cy="26" rx="16" ry="5" fill="${sp.color}" stroke="${OUT}" stroke-width="1.4"/><path d="M25 17c4-4-4-6 0-10M35 17c4-4-4-6 0-10" fill="none" stroke="#a9a294" stroke-width="2" stroke-linecap="round"/>`,
  jar: (sp) => `<path d="M18 20h28l4 8v22q0 4-4 4H18q-4 0-4-4V28z" fill="${sp.color}" stroke="${OUT}" stroke-width="1.6"/><path d="M15 10h34l2 11H13z" fill="#efe6d2" stroke="${OUT}" stroke-width="1.6"/><rect x="20" y="32" width="24" height="13" rx="2" fill="#efe6d2" stroke="${OUT}" stroke-width="1"/>`,
  pie: (sp) => `<path d="M6 32h52l-7 17H13z" fill="#b87d42" stroke="${OUT}" stroke-width="1.6"/><ellipse cx="32" cy="32" rx="26" ry="11" fill="${sp.color}" stroke="#e0ad68" stroke-width="4"/><path d="M12 28l30 13M24 22l28 11M52 28L22 41M40 22L12 34" stroke="#e0ad68" stroke-width="3.4"/>`,
  w_robin: (sp) => whittled(sp, '<path d="M14 40c0-13 10-20 20-20 4-7 14-8 17 0l6 3-6 3c0 14-8 22-20 22-7 0-11-2-14-5l-9 3z"/>', 45, 21),
  w_deer: (sp) => whittled(sp, '<path d="M14 34c4-5 14-5 22-4l5-12 9 1 5 6-9 3-3 12v15h-4V42H22v13h-4V42l-4-3z"/><path d="M42 18l-4-9M45 18l3-10M40 12l-5-1M47 11l4-2" fill="none"/>', 46, 22),
  w_fox: (sp) => whittled(sp, '<path d="M8 42c4-8 9-9 14-8 5-4 11-4 16-3l2-12 6 5 8 1 5 7-10 5c0 8-3 12-3 18h-5l-1-9H26l-1 9h-5l-1-10c-4 2-8 2-11-3z"/>', 49, 28),
  w_hare: (sp) => whittled(sp, '<path d="M14 48c-3-14 8-20 19-19l3-9-4-14c5 1 7 7 8 12l3-11c4 4 2 11 1 15 7 2 9 9 4 13-4 2-5 5-5 10l4 6H18c-3 0-4-1-4-3z"/><circle cx="13" cy="45" r="4"/>', 45, 27),
  w_hedgehog: (sp) => whittled(sp, '<path d="M8 48l2-9-3-3 6-3 0-6 6 1 3-6 5 4 5-6 4 6 6-3 1 7 6 1-1 6c4 2 8 5 9 8-3 3-8 3-12 3z"/><path d="M22 34l-3-4M30 33l-2-5M38 34v-5M26 42l-3-4M34 41l-2-5" fill="none"/>', 48, 42),
  w_snail: (sp) => whittled(sp, '<path d="M7 53c0-4 6-5 12-5h24c5 0 6-6 6-12l-5-9 1-1 6 8h2l5-9 2 1-4 10c1 10-3 17-11 17z"/><circle cx="29" cy="34" r="15"/><path d="M29 34c0-4 7-3 7 2s-8 8-13 3-2-15 7-15" fill="none"/>', 53, 38),
  w_heron: (sp) => whittled(sp, '<path d="M12 40c6-9 15-12 24-10 5-4 1-9 2-14 1-7 9-7 11-2l10 3-10 2c-4 3 2 9-1 15-3 7-12 11-20 10z"/><path d="M32 43v15M32 58h7M36 42l4 6-7 3" fill="none"/>', 46, 15),
  w_swan: (sp) => whittled(sp, '<path d="M8 38c5-6 10-9 18-8 6 0 11 2 14 6 6-4 3-10 2-15-1-8 10-12 14-5l3 6-7-2c-3 1-1 6-1 11 1 13-8 20-22 20C17 51 11 46 8 38z"/>', 50, 16),
  w_otter: (sp) => whittled(sp, '<path d="M4 44c8-1 12-7 20-8 8-2 14-1 19-3 2-7 13-8 16 0 2 7-3 11-9 11-7 6-16 8-26 6-7 0-13-2-20-6z"/><path d="M30 35l5-6 6 5" fill="none"/><circle cx="36" cy="28" r="3.5"/>', 53, 34),
  kantele: (sp) => `<path d="M6 22h44l8 8-6 14H12z" fill="#c89055" stroke="${OUT}" stroke-width="1.6" stroke-linejoin="round"/><circle cx="30" cy="33" r="4" fill="#4a3222"/>${[0, 1, 2, 3, 4].map((i) => `<path d="M${11 + i} ${25.5 + i * 4}L${50 - i * 1.4} ${25.5 + i * 4}" stroke="#fbf4e2" stroke-width="1.3"/>`).join('')}`,
  rod: () => `<path d="M12 54L46 8" stroke="#a9713f" stroke-width="4" stroke-linecap="round"/><circle cx="20" cy="45" r="5" fill="#d9cdb2" stroke="${OUT}" stroke-width="1.6"/><path d="M46 8C54 22 52 34 50 42" fill="none" stroke="#8a857a" stroke-width="1.6"/><circle cx="50" cy="46" r="5" fill="#d8452f" stroke="${OUT}" stroke-width="1.6"/>`,
  hatchet: () => `<path d="M20 54L40 20" stroke="#8a6040" stroke-width="5" stroke-linecap="round"/><path d="M34 12c8-2 14 2 16 10-6 2-12 0-16-4z" fill="#8b8f8a" stroke="${OUT}" stroke-width="1.6"/><path d="M36 20l6 4" stroke="#b08a5a" stroke-width="3"/>`,
  saw: () => `<path d="M12 46L32 12L52 46" fill="none" stroke="#e9dcc0" stroke-width="4" stroke-linejoin="round"/><path d="M12 46h40" stroke="#b7bec2" stroke-width="4"/><path d="M14 48${Array.from({ length: 9 }, () => 'l2 3 2-3').join('')}" fill="none" stroke="${OUT}" stroke-width="1"/><path d="M12 46L32 12L52 46" fill="none" stroke="${OUT}" stroke-width="1" opacity=".5"/>`,
  // Asleep, with its tail round its nose.
  fox: (sp) => `<path d="M10 42c0-14 11-22 24-22 13 0 21 9 21 19 0 10-9 15-22 15-14 0-23-3-23-12z" fill="#e0952f" ${line}/><path d="M55 38c2 11-8 17-22 17-7 0-12-1-15-4 9 1 14-2 19-6 6-5 12-4 18-7z" fill="#eeb04c" ${line}/><path d="M18 51c3 3 8 4 13 4-2-3-5-5-8-6z" fill="#fff0c8" ${line}/><path d="M11 41l1-14 7 6c4-1 8 0 11 2l7-4-1 11c-2 6-8 9-13 9-6 0-10-4-12-10z" fill="#e0952f" ${line}/><path d="M16 40c2 2 4 2 6 0M27 40c2 2 4 2 6 0" fill="none" stroke="${OUT}" stroke-width="1.4" stroke-linecap="round"/><circle cx="24" cy="46" r="1.8" fill="${OUT}"/><path d="M36 25c5-1 9 1 12 5" stroke="#ffe0a0" stroke-width="2" fill="none" stroke-linecap="round"/>`,
  bowl: (sp) => `<path d="M8 28h48c0 14-10 24-24 24S8 42 8 28z" fill="${sp.wood}" stroke="${OUT}" stroke-width="1.6"/><ellipse cx="32" cy="28" rx="24" ry="6" fill="${darken(sp.wood, 0.85)}" stroke="${OUT}" stroke-width="1.4"/>
    ${[[18, 38], [28, 44], [40, 40], [46, 34], [24, 34]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.6" fill="${darken(sp.wood, 0.65)}"/>`).join('')}`,
  chest: (sp) => `<rect x="10" y="26" width="44" height="26" rx="2" fill="${sp.wood}" stroke="${OUT}" stroke-width="1.6"/><path d="M10 26c0-10 44-10 44 0z" fill="${darken(sp.wood, 0.9)}" stroke="${OUT}" stroke-width="1.6"/>
    <path d="M14 34l6 0M24 40l10 0M38 34l10 0M16 46l14 0" stroke="${darken(sp.wood, 0.7)}" stroke-width="1.2"/><rect x="29" y="28" width="6" height="8" rx="1" fill="#c9a24a" stroke="${OUT}" stroke-width="1"/>`,
  box: (sp) => `<path d="M10 26l22-10 22 10-22 10z" fill="${sp.wood}" stroke="${OUT}" stroke-width="1.5"/><path d="M10 26v16l22 10V36z" fill="${darken(sp.wood, 0.8)}" stroke="${OUT}" stroke-width="1.5"/><path d="M54 26v16L32 52V36z" fill="${darken(sp.wood, 0.9)}" stroke="${OUT}" stroke-width="1.5"/>
    <path d="M18 38l8 4M36 44l10-5" stroke="#8a2f22" stroke-width="1.5"/>`,
  fiddle: (sp) => `<path d="M32 26c-9 0-11 6-9 10 2 3 1 4-2 7-4 5 0 13 11 13s15-8 11-13c-3-3-4-4-2-7 2-4 0-10-9-10z" fill="${sp.wood}" stroke="${OUT}" stroke-width="1.6"/><path d="M32 48V8M27 10h10M27 15h10" stroke="${OUT}" stroke-width="3" stroke-linecap="round"/>`,
  crown: (sp) => `<path d="M10 44l4-24 10 12 8-18 8 18 10-12 4 24z" fill="${sp.wood}" stroke="${OUT}" stroke-width="1.6" stroke-linejoin="round"/><path d="M10 44h44" stroke="${OUT}" stroke-width="3"/>
    <circle cx="32" cy="14" r="3" fill="${sp.glow}"/><circle cx="14" cy="20" r="2.4" fill="${sp.glow}"/><circle cx="50" cy="20" r="2.4" fill="${sp.glow}"/>`,
};

// One piece of wood, one dark cut for an eye.
function whittled(sp, shape, ex, ey) { return `<g fill="${sp.wood}" stroke="${OUT}" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round">${shape}</g><circle cx="${ex}" cy="${ey}" r="1.7" fill="${OUT}"/>`; }
export function itemIcon(id) {
  if (cache.has(id)) return cache.get(id);
  const it = ITEM_BY_ID[id];
  const sp = SPECIES_BY_ID[it?.species] ?? { color: it?.color, bark: '#7a5a40', wood: '#d9b98a', leaf: '#6f8f4a', glow: '#bdf5ea', shape: 'oak' };
  const body = (draw[it?.kind] || draw.log)(sp);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" aria-hidden="true">${body}</svg>`;
  cache.set(id, svg);
  return svg;
}

// Small UI glyphs (stroke icons) for buttons.
export const GLYPH = {
  star: '<path d="M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.9L12 16.9l-5.2 2.8 1-5.9L3.5 9.7l5.9-.8z"/>',
  bag: '<path d="M7 9h10l1 11H6z"/><path d="M9 9V7a3 3 0 0 1 6 0v2"/>',
  hammer: '<path d="M14 6l4 4-3 3-4-4z"/><path d="M12 10l-7 7 2 2 7-7"/><path d="M14 6l1-2 4 1-1 3"/>',
  house: '<path d="M4 11l8-7 8 7"/><path d="M6 10v10h12V10"/><path d="M10 20v-5h4v5"/>',
  sprout: '<path d="M12 20v-8"/><path d="M12 12c0-4-3-6-7-6 0 4 3 6 7 6z"/><path d="M12 14c0-3 2-5 6-5 0 3-2 5-6 5z"/>',
  book: '<path d="M5 5h6a2 2 0 0 1 2 2v13a2 2 0 0 0-2-2H5z"/><path d="M19 5h-6a2 2 0 0 0-2 2v13a2 2 0 0 1 2-2h6z"/>',
  menu: '<path d="M5 7h14M5 12h14M5 17h14"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M5.6 18.4l2.1-2.1M16.3 7.7l2.1-2.1"/>',
  camera: '<path d="M4 8h4l2-2h4l2 2h4v11H4z"/><circle cx="12" cy="13" r="3.5"/>',
  close: '<path d="M6 6l12 12M18 6L6 18"/>',
  rotate: '<path d="M19 12a7 7 0 1 1-2-5"/><path d="M19 4v4h-4"/>',
  check: '<path d="M5 12l5 5 9-10"/>',
  target: '<circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="2"/>',
  cart: '<path d="M3 7h13v7H3zM16 9h3l2 3v2h-5"/><circle cx="7.5" cy="16.5" r="2.2"/><circle cx="16.5" cy="16.5" r="2.2"/>',
  bowl: '<path d="M4 11h16c0 5-3.4 8-8 8s-8-3-8-8z"/><path d="M9 7.5c1-1.4 0-2 1-3.500M14 7.500c1-1.400 0-2 1-3.500"/>',
  lock: '<rect x="5.5" y="11" width="13" height="9" rx="2.5"/><path d="M8.5 11V8a3.5 3.5 0 0 1 7 0v3"/>',
  back: '<path d="M14.5 5 8 12l6.5 7"/>',
  mark: '<path d="M12 3v7M12 14v7M3 12h7M14 12h7"/><circle cx="12" cy="12" r="7"/>',
  ribbon: '<path d="M12 12L5 7.5v9zM12 12l7-4.500v9zM10.500 13.500L8.500 20M13.500 13.500l2 6.500"/><circle cx="12" cy="12" r="1.600"/>',
  trash: '<path d="M5 7h14M10 7V5h4v2M7 7l1 13h8l1-13"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5L19 19M5 19l1.5-1.5M17.5 6.5L19 5"/>',
  moon: '<path d="M19 14A8 8 0 1 1 10 5a6 6 0 0 0 9 9z"/>',
  cloud: '<path d="M7 18h10a4 4 0 0 0 0-8 5 5 0 0 0-9.6-1A4.5 4.5 0 0 0 7 18z"/>',
  rain: '<path d="M7 14h10a4 4 0 0 0 0-8 5 5 0 0 0-9.6-1A4.5 4.5 0 0 0 7 14z"/><path d="M8 17l-1 3M12 17l-1 3M16 17l-1 3"/>',
  snow: '<path d="M12 3v18M4.2 7.5l15.6 9M4.2 16.5l15.6-9"/>',
  pin: '<path d="M12 21s-6-6-6-11a6 6 0 0 1 12 0c0 5-6 11-6 11z"/><circle cx="12" cy="10" r="2"/>',
  zoomIn: '<circle cx="11" cy="11" r="6"/><path d="M11 8v6M8 11h6M16 16l4 4"/>',
  zoomOut: '<circle cx="11" cy="11" r="6"/><path d="M8 11h6M16 16l4 4"/>',
  leaf: '<path d="M5 19c0-9 6-14 14-14 0 9-5 14-14 14z"/><path d="M5 19L14 10"/>',
  chevron: '<path d="M9 6l6 6-6 6"/>',
};
export const glyph = (name, size = 22) => `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${GLYPH[name] || ''}</svg>`;
