// The Build panel's cards, and the page about one building (systems/buildbook.js).
import { BUILDING_BY_ID } from '../data/buildings.js';
import { ITEM_BY_ID } from '../data/items.js';
import { SPECIES_BY_ID } from '../data/species.js';
import { RECIPE_BY_ID } from '../data/recipes.js';
import { howKnown, opensUp, standing } from '../systems/buildbook.js';
import { GRADES, bestStock } from '../systems/quality.js';
import { isKnown } from '../systems/progress.js';
import { thumbnail } from '../world/world.js';
import { glyph, itemIcon } from './icons.js';
import { isTimber } from '../systems/stack.js';
import { needChip } from './needs.js';

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const name = (id) => ITEM_BY_ID[id].name;
const FOR = { nursery: 'Young trees near it grow twice as fast.', tower: 'Shows every landmark in the valley.', mill: 'Saws twice as fast as a sawmill.' };
export const bar = (st) => `<div class="b-bar" role="img" aria-label="${st.have} of ${st.need} materials"><i style="width:${Math.round(st.have / Math.max(1, st.need) * 100)}%"></i></div>`;
const woods = (ui, b, options, mat) => (b.slot && options.length ? `<div class="modebar-row scrollrow">${options.map((sp) => `<button class="mat-chip${sp === mat ? ' on' : ''}${standing(ui.game.state, b, sp).ready ? '' : ' short'}" data-a="mat" data-id="${b.id}" data-mat="${sp}" aria-pressed="${sp === mat}" title="${esc(SPECIES_BY_ID[sp].short)}"><i style="background:${SPECIES_BY_ID[sp].wood}"></i>${esc(SPECIES_BY_ID[sp].short)}</button>`).join('')}</div>` : '');
const grade = (s, b, mat) => { const g = mat && !b.module ? bestStock(s, mat) : 0; return g ? `<div class="grade-note g${g}">${GRADES[g]} ${esc(SPECIES_BY_ID[mat].short.toLowerCase())} will be used</div>` : ''; };
const buttons = (s, b, st, mat) => `<div class="b-acts"><button class="pill go" data-a="place" data-id="${b.id}" data-mat="${mat || ''}" ${st.ready ? '' : 'disabled'}>Build${st.ready ? `<span class="build-name"> ${esc(b.name)}</span>` : ''}</button>${b.module || st.ready ? '' : `<button class="pill${s.track?.id === b.id ? ' on' : ''}" data-a="track" data-id="${b.id}" data-mat="${mat || ''}" aria-pressed="${s.track?.id === b.id}">${s.track?.id === b.id ? 'Tracking' : 'Track'}</button>`}</div>`;

// How much of the timber it takes is lying at home, while something is short.
const homeLine = (st) => { if (st.ready) return ''; const has = st.rows.filter((r) => isTimber(r.id) && r.have > 0).map((r) => `${r.have} ${ITEM_BY_ID[r.id].name.toLowerCase()}${r.have > 1 ? 's' : ''}`); return has.length ? `<p class="b-home">At home: ${esc(has.join(', '))}</p>` : ''; };
export function buildCard(ui, b) {
  const s = ui.game.state, { options, mat } = ui.woodFor(b), st = standing(s, b, mat), n = b.module ? s.modules.filter((x) => x.m === b.id).length : s.buildings.filter((x) => x.type === b.id).length;
  const reqs = st.rows.map((r) => needChip(r.id, r.have, r.need)).join('');
  const pic = `<img alt="" loading="lazy" src="${thumbnail('building', b.id, mat)}">`;
  return `<div class="bcard${st.ready ? '' : ' cant'}${s.track?.id === b.id ? ' tracked' : ''}">${b.module ? `<div class="thumb">${pic}</div>` : `<button class="thumb" data-a="about" data-id="${b.id}" aria-label="About the ${esc(b.name.toLowerCase())}">${pic}</button>`}<div class="bc">
    <h4>${esc(b.name)}${ui.fresh.has(b.id) && !b.module ? '<span class="new-tag">NEW</span>' : ''}</h4><p>${esc(b.desc)}</p>${woods(ui, b, options, mat)}<div class="reqs">${reqs}</div>${homeLine(st)}${ui.growsNote(Object.fromEntries(st.rows.map((r) => [r.id, r.need])))}${grade(s, b, mat)}
    ${n ? `<div class="owned">${n} built</div>` : ''}${buttons(s, b, st, mat)}${b.module ? '' : `<button class="b-more" data-a="about" data-id="${b.id}">More about it</button>`}</div></div>`;
}
// Something further on. It has its name and its picture, unless it is one of
// the valley's own surprises: those have a hint.
export function laterCard(ui, b) {
  const how = howKnown(ui.game.state, b), n = how.of ? ` · ${how.n} of ${how.of}` : '';
  if (how.shy) return `<div class="bcard later shy"><div class="thumb" aria-hidden="true">?</div><div class="bc"><h4>Not yet known</h4><p>${esc(how.t)}.</p></div></div>`;
  return `<button class="bcard later" data-a="about" data-id="${b.id}"><span class="thumb"><img alt="" loading="lazy" src="${thumbnail('building', b.id, b.slot?.options[0])}"></span><span class="bc"><b class="h4">${esc(b.name)}</b><span class="b-how">${glyph('lock', 14)}${esc(how.t)}${n}</span></span></button>`;
}

export function buildPage(ui, id) {
  const s = ui.game.state, b = BUILDING_BY_ID[id], { options, mat } = ui.woodFor(b), st = standing(s, b, mat), up = opensUp(s, b), known = isKnown(s, b), tracked = s.track?.id === id;
  const rows = st.rows.map((r) => { const left = r.need - r.have, f = r.from; return `<li class="${left > 0 ? 'short' : 'has'}"><span class="ico">${itemIcon(r.id)}</span><span class="b-n"><b>${esc(name(r.id))}</b><small>${left > 0 ? esc(f.t) : isTimber(r.id) ? 'On the stack at home' : 'You have these'}</small></span><span class="b-q"><span><b>${r.have}</b> / ${r.need}</span><small>${left > 0 ? `${left} more` : glyph('check', 15)}</small></span>${left > 0 && f.ready && known ? `<button class="pill" data-a="makeit" data-id="${f.recipe}" data-n="${Math.ceil(left / RECIPE_BY_ID[f.recipe].out[r.id])}">Make</button>` : ''}</li>`; }).join('');
  const what = [b.station && up.things.length ? 'A place to make things' : '', FOR[b.effect] ?? '', b.bed ? 'Somewhere to sleep until morning.' : '', b.light ? 'Gives light after dark.' : '', b.seat ? 'Somewhere to sit.' : ''].filter(Boolean);
  return `<div class="b-page"><button class="b-back" data-a="about" data-id="">${glyph('back', 16)}All buildings</button>
    <div class="b-pic"><img alt="" src="${thumbnail('building', id, mat)}"></div><h3>${esc(b.name)}</h3><p>${esc(b.desc)}</p>
    ${st.how ? `<div class="b-first">${glyph('lock', 16)}<span><b>First</b> ${esc(st.how.t)}${st.how.of ? `: ${st.how.n} of ${st.how.of}` : ''}.</span></div>` : ''}
    <h4 class="section-t">What it needs</h4>${bar(st)}${known ? woods(ui, b, options, mat) : ''}<ul class="b-needs">${rows}</ul>${ui.growsNote(Object.fromEntries(st.rows.map((r) => [r.id, r.need])))}${grade(s, b, mat)}
    ${what.length || up.things.length ? `<h4 class="section-t">What it gives</h4>${what.length ? `<p>${esc(what.join(what[0].endsWith('.') ? ' ' : '. '))}</p>` : ''}${up.things.length ? `<div class="b-things">${up.things.map((t) => `<span><span class="ico">${itemIcon(t)}</span>${esc(name(t))}</span>`).join('')}</div>` : ''}` : ''}
    ${up.next.length ? `<h4 class="section-t">What it leads to</h4><div class="b-next">${up.next.map((q) => `<button data-a="about" data-id="${q.id}"><img alt="" src="${thumbnail('building', q.id, q.slot?.options[0])}"><span>${esc(q.name)}</span></button>`).join('')}</div>` : ''}
    <div class="b-foot"><button class="pill${tracked ? ' on' : ''}" data-a="track" data-id="${id}" data-mat="${mat || ''}" aria-pressed="${tracked}">${tracked ? 'Tracking' : 'Track this'}</button><button class="pill go" data-a="place" data-id="${id}" data-mat="${mat || ''}" ${st.ready ? '' : 'disabled'}>Build</button></div></div>`;
}
