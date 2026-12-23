// The artisan: pieces with a character, fairs one travels to, and people who
// come back. A piece speaks with the voices of its wood, its finish, its touch
// and what you did when the wood showed you something; people hear them. Pure.
import { FORMS, FINISHES, TOUCHES, TURNS, DESIGN_NAMES, FAIRS, FAIR_BY_SEASON, GUESTS, GUEST_BY_ID, PRICES } from '../data/artisan.js';
import { WOOD, VOICES, OPPOSITE } from '../data/wood.js';
import { RARE } from '../data/trade.js';
import { SPECIES_BY_ID } from '../data/species.js';
import { seasonCount } from '../data/world.js';
import { mulberry32, hashString } from '../core/rng.js';
import { addXp, count, hasAll, removeItems } from './progress.js';
import { bestStock, takeBest } from './quality.js';
import { earn, inTrade, tradeOf } from './trade.js';
import { hasShed, shedLevel } from './producer.js';

export const SHELF = 24;
export const freshCraft = () => ({ pieces: [], seq: 0, made: {}, designs: {}, voices: {}, sold: 0, loved: 0, forms: {}, woods: {}, folk: {}, been: {}, days: {}, asks: [], home: {}, best: [] });
const C = (s) => tradeOf(s).craft, rank = (s) => tradeOf(s).rank.artisan;
const open = (s, q) => q.rank <= rank(s) && (!q.shed || hasShed(s, q.shed));
export const formsNow = (s) => Object.keys(FORMS).filter((k) => open(s, FORMS[k]));
export const finishesNow = (s) => Object.keys(FINISHES).filter((k) => open(s, FINISHES[k]));
export const touchesNow = (s) => Object.keys(TOUCHES).filter((k) => open(s, TOUCHES[k]));
export const takes = (form, wood, finish) => ({ [`${wood}_${FORMS[form].takes[0]}`]: FORMS[form].takes[1], ...FINISHES[finish].takes });

// ---------- What a piece says
export function voiceOf(p) {
  const n = {}, add = (list, k = 1) => { for (const v of list) n[v] = (n[v] || 0) + k; };
  add(WOOD[p.wood].voice); add(FINISHES[p.finish].voice); add(TOUCHES[p.touch].voice); if (p.turn) add(TURNS.find((t) => t.id === p.turn[0])?.ways[p.turn[1]]?.[1] ?? []);
  for (const v of VOICES) if (n[v] && n[OPPOSITE[v]]) { const m = Math.min(n[v], n[OPPOSITE[v]]); n[v] -= m; n[OPPOSITE[v]] -= m; }
  return Object.entries(n).filter(([, k]) => k > 0).sort((a, b) => b[1] - a[1] || VOICES.indexOf(a[0]) - VOICES.indexOf(b[0])).map(([v, k]) => ({ v, k }));
}
// A design: the first thing it says, said at least twice.
export const designOf = (p) => { const [a] = voiceOf(p); return a?.k >= 2 ? `${a.v}:${p.form}` : null; };
export const designName = (id) => { const [v, f] = id.split(':'); return `${DESIGN_NAMES[v]} ${FORMS[f].name.toLowerCase()}`; };
export const nameOf = (p) => { const d = designOf(p); return d ? designName(d) : `${SPECIES_BY_ID[p.wood].short} ${FORMS[p.form].name.toLowerCase()}`; };
// How well the wood suits the form, 1–5, and how good the piece came out.
export const suitsForm = (form, wood) => (WOOD[wood][FORMS[form].asks[0]] + WOOD[wood][FORMS[form].asks[1]]) / 2;
export function qualityOf(s, { form, wood, grade = 0 }) { return Math.min(5, Math.max(1, Math.round((suitsForm(form, wood) * 0.7 + Math.min(1, (C(s).made[form] || 0) / 5) * 0.6 + grade * 0.35 + shedLevel(s, 'drying_shed') * 0.15 + (hasShed(s, 'drying_shed') ? 0.25 : 0) + shedLevel(s, 'finishing_studio') * 0.15 + (hasShed(s, 'finishing_studio') ? 0.25 : 0)) * 10) / 10)); }
export const worth = (p, s = null) => Math.round(FORMS[p.form].price * (0.7 + p.q * 0.16) * (RARE[SPECIES_BY_ID[p.wood].rarity] ?? 1) * (designOf(p) ? 1.25 + (s ? Math.max(0, shedLevel(s, 'design_workshop') - 1) * 0.1 : 0) : 1));

// ---------- At the bench
export function turnFor(s, form, wood) { const r = mulberry32(hashString(`${s.seed}:piece:${C(s).seq}:${form}:${wood}`)); return r.pick(TURNS); }
export function canMake(s, form, wood, finish, touch) {
  if (!open(s, FORMS[form]) || !open(s, FINISHES[finish]) || !open(s, TOUCHES[touch])) return { ok: false, why: 'Not yet' };
  if (C(s).pieces.length >= SHELF) return { ok: false, why: 'The shelf is full. Take some to a market first' };
  return hasAll(s, takes(form, wood, finish)) ? { ok: true } : { ok: false, why: 'Something is missing' };
}
export function make(game, { form, wood, finish, touch, way }) {
  const s = game.state, c = C(s), can = canMake(s, form, wood, finish, touch); if (!can.ok) return can;
  const turn = turnFor(s, form, wood), grade = bestStock(s, wood) ? takeBest(s, wood) : 0; removeItems(game, takes(form, wood, finish));
  const p = { id: ++c.seq, form, wood, finish, touch, turn: [turn.id, way ? 1 : 0], q: qualityOf(s, { form, wood, grade }), grade };
  c.pieces.push(p); c.made[form] = (c.made[form] || 0) + 1; c.woods[wood] = (c.woods[wood] || 0) + 1; const d = designOf(p), found = d && !c.designs[d]; if (found) c.designs[d] = s.time.day + 1;
  addXp(game, 'carpentry', 6); game.emit('piece', { piece: p, design: found ? d : null }); return { ok: true, piece: p, design: found ? d : null };
}
export const tail = (p) => TURNS.find((t) => t.id === p.turn?.[0])?.ways[p.turn[1]]?.[2] ?? '';

// ---------- What one is known for: the voice of the last things sold.
export function knownFor(s) { const e = Object.entries(C(s).voices).sort((a, b) => b[1] - a[1])[0]; return e && e[1] >= 6 ? e[0] : null; }
function remember(s, p) { const v = C(s).voices; for (const k of Object.keys(v)) v[k] *= 0.93; for (const { v: w, k } of voiceOf(p).slice(0, 2)) v[w] = (v[w] || 0) + Math.min(2, k); }

// ---------- Markets and fairs
export const seasonNow = (s) => seasonCount(s.time.day) % 4;
export function fairsNow(s) {
  return ['farm', ...(hasShed(s, 'showroom') ? ['home'] : []), FAIR_BY_SEASON[seasonNow(s)]].map((id) => { const f = FAIRS[id], when = f.season === null ? s.time.day : seasonCount(s.time.day); return { id, ...f, open: f.rank <= rank(s), been: C(s).days[id] === when, when }; });
}
export const tableAt = (s) => 4 + (hasShed(s, 'market_stall') ? 1 + shedLevel(s, 'market_stall') : 0) + (hasShed(s, 'showroom') ? 2 : 0);
export const matchOf = (g, p) => { const v = voiceOf(p), strong = (w) => v.find((q) => q.v === w)?.k ?? 0; let n = 0; for (const w of g.likes) { n += Math.min(2, strong(w)); n -= strong(OPPOSITE[w]) >= 1 ? 1 : 0; } return n + (FORMS[p.form].sort === g.sort ? 1.5 : -0.5) + (p.q >= 4 ? 0.5 : 0); };
// 0 not for them, 1 they like it, 2 they love it.
export const feels = (g, p) => { const m = matchOf(g, p); return m >= 3.5 ? 2 : m >= 1.5 ? 1 : 0; };
// Who comes. Those who have been glad before come back; what one is known for
// draws those who like it; and what lies on the table is seen from afar.
export function crowd(s, fairId, table) {
  const f = FAIRS[fairId], c = C(s), r = mulberry32(hashString(`${s.seed}:${fairId}:${f.season === null ? s.time.day : seasonCount(s.time.day)}`)), known = knownFor(s), sorts = new Set(table.map((p) => FORMS[p.form].sort));
  const w = (g) => r() + (c.folk[g.id]?.glad ? 0.55 : 0) + (known && g.likes.includes(known) ? 0.35 : 0) + (f.sorts.includes(g.sort) ? 0.3 : 0) + (sorts.has(g.sort) ? 0.45 : -0.2) + (c.asks.some((a) => a.g === g.id) ? -0.4 : 0);
  const n = f.n + (s.trade.rank.artisan >= 4 ? 1 : 0) + (fairId === 'home' ? shedLevel(s, 'showroom') - 1 : 0) - (s.trade.both ? 2 : 0);
  return GUESTS.map((g) => [w(g), g]).sort((a, b) => b[0] - a[0]).slice(0, n).map(([, g]) => g.id);
}
// A day at the fair, one visitor at a time. Kept outside the save: leaving
// early costs nothing and the pieces are where they were.
export class FairDay {
  constructor(game, id, ids) {
    this.game = game; this.id = id; this.table = ids.map((i) => C(game.state).pieces.find((p) => p.id === i)).filter(Boolean).slice(0, tableAt(game.state));
    this.guests = crowd(game.state, id, this.table); this.i = 0; this.sold = []; this.tries = 0; this.shown = null; this.coins = 0; this.log = [];
    const f = FAIRS[id], c = C(game.state); c.days[id] = f.season === null ? game.state.time.day : seasonCount(game.state.time.day); c.been[id] = (c.been[id] || 0) + 1; game.emit('fair', { id });
  }
  get guest() { return GUEST_BY_ID[this.guests[this.i]] ?? null; }
  get again() { return C(this.game.state).folk[this.guest?.id]?.glad || 0; }
  get over() { return !this.guest || !this.table.length; }
  // Hand one over. Two tries: after the first they say what was wrong.
  show(pieceId) {
    const g = this.guest, p = this.table.find((q) => q.id === pieceId); if (!g || !p || this.tries >= 2) return null;
    this.shown = p; this.tries++; const feel = feels(g, p), folk = (C(this.game.state).folk[g.id] ??= { glad: 0, met: 0 }); if (this.tries === 1) folk.met++; if (feel === 0) folk.told = true;
    return { feel, last: this.tries >= 2, say: feel === 2 ? 'Oh. Yes. That one.' : feel === 1 ? 'I like it. I do like it.' : g.more };
  }
  wouldPay(price) { return !!this.shown && matchOf(this.guest, this.shown) >= PRICES[price].need - (this.again ? 0.5 : 0) && feels(this.guest, this.shown) > 0; }
  sell(price) {
    const s = this.game.state, c = C(s), g = this.guest, p = this.shown; if (!p || !g || feels(g, p) === 0) return null;
    if (!this.wouldPay(price)) return { ok: false, say: price === 'proud' ? 'I like it, but not as much as that.' : 'Hm. A little less, and we have a deal.' };
    const n = Math.max(1, Math.round(worth(p, s) * PRICES[price].pay * FAIRS[this.id].purse)), feel = feels(g, p), folk = c.folk[g.id];
    c.pieces = c.pieces.filter((q) => q !== p); this.table = this.table.filter((q) => q !== p); this.sold.push(p); this.coins += n; earn(this.game, n, 'artisan'); addXp(this.game, 'carpentry', 4);
    c.sold++; if (feel === 2) c.loved++; c.forms[p.form] = (c.forms[p.form] || 0) + 1; remember(s, p); folk.glad += (feel === 2 ? 1 : 0.5) + (price === 'kind' ? 0.5 : 0); folk.has = p.form; if (folk.met >= 2 && folk.glad >= 1) folk.back = true;
    this.log.push({ g: g.id, p, n, feel }); this.game.emit('sold', { guest: g.id, piece: p, coins: n, feel });
    const ask = maybeAsk(this.game, g); this.next(); return { ok: true, n, feel, ask };
  }
  next() { this.i++; this.tries = 0; this.shown = null; }
}

// ---------- Made for one person. They say what it is for, not what it is.
export const WANTS = [
  ['spoon', 'It is for my mother. She has stirred with the same one for forty years, and it broke on Sunday.'], ['horse', 'There is a birthday, and there is somebody who has never had a horse.'], ['bowl', 'Something to stand on the table by itself, the way a person sometimes does.'],
  ['box', 'I have some letters. They should not lie in a shoebox.'], ['stool', 'For the hall, where one sits down to take off one’s boots and thinks about the day.'], ['lantern', 'For the window, so that somebody finds home.'], ['chair', 'One chair. The others at the table can be what they are.'],
  ['bird', 'There was a bird outside the window the whole of last winter. I should like to have it in when it goes.'], ['cradle', 'We have not told anybody yet. You are the first.'], ['cabinet', 'For everything I have been given and never found a place for.'],
];
export const asksAt = (s) => (rank(s) >= 3 ? 2 : 0);
function maybeAsk(game, g) {
  const s = game.state, c = C(s), f = c.folk[g.id]; if (c.asks.length >= asksAt(s) || !f?.back || c.asks.some((a) => a.g === g.id) || (c.home[g.id]?.length || 0) >= 3) return null;
  const r = mulberry32(hashString(`${s.seed}:ask:${g.id}:${c.seq}`)), list = WANTS.filter(([form]) => FORMS[form].rank <= rank(s) && !(c.home[g.id] ?? []).includes(form)); if (!list.length) return null;
  const w = r.pick(list), a = { g: g.id, form: w[0], likes: [...g.likes], text: WANTS.indexOf(w) }; c.asks.push(a); game.emit('bespoke', { ask: a }); return a;
}
export const rightFor = (a, p) => { if (p.form !== a.form) return 0; const v = voiceOf(p), n = a.likes.filter((w) => v.some((q) => q.v === w)).length; return n === 2 ? 2 : n; };
export function give(game, guest, pieceId) {
  const s = game.state, c = C(s), a = c.asks.find((q) => q.g === guest), p = c.pieces.find((q) => q.id === pieceId); if (!a || !p || !rightFor(a, p)) return null;
  const right = rightFor(a, p), n = Math.round(worth(p, s) * (right === 2 ? 2 : 1.4)); c.pieces = c.pieces.filter((q) => q !== p); c.asks = c.asks.filter((q) => q !== a); (c.home[guest] ??= []).push(a.form);
  c.sold++; if (right === 2) c.loved++; c.forms[p.form] = (c.forms[p.form] || 0) + 1; remember(s, p); c.folk[guest].glad++; earn(game, n, 'artisan'); addXp(game, 'carpentry', 20); game.emit('sold', { guest, piece: p, coins: n, feel: right, bespoke: true }); return { n, right };
}
export function lendBack(game, guest) { const c = C(game.state); c.asks = c.asks.filter((q) => q.g !== guest); }

export function craftCount(s, what) {
  const c = C(s);
  return { sold: c.sold, loved: c.loved, forms: Object.keys(c.forms).length, woods: Object.keys(c.woods).length, designs: Object.keys(c.designs).length, fairs: Object.keys(c.been).filter((f) => FAIRS[f].season !== null).length, regulars: Object.values(c.folk).filter((f) => f.back).length, made: Object.values(c.home).reduce((a, l) => a + l.length, 0), known: knownFor(s) ? 1 : 0 }[what] ?? 0;
}
export const isPiece = (p) => !!p && Number.isInteger(p.id) && !!FORMS[p.form] && !!WOOD[p.wood] && !!FINISHES[p.finish] && !!TOUCHES[p.touch];
export function readCraft(o) {
  const c = o && typeof o === 'object' ? o : {}, num = (v) => Math.max(0, +v || 0), map = (m, ok) => Object.fromEntries(Object.entries(m && typeof m === 'object' ? m : {}).filter(([k, v]) => ok(k) && +v > 0).map(([k, v]) => [k, +v])), okDesign = (d) => { const [v, f] = d.split(':'); return !!DESIGN_NAMES[v] && !!FORMS[f]; };
  return { pieces: (Array.isArray(c.pieces) ? c.pieces : []).filter(isPiece).slice(0, SHELF).map((p) => ({ id: p.id, form: p.form, wood: p.wood, finish: p.finish, touch: p.touch, turn: TURNS.some((t) => t.id === p.turn?.[0]) ? [p.turn[0], p.turn[1] ? 1 : 0] : null, q: Math.min(5, Math.max(1, +p.q || 1)), grade: Math.min(2, num(p.grade)) })), seq: Math.floor(num(c.seq)), made: map(c.made, (k) => FORMS[k]), designs: map(c.designs, okDesign), voices: map(c.voices, (k) => OPPOSITE[k]), sold: Math.floor(num(c.sold)), loved: Math.floor(num(c.loved)), forms: map(c.forms, (k) => FORMS[k]), woods: map(c.woods, (k) => WOOD[k]),
    folk: Object.fromEntries(Object.entries(c.folk ?? {}).filter(([k, f]) => GUEST_BY_ID[k] && f).map(([k, f]) => [k, { glad: num(f.glad), met: num(f.met), ...(f.told ? { told: true } : {}), ...(f.back ? { back: true } : {}), ...(FORMS[f.has] ? { has: f.has } : {}) }])), been: map(c.been, (k) => FAIRS[k]), days: Object.fromEntries(Object.entries(c.days ?? {}).filter(([k, v]) => FAIRS[k] && Number.isFinite(v))),
    asks: (Array.isArray(c.asks) ? c.asks : []).filter((a) => a && GUEST_BY_ID[a.g] && FORMS[a.form] && WANTS[a.text]).slice(0, 2).map((a) => ({ g: a.g, form: a.form, text: a.text, likes: [...GUEST_BY_ID[a.g].likes] })), home: Object.fromEntries(Object.entries(c.home ?? {}).filter(([k, l]) => GUEST_BY_ID[k] && Array.isArray(l)).map(([k, l]) => [k, l.filter((f) => FORMS[f])])), best: [] };
}
export const canTrade = (s) => inTrade(s, 'artisan');
export { count };
