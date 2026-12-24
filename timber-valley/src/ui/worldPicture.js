// A small drawing of a world for the list of worlds: its season and hour, as
// many houses and trees as suit what has been built, always the same for the
// same world.
import { mulberry32 } from '../core/rng.js';

const SKY = { night: ['#1a2748', '#475a86'], dawn: ['#8fa3c4', '#ffd9ae'], day: ['#8fbfdf', '#e6efdc'], golden: ['#8fa9c4', '#ffdc9a'], dusk: ['#54568a', '#f5a878'] };
const LAND = { spring: ['#8fae62', '#7a9c54', '#5f8a4c'], summer: ['#7f9f52', '#6b8f4a', '#4c7a45'], autumn: ['#b39a55', '#9c8449', '#6d7440'], winter: ['#e6ecf4', '#d3dcea', '#aebfd2'] };
const CROWN = { spring: ['#7fae5a', '#e9a9b8', '#5f9450'], summer: ['#5f9450', '#6fa052', '#4a8050'], autumn: ['#d98a3c', '#c8643a', '#dcb04a'], winter: ['#dfe7f1', '#6f8f86', '#c6d3e2'] };

export function worldPicture(w, light) {
  const r = mulberry32((w.seed ^ 0x51ed) >>> 0), [a, b] = SKY[light], land = LAND[w.season], crown = CROWN[w.season], id = `wp${(w.seed >>> 0).toString(36)}${light}${w.season}`;
  const hill = (y, amp, c) => { const p = [`M0 ${y + r() * amp}`]; for (let x = 20; x <= 120; x += 20) p.push(`Q${x - 10} ${(y - r() * amp).toFixed(1)} ${x} ${(y + (r() - 0.5) * amp).toFixed(1)}`); return `<path d="${p.join(' ')}V90H0Z" fill="${c}"/>`; };
  const spruce = (x, y, s, c) => `<path d="M${x} ${y - 17 * s}l${5 * s} ${9 * s}h-${2 * s}l${4 * s} ${8 * s}h-${14 * s}l${4 * s} -${8 * s}h-${2 * s}z" fill="${c}"/>`;
  const round = (x, y, s, c) => `<path d="M${x} ${y}v-${7 * s}" stroke="#5d4433" stroke-width="${1.6 * s}"/><circle cx="${x}" cy="${y - 10 * s}" r="${5 * s}" fill="${c}"/>`;
  const tree = (x, y, s) => (r() < 0.5 ? spruce(x, y, s, w.season === 'winter' ? '#7f9c98' : '#3f6b4c') : round(x, y, s, crown[Math.floor(r() * 3)]));
  const lit = light === 'night' || light === 'dusk' ? '#ffd27a' : '#cfe0e4', roof = w.season === 'winter' ? '#eef2f8' : '#8f4a34';
  const house = (x, y, s) => `<path d="M${x - 7 * s} ${y}v-${7 * s}h${14 * s}v${7 * s}z" fill="#c08a55"/><path d="M${x - 9 * s} ${y - 6.5 * s}L${x} ${y - 14 * s}L${x + 9 * s} ${y - 6.5 * s}z" fill="${roof}"/><path d="M${x - 1.6 * s} ${y}v-${4.6 * s}h${3.2 * s}v${4.6 * s}z" fill="#5d3d29"/><path d="M${x + 2.8 * s} ${y - 5 * s}h${2.6 * s}v${2.4 * s}h-${2.6 * s}z" fill="${lit}"/>`;
  const homes = w.buildings > 40 ? 3 : w.buildings > 12 ? 2 : w.buildings > 0 ? 1 : 0, spots = [[62, 72, 1.25], [34, 66, 0.9], [92, 65, 0.85]];
  const far = Array.from({ length: 11 }, (_, i) => tree(4 + i * 11 + r() * 5, 53 + r() * 4, 0.62)).join('');
  const near = [10, 22, 47, 78, 104, 114].slice(0, 6 - homes).map((x) => tree(x + r() * 4, 74 + r() * 8, 1.05 + r() * 0.3)).join('');
  return `<svg class="world-pic" viewBox="0 0 120 90" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><linearGradient id="${id}" x2="0" y2="1"><stop stop-color="${a}"/><stop offset=".75" stop-color="${b}"/></linearGradient></defs><path d="M0 0h120v90H0z" fill="url(#${id})"/><circle cx="${88 + r() * 12}" cy="17" r="5.5" fill="${light === 'night' ? '#f4f1df' : '#fff3cf'}"/>${w.place === 'alpine' ? '<path d="M-5 56L28 20L50 44L74 14L125 58z" fill="#8b9bb2"/><path d="M28 20l-8 9 6-1 4 4 5-3 2 1zM74 14l-10 13 7-2 5 5 6-4 4 2z" fill="#f2f5fa"/>' : ''}${hill(50, 7, land[2])}${far}${hill(59, 5, land[1])}${spots.slice(0, homes).reverse().map((h) => house(...h)).join('')}${w.place === 'meadow' ? '<path d="M0 78Q40 70 70 80T120 76V90H0z" fill="#7fb0c4"/>' : hill(76, 3, land[0])}${near}</svg>`;
}
