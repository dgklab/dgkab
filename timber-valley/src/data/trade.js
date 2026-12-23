// The two ways to make a living from the same forest, and everybody the timber
// producer sells to. Pure data; the rules are in systems/trade.js and
// systems/producer.js. What an artisan makes and where is in data/artisan.js.
export const WAYS = {
  timber: {
    name: 'The Timber Trade', by: 'Berit Stav', role: 'timber agent', title: 'Timber Producer', glyph: 'cart',
    letter: 'I passed your valley on the river and counted the straight trunks until I lost count. There are builders and boatyards within a day of you who would give a great deal for timber they can trust. I know them all. You have the forest and the saw. Shall we?',
    days: ['Read what each customer needs, and choose the wood that can do it', 'Plan the yard: what to dry, what to treat, what to keep ready', 'Load carts so that no road is driven half empty', 'Get to know customers until they stop asking anybody else'],
    likes: 'For those who like a full yard, a good plan and people who rely on them.', first: 'A handcart, and a first order you can fill today.' },
  artisan: {
    name: 'The Maker’s Way', by: 'Edla Rosén', role: 'keeper of the fairs', title: 'Artisan Woodworker', glyph: 'bowl',
    letter: 'Somebody showed me a thing from your workbench. I turned it over three times, which I do not do. I keep the markets hereabouts, and there is a place between the honey and the turnips where a maker ought to stand. Bring what you like best. People will tell you the rest.',
    days: ['Choose a wood for its character, and let it have a say in the piece', 'Find designs that are your own, and become known for them', 'Travel to markets and fairs, each in its own season', 'Meet people, remember what they love, and make it for them'],
    likes: 'For those who like to make one thing well, and to see whose hands it ends up in.', first: 'A table at the farmers’ market, and three things to make.' },
};
export const WAY_IDS = Object.keys(WAYS);

// Steps along each way. `ask`: [what, how many, words]; the counting is in
// systems/trade.js. `gives`: what opens, in words that are true.
export const RANKS = {
  timber: [
    { name: 'Apprentice Forester', gives: ['A handcart', 'Raw timber, planks and beams'], ask: [] },
    { name: 'Timber Harvester', gives: ['Storage Yard to build', 'A horse and wagon to buy', 'The river road'], ask: [['loads', 3, 'loads sent']] },
    { name: 'Sawmill Operator', gives: ['Drying Shed to build', 'Seasoned boards and flooring', 'A thinning crew', 'More customers'], ask: [['units', 90, 'pieces of timber delivered'], ['yard', 1, 'storage yard']] },
    { name: 'Timber Supplier', gives: ['Treatment Shed and Loading Station to build', 'Standing agreements', 'The road over the ridge', 'The first great order', 'The merchant’s coat'], ask: [['ontime', 14, 'orders in good time'], ['trusted', 3, 'customers who trust you'], ['kinds', 4, 'kinds of goods delivered']] },
    { name: 'Regional Timber Merchant', gives: ['Distribution Warehouse to build', 'A timber barge to buy', 'Wall frames, ready to raise'], ask: [['standing', 2, 'standing agreements'], ['roads', 3, 'roads delivered along'], ['units', 800, 'pieces of timber delivered']] },
    { name: 'Master Timber Producer', gives: ['The merchant’s hat', 'The two greatest orders of all'], ask: [['friends', 5, 'customers who ask nobody else'], ['kinds', 7, 'kinds of goods delivered'], ['units', 3000, 'pieces of timber delivered']] },
  ],
  artisan: [
    { name: 'Apprentice Forester', gives: ['A table at the farmers’ market', 'Spoons, boards and toys'], ask: [] },
    { name: 'Woodworking Apprentice', gives: ['Market Stall to build', 'Bowls and boxes', 'The fairs of the seasons'], ask: [['sold', 3, 'pieces sold']] },
    { name: 'Carpenter', gives: ['Drying Shed to build', 'Stools and lanterns', 'Carved edges'], ask: [['forms', 3, 'kinds of things sold'], ['woods', 2, 'woods used'], ['loved', 2, 'pieces somebody loved']] },
    { name: 'Artisan Woodworker', gives: ['Finishing Studio and Design Workshop to build', 'Chairs and sculptures', 'Pieces made for one person', 'The first exhibitions', 'The maker’s apron'], ask: [['designs', 3, 'designs of your own'], ['fairs', 1, 'fairs of the seasons'], ['regulars', 2, 'people who came back']] },
    { name: 'Master Craftsman', gives: ['Showroom to build, with visitors of its own', 'Cabinets and cradles', 'Inlay'], ask: [['made', 4, 'pieces made for one person'], ['known', 1, 'something you are known for']] },
    { name: 'Renowned Artisan', gives: ['The maker’s beret', 'The two finest exhibitions'], ask: [['fairs', 4, 'different fairs of the seasons'], ['regulars', 8, 'people who came back'], ['designs', 16, 'designs of your own']] },
  ],
};

// What leaves the yard. `from`: what a batch is made of and where; `space` on a
// cart. The first three come out of the bag as they are.
export const GOODS = {
  log: { name: 'logs', space: 2, price: 2, item: 'log' },
  plank: { name: 'planks', space: 1, price: 2, item: 'plank' },
  beam: { name: 'beams', space: 3, price: 7, item: 'beam' },
  dry: { name: 'seasoned boards', space: 1, price: 4, from: 'plank', shed: 'drying_shed', rank: 2, plus: { strong: 1 }, note: 'Seasoned in the airy dark: they stay straight, and carry a little more.' },
  floor: { name: 'flooring', space: 1, price: 6, from: 'dry', shed: 'drying_shed', rank: 2, plus: { strong: 1, beauty: 1 }, note: 'Seasoned boards, planed and grooved.' },
  treated: { name: 'treated timber', space: 1, price: 5, from: 'plank', shed: 'treatment_shed', rank: 3, extra: { resin: 1 }, plus: { lasting: 3 }, note: 'Soaked in warm resin. Any wood can then stand out in the rain.' },
  frame: { name: 'wall frames', space: 5, price: 32, from: 'beam', per: 4, shed: 'warehouse', rank: 4, plus: { strong: 1 }, note: 'Four beams, joined and ready to raise. A house in a cart.' },
};
export const RARE = { common: 1, uncommon: 1.4, rare: 2.4 };
export const ROADS = { road: { name: 'The coast road', rank: 0 }, river: { name: 'The river', rank: 1 }, ridge: { name: 'Over the ridge', rank: 3 } };
// `hire`: what the trip costs however full it is, which is why one fills it.
export const CARTS = {
  handcart: { name: 'Handcart', room: 16, hire: 0, sec: 45, roads: ['road', 'river'], rank: 0, cost: 0, desc: 'You pull it yourself. It costs nothing but breath.' },
  wagon: { name: 'Horse and wagon', room: 36, hire: 8, sec: 70, roads: ['road', 'river', 'ridge'], rank: 1, cost: 90, desc: 'The horse is called Moss and knows every road. It has to eat, full load or not.' },
  barge: { name: 'Timber barge', room: 90, hire: 20, sec: 100, roads: ['river'], rank: 4, cost: 900, desc: 'Takes a whole hillside down the river without hurrying.' },
};
// Who buys. `asks`: [kind, least, most, trait, how much of it, words]. Rank is
// when they first write to you. `cares`: what they notice beyond what they asked.
export const CUSTOMERS = {
  berit: { name: 'Berit Stav', role: 'timber agent', road: 'road', rank: 0, cares: 'ease', asks: [['plank', 6, 10, 'ease', 3, 'For a carpenter’s apprentices. Something that forgives a crooked saw.'], ['log', 3, 5, 'strong', 3, 'Mooring posts for a friend. They only have to be strong.'], ['plank', 8, 12, 'strong', 3, 'Shelves for a shop that sells anvils.']] },
  lund: { name: 'Lund’s Timber Shop', role: 'retailer', road: 'road', rank: 0, cares: 'beauty', asks: [['plank', 8, 14, 'beauty', 2, 'People come in on Saturdays and want boards. Anything one is not ashamed of.'], ['beam', 2, 4, 'strong', 3, 'Somebody is always putting up a porch.'], ['floor', 8, 14, 'beauty', 3, 'Floors are what everybody asks for this year.']] },
  nord: { name: 'Nord & Daughters', role: 'builders', road: 'road', rank: 1, cares: 'strong', asks: [['beam', 4, 6, 'strong', 5, 'A barn with a hayloft. I want beams I do not have to think about.'], ['plank', 14, 20, 'strong', 3, 'Boarding for three houses, all alike, all in a row.'], ['dry', 12, 18, 'strong', 4, 'Stairs. A stair must never creak in front of guests.'], ['frame', 2, 3, 'strong', 4, 'Walls that come standing up! My mother would not have believed it.']] },
  ferry: { name: 'The Ferry Company', role: 'boats and jetties', road: 'river', rank: 1, cares: 'lasting', asks: [['plank', 10, 16, 'lasting', 5, 'New deck. It will be rained on, stood on and sworn at.'], ['log', 5, 8, 'lasting', 4, 'Piles for the jetty at Sund. They stand in water for forty years.'], ['treated', 14, 22, 'lasting', 5, 'Every jetty along the river, one after the other.']] },
  halden: { name: 'Halden Furniture Works', role: 'furniture makers', road: 'river', rank: 2, cares: 'grain', asks: [['dry', 10, 16, 'beauty', 4, 'Table tops. The wood should be the first thing one sees.'], ['dry', 8, 14, 'grain', 4, 'Cabinet doors. Send grain one can get lost in.'], ['plank', 10, 16, 'beauty', 5, 'For a customer who has everything except this.']] },
  vass: { name: 'Vass & Vass', role: 'wholesalers', road: 'river', rank: 2, cares: 'ease', bulk: 0.8, asks: [['log', 14, 24, 'ease', 4, 'Quantity. We are not difficult. We are only large.'], ['plank', 30, 44, 'ease', 4, 'As much as you can spare. Twice, if you can.'], ['beam', 8, 14, 'strong', 3, 'Somebody somewhere is building something. They always are.']] },
  asby: { name: 'The Village of Åsby', role: 'a school and a hall', road: 'ridge', rank: 3, cares: 'lasting', asks: [['floor', 16, 26, 'strong', 5, 'A school floor. Think of two hundred feet in winter boots.'], ['treated', 12, 18, 'lasting', 4, 'A footbridge the children will jump on.'], ['frame', 3, 5, 'strong', 4, 'We are building the hall ourselves, on Sundays. Frames would save us a winter.']] },
};
export const TRUST = ['Has not met you', 'Has had a load from you', 'Knows what you stand for', 'Trusts you', 'Writes to you first', 'Asks nobody else'];
// How one can answer an offer.
export const TERMS = {
  asked: { name: 'As they ask', pay: 1, trust: 1, note: 'A fair price and a handshake.' },
  friend: { name: 'A friendly price', pay: 0.85, trust: 2, note: 'Less now. They will remember it.' },
  firm: { name: 'A firm price', pay: 1.2, trust: 0, need: 2, note: 'They pay it if they know what they get.' },
  double: { name: 'Twice as much', pay: 1.05, trust: 1, times: 2, need: 3, note: 'A big order at a good price. Can the yard take it?' },
};
