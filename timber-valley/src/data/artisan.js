// What a maker makes and who stops to look at it. Pure data; the rules are in
// systems/artisan.js.

// `takes` of the wood's planks (or logs), `asks`: the two traits the form lives
// on; `sort`: what a visitor might be after.
export const FORMS = {
  spoon: { name: 'Spoon', takes: ['plank', 1], asks: ['ease', 'beauty'], sort: 'kitchen', price: 6, rank: 0 },
  board: { name: 'Cutting board', takes: ['plank', 2], asks: ['lasting', 'grain'], sort: 'kitchen', price: 9, rank: 0 },
  horse: { name: 'Toy horse', takes: ['plank', 1], asks: ['ease', 'strong'], sort: 'play', price: 8, rank: 0 },
  bowl: { name: 'Bowl', takes: ['log', 1], asks: ['grain', 'beauty'], sort: 'kitchen', price: 14, rank: 1 },
  box: { name: 'Keepsake box', takes: ['plank', 2], asks: ['beauty', 'ease'], sort: 'keep', price: 16, rank: 1 },
  stool: { name: 'Stool', takes: ['plank', 3], asks: ['strong', 'grain'], sort: 'sit', price: 22, rank: 2 },
  lantern: { name: 'Lantern', takes: ['plank', 2], asks: ['lasting', 'beauty'], sort: 'keep', price: 20, rank: 2 },
  chair: { name: 'Chair', takes: ['plank', 4], asks: ['strong', 'beauty'], sort: 'sit', price: 38, rank: 3 },
  bird: { name: 'Sculpted bird', takes: ['log', 2], asks: ['grain', 'beauty'], sort: 'look', price: 42, rank: 3 },
  cradle: { name: 'Cradle', takes: ['plank', 5], asks: ['strong', 'ease'], sort: 'keep', price: 58, rank: 4 },
  cabinet: { name: 'Cabinet', takes: ['plank', 6], asks: ['grain', 'strong'], sort: 'keep', price: 70, rank: 4 },
};
export const FINISHES = {
  bare: { name: 'Left bare', voice: ['light', 'rustic'], takes: {}, rank: 0, note: 'Only sanded. The hand notices.' },
  wax: { name: 'Waxed', voice: ['warm', 'quiet'], takes: { resin: 1 }, rank: 0, note: 'A low glow, and a smell of evenings.' },
  smoked: { name: 'Smoked', voice: ['dark', 'quiet'], takes: { kindling: 1 }, rank: 1, note: 'A night over the embers, and it looks a hundred years old.' },
  varnish: { name: 'Varnished', voice: ['fine', 'lively'], takes: { varnish: 1 }, rank: 1, note: 'The light runs along it.' },
  blue: { name: 'Stained blue', voice: ['cool', 'lively'], takes: { bark: 2 }, rank: 3, shed: 'finishing_studio', note: 'Iron and bark. Nobody believes it is only that.' },
  pale: { name: 'Limed', voice: ['cool', 'quiet'], takes: { resin: 1 }, rank: 3, shed: 'finishing_studio', note: 'Pale as a morning before anybody is up.' },
};
export const TOUCHES = {
  plain: { name: 'Plain', voice: ['quiet'], rank: 0, note: 'Nothing to hide behind.' },
  bark: { name: 'Bark left on', voice: ['rustic'], rank: 0, note: 'One edge as the tree had it.' },
  carved: { name: 'Carved edge', voice: ['fine'], rank: 2, note: 'A small wave, all the way round.' },
  burned: { name: 'Burned lines', voice: ['dark', 'lively'], rank: 3, shed: 'design_workshop', note: 'Drawn with a hot iron, without going back.' },
  inlay: { name: 'Inlay', voice: ['fine', 'light'], rank: 4, shed: 'design_workshop', note: 'A line of birch let into it, as thin as a thought.' },
};
// What the wood shows while one is at work on it, and two ways to answer.
export const TURNS = [
  { id: 'knot', text: 'There is a knot just where the eye will land.', ways: [['Let it be seen', ['rustic', 'lively'], 'with a knot like an eye'], ['Work around it', ['quiet'], 'without a knot to be seen']] },
  { id: 'streak', text: 'A dark streak runs through it, from some hard winter.', ways: [['Put it in the middle', ['dark', 'lively'], 'with one dark winter in it'], ['Keep it underneath', ['light', 'quiet'], 'with a secret underneath']] },
  { id: 'curl', text: 'The grain curls here, like water round a stone.', ways: [['Follow it', ['lively', 'warm'], 'shaped after its own grain'], ['Cut it straight and true', ['fine', 'cool'], 'straight as a line']] },
  { id: 'crack', text: 'A small crack has opened on one side.', ways: [['Fill it with resin', ['warm', 'fine'], 'mended with amber'], ['Leave it. It is true', ['rustic', 'cool'], 'with an honest crack']] },
  { id: 'soft', text: 'It is softer than you thought. It wants to be round.', ways: [['Let it be round', ['quiet', 'warm'], 'round as something asleep'], ['Hold on to the edges', ['fine', 'dark'], 'with sharp edges']] },
];
// A design of one's own: a wood, a finish and a touch that say the same thing.
// The name is put together from the voice they share and the form.
export const DESIGN_NAMES = { light: 'Morning', dark: 'Midnight', warm: 'Hearth', cool: 'Frost', quiet: 'Still Water', lively: 'Dancing', rustic: 'Woodcutter’s', fine: 'Sunday' };

// Where one goes. The farmers' market is there every day; the fairs belong to a
// season each. `crowd`: which tastes are out; `n` visitors, `table` places.
export const FAIRS = {
  farm: { name: 'The Farmers’ Market', season: null, n: 4, rank: 0, sorts: ['kitchen', 'play'], purse: 1, sky: '#cfe3ee', ground: '#8fae62', cloth: '#d9c9a0', trim: ['#b5523b', '#e6d8bd', '#6f9455'], line: 'Turnips, honey, a goose that is not for sale. People know each other here.' },
  home: { name: 'Your own showroom', season: null, n: 2, rank: 4, shed: 'showroom', sorts: ['look', 'sit', 'keep'], purse: 1.35, sky: '#dfe8d6', ground: '#86a45c', cloth: '#e4ddc8', trim: ['#4f6b6a', '#efe6d2', '#8a4f40'], line: 'Today it is they who have travelled. They wipe their feet for a long time.' },
  spring: { name: 'The Blossom Fair', season: 0, n: 6, rank: 1, sorts: ['play', 'keep', 'kitchen'], purse: 1.2, sky: '#e6dff0', ground: '#93b86a', cloth: '#f0dfe0', trim: ['#f1b7c4', '#ffffff', '#a9c97c'], line: 'Under the cherry trees by the river. Everybody has just taken off a coat.' },
  summer: { name: 'The Midsummer Market', season: 1, n: 6, rank: 1, sorts: ['sit', 'play', 'keep'], purse: 1.2, sky: '#f4dcb0', ground: '#8aa64f', cloth: '#f3ecd2', trim: ['#f0c14b', '#5f9cc0', '#ffffff'], line: 'It never gets quite dark. Somebody has a fiddle, and nobody has any hurry.' },
  autumn: { name: 'The Harvest Fair', season: 2, n: 6, rank: 1, sorts: ['kitchen', 'sit', 'look'], purse: 1.3, sky: '#eccfa6', ground: '#a48e4e', cloth: '#c98f4e', trim: ['#c8642c', '#8f3f2b', '#e2b23e'], line: 'Pumpkins as high as a child. People are buying for a winter indoors.' },
  winter: { name: 'The Winter Market', season: 3, n: 6, rank: 1, sorts: ['keep', 'look', 'play'], purse: 1.4, sky: '#33415f', ground: '#e4eaf0', cloth: '#7f3b35', trim: ['#ffd98a', '#b5423b', '#4f7a5a'], night: true, line: 'Snow, lanterns, and presents that are hard to keep quiet about.' },
};
export const FAIR_BY_SEASON = ['spring', 'summer', 'autumn', 'winter'];

// People. They like two voices and are after one sort of thing. `says` is how
// they put it, which is all you have to go on; `more` is what they say when it
// was not right.
export const GUESTS = [
  { id: 'agda', name: 'Agda', role: 'keeps an inn', sort: 'kitchen', likes: ['warm', 'rustic'], says: 'Things at my place get used. I like it when one can see that they came out of a forest.', more: 'Too good for the kitchen. I would never dare to put soup near it.' },
  { id: 'tor', name: 'Tor', role: 'grandfather of five', sort: 'play', likes: ['warm', 'lively'], says: 'It is for somebody who is four, and who runs everywhere.', more: 'Hm. That one would sit on a shelf and be careful.' },
  { id: 'ingrid', name: 'Ingrid', role: 'draws houses', sort: 'sit', likes: ['light', 'quiet'], says: 'I have a white room with one window. I want something that does not talk all the time.', more: 'It is a fine thing. It would talk to me all the time.' },
  { id: 'emil', name: 'Emil', role: 'has a café', sort: 'sit', likes: ['dark', 'rustic'], says: 'My café has black beams and a stove. Everything new looks lost in there.', more: 'It would look like a guest who came on the wrong day.' },
  { id: 'saga', name: 'Saga', role: 'collects', sort: 'look', likes: ['cool', 'fine'], says: 'I look for work with cold hands and a steady eye. You will know what I mean, or you will not.', more: 'Charming. I do not collect charming.' },
  { id: 'ove', name: 'Ove', role: 'getting married', sort: 'keep', likes: ['fine', 'warm'], says: 'It is for the rings. It should look as if somebody took great care, and was happy about it.', more: 'Not for that day, I think. Another day, perhaps.' },
  { id: 'mira', name: 'Mira', role: 'nurse, on her way home', sort: 'keep', likes: ['quiet', 'warm'], says: 'I have had such a loud week. What do you have that is the opposite?', more: 'Oh, that one is loud too, isn’t it.' },
  { id: 'jon', name: 'Jon', role: 'plays the fiddle', sort: 'look', likes: ['lively', 'dark'], says: 'Have you something that looks the way a tune sounds after midnight?', more: 'That is a morning tune. I am not awake then.' },
  { id: 'elsa', name: 'Elsa', role: 'nine, with her own money', sort: 'play', likes: ['light', 'lively'], says: 'I have saved for a whole year. I want one that is HAPPY.', more: 'It looks sort of sad. Sorry.' },
  { id: 'bo', name: 'Bo', role: 'cooks', sort: 'kitchen', likes: ['dark', 'fine'], says: 'My knives are Japanese and I am from two villages away. It should be sharp, and dark, and proper.', more: 'My knives would laugh at me.' },
  { id: 'liv', name: 'Liv', role: 'lives on an island', sort: 'keep', likes: ['cool', 'rustic'], says: 'Where I live everything is grey and salt, and I love it. Nothing pretty, please.', more: 'That would feel too grand out there. The gulls would talk.' },
  { id: 'nils', name: 'Nils', role: 'new house, no furniture', sort: 'sit', likes: ['light', 'rustic'], says: 'We have a house and nothing in it! Something simple. It can smell of wood.', more: 'I would keep my coat on, sitting on that.' },
];
export const GUEST_BY_ID = Object.fromEntries(GUESTS.map((g) => [g.id, g]));
// What a piece is asked to cost, and how much it must be right for that.
export const PRICES = { kind: { name: 'Kind', pay: 0.75, need: 1, note: 'They come back sooner' }, fair: { name: 'Fair', pay: 1, need: 2, note: 'What it is worth' }, proud: { name: 'Proud', pay: 1.4, need: 4, note: 'Only if it is just right' } };
