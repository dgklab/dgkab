// The Trade panel: the two offers, and then the days of whichever trade one has
// taken (systems/trade.js, producer.js, artisan.js). Markup and presses only.
import { WAYS, RANKS, CUSTOMERS, GOODS, CARTS, ROADS, TERMS, TRUST } from '../data/trade.js';
import { FORMS, FINISHES, TOUCHES, GUEST_BY_ID, FAIRS } from '../data/artisan.js';
import { WOOD, TRAITS, MORE } from '../data/wood.js';
import { TRADE_LOOK } from '../data/tradeFolk.js';
import { SPECIES_BY_ID } from '../data/species.js';
import { ITEM_BY_ID } from '../data/items.js';
import * as tr from '../systems/trade.js';
import * as pr from '../systems/producer.js';
import * as ar from '../systems/artisan.js';
import * as gr from '../systems/great.js';
import { BUILDING_BY_ID } from '../data/buildings.js';
import { hasAll, count } from '../systems/progress.js';
import { portraitOf, thumbnail } from '../world/world.js';
import { glyph, itemIcon } from './icons.js';

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const short = (sp) => SPECIES_BY_ID[sp].short, cap = (s) => s[0].toUpperCase() + s.slice(1), coin = (n) => `<span class="coin">${itemIcon('coin')}<b>${n}</b></span>`;
const face = (who) => `<img class="t-face" alt="" src="${portraitOf(TRADE_LOOK[who])}">`;
const dots = (n, of = 5) => `<span class="t-dots" aria-hidden="true">${Array.from({ length: of }, (_, i) => `<i class="${i < Math.floor(n) ? 'on' : i < n ? 'half' : ''}"></i>`).join('')}</span>`;
const bar = (n, of, label) => `<div class="b-bar" role="img" aria-label="${esc(label)}"><i style="width:${Math.round(Math.min(1, n / Math.max(1, of)) * 100)}%"></i></div>`;
const goodName = (key) => { const { sp, kind } = pr.split(key); return `${short(sp)} ${GOODS[kind].name}`; };
const chip = (a, id, on, html, extra = '') => `<button class="mat-chip${on ? ' on' : ''}" data-a="${a}" data-id="${esc(id)}" aria-pressed="${!!on}" ${extra}>${html}</button>`;
const wood = (sp) => `<i style="background:${SPECIES_BY_ID[sp].wood}"></i>${esc(short(sp))}`;
const mins = (sec) => (sec < 50 ? 'soon' : `${Math.ceil(sec / 60)} min`);
export const piecePic = (p) => thumbnail('piece', JSON.stringify({ form: p.form, wood: p.wood, finish: p.finish, touch: p.touch }));
export const voices = (p) => ar.voiceOf(p).map(({ v, k }) => `<span class="voice${k >= 2 ? ' strong' : ''}">${v}</span>`).join('');

// ---------- The two letters
function offers(ui, st) {
  const way = st.look, t = tr.tradeOf(ui.game.state);
  if (way) {
    const w = WAYS[way];
    return `<div class="b-page"><button class="b-back" data-a="t-look" data-id="">${glyph('back', 16)}Both letters</button><div class="t-letter">${face(way === 'timber' ? 'berit' : 'edla')}<div><h3>${esc(w.name)}</h3><small>${esc(w.by)}, ${esc(w.role)}</small></div></div><p class="q">“${esc(w.letter)}”</p>
      <h4 class="section-t">What the days are like</h4><ul class="t-days">${w.days.map((d) => `<li>${esc(d)}</li>`).join('')}</ul><p>${esc(w.likes)}</p><h4 class="section-t">To begin with</h4><p>${esc(w.first)}</p><p class="t-calm">You can change your mind whenever you like. What you have learned and built stays with you, and everything else in the valley goes on as before.</p>
      <div class="b-foot"><button class="pill go" data-a="t-take" data-id="${way}">${t.taken?.[way] ? 'Go back to this' : 'Take this up'}</button></div></div>`;
  }
  const from = { timber: ['sawmill', 'pine'], artisan: ['market_stall', 'pine'] };
  return `<p class="t-lead">${t.way ? 'Two ways to make a living from the same forest.' : 'Two letters, on the same day, about the same forest. Look into both before you answer. There is no hurry.'}</p><div class="t-two">${Object.entries(WAYS).map(([id, w]) => `<button class="t-way" data-a="t-look" data-id="${id}"><img alt="" src="${thumbnail('building', ...from[id])}"><span class="t-by">${face(id === 'timber' ? 'berit' : 'edla')}<small>${esc(w.by)}, ${esc(w.role)}</small></span><b class="h4">${esc(w.name)}</b><span>${esc(w.likes)}</span><em>${t.way === id ? 'This is your trade' : 'Look into it'}</em></button>`).join('')}</div>${t.way ? '' : '<p class="t-calm">Neither is needed for anything else in the valley. The letters stay here.</p>'}`;
}

// ---------- The way ahead
function path(ui) {
  const s = ui.game.state, t = tr.tradeOf(s), ways = Object.keys(WAYS).filter((w) => tr.inTrade(s, w));
  const one = (way) => {
    const n = t.rank[way], next = tr.nextRank(s, way);
    return `<h4 class="section-t">${esc(WAYS[way].title)}</h4><div class="t-rank"><b class="h4">${esc(RANKS[way][n].name)}</b><small>Step ${n + 1} of ${RANKS[way].length}</small></div>${next ? `<div class="t-next"><span>Next: <b>${esc(next.name)}</b></span>${next.ask.map((a) => `<div class="t-ask"><span>${esc(cap(a.words))}</span><b>${a.n} / ${a.of}</b>${bar(a.n, a.of, `${a.n} of ${a.of} ${a.words}`)}</div>`).join('')}<small>It opens: ${esc(next.gives.join(' · '))}.</small></div>` : '<p>There is no step above this one. People say your name when they mean the thing itself.</p>'}<details class="book"><summary>What you have so far</summary><ul class="t-days">${RANKS[way].slice(0, n + 1).flatMap((r) => r.gives).map((g) => `<li>${esc(g)}</li>`).join('')}</ul></details>`;
  };
  const both = tr.canBoth(s) ? `<h4 class="section-t">Both under one roof</h4><p>You know enough to take up ${esc(WAYS[tr.other(t.way)].name.replace(/^The /, 'the '))} beside this. Each half will be a little smaller: one customer and two visitors fewer at a time.</p><button class="pill" data-a="t-both">Run both</button>` : t.both ? `<h4 class="section-t">Both under one roof</h4><p>You run both. If you would rather give one of them your whole day, choose it.</p><div class="b-acts">${ways.map((w) => `<button class="pill" data-a="t-one" data-id="${w}">Only ${esc(WAYS[w].name.replace(/^The /, 'the '))}</button>`).join('')}</div>` : '';
  return `${ways.map(one).join('')}${both}<h4 class="section-t">Another way?</h4><p>Both letters are still here. Steps you have taken are kept, whichever way you go.</p><button class="pill" data-a="t-letters">Read the letters again</button>`;
}

// ---------- Timber
const fetch = (s, o) => { const q = pr.bagFor(s, o); return q ? `<button class="pill" data-a="t-bring" data-id="${q.key}" data-n="${q.n}">Bring in ${q.n} ${esc(goodName(q.key).toLowerCase())}</button>` : ''; };
const need = (o) => `${TRAITS[o.trait]} ${o.min} or more`;
const canWood = (s, o) => Object.keys(WOOD).filter((sp) => s.seen[`${sp}_log`] && pr.traitOf(`${sp}:${o.kind}`, o.trait) >= o.min);
function orders(ui, st) {
  const s = ui.game.state, t = s.trade.timber;
  const mine = t.orders.map((o) => {
    const on = t.trips.reduce((a, q) => a + q.goods.reduce((b, g) => b + (g.o === o.id ? g.n : 0), 0), 0), have = pr.suits(s, o).reduce((a, q) => a + q.n, 0), days = o.by - s.time.day;
    return `<div class="t-card"><div class="t-letter">${face(o.c)}<div><b>${esc(CUSTOMERS[o.c].name)}</b><small>${o.left} ${esc(GOODS[o.kind].name)} left · ${esc(ROADS[CUSTOMERS[o.c].road].name)}</small></div>${coin(o.pay)}</div>${bar(o.n - o.left, o.n, `${o.n - o.left} of ${o.n} delivered`)}<div class="t-line">${esc(need(o))}. ${on ? `${on} on the way.` : have ? `${Math.min(have, o.left)} ready in the yard.` : 'Nothing that suits in the yard yet.'} ${days >= 0 ? (days === 0 ? 'Hoped for today.' : `Hoped for within ${days} ${days === 1 ? 'day' : 'days'}.`) : 'No longer in a hurry. It is still welcome.'}</div>${fetch(s, o)}${o.left === o.n && !on ? `<button class="b-more" data-a="t-back" data-id="${o.id}">Say you cannot after all</button>` : ''}</div>`;
  }).join('');
  const news = t.offers.map((o) => {
    const c = CUSTOMERS[o.c], open = st.offer === o.id, woods = canWood(s, o);
    return `<div class="t-card new"><div class="t-letter">${face(o.c)}<div><b>${esc(c.name)}</b><small>${esc(c.role)} · ${esc(TRUST[Math.floor(pr.trustOf(s, o.c))])}</small></div>${dots(pr.trustOf(s, o.c))}</div><p class="q">“${esc(pr.wordsOf(o))}”</p><div class="t-line"><b>${o.n} ${esc(GOODS[o.kind].name)}</b>. ${esc(need(o))}: ${woods.length ? esc(woods.map((w) => short(w).toLowerCase()).join(', ')) : 'no wood you have met so far'}.</div>
      ${open ? `<div class="t-terms">${Object.entries(TERMS).map(([id, q]) => { const ok = pr.willing(s, o, id); return `<button data-a="t-terms" data-id="${o.id}" data-n="${id}" ${ok ? '' : 'disabled'}><span><b>${esc(q.name)}</b><small>${ok ? esc(q.note) : `When they know you better: “${esc(TRUST[q.need])}”`}</small></span>${coin(pr.offerPay(o, id))}</button>`; }).join('')}</div>` : ''}
      <div class="b-acts"><button class="pill go" data-a="t-offer" data-id="${open ? '' : o.id}">${open ? 'Close' : 'Answer'}</button><button class="pill" data-a="t-no" data-id="${o.id}">Not this time</button></div></div>`;
  }).join('');
  return `${mine ? `<h4 class="section-t">Promised</h4>${mine}` : ''}<h4 class="section-t">Asking for you</h4>${news || '<p class="empty">Nobody just now. They write when they need something.</p>'}`;
}
function yard(ui) {
  const s = ui.game.state, t = s.trade.timber, room = pr.roomIn(s), full = pr.filled(s), stock = Object.entries(t.yard).sort(), bag = pr.bagStock(s);
  const traits = (key) => Object.keys(TRAITS).filter((k) => k !== 'ease').map((k) => `<span>${TRAITS[k]} <b>${pr.traitOf(key, k)}</b></span>`).join('');
  const rows = stock.map(([key, n]) => {
    const { sp, kind } = pr.split(key), acts = [];
    if (kind === 'log' && pr.hasShed(s, 'sawmill')) acts.push(`<button class="pill" data-a="t-saw" data-id="${sp}" data-n="plank">Saw planks</button>`, ...(n > 1 ? [`<button class="pill" data-a="t-saw" data-id="${sp}" data-n="beam">Square beams</button>`] : []));
    for (const k of pr.makeable(s)) if (GOODS[k].from === kind) { const c = pr.canBatch(s, sp, k); acts.push(`<button class="pill" data-a="t-batch" data-id="${sp}" data-n="${k}" ${c.ok ? '' : `disabled title="${esc(c.why)}"`}>${esc({ dry: 'Season', floor: 'Plane to floor', treated: 'Treat', frame: 'Join frames' }[k])}${c.ok ? ` ${c.n}` : ''}</button>`); }
    if (GOODS[kind].item) acts.push(`<button class="b-more" data-a="t-take-out" data-id="${key}">Take back</button>`);
    return `<div class="t-stock"><div class="t-line"><i class="sw" style="background:${SPECIES_BY_ID[sp].wood}"></i><b>${n}</b> ${esc(goodName(key))}</div><div class="t-traits">${traits(key)}</div><div class="t-acts">${acts.join('')}</div></div>`;
  }).join('');
  const racks = t.racks.map((r) => `<div class="t-line rack"><span>${r.n} ${esc(goodName(`${r.sp}:${r.kind}`))}</span><small>${mins(r.left)}</small><button class="pill${r.again ? ' on' : ''}" data-a="t-again" data-id="${r.id}" aria-pressed="${!!r.again}">Keep going</button></div>`).join('');
  const sheds = ['drying_shed', 'treatment_shed', 'warehouse'].filter((q) => pr.hasShed(s, q)).map((q) => `${{ drying_shed: 'Drying', treatment_shed: 'Treating', warehouse: 'Joining' }[q]}: ${t.racks.filter((r) => GOODS[r.kind].shed === q).length} of ${pr.racksIn(s, q)} racks`);
  return `<div class="t-top"><span>Room in the yard</span><b>${full} / ${room}</b></div>${bar(full, room, `${full} of ${room}`)}${rows || '<p class="empty">The yard is empty. Bring something in from your bag.</p>'}${sheds.length ? `<h4 class="section-t">In the sheds</h4><p class="t-calm">${esc(sheds.join(' · '))}</p>${racks}` : ''}
    <h4 class="section-t">In your bag</h4>${bag.length ? `<div class="t-bag">${bag.map((q) => `<button data-a="t-bring" data-id="${q.key}"><span class="ico">${itemIcon(q.item)}</span><span><b>${q.n}</b> ${esc(ITEM_BY_ID[q.item].name)}</span><em>Bring in</em></button>`).join('')}</div>` : '<p class="empty">No timber in your bag. The forest has some.</p>'}${pr.crewLogs(s) ? `<p class="t-calm">The thinning crew brings ${pr.crewLogs(s)} logs every morning, from the trees you have let grow.</p>` : ''}`;
}
const picks = (s, st) => { const out = {}; for (const o of s.trade.timber.orders) { const list = pr.suits(s, o), want = st.pick?.[o.id]; if (want === 'none') continue; out[o.id] = list.some((q) => q.key === want) ? want : list[0]?.key; } return out; };
function roads(ui, st) {
  const s = ui.game.state, t = s.trade.timber, carts = pr.cartsHere(s), rank = s.trade.rank.timber, cart = carts.find((c) => c.id === st.cart) ?? carts.find((c) => !c.out) ?? carts[0], roadsNow = cart.roads.filter((r) => ROADS[r].rank <= rank), chosen = picks(s, st);
  const road = roadsNow.includes(st.road) ? st.road : roadsNow.find((r) => pr.plan(s, cart.id, r, chosen).goods.length) ?? roadsNow[0], p = pr.plan(s, cart.id, road, chosen), here = t.orders.filter((o) => CUSTOMERS[o.c].road === road);
  const list = here.map((o) => { const fit = pr.suits(s, o), g = p.goods.find((q) => q.o === o.id), no = pr.wontDo(s, o); return `<div class="t-card"><div class="t-letter">${face(o.c)}<div><b>${esc(CUSTOMERS[o.c].name)}</b><small>${o.left} ${esc(GOODS[o.kind].name)} · ${esc(need(o))}</small></div>${g ? `<span class="t-on">${g.n} on</span>` : ''}</div>${fit.length ? `<div class="modebar-row scrollrow">${fit.map((q) => chip('t-pick', `${o.id}|${q.key}`, chosen[o.id] === q.key, `${wood(pr.split(q.key).sp)} <small>${q.n}${q.cares ? ' · they will notice' : ''}</small>`)).join('')}${chip('t-pick', `${o.id}|none`, st.pick?.[o.id] === 'none', 'Wait')}</div>` : `<div class="t-line">${no.length ? `The ${esc(no.map((k) => short(pr.split(k).sp).toLowerCase()).join(' and '))} in the yard is not enough for this.` : `No ${esc(GOODS[o.kind].name)} in the yard yet.`}</div>`}${fetch(s, o)}</div>`; }).join('');
  const out = t.trips.map((q) => `<div class="t-line rack"><span>${esc(CARTS[q.cart].name)}, ${esc(ROADS[q.road].name.toLowerCase().replace(/^(coast|river)/, 'the $1'))}</span><small>${q.left < 50 ? 'back soon' : `back in ${mins(q.left)}`}</small></div>`).join('');
  const buy = Object.entries(CARTS).filter(([id]) => !t.carts[id]).map(([id, c]) => `<div class="t-card"><b>${esc(c.name)}</b><p>${esc(c.desc)} Room for ${c.room}.</p>${c.rank <= rank ? `<button class="pill go" data-a="t-cart-buy" data-id="${id}" ${tr.coins(s) >= c.cost ? '' : 'disabled'}>Buy for ${c.cost} coins</button>` : `<span class="b-how">${glyph('lock', 14)}As a ${esc(RANKS.timber[c.rank].name)}</span>`}</div>`).join('');
  return `<div class="modebar-row scrollrow">${carts.map((c) => chip('t-cart', c.id, c.id === cart.id, `${esc(c.name)} <small>${c.out ? 'away' : pr.roomOn(s, c.id)}</small>`)).join('')}</div><div class="modebar-row scrollrow">${roadsNow.map((r) => chip('t-road', r, r === road, esc(ROADS[r].name))).join('')}</div>
    ${list || '<p class="empty">Nobody along this road is waiting for anything.</p>'}<div class="t-top"><span>On the cart</span><b>${p.space} / ${p.room}</b></div>${bar(p.space, p.room, `${p.space} of ${p.room}`)}<p class="t-calm">${p.hire ? `The trip costs ${p.hire}, full or not.` : 'It costs nothing.'} ${p.goods.length > 1 ? 'Two birds, one road.' : ''}</p><button class="pill go wide" data-a="t-send" data-id="${cart.id}" data-n="${road}" ${p.goods.length && !cart.out && tr.coins(s) >= p.hire ? '' : 'disabled'}>${cart.out ? 'It is out on the road' : tr.coins(s) < p.hire && p.goods.length ? 'Not enough for the hire' : 'Send it off'}</button>
    ${out ? `<h4 class="section-t">On the road</h4>${out}` : ''}${buy ? `<h4 class="section-t">Carts</h4>${buy}` : ''}`;
}
function people(ui, st) {
  const s = ui.game.state, t = s.trade.timber, max = pr.agreementsAt(s);
  return `${max ? `<p class="t-calm">Standing agreements: ${t.standing.length} of ${max}. They fetch it themselves every morning, if it is there.</p>` : ''}${pr.customersNow(s).map((c) => {
    const q = CUSTOMERS[c], have = t.standing.find((x) => x.c === c), may = max && pr.mayAgree(s).includes(c) && t.standing.length < max, keys = may ? pr.canAgreeOn(s, c) : [];
    return `<div class="t-card"><div class="t-letter">${face(c)}<div><b>${esc(q.name)}</b><small>${esc(q.role)} · ${esc(ROADS[q.road].name)}</small></div>${dots(pr.trustOf(s, c))}</div><div class="t-line">${esc(TRUST[Math.floor(pr.trustOf(s, c))])}. ${t.done[c] ? `Notices ${esc(TRAITS[q.cares].toLowerCase())}.` : ''}</div>${have ? `<div class="t-line rack"><span>${have.n} ${esc(goodName(have.key))} each morning</span><button class="pill" data-a="t-end" data-id="${c}">End it</button></div>` : may ? (keys.length ? `<div class="t-line">They would like something every morning:</div><div class="modebar-row scrollrow">${keys.map((k) => chip('t-agree', `${c}|${k}`, false, `${wood(pr.split(k).sp)} <small>${esc(GOODS[pr.split(k).kind].name)}</small>`)).join('')}</div>` : '<div class="t-line">They would sign an agreement, if there were something in the yard for them.</div>') : ''}</div>`;
  }).join('')}`;
}

// ---------- The maker
const draft = (s, st) => { const forms = ar.formsNow(s), fin = ar.finishesNow(s), to = ar.touchesNow(s), d = st.draft ??= { form: 'spoon', wood: 'pine', finish: 'wax', touch: 'plain' }; if (!forms.includes(d.form)) d.form = forms[0]; if (!fin.includes(d.finish)) d.finish = fin[0]; if (!to.includes(d.touch)) d.touch = to[0]; return d; };
function bench(ui, st) {
  const s = ui.game.state, d = draft(s, st), c = s.trade.craft;
  if (st.turning) {
    const t = ar.turnFor(s, d.form, d.wood);
    return `<div class="b-page t-turn"><div class="b-pic"><img alt="" src="${piecePic(d)}"></div><h3>${esc(t.text)}</h3>${t.ways.map(([label, v], i) => `<button class="t-choice" data-a="t-make" data-n="${i}"><b>${esc(label)}</b><small>${v.map((q) => MORE[q]).join(' and ')}</small></button>`).join('')}<button class="b-more" data-a="t-unturn">Put it down again</button></div>`;
  }
  if (st.made) {
    const p = c.pieces.find((q) => q.id === st.made.id);
    if (p) return `<div class="b-page t-turn"><div class="b-pic"><img alt="" src="${piecePic(p)}"></div>${st.made.design ? '<span class="t-new">A design of your own</span>' : ''}<h3>${esc(ar.nameOf(p))}</h3><p>${esc(`${FORMS[p.form].name} in ${short(p.wood).toLowerCase()}, ${FINISHES[p.finish].name.toLowerCase()}, ${ar.tail(p)}.`)}</p><div class="t-voices">${voices(p)}</div><div class="b-acts"><button class="pill go" data-a="t-more">Make another</button><button class="pill" data-a="t-tab" data-id="fairs">To the markets</button></div></div>`;
  }
  const row = (title, a, list, on, html) => `<h4 class="section-t">${title}</h4><div class="modebar-row scrollrow">${list.map((id) => chip(a, id, id === on, html(id))).join('')}</div>`, f = FORMS[d.form], woods = Object.keys(WOOD).filter((sp) => s.seen[`${sp}_log`]), takes = ar.takes(d.form, d.wood, d.finish), can = ar.canMake(s, d.form, d.wood, d.finish, d.touch), next = Object.values(FORMS).find((q) => q.rank > s.trade.rank.artisan), w = WOOD[d.wood], fit = ar.suitsForm(d.form, d.wood);
  return `<div class="t-bench"><div class="b-pic"><img alt="${esc(`${f.name} in ${short(d.wood)}`)}" src="${piecePic(d)}"></div><div class="t-voices">${voices(d)}</div></div>
    ${row('What', 't-form', ar.formsNow(s), d.form, (id) => esc(FORMS[id].name))}${row('Wood', 't-wood', woods, d.wood, wood)}
    <p class="t-line">${esc(w.note)} A ${esc(f.name.toLowerCase())} asks for ${esc(f.asks.map((a) => TRAITS[a].toLowerCase()).join(' and '))}: ${fit >= 4 ? 'this is made for it.' : fit >= 3 ? 'this will do well.' : 'this is not what it is best at.'}</p>
    ${row('Surface', 't-finish', ar.finishesNow(s), d.finish, (id) => esc(FINISHES[id].name))}<p class="t-line">${esc(FINISHES[d.finish].note)}</p>${row('Touch', 't-touch', ar.touchesNow(s), d.touch, (id) => esc(TOUCHES[id].name))}<p class="t-line">${esc(TOUCHES[d.touch].note)}</p>
    <div class="reqs">${Object.entries(takes).map(([id, n]) => `<span class="req${count(s, id) < n ? ' short' : ''}"><span class="mini">${itemIcon(id)}</span><b>${count(s, id)}</b>/${n} ${esc(ITEM_BY_ID[id].name)}</span>`).join('')}</div>
    ${next ? `<p class="t-calm">As a ${esc(RANKS.artisan[next.rank].name)} you will know how to make a ${esc(next.name.toLowerCase())}, too.</p>` : ''}<div class="b-foot"><button class="pill go" data-a="t-start" ${can.ok ? '' : 'disabled'}>${can.ok ? 'Begin' : esc(can.why)}</button></div>`;
}
function fairs(ui, st) {
  const s = ui.game.state, c = s.trade.craft, max = ar.tableAt(s); st.table = (st.table ?? []).filter((id) => c.pieces.some((p) => p.id === id)).slice(0, max);
  if (!st.table.length && !st.touched) st.table = c.pieces.slice(0, max).map((p) => p.id);
  const list = ar.fairsNow(s).map((f) => `<div class="t-fair" style="--sky:${f.sky};--cloth:${f.cloth}"><div><b class="h4">${esc(f.name)}</b><p>${esc(f.line)}</p>${f.open ? '' : `<span class="b-how">${glyph('lock', 14)}As a ${esc(RANKS.artisan[f.rank].name)}</span>`}</div><button class="pill go" data-a="t-go" data-id="${f.id}" ${f.open && !f.been && st.table.length ? '' : 'disabled'}>${f.been ? (f.season === null ? 'Again tomorrow' : 'Until next year') : 'Go there'}</button></div>`).join('');
  return `<h4 class="section-t">On your table · ${st.table.length} of ${max}</h4>${c.pieces.length ? `<div class="t-pieces">${c.pieces.map((p) => `<button class="t-piece${st.table.includes(p.id) ? ' on' : ''}" data-a="t-put" data-id="${p.id}" aria-pressed="${st.table.includes(p.id)}"><img alt="" src="${piecePic(p)}"><b>${esc(ar.nameOf(p))}</b><small>${ar.voiceOf(p).slice(0, 3).map((q) => q.v).join(', ') || 'silent'}</small></button>`).join('')}</div>` : '<p class="empty">Nothing on the shelf yet. The bench is waiting.</p>'}<h4 class="section-t">Where to</h4>${list}`;
}
function folk(ui, st) {
  const s = ui.game.state, c = s.trade.craft, known = ar.knownFor(s), met = Object.entries(c.folk).sort((a, b) => b[1].glad - a[1].glad), designs = Object.keys(c.designs);
  const asks = c.asks.map((a) => { const g = GUEST_BY_ID[a.g], fit = c.pieces.filter((p) => ar.rightFor(a, p)); return `<div class="t-card new"><div class="t-letter">${face(a.g)}<div><b>${esc(g.name)}</b><small>asks for a ${esc(FORMS[a.form].name.toLowerCase())}, ${esc(a.likes.join(' and '))}</small></div></div><p class="q">“${esc(ar.WANTS[a.text][1])}”</p>${fit.length ? `<div class="t-pieces">${fit.map((p) => `<button class="t-piece" data-a="t-give" data-id="${p.id}" data-n="${a.g}"><img alt="" src="${piecePic(p)}"><b>${esc(ar.nameOf(p))}</b><small>${ar.rightFor(a, p) === 2 ? 'This is the one' : 'Close to it'}</small></button>`).join('')}</div>` : '<div class="t-line">Nothing on your shelf is that yet.</div>'}<button class="b-more" data-a="t-lend" data-id="${a.g}">Say you cannot</button></div>`; }).join('');
  return `${known ? `<p class="t-known">People have begun to say that your things are <b>${known}</b>.</p>` : ''}${asks ? `<h4 class="section-t">Made for one person</h4>${asks}` : ''}<h4 class="section-t">People you have met</h4>${met.length ? met.map(([id, f]) => { const g = GUEST_BY_ID[id]; return `<div class="t-letter row">${face(id)}<div><b>${esc(g.name)}</b><small>${esc(g.role)}${f.has ? ` · has your ${esc(FORMS[f.has].name.toLowerCase())}` : ''}${f.told || f.glad >= 1 ? ` · likes what is ${esc(g.likes.join(' and '))}` : ''}</small></div>${f.back ? '<em>Comes back</em>' : ''}</div>`; }).join('') : '<p class="empty">You meet them at the markets.</p>'}<h4 class="section-t">Designs of your own · ${designs.length}</h4>${designs.length ? `<div class="t-voices">${designs.map((d) => `<span class="voice strong">${esc(ar.designName(d))}</span>`).join('')}</div>` : '<p class="empty">When wood, surface and touch say the same thing, it becomes a design with a name.</p>'}`;
}

// ---------- What the trade grows into: great works, and the place itself
function great(ui, st) {
  const s = ui.game.state, done = gr.greatOf(s).done, gifts = gr.greatOf(s).gifts ?? {}, c = s.trade.craft, first = (l) => [...l.filter((o) => !done[o.id]).reverse(), ...l.filter((o) => done[o.id]).reverse()], gift = (a, id) => `<button class="pill" data-a="${a}" data-id="${id}" data-gift="1">Give it to them</button>`, thanks = (id) => (gifts[id] ? ' <em>A gift from your forest.</em>' : '');
  const orders = first(gr.ordersNow(s)).map((o) => {
    if (done[o.id]) return `<div class="t-card done"><b class="h4">${esc(o.name)}</b><p>${esc(o.done)}${thanks(o.id)}</p></div>`;
    const parts = gr.partsOf(s, o), can = parts.some((p) => p.here > 0), last = parts.every((p) => p.got + p.here >= p.n);
    return `<div class="t-card new"><div class="t-letter">${face(o.by)}<div><b class="h4">${esc(o.name)}</b><small>${esc(CUSTOMERS[o.by].name)}</small></div>${coin(o.pay)}</div><p class="q">“${esc(o.text)}”</p>${parts.map((p) => `<div class="t-ask"><span>${esc(cap(GOODS[p.kind].name))}, ${esc(TRAITS[p.trait].toLowerCase())} ${p.min}${p.min < 5 ? ' or more' : ''}</span><b>${p.got} / ${p.n}</b>${bar(p.got, p.n, `${p.got} of ${p.n}`)}</div>`).join('')}<div class="b-acts"><button class="pill go" data-a="t-great" data-id="${o.id}" ${can ? '' : 'disabled'}>${can ? `Send ${parts.reduce((a, p) => a + p.here, 0)} from the yard` : 'Nothing in the yard for this yet'}</button>${last ? gift('t-great', o.id) : ''}</div></div>`;
  }).join('');
  const shows = first(gr.showsNow(s)).map((o) => {
    if (done[o.id]) return `<div class="t-card done"><b class="h4">${esc(o.name)}</b><p>${esc(o.done)}${thanks(o.id)}</p><div class="t-hung">${(gr.greatOf(s).hung?.[o.id] ?? []).map((p) => `<img alt="${esc(ar.nameOf(p))}" src="${piecePic(p)}">`).join('')}</div></div>`;
    const open = st.show === o.id, fit = c.pieces.filter((p) => gr.fits(p, o)), set = (st.hang ?? []).filter((id) => fit.some((p) => p.id === id)), wrong = gr.amiss(o, set.map((id) => c.pieces.find((p) => p.id === id)));
    return `<div class="t-card new"><b class="h4">${esc(o.name)}</b><p>${esc(o.text)}</p><div class="t-line"><b>${o.n} pieces</b>${o.voice ? `, all of them <b>${o.voice}</b>` : o.voices ? `, each of them <b>${o.voices.join('</b> or <b>')}</b>` : ''}. ${esc(o.needs)}.${o.voices?.includes('cool') && !pr.hasShed(s, 'finishing_studio') ? ' <b>Cool</b> comes from the surfaces of a Finishing Studio.' : ''}</div>${open ? `${fit.length ? `<div class="t-pieces">${fit.map((p) => `<button class="t-piece${set.includes(p.id) ? ' on' : ''}" data-a="t-hang-put" data-id="${p.id}" data-n="${o.n}" aria-pressed="${set.includes(p.id)}"><img alt="" src="${piecePic(p)}"><b>${esc(ar.nameOf(p))}</b><small>${esc(short(p.wood))}, make ${p.q}</small></button>`).join('')}</div>` : `<p class="t-line">Nothing on your shelf is ${esc(o.voice ?? o.voices?.join(' or ') ?? 'ready')} yet.</p>`}<div class="t-line">${wrong ? esc(wrong) : 'This is it. They belong together.'}</div>` : ''}<div class="b-acts">${open ? `<button class="pill go" data-a="t-hang" data-id="${o.id}" ${wrong ? 'disabled' : ''}>Let them have it</button>${wrong ? '' : gift('t-hang', o.id)}` : ''}<button class="pill" data-a="t-show" data-id="${open ? '' : o.id}">${open ? 'Close' : 'Choose pieces'}</button></div></div>`;
  }).join('');
  const later = [...(tr.inTrade(s, 'timber') && s.trade.rank.timber < 3 ? [`Great orders come to a ${RANKS.timber[3].name}.`] : []), ...(tr.inTrade(s, 'artisan') && s.trade.rank.artisan < 3 ? [`Exhibitions open to an ${RANKS.artisan[3].name}.`] : [])];
  const places = gr.growable(s).map((b) => { const n = gr.nextStep(b); return `<div class="t-card"><div class="t-grow"><img alt="" src="${thumbnail('building', `${b.type}${b.up ? `+${b.up}` : ''}`, b.mat)}">${n ? `<span aria-hidden="true">›</span><img alt="" src="${thumbnail('building', `${b.type}+${n.up}`, b.mat)}">` : ''}</div><b class="h4">${esc(BUILDING_BY_ID[b.type].name)}</b>${n ? `<p>${esc(n.name)}. ${esc(n.gives)}.</p><div class="reqs">${Object.entries(n.cost).map(([id, q]) => `<span class="req${count(s, id) < q ? ' short' : ''}"><span class="mini">${itemIcon(id)}</span><b>${count(s, id)}</b>/${q} ${esc(ITEM_BY_ID[id].name)}</span>`).join('')}</div><button class="pill go" data-a="t-grow" data-id="${b.id}" ${hasAll(s, n.cost) ? '' : 'disabled'}>Build it out</button>` : '<p>As large as it will ever need to be.</p>'}</div>`; }).join('');
  return `${orders || shows ? `<h4 class="section-t">Works people talk about</h4>${orders}${shows}` : ''}${later.map((l) => `<p class="t-calm">${esc(l)}</p>`).join('')}<h4 class="section-t">The place</h4>${places || '<p class="empty">The buildings of your trade can grow, once there are some.</p>'}<button class="pill" data-a="t-build">See what can be built</button>`;
}

export function renderTrade() {
  const s = this.game.state, t = tr.tradeOf(s), st = this.trade ??= {}; let tab = this.tab.trade;
  if (!t.way || st.letters) return { title: t.way ? 'The two letters' : 'Two letters', tabs: [], html: offers(this, st) + (st.letters && !st.look ? '<button class="pill" data-a="t-letters">Back to your trade</button>' : '') };
  const tabs = [...(tr.inTrade(s, 'timber') ? [['orders', 'Orders'], ['yard', 'Yard'], ['roads', 'Roads'], ['customers', 'Customers']] : []), ...(tr.inTrade(s, 'artisan') ? [['bench', 'Bench'], ['fairs', 'Markets'], ['folk', 'People']] : []), ['great', 'Works'], ['path', 'Your way']]; if (!tabs.some(([id]) => id === tab)) tab = this.tab.trade = tabs[0][0];
  const html = { orders, yard, roads, customers: people, bench, fairs, folk, great, path }[tab](this, st);
  return { title: t.both ? 'Your trades' : WAYS[t.way].name, tabs: tabs.map(([id, name]) => ({ id, name, on: id === tab })), html: `<div class="t-purse">${coin(tr.coins(s))}<span>${esc(t.both ? `${RANKS.timber[t.rank.timber].name} and ${RANKS.artisan[t.rank.artisan].name}` : RANKS[t.way][t.rank[t.way]].name)}</span></div>${html}` };
}

// Returns whether the press was one of these.
export function tradeClick(ui, a, id, b) {
  if (!a.startsWith('t-')) return false;
  const g = ui.game, s = g.state, st = ui.trade ??= {}, top = () => { ui.sheet.querySelector('.sheet-b').scrollTop = 0; }, say = (t) => ui.toastNote(t), n = b.dataset.n, gift = b.dataset.gift; let up = false;
  const done = { 't-look': () => { st.look = id || null; up = true; }, 't-take': () => { st.look = null; st.letters = false; tr.choose(g, id); ui.tab.trade = null; up = true; }, 't-letters': () => { st.letters = !st.letters; st.look = null; up = true; }, 't-both': () => { tr.takeBoth(g); up = true; }, 't-one': () => { tr.justOne(g, id); up = true; }, 't-tab': () => { ui.tab.trade = id; st.made = null; up = true; },
    't-offer': () => { st.offer = +id || null; }, 't-terms': () => { if (pr.accept(g, +id, n)) { ui.app.audio.success(); say('Shaken on. See Orders and Roads'); } st.offer = null; }, 't-no': () => { pr.decline(g, +id); say('“Another time, then.”'); }, 't-back': () => { pr.handBack(g, +id); say('“No harm done. We will write again.”'); },
    't-bring': () => { if (!pr.toYard(g, id, n ? +n : Infinity)) say('The yard is full'); }, 't-take-out': () => pr.fromYard(g, id), 't-saw': () => { if (pr.sawInYard(g, id, n)) ui.app.audio.chop(4, 'stone'); }, 't-batch': () => { const r = pr.startBatch(g, id, n); if (!r.ok) say(r.why); }, 't-again': () => pr.keepGoing(g, +id),
    't-cart': () => { st.cart = id; }, 't-road': () => { st.road = id; }, 't-pick': () => { const [o, k] = id.split('|'); st.pick = { ...st.pick, [o]: k }; }, 't-send': () => { const r = pr.send(g, id, n, picks(s, st)); if (r.ok) { ui.app.audio.success(); say('Off it goes'); } else say(r.why); }, 't-cart-buy': () => { if (pr.buyCart(g, id)) { ui.app.audio.success(); st.cart = id; } },
    't-agree': () => { const [c, k] = id.split('|'); if (pr.agree(g, c, k)) ui.app.audio.success(); }, 't-end': () => pr.endAgreement(g, id),
    't-form': () => { st.draft.form = id; }, 't-wood': () => { st.draft.wood = id; }, 't-finish': () => { st.draft.finish = id; }, 't-touch': () => { st.draft.touch = id; }, 't-start': () => { st.turning = true; up = true; }, 't-unturn': () => { st.turning = false; up = true; }, 't-more': () => { st.made = null; up = true; },
    't-make': () => { const r = ar.make(g, { ...st.draft, way: +n }); st.turning = false; up = true; if (r.ok) { st.made = { id: r.piece.id, design: r.design }; st.touched = false; ui.app.audio.chop(4, 'stone'); if (r.design) ui.app.audio.success(); } else say(r.why); },
    't-put': () => { const p = +id, on = st.table.includes(p); st.touched = true; if (!on && st.table.length >= ar.tableAt(s)) say('The table is full'); else st.table = on ? st.table.filter((q) => q !== p) : [...st.table, p]; }, 't-go': () => { const table = st.table; ui.close(true); ui.app.goToFair(id, table); st.table = []; st.touched = false; },
    't-give': () => { const r = ar.give(g, n, +id); if (r) { ui.app.audio.success(); ui.tell('answer', GUEST_BY_ID[n].name, r.right === 2 ? '“How did you know?”' : '“It is lovely. Thank you.”', `${r.n} coins, and a place in somebody’s home.`); } }, 't-lend': () => ar.lendBack(g, id),
    't-great': () => { const k = gr.giveGreat(g, id, !!gift); if (k) say(`${k} on their way`); }, 't-show': () => { st.show = id || null; st.hang = []; }, 't-hang-put': () => { const p = +id, l = st.hang ?? []; if (!l.includes(p) && l.length >= +n) say('That is as many as there is room for'); else st.hang = l.includes(p) ? l.filter((q) => q !== p) : [...l, p]; }, 't-hang': () => { if (gr.hang(g, id, st.hang, !!gift)) { st.show = null; st.hang = []; } }, 't-grow': () => { if (gr.grow(g, +id)) ui.app.audio.success(); }, 't-build': () => { ui.tab.build = 'trade'; ui.open('build'); } }[a];
  if (!done) return false; done(); if (a !== 't-go' && a !== 't-build') { ui.app.save(); ui.rerender(); if (up) top(); } return true;
}
export { FAIRS };
